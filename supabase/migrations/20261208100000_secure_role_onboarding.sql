-- ============================================================================
-- EDTECHRA: SECURE ONE-TIME ROLE ONBOARDING & ADMIN-ONLY ROLE CHANGES
--
-- Root cause fixed:
--   * public.profiles UPDATE policy lets users update their own row, and the
--     previous protect_profile_role() trigger allowed student <-> teacher changes.
--   * complete_user_onboarding() could be called at ANY time to set 'teacher'.
--   Together with a stale client-side 'teacher' onboarding flag, Google OAuth
--   students were silently promoted to teacher.
--
-- New model:
--   * profiles.role_locked = TRUE once the role has been chosen (email signup
--     metadata, or the one-time onboarding RPC after Google OAuth).
--   * Non-admin users can never change role/role_locked directly.
--   * complete_user_onboarding() may set the role ONLY while role_locked = FALSE.
--   * admin_set_user_role() is the only path for later corrections.
-- Non-destructive: no profiles are deleted; existing roles are preserved.
-- ============================================================================

-- 1. Role lock column (existing accounts are locked to their current role)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role_locked BOOLEAN NOT NULL DEFAULT false;

UPDATE public.profiles SET role_locked = true WHERE role_locked = false;

-- 2. Hardened role protection trigger (INSERT + UPDATE)
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  -- auth.uid() IS NULL => trusted server context (service_role, auth admin trigger, migrations)
  v_privileged BOOLEAN := (auth.uid() IS NULL) OR (COALESCE(auth.role(), '') = 'service_role') OR public.is_admin();
  v_onboarding BOOLEAN := COALESCE(current_setting('edtechra.allow_role_onboarding', true), '') = 'on';
BEGIN
  IF NEW.role IS NULL OR NEW.role NOT IN ('student', 'teacher', 'admin') THEN
    RAISE EXCEPTION 'Invalid role specified: %', NEW.role;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT v_privileged THEN
      -- Clients can never self-insert an elevated or pre-locked role
      NEW.role := 'student';
      NEW.role_locked := false;
    END IF;
    RETURN NEW;
  END IF;

  IF (NEW.role IS DISTINCT FROM OLD.role) OR (NEW.role_locked IS DISTINCT FROM OLD.role_locked) THEN
    IF NOT v_privileged THEN
      IF NOT (
        v_onboarding
        AND OLD.role_locked = false
        AND OLD.role <> 'admin'
        AND NEW.role IN ('student', 'teacher')
      ) THEN
        RAISE EXCEPTION 'Access Denied: Only administrators can change user roles.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role();

-- 3. New-user trigger: lock role immediately when chosen at signup (email/password)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  requested_role TEXT;
  assigned_role TEXT := 'student';
  role_was_chosen BOOLEAN := false;
  user_email TEXT;
  user_name TEXT;
  user_avatar TEXT;
BEGIN
  user_email := COALESCE(NEW.email, NEW.raw_user_meta_data->>'email', '');
  requested_role := LOWER(TRIM(COALESCE(NEW.raw_user_meta_data->>'role', '')));

  IF requested_role IN ('student', 'teacher') THEN
    assigned_role := requested_role;
    role_was_chosen := true;
  END IF;

  IF LOWER(TRIM(user_email)) = 'roshanjoyal520@gmail.com' THEN
    assigned_role := 'admin';
    role_was_chosen := true;
  END IF;

  user_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(user_email, '@', 1)
  );

  user_avatar := COALESCE(
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'picture',
    ''
  );

  INSERT INTO public.profiles (id, email, full_name, avatar_url, role, role_locked, created_at, updated_at)
  VALUES (NEW.id, user_email, user_name, user_avatar, assigned_role, role_was_chosen, NOW(), NOW())
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = CASE WHEN profiles.full_name IS NULL OR profiles.full_name = '' THEN EXCLUDED.full_name ELSE profiles.full_name END,
    avatar_url = CASE WHEN profiles.avatar_url IS NULL OR profiles.avatar_url = '' THEN EXCLUDED.avatar_url ELSE profiles.avatar_url END,
    role = CASE WHEN LOWER(TRIM(EXCLUDED.email)) = 'roshanjoyal520@gmail.com' THEN 'admin' ELSE profiles.role END,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

-- 4. One-time onboarding RPC (used after Google OAuth / name prompt)
CREATE OR REPLACE FUNCTION public.complete_user_onboarding(p_full_name TEXT, p_role TEXT)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_sanitized_role TEXT;
  v_current public.profiles;
  v_updated public.profiles;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  v_sanitized_role := CASE WHEN LOWER(TRIM(COALESCE(p_role, ''))) = 'teacher' THEN 'teacher' ELSE 'student' END;

  SELECT * INTO v_current FROM public.profiles WHERE id = v_user_id FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.profiles (id, email, full_name, role, role_locked)
    SELECT v_user_id, u.email, NULLIF(TRIM(p_full_name), ''), 'student', false
    FROM auth.users u WHERE u.id = v_user_id;
    SELECT * INTO v_current FROM public.profiles WHERE id = v_user_id FOR UPDATE;
  END IF;

  IF v_current.role_locked OR v_current.role = 'admin' THEN
    -- Role already chosen: only the display name may change
    UPDATE public.profiles
    SET full_name = COALESCE(NULLIF(TRIM(p_full_name), ''), full_name)
    WHERE id = v_user_id
    RETURNING * INTO v_updated;
    RETURN v_updated;
  END IF;

  PERFORM set_config('edtechra.allow_role_onboarding', 'on', true);
  UPDATE public.profiles
  SET
    full_name = COALESCE(NULLIF(TRIM(p_full_name), ''), full_name),
    role = v_sanitized_role,
    role_locked = true
  WHERE id = v_user_id
  RETURNING * INTO v_updated;
  PERFORM set_config('edtechra.allow_role_onboarding', 'off', true);

  RETURN v_updated;
END;
$$;

-- 5. Administrator-only role correction RPC (preserves existing parameter names)
CREATE OR REPLACE FUNCTION public.admin_set_user_role(p_target_user_id UUID, p_new_role TEXT)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sanitized_role TEXT := LOWER(TRIM(COALESCE(p_new_role, '')));
  v_updated public.profiles;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access Denied: Only administrators can modify user roles.' USING ERRCODE = '42501';
  END IF;

  IF v_sanitized_role NOT IN ('student', 'teacher', 'admin') THEN
    RAISE EXCEPTION 'Invalid role. Allowed values: student, teacher, admin.';
  END IF;

  UPDATE public.profiles
  SET role = v_sanitized_role, role_locked = true, updated_at = NOW()
  WHERE id = p_target_user_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found for user %', p_target_user_id;
  END IF;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.complete_user_onboarding(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_user_onboarding(TEXT, TEXT) TO authenticated;

-- 6. Data correction for verified misclassified student accounts
--    1) edtechra@gmail.com (16875a55-fa0a-4b29-a1e9-9ee024cde0db): Google signup,
--       auth metadata role = 'student', 2 student classroom memberships, 0 owned classes/courses.
--    2) ivycommunityclub@gmail.com (827a985f-f876-484a-af4a-d0a80896aa5a): Google signup,
--       auth metadata role = 'student', 1 student classroom membership, 0 owned classes/courses.
UPDATE public.profiles
SET role = 'student', role_locked = true
WHERE id IN (
  '16875a55-fa0a-4b29-a1e9-9ee024cde0db',
  '827a985f-f876-484a-af4a-d0a80896aa5a'
)
  AND role = 'teacher';
