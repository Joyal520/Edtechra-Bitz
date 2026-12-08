-- ============================================================================
-- EDTECHRA: INTEGRATE "FROM SKY TO THE DEEP OCEAN" MYSTERY COURSE
-- Non-destructive, idempotent registration + 100-pt chapter progress columns.
-- ============================================================================

-- 1. Extend existing enrollment & episode progress tables for mystery state & 20-pt breakdown
ALTER TABLE public.course_enrollments
  ADD COLUMN IF NOT EXISTS mystery_state JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.course_episode_progress
  ADD COLUMN IF NOT EXISTS score_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 2. Register course (idempotent)
INSERT INTO public.courses (
  id,
  teacher_id,
  title,
  short_description,
  subject,
  grade_level,
  cover_image_url,
  cover_aspect_ratio,
  course_type,
  status,
  estimated_hours
) VALUES (
  'e10c7ee9-0025-4000-8000-000000000025',
  '548eea36-a825-4c69-9ca3-89fc06218c39',
  'From Sky to the Deep Ocean: A Mystery Reading Adventure',
  'Discover five mysterious incidents, collect hidden clues and investigate a strange secret beneath the deep ocean. Read, listen, learn English and solve the mystery.',
  'English',
  'A1–A2',
  '/courses/sky-to-deep-ocean/cover.jpg',
  '16:9',
  'full',
  'published',
  1.5
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  short_description = EXCLUDED.short_description,
  subject = EXCLUDED.subject,
  grade_level = EXCLUDED.grade_level,
  cover_image_url = EXCLUDED.cover_image_url,
  cover_aspect_ratio = EXCLUDED.cover_aspect_ratio,
  status = EXCLUDED.status,
  updated_at = NOW();

-- 3. Register 5 Chapters as Units + Episodes (idempotent)
INSERT INTO public.course_units (id, course_id, title, description, order_index)
VALUES
  ('e10c7ee9-0025-4000-8001-000000000001', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 1: The Strange Object', 'Something bright falls from the sky.', 0),
  ('e10c7ee9-0025-4000-8001-000000000002', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 2: The Talking Fish', 'A fisherman hears a voice.', 1),
  ('e10c7ee9-0025-4000-8001-000000000003', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 3: The Strange Transformation', 'One touch changes everything.', 2),
  ('e10c7ee9-0025-4000-8001-000000000004', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 4: The Man Inside the Whale', 'A scientist is swallowed.', 3),
  ('e10c7ee9-0025-4000-8001-000000000005', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 5: The Secret Visitors', 'Two friends share a secret.', 4)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  order_index = EXCLUDED.order_index,
  updated_at = NOW();

INSERT INTO public.course_episodes (id, unit_id, course_id, title, episode_type, order_index, estimated_minutes)
VALUES
  ('e10c7ee9-0025-4000-8002-000000000001', 'e10c7ee9-0025-4000-8001-000000000001', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 1: The Strange Object', 'lesson', 0, 15),
  ('e10c7ee9-0025-4000-8002-000000000002', 'e10c7ee9-0025-4000-8001-000000000002', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 2: The Talking Fish', 'lesson', 1, 15),
  ('e10c7ee9-0025-4000-8002-000000000003', 'e10c7ee9-0025-4000-8001-000000000003', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 3: The Strange Transformation', 'lesson', 2, 15),
  ('e10c7ee9-0025-4000-8002-000000000004', 'e10c7ee9-0025-4000-8001-000000000004', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 4: The Man Inside the Whale', 'lesson', 3, 15),
  ('e10c7ee9-0025-4000-8002-000000000005', 'e10c7ee9-0025-4000-8001-000000000005', 'e10c7ee9-0025-4000-8000-000000000025', 'Chapter 5: The Secret Visitors', 'lesson', 4, 20)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  order_index = EXCLUDED.order_index,
  estimated_minutes = EXCLUDED.estimated_minutes,
  updated_at = NOW();
