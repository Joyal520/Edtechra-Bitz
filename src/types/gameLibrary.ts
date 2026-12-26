export type GameId =
  | 'liquid-sentences'
  | 'save-the-balloon'
  | 'memory-match'
  | 'classroom-jigsaw'
  | 'lumina-words'
  | 'snake-spell'
  | 'connections'
  | 'chrono-vault'
  | 'memory-lab'
  | 'math-sprint'
  | 'rapid-knowledge-challenge'
  | 'box-breathing'
  | 'missing-piece'
  | 'number-memory-challenge'
  | 'stroop-challenge'
  | 'game-of-words'
  | 'neon-flow'
  | 'arrow-escape'
  | 'game-of-words-2000'
  | 'image-recognition'
  | 'loopia';

export type ActivityCategory =
  | 'brain-memory'
  | 'focus-speed'
  | 'mathematics'
  | 'knowledge'
  | 'language'
  | 'mindfulness'
  | 'problem-solving'
  | 'creativity'
  | 'competitions';

export type ActivityType =
  | 'game'
  | 'cognitive_training'
  | 'mindfulness'
  | 'knowledge_challenge'
  | 'competition';

export type ActivityDifficulty = 'Beginner' | 'Adaptive' | 'Intermediate' | 'All Levels' | 'Gentle';

export type LevelUnlockMode = 'sequential' | 'scheduled' | 'daily_limit';

export interface LiquidSentenceItem {
  text: string;
  hint?: string;
}

export interface LiquidSentencesConfig {
  sentences: LiquidSentenceItem[];
}

export interface BalloonWordItem {
  word: string;
  hint?: string;
}

export interface SaveTheBalloonConfig {
  difficulty: 'easy' | 'medium' | 'hard';
  lives?: 5 | 6 | 8;
  showTimer?: boolean;
  allowHints?: boolean;
  words: BalloonWordItem[];
}

export interface MemoryMatchPairItem {
  term: string;
  definition: string;
  imageUrl?: string;
}

export interface MemoryMatchConfig {
  themeName?: string;
  pairs: MemoryMatchPairItem[];
}

export type JigsawQuestionType = 'mcq' | 'true_false' | 'unscramble';

export interface JigsawMcqQuestion {
  id: string;
  type: 'mcq';
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export interface JigsawTrueFalseQuestion {
  id: string;
  type: 'true_false';
  prompt: string;
  correctAnswer: boolean;
}

export interface JigsawUnscrambleQuestion {
  id: string;
  type: 'unscramble';
  sentence: string;
  shuffledTokens?: string[];
}

export type JigsawQuestion =
  | JigsawMcqQuestion
  | JigsawTrueFalseQuestion
  | JigsawUnscrambleQuestion;

export interface JigsawSanitizedQuestion {
  id: string;
  type: JigsawQuestionType;
  prompt?: string;
  options?: [string, string, string, string];
  shuffledTokens?: string[];
  wordCount?: number;
}

export interface JigsawAnswerRecord {
  questionId: string;
  type: JigsawQuestionType;
  submittedAnswer: number | boolean | string[];
  isCorrect: boolean;
  correctAnswerDisplay: string;
  correctIndex?: 0 | 1 | 2 | 3;
  correctBoolean?: boolean;
  correctSentence?: string;
  submittedAt: string;
}

export interface JigsawProgressState {
  puzzleCompleted: boolean;
  puzzleCompletedAt?: string;
  answers: Record<string, JigsawAnswerRecord>;
  currentQuestionIndex: number;
  questionsUnlockedCount?: number;
  puzzlePoints?: number;
  questionPoints?: number;
  totalPointsEarned?: number;
}

export interface ClassroomJigsawConfig {
  imageDataUrl?: string;
  images?: string[];
  gridSize: 2 | 3 | 4;
  title?: string;
  showTimer?: boolean;
  questionsEnabled?: boolean;
  questions?: JigsawQuestion[];
  questionCount?: number;
  questionsLocked?: boolean;
}

export interface LuminaWordItem {
  word: string;
  clue: string;
}

export interface LuminaPuzzleDefinition {
  puzzleNumber: number;
  letters: string[];
  words: LuminaWordItem[];
}

export interface LuminaWordsConfig {
  title?: string;
  words: LuminaWordItem[];
  puzzles?: LuminaPuzzleDefinition[];
}

export type SnakeSpellDifficulty = 'A1' | 'A2' | 'B1' | 'B2';

export interface SnakeSpellWordItem {
  word: string;
  hint?: string;
  category?: string;
  difficulty?: SnakeSpellDifficulty;
}

export interface SnakeSpellConfig {
  title?: string;
  words: SnakeSpellWordItem[];
  vocabularyMode?: 'default' | 'custom' | 'combined';
  selectedCategories?: string[];
  selectedDifficulties?: SnakeSpellDifficulty[];
  wordsPerRound?: number;
  missingLetters?: 0 | 1 | 2 | 3;
  lives?: 3 | 5 | 8;
  speed?: 0.8 | 1 | 1.25;
}

export interface ConnectionsGroupItem {
  title: string;
  level: 0 | 1 | 2 | 3;
  words: [string, string, string, string];
}

export interface ConnectionsConfig {
  title?: string;
  groups: ConnectionsGroupItem[];
}

export interface StandaloneTrainingConfig {
  title?: string;
  teacherNote?: string;
  focusGoal?: string;
}

export type VocabGameModeId =
  | 'all'
  | 'matching'
  | 'multiple-choice'
  | 'guess-word'
  | 'word-scramble'
  | 'missing-letters'
  | 'picture-match'
  | 'synonym'
  | 'antonym'
  | 'speed-vocab'
  | 'memory-match'
  | 'sentence-completion'
  | 'word-hunt';

export type VocabDifficultyFilter = 'all' | 'beginner' | 'intermediate' | 'advanced';

export interface VocabWordEntry {
  word: string;
  definition: string;
  example?: string;
  category?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  synonyms?: string[];
  antonym?: string;
  imageUrl?: string;
  emoji?: string;
}

export interface GameOfWordsConfig {
  title?: string;
  description?: string;
  sourceMode: 'builtin' | 'custom' | 'hybrid';
  category?: string;
  difficulty?: VocabDifficultyFilter;
  gameMode?: VocabGameModeId;
  roundSize?: number;
  timedChallenge?: boolean;
  timeLimitSeconds?: number;
  words: VocabWordEntry[];
}

export type GameConfig =
  | LiquidSentencesConfig
  | SaveTheBalloonConfig
  | MemoryMatchConfig
  | ClassroomJigsawConfig
  | LuminaWordsConfig
  | SnakeSpellConfig
  | ConnectionsConfig
  | StandaloneTrainingConfig
  | GameOfWordsConfig;

export interface GameLevelDefinition {
  id: string;
  levelNumber: number;
  title: string;
  instructions?: string;
  points: number;
  isManuallyLocked?: boolean;
  unlockAt?: string | null;
  config: GameConfig;
}

export interface GameCatalogItem {
  id: GameId;
  name: string;
  shortDescription: string;
  category: string;
  categoryId: ActivityCategory;
  activityType: ActivityType;
  estimatedDuration?: string;
  difficulty?: ActivityDifficulty;
  thumbnailUrl: string;
  accentColor: string;
  badgeLabel: string;
  htmlPath: string;
  defaultPoints: number;
  isStandaloneBuiltIn?: boolean;
  isCampaignGame?: boolean;
  hasDifficultyPaths?: boolean;
  totalLevels?: number;
  defaultInitialReleaseEnd?: number;
  supportsScoring?: boolean;
  defaultLeaderboardEnabled?: boolean;
  resultMetrics?: string[];
}

export interface CampaignReleaseHistoryEntry {
  start: number;
  end: number;
  action: string;
  releasedAt: string;
  releasedBy?: string | null;
}

export interface CampaignReleaseConfig {
  total_levels: number;
  released_start: number;
  released_end: number;
  release_history?: CampaignReleaseHistoryEntry[];
}

export interface CampaignDifficultyPathState {
  difficulty: 'easy' | 'intermediate' | 'hard';
  totalLevels: number;
  isAllowed: boolean;
  releasedStart: number;
  releasedEnd: number;
  releasedCount: number;
  releaseHistory?: CampaignReleaseHistoryEntry[];
  highestUnlockedLevel: number;
  currentLevel: number;
  completedInReleased: number;
  completedAllReleased: boolean;
  score: number;
  completedLevels: Record<string, CompletedLevelRecord & { stars?: number; difficulty?: string }>;
}

export interface CampaignBonusQuestionRecord {
  milestone: number;
  bonusNumber: number;
  questionId: string;
  status: 'completed' | 'skipped';
  selectedOption: number | null;
  correctOption: number | null;
  isCorrect: boolean;
  bonusPointsAwarded: number;
  maxBonusPoints: number;
  explanation?: string;
  attemptedAt: string;
  locked: boolean;
}

export interface CampaignActiveBonusQuestion {
  milestone: number;
  bonusNumber: number;
  questionId: string;
  cefr: string;
  tier: string;
  category: string;
  prompt: string;
  options: string[];
  maxBonusPoints: number;
}

export interface CampaignProgressState {
  assignmentId: string;
  classroomId: string;
  gameId: GameId;
  hasDifficultyPaths?: boolean;
  allowedDifficulties?: Array<'easy' | 'intermediate' | 'hard'>;
  defaultDifficulty?: 'easy' | 'intermediate' | 'hard';
  paths?: Record<'easy' | 'intermediate' | 'hard', CampaignDifficultyPathState>;
  totalLevels: number;
  releasedStart: number;
  releasedEnd: number;
  releasedCount: number;
  releaseHistory: CampaignReleaseHistoryEntry[];
  pointsPerLevel: number;
  highestUnlockedLevel: number;
  currentLevel: number;
  completedCount: number;
  completedInReleased: number;
  completedAllReleased: boolean;
  levelScore?: number;
  bonusScore?: number;
  totalScore: number;
  totalTimeSeconds: number;
  completedLevels: Record<string, CompletedLevelRecord & { stars?: number }>;
  bonusInterval?: number;
  bonusPointsPerQuestion?: number;
  bonusQuestions?: Record<string, CampaignBonusQuestionRecord>;
  bonusAttemptedCount?: number;
  bonusCorrectCount?: number;
  activeBonus?: CampaignActiveBonusQuestion | null;
  nextBonusAtLevel?: number;
  levelsUntilNextBonus?: number;
}

export interface CampaignAnalyticsStudentRow {
  studentId: string;
  studentName: string;
  studentEmail?: string;
  studentAvatar?: string | null;
  completedCount: number;
  totalCompletedAllTime: number;
  releasedCount: number;
  highestLevel: number;
  scoreEarned: number;
  maxReleasedScore: number;
  progressPct: number;
  totalTimeSeconds: number;
  lastPlayedAt: string | null;
  status: 'Completed' | 'In Progress' | 'Not Started';
  difficultySummary?: string;
}

export interface CampaignAnalyticsData {
  hasDifficultyPaths?: boolean;
  difficultyPaths?: Record<'easy' | 'intermediate' | 'hard', CampaignDifficultyPathState>;
  assignment: {
    id: string;
    classroomId: string;
    title: string;
    dueDate: string | null;
    gameId: GameId;
    gameName: string;
    category: string;
  };
  levelRelease: {
    totalLevels: number;
    releasedStart: number;
    releasedEnd: number;
    releasedCount: number;
    pointsPerLevel: number;
    releaseHistory: CampaignReleaseHistoryEntry[];
  };
  summary: {
    totalStudents: number;
    startedCount: number;
    notStartedCount: number;
    completedReleasedCount: number;
    inProgressCount: number;
    averageLevelCompleted: number;
    averageScore: number;
    highestScore: number;
    completionPct: number;
  };
  students: CampaignAnalyticsStudentRow[];
}

export interface GameAssignmentSettings {
  is_game_library: true;
  library_game_id?: string;
  game_id: GameId;
  game_name: string;
  activity_type?: ActivityType;
  category_id?: ActivityCategory;
  teacher_instructions?: string;
  start_date?: string | null;
  max_attempts?: number | null;
  is_compulsory?: boolean;
  show_scores_to_students?: boolean;
  leaderboard_enabled?: boolean;
  assigned_student_ids?: string[] | null;
  supports_scoring?: boolean;
  unlock_mode?: LevelUnlockMode;
  daily_limit?: number;
  levels?: GameLevelDefinition[];
  game_config?: GameConfig;
  is_campaign_game?: boolean;
  has_difficulty_paths?: boolean;
  allowed_difficulties?: Array<'easy' | 'intermediate' | 'hard'>;
  difficulty_releases?: Record<string, CampaignReleaseConfig>;
  total_levels?: number;
  points_per_level?: number;
  level_release?: CampaignReleaseConfig;
}

export interface SavedLibraryGame {
  id: string;
  teacher_id: string;
  game_id: GameId;
  title: string;
  description: string;
  thumbnail_url: string;
  unlock_mode: LevelUnlockMode;
  daily_limit: number;
  levels: GameLevelDefinition[];
  settings?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CompletedLevelRecord {
  levelId: string;
  levelNumber: number;
  title: string;
  scoreEarned: number;
  maxPoints: number;
  percentage: number;
  timeTakenSeconds: number;
  completedAt: string;
  attempts?: number;
  supportsScoring?: boolean;
  details?: Record<string, unknown> | null;
}

export interface GameCompletionPayload {
  gameId: GameId;
  levelId?: string;
  attemptId?: string;
  completedAt?: string;
  scoreEarned: number;
  maxPoints: number;
  completed: boolean;
  timeTakenSeconds: number;
  details?: Record<string, unknown>;
}

export interface PreservedGameCompletion {
  attemptId: string;
  studentId: string;
  studentName?: string;
  classroomId: string;
  activityId: string;
  activityName: string;
  gameId: GameId;
  levelId?: string;
  score: number;
  scoreEarned: number;
  maxPoints: number;
  totalQuestions: number;
  correctAnswers: number;
  completionPercentage: number;
  timeTakenSeconds: number;
  hintsUsed: number;
  accuracy: number;
  completedAt: string;
  payload: GameCompletionPayload;
}

export interface GameSubmissionResponse {
  success: boolean;
  alreadySubmitted?: boolean;
  pointsAwarded: number;
  existingScore?: number;
  maxPoints: number;
  percentage?: number;
  timeTakenSeconds?: number;
  submissionId?: string | null;
  levelId?: string;
  completedLevelsCount?: number;
  totalLevels?: number;
  totalPointsEarned?: number;
  details?: Record<string, unknown> | null;
  data?: {
    score: number;
    rawScore?: number;
    questionsCompleted?: number;
  };
  message?: string;
  error?: string;
}
