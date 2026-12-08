-- ============================================================================
-- EDTECHRA: INDIVIDUAL/SELECTED STUDENT COURSE ASSIGNMENTS & STRICT RLS
-- Non-destructive additive migration:
--   1. Adds course_student_assignments for direct & selected-student delivery
--   2. Allows course_enrollments / progress / attempts for direct student assignments
--   3. Enforces teacher-only course creation and strict student access RLS
-- ============================================================================

-- 1. COURSE STUDENT ASSIGNMENTS TABLE
CREATE TABLE IF NOT EXISTS public.course_student_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  classroom_id UUID REFERENCES public.classrooms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  available_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived', 'completed')),
  reassigned_from_id UUID REFERENCES public.course_student_assignments(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_csa_student_course_status
  ON public.course_student_assignments (student_id, course_id, status);

CREATE INDEX IF NOT EXISTS idx_csa_course_status
  ON public.course_student_assignments (course_id, status);

-- 2. EXTEND ENROLLMENTS / PROGRESS / ATTEMPTS FOR DIRECT STUDENT ASSIGNMENTS
ALTER TABLE public.course_enrollments
  ALTER COLUMN classroom_id DROP NOT NULL,
  ALTER COLUMN classroom_assignment_id DROP NOT NULL;

ALTER TABLE public.course_enrollments
  ADD COLUMN IF NOT EXISTS student_assignment_id UUID REFERENCES public.course_student_assignments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS final_score NUMERIC(6, 2),
  ADD COLUMN IF NOT EXISTS final_max_score NUMERIC(6, 2);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ce_student_assignment_unique
  ON public.course_enrollments (student_assignment_id, student_id)
  WHERE student_assignment_id IS NOT NULL;

ALTER TABLE public.course_episode_progress
  ALTER COLUMN classroom_id DROP NOT NULL;

ALTER TABLE public.course_question_attempts
  ALTER COLUMN classroom_id DROP NOT NULL;

-- 3. RLS FOR COURSE_STUDENT_ASSIGNMENTS
ALTER TABLE public.course_student_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers can manage student course assignments" ON public.course_student_assignments;
CREATE POLICY "Teachers can manage student course assignments"
  ON public.course_student_assignments
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('teacher', 'admin')
    )
    AND (
      assigned_by = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.courses c
        WHERE c.id = course_student_assignments.course_id AND c.teacher_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid() AND p.role = 'admin'
      )
    )
  );

DROP POLICY IF EXISTS "Students can view own student course assignments" ON public.course_student_assignments;
CREATE POLICY "Students can view own student course assignments"
  ON public.course_student_assignments
  FOR SELECT
  USING (student_id = auth.uid());

-- 4. HARDEN COURSES RLS (Teacher/Admin only write; Student read only when active, open, not expired, not completed)
CREATE OR REPLACE FUNCTION public.student_has_active_course_access(p_course_id UUID, p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    -- Direct student assignment
    SELECT 1
    FROM public.course_student_assignments csa
    JOIN public.courses c ON c.id = csa.course_id
    LEFT JOIN public.course_enrollments ce
      ON ce.student_assignment_id = csa.id AND ce.student_id = p_student_id
    WHERE csa.course_id = p_course_id
      AND csa.student_id = p_student_id
      AND csa.status = 'active'
      AND c.status = 'published'
      AND now() >= COALESCE(csa.available_from, csa.assigned_at)
      AND (csa.due_date IS NULL OR now() <= csa.due_date)
      AND COALESCE(ce.status, 'enrolled') <> 'completed'
      AND COALESCE(ce.progress_percent, 0) < 100
  )
  OR EXISTS (
    -- Classroom assignment
    SELECT 1
    FROM public.course_classroom_assignments cca
    JOIN public.classroom_members cm ON cm.classroom_id = cca.classroom_id
    JOIN public.courses c ON c.id = cca.course_id
    LEFT JOIN public.course_enrollments ce
      ON ce.classroom_assignment_id = cca.id AND ce.student_id = p_student_id
    WHERE cca.course_id = p_course_id
      AND cm.profile_id = p_student_id
      AND cm.status = 'active'
      AND cca.status = 'active'
      AND c.status = 'published'
      AND now() >= COALESCE(cca.start_date, cca.assigned_at)
      AND (cca.due_date IS NULL OR now() <= cca.due_date)
      AND COALESCE(ce.status, 'enrolled') <> 'completed'
      AND COALESCE(ce.progress_percent, 0) < 100
  );
$$;

DROP POLICY IF EXISTS "Teachers can manage their own courses" ON public.courses;
CREATE POLICY "Teachers can manage their own courses" ON public.courses
  FOR ALL
  USING (
    (teacher_id = auth.uid() AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role IN ('teacher', 'admin')))
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  )
  WITH CHECK (
    (teacher_id = auth.uid() AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role IN ('teacher', 'admin')))
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS "Students can view assigned published courses" ON public.courses;
CREATE POLICY "Students can view assigned published courses" ON public.courses
  FOR SELECT
  USING (
    status = 'published'
    AND (
      public.student_has_active_course_access(courses.id, auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.course_classroom_assignments cca
        JOIN public.classroom_members cm ON cm.classroom_id = cca.classroom_id
        WHERE cca.course_id = courses.id AND cm.profile_id = auth.uid() AND cm.status = 'active'
      )
      OR EXISTS (
        SELECT 1 FROM public.course_student_assignments csa
        WHERE csa.course_id = courses.id AND csa.student_id = auth.uid()
      )
    )
  );

-- Lesson content tables (units, episodes, blocks, questions): ONLY accessible when student_has_active_course_access is TRUE
DROP POLICY IF EXISTS "Students can view units of assigned courses" ON public.course_units;
CREATE POLICY "Students can view units of assigned courses" ON public.course_units
  FOR SELECT
  USING (public.student_has_active_course_access(course_units.course_id, auth.uid()));

DROP POLICY IF EXISTS "Students can view episodes of assigned courses" ON public.course_episodes;
CREATE POLICY "Students can view episodes of assigned courses" ON public.course_episodes
  FOR SELECT
  USING (public.student_has_active_course_access(course_episodes.course_id, auth.uid()));

DROP POLICY IF EXISTS "Students can view blocks of assigned courses" ON public.course_blocks;
CREATE POLICY "Students can view blocks of assigned courses" ON public.course_blocks
  FOR SELECT
  USING (public.student_has_active_course_access(course_blocks.course_id, auth.uid()));

DROP POLICY IF EXISTS "Students can view questions of assigned courses" ON public.course_questions;
CREATE POLICY "Students can view questions of assigned courses" ON public.course_questions
  FOR SELECT
  USING (public.student_has_active_course_access(course_questions.course_id, auth.uid()));

GRANT ALL ON public.course_student_assignments TO authenticated, service_role;
