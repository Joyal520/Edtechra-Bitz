// ============================================================================
// EDTECHRA DIGITAL CLASSROOM: MOBILE-FIRST STUDENT DIGITAL BOOK PLAYER
// Apple Books & Kindle inspired reading-first digital learning experience.
// Integrated with Student Course Roadmap, Daily Lesson Release,
// and Encouraging Lesson Completion Celebration Modal.
// ============================================================================

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Award,
  ArrowRight,
  Clock,
  Check,
  Menu,
  X,
  Bookmark,
  Map,
  Lock,
  Pause,
  Edit3,
  Calendar
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Course, CourseEpisode, CourseEnrollment, RoadmapLessonItem } from '@/types/courseStudio';
import { courseStudioService } from '@/services/courseStudioService';
import { CourseContentRenderer, getValidLessonQuestions } from '@/components/course-studio/CourseContentRenderer';
import { CourseRoadmap } from '@/components/course-studio/CourseRoadmap';
import { LessonCompletionModal } from '@/components/course-studio/LessonCompletionModal';
import { TextScale } from '@/utils/courseTextFormatting';
import { getThemePreset, DEFAULT_THEME_ID } from '@/utils/courseThemes';
import { ThemeSelectorPopover } from '@/components/course-studio/ThemeSelectorPopover';
import {
  computeCourseRoadmap,
  formatUnlockDateLabel,
  getDateStringInTimezone,
  getNextDailyUnlockSummary,
  ymdToUtcMs
} from '@/utils/dailyReleaseEngine';
import { LiquidButton } from '@/components/course-studio/liquid';
import { CourseHeroBanner } from '@/components/course-studio/CourseHeroBanner';
import { AnnabelleCinematicHeader } from '@/components/course-studio/AnnabelleCinematicHeader';
import {
  CreepyLegendsStudentView,
  EpisodeNavItem
} from '@/components/course-studio/CreepyLegendsStudentView';
import { BornForTheSkyHeader } from '@/components/course-studio/BornForTheSkyHeader';
import { BornForTheSkyLesson1View } from '@/components/course-studio/BornForTheSkyLesson1View';
import { BornForTheSkyDay3View } from '@/components/course-studio/BornForTheSkyDay3View';
import { FromSkyOceanPlayer } from '@/components/course-studio/FromSkyOceanPlayer';
import { SKY_OCEAN_COURSE_ID } from '@/data/skyOceanCourseData';
import { CoursePlayerSkeleton } from '@/components/course-studio/CoursePlayerSkeleton';
import { CourseCoverModal } from '@/components/course-studio/CourseCoverModal';
import { useAuth } from '@/context/AuthContext';

export const StudentCoursePlayerPage: React.FC = () => {
  const { classroomId, courseId } = useParams<{ classroomId: string; courseId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<CourseEnrollment | null>(null);
  const [studentName, setStudentName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [accessBlockInfo, setAccessBlockInfo] = useState<{
    state: 'locked' | 'upcoming' | 'expired' | 'completed';
    courseTitle?: string | null;
    availableFrom?: string | null;
    dueDate?: string | null;
    completedAt?: string | null;
    finalScore?: number | null;
    finalMaxScore?: number | null;
    message: string;
  } | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState<CourseEpisode | null>(null);
  const [viewMode, setViewMode] = useState<'lesson' | 'roadmap'>('lesson');
  const [showDrawer, setShowDrawer] = useState(false);
  const [themeId, setThemeId] = useState<string>(() => {
    return localStorage.getItem('edtechra_course_theme') || DEFAULT_THEME_ID;
  });
  const [textScale, setTextScale] = useState<TextScale>(() => {
    return (localStorage.getItem('edtechra_reader_scale') as TextScale) || 'md';
  });
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const [completedEpisodeIds, setCompletedEpisodeIds] = useState<Set<string>>(new Set());
  const [completedEpisodesMap, setCompletedEpisodesMap] = useState<Record<string, { completed_at?: string }>>({});
  const [isTeacherPreview, setIsTeacherPreview] = useState(false);
  const [isCoursePaused, setIsCoursePaused] = useState(false);
  const [assignmentAvailableFrom, setAssignmentAvailableFrom] = useState<string | null>(null);
  const [assignmentDueDate, setAssignmentDueDate] = useState<string | null>(null);
  const [unlockLessonsPerRelease, setUnlockLessonsPerRelease] = useState<number>(1);
  const [allowQuestionRetries, setAllowQuestionRetries] = useState(true);
  const [completingEpisode, setCompletingEpisode] = useState(false);

  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [feedbackState, setFeedbackState] = useState<Record<string, { isCorrect: boolean; showExplanation: boolean; selected: string }>>({});
  const [attemptsByQuestionId, setAttemptsByQuestionId] = useState<Record<string, any>>({});
  const [questionProgress, setQuestionProgress] = useState<{ answered: number; total: number }>({ answered: 0, total: 0 });
  const [videoCompletionStatus, setVideoCompletionStatus] = useState<{ allCompleted: boolean; watchedPercent: number; totalVideos: number }>({
    allCompleted: true,
    watchedPercent: 100,
    totalVideos: 0
  });
  const [shortsStage, setShortsStage] = useState<'intro' | 'vocabulary' | 'watch' | 'read' | 'watch_again' | 'challenge' | 'reward' | 'course_complete'>('intro');
  const [coverModalOpen, setCoverModalOpen] = useState(false);

  // Celebration Modal State
  const [celebrationOpen, setCelebrationOpen] = useState(false);
  const [lastCompletedTitle, setLastCompletedTitle] = useState('');
  const [lastCompletedPos, setLastCompletedPos] = useState(1);
  const [lastCompletedPoints, setLastCompletedPoints] = useState(0);
  const [lastCompletedScore, setLastCompletedScore] = useState<{ earned: number; max: number } | null>(null);
  const [lastCompletionBonus, setLastCompletionBonus] = useState(0);
  const [lastCourseCompleted, setLastCourseCompleted] = useState(false);
  const [totalClassroomPoints, setTotalClassroomPoints] = useState<number | undefined>(undefined);
  const [celebratedIds, setCelebratedIds] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [skyOceanChapterScores, setSkyOceanChapterScores] = useState<Record<number, { score: number; maxScore: number; status?: string }>>({});

  const fetchSkyOceanScores = React.useCallback(async () => {
    try {
      if (!supabase) return;
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      const res = await fetch(
        `/api/courses/sky-ocean/state?classroom_id=${encodeURIComponent(classroomId || 'direct')}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.chapters)) {
        const next: Record<number, { score: number; maxScore: number; status?: string }> = {};
        data.chapters.forEach((ch: any) => {
          const idx = ch.chapter_index ?? ch.chapterIndex ?? 0;
          next[idx] = {
            score: ch.score ?? 0,
            maxScore: ch.max_score ?? ch.maxScore ?? 20,
            status: ch.status
          };
        });
        setSkyOceanChapterScores(next);
      }
    } catch {
      // Non-fatal
    }
  }, [classroomId]);

  const mainScrollRef = useRef<HTMLElement>(null);
  const completingEpisodeRef = useRef(false);
  // In-flight question-attempt writes. Lesson completion waits for these so the
  // server-side score (computed from persisted attempts) includes every answer.
  const pendingAttemptsRef = useRef<Set<Promise<unknown>>>(new Set());
  const attemptsByQuestionIdRef = useRef<Record<string, any>>({});

  const handleShortsStageChange = React.useCallback(
    (newStage: 'intro' | 'vocabulary' | 'watch' | 'read' | 'watch_again' | 'challenge' | 'reward' | 'course_complete') => {
      setShortsStage(prevStage => {
        if (prevStage === newStage) return prevStage;
        if (newStage !== 'intro') {
          mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        }
        return newStage;
      });
    },
    []
  );

  const handleProgressChange = React.useCallback((answered: number, total: number) => {
    setQuestionProgress({ answered, total });
  }, []);

  useEffect(() => {
    if (courseId && classroomId) {
      loadCourseAndProgress(courseId, classroomId);
      fetchSkyOceanScores();
    }
  }, [courseId, classroomId, user?.id, fetchSkyOceanScores]);

  const applyAttemptsList = React.useCallback((attempts: any[]) => {
    const answersMap: Record<string, string> = {};
    const feedbackMap: Record<string, { isCorrect: boolean; showExplanation: boolean; selected: string }> = {};
    const scoresMap: Record<string, number> = {};
    const rawMap: Record<string, any> = {};

    (attempts || []).forEach((att: any) => {
      if (att && att.question_id) {
        rawMap[att.question_id] = att;
      }
      if (att.student_answer !== undefined && att.student_answer !== null && String(att.student_answer).trim() !== '') {
        answersMap[att.question_id] = att.student_answer;
        feedbackMap[att.question_id] = {
          isCorrect: att.is_correct,
          showExplanation: true,
          selected: att.student_answer
        };
        scoresMap[att.question_id] = att.is_correct ? (att.points_awarded || 10) : 0;
      }
    });

    attemptsByQuestionIdRef.current = { ...attemptsByQuestionIdRef.current, ...rawMap };
    setAttemptsByQuestionId(prev => ({ ...prev, ...rawMap }));
    setUserAnswers(prev => ({ ...prev, ...answersMap }));
    setFeedbackState(prev => ({ ...prev, ...feedbackMap }));
    setQuestionScores(prev => ({ ...prev, ...scoresMap }));
  }, []);

  useEffect(() => {
    if (courseId && classroomId && selectedEpisode) {
      setShortsStage('intro');
      const initialTotal = getValidLessonQuestions(selectedEpisode.questions).length;
      setQuestionProgress({ answered: 0, total: initialTotal });
      // Only fetch episode attempts if we don't already have attempts loaded for this episode
      const epQuestionIds = (selectedEpisode.questions || []).map(q => q.id);
      const hasCachedAttempts = epQuestionIds.some(qId => Boolean(attemptsByQuestionId[qId]));
      if (!hasCachedAttempts) {
        loadEpisodeAttempts(courseId, classroomId, selectedEpisode.id);
      }
    }
  }, [courseId, classroomId, selectedEpisode?.id]);

  const loadEpisodeAttempts = async (cId: string, clId: string, epId: string) => {
    try {
      const attempts = await courseStudioService.getStudentQuestionAttempts(cId, clId, epId);
      applyAttemptsList(attempts);
    } catch (err) {
      console.error('Failed to load past attempts:', err);
    }
  };

  const loadCourseAndProgress = async (cId: string, clId: string) => {
    // Hydrate synchronously from cache if available for instant initial render
    const cachedCourse = courseStudioService.getCachedCourseSync(cId);
    if (cachedCourse) {
      setCourse(cachedCourse);
      const firstEp = cachedCourse.units?.[0]?.episodes?.[0];
      if (firstEp && !selectedEpisode) {
        setSelectedEpisode(firstEp);
      }
      setLoading(false);
    } else {
      setLoading(true);
    }
    setLoadError(null);
    setAccessBlockInfo(null);

    try {
      // Run course fetch, student progress (including attempts), and user profile lookup in parallel!
      const resolveProfileName = async () => {
        if (!supabase) return;
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const user = sessionData?.session?.user;
          if (!user) return;
          const metaName =
            (user.user_metadata as any)?.full_name ||
            (user.user_metadata as any)?.name ||
            '';
          if (metaName && !metaName.includes('@')) {
            setStudentName(metaName.trim());
            return;
          }
          const { data: profileRow } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .maybeSingle();
          const dbProfileName =
            profileRow?.full_name && !profileRow.full_name.includes('@')
              ? profileRow.full_name.trim()
              : '';
          setStudentName(dbProfileName || metaName);
        } catch {
          // ignore profile name error
        }
      };

      const [courseData, progressData] = await Promise.all([
        courseStudioService.getCourse(cId),
        courseStudioService.getStudentProgress(cId, clId).catch(() => ({
          enrollment: null,
          completedEpisodeIds: [],
          progress_percent: 0,
          total_classroom_points: undefined,
          attempts: []
        })),
        resolveProfileName()
      ]);

      const resolvedAvailableFrom = (progressData as any)?.available_from ?? null;
      const resolvedDueDate = (progressData as any)?.due_date ?? null;
      const resolvedLessonsPerRelease = Math.max(
        1,
        Number((progressData as any)?.unlock_lessons_per_release ?? 1) || 1
      );
      setAssignmentAvailableFrom(resolvedAvailableFrom);
      setAssignmentDueDate(resolvedDueDate);
      setUnlockLessonsPerRelease(resolvedLessonsPerRelease);

      const mergedCourseData: Course = {
        ...courseData,
        daily_release_enabled:
          (progressData as any)?.daily_release_enabled !== undefined
            ? Boolean((progressData as any).daily_release_enabled)
            : courseData.daily_release_enabled,
        daily_release_interval_days:
          (progressData as any)?.daily_release_interval_days ||
          courseData.daily_release_interval_days ||
          1,
        course_start_date:
          (progressData as any)?.course_start_date !== undefined
            ? ((progressData as any).course_start_date || null)
            : (courseData.course_start_date || null),
        course_timezone:
          (progressData as any)?.course_timezone || courseData.course_timezone || 'Asia/Colombo',
        server_time: (progressData as any)?.server_time || courseData.server_time
      };
      (mergedCourseData as any).available_from = resolvedAvailableFrom;
      (mergedCourseData as any).due_date = resolvedDueDate;
      (mergedCourseData as any).unlock_lessons_per_release = resolvedLessonsPerRelease;

      setCourse(mergedCourseData);

      if (Array.isArray((progressData as any)?.attempts) && (progressData as any).attempts.length > 0) {
        applyAttemptsList((progressData as any).attempts);
      }

      const isTeacher = Boolean((progressData as any)?.is_teacher);
      const isPaused = Boolean((progressData as any)?.is_paused) || Boolean(mergedCourseData?.is_paused);
      const resolvedAllowRetries =
        (progressData as any)?.allow_retries !== undefined
          ? Boolean((progressData as any).allow_retries)
          : (mergedCourseData as any)?.allow_retries !== false;
      setIsTeacherPreview(isTeacher);
      setIsCoursePaused(isPaused);
      setAllowQuestionRetries(resolvedAllowRetries);

      if ((progressData as any)?.completedEpisodesMap) {
        setCompletedEpisodesMap((progressData as any).completedEpisodesMap);
      }

      // Restore persistent completed episode states from database
      const completedSet = new Set(progressData.completedEpisodeIds || []);
      setCompletedEpisodeIds(completedSet);
      setCelebratedIds(new Set(completedSet));
      if (typeof (progressData as any).total_classroom_points === 'number') {
        setTotalClassroomPoints((progressData as any).total_classroom_points);
      }

      if (progressData.enrollment) {
        setEnrollment(progressData.enrollment as CourseEnrollment);
      }

      // Compute initial roadmap with actual completed lessons & exact class-specific release state
      const roadmap = computeCourseRoadmap({
        course: mergedCourseData,
        completedEpisodeIds: completedSet,
        completedEpisodesMap: (progressData as any)?.completedEpisodesMap,
        studentStartDate: progressData.enrollment?.created_at || null,
        availableFrom: resolvedAvailableFrom,
        dueDate: resolvedDueDate,
        unlockLessonsPerRelease: resolvedLessonsPerRelease,
        isPaused,
        isTeacher
      });

      if (roadmap.currentAvailableEpisode) {
        const found = findEpisodeById(mergedCourseData, roadmap.currentAvailableEpisode.id);
        if (found) setSelectedEpisode(found);
      } else {
        const firstUnit = mergedCourseData.units?.[0];
        if (firstUnit?.episodes?.[0]) setSelectedEpisode(firstUnit.episodes[0]);
      }
    } catch (err: any) {
      console.error('Failed to load course player:', err);
      if (err?.status === 401 || err?.status === 403) {
        setCourse(null);
        setSelectedEpisode(null);
        const state: 'locked' | 'upcoming' | 'expired' | 'completed' =
          err?.completed || err?.access_state === 'completed'
            ? 'completed'
            : err?.expired || err?.access_state === 'expired'
            ? 'expired'
            : err?.upcoming || err?.access_state === 'upcoming'
            ? 'upcoming'
            : 'locked';
        setAccessBlockInfo({
          state,
          courseTitle: err?.course_title || null,
          availableFrom: err?.available_from || null,
          dueDate: err?.due_date || null,
          completedAt: err?.completed_at || null,
          finalScore: err?.final_score ?? null,
          finalMaxScore: err?.final_max_score ?? null,
          message: err?.message || 'Access restricted.'
        });
        setLoadError(err?.message || 'Access restricted.');
      } else if (!cachedCourse) {
        setLoadError(err.message || 'Access restricted. You do not have permission to access this course.');
      }
    } finally {
      setLoading(false);
    }
  };

  const findEpisodeById = (c: Course, epId: string): CourseEpisode | null => {
    for (const u of c.units || []) {
      for (const ep of u.episodes || []) {
        if (ep.id === epId) return ep;
      }
    }
    return null;
  };

  // Track vertical reading scroll percentage
  const handleScroll = () => {
    if (mainScrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = mainScrollRef.current;
      const progress = scrollHeight <= clientHeight ? 100 : Math.round((scrollTop / (scrollHeight - clientHeight)) * 100);
      setScrollProgress(prev => (prev === progress ? prev : progress));
    }
  };

  // Font size scale cycler with persistence
  const handleScaleDown = () => {
    let next: TextScale = 'md';
    if (textScale === 'xxl') next = 'xl';
    else if (textScale === 'xl') next = 'lg';
    else if (textScale === 'lg') next = 'md';
    else if (textScale === 'md') next = 'sm';
    setTextScale(next);
    localStorage.setItem('edtechra_reader_scale', next);
  };

  const handleScaleUp = () => {
    let next: TextScale = 'md';
    if (textScale === 'sm') next = 'md';
    else if (textScale === 'md') next = 'lg';
    else if (textScale === 'lg') next = 'xl';
    else if (textScale === 'xl') next = 'xxl';
    setTextScale(next);
    localStorage.setItem('edtechra_reader_scale', next);
  };

  const handleThemeChange = (newThemeId: string) => {
    setThemeId(newThemeId);
    localStorage.setItem('edtechra_course_theme', newThemeId);
  };

  // Linearize episodes for progress navigation
  const allEpisodes: Array<{ episode: CourseEpisode; unitTitle: string; unitIndex: number; epIndex: number }> = [];
  (course?.units || []).forEach((u, uIdx) => {
    (u.episodes || []).forEach((ep, epIdx) => {
      allEpisodes.push({ episode: ep, unitTitle: u.title, unitIndex: uIdx + 1, epIndex: epIdx + 1 });
    });
  });

  const currentInfo = allEpisodes.find(item => item.episode.id === selectedEpisode?.id);
  const currentIndex = allEpisodes.findIndex(item => item.episode.id === selectedEpisode?.id);
  const prevItem = currentIndex > 0 ? allEpisodes[currentIndex - 1] : null;
  const nextItem = currentIndex < allEpisodes.length - 1 ? allEpisodes[currentIndex + 1] : null;

  // Compute live roadmap with strict class-specific availability & unlock state
  const roadmapData = course ? computeCourseRoadmap({
    course,
    completedEpisodeIds,
    completedEpisodesMap,
    studentStartDate: enrollment?.created_at || null,
    availableFrom: assignmentAvailableFrom,
    dueDate: assignmentDueDate,
    unlockLessonsPerRelease,
    currentActiveEpisodeId: selectedEpisode?.id || null,
    isPaused: isCoursePaused,
    isTeacher: isTeacherPreview
  }) : null;

  const currentRoadmapItem = roadmapData?.items.find(item => item.id === selectedEpisode?.id);
  const isCurrentEpisodeLocked = Boolean(currentRoadmapItem && (currentRoadmapItem.is_locked || currentRoadmapItem.status === 'locked'));

  const [questionScores, setQuestionScores] = useState<Record<string, number>>({});
  const currentScore = Object.values(questionScores).reduce((sum, pts) => sum + pts, 0);

  const handleQuestionAnswer = async (
    questionId: string,
    answer: string,
    isCorrect: boolean,
    pointsAwarded: number,
    question: any,
    extraData?: any
  ) => {
    if (!courseId || !classroomId || !selectedEpisode) return;

    const effectivePoints =
      extraData?.submission_status === 'flagged_ai' || extraData?.submission_status === 'provider_unavailable'
        ? 0
        : isCorrect
        ? pointsAwarded
        : 0;

    const attemptRecord = {
      question_id: questionId,
      student_answer: answer,
      is_correct: isCorrect,
      points_awarded: effectivePoints,
      ...(extraData || {})
    };
    attemptsByQuestionIdRef.current = {
      ...attemptsByQuestionIdRef.current,
      [questionId]: attemptRecord
    };

    setQuestionScores(prev => ({
      ...prev,
      [questionId]: effectivePoints
    }));
    setAttemptsByQuestionId(prev => ({
      ...prev,
      [questionId]: attemptRecord
    }));

    try {
      const attemptPromise = courseStudioService.recordQuestionAttempt({
        course_id: courseId,
        classroom_id: classroomId,
        episode_id: selectedEpisode.id,
        question_id: questionId,
        student_answer: answer,
        is_correct: isCorrect,
        points_awarded: effectivePoints,
        skill: question?.skill,
        concept: question?.concept,
        difficulty: question?.difficulty,
        word_count: extraData?.word_count,
        submission_status: extraData?.submission_status,
        ai_likelihood_percentage: extraData?.ai_likelihood_percentage,
        ai_confidence: extraData?.ai_confidence,
        assessment_status: extraData?.assessment_status,
        ai_explanation: extraData?.ai_explanation,
        ai_provider: extraData?.ai_provider,
        ai_model: extraData?.ai_model,
        evaluation_feedback: extraData?.evaluation_feedback,
        typing_telemetry: extraData?.typing_telemetry,
        evaluated_at: extraData?.evaluated_at,
        flagged_for_review: extraData?.flagged_for_review
      });
      pendingAttemptsRef.current.add(attemptPromise);
      try {
        await attemptPromise;
      } finally {
        pendingAttemptsRef.current.delete(attemptPromise);
      }
    } catch (err) {
      console.error('Failed to record question attempt telemetry:', err);
    }
  };

  const validEpisodeQuestions = selectedEpisode
    ? getValidLessonQuestions(selectedEpisode.questions)
    : [];
  const totalRequiredQuestions = validEpisodeQuestions.length || questionProgress.total;
  const answeredFromAttemptsRef = validEpisodeQuestions.filter(q =>
    Boolean(attemptsByQuestionIdRef.current[q.id] || attemptsByQuestionId[q.id])
  ).length;
  const answeredQuestionsCount = Math.min(
    Math.max(questionProgress.answered, answeredFromAttemptsRef),
    totalRequiredQuestions
  );
  const isShortsChallengeOrReward = Boolean(
    (selectedEpisode?.blocks || []).some(
      b =>
        b.block_type === 'learn_with_shorts' ||
        (b.block_type === 'youtube_short' && Boolean((b.content as any)?.is_learn_with_shorts))
    ) && (shortsStage === 'challenge' || shortsStage === 'reward' || shortsStage === 'course_complete')
  );
  const areRequiredVideosCompleted =
    videoCompletionStatus.totalVideos === 0 ||
    videoCompletionStatus.allCompleted ||
    isShortsChallengeOrReward ||
    completedEpisodeIds.has(selectedEpisode?.id || '');
  const canCompleteLesson =
    areRequiredVideosCompleted &&
    (totalRequiredQuestions === 0 || answeredQuestionsCount >= totalRequiredQuestions);

  const handleCompleteEpisode = async () => {
    if (!courseId || !classroomId || !selectedEpisode) return;
    if (completingEpisodeRef.current || completingEpisode) return;

    // Enforce video completion & all required questions answered
    if (!areRequiredVideosCompleted) {
      setToastMessage('Please watch at least 90% of the required lesson video before completing this lesson.');
      setTimeout(() => setToastMessage(null), 4000);
      return;
    }
    if (totalRequiredQuestions > 0 && answeredQuestionsCount < totalRequiredQuestions) {
      return;
    }

    const epId = selectedEpisode.id;
    const hasShortBlock = (selectedEpisode.blocks || []).some(
      b =>
        b.block_type === 'learn_with_shorts' ||
        (b.block_type === 'youtube_short' && Boolean((b.content as any)?.is_learn_with_shorts))
    );

    // Teacher Preview Guard: Do NOT record student progress or alter leaderboard points
    if (isTeacherPreview) {
      setCompletedEpisodeIds(prev => new Set([...prev, epId]));
      setCompletedEpisodesMap(prev => ({
        ...prev,
        [epId]: { completed_at: new Date().toISOString() }
      }));
      setCelebratedIds(prev => new Set([...prev, epId]));
      setToastMessage('Teacher Preview: Lesson completed in simulation. No student progress or points were recorded to the database.');
      setTimeout(() => setToastMessage(null), 4000);
      if (!hasShortBlock) {
        handleAfterCelebrationContinue();
      }
      return;
    }

    // Paused Course Guard: Prevent submissions while paused
    if (isCoursePaused) {
      setToastMessage('Course is currently paused by your teacher. Lesson submissions are temporarily on hold.');
      setTimeout(() => setToastMessage(null), 4000);
      return;
    }

    // Class Available From Guard: Prevent completion before class opening date
    if (roadmapData?.isBeforeAvailableFrom && !isTeacherPreview) {
      setToastMessage(
        roadmapData.availableFromLabel
          ? `This course assignment opens on ${roadmapData.availableFromLabel}.`
          : 'This course assignment is not yet available for your class.'
      );
      setTimeout(() => setToastMessage(null), 4000);
      return;
    }

    completingEpisodeRef.current = true;
    setCompletingEpisode(true);

    try {
      // Make sure every answer has been persisted before the server computes the score.
      if (pendingAttemptsRef.current.size > 0) {
        await Promise.allSettled(Array.from(pendingAttemptsRef.current));
      }

      const episodeValidQuestions = getValidLessonQuestions(selectedEpisode.questions);
      const episodeMaxScore = episodeValidQuestions.reduce(
        (sum, q) => sum + Math.max(0, Number(q.points) || 10),
        0
      );
      const episodeEarnedScore = episodeValidQuestions.reduce(
        (sum, q) => sum + (Number(questionScores[q.id]) || 0),
        0
      );
      const episodeAttempts = episodeValidQuestions
        .map(q => attemptsByQuestionIdRef.current[q.id] || attemptsByQuestionId[q.id])
        .filter(Boolean);

      // The server computes the authoritative earned score and max score from persisted
      // question attempts (and validates/syncs episodeAttempts if any attempt request failed).
      const res = await courseStudioService.recordStudentProgress({
        course_id: courseId,
        classroom_id: classroomId,
        episode_id: epId,
        score: episodeEarnedScore,
        max_score: episodeMaxScore,
        question_attempts: episodeAttempts,
        time_spent_seconds: (selectedEpisode.estimated_minutes || 15) * 60
      });

      if (res?.enrollment) {
        setEnrollment(res.enrollment);
      }

      if (typeof res?.total_classroom_points === 'number') {
        setTotalClassroomPoints(res.total_classroom_points);
      }

      setCompletedEpisodeIds(prev => new Set([...prev, epId]));
      setCompletedEpisodesMap(prev => ({
        ...prev,
        [epId]: { completed_at: new Date().toISOString() }
      }));

      const alreadyAwarded = Boolean(res?.already_awarded);
      // Only show what the backend actually confirmed - never a client-side guess.
      const awardedByBackend = typeof res?.points_awarded === 'number' ? res.points_awarded : 0;
      const bonusByBackend = typeof res?.completion_bonus_points === 'number' ? res.completion_bonus_points : 0;
      const isCourseDone = Boolean(res?.course_completed);
      const confirmedScore = typeof res?.earned_score === 'number' && typeof res?.max_score === 'number'
        ? { earned: res.earned_score, max: res.max_score }
        : null;

      // Only trigger celebration modal ONCE when backend confirms new lesson completion & reward
      if (!hasShortBlock) {
        if ((!alreadyAwarded || bonusByBackend > 0) && !celebratedIds.has(epId)) {
          setCelebratedIds(prev => new Set([...prev, epId]));
          setLastCompletedTitle(selectedEpisode.title);
          setLastCompletedPos(selectedEpisode.position || (currentIndex + 1));
          setLastCompletedPoints(awardedByBackend);
          setLastCompletedScore(confirmedScore);
          setLastCompletionBonus(bonusByBackend);
          setLastCourseCompleted(isCourseDone);
          setCelebrationOpen(true);
        } else {
          setCelebratedIds(prev => new Set([...prev, epId]));
          handleAfterCelebrationContinue();
        }
      } else {
        setCelebratedIds(prev => new Set([...prev, epId]));
      }

      return res;
    } catch (err: any) {
      console.error('Failed to mark lesson complete:', err);
      const errMsg = err?.message || 'Failed to complete lesson.';
      setToastMessage(errMsg);
      setTimeout(() => setToastMessage(null), 4500);
    } finally {
      completingEpisodeRef.current = false;
      setCompletingEpisode(false);
    }
  };

  const handleAfterCelebrationContinue = () => {
    setCelebrationOpen(false);

    if (course?.daily_release_enabled) {
      // Daily Release is ON: switch to Roadmap view so student sees next lesson is locked until tomorrow
      setViewMode('roadmap');
    } else {
      // Daily Release is OFF: proceed to next lesson if available
      if (nextItem) {
        setSelectedEpisode(nextItem.episode);
        setViewMode('lesson');
        mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setViewMode('roadmap');
      }
    }
  };

  const handleSelectLessonFromRoadmap = (item: RoadmapLessonItem) => {
    if ((item.status === 'locked' || item.is_locked) && !isTeacherPreview) {
      const msg = item.unlock_message || `Lesson ${item.position} is locked. It will open tomorrow at midnight.`;
      setToastMessage(msg);
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }

    if (course) {
      const found = findEpisodeById(course, item.id);
      if (found) {
        setSelectedEpisode(found);
        setViewMode('lesson');
        mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  if (loading) {
    return <CoursePlayerSkeleton />;
  }

  if (accessBlockInfo?.state === 'completed') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50/70 via-[#fcfaf6] to-white flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl border border-emerald-200 shadow-xl p-8 space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center mx-auto text-3xl shadow-xs">
            🏆
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Course Completed
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              🏆 YOU COMPLETED THIS COURSE!
            </h1>
            {accessBlockInfo.courseTitle && (
              <p className="text-sm font-bold text-[#026fc3]">{accessBlockInfo.courseTitle}</p>
            )}
            <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
              Congratulations! You have successfully completed this course. Your learning journey is complete.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-600">Progress</span>
              <span className="font-black text-emerald-700">100%</span>
            </div>
            {accessBlockInfo.completedAt && (
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">Completion Date</span>
                <span className="font-black text-slate-800">
                  {new Date(accessBlockInfo.completedAt).toLocaleDateString()}
                </span>
              </div>
            )}
            {accessBlockInfo.finalScore !== null && accessBlockInfo.finalScore !== undefined && accessBlockInfo.finalMaxScore ? (
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">Final Score</span>
                <span className="font-black text-emerald-700">
                  {accessBlockInfo.finalScore} / {accessBlockInfo.finalMaxScore}
                </span>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="w-full px-6 py-3 bg-[#026fc3] hover:bg-[#03589e] text-white text-xs font-black rounded-xl shadow-sm cursor-pointer transition-all inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Courses</span>
          </button>
        </div>
      </div>
    );
  }

  if (loadError || accessBlockInfo || !course || !selectedEpisode) {
    const isExpired = accessBlockInfo?.state === 'expired';
    const isUpcoming = accessBlockInfo?.state === 'upcoming';
    return (
      <div className="min-h-screen bg-[#fcfaf6] flex flex-col items-center justify-center p-6 text-center space-y-4 font-sans">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-xs border ${
          isExpired
            ? 'bg-rose-50 text-rose-600 border-rose-200'
            : isUpcoming
            ? 'bg-amber-50 text-amber-600 border-amber-200'
            : 'bg-slate-100 text-slate-600 border-slate-200'
        }`}>
          {isExpired || isUpcoming ? <Clock className="w-8 h-8" /> : <Lock className="w-8 h-8" />}
        </div>
        <div className="space-y-1.5 max-w-md">
          <h2 className="text-xl font-black text-slate-900">
            {isExpired
              ? '⏰ Course Access Expired'
              : isUpcoming
              ? '🕒 Course Not Open Yet'
              : '🔒 Course Locked'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
            {accessBlockInfo?.message || loadError || "🔒 This course hasn't been assigned to you yet. Please contact your teacher."}
          </p>
          {isExpired && accessBlockInfo?.dueDate && (
            <p className="text-xs font-bold text-rose-600 pt-1">
              Deadline was: {new Date(accessBlockInfo.dueDate).toLocaleString()}
            </p>
          )}
          {isUpcoming && accessBlockInfo?.availableFrom && (
            <p className="text-xs font-bold text-amber-700 pt-1">
              Opens on: {new Date(accessBlockInfo.availableFrom).toLocaleString()}
            </p>
          )}
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="px-6 py-2.5 bg-[#026fc3] hover:bg-[#03589e] text-white text-xs font-black rounded-xl shadow-md cursor-pointer transition-all inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Courses</span>
          </button>
        </div>
      </div>
    );
  }

  const isAnnabelleCourse = Boolean(
    course.id === 'e10c7ee9-0007-4000-8000-000000000007' ||
      course.title?.toLowerCase().includes('annabelle')
  );

  const isSkyOceanCourse = Boolean(
    course.id === SKY_OCEAN_COURSE_ID ||
      course.title?.toLowerCase().includes('from sky to the deep ocean')
  );

  const isBornForTheSkyCourse = Boolean(
    course.id === '774af599-7c7e-46b9-9ad9-832a6f45d105' ||
      course.title?.toLowerCase().includes('born for the sky')
  );
  const currentEpisodeDay = selectedEpisode.position || (currentInfo?.epIndex ?? 1);
  const isBornForTheSkyCustomLesson = isBornForTheSkyCourse && currentEpisodeDay !== 2;

  // NOTE: Plain computation (not a hook) — this runs after the early returns above,
  // so calling useMemo here would change the hook count between renders (React #310).
  const annabelleDay = selectedEpisode.position || 1;
  const effectiveThemeId = isSkyOceanCourse
    ? 'midnight-navy'
    : isBornForTheSkyCustomLesson
    ? 'morning-mist'
    : isAnnabelleCourse
    ? // Days 1, 3, 5: Light educational workbook layout with dark, readable text
      // Course cover, Days 2, 4, 6, 7: Premium dark creepy horror
      annabelleDay === 1 || annabelleDay === 3 || annabelleDay === 5
      ? 'morning-mist'
      : 'midnight-navy'
    : themeId;

  const activeTheme = getThemePreset(effectiveThemeId);
  const isEpisodeCompleted = completedEpisodeIds.has(selectedEpisode.id);

  const isLearnWithShortsLesson = (selectedEpisode.blocks || []).some(
    b =>
      b.block_type === 'learn_with_shorts' ||
      (b.block_type === 'youtube_short' && Boolean((b.content as any)?.is_learn_with_shorts))
  );

  const isBitzShortsCourse = Boolean(
    course.id === 'e10c7ee9-0010-4000-8000-000000000010' ||
      course.id === 'e10c7ee9-0020-4000-8000-000000000020' ||
      course.title?.toLowerCase().includes('strange mysteries') ||
      course.title?.toLowerCase().includes('extraordinary mysteries') ||
      isLearnWithShortsLesson
  );

  const useCinematicHeaderCourse = isAnnabelleCourse || isBitzShortsCourse || isSkyOceanCourse;

  const isCreepyLegendsOrVideoCourse = Boolean(
    !useCinematicHeaderCourse && (
        course.id === 'e10c7ee9-0012-4000-8000-000000000012' ||
          course.id === 'ca2e41a8-e929-43a6-940b-ab5ab00bc535' ||
          course.title?.toLowerCase().includes('creepy legends') ||
          (selectedEpisode.blocks || []).some(
            b =>
              b.block_type === 'video' ||
              b.block_type === 'youtube_video' ||
              b.block_type === 'text_video' ||
              Boolean((b.content as any)?.video?.url)
          )
      )
  );

  const episodeNavItems: EpisodeNavItem[] = allEpisodes.map((item, idx) => {
    const roadItem = roadmapData?.items.find(r => r.id === item.episode.id);
    const dayNum = item.episode.position || idx + 1;
    const cleanTitle = item.episode.title.replace(/^Day\s+\d+\s*:\s*/i, '').trim() || item.episode.title;
    return {
      ...item,
      dayNumber: dayNum,
      cleanTitle,
      isCompleted: completedEpisodeIds.has(item.episode.id),
      isLocked: Boolean(roadItem && (roadItem.is_locked || roadItem.status === 'locked') && !isTeacherPreview),
      unlockMessage: roadItem?.unlock_message || null
    };
  });

  const nextUnlockSummary = getNextDailyUnlockSummary(course);
  const nextRoadItem = nextItem ? roadmapData?.items.find(i => i.id === nextItem.episode.id) : null;
  const nextLessonUnlockDateLabel = nextRoadItem?.release_date_str || nextUnlockSummary.nextUnlockDateLabel;
  const nextLessonUnlockCountdown = nextRoadItem?.next_unlock_countdown || nextUnlockSummary.countdownLabel;

  return (
    <div
      data-scale={textScale}
      data-theme={effectiveThemeId}
      data-theme-mode={activeTheme.isDark ? 'dark' : 'light'}
      className={`reader-scale-container course-reader-shell ${activeTheme.isDark ? 'dark' : ''} w-full flex flex-col ${activeTheme.bgGradient} text-theme-primary font-sans antialiased overflow-hidden transition-colors duration-300`}
    >
      {/* 0A. TEACHER PREVIEW MODE BANNER */}
      {isTeacherPreview && (
        <aside aria-label="Teacher preview mode" className="bg-slate-900 text-white px-3 sm:px-6 py-2 text-xs font-bold flex items-center justify-between gap-3 border-b border-indigo-500/40 shrink-0 z-30 shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 text-[10px] font-black uppercase tracking-wider shrink-0">
              Teacher Preview
            </span>
            <span className="hidden sm:inline text-slate-300 text-[11px] truncate">
              Testing course as author. Student progress and leaderboard scores are not recorded.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate(`/course-studio/${courseId}`)}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 shadow-2xs"
            >
              <Edit3 className="w-3 h-3" />
              <span>Edit Course</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(`/classes/${classroomId}`)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1"
            >
              <ArrowLeft className="w-3 h-3" />
              <span className="hidden xs:inline">Classroom</span>
            </button>
          </div>
        </aside>
      )}

      {/* 0B. PAUSED ACCESS BANNER */}
      {isCoursePaused && !isTeacherPreview && (
        <aside aria-label="Course paused" className="bg-amber-500/15 border-b border-amber-500/30 text-amber-900 dark:text-amber-200 px-3 sm:px-6 py-2.5 text-xs font-bold flex items-center gap-2 shrink-0 z-30">
          <Pause className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            <strong>Course Paused:</strong> Your teacher has temporarily paused access to this course. Lessons and exercises are currently on hold.
          </span>
        </aside>
      )}

      {/* 0C. SCHEDULED OPENING BANNER */}
      {!isCoursePaused && !isTeacherPreview && roadmapData?.isBeforeAvailableFrom && (
        <aside aria-label="Course opens soon" className="bg-indigo-500/15 border-b border-indigo-500/30 text-indigo-900 dark:text-indigo-200 px-3 sm:px-6 py-2.5 text-xs font-bold flex items-center gap-2 shrink-0 z-30">
          <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>
            <strong>Scheduled Assignment:</strong> This course opens for your class on{' '}
            <strong>{roadmapData.availableFromLabel}</strong>.
          </span>
        </aside>
      )}
      
      {/* 1. TOP READING PROGRESS LINE */}
      <div className="w-full h-1 bg-current/5 relative shrink-0">
        <div
          className="h-full bg-[var(--theme-accent)] transition-all duration-150 shadow-xs"
          style={{ width: `${viewMode === 'roadmap' ? (roadmapData?.progressPercent || 0) : scrollProgress}%` }}
        />
      </div>

      {/* 2. COMPACT EDITORIAL TOP BAR */}
      <header className={`h-12 sm:h-14 ${activeTheme.headerBg} px-2.5 sm:px-6 flex items-center justify-between gap-1.5 shrink-0 z-20 border-b border-[var(--theme-border-subtle)] text-theme-primary transition-colors`}>
        
        {/* Left: ← Class, Roadmap Toggle, Contents */}
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink-0">
          <LiquidButton
            variant="tertiary"
            size="sm"
            onClick={() => navigate(`/classes/${classroomId}`)}
            icon={<ArrowLeft className="w-3.5 h-3.5 text-[#026fc3]" />}
            title="Back to Class"
            className="!px-2 sm:!px-2.5 !py-1"
          >
            <span className="hidden sm:inline">Class</span>
          </LiquidButton>

          {/* Toggle between Reading & Roadmap */}
          <LiquidButton
            variant={viewMode === 'roadmap' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setViewMode(viewMode === 'lesson' ? 'roadmap' : 'lesson')}
            icon={<Map className="w-3.5 h-3.5" />}
            title="Toggle Course Roadmap"
            className="!px-2 sm:!px-2.5 !py-1"
          >
            <span>{viewMode === 'roadmap' ? 'Lesson' : 'Roadmap'}</span>
          </LiquidButton>

          <LiquidButton
            variant="secondary"
            size="sm"
            onClick={() => setShowDrawer(true)}
            icon={<Menu className="w-3.5 h-3.5" />}
            title="Table of Contents"
            className="!px-2 sm:!px-2.5 !py-1"
          >
            <span className="inline font-bold">Contents</span>
          </LiquidButton>
        </div>

        {/* Center: Chapter Info (Desktop / Tablet) */}
        <div className="text-center truncate px-2 max-w-[160px] md:max-w-xs hidden md:block">
          <p className="text-xs font-serif italic text-current/80 truncate">
            {viewMode === 'roadmap'
              ? `${course.title} • Roadmap`
              : `Lesson ${currentInfo?.epIndex || 1} • ${selectedEpisode.title}`}
          </p>
        </div>

        {/* Right: XP, Progress %, Font Controls (Desktop), Theme Popover, Bookmark */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Class Deadline Pill */}
          {assignmentDueDate && (() => {
            const tz = course.course_timezone || 'Asia/Colombo';
            const dueYmd = getDateStringInTimezone(assignmentDueDate, tz);
            const todayYmd = getDateStringInTimezone(course.server_time || new Date(), tz);
            const pastDue = ymdToUtcMs(todayYmd) > ymdToUtcMs(dueYmd) && (roadmapData?.progressPercent || 0) < 100;
            return (
              <div
                className={`hidden sm:flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                  pastDue
                    ? 'bg-rose-500/15 text-rose-700 border-rose-400/35'
                    : 'bg-sky-500/10 text-sky-800 border-sky-400/30'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span>{pastDue ? `Past Due • ${formatUnlockDateLabel(dueYmd)}` : `Due ${formatUnlockDateLabel(dueYmd)}`}</span>
              </div>
            );
          })()}

          {/* XP Pill */}
          <div
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-amber-500/15 ${
              activeTheme.isDark ? 'text-amber-300' : 'text-amber-900'
            } text-[10px] sm:text-[11px] font-bold border border-amber-400/30 whitespace-nowrap`}
          >
            <Award className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${activeTheme.isDark ? 'text-amber-400' : 'text-amber-600'} shrink-0`} />
            <span>{currentScore} XP</span>
          </div>

          {/* Reading / Roadmap Progress Badge */}
          <span className="hidden min-[380px]:inline text-[11px] font-mono font-bold opacity-80 px-1 py-0.5 whitespace-nowrap">
            {viewMode === 'roadmap' ? `${roadmapData?.progressPercent || 0}%` : `${scrollProgress}%`}
          </span>

          {/* Font Size A- / A+ (Desktop header; on mobile available inside Reading Appearance sheet) */}
          {viewMode === 'lesson' && (
            <div className="hidden sm:flex items-center gap-1">
              <LiquidButton
                variant="tertiary"
                size="sm"
                onClick={handleScaleDown}
                disabled={textScale === 'sm'}
                title="Decrease Font Size"
              >
                A−
              </LiquidButton>
              <LiquidButton
                variant="tertiary"
                size="sm"
                onClick={handleScaleUp}
                disabled={textScale === 'xxl'}
                title="Increase Font Size"
              >
                A+
              </LiquidButton>
            </div>
          )}

          {/* Theme Presets Popover (Desktop Popover + Mobile Bottom Sheet) */}
          <ThemeSelectorPopover
            activeThemeId={effectiveThemeId}
            onSelectTheme={handleThemeChange}
            textScale={textScale}
            onScaleDown={handleScaleDown}
            onScaleUp={handleScaleUp}
            showFontControls={viewMode === 'lesson'}
          />

          {/* Bookmark Toggle */}
          <LiquidButton
            variant="tertiary"
            size="sm"
            onClick={() => setIsBookmarked(!isBookmarked)}
            title="Bookmark this page"
            className="!px-2 !py-1"
            icon={<Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current text-[#026fc3]' : ''}`} />}
          />
        </div>
      </header>

      {/* Floating Non-blocking Toast Message */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md rounded-2xl bg-slate-900/95 backdrop-blur-md border border-amber-400/35 text-white px-4 py-3 shadow-2xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200 reader-meta">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <span className="text-xs sm:text-sm font-semibold leading-snug text-slate-100">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. MAIN CENTRIC VIEWPORT (Roadmap vs Lesson Reader) */}
      <main
        ref={mainScrollRef}
        onScroll={handleScroll}
        className={`course-reader-scroll flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden box-border ${
          viewMode === 'lesson' && isCreepyLegendsOrVideoCourse && !isCurrentEpisodeLocked
            ? 'bg-[#071326] p-0'
            : viewMode === 'lesson' && isLearnWithShortsLesson && !isCurrentEpisodeLocked && shortsStage !== 'intro'
            ? 'px-0 pt-0 pb-16 sm:py-6'
            : viewMode === 'lesson' && isSkyOceanCourse && !isCurrentEpisodeLocked
            ? 'px-0 pt-0 pb-16 md:py-7 md:[--reader-gutter:2rem]'
            : viewMode === 'lesson' && useCinematicHeaderCourse
            ? 'px-0 pt-4 pb-24 sm:py-7 md:py-9 [--reader-gutter:1.125rem] sm:[--reader-gutter:2rem]'
            : 'px-2.5 sm:px-6 md:px-8 pt-4 sm:pt-6 pb-24 sm:py-10 [--reader-gutter:0.625rem] sm:[--reader-gutter:1.5rem]'
        }`}
      >
        {viewMode === 'roadmap' ? (
          <CourseRoadmap
            courseTitle={course.title}
            roadmapItems={roadmapData?.items || []}
            completedCount={roadmapData?.completedLessons || 0}
            totalCount={roadmapData?.totalLessons || 1}
            progressPercent={roadmapData?.progressPercent || 0}
            dailyReleaseEnabled={Boolean(course.daily_release_enabled)}
            onSelectLesson={handleSelectLessonFromRoadmap}
            activeLessonId={selectedEpisode.id}
          />
        ) : isCreepyLegendsOrVideoCourse && !isCurrentEpisodeLocked ? (
          <CreepyLegendsStudentView
            course={course}
            selectedEpisode={selectedEpisode}
            allEpisodes={episodeNavItems}
            completedCount={roadmapData?.completedLessons || completedEpisodeIds.size}
            totalCount={roadmapData?.totalLessons || allEpisodes.length || 1}
            progressPercent={roadmapData?.progressPercent || 0}
            attemptsMap={attemptsByQuestionId}
            isCompleted={isEpisodeCompleted}
            isCompleting={completingEpisode}
            isPreviewMode={isTeacherPreview}
            onSelectEpisode={(ep, locked, unlockMsg) => {
              if (locked && !isTeacherPreview) {
                setToastMessage(unlockMsg || 'This lesson is currently locked.');
                setTimeout(() => setToastMessage(null), 3500);
                return;
              }
              setSelectedEpisode(ep);
              mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRecordAttempt={(question, studentAnswer, isCorrect, pointsAwarded, extraData) =>
              handleQuestionAnswer(question.id, studentAnswer, isCorrect, pointsAwarded, question, extraData)
            }
            onCompleteLesson={handleCompleteEpisode}
            onProgressChange={handleProgressChange}
            onOpenCoverModal={isTeacherPreview ? () => setCoverModalOpen(true) : undefined}
          />
        ) : (
          <div
            className={
              isLearnWithShortsLesson && !isCurrentEpisodeLocked && shortsStage !== 'intro'
                ? 'w-full max-w-full px-0 mx-auto pb-8 box-border min-w-0'
                : isSkyOceanCourse && !isCurrentEpisodeLocked
                ? 'w-full max-w-full px-0 mx-0 pb-8 md:container-fluid md:course-reader md:px-0 box-border min-w-0'
                : useCinematicHeaderCourse
                ? 'container-fluid course-reader px-0 pb-8'
                : isBornForTheSkyCustomLesson
                ? 'w-full max-w-[980px] mx-auto space-y-6 sm:space-y-8 pb-8 box-border min-w-0'
                : 'w-full max-w-[760px] mx-auto space-y-6 sm:space-y-8 pb-8 box-border min-w-0'
            }
          >
            <div
              className={
                isLearnWithShortsLesson && !isCurrentEpisodeLocked && shortsStage !== 'intro'
                  ? 'w-full max-w-full px-0 mx-auto space-y-0'
                  : isSkyOceanCourse && !isCurrentEpisodeLocked
                  ? 'space-y-0 md:course-reader__content md:space-y-8'
                  : useCinematicHeaderCourse
                  ? 'course-reader__content space-y-6 sm:space-y-8'
                  : 'space-y-6 sm:space-y-8'
              }
            >
            {/* ESTABLISHED CINEMATIC HERO & DAY NAVIGATION OR STANDARD HERO BANNER (Shown ONLY on initial intro stage for Learn with Shorts) */}
            {(!(isLearnWithShortsLesson && !isCurrentEpisodeLocked) || shortsStage === 'intro') && (
              useCinematicHeaderCourse ? (
                <div className={isSkyOceanCourse && !isCurrentEpisodeLocked ? 'hidden md:block' : undefined}>
                  <AnnabelleCinematicHeader
                    course={course}
                    selectedEpisode={selectedEpisode}
                    allEpisodes={episodeNavItems}
                    completedCount={roadmapData?.completedLessons || completedEpisodeIds.size}
                    totalCount={roadmapData?.totalLessons || allEpisodes.length || (isBitzShortsCourse ? 10 : 7)}
                    progressPercent={roadmapData?.progressPercent || 0}
                    onSelectEpisode={(ep, locked, unlockMsg) => {
                      if (locked && !isTeacherPreview) {
                        setToastMessage(unlockMsg || 'This lesson is currently locked.');
                        setTimeout(() => setToastMessage(null), 3500);
                        return;
                      }
                      setSelectedEpisode(ep);
                      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onOpenCoverModal={isTeacherPreview ? () => setCoverModalOpen(true) : undefined}
                    chapterScores={isSkyOceanCourse ? skyOceanChapterScores : undefined}
                  />
                </div>
              ) : isBornForTheSkyCustomLesson ? (
                <BornForTheSkyHeader
                  course={course}
                  selectedEpisode={selectedEpisode}
                  allEpisodes={episodeNavItems}
                  completedCount={roadmapData?.completedLessons || completedEpisodeIds.size}
                  totalCount={roadmapData?.totalLessons || allEpisodes.length || 3}
                  progressPercent={roadmapData?.progressPercent || 0}
                  onSelectEpisode={(ep, locked, unlockMsg) => {
                    if (locked && !isTeacherPreview) {
                      setToastMessage(unlockMsg || 'This lesson is currently locked.');
                      setTimeout(() => setToastMessage(null), 3500);
                      return;
                    }
                    setSelectedEpisode(ep);
                    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenCoverModal={isTeacherPreview ? () => setCoverModalOpen(true) : undefined}
                />
              ) : (
                <CourseHeroBanner
                  course={course}
                  completedLessonsCount={roadmapData?.completedLessons || 0}
                  totalLessonsCount={roadmapData?.totalLessons || 1}
                  defaultCollapsed={(selectedEpisode.position || currentInfo?.epIndex || 1) > 1}
                  onStartOrContinue={() => {
                    const el = document.getElementById('student-lesson-header');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              )
            )}

            <article
              className={
                isLearnWithShortsLesson && !isCurrentEpisodeLocked && shortsStage !== 'intro'
                  ? 'w-full max-w-full px-0 mx-auto space-y-0 box-border min-w-0'
                  : useCinematicHeaderCourse
                  ? 'course-reader__lesson w-full space-y-6 sm:space-y-8 box-border min-w-0'
                  : 'w-full mx-auto space-y-6 sm:space-y-10 box-border min-w-0'
              }
            >

            {/* EDITORIAL LESSON HEADER (Hidden for unlocked Learn with Shorts lessons so Stage 1 Intro Screen stands alone) */}
            {isLearnWithShortsLesson && !isCurrentEpisodeLocked ? (
              <div id="student-lesson-header" />
            ) : (
            <header
              id="student-lesson-header"
              className={
                useCinematicHeaderCourse
                  ? 'course-reader__header w-full text-left'
                  : 'w-full space-y-2 sm:space-y-3 pb-4 sm:pb-6 border-b border-[var(--theme-border-subtle)] text-left'
              }
            >
              <div
                className={
                  useCinematicHeaderCourse
                    ? 'course-reader__meta flex flex-wrap items-center gap-2'
                    : 'flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-theme-accent reader-meta'
                }
              >
                <span>LESSON {String(selectedEpisode.position || currentInfo?.epIndex || 1).padStart(2, '0')}</span>
                <span className="opacity-40">•</span>
                <span className="opacity-85 text-theme-secondary">{currentInfo?.unitTitle || 'Unit 1'}</span>
                <span className="opacity-40">•</span>
                <span className="opacity-85 text-theme-secondary flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-theme-accent" />
                  {selectedEpisode.estimated_minutes || 15} min read
                </span>
                {isEpisodeCompleted && (
                  <span
                    className={`px-2 py-0.5 rounded-full bg-emerald-500/15 ${
                      activeTheme.isDark ? 'text-emerald-300' : 'text-emerald-800'
                    } text-[10px] font-bold flex items-center gap-1 border border-emerald-500/30`}
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Done
                  </span>
                )}
              </div>

              <h1
                className={
                  useCinematicHeaderCourse
                    ? 'course-reader__title text-left'
                    : 'font-extrabold tracking-tight text-theme-primary leading-[1.15] text-left reader-title'
                }
              >
                {selectedEpisode.title}
              </h1>

              {course.short_description && !isBitzShortsCourse && (
                <p
                  className={
                    isAnnabelleCourse
                      ? 'course-reader__intro text-left mb-0'
                      : 'text-base sm:text-lg text-theme-secondary font-serif italic text-left max-w-xl reader-quote'
                  }
                >
                  {isAnnabelleCourse ? course.short_description : `“${course.short_description}”`}
                </p>
              )}
            </header>
            )}

            {isCurrentEpisodeLocked ? (
              <div className="py-10 sm:py-16 px-4">
                <div className="relative max-w-md mx-auto rounded-3xl overflow-hidden bg-gradient-to-b from-slate-900/95 to-slate-950/95 border border-white/15 shadow-2xl p-7 sm:p-9 text-center space-y-5">
                  <div className="w-16 h-16 rounded-2xl bg-amber-400/15 text-amber-300 flex items-center justify-center mx-auto border border-amber-400/30 shadow-[0_0_24px_rgba(251,191,36,0.18)]">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-amber-300 text-[10px] font-extrabold uppercase tracking-[0.16em]">
                      Scheduled Unlock
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      This Lesson is Locked
                    </h3>
                    <p className="text-sm text-slate-300 font-medium leading-relaxed">
                      {currentRoadmapItem?.unlock_message || 'Daily Lesson Unlock is active for this course. This lesson will unlock tomorrow.'}
                    </p>
                    {currentRoadmapItem?.release_date_str && (
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400/10 border border-amber-400/25 text-xs font-bold text-amber-300 mt-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          Unlocks {currentRoadmapItem.release_date_str}
                          {currentRoadmapItem.next_unlock_countdown ? ` • ${currentRoadmapItem.next_unlock_countdown}` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setViewMode('roadmap')}
                      className="w-full sm:w-auto px-6 py-3 bg-[#026fc3] hover:bg-[#0381e2] text-white text-xs sm:text-sm font-black rounded-2xl shadow-lg transition-all active:scale-[0.99] cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <span>View Course Roadmap</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {isSkyOceanCourse ? (
                  <FromSkyOceanPlayer
                    classroomId={classroomId || 'direct'}
                    chapterIndex={Math.max(0, Math.min(4, currentIndex >= 0 ? currentIndex : 0))}
                    onBack={() => navigate(-1)}
                    onSelectChapter={(idx) => {
                      const target = allEpisodes[idx]?.episode;
                      if (target) {
                        setSelectedEpisode(target);
                        setViewMode('lesson');
                        mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    onProgressSynced={(completedIds) => {
                      setCompletedEpisodeIds(new Set(completedIds));
                      fetchSkyOceanScores();
                    }}
                  />
                ) : isBornForTheSkyCustomLesson && currentEpisodeDay === 1 ? (
                  <BornForTheSkyLesson1View
                    key={selectedEpisode.id}
                    blocks={selectedEpisode.blocks || []}
                    questions={selectedEpisode.questions || []}
                    userAnswers={userAnswers}
                    feedbackState={feedbackState}
                    isLessonCompleted={isEpisodeCompleted}
                    allowQuestionRetries={allowQuestionRetries}
                    onQuestionAnswer={handleQuestionAnswer}
                    onProgressChange={handleProgressChange}
                  />
                ) : isBornForTheSkyCustomLesson && currentEpisodeDay === 3 ? (
                  <BornForTheSkyDay3View
                    key={selectedEpisode.id}
                    blocks={selectedEpisode.blocks || []}
                    questions={selectedEpisode.questions || []}
                    userAnswers={userAnswers}
                    feedbackState={feedbackState}
                    isLessonCompleted={isEpisodeCompleted}
                    onQuestionAnswer={handleQuestionAnswer}
                    onProgressChange={handleProgressChange}
                  />
                ) : (
                  /* SHARED EDITORIAL CONTENT RENDERER */
                  <CourseContentRenderer
                    key={selectedEpisode.id}
                    blocks={selectedEpisode.blocks || []}
                    questions={selectedEpisode.questions || []}
                    isStudentView={true}
                    textScale={textScale}
                    themeId={effectiveThemeId}
                    courseId={course.id}
                    classroomId={classroomId}
                    episodeId={selectedEpisode.id}
                    userId={user?.id}
                    courseTitle={course.title}
                    courseCoverUrl={course.cover_image_url || (course.title?.toLowerCase().includes('extraordinary mysteries') ? '/images/extraordinary-mysteries-cover.jpg' : isBitzShortsCourse ? '/images/creepy-legends-cover.jpg' : undefined)}
                    lessonTitle={selectedEpisode.title}
                    userAnswers={userAnswers}
                    feedbackState={feedbackState}
                    onQuestionAnswer={handleQuestionAnswer}
                    onCompleteLesson={handleCompleteEpisode}
                    onNextLesson={
                      nextItem
                        ? () => {
                            if (course.daily_release_enabled && nextRoadItem?.is_locked && !isTeacherPreview) {
                              setToastMessage(nextRoadItem.unlock_message || 'Your next lesson will unlock tomorrow.');
                              setTimeout(() => setToastMessage(null), 3500);
                              setViewMode('roadmap');
                              return;
                            }
                            setSelectedEpisode(nextItem.episode);
                            setViewMode('lesson');
                            mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        : undefined
                    }
                    onReturnToCourse={() => setViewMode('roadmap')}
                    onQuitLesson={() => setViewMode('roadmap')}
                    hasNextLesson={Boolean(nextItem)}
                    isLessonCompleted={isEpisodeCompleted}
                    allowQuestionRetries={allowQuestionRetries}
                    dailyReleaseEnabled={Boolean(course.daily_release_enabled)}
                    courseStartDate={course.course_start_date || null}
                    dailyReleaseIntervalDays={course.daily_release_interval_days || 1}
                    nextUnlockDateLabel={nextLessonUnlockDateLabel}
                    nextUnlockCountdown={nextLessonUnlockCountdown}
                    onShortsStageChange={handleShortsStageChange}
                    onProgressChange={handleProgressChange}
                    onVideoCompletionChange={setVideoCompletionStatus}
                    isCourseReader={useCinematicHeaderCourse}
                  />
                )}

            {/* ============================================================== */}
            {/* FINAL LESSON COMPLETION & NAVIGATION ACTION AREA               */}
            {/* ============================================================== */}
            {!isLearnWithShortsLesson && !isSkyOceanCourse && (
            <footer
              data-testid="lesson-final-action-area"
              className="w-full pt-6 sm:pt-8 mt-6 sm:mt-10 border-t border-[var(--theme-border-subtle)] space-y-4"
            >
              {/* Question Completion Gate Banner (shown when lesson has required questions) */}
              {totalRequiredQuestions > 0 && (
                <div className="w-full surface-card rounded-2xl p-4 sm:p-5 border border-[var(--theme-border-primary)] space-y-3 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-theme-primary">
                      Lesson Progress: {answeredQuestionsCount} / {totalRequiredQuestions} Questions Answered
                    </span>
                    <span className="text-xs font-mono font-bold text-theme-accent">
                      {Math.round((answeredQuestionsCount / totalRequiredQuestions) * 100)}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2 rounded-full bg-[var(--theme-surface-subtle)] border border-[var(--theme-border-subtle)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        canCompleteLesson
                          ? 'bg-emerald-500'
                          : 'bg-linear-to-r from-[#026fc3] to-[#38bdf8]'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.round((answeredQuestionsCount / totalRequiredQuestions) * 100))}%`
                      }}
                    />
                  </div>

                  {/* Status / Helper Message */}
                  {canCompleteLesson ? (
                    <div
                      className={`flex items-center gap-1.5 text-xs sm:text-sm font-bold ${
                        activeTheme.isDark ? 'text-emerald-400' : 'text-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>✓ All questions answered</span>
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm font-medium text-theme-secondary">
                      Answer all questions to continue.
                    </p>
                  )}
                </div>
              )}

              {/* Bottom Navigation & Complete Lesson Controls */}
              <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setViewMode('roadmap')}
                  className="text-xs font-bold text-theme-accent hover:underline flex items-center justify-center sm:justify-start gap-1.5 py-2 cursor-pointer"
                >
                  <Map className="w-3.5 h-3.5" />
                  <span>View Course Roadmap</span>
                </button>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  {prevItem && (
                    <LiquidButton
                      variant="secondary"
                      size="md"
                      onClick={() => {
                        setSelectedEpisode(prevItem.episode);
                        mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      icon={<ArrowLeft className="w-4 h-4" />}
                      className="flex-1 sm:flex-initial"
                    >
                      Previous
                    </LiquidButton>
                  )}

                  {canCompleteLesson ? (
                    <LiquidButton
                      variant="emerald"
                      size="md"
                      onClick={handleCompleteEpisode}
                      disabled={completingEpisode}
                      loading={completingEpisode}
                      icon={<Check className="w-4 h-4 stroke-[3]" />}
                      iconRight={nextItem ? <ArrowRight className="w-4 h-4" /> : undefined}
                      className="flex-1 sm:flex-initial shadow-md"
                    >
                      {nextItem ? 'Complete Lesson' : 'Complete Course'}
                    </LiquidButton>
                  ) : (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      title="Answer all questions to unlock lesson completion"
                      className="flex-1 sm:flex-initial min-h-[44px] px-6 py-2.5 rounded-full font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 bg-[var(--theme-surface-subtle)] text-theme-muted border border-[var(--theme-border-primary)] opacity-60 cursor-not-allowed select-none"
                    >
                      <span>{nextItem ? 'Complete Lesson' : 'Complete Course'}</span>
                    </button>
                  )}
                </div>
              </div>
            </footer>
            )}
          </>
        )}

          </article>
            </div>
          </div>
        )}
      </main>

      {/* 4. SLIDE-OVER TABLE OF CONTENTS (DRAWER) */}
      {showDrawer && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            onClick={() => setShowDrawer(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
          />

          {/* Drawer Panel */}
          <div className={`relative w-80 max-w-[85vw] h-full ${activeTheme.bgGradient} ${activeTheme.text} border-r ${activeTheme.cardBorder} p-5 sm:p-6 flex flex-col shadow-2xl z-10 animate-in slide-in-from-left duration-200 box-border`}>
            <div className="flex items-center justify-between pb-3 border-b border-current/15">
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#026fc3]">
                  Table of Contents {enrollment?.progress_percent ? `• ${Math.round(enrollment.progress_percent)}%` : ''}
                </p>
                <h3 className="text-base font-bold truncate max-w-[200px]">{course.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-current/10 text-current cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-3">
              {(course.units || []).map((unit, uIdx) => (
                <div key={unit.id} className="space-y-1.5">
                  <div className="text-xs font-black text-current/60 uppercase tracking-wider px-2">
                    Unit {uIdx + 1}: {unit.title}
                  </div>
                  <div className="space-y-1">
                    {(unit.episodes || []).map(ep => {
                      const isSelected = selectedEpisode.id === ep.id;
                      const isDone = completedEpisodeIds.has(ep.id);
                      const roadItem = roadmapData?.items.find(i => i.id === ep.id);
                      const isLocked = roadItem?.is_locked;

                      return (
                        <button
                          key={ep.id}
                          type="button"
                          disabled={isLocked}
                          onClick={() => {
                            setSelectedEpisode(ep);
                            setViewMode('lesson');
                            setShowDrawer(false);
                            mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-full p-2.5 rounded-xl text-left text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isSelected
                              ? 'bg-[#026fc3] text-white shadow-xs'
                              : isDone
                              ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20'
                              : 'hover:bg-current/10 text-current'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            {isDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : isLocked ? (
                              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            ) : (
                              <BookOpen className="w-3.5 h-3.5 text-current/60 shrink-0" />
                            )}
                            <span className="truncate">{ep.title}</span>
                          </div>
                          <span className="text-[10px] opacity-75 shrink-0">
                            {isLocked ? `🔒 Day ${roadItem?.release_day}` : `${ep.estimated_minutes || 15}m`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. ENCOURAGING LESSON COMPLETION CELEBRATION MODAL */}
      <LessonCompletionModal
        isOpen={celebrationOpen}
        onClose={() => setCelebrationOpen(false)}
        studentName={studentName}
        lessonTitle={lastCompletedTitle}
        lessonPosition={lastCompletedPos}
        pointsEarned={lastCompletedPoints}
        earnedScore={lastCompletedScore?.earned}
        maxScore={lastCompletedScore?.max}
        totalLeaderboardPoints={totalClassroomPoints}
        progressPercent={roadmapData?.progressPercent || 0}
        completedLessonsCount={roadmapData?.completedLessons || 1}
        totalLessonsCount={roadmapData?.totalLessons || 1}
        dailyReleaseEnabled={Boolean(course.daily_release_enabled)}
        courseTitle={course.title}
        courseCompleted={lastCourseCompleted}
        completionBonusPoints={lastCompletionBonus}
        isPreviewMode={isTeacherPreview}
        onContinue={handleAfterCelebrationContinue}
      />

      {/* 6. COURSE COVER MODAL (Teacher Preview) */}
      {course && (
        <CourseCoverModal
          isOpen={coverModalOpen}
          course={course}
          onClose={() => setCoverModalOpen(false)}
          onSuccess={updated => {
            setCourse(prev => (prev ? { ...prev, ...updated } : prev));
          }}
        />
      )}

    </div>
  );
};
