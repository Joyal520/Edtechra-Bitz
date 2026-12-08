// ============================================================================
// EDTECHRA DIGITAL CLASSROOM: COURSE STUDIO TYPE DEFINITIONS
// Complete type system for Teacher Course Studio, Multi-Classroom Delivery,
// Content Blocks, Question Sets, and Cross-Classroom Analytics.
// ============================================================================

export type CourseType = 'full' | 'quick';
export type CourseStatus = 'draft' | 'published' | 'archived';
export type EpisodeType = 'lesson' | 'practice' | 'assessment' | 'revision';

export type BlockType =
  | 'text'
  | 'heading'
  | 'text_image'
  | 'text_video'
  | 'image'
  | 'video'
  | 'youtube_video'
  | 'youtube_short'
  | 'learn_with_shorts'
  | 'question_set'
  | 'audio'
  | 'callout'
  | 'code'
  | 'quote'
  | 'list'
  | 'divider'
  | 'interactive_question'
  | 'objective'
  | 'illustration'
  | 'vocabulary_cards'
  | 'labelled_diagram'
  | 'icon_cards'
  | 'comparison'
  | 'did_you_know'
  | 'interactive_activity'
  | 'key_takeaway'
  | 'course_completion';

export type QuestionType =
  | 'multiple_choice'
  | 'multiple_select'
  | 'true_false'
  | 'yes_no'
  | 'fill_blank'
  | 'multiple_fill_blanks'
  | 'matching'
  | 'matching_pairs'
  | 'sentence_builder'
  | 'sentence_reordering'
  | 'word_ordering'
  | 'ordering'
  | 'story_sequence'
  | 'image_selection'
  | 'dropdown_selection'
  | 'drag_to_complete'
  | 'drag_drop_matching'
  | 'categorisation'
  | 'odd_one_out'
  | 'short_answer'
  | 'cloze_passage'
  | 'essay'
  | 'comprehension'
  | 'wh_question'
  | 'speaking'
  | 'word_choice'
  | 'grammar_correction';

export type WhType = 'who' | 'what' | 'where' | 'when' | 'why' | 'how' | 'mixed' | 'mixed_wh';

export type ComprehensionType =
  | 'literal'
  | 'main_idea'
  | 'detail'
  | 'wh_question'
  | 'vocab_context'
  | 'meaning_context'
  | 'reference'
  | 'inference'
  | 'cause_effect'
  | 'compare_contrast'
  | 'sequence'
  | 'author_purpose'
  | 'evidence_based'
  | 'short_answer'
  | 'explain'
  | 'summarize';

export interface ComprehensionMetadata {
  comprehension_type?: ComprehensionType;
  passage_ref?: string;
  passage_text?: string;
  evidence_quote?: string;
  reference_target?: string;
}

export interface OpenEndedRubricCriterion {
  name: string;
  score: number;
  maxScore: number;
  comment?: string;
}

export interface StudentQuestionResponse {
  questionId: string;
  answer: any;
  status: 'unanswered' | 'evaluating' | 'correct' | 'incorrect' | 'flagged_ai' | 'provider_unavailable';
  score: number;
  maxScore: number;
  feedback: string;
  strengths?: string[];
  improvements?: string[];
  criteria?: OpenEndedRubricCriterion[];
  languageFeedback?: string | null;
  evaluatedAt?: string;
  aiLikelihoodPercentage?: number;
  aiConfidence?: 'low' | 'medium' | 'high' | 'uncertain';
  assessmentStatus?: 'passed' | 'flagged_ai' | 'uncertain_passed' | 'provider_unavailable' | 'teacher_overridden';
  aiExplanation?: string;
  aiFlagged?: boolean;
  aiDetectionMessage?: string;
  aiProvider?: string;
  aiModel?: string;
  wordCount?: number;
  typingTelemetry?: Record<string, any>;
}

export interface StudentAttemptSession {
  episodeId: string;
  responses: Record<string, StudentQuestionResponse>;
  totalScore: number;
  maxPossibleScore: number;
  isComplete: boolean;
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type MasteryStatus = 'strong' | 'good' | 'needs_support' | 'at_risk';

export interface ClozeBlank {
  id: string;
  answer: string;
  options: string[]; // exactly 4 options (1 correct, 3 distractors)
}

export interface ClozePassageData {
  passage: string;
  blanks: ClozeBlank[];
}

export type EssayEvaluationCriteriaType =
  | 'content_accuracy'
  | 'relevance'
  | 'completeness'
  | 'language'
  | 'grammar'
  | 'vocabulary';

export interface EssayConfig {
  image_url?: string;
  min_words?: number;
  max_words?: number;
  evaluation_criteria?: (EssayEvaluationCriteriaType | string)[];
}

export interface EssayEvaluationResult {
  score: number;
  max_score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  criteria_scores: Record<string, number>;
  ai_provider?: 'gemini' | 'openai' | 'openai_fallback' | 'deterministic_evaluator' | string;
  model?: string;
  ai_likelihood_percentage?: number;
  confidence?: 'low' | 'medium' | 'high' | 'uncertain';
  assessment_status?: 'passed' | 'flagged_ai' | 'uncertain_passed' | 'provider_unavailable' | 'teacher_overridden';
  explanation?: string;
  ai_flagged?: boolean;
  ai_detection_message?: string;
  provider_unavailable?: boolean;
  word_count?: number;
  evaluated_at?: string;
  teacher_review_status?: 'pending' | 'approved' | 'rejected' | null;
}

// ----------------------------------------------------------------------------
// 1. CONTENT BLOCKS PAYLOADS
// ----------------------------------------------------------------------------

export interface TextBlockContent {
  text: string;
  markdown?: string;
  title?: string;
}

export interface TextImageBlockContent {
  title?: string;
  text: string;
  image?: {
    url: string;
    storage_key?: string;
    caption?: string;
    alt?: string;
    position: 'left' | 'right' | 'above' | 'below';
    size: 'small' | 'medium' | 'large';
    width?: number;
    height?: number;
  };
}

export interface TextVideoBlockContent {
  title?: string;
  text: string;
  url?: string;
  transcript?: string;
  show_transcript_to_students?: boolean;
  video?: {
    url: string;
    video_id?: string;
    title?: string;
    transcript?: string;
    show_transcript_to_students?: boolean;
    is_short?: boolean;
    position: 'left' | 'right' | 'above' | 'below';
    size?: 'medium' | 'large';
  };
}

export interface ImageBlockContent {
  url: string;
  storage_key?: string;
  caption?: string;
  alt?: string;
  width?: number;
  height?: number;
  position?: 'left' | 'right' | 'center';
  size?: 'small' | 'medium' | 'large';
}

export interface YouTubeBlockContent {
  video_id: string;
  url: string;
  title?: string;
  transcript?: string;
  show_transcript_to_students?: boolean;
  is_short: boolean;
  start_seconds?: number;
  position?: 'left' | 'right' | 'center';
}

export interface QuestionSetBlockContent {
  title?: string;
  question_ids?: string[];
  passing_score?: number;
}

export interface LearnWithShortsBlockContent {
  title: string;
  description: string;
  video_url: string;
  storage_key?: string;
  transcript: string;
  subject_topic: string;
  difficulty: DifficultyLevel;
  learning_objectives: string[] | string;
  aspect_ratio?: '9:16';
  show_transcript?: boolean;
  cover_image_url?: string;
}

export type BlockContent =
  | TextBlockContent
  | TextImageBlockContent
  | TextVideoBlockContent
  | ImageBlockContent
  | YouTubeBlockContent
  | LearnWithShortsBlockContent
  | QuestionSetBlockContent
  | Record<string, any>;

// ----------------------------------------------------------------------------
// 2. CORE COURSE ENTITIES
// ----------------------------------------------------------------------------

export interface CourseQuestion {
  id: string;
  episode_id: string;
  course_id: string;
  block_id?: string | null;
  question_text: string;
  question_type: QuestionType;
  options: string[] | Array<{ text: string; id?: string }> | Record<string, any>;
  correct_answer: string;
  items?: string[] | any[];
  correct_order?: string[] | any[];
  explanation?: string;
  skill?: string;
  concept?: string;
  difficulty: DifficultyLevel;
  points: number;
  order_index: number;
  passage?: string;
  blanks?: ClozeBlank[];
  image_url?: string;
  illustration_key?: string;
  matching_pairs?: Array<{ left: string; right: string; id?: string }>;
  min_words?: number;
  max_words?: number;
  evaluation_criteria?: string[];
  essay_result?: EssayEvaluationResult;
  comprehension_metadata?: ComprehensionMetadata;
  content_ref?: string;
  rubric?: OpenEndedRubricCriterion[];
  keywords?: string[];
  wh_type?: WhType;
  category?: string;
  expected_answer?: string;
  acceptable_answers?: string[];
  evaluation?: {
    method?: string;
    criteria?: string[];
    maxScore?: number;
    ai_evaluated?: boolean;
  };
  created_at?: string;
  updated_at?: string;
}

export interface CourseBlock {
  id: string;
  episode_id: string;
  course_id: string;
  block_type: BlockType;
  order_index: number;
  content: BlockContent;
  created_at?: string;
  updated_at?: string;
}

export type LessonProgressionStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'paused';

export interface CourseEpisode {
  id: string;
  unit_id: string;
  course_id: string;
  title: string;
  episode_type: EpisodeType;
  order_index: number;
  position?: number;
  estimated_minutes: number;
  daily_release_enabled?: boolean;
  release_day?: number;
  is_manually_unlocked?: boolean;
  created_at?: string;
  updated_at?: string;

  // Joined relationships & computed progression
  blocks?: CourseBlock[];
  questions?: CourseQuestion[];
  is_completed?: boolean;
  progression_status?: LessonProgressionStatus;
  unlock_message?: string;
}

export interface CourseUnit {
  id: string;
  course_id: string;
  title: string;
  description?: string;
  order_index: number;
  created_at?: string;
  updated_at?: string;

  // Joined relationships
  episodes?: CourseEpisode[];
}

export interface Course {
  id: string;
  teacher_id: string;
  title: string;
  short_description: string;
  subject: string;
  grade_level: string;
  cover_image_url?: string | null;
  cover_image_key?: string | null;
  cover_aspect_ratio?: '1:1' | '16:9';
  course_type: CourseType;
  status: CourseStatus;
  estimated_hours?: number;
  daily_release_enabled?: boolean;
  course_timezone?: string;
  course_start_date?: string;
  daily_release_interval_days?: number;
  server_time?: string;
  created_at: string;
  updated_at: string;

  // Computed / Joined fields
  units_count?: number;
  episodes_count?: number;
  assigned_classrooms_count?: number;
  enrolled_students_count?: number;
  is_paused?: boolean;
  assignments?: CourseClassroomAssignment[];
  units?: CourseUnit[];
  teacher?: {
    id: string;
    full_name?: string | null;
    email?: string | null;
    avatar_url?: string | null;
  };
}

export interface RoadmapLessonItem {
  id: string;
  unit_id: string;
  unit_title: string;
  unit_index: number;
  title: string;
  position: number;
  order_index: number;
  estimated_minutes: number;
  status: LessonProgressionStatus;
  release_day: number;
  is_locked: boolean;
  unlock_message?: string;
  release_date_str?: string;
  next_unlock_countdown?: string;
  score?: number;
  max_score?: number;
  completed_at?: string;
  questions_count?: number;
}

// ----------------------------------------------------------------------------
// 3. CLASSROOM ASSIGNMENT & ENROLLMENT
// ----------------------------------------------------------------------------

export interface UnlockConfiguration {
  unlock_frequency_days: number;
  unlock_lessons_per_release: number;
  unlock_start_date?: string | null;
  course_timezone?: string;
}

export interface CourseAssignmentSettings {
  sequential_unlock: boolean;
  allow_retries: boolean;
  track_mastery: boolean;
  award_points: boolean;
  daily_release_enabled?: boolean;
  daily_release_interval_days?: number;
  unlock_frequency_days?: number;
  unlock_lessons_per_release?: number;
  unlock_start_date?: string | null;
  course_start_date?: string | null;
  course_timezone?: string;
  available_from?: string | null;
  due_date?: string | null;
}

export interface ResolvedClassAssignmentConfig {
  assignment_id?: string | null;
  course_id?: string | null;
  classroom_id?: string | null;
  assigned_by?: string | null;
  status: 'active' | 'paused' | 'archived' | 'completed' | string;
  created_at?: string | null;
  assigned_at?: string | null;
  updated_at?: string | null;
  available_from?: string | null;
  start_date?: string | null;
  due_date?: string | null;
  daily_release_enabled: boolean;
  daily_unlock_enabled: boolean;
  daily_release_interval_days: number;
  unlock_frequency_days: number;
  unlock_lessons_per_release: number;
  unlock_start_date?: string | null;
  course_start_date?: string | null;
  course_timezone: string;
  allow_retries: boolean;
  award_points: boolean;
  sequential_unlock: boolean;
  track_mastery: boolean;
  unlock_configuration: UnlockConfiguration;
}

export interface ClassAssignmentInput {
  classroom_id: string;
  status?: 'active' | 'paused' | 'archived' | 'completed';
  available_from?: string | null;
  start_date?: string | null;
  due_date?: string | null;
  daily_unlock_enabled?: boolean;
  daily_release_enabled?: boolean;
  daily_release_interval_days?: number;
  unlock_frequency_days?: number;
  unlock_lessons_per_release?: number;
  unlock_start_date?: string | null;
  course_start_date?: string | null;
  course_timezone?: string;
  settings?: Partial<CourseAssignmentSettings>;
  unlock_configuration?: Partial<UnlockConfiguration>;
}

export interface CourseClassroomAssignment {
  id: string;
  course_id: string;
  classroom_id: string;
  assigned_by: string;
  start_date?: string | null;
  available_from?: string | null;
  due_date?: string | null;
  status: 'active' | 'paused' | 'archived' | 'completed';
  daily_unlock_enabled?: boolean;
  unlock_configuration?: UnlockConfiguration;
  settings: CourseAssignmentSettings;
  resolved_config?: ResolvedClassAssignmentConfig;
  created_at?: string;
  assigned_at: string;
  updated_at: string;

  // Joined classroom data
  classroom?: {
    id: string;
    title: string;
    subject: string;
    grade: string;
    student_count?: number;
  };
  course?: Course;
  enrollment?: CourseEnrollment;
}

export interface CourseEnrollment {
  id: string;
  course_id: string;
  classroom_id: string;
  classroom_assignment_id: string;
  student_id: string;
  status: 'enrolled' | 'in_progress' | 'completed';
  progress_percent: number;
  mastery_percent: number;
  accuracy_percent: number;
  current_episode_id?: string | null;
  completed_episodes_count: number;
  total_episodes_count: number;
  started_at?: string | null;
  completed_at?: string | null;
  created_at?: string | null;
  enrolled_at?: string | null;
  last_activity_at: string;

  // Joined student data
  student?: {
    id: string;
    full_name?: string | null;
    email?: string | null;
    avatar_url?: string | null;
  };
}

export interface CourseEpisodeProgress {
  id: string;
  enrollment_id: string;
  student_id: string;
  course_id: string;
  classroom_id: string;
  episode_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number;
  max_score: number;
  percentage: number;
  time_spent_seconds: number;
  completed_at?: string | null;
}

export interface CourseQuestionAttempt {
  id: string;
  enrollment_id: string;
  student_id: string;
  course_id: string;
  classroom_id: string;
  episode_id: string;
  question_id: string;
  student_answer: string;
  is_correct: boolean;
  points_awarded: number;
  attempt_number: number;
  skill?: string;
  concept?: string;
  difficulty?: DifficultyLevel;
  answered_at: string;
}

// ----------------------------------------------------------------------------
// 4. COURSE ANALYTICS & MASTERY
// ----------------------------------------------------------------------------

export interface ConceptMasteryItem {
  concept: string;
  skill: string;
  accuracy_percentage: number;
  total_attempts: number;
  correct_attempts: number;
  status: MasteryStatus;
}

export interface ClassroomCoursePerformance {
  classroom_id: string;
  classroom_title: string;
  grade: string;
  enrolled_students: number;
  average_progress_percent: number;
  average_mastery_percent: number;
  average_accuracy_percent: number;
  completion_rate_percent: number;
}

export interface LessonPerformanceItem {
  episode_id: string;
  title: string;
  unit_title: string;
  total_attempts: number;
  correct_attempts: number;
  accuracy_percentage: number;
  has_attempts: boolean;
  status: MasteryStatus;
}

export interface StudentCoursePerformance {
  student_id: string;
  student_name: string;
  student_email: string;
  avatar_url?: string | null;
  classroom_id: string;
  classroom_title: string;
  progress_percent: number;
  mastery_percent: number;
  accuracy_percent: number;
  completed_episodes_count?: number;
  total_episodes_count?: number;
  status: MasteryStatus;
  last_active_at: string;
  weak_concepts: string[];
  strong_concepts: string[];
}

export interface CourseAnalyticsSummary {
  course: Course;
  overview: {
    total_assigned_classrooms: number;
    total_enrolled_students: number;
    active_students_count: number;
    average_progress_percent: number;
    average_mastery_percent: number;
    average_accuracy_percent: number;
    overall_completion_rate: number;
  };
  classroom_performance: ClassroomCoursePerformance[];
  student_performance: StudentCoursePerformance[];
  concept_mastery: ConceptMasteryItem[];
  lesson_performance?: LessonPerformanceItem[];
  most_difficult_lessons?: LessonPerformanceItem[];
  strongest_lessons?: LessonPerformanceItem[];
  ai_insights: {
    summary: string;
    class_strengths: string[];
    critical_struggles: string[];
    recommended_action: string;
  };
}

// ----------------------------------------------------------------------------
// 5. AI GENERATION & STUDIO UTILITIES
// ----------------------------------------------------------------------------

export interface AILessonGenerationPayload {
  course_id: string;
  course_title?: string;
  unit_title?: string;
  episode_title?: string;
  raw_material: string;
  subject?: string;
  grade_level?: string;
}

export interface AILessonGenerationResponse {
  title: string;
  summary: string;
  blocks: Array<{
    block_type: BlockType;
    content: BlockContent;
  }>;
  suggested_questions?: Array<{
    question_text: string;
    question_type: QuestionType;
    options: string[];
    correct_answer: string;
    explanation: string;
    skill: string;
    concept: string;
    difficulty: DifficultyLevel;
  }>;
}

export interface AIQuestionGenerationPayload {
  course_id: string;
  episode_id?: string;
  scope: 'episode' | 'unit' | 'course';
  content_text: string;
  question_types: QuestionType[];
  question_count: number;
  difficulty: DifficultyLevel;
  target_grade?: string;
  subject?: string;
  instructions?: string;
}

export interface AIQuestionGenerationResponse {
  questions: Array<{
    question_text: string;
    question_type: QuestionType;
    options: string[];
    correct_answer: string;
    explanation: string;
    skill: string;
    concept: string;
    difficulty: DifficultyLevel;
    points: number;
  }>;
}

export interface AICoursePlanEpisode {
  title: string;
  objective: string;
  can_do?: string;
  focus_skills?: string[];
}

export interface AICoursePlanUnit {
  title: string;
  description: string;
  episodes: AICoursePlanEpisode[];
}

export interface AICoursePlanPayload {
  prompt: string;
  target_level?: string;
  age_group?: string;
  units_count?: number;
  lessons_per_unit?: number;
  learning_styles?: string[];
  subject?: string;
}

export interface AICoursePlanResponse {
  title: string;
  short_description: string;
  subject: string;
  grade_level: string;
  target_level?: string;
  age_group?: string;
  units: AICoursePlanUnit[];
}

export interface AIStructuredLessonPayload {
  course_title: string;
  unit_title: string;
  lesson_title: string;
  target_level?: string;
  objective?: string;
  subject?: string;
  instructions?: string;
}

export interface AIStructuredLessonResponse {
  title: string;
  summary: string;
  can_do?: string;
  estimated_minutes?: number;
  blocks: Array<{
    block_type: BlockType;
    content: BlockContent;
  }>;
  suggested_questions?: Array<{
    question_text: string;
    question_type: QuestionType;
    options: string[];
    correct_answer: string;
    explanation: string;
    skill: string;
    concept: string;
    difficulty: DifficultyLevel;
    points: number;
  }>;
}

// ----------------------------------------------------------------------------
// 6. COURSE STUDIO 2.0: QUALITY AUDIT & INTERACTIVE BLOCK SCHEMAS
// ----------------------------------------------------------------------------

export interface VocabularyCardItem {
  word: string;
  partOfSpeech?: string;
  definition: string;
  example: string;
  icon?: string;
  phonetic?: string;
}

export interface DiagramHotspotItem {
  id: string;
  label: string;
  subtitle?: string;
  description: string;
  example?: string;
  funFact?: string;
  color?: string;
  x?: number; // percentage 0-100
  y?: number; // percentage 0-100
}

export interface IconCardItem {
  id?: string;
  icon: string;
  title: string;
  description: string;
  example?: string;
  badge?: string;
  color?: string;
}

export interface ComparisonSide {
  title: string;
  subtitle?: string;
  icon?: string;
  color?: string;
  points: string[];
}

export interface CourseQualityImprovement {
  id: string;
  dimension: string;
  title: string;
  description: string;
  impactPoints: number;
  episodeId?: string;
  actionType:
    | 'add_visual_block'
    | 'add_vocabulary_cards'
    | 'add_interactive_activity'
    | 'add_key_takeaway'
    | 'split_long_text'
    | 'add_explanations'
    | 'add_alt_text'
    | 'add_objective';
}

export interface CourseQualityDimensionScore {
  key: string;
  label: string;
  score: number;
  maxScore: 100;
  status: 'excellent' | 'good' | 'needs_work';
  summary: string;
}

export interface CourseQualityAuditReport {
  overallScore: number;
  dimensions: {
    visualQuality: CourseQualityDimensionScore;
    instructionalQuality: CourseQualityDimensionScore;
    interactivity: CourseQualityDimensionScore;
    assessmentQuality: CourseQualityDimensionScore;
    mobileExperience: CourseQualityDimensionScore;
    accessibility: CourseQualityDimensionScore;
    contentStructure: CourseQualityDimensionScore;
    consistency: CourseQualityDimensionScore;
    engagement: CourseQualityDimensionScore;
    difficultyBalance: CourseQualityDimensionScore;
  };
  topImprovements: CourseQualityImprovement[];
}

export interface TeacherHubCourse {
  id: string;
  teacher_id: string;
  teacher_name: string;
  is_owner: boolean;
  can_edit: boolean;
  title: string;
  short_description?: string;
  subject: string;
  grade_level: string;
  cover_image_url?: string | null;
  cover_image_key?: string | null;
  cover_aspect_ratio?: '16:9' | '1:1';
  course_type: CourseType;
  status: CourseStatus;
  units_count: number;
  episodes_count: number;
  assigned_classrooms_count: number;
  enrolled_students_count: number;
  completed_students_count: number;
  average_progress_percent: number;
  completion_rate_percent: number;
  created_at: string;
  updated_at: string;
}

export type StudentCourseAccessState = 'locked' | 'upcoming' | 'in_progress' | 'expired' | 'completed';

export interface StudentHubCourse {
  id: string;
  title: string;
  short_description?: string;
  subject: string;
  grade_level: string;
  cover_image_url?: string | null;
  cover_image_key?: string | null;
  cover_aspect_ratio?: '16:9' | '1:1';
  teacher_name: string;
  units_count: number;
  episodes_count: number;
  access_state: StudentCourseAccessState;
  classroom_id: string | null;
  progress_percent: number;
  completed_episodes_count: number;
  completed_at: string | null;
  final_score?: number | null;
  final_max_score?: number | null;
  available_from?: string | null;
  due_date?: string | null;
  assigned_at: string | null;
  last_activity_at?: string | null;
}

export type StudentMonitorStatus = 'not_started' | 'in_progress' | 'completed' | 'expired' | 'upcoming';

export interface CourseMonitorRow {
  row_key: string;
  assignment_type: 'classroom' | 'student';
  assignment_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  avatar_url?: string | null;
  classroom_id: string | null;
  classroom_title: string;
  assigned_at: string;
  available_from: string | null;
  due_date: string | null;
  reassigned_from_id?: string | null;
  progress_percent: number;
  completed_episodes_count: number;
  total_episodes_count: number;
  completed_at: string | null;
  final_score?: number | null;
  final_max_score?: number | null;
  monitor_status: StudentMonitorStatus;
  has_missing_required_activities: boolean;
}

export interface AvailableCourseStudent {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string | null;
  classroom_id: string;
  classroom_title: string;
}

export interface CourseManagementResponse {
  success: true;
  server_time: string;
  classroom_assignments: any[];
  student_assignments: any[];
  available_students: AvailableCourseStudent[];
  student_progress_rows: CourseMonitorRow[];
}

export interface CoursesHubTeacherResponse {
  success: true;
  role: 'teacher' | 'admin';
  studio_drafts_count: number;
  courses: TeacherHubCourse[];
}

export interface CoursesHubStudentResponse {
  success: true;
  role: 'student';
  stats: {
    assigned_count: number;
    completed_count: number;
    overall_progress_percent: number;
  };
  courses: StudentHubCourse[];
}

export type CoursesHubResponse = CoursesHubTeacherResponse | CoursesHubStudentResponse;



