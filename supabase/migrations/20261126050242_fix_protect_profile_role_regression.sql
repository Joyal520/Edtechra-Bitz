-- ============================================================================
-- EDTECHRA-BITZ: Fix protect_profile_role() Regression
-- Restores self-onboarding role selection ('student' or 'teacher') while
-- strictly blocking unauthorized escalation to 'admin' and pinning search_path.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Strictly prevent non-administrators from assigning or escalating to the 'admin' role
  IF NEW.role = 'admin' AND (OLD.role IS NULL OR OLD.role <> 'admin') THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Access Denied: Only administrators can assign the admin role.';
    END IF;
  END IF;

  -- Prevent non-administrators from demoting an existing administrator
  IF OLD.role = 'admin' AND NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Access Denied: Only administrators can modify an admin role.';
    END IF;
  END IF;

  -- Enforce allowed role domain
  IF NEW.role NOT IN ('student', 'teacher', 'admin') THEN
    RAISE EXCEPTION 'Invalid role specified: %', NEW.role;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role();
