import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Award,
  Sparkles,
  Plus,
  ArrowRight,
  ArrowLeft,
  Copy,
  Check,
  MessageSquareShare,
  Users,
  BookOpen,
  Clock,
  FileText,
  MoreHorizontal,
  Link2,
  UserPlus,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Settings,
  GraduationCap,
  Trophy,
  Flame,
  Pencil,
  Camera
} from 'lucide-react';
import { GameLibraryModal } from '@/components/classes/games/GameLibraryModal';
import { GamePlayerModal } from '@/components/classes/games/GamePlayerModal';
import { GameLevelSelectModal } from '@/components/classes/games/GameLevelSelectModal';
import { CourseGamePlayerModal } from '@/components/course-studio/games/CourseGamePlayerModal';
import { AmbientDustParticles } from '@/components/classes/champions/AmbientDustParticles';
import type {
  CompletedLevelRecord,
  GameAssignmentSettings,
  GameConfig,
  GameId,
  GameLevelDefinition,
  LevelUnlockMode,
  SavedLibraryGame
} from '@/types/gameLibrary';
import {
  evaluateLevelsForStudent,
  getLevelQuestionCount,
  isAssignmentPublished,
  isAssignmentStarted,
  isStudentAssignedToActivity,
  normalizeAssignmentLevels,
  parseStudentLevelProgress
} from '@/utils/gameLevelUtils';
import { getGameCatalogItem } from '@/services/gameLibraryService';
import {
  Classroom,
  ClassroomMember,
  ClassroomInvite,
  Assignment,
  AssignmentSubmission,
  ClassroomMessage,
  ContentBucket,
  ClassroomExam,
  ClassroomLeaderboardEntry,
  ClassroomStats as IClassroomStats
} from '@/types/classroom';
import { LiveQuiz, LiveQuizSession } from '@/types/liveQuiz';
import { classroomService } from '@/services/classroomService';
import { assignmentService } from '@/services/assignmentService';
import { classroomPointsService } from '@/services/classroomPointsService';
import { supabase } from '@/lib/supabase';
import { classroomMessageService } from '@/services/classroomMessageService';
import { classroomResourceService } from '@/services/classroomResourceService';
import { classroomExamService } from '@/services/classroomExamService';
import { liveQuizService } from '@/services/liveQuizService';
import { aiChallengeService } from '@/services/aiChallengeService';
import { useAuth } from '@/context/AuthContext';

import {
  CreateCourseIllustration,
  BotanicalPaperCutFrame,
  CourseCardLeaves
} from '@/components/classes/ClassroomIllustrations';

import { AssignmentList } from '@/components/classes/AssignmentList';
import { StudentRoster } from '@/components/classes/StudentRoster';
import { ClassroomLeaderboard } from '@/components/classes/ClassroomLeaderboard';
import { ClassroomMessages } from '@/components/classes/ClassroomMessages';
import { ClassroomResources } from '@/components/classes/ClassroomResources';
import { StudentSubmitModal } from '@/components/classes/StudentSubmitModal';
import { SubmissionListModal } from '@/components/classes/SubmissionListModal';
import { CreateTaskModal } from '@/components/classes/tasks/CreateTaskModal';
import { OCRGradingModal } from '@/components/classes/OCRGradingModal';
import { ExamPlatformModal } from '@/components/exam/ExamPlatformModal';
import { AssessmentTypeSelectionModal } from '@/components/exam/entry/AssessmentTypeSelectionModal';
import { ExamLibraryModal } from '@/components/exam/library/ExamLibraryModal';
import { AITeachingIntelligenceModal, ModalTab } from '@/components/classes/AITeachingIntelligenceModal';
import { LiveQuizBankModal } from '@/components/classes/live-quiz/LiveQuizBankModal';
import { CreateLiveQuizModal } from '@/components/classes/live-quiz/CreateLiveQuizModal';
import { LiveQuizLaunchDecisionModal } from '@/components/classes/live-quiz/LiveQuizLaunchDecisionModal';
import { ChallengeListModal } from '@/components/classes/challenges/ChallengeListModal';
import { TaskDashboardModal } from '@/components/classes/tasks/TaskDashboardModal';
import { TaskWorkspaceModal } from '@/components/classes/tasks/TaskWorkspaceModal';
import { QuickAssessmentModal } from '@/components/classes/tasks/QuickAssessmentModal';
import { StudentAssessmentHistoryModal } from '@/components/classes/StudentAssessmentHistoryModal';
import { ClassroomDangerZone } from '@/components/classes/ClassroomDangerZone';
import { CourseClassroomAssignment } from '@/types/courseStudio';
import { courseStudioService } from '@/services/courseStudioService';
import { getQuizCover, DEFAULT_QUIZ_COVER } from '@/utils/quizCover';
import { StudentReportModal } from '@/components/classes/student/StudentReportModal';
import { EditClassroomModal } from '@/components/classes/EditClassroomModal';
import { getClassroomTheme } from '@/utils/classroomThemes';
import { DEFAULT_CLASSROOM_HEADER_IMAGE, getClassroomHeaderImage } from '@/utils/classroomCovers';
import { ClassroomCoursesSection } from '@/components/classes/ClassroomCoursesSection';
import { AssignCourseToClassModal } from '@/components/classes/AssignCourseToClassModal';
import { TodaysMotivationBanner } from '@/components/classes/motivation/TodaysMotivationBanner';
import { ClassroomSplashScreen } from '@/components/classes/ClassroomSplashScreen';
import { ClassroomOptionsDropdown } from '@/components/classes/ClassroomOptionsDropdown';

type TabType = 'overview' | 'assignments' | 'roster' | 'stream' | 'resources' | 'leaderboard' | 'exams' | 'courses';

export const ClassroomDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, isTeacher: authIsTeacher, isLoading: authLoading } = useAuth();

  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [invite, setInvite] = useState<ClassroomInvite | null>(null);
  const [members, setMembers] = useState<ClassroomMember[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [messages, setMessages] = useState<ClassroomMessage[]>([]);
  const [buckets, setBuckets] = useState<ContentBucket[]>([]);
  const [exams, setExams] = useState<ClassroomExam[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [classroomCourses, setClassroomCourses] = useState<CourseClassroomAssignment[]>([]);
  const [leaderboard, setLeaderboard] = useState<ClassroomLeaderboardEntry[]>([]);
  const [stats, setStats] = useState<IClassroomStats>({
    total_students: 0,
    total_assignments: 0,
    total_submissions: 0,
    average_completion_percent: 0,
    average_score: 0
  });

  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(12);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType | null>(null);

  // Invite code copied feedback
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [optionsMenuSource, setOptionsMenuSource] = useState<'mobile' | 'desktop' | null>(null);
  const optionsMenuRef = useRef<HTMLDivElement>(null);
  const mobileOptionsMenuRef = useRef<HTMLDivElement>(null);

  // Modals state
  const [activeSubmitAssignment, setActiveSubmitAssignment] = useState<Assignment | null>(null);
  const [activeReviewAssignment, setActiveReviewAssignment] = useState<Assignment | null>(null);
  const [activityHubOpen, setActivityHubOpen] = useState(false);
  const [taskWorkspaceOpen, setTaskWorkspaceOpen] = useState(false);
  const [taskDashboardOpen, setTaskDashboardOpen] = useState(false);
  const [quickAssessmentOpen, setQuickAssessmentOpen] = useState(false);
  const [ocrModalOpen, setOcrModalOpen] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState<ClassroomExam | null>(null);
  const [assessmentTypeModalOpen, setAssessmentTypeModalOpen] = useState(false);
  const [examLibraryOpen, setExamLibraryOpen] = useState(false);
  const [copiedExamCardId, setCopiedExamCardId] = useState<string | null>(null);
  const [aiReportModalOpen, setAiReportModalOpen] = useState(false);
  const [aiReportInitialTab, setAiReportInitialTab] = useState<ModalTab>('intelligence');
  const [studentAssessmentHistoryOpen, setStudentAssessmentHistoryOpen] = useState(false);
  const [studentReportModalOpen, setStudentReportModalOpen] = useState(false);
  const [studentReportInitialTab, setStudentReportInitialTab] = useState<'results' | 'corrected' | 'progress' | 'achievements'>('results');
  const [editClassroomModalOpen, setEditClassroomModalOpen] = useState(false);
  const [editModalInitialTab, setEditModalInitialTab] = useState<'details' | 'card' | 'header'>('details');
  const [assignCourseModalOpen, setAssignCourseModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live Quiz State
  const [liveQuizBankOpen, setLiveQuizBankOpen] = useState(false);
  const [createLiveQuizOpen, setCreateLiveQuizOpen] = useState(false);
  const [quizToEdit, setQuizToEdit] = useState<LiveQuiz | null>(null);
  const [launchDecisionModalOpen, setLaunchDecisionModalOpen] = useState(false);
  const [quizToLaunch, setQuizToLaunch] = useState<LiveQuiz | null>(null);
  const [activeLiveQuizSession, setActiveLiveQuizSession] = useState<LiveQuizSession | null>(null);
  const [isJoiningLiveQuiz, setIsJoiningLiveQuiz] = useState(false);
  const [scheduledCountdownText, setScheduledCountdownText] = useState('');

  // AI Challenge Competition State
  const [challengeListModalOpen, setChallengeListModalOpen] = useState(false);

  // Game Library Phase 1 State
  const [gameLibraryModalOpen, setGameLibraryModalOpen] = useState(false);
  const [initialGameIdForLibrary, setInitialGameIdForLibrary] = useState<GameId | null>(null);
  const [editingSavedGame, setEditingSavedGame] = useState<SavedLibraryGame | null>(null);
  const [libraryRefreshKey, setLibraryRefreshKey] = useState(0);
  const [activeCourseGameAssignmentId, setActiveCourseGameAssignmentId] = useState<string | null>(null);
  const [activeGameAssignment, setActiveGameAssignment] = useState<Assignment | null>(null);
  const [publishingAssignmentId, setPublishingAssignmentId] = useState<string | null>(null);
  const [recentLevelCompletions, setRecentLevelCompletions] = useState<
    Record<string, Record<string, CompletedLevelRecord>>
  >({});
  const [activeGamePlay, setActiveGamePlay] = useState<{
    gameId: GameId;
    title: string;
    config: GameConfig;
    assignmentId?: string;
    levelId?: string;
    levelNumber?: number;
    levelTitle?: string;
    questionCount?: number;
    maxPoints: number;
    isPreview: boolean;
    alreadyCompletedScore?: number | null;
    alreadyCompletedRecord?: CompletedLevelRecord | null;
  } | null>(null);

  const activeGamePlayRef = useRef(false);
  activeGamePlayRef.current = Boolean(activeGamePlay);
  const pendingGameRefreshRef = useRef(false);
  const toastTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const showTransientToast = (msg: string, ms = 4000) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      toastTimeoutRef.current = null;
      setToastMessage(null);
    }, ms);
  };

  const handleCloseGamePlay = () => {
    setActiveGamePlay(null);
    if (pendingGameRefreshRef.current) {
      pendingGameRefreshRef.current = false;
      loadAllClassroomData(true);
      refreshLeaderboard().catch(() => {});
    }
  };

  // Quick Assignment Creation Inline State
  const [showQuickCreateTask, setShowQuickCreateTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskInstructions, setTaskInstructions] = useState('');
  const [taskPoints, setTaskPoints] = useState(100);
  const [taskDueDate, setTaskDueDate] = useState('');
  const [isCreatingTask, setIsCreatingTask] = useState(false);

  const tabSectionRef = useRef<HTMLDivElement>(null);

  const effectiveLiveQuizState = liveQuizService.getEffectiveSessionState(activeLiveQuizSession);
  const scheduledTimeStr = activeLiveQuizSession?.scheduled_start_at || activeLiveQuizSession?.started_at;

  const isTeacher = Boolean(
    !loading && classroom && (
      classroom.teacher_id === user?.id ||
      classroom.user_role === 'teacher' ||
      (authIsTeacher && classroom.user_role !== 'student')
    )
  );

  // Ref to prevent duplicate auto-join navigations
  const scheduledAutoJoinRef = useRef(false);

  // Live countdown ticker for scheduled session banner
  useEffect(() => {
    if (effectiveLiveQuizState !== 'scheduled' || !scheduledTimeStr) {
      setScheduledCountdownText('');
      scheduledAutoJoinRef.current = false;
      return;
    }

    const updateCountdown = async () => {
      const diffMs = new Date(scheduledTimeStr).getTime() - Date.now();
      if (diffMs <= 0) {
        setScheduledCountdownText('00:00');

        // Re-fetch active session — GET /active-session now auto-transitions the session server-side
        if (id && !scheduledAutoJoinRef.current) {
          scheduledAutoJoinRef.current = true;
          try {
            const freshSession = await liveQuizService.getActiveSessionForClassroom(id);
            if (freshSession) {
              setActiveLiveQuizSession(freshSession);

              // Auto-navigate STUDENTS directly into the quiz when it becomes live (never auto-join the host teacher)
              const isHostUser = freshSession.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher;
              if (!isHostUser && (freshSession.status === 'in_progress' || freshSession.status === 'reveal')) {
                const studentName = profile?.full_name || profile?.name || user?.email?.split('@')[0] || 'Student';
                await liveQuizService.joinSession({
                  session_id: freshSession.id,
                  display_name: studentName,
                  avatar_url: profile?.avatar_url || profile?.avatarUrl || undefined
                });
                navigate(`/classes/${id}/live-quiz/play/${freshSession.id}`, {
                  state: {
                    initialSession: {
                      ...freshSession,
                      status: 'in_progress',
                      current_question_index: freshSession.current_question_index ?? 0
                    }
                  }
                });
                return;
              }
            }
          } catch {
            // Network error — student will see the updated banner on next 5s poll
          }
        }
        return;
      }
      const totalSec = Math.ceil(diffMs / 1000);
      const hours = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      if (hours > 0) {
        setScheduledCountdownText(`${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
      } else {
        setScheduledCountdownText(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [effectiveLiveQuizState, scheduledTimeStr, id, isTeacher, profile, user, navigate]);

  const handleOpenLaunchDecision = (quiz: LiveQuiz) => {
    setLiveQuizBankOpen(false);
    setCreateLiveQuizOpen(false);
    setQuizToLaunch(quiz);
    setLaunchDecisionModalOpen(true);
  };

  const handleOpenCreateQuiz = () => {
    setQuizToEdit(null);
    setLiveQuizBankOpen(false);
    setCreateLiveQuizOpen(true);
  };

  const handleEditQuizFromBank = (quiz: LiveQuiz) => {
    setQuizToEdit(quiz);
    setLiveQuizBankOpen(false);
    setCreateLiveQuizOpen(true);
  };

  const handleLaunchNow = async (selectedQuiz: LiveQuiz) => {
    if (!id) return;
    try {
      const res = await liveQuizService.createSession({
        classroom_id: id,
        quiz_id: selectedQuiz.id,
        is_scheduled: false
      });

      if (res.error || !res.data) {
        alert(res.error || 'Failed to start live quiz');
        return;
      }

      setActiveLiveQuizSession(res.data);
      navigate(`/classes/${id}/live-quiz/lobby/${res.data.pin}`);
    } catch (err: any) {
      alert(err.message || 'Error launching quiz');
    }
  };

  const handleScheduleQuiz = async (selectedQuiz: LiveQuiz, scheduledStartAt: string) => {
    if (!id) return;
    try {
      const res = await liveQuizService.scheduleSession({
        classroom_id: id,
        quiz_id: selectedQuiz.id,
        scheduled_start_at: scheduledStartAt
      });

      if (res.error || !res.data) {
        alert(res.error || 'Failed to schedule live quiz');
        return;
      }

      setActiveLiveQuizSession(res.data);
    } catch (err: any) {
      alert(err.message || 'Error scheduling quiz');
    }
  };

  const handleStudentJoinLiveQuiz = async () => {
    if (!id) return;
    setIsJoiningLiveQuiz(true);
    try {
      const session = await liveQuizService.getActiveSessionForClassroom(id);
      if (!session) {
        alert('No active Live Quiz in this classroom right now. When your teacher starts a quiz, you can join directly here without entering a PIN!');
        return;
      }

      // Strict Host Guard: If the user is the host teacher of this session, route to host controls!
      const isHostUser = session.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher;
      if (isHostUser) {
        if (session.status === 'in_progress' || session.status === 'reveal') {
          navigate(`/classes/${id}/live-quiz/host/${session.id}`);
        } else {
          navigate(`/classes/${id}/live-quiz/lobby/${session.pin}`);
        }
        return;
      }

      // Automatically enroll student into the session
      const studentName = profile?.full_name || profile?.name || user?.email?.split('@')[0] || 'Student';
      await liveQuizService.joinSession({
        session_id: session.id,
        display_name: studentName,
        avatar_url: profile?.avatar_url || profile?.avatarUrl || undefined
      });

      // Direct navigation: enter game directly if in progress, otherwise join waiting lobby
      if (session.status === 'in_progress' || session.status === 'reveal') {
        navigate(`/classes/${id}/live-quiz/play/${session.id}`, {
          state: {
            initialSession: {
              ...session,
              status: 'in_progress',
              current_question_index: session.current_question_index ?? 0
            }
          }
        });
      } else {
        navigate(`/classes/${id}/live-quiz/lobby/${session.pin}`);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to join live quiz');
    } finally {
      setIsJoiningLiveQuiz(false);
    }
  };

  const loadAllClassroomData = async (silent = false) => {
    if (!id) return;
    if (!silent && !classroom) {
      setLoading(true);
      setLoadError(null);
      setLoadProgress(18);
    }

    try {
      const totalTasks = 12;
      let completedTasks = 0;
      const trackTask = <T,>(promise: Promise<T>): Promise<T> =>
        promise.finally(() => {
          completedTasks += 1;
          if (!silent) {
            const pct = 18 + Math.round((completedTasks / totalTasks) * 78);
            setLoadProgress((prev) => Math.max(prev, pct));
          }
        });

      const [
        classData,
        inviteData,
        membersData,
        assignmentsData,
        messagesData,
        bucketsData,
        examsData,
        leaderboardData,
        statsData,
        coursesData,
        challengesData,
        announcementsData
      ] = await Promise.all([
        trackTask(classroomService.getClassroomById(id)),
        trackTask(classroomService.getOrCreateInvite(id)),
        trackTask(classroomService.getClassroomMembers(id)),
        trackTask(assignmentService.getAssignmentsByClassroom(id)),
        trackTask(classroomMessageService.getMessages(id)),
        trackTask(classroomResourceService.getBucketsByClassroom(id)),
        trackTask(classroomExamService.getExamsByClassroom(id)),
        trackTask(classroomPointsService.getClassroomLeaderboard(id)),
        trackTask(classroomService.getClassroomStats(id)),
        trackTask(user ? courseStudioService.getClassroomCourses(id).catch(() => []) : Promise.resolve([])),
        trackTask(aiChallengeService.getChallenges(id).catch(() => [])),
        trackTask(classroomMessageService.getActiveAnnouncements(id).catch(() => []))
      ]);

      if (!classData) {
        navigate('/classes');
        return;
      }

      setClassroom(classData);
      setInvite(inviteData);
      setMembers(membersData);
      setAssignments(assignmentsData);
      setMessages(messagesData);
      setBuckets(bucketsData);
      setExams(examsData);
      setLeaderboard(leaderboardData);
      setStats(statsData);
      setClassroomCourses(coursesData || []);
      setChallenges(challengesData || []);
      setAnnouncements(
        Array.isArray(announcementsData)
          ? announcementsData
          : announcementsData?.announcements || []
      );
      setLoadProgress(100);
    } catch (err: any) {
      console.error('Error loading classroom:', err);
      if (!silent && !classroom) {
        setLoadError(err?.message || 'Unable to load classroom right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshLeaderboard = async () => {
    if (!id) return;
    try {
      const [freshClassroom, freshLeaderboard] = await Promise.all([
        classroomService.getClassroomById(id),
        classroomPointsService.getClassroomLeaderboard(id, { throwOnError: true })
      ]);
      if (freshClassroom) {
        setClassroom(freshClassroom);
      }
      setLeaderboard(freshLeaderboard);
    } catch (err) {
      console.error('Error refreshing classroom leaderboard:', err);
      throw err;
    }
  };

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    const refreshActiveQuiz = async (force = false) => {
      if (!force && (activeGamePlayRef.current || document.hidden)) return;
      try {
        const s = await liveQuizService.getActiveSessionForClassroom(id);
        if (isMounted) {
          const state = liveQuizService.getEffectiveSessionState(s);
          const next = state === 'live' || state === 'scheduled' ? s : null;
          setActiveLiveQuizSession((prev) => {
            if (prev === next) return prev;
            if (
              prev &&
              next &&
              prev.id === next.id &&
              prev.status === next.status &&
              prev.current_question_index === next.current_question_index &&
              prev.started_at === next.started_at &&
              prev.scheduled_start_at === next.scheduled_start_at
            ) {
              return prev;
            }
            return next;
          });
        }
      } catch {
        if (isMounted) setActiveLiveQuizSession((prev) => (prev === null ? prev : null));
      }
    };

    const scheduleSilentRefresh = () => {
      if (!isMounted) return;
      if (activeGamePlayRef.current) {
        pendingGameRefreshRef.current = true;
        return;
      }
      loadAllClassroomData(true);
    };

    // Immediate authoritative query
    refreshActiveQuiz(true);

    // Periodic safety poll (skipped when playing fullscreen game or tab is hidden)
    const interval = setInterval(() => refreshActiveQuiz(false), 5000);

    // Realtime postgres_changes subscription on all classroom activities
    const channel = supabase
      ? supabase
          .channel(`classroom_realtime_${id}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'live_quiz_sessions',
              filter: `classroom_id=eq.${id}`
            },
            (payload: any) => {
              const row = payload.new || payload.old;
              if (
                payload.eventType === 'DELETE' ||
                row?.status === 'finished' ||
                row?.status === 'completed' ||
                row?.status === 'cancelled'
              ) {
                // Immediately remove panel
                if (isMounted) setActiveLiveQuizSession((prev) => (prev === null ? prev : null));
                scheduleSilentRefresh();
              } else if (
                row?.status === 'in_progress' &&
                payload.eventType === 'UPDATE' &&
                !scheduledAutoJoinRef.current
              ) {
                // Server ticker or GET /active-session just transitioned a scheduled quiz
                // Auto-navigate students directly into the quiz
                scheduledAutoJoinRef.current = true;
                refreshActiveQuiz(true).then(async () => {
                  if (!isMounted) return;
                  // Determine if current user is a student (not the teacher of this classroom or session)
                  const userIsTeacher = row.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher || authIsTeacher;
                  if (!userIsTeacher && row.id) {
                    try {
                      const studentName = profile?.full_name || profile?.name || user?.email?.split('@')[0] || 'Student';
                      await liveQuizService.joinSession({
                        session_id: row.id,
                        display_name: studentName,
                        avatar_url: profile?.avatar_url || (profile as any)?.avatarUrl || undefined
                      });
                      navigate(`/classes/${id}/live-quiz/play/${row.id}`, {
                        state: {
                          initialSession: {
                            ...row,
                            status: 'in_progress',
                            current_question_index: row.current_question_index ?? 0
                          }
                        }
                      });
                    } catch {
                      // Fallback: student sees updated banner and can click Join
                    }
                  }
                });
                scheduleSilentRefresh();
              } else {
                refreshActiveQuiz(false);
                scheduleSilentRefresh();
              }
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'assignments',
              filter: `classroom_id=eq.${id}`
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'classroom_exams',
              filter: `classroom_id=eq.${id}`
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'classroom_messages',
              filter: `classroom_id=eq.${id}`
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'ai_challenges',
              filter: `classroom_id=eq.${id}`
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'assignment_submissions',
              filter: `classroom_id=eq.${id}`
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'classroom_exam_results'
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'classroom_points',
              filter: `classroom_id=eq.${id}`
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'course_episode_progress',
              filter: `classroom_id=eq.${id}`
            },
            () => {
              scheduleSilentRefresh();
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'classrooms',
              filter: `id=eq.${id}`
            },
            () => {
              if (!isMounted) return;
              if (activeGamePlayRef.current) {
                pendingGameRefreshRef.current = true;
                return;
              }
              refreshLeaderboard().catch(() => {});
            }
          )
          .subscribe()
      : null;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && isMounted) {
        scheduleSilentRefresh();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [id, classroom?.teacher_id, isTeacher, authIsTeacher, profile, user, navigate]);

  useEffect(() => {
    if (id && !authLoading) {
      loadAllClassroomData();
    }
  }, [id, user, authLoading]);

  const myMemberRecord = members.find((m) => m.profile_id === user?.id) || null;

  const handleSelectTab = (tab: TabType) => {
    if (activeTab === tab) {
      setActiveTab(null); // Toggle off if clicked again
    } else {
      setActiveTab(tab);
      setTimeout(() => {
        if (tabSectionRef.current) {
          tabSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    }
  };

  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !taskTitle.trim()) return;

    setIsCreatingTask(true);
    try {
      const res = await assignmentService.createAssignment({
        classroom_id: id,
        title: taskTitle.trim(),
        instructions: taskInstructions.trim(),
        points: taskPoints,
        due_date: taskDueDate ? new Date(taskDueDate).toISOString() : null
      });

      if (res.error) throw new Error(res.error);

      setTaskTitle('');
      setTaskInstructions('');
      setTaskPoints(100);
      setTaskDueDate('');
      setShowQuickCreateTask(false);
      await loadAllClassroomData();
    } catch (err: any) {
      alert(err.message || 'Failed to create task');
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    try {
      await assignmentService.deleteAssignment(assignmentId);
      await loadAllClassroomData();
    } catch (err) {
      alert('Failed to delete assignment');
    }
  };

  const handleOpenStudentGame = async (gameAssignment: Assignment) => {
    if (!gameAssignment?.settings?.is_game_library) return;
    if (isTeacher) {
      setActiveGameAssignment(gameAssignment);
      return;
    }

    if (!isStudentAssignedToActivity(gameAssignment, user?.id)) {
      setToastMessage('This activity is assigned to selected students only.');
      setTimeout(() => setToastMessage(null), 4000);
      return;
    }

    if (!isAssignmentStarted(gameAssignment)) {
      const startAt = gameAssignment.settings?.start_date
        ? new Date(gameAssignment.settings.start_date).toLocaleString()
        : 'a scheduled date';
      setToastMessage(`This activity unlocks on ${startAt}.`);
      setTimeout(() => setToastMessage(null), 4500);
      return;
    }

    const liveCheck = await assignmentService.checkAssignmentPublishedLive(gameAssignment.id);
    if (!liveCheck.published) {
      setAssignments((prev) =>
        prev.filter((a) => a.id !== gameAssignment.id)
      );
      setAnnouncements((prev) =>
        prev.filter(
          (item) =>
            item.rawId !== gameAssignment.id &&
            item.id !== `game-${gameAssignment.id}` &&
            item.id !== `task-${gameAssignment.id}`
        )
      );
      setActiveGameAssignment(null);
      setActiveGamePlay(null);
      setToastMessage(
        liveCheck.reason || 'This activity was unpublished by your teacher and is currently unavailable.'
      );
      setTimeout(() => setToastMessage(null), 5000);
      await loadAllClassroomData(true);
      return;
    }

    setActiveGameAssignment(liveCheck.assignment || gameAssignment);
  };

  const handleToggleAssignmentPublish = async (assignment: Assignment, publish: boolean) => {
    setPublishingAssignmentId(assignment.id);
    try {
      const res = await assignmentService.setAssignmentPublishStatus(assignment.id, publish);
      if (res.error) {
        alert(res.error);
        return;
      }

      // Optimistically synchronise assignments and active announcements immediately
      const updatedAssignment = res.assignment || {
        ...assignment,
        status: publish ? 'published' : 'draft',
        settings: {
          ...(assignment.settings || {}),
          is_unpublished: !publish
        }
      };

      setAssignments((prev) =>
        prev.map((a) => (a.id === assignment.id ? (updatedAssignment as Assignment) : a))
      );

      if (!publish) {
        setAnnouncements((prev) =>
          prev.filter(
            (item) =>
              item.rawId !== assignment.id &&
              item.id !== `task-${assignment.id}` &&
              item.id !== `game-${assignment.id}`
          )
        );
      }

      setToastMessage(
        publish
          ? `"${assignment.title}" published to classroom!`
          : `"${assignment.title}" unpublished. Student progress preserved.`
      );
      setTimeout(() => setToastMessage(null), 4000);
      await loadAllClassroomData(true);
    } catch (err: any) {
      alert(err.message || 'Failed to update publishing status');
    } finally {
      setPublishingAssignmentId(null);
    }
  };

  const inviteCode = invite?.invite_code || '...';
  const inviteUrl = `${window.location.origin}/classes/join/${inviteCode}`;

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleWhatsAppShare = () => {
    const text = `Join my classroom "${classroom?.title}" on EdTechra!\nUse code: ${inviteCode}\nOr click link: ${inviteUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Close floating options menu handled by ClassroomOptionsDropdown portal

  const handleCopyCodeOnly = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleEnterClassroom = () => {
    const el = document.getElementById('classroom-workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (tabSectionRef.current) {
      tabSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      handleSelectTab('assignments');
    }
  };

  const studentCount = members.filter(m => m.role === 'student').length || stats.total_students || 0;

  if (loading || !classroom) {
    return (
      <ClassroomSplashScreen
        progress={authLoading ? 12 : loadProgress}
        statusText={
          authLoading
            ? 'Connecting to your account...'
            : 'Loading EdTechra Digital Classroom...'
        }
        errorMessage={loadError}
        onRetry={() => loadAllClassroomData()}
        onBack={() => navigate('/classes')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8F8] font-sans antialiased text-slate-800 py-2 sm:py-6 relative overflow-x-hidden">
      
      {/* 3D Botanical Cut-Paper Decorative Border Frame */}
      <BotanicalPaperCutFrame />

      {/* MAIN DIGITAL CLASSROOM WORKSPACE CONTAINER */}
      <main className="max-w-[1360px] w-full mx-auto px-3 sm:px-6 lg:px-8 space-y-3 sm:space-y-7 relative z-10 pt-0.5 sm:pt-3">
        
        {/* ========================================================================= */}
        {/* SECTION 1 — PREMIUM COMPACT CLASSROOM HEADER (EdTechra Workspace UI)       */}
        {/* ========================================================================= */}
        <section
          data-testid="classroom-header-section"
          className="relative md:rounded-3xl lg:rounded-[32px] md:p-7 lg:p-8 md:border md:border-slate-200/80 md:shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.04)] z-20 transition-all md:overflow-hidden text-slate-900 group/header"
        >
          {/* Desktop Full-bleed Classroom Header Cover Image (>= 768px — unchanged) */}
          <div className="hidden md:block absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
            <img
              src={getClassroomHeaderImage(classroom.classroom_header_image)}
              alt="Classroom Header Background"
              className="w-full h-full object-cover object-[center_35%] transition-transform duration-700 ease-out"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_CLASSROOM_HEADER_IMAGE;
              }}
            />
            {/* Multi-stop frosted gradient overlay for crystal-clear text readability */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-white/20 backdrop-blur-[1px]" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-white/35" />
          </div>

          {/* Mobile & Small-Tablet Contained Hero Card (transparent wrapper on md+; no bg-white to avoid Bootstrap !important override) */}
          <div className="relative rounded-[22px] p-3.5 sm:p-5 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] overflow-hidden md:rounded-none md:p-0 md:border-0 md:shadow-none md:overflow-visible">
            {/* Subtle Contained Mobile Background Artwork (< 768px) */}
            <div className="md:hidden absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
              <img
                src={getClassroomHeaderImage(classroom.classroom_header_image)}
                alt="Classroom Header Background"
                className="w-full h-full object-cover object-[78%_center]"
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_CLASSROOM_HEADER_IMAGE;
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 to-white/30" />
              <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-white/10 to-white/80" />
            </div>

            {/* Top Bar for Mobile (< 640px): Back on Left, Options on Right */}
            <div className="flex sm:hidden items-center justify-between gap-2 mb-2 relative z-20">
              <Link
                to="/classes"
                className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-slate-900 bg-white/95 hover:bg-white px-3 py-1 rounded-full transition-all duration-200 border border-slate-200/90 shadow-2xs active:scale-95 cursor-pointer backdrop-blur-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-slate-700 group-hover:-translate-x-0.5 transition-transform" />
                <span>Classes</span>
              </Link>

            {/* Mobile Options Button [ ••• ] — TEACHER ONLY */}
            {!loading && isTeacher && (
              <div className="relative inline-block" ref={mobileOptionsMenuRef}>
                <button
                  type="button"
                  onClick={() =>
                    setOptionsMenuSource((prev) => (prev === 'mobile' ? null : 'mobile'))
                  }
                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 shadow-2xs cursor-pointer active:scale-95 shrink-0 ${
                    optionsMenuSource === 'mobile'
                      ? 'bg-sky-50 border-sky-300 text-[#0284c7]'
                      : 'bg-white/95 hover:bg-white border-slate-200/90 text-slate-700 hover:text-slate-900'
                  }`}
                  title="Classroom options"
                  aria-label="Classroom options"
                  aria-expanded={optionsMenuSource === 'mobile'}
                  aria-haspopup="true"
                >
                  <MoreHorizontal className="w-4 h-4 stroke-[2.2]" />
                </button>

                <ClassroomOptionsDropdown
                  isOpen={optionsMenuSource === 'mobile'}
                  onClose={() => setOptionsMenuSource(null)}
                  anchorRef={mobileOptionsMenuRef}
                  preferredAlign="right"
                  widthPx={240}
                >
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        handleCopyCodeOnly();
                        setOptionsMenuSource(null);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#0284c7] hover:bg-sky-50 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Copy className="w-4 h-4 text-sky-500" />
                        <span>Copy Class Code</span>
                      </div>
                      <span className="font-mono text-[11px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        {copiedCode ? 'Copied!' : inviteCode}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleCopyInvite();
                        setOptionsMenuSource(null);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#0284c7] hover:bg-sky-50 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Link2 className="w-4 h-4 text-blue-500" />
                        <span>Copy Class Link</span>
                      </div>
                      {copiedInvite && (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                          Copied!
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleWhatsAppShare();
                        setOptionsMenuSource(null);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <MessageSquareShare className="w-4 h-4 text-emerald-500" />
                      <span>Share via WhatsApp</span>
                    </button>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        handleCopyInvite();
                        alert(`Class Invite Link copied!\n\nShare with students:\n${inviteUrl}\nClass Code: ${inviteCode}`);
                        setOptionsMenuSource(null);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-indigo-500" />
                      <span>Invite Students</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOptionsMenuSource(null);
                        setEditModalInitialTab('header');
                        setEditClassroomModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#0284c7] hover:bg-sky-50 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <Camera className="w-4 h-4 text-sky-500" />
                      <span>Customize Header Cover</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOptionsMenuSource(null);
                        const el = document.getElementById('classroom-danger-zone');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      <span>Class Settings</span>
                    </button>
                  </div>
                </ClassroomOptionsDropdown>
              </div>
            )}
          </div>

          {/* Top Bar for Desktop (>= 640px): Back on Left, Actions on Right */}
          <div className="hidden sm:flex items-center justify-between gap-3 mb-4 sm:mb-5 relative z-10 flex-wrap">
            <Link
              to="/classes"
              className="group inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 bg-white/90 hover:bg-white px-3.5 sm:px-4 py-2 rounded-full transition-all duration-200 border border-slate-200/80 shadow-[0_2px_8px_rgba(0,0,0,0.04)] active:scale-95 cursor-pointer backdrop-blur-xs"
            >
              <ArrowLeft className="w-4 h-4 text-slate-600 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Classes</span>
            </Link>

            <div className="flex items-center gap-2">
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => {
                    setEditModalInitialTab('header');
                    setEditClassroomModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 text-xs font-bold border border-slate-200/90 shadow-2xs backdrop-blur-xs transition-all active:scale-95 cursor-pointer"
                  title="Upload, change, or reset classroom header image"
                >
                  <Camera className="w-3.5 h-3.5 text-[#0284c7]" />
                  <span>Customize Header</span>
                </button>
              )}

              <div className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-50/90 border border-sky-200 text-[#0284c7] text-xs font-black uppercase tracking-wider shadow-2xs leading-none select-none backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />
                <span className="leading-none pt-[0.5px]">CLASSROOM</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center relative z-10">
            
            {/* LEFT: Headline, Details, Tagline & Action */}
            <div className="lg:col-span-7 space-y-2 sm:space-y-4">
              
              {/* Classroom Title — Two-Tone Styling with Teacher Edit Control */}
              <div className="space-y-1.5 sm:space-y-2.5">
                {(() => {
                  const titleStr = (classroom.title || 'Classroom').trim();
                  const words = titleStr.split(' ');
                  const activeTheme = getClassroomTheme(classroom.theme);

                  return (
                    <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                      {words.length > 1 ? (
                        (() => {
                          const lastWord = words.pop();
                          const firstPart = words.join(' ');
                          return (
                            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-[#0f172a] break-words">
                              <span>{firstPart} </span>
                              <span style={{ color: activeTheme.hex }}>{lastWord}</span>
                            </h1>
                          );
                        })()
                      ) : (
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-[#0f172a] break-words">
                          {classroom.title}
                        </h1>
                      )}

                      {/* Small pencil/edit icon next to classroom name — ONLY visible to teachers */}
                      {isTeacher && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditModalInitialTab('details');
                            setEditClassroomModalOpen(true);
                          }}
                          className="p-1.5 sm:p-2 rounded-full sm:rounded-xl text-slate-400 hover:text-slate-900 bg-white/90 hover:bg-white border border-slate-200/80 transition-all inline-flex items-center justify-center cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
                          title="Edit classroom details"
                          aria-label="Edit classroom details"
                        >
                          <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.3]" />
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* Floating Metadata Pills */}
                <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap pt-0.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/95 sm:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 border border-slate-200/80 shadow-2xs">
                    <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0284c7] stroke-[2]" />
                    <span>{classroom.subject || 'General'}</span>
                  </span>

                  {classroom.grade && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/95 sm:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 border border-slate-200/80 shadow-2xs">
                      <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0284c7] stroke-[2]" />
                      <span>{classroom.grade.toLowerCase().startsWith('grade') ? classroom.grade : `Grade ${classroom.grade}`}</span>
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/95 sm:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 border border-slate-200/80 shadow-2xs">
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0284c7] stroke-[2]" />
                    <span>{studentCount} {studentCount === 1 ? 'Student' : 'Students'}</span>
                  </span>

                  {isTeacher && (
                    <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-purple-50 text-xs font-bold text-purple-800 border border-purple-200 shadow-2xs">
                      <span>Teacher Workspace</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Tagline / Motto — Clean Italic without Quotation Marks */}
              <p className="text-xs sm:text-base font-semibold italic text-slate-700 sm:text-slate-600 tracking-wide pt-0.5">
                Learn • Practise • Improve • Grow Together
              </p>

              {/* Action Buttons: Primary Enter Classroom CTA & Options Button */}
              <div className="pt-1 sm:pt-1.5 flex items-center gap-3 flex-wrap">
                
                {/* Primary Action Button: Enter Classroom */}
                <button
                  type="button"
                  onClick={handleEnterClassroom}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-2.5 sm:py-3 rounded-full font-bold text-sm sm:text-base text-white bg-gradient-to-r from-[#0091ff] via-[#0084f0] to-[#0070e0] hover:from-[#0084f0] hover:to-[#0060c8] shadow-[0_4px_16px_rgba(0,145,255,0.3)] active:scale-95 transition-all duration-200 cursor-pointer group shrink-0"
                >
                  <span>Enter Classroom</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform stroke-[2.5]" />
                </button>

                {/* Secondary Options Button: [ ••• ] with Floating Portal Menu — TEACHER ONLY (Desktop) */}
                {!loading && isTeacher && (
                  <div className="hidden sm:inline-block relative" ref={optionsMenuRef}>
                    <button
                      type="button"
                      onClick={() =>
                        setOptionsMenuSource((prev) => (prev === 'desktop' ? null : 'desktop'))
                      }
                      className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all duration-200 shadow-[0_2px_8px_rgba(0,0,0,0.04)] cursor-pointer active:scale-95 shrink-0 ${
                        optionsMenuSource === 'desktop'
                          ? 'bg-sky-50 border-sky-300 text-[#0284c7]'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                      title="Classroom options"
                      aria-label="Classroom options"
                      aria-expanded={optionsMenuSource === 'desktop'}
                      aria-haspopup="true"
                    >
                      <MoreHorizontal className="w-5 h-5 stroke-[2.2]" />
                    </button>

                    {/* Floating Portal Dropdown Menu */}
                    <ClassroomOptionsDropdown
                      isOpen={optionsMenuSource === 'desktop'}
                      onClose={() => setOptionsMenuSource(null)}
                      anchorRef={optionsMenuRef}
                      preferredAlign="left"
                      widthPx={256}
                    >
                      <div className="py-1">
                        {/* Copy Code */}
                        <button
                          type="button"
                          onClick={() => {
                            handleCopyCodeOnly();
                            setOptionsMenuSource(null);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#0284c7] hover:bg-sky-50 rounded-xl transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <Copy className="w-4 h-4 text-sky-500" />
                            <span>Copy Class Code</span>
                          </div>
                          <span className="font-mono text-[11px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                            {copiedCode ? 'Copied!' : inviteCode}
                          </span>
                        </button>

                        {/* Copy Link */}
                        <button
                          type="button"
                          onClick={() => {
                            handleCopyInvite();
                            setOptionsMenuSource(null);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#0284c7] hover:bg-sky-50 rounded-xl transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <Link2 className="w-4 h-4 text-blue-500" />
                            <span>Copy Class Link</span>
                          </div>
                          {copiedInvite && (
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                              Copied!
                            </span>
                          )}
                        </button>

                        {/* Share WhatsApp */}
                        <button
                          type="button"
                          onClick={() => {
                            handleWhatsAppShare();
                            setOptionsMenuSource(null);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors text-left cursor-pointer"
                        >
                          <MessageSquareShare className="w-4 h-4 text-emerald-500" />
                          <span>Share via WhatsApp</span>
                        </button>
                      </div>

                      <div className="py-1">
                        {/* Invite Students */}
                        <button
                          type="button"
                          onClick={() => {
                            handleCopyInvite();
                            alert(`Class Invite Link copied!\n\nShare with students:\n${inviteUrl}\nClass Code: ${inviteCode}`);
                            setOptionsMenuSource(null);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 rounded-xl transition-colors text-left cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4 text-indigo-500" />
                          <span>Invite Students</span>
                        </button>

                        {/* Class Settings if teacher */}
                        <button
                          type="button"
                          onClick={() => {
                            setOptionsMenuSource(null);
                            const el = document.getElementById('classroom-danger-zone');
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors text-left cursor-pointer"
                        >
                          <Settings className="w-4 h-4 text-slate-400" />
                          <span>Class Settings</span>
                        </button>
                      </div>
                    </ClassroomOptionsDropdown>
                  </div>
                )}

              </div>

            </div>

            {/* RIGHT on Desktop: Open scenic space framing the full-bleed header artwork with optional teacher edit pill */}
            <div className="hidden lg:flex lg:col-span-5 relative flex-col items-end justify-between h-full min-h-[140px]">
              {isTeacher && (
                <div className="hidden lg:flex items-center justify-end w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setEditModalInitialTab('header');
                      setEditClassroomModalOpen(true);
                    }}
                    className="opacity-0 group-hover/header:opacity-100 transition-opacity duration-200 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 hover:bg-white text-slate-800 text-xs font-bold border border-slate-200 shadow-sm backdrop-blur-md cursor-pointer active:scale-95"
                    title="Change or reset classroom header cover"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#0284c7]" />
                    <span>Change Header Cover</span>
                  </button>
                </div>
              )}
            </div>

          </div>
          </div>

          {/* Full-width Today's Motivation Banner */}
          <TodaysMotivationBanner />

        </section>

        {/* ========================================================================= */}
        {/* SECTION 2 — 4 SUMMARY STAT CARDS (2x2 on mobile)                          */}
        {/* ========================================================================= */}
        <section className="space-y-4">
          
          {/* 4 Clean Summary Cards in 2x2 grid on mobile */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
            
            {/* Card 1: Students */}
            <div
              onClick={() => handleSelectTab('roster')}
              className="bg-white hover:bg-sky-50/50 rounded-2xl sm:rounded-[24px] p-3 sm:p-4 lg:p-5 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_20px_rgba(2,111,195,0.08)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#e0f2fe] text-[#0284c7] flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                  <Users className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xl sm:text-2xl font-black text-slate-900 group-hover:text-[#0284c7] transition-colors leading-tight">
                    {studentCount}
                  </div>
                  <div className="text-xs sm:text-[13px] font-semibold text-slate-500 truncate">
                    Students
                  </div>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-slate-50 group-hover:bg-sky-100 text-slate-400 group-hover:text-[#0284c7] flex items-center justify-center transition-colors shrink-0">
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            {/* Card 2: Assignments */}
            <div
              onClick={() => handleSelectTab('assignments')}
              className="bg-white hover:bg-purple-50/50 rounded-2xl sm:rounded-[24px] p-3 sm:p-4 lg:p-5 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_20px_rgba(124,58,237,0.08)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#f3e8ff] text-[#9333ea] flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                  <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xl sm:text-2xl font-black text-slate-900 group-hover:text-purple-700 transition-colors leading-tight">
                    {assignments.length}
                  </div>
                  <div className="text-xs sm:text-[13px] font-semibold text-slate-500 truncate">
                    Assignments
                  </div>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-slate-50 group-hover:bg-purple-100 text-slate-400 group-hover:text-purple-600 flex items-center justify-center transition-colors shrink-0">
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            {/* Card 3: Quizzes */}
            <div
              onClick={() => {
                if (isTeacher) {
                  setLiveQuizBankOpen(true);
                } else {
                  const el = document.getElementById('classroom-workspace');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="bg-white hover:bg-emerald-50/50 rounded-2xl sm:rounded-[24px] p-3 sm:p-4 lg:p-5 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_20px_rgba(5,150,105,0.08)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#dcfce7] text-[#16a34a] flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                  <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xl sm:text-2xl font-black text-slate-900 group-hover:text-emerald-700 transition-colors leading-tight">
                    {stats.total_quizzes || 0}
                  </div>
                  <div className="text-xs sm:text-[13px] font-semibold text-slate-500 truncate">
                    Quizzes
                  </div>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-slate-50 group-hover:bg-emerald-100 text-slate-400 group-hover:text-emerald-600 flex items-center justify-center transition-colors shrink-0">
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            {/* Card 4: Average Score */}
            <div
              onClick={() => {
                if (isTeacher) {
                  setAiReportModalOpen(true);
                } else {
                  setStudentReportInitialTab('results');
                  setStudentReportModalOpen(true);
                }
              }}
              className="bg-white hover:bg-amber-50/50 rounded-2xl sm:rounded-[24px] p-3 sm:p-4 lg:p-5 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_20px_rgba(217,119,6,0.08)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#fef3c7] text-[#d97706] flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                  <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xl sm:text-2xl font-black text-slate-900 group-hover:text-amber-700 transition-colors leading-tight">
                    {stats.average_score || 0}%
                  </div>
                  <div className="text-xs sm:text-[13px] font-semibold text-slate-500 truncate">
                    Average Score
                  </div>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-slate-50 group-hover:bg-amber-100 text-slate-400 group-hover:text-amber-600 flex items-center justify-center transition-colors shrink-0">
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </div>

          {/* Inspirational Quote Banner (Teachers only, omitted for students to keep concise) */}
          {isTeacher && (
            <div className="bg-gradient-to-r from-sky-50/80 via-white to-sky-50/80 border border-sky-200/70 rounded-2xl sm:rounded-[24px] px-6 py-3.5 sm:py-4 shadow-xs flex items-center justify-center text-center">
              <p className="text-xs sm:text-sm font-semibold text-slate-700 tracking-wide">
                <span className="text-[#0284c7] font-serif text-lg leading-none mr-1.5 select-none">&ldquo;</span>
                <span>A great classroom today, a brighter tomorrow.</span>
                <span className="text-[#0284c7] font-serif text-lg leading-none ml-1 mr-1.5 select-none">&rdquo;</span>
                <span className="text-slate-400 font-bold ml-1">— EdTechra BITZ</span>
              </p>
            </div>
          )}

        </section>

        <div id="classroom-workspace" />

        {/* Contextual Active Live Quiz Banner (Liquid Surface) */}
        {activeLiveQuizSession && (effectiveLiveQuizState === 'live' || effectiveLiveQuizState === 'scheduled') && (() => {
          const totalQuestions = activeLiveQuizSession.quiz?.questions?.length || 10;
          const durationMinutes = activeLiveQuizSession.quiz?.timer_seconds
            ? Math.ceil(activeLiveQuizSession.quiz.timer_seconds / 60)
            : Math.ceil((totalQuestions * (activeLiveQuizSession.question_duration_sec || 20)) / 60) || 15;
          const isLive = effectiveLiveQuizState === 'live';

          return (
            <div className="relative bg-gradient-to-r from-sky-50/90 via-white to-blue-50/80 border border-sky-200/90 rounded-2xl sm:rounded-[26px] p-4 sm:p-5 shadow-[0_4px_20px_-4px_rgba(2,111,195,0.1)] hover:shadow-[0_8px_25px_-4px_rgba(2,111,195,0.16)] transition-all overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
              {/* Subtle Decorative Educational Vectors */}
              <div className="absolute right-0 top-0 bottom-0 w-80 pointer-events-none overflow-hidden select-none opacity-40">
                <svg className="w-full h-full text-blue-400" viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M40,90 Q120,20 220,50 T310,30" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" fill="none" opacity="0.6"/>
                  <g transform="translate(200, 30) rotate(-15) scale(0.75)">
                    <polygon points="0,15 30,0 20,25 15,18" fill="currentColor" opacity="0.3"/>
                    <polygon points="30,0 15,18 20,25" fill="currentColor" opacity="0.5"/>
                  </g>
                  <g transform="translate(260, 20) scale(0.9)">
                    <polygon points="25,5 50,16 25,27 0,16" fill="currentColor" opacity="0.35"/>
                    <path d="M10,21 L10,32 C10,37 40,37 40,32 L40,21" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.4"/>
                    <path d="M42,20 L47,30 L45,33 L43,30" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.4"/>
                  </g>
                </svg>
              </div>

              {/* Left & Center Content */}
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
                {/* Quiz Cover Thumbnail */}
                <div className="relative w-full sm:w-44 sm:h-24 h-32 rounded-xl overflow-hidden shadow-xs bg-slate-900 shrink-0">
                  <img
                    src={getQuizCover(activeLiveQuizSession.quiz)}
                    alt={activeLiveQuizSession.quiz?.title || 'Live Quiz'}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = DEFAULT_QUIZ_COVER;
                    }}
                    className="w-full h-full object-cover"
                  />
                  {/* Status Overlay Badge on Cover */}
                  <div className="absolute top-2 left-2">
                    {isLive ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        LIVE QUIZ
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                        <Clock className="w-2.5 h-2.5" />
                        STARTING SOON
                      </span>
                    )}
                  </div>
                </div>

                {/* Center Details */}
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black tracking-wider uppercase inline-flex items-center gap-1.5 text-[#026fc3]">
                      {isLive ? (
                        <>
                          <span>JOIN NOW</span>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                        </>
                      ) : (
                        <>
                          <span>STARTING SOON</span>
                          <span className="w-2 h-2 rounded-full bg-amber-500 inline-block animate-pulse" />
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-black text-slate-900 truncate">
                    {activeLiveQuizSession.quiz?.title || (activeLiveQuizSession as any).title || 'Live Quiz'}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 font-medium line-clamp-1">
                    {activeLiveQuizSession.quiz?.description ||
                      (isLive
                        ? 'Test your knowledge with your classmates in real time!'
                        : 'A scheduled quiz is starting soon! Enter the waiting lobby now.')}
                  </p>

                  {/* Metadata Row */}
                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 flex-wrap pt-1">
                    <div className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{totalQuestions} Questions</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{durationMinutes} Minutes</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 truncate max-w-[200px]">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">Class: {classroom.title}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Action & Countdown */}
              <div className="relative z-10 flex flex-col items-start sm:items-end justify-center gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-blue-100">
                <button
                  type="button"
                  disabled={isJoiningLiveQuiz}
                  onClick={() => {
                    const isHostUser = activeLiveQuizSession.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher;
                    if (isHostUser) {
                      if (activeLiveQuizSession.status === 'in_progress' || activeLiveQuizSession.status === 'reveal') {
                        navigate(`/classes/${id}/live-quiz/host/${activeLiveQuizSession.id}`);
                      } else {
                        navigate(`/classes/${id}/live-quiz/lobby/${activeLiveQuizSession.pin}`);
                      }
                    } else {
                      handleStudentJoinLiveQuiz();
                    }
                  }}
                  className="btn-liquid-primary px-6 py-2.5 text-xs sm:text-sm shadow-md cursor-pointer inline-flex items-center gap-2"
                >
                  <span>
                    {(activeLiveQuizSession.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher)
                      ? 'Host Controls →'
                      : isJoiningLiveQuiz
                      ? 'Connecting...'
                      : isLive
                      ? 'Join Now →'
                      : 'Join Lobby →'}
                  </span>
                </button>
                {!isLive && (
                  <span className="text-[11px] font-bold text-slate-500">
                    Starts in {scheduledCountdownText || 'a few moments'}
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* SECTION 2B — COURSES FOR THIS CLASS                                       */}
        {/* ========================================================================= */}
        <ClassroomCoursesSection
          classroomId={id!}
          classroom={classroom}
          courses={classroomCourses}
          loading={loading}
          isTeacher={isTeacher}
          onRefresh={async () => {
            if (id) {
              const freshCourses = await courseStudioService.getClassroomCourses(id).catch(() => []);
              setClassroomCourses(freshCourses || []);
            }
          }}
          onOpenAssignModal={() => {
            setAssignCourseModalOpen(true);
          }}
        />

        {/* ========================================================================= */}
        {/* SECTION 3 — CLASS STREAM (Announcements, Posts & Updates)                  */}
        {/* ========================================================================= */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#026fc3] ring-4 ring-sky-100" />
              <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-wider uppercase">
                Class Stream
              </h2>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100/90 border border-slate-200/60 px-3 py-0.5 rounded-full">
                Announcements & Updates
              </span>
            </div>
          </div>

          <ClassroomMessages
            classroomId={classroom.id}
            classroom={classroom}
            messages={messages}
            assignments={assignments}
            exams={exams}
            activeLiveQuizSession={activeLiveQuizSession}
            challenges={challenges}
            announcements={announcements}
            isTeacher={isTeacher}
            onMessageUpdated={loadAllClassroomData}
            onOpenTask={(task) => {
              if (isTeacher) {
                setActiveReviewAssignment(task);
                setTaskWorkspaceOpen(true);
              } else {
                setActiveSubmitAssignment(task);
              }
            }}
            onOpenGame={(gameAssignment) => {
              if (isTeacher) {
                setActiveReviewAssignment(gameAssignment);
              } else if (gameAssignment.settings?.is_game_library) {
                handleOpenStudentGame(gameAssignment);
              }
            }}
            onOpenExam={(exam) => {
              if (classroom) {
                navigate(`/classes/${classroom.id}/exams/${exam.id}`);
              }
            }}
            onOpenLiveQuiz={(session) => {
              const isHostUser = session?.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher;
              if (isHostUser) {
                if (session?.pin && (effectiveLiveQuizState === 'live' || effectiveLiveQuizState === 'scheduled')) {
                  if (session.status === 'in_progress' || session.status === 'reveal') {
                    navigate(`/classes/${id}/live-quiz/host/${session.id}`);
                  } else {
                    navigate(`/classes/${id}/live-quiz/lobby/${session.pin}`);
                  }
                } else {
                  setLiveQuizBankOpen(true);
                }
              } else {
                handleStudentJoinLiveQuiz();
              }
            }}
            onOpenChallenge={async (challenge) => {
              if (!isTeacher && challenge?.id) {
                const liveCh = await assignmentService.checkChallengePublishedLive(challenge.id);
                if (!liveCh.published) {
                  setAnnouncements((prev) =>
                    prev.filter((item) => item.rawId !== challenge.id && item.id !== `comp-${challenge.id}`)
                  );
                  setToastMessage(
                    liveCh.reason || 'This competition was unpublished by your teacher and is currently unavailable.'
                  );
                  setTimeout(() => setToastMessage(null), 5000);
                  await loadAllClassroomData(true);
                  return;
                }
              }
              setChallengeListModalOpen(true);
            }}
          />
        </section>

        {/* ========================================================================= */}
        {/* SECTION 4 — ASSIGN YOUR STUDENTS / LEARNING TOOLS (5 Action Cards)        */}
        {/* ========================================================================= */}
        <section className="space-y-4">
          {/* Header */}
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 ring-4 ring-indigo-100" />
            <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-wider uppercase">
              {isTeacher ? 'Learning Tasks' : 'Classroom Activities & Learning'}
            </h2>
            <span className="text-[11px] font-bold text-slate-500 bg-slate-100/90 border border-slate-200/60 px-3 py-0.5 rounded-full">
              Learning Tools
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            
            {/* Card 1: Tasks / My Tasks (Blue identity) */}
            <div className="bg-gradient-to-b from-sky-50/80 via-white to-blue-50/40 rounded-2xl sm:rounded-[26px] p-5 border border-sky-200/80 shadow-[0_4px_16px_-2px_rgba(2,111,195,0.06)] hover:shadow-[0_12px_28px_-4px_rgba(2,111,195,0.16)] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between space-y-4 group relative overflow-hidden">
              <div className="space-y-3">
                <div className="flex justify-center pt-1 pb-0.5">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                    <img
                      src="/assets/learning-tasks-tasks.png"
                      alt="Tasks illustration"
                      className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(2,111,195,0.16)]"
                      loading="eager"
                      decoding="async"
                    />
                  </div>
                </div>
                <div className="space-y-1 text-center">
                  <h3 className="text-sm sm:text-[15px] font-black text-slate-900 group-hover:text-[#025ca5] transition-colors tracking-tight">
                    {isTeacher ? 'TASKS' : 'My Tasks'}
                  </h3>
                  <p className="text-xs text-slate-600 font-semibold leading-relaxed line-clamp-2">
                    {isTeacher
                      ? 'Collect and measure student learning evidence.'
                      : 'View assigned tasks, type your answers, or submit handwritten work.'}
                  </p>
                </div>
              </div>
              {isTeacher ? (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setTaskWorkspaceOpen(true)}
                    className="btn-liquid-primary w-full py-2.5 px-4 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs cursor-pointer hover:shadow-md transition-all active:scale-[0.99]"
                    title="Create, assess, or review student learning tasks."
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>CREATE TASK</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setTaskDashboardOpen(true)}
                  className="btn-liquid-primary w-full py-2.5 px-4 text-xs font-bold"
                >
                  Open Tasks
                </button>
              )}
            </div>

            {/* Card 2: Live Quiz (Purple/Indigo identity) */}
            <div className={`bg-gradient-to-b from-purple-50/80 via-white to-indigo-50/40 rounded-2xl sm:rounded-[26px] p-5 border shadow-[0_4px_16px_-2px_rgba(124,58,237,0.06)] hover:shadow-[0_12px_28px_-4px_rgba(124,58,237,0.16)] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between space-y-4 group relative overflow-hidden ${
              effectiveLiveQuizState === 'live'
                ? 'border-emerald-400 ring-2 ring-emerald-400/20'
                : effectiveLiveQuizState === 'scheduled'
                ? 'border-amber-400 ring-2 ring-amber-400/20'
                : 'border-purple-200/80'
            }`}>
              {effectiveLiveQuizState === 'live' && (
                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider animate-pulse shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  Live Now
                </div>
              )}
              {effectiveLiveQuizState === 'scheduled' && (
                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                  <Clock className="w-3 h-3 animate-pulse" />
                  <span>{scheduledCountdownText ? `Starts ${scheduledCountdownText}` : 'Starting Soon'}</span>
                </div>
              )}
              <div className="space-y-3">
                <div className="flex justify-center pt-1 pb-0.5">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                    <img
                      src="/assets/learning-tasks-live-quiz.png"
                      alt="Live Quiz illustration"
                      className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(124,58,237,0.16)]"
                      loading="eager"
                      decoding="async"
                    />
                  </div>
                </div>
                <div className="space-y-1 text-center">
                  <h3 className="text-sm sm:text-[15px] font-black text-slate-900 group-hover:text-purple-900 transition-colors">
                    Live Quiz
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2">
                    {isTeacher
                      ? effectiveLiveQuizState === 'live'
                        ? 'A live quiz session is currently running.'
                        : effectiveLiveQuizState === 'scheduled'
                        ? `Live quiz scheduled for ${scheduledCountdownText ? scheduledCountdownText : 'today'}.`
                        : 'Launch real-time competitive games with instant leaderboards.'
                      : effectiveLiveQuizState === 'live'
                      ? 'Live quiz is running right now! Tap Join Quiz to enter!'
                      : effectiveLiveQuizState === 'scheduled'
                      ? `Starts in ${scheduledCountdownText || 'a few minutes'}. Enter the lobby early!`
                      : 'Compete live with classmates when your teacher starts a quiz.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isJoiningLiveQuiz}
                onClick={() => {
                  const isHostUser = activeLiveQuizSession?.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher;
                  if (isHostUser) {
                    if (activeLiveQuizSession?.pin && (effectiveLiveQuizState === 'live' || effectiveLiveQuizState === 'scheduled')) {
                      if (activeLiveQuizSession.status === 'in_progress' || activeLiveQuizSession.status === 'reveal') {
                        navigate(`/classes/${id}/live-quiz/host/${activeLiveQuizSession.id}`);
                      } else {
                        navigate(`/classes/${id}/live-quiz/lobby/${activeLiveQuizSession.pin}`);
                      }
                    } else {
                      setLiveQuizBankOpen(true);
                    }
                  } else {
                    handleStudentJoinLiveQuiz();
                  }
                }}
                className={`w-full py-2.5 px-4 text-xs font-bold ${
                  effectiveLiveQuizState === 'live'
                    ? 'btn-liquid-emerald animate-pulse'
                    : effectiveLiveQuizState === 'scheduled'
                    ? 'btn-liquid-amber'
                    : 'btn-liquid-purple'
                }`}
              >
                {(activeLiveQuizSession?.teacher_id === user?.id || classroom?.teacher_id === user?.id || isTeacher)
                  ? effectiveLiveQuizState === 'live' || effectiveLiveQuizState === 'scheduled'
                    ? 'Host Controls →'
                    : 'Host Live Quiz'
                  : isJoiningLiveQuiz
                  ? 'Connecting...'
                  : effectiveLiveQuizState === 'live'
                  ? 'Join Active Quiz Now →'
                  : effectiveLiveQuizState === 'scheduled'
                  ? 'Join Waiting Lobby →'
                  : 'Join Quiz'}
              </button>
            </div>

            {/* Card 3: Assessment & Survey (Emerald identity) */}
            <div className="bg-gradient-to-b from-emerald-50/80 via-white to-teal-50/40 rounded-2xl sm:rounded-[26px] p-5 border border-emerald-200/80 shadow-[0_4px_16px_-2px_rgba(5,150,105,0.06)] hover:shadow-[0_12px_28px_-4px_rgba(5,150,105,0.16)] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between space-y-4 group relative overflow-hidden">
              <div className="space-y-3">
                <div className="flex justify-center pt-1 pb-0.5">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                    <img
                      src="/assets/learning-tasks-assessment.png"
                      alt="Assessment and Survey illustration"
                      className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(5,150,105,0.16)]"
                      loading="eager"
                      decoding="async"
                    />
                  </div>
                </div>
                <div className="space-y-1 text-center">
                  <h3 className="text-sm sm:text-[15px] font-black text-slate-900 group-hover:text-emerald-900 transition-colors">
                    {isTeacher ? 'Assessment & Survey' : 'Exams'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2">
                    {isTeacher
                      ? 'Visual Canva-style builder, question bank & AI generator.'
                      : 'Take scheduled timed assessments and review results.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isTeacher) {
                    setAssessmentTypeModalOpen(true);
                  } else {
                    handleSelectTab('exams');
                  }
                }}
                className="btn-liquid-emerald w-full py-2.5 px-4 text-xs font-bold"
              >
                {isTeacher ? 'Create Assessment' : 'View Exams'}
              </button>
            </div>

            {/* Card 4: Competition (Warm gold / amber identity) */}
            <div className="bg-gradient-to-b from-amber-50/80 via-white to-orange-50/40 rounded-2xl sm:rounded-[26px] p-5 border border-amber-200/80 shadow-[0_4px_16px_-2px_rgba(217,119,6,0.06)] hover:shadow-[0_12px_28px_-4px_rgba(217,119,6,0.16)] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between space-y-4 group relative overflow-hidden">
              <div className="space-y-3">
                <div className="flex justify-center pt-1 pb-0.5">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                    <img
                      src="/assets/learning-tasks-games.png"
                      alt="Games and Training illustration"
                      className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(217,119,6,0.16)]"
                      loading="eager"
                      decoding="async"
                    />
                  </div>
                </div>
                <div className="space-y-1 text-center">
                  <h3 className="text-sm sm:text-[15px] font-black text-slate-900 group-hover:text-amber-950 transition-colors">
                    Games & Training
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2">
                    {isTeacher
                      ? 'Assign educational games, brain training, mindfulness activities, skill challenges, and competitions.'
                      : 'Play assigned educational games, brain training, mindfulness activities, skill challenges, and competitions.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChallengeListModalOpen(true)}
                className="btn-liquid-amber w-full py-2.5 px-4 text-xs font-bold"
              >
                Games & Training
              </button>
            </div>

          </div>

        </section>

        {/* ========================================================================= */}
        {/* SECTION 5 — STUDENT PERFORMANCE & CLASSROOM LEADERBOARD                   */}
        {/* ========================================================================= */}
        <section className="bg-white rounded-3xl sm:rounded-[32px] p-6 sm:p-8 border border-slate-200/85 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)] relative overflow-hidden">
          
          {/* Section Header with Blue Indicator Line */}
          <div className="space-y-1.5 pb-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#026fc3] ring-4 ring-sky-100" />
                <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-wider uppercase">
                  {isTeacher ? 'Student Performance & Teaching Intelligence' : 'Classroom Leaderboard & Rankings'}
                </h2>
              </div>
              <div className="w-10 h-1 bg-gradient-to-r from-[#026fc3] to-sky-400 rounded-full" />
            </div>

            {/* Quick entry button for students directly in section header */}
            {!isTeacher && (
              <button
                type="button"
                onClick={() => setStudentReportModalOpen(true)}
                className="group inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#026fc3] hover:bg-[#025ca5] shadow-xs active:scale-95 transition-all cursor-pointer self-start sm:self-auto"
              >
                <span>View My Report</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
          </div>

          <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            
            {/* LEFT: Classroom Leaderboard (Podium + Top Students) (7-8 Cols for both teachers and students) */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col justify-between">
              <ClassroomLeaderboard
                entries={leaderboard}
                currentUserId={user?.id}
                classroomId={classroom?.id}
                classroomName={classroom?.title || 'Classroom'}
                isTeacher={isTeacher}
                resetFrequency={classroom?.leaderboard_reset_frequency || 'never'}
                nextResetAt={classroom?.leaderboard_next_reset_at}
                lastResetAt={classroom?.leaderboard_reset_at}
                timeZone={classroom?.leaderboard_timezone}
                onRefreshLeaderboard={refreshLeaderboard}
                onShowToast={(msg) => {
                  setToastMessage(msg);
                  setTimeout(() => setToastMessage(null), 3500);
                }}
              />
            </div>

            {/* RIGHT: TEACHER (AI Teaching Intelligence) vs STUDENT (My Report Card) */}
            {isTeacher ? (
              <div className="lg:col-span-5 xl:col-span-4 rounded-2xl sm:rounded-[28px] p-6 sm:p-7 text-white shadow-xl relative overflow-hidden flex flex-col justify-between space-y-5 border border-purple-900/50 min-h-[320px] bg-gradient-to-br from-[#121033] via-[#1a1848] to-[#0a0e24] group hover:shadow-2xl transition-all duration-300">
                
                {/* Background Artwork Image with Hover Zoom */}
                <img
                  src="/assets/ai-teaching-intelligence-bg.webp"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-90 pointer-events-none select-none group-hover:scale-105 transition-transform duration-700"
                />

                {/* Contrast Gradient Overlay for Crystal Clear Text Legibility */}
                <div
                  className="absolute inset-0 pointer-events-none z-[1]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(16, 12, 48, 0.78) 0%, rgba(28, 18, 76, 0.42) 48%, rgba(12, 10, 42, 0.86) 100%)',
                  }}
                  aria-hidden="true"
                />

                {/* Subtle Natural Floating Dust & Sparkle Particles */}
                <AmbientDustParticles variant="ai" />

                <div className="space-y-3 relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/25 border border-purple-400/35 backdrop-blur-xs text-xs font-black text-purple-200 shadow-xs">
                    <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                    <span>AI Teaching Intelligence</span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug">
                    Understand your classroom. Know what to teach next.
                  </h3>

                  <p className="text-xs sm:text-sm text-purple-200/90 font-medium leading-relaxed max-w-xs drop-shadow-xs">
                    Real-time student mastery radar, learning gaps analysis, and tailored pedagogical recommendations.
                  </p>
                </div>

                <div className="pt-4 relative z-10">
                  <button
                    type="button"
                    onClick={() => {
                      setAiReportInitialTab('intelligence');
                      setAiReportModalOpen(true);
                    }}
                    className="btn-liquid-intelligence w-full py-3.5 px-6 rounded-full font-black text-white text-xs sm:text-sm tracking-wide shadow-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer group hover:shadow-2xl"
                  >
                    <Sparkles className="w-4 h-4 text-cyan-300 group-hover:rotate-12 transition-transform" />
                    <span>OPEN TEACHING INTELLIGENCE</span>
                    <ArrowRight className="w-4 h-4 text-cyan-200 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

              </div>
            ) : (
              /* STUDENT: Compact "My Report" Card */
              <div className="lg:col-span-5 xl:col-span-4 rounded-2xl sm:rounded-[28px] p-6 sm:p-7 text-slate-900 shadow-lg relative overflow-hidden flex flex-col justify-between space-y-5 border border-sky-200/90 min-h-[320px] bg-gradient-to-br from-sky-50/90 via-white to-blue-50/50 group hover:shadow-xl transition-all duration-300">
                {/* Subtle background glow */}
                <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 rounded-full bg-sky-200/40 blur-2xl pointer-events-none" />

                <div className="space-y-4 relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#026fc3]/10 border border-[#026fc3]/20 text-xs font-black text-[#026fc3]">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Student Report</span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
                      Your Personal Learning Journey
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                      Check your exam scores, review teacher and AI corrected work, track topic mastery, and view earned achievements.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">Class Rank</div>
                      <div className="text-base font-black text-[#026fc3] flex items-center gap-1 mt-0.5">
                        <Trophy className="w-3.5 h-3.5 text-amber-500" />
                        <span>
                          {leaderboard.findIndex(e => e.student_id === user?.id) >= 0
                            ? `#${leaderboard.findIndex(e => e.student_id === user?.id) + 1}`
                            : '—'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">Bitz Points</div>
                      <div className="text-base font-black text-slate-900 flex items-center gap-1 mt-0.5">
                        <Flame className="w-3.5 h-3.5 text-orange-500" />
                        <span>
                          {(leaderboard.find(e => e.student_id === user?.id)?.points || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 relative z-10 space-y-2">
                  <button
                    type="button"
                    onClick={() => setStudentReportModalOpen(true)}
                    className="btn-liquid-primary w-full py-3 px-5 text-xs sm:text-sm font-black shadow-lg hover:shadow-xl active:scale-95 transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>View My Report</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-center text-slate-500 font-medium">
                    Private to your account • Visible only to you & your teacher
                  </p>
                </div>
              </div>
            )}

          </div>

        </section>

        {/* ========================================================================= */}
        {/* SECTION 6 — CREATE A COURSE (Teacher Only)                                */}
        {/* ========================================================================= */}
        {isTeacher && (
          <section className="bg-gradient-to-r from-sky-50/80 via-white to-indigo-50/50 rounded-2xl sm:rounded-[28px] p-5 sm:p-7 border border-sky-200/80 shadow-[0_4px_20px_-4px_rgba(2,111,195,0.06)] relative overflow-hidden group hover:shadow-[0_8px_30px_-4px_rgba(2,111,195,0.12)] transition-all duration-200">
            
            {/* Decorative Corner Leaves on Right Edge */}
            <CourseCardLeaves />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
              
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/90 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform duration-200">
                  <CreateCourseIllustration className="w-11 h-10" />
                </div>
                <div className="space-y-1 max-w-xl">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Create a Course
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                    Build structured learning experiences with modules, lessons, quizzes and resources for your students.
                  </p>
                </div>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActivityHubOpen(true)}
                  className="btn-liquid-primary px-6 py-2.5 text-xs sm:text-sm font-bold shadow-md cursor-pointer inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create Course</span>
                </button>
              </div>

            </div>

          </section>
        )}


        {/* ========================================================================= */}
        {/* SECTION 7 — DANGER ZONE & STUDENT MANAGEMENT (Teacher/Admin Only)          */}
        {/* ========================================================================= */}
        {isTeacher && classroom && (
          <section id="classroom-danger-zone">
            <ClassroomDangerZone
              classroom={classroom}
              isOwnerOrAdmin={isTeacher}
              stats={stats}
              members={members}
              onMembersUpdated={() => loadAllClassroomData(true)}
            />
          </section>
        )}

        {/* ========================================================================= */}
        {/* INTERACTIVE TAB DRAWER / CONTENT VIEW (When a tool card is clicked)       */}
        {/* ========================================================================= */}
        {activeTab && (
          <div ref={tabSectionRef} className="pt-4 border-t-2 border-stone-200/80 space-y-6">
            
            {/* Tab Header with Close Button */}
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#026fc3]" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Detailed View • {activeTab}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(null)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 bg-stone-100 hover:bg-stone-200 px-3 py-1 rounded-full transition-all cursor-pointer"
              >
                Close View ✕
              </button>
            </div>



            {/* TAB: TASKS (ASSIGNMENTS) */}
            {activeTab === 'assignments' && (
              <div className="space-y-6">
                {isTeacher && showQuickCreateTask && (
                  <form onSubmit={handleCreateTaskSubmit} className="bg-white p-6 rounded-3xl border-2 border-indigo-200 shadow-md space-y-4 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-slate-900">Create New Classroom Task</h3>
                      <button
                        type="button"
                        onClick={() => setShowQuickCreateTask(false)}
                        className="text-xs font-bold text-slate-400 hover:text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>

                    <div>
                      <input
                        type="text"
                        required
                        data-color-scheme="light"
                        data-light-surface="true"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="Assignment Title (e.g. Chapter 4 Chemistry Review)"
                        style={{ color: '#0a1a33', backgroundColor: '#ffffff', caretColor: '#026fc3' }}
                        className="w-full px-4 py-3 bg-white border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-bold text-[#0a1a33] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#026fc3]"
                      />
                    </div>

                    <div>
                      <textarea
                        rows={3}
                        data-color-scheme="light"
                        data-light-surface="true"
                        value={taskInstructions}
                        onChange={(e) => setTaskInstructions(e.target.value)}
                        placeholder="Instructions and requirements for students..."
                        style={{ color: '#0a1a33', backgroundColor: '#ffffff', caretColor: '#026fc3' }}
                        className="edtechra-liquid-textarea w-full px-4 py-3 bg-white border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-medium text-[#0a1a33] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#026fc3] resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-600 mb-1">Max Points</label>
                        <input
                          type="number"
                          min={10}
                          max={500}
                          required
                          data-color-scheme="light"
                          data-light-surface="true"
                          value={taskPoints}
                          onChange={(e) => setTaskPoints(Number(e.target.value))}
                          style={{ color: '#0a1a33', backgroundColor: '#ffffff' }}
                          className="w-full px-3 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs font-bold text-[#0a1a33]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-600 mb-1">Due Date</label>
                        <input
                          type="date"
                          data-color-scheme="light"
                          data-light-surface="true"
                          value={taskDueDate}
                          onChange={(e) => setTaskDueDate(e.target.value)}
                          style={{ color: '#0a1a33', backgroundColor: '#ffffff' }}
                          className="w-full px-3 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs font-bold text-[#0a1a33]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={isCreatingTask}
                        className="btn-liquid-primary px-6 py-2.5 text-xs sm:text-sm font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
                      >
                        {isCreatingTask ? 'Publishing...' : 'Publish Task'}
                      </button>
                    </div>
                  </form>
                )}

                <AssignmentList
                  assignments={assignments}
                  isTeacher={isTeacher}
                  onCreateAssignment={() => setShowQuickCreateTask(true)}
                  onOpenSubmissions={(a) => setActiveReviewAssignment(a)}
                  onSubmitWork={(a) => {
                    if (a.settings?.is_course_game && a.settings?.game_assignment_id) {
                      setActiveCourseGameAssignmentId(String(a.settings.game_assignment_id));
                    } else if (a.settings?.is_game_library) {
                      handleOpenStudentGame(a);
                    } else {
                      setActiveSubmitAssignment(a);
                    }
                  }}
                  onDeleteAssignment={handleDeleteAssignment}
                  onTogglePublish={handleToggleAssignmentPublish}
                  publishingAssignmentId={publishingAssignmentId}
                />
              </div>
            )}

            {/* TAB: ROSTER */}
            {activeTab === 'roster' && (
              <StudentRoster
                classroomId={classroom.id}
                members={members}
                classroomTeacherId={classroom.teacher_id}
                isTeacher={isTeacher}
                currentUserId={user?.id}
                onMemberRemoved={loadAllClassroomData}
              />
            )}



            {/* TAB: RESOURCES */}
            {activeTab === 'resources' && (
              <ClassroomResources
                classroomId={classroom.id}
                buckets={buckets}
                isTeacher={isTeacher}
                onUpdated={loadAllClassroomData}
                onOpenActivityHub={() => setActivityHubOpen(true)}
              />
            )}

            {/* TAB: EXAMS */}
            {activeTab === 'exams' && (() => {
              const visibleExams = isTeacher
                ? exams
                : exams.filter((e) => e.status === 'published' || e.status === 'active');

              return (
                <div className="space-y-6">
                  <div className="flex items-center justify-between bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
                    <div>
                      <h2 className="text-base font-black text-slate-900">Assessments & Surveys Studio</h2>
                      <p className="text-xs text-slate-500 font-semibold">{visibleExams.length} active assessments & surveys</p>
                    </div>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => setAssessmentTypeModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-extrabold shadow-sm active:scale-95 transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Assessment</span>
                      </button>
                    )}
                  </div>

                  {visibleExams.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-xs space-y-2">
                      <Award className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-500">No assessments or surveys created for this classroom.</p>
                      <p className="text-[11px] text-slate-400">
                        {isTeacher
                          ? 'Click "+ Create Assessment" to launch the Canva-style visual builder.'
                          : 'Check back when your teacher announces an assessment.'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {visibleExams.map((exam) => {
                        const isSurveyItem = (exam as any).assessment_type === 'survey';
                        const responseType = (exam as any).survey_settings?.responseType || (exam as any).exam_type || (isSurveyItem ? 'survey' : 'exam');
                        const isPoll = responseType === 'poll';
                        const isFeedback = responseType === 'feedback';
                        const isSurvey = responseType === 'survey' || isSurveyItem;
                        const isResponseAssessment = isPoll || isFeedback || isSurvey;

                        return (
                          <div key={exam.id} className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                  isPoll
                                    ? 'text-sky-700 bg-sky-50'
                                    : isFeedback
                                    ? 'text-rose-700 bg-rose-50'
                                    : isSurvey
                                    ? 'text-amber-700 bg-amber-50'
                                    : 'text-indigo-700 bg-indigo-50'
                                }`}>
                                  {isPoll ? 'Poll' : isFeedback ? 'Feedback' : isSurvey ? 'Survey' : `${exam.duration_minutes} Mins`}
                                </span>
                                <span className="text-xs font-extrabold text-slate-600">
                                  {isPoll ? 'Quick Response' : isFeedback ? 'Student Feedback' : isSurvey ? 'Feedback / Survey' : `${exam.total_marks} Marks Total`}
                                </span>
                              </div>

                              <h3 className="text-base font-black text-slate-900 mt-2">{exam.title}</h3>
                              {exam.description && (
                                <p className="text-xs text-slate-500 mt-1 font-medium">{exam.description}</p>
                              )}
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                              {exam.latest_result ? (
                                <span className="text-xs font-black text-emerald-600 truncate">
                                  {isResponseAssessment
                                    ? 'Submitted'
                                    : `Score: ${exam.latest_result.score} / ${exam.total_marks} (${exam.latest_result.percentage}%)`}
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-slate-400">
                                  {(Array.isArray(exam.questions_json) && exam.questions_json.length > 0
                                    ? exam.questions_json.flatMap((s: any) => s.questions || []).length
                                    : Array.isArray(exam.questions)
                                    ? exam.questions.length
                                    : 0)} questions
                                </span>
                              )}

                              <div className="flex items-center gap-1.5">
                                {isTeacher && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const url = `${window.location.origin}/classes/${classroom.id}/exams/${exam.id}`;
                                        try {
                                          await navigator.clipboard.writeText(url);
                                          setCopiedExamCardId(exam.id);
                                          setTimeout(() => setCopiedExamCardId(null), 2500);
                                        } catch (e) {}
                                      }}
                                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                                      title="Copy direct student exam link"
                                    >
                                      {copiedExamCardId === exam.id ? (
                                        <>
                                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                                          <span className="text-emerald-700 font-extrabold">Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3.5 h-3.5 text-slate-500" />
                                          <span>Copy Link</span>
                                        </>
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => navigate(`/classes/${classroom.id}/assessments/builder/${exam.id}`)}
                                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                      title="Edit in Assessment Studio"
                                    >
                                      Edit Studio
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  onClick={() => navigate(`/classes/${classroom.id}/exams/${exam.id}`)}
                                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold shadow-2xs active:scale-95 transition-all cursor-pointer ${
                                    exam.latest_result
                                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                      : (exam.starts_at && new Date(exam.starts_at).getTime() > Date.now())
                                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                      : isPoll
                                      ? 'bg-sky-600 hover:bg-sky-700 text-white'
                                      : isFeedback
                                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                  }`}
                                >
                                  {exam.latest_result
                                    ? 'View Result'
                                    : isPoll
                                    ? 'Take Poll'
                                    : isFeedback
                                    ? 'Give Feedback'
                                    : isSurvey
                                    ? 'Take Survey'
                                    : (exam.starts_at && new Date(exam.starts_at).getTime() > Date.now())
                                    ? 'Scheduled'
                                    : 'Take Exam'}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* TAB: LEADERBOARD */}
            {activeTab === 'leaderboard' && (
              <ClassroomLeaderboard
                entries={leaderboard}
                currentUserId={user?.id}
                classroomId={classroom?.id}
                classroomName={classroom?.title || 'Classroom'}
                isTeacher={isTeacher}
                resetFrequency={classroom?.leaderboard_reset_frequency || 'never'}
                nextResetAt={classroom?.leaderboard_next_reset_at}
                lastResetAt={classroom?.leaderboard_reset_at}
                timeZone={classroom?.leaderboard_timezone}
                onRefreshLeaderboard={refreshLeaderboard}
                onShowToast={(msg) => {
                  setToastMessage(msg);
                  setTimeout(() => setToastMessage(null), 3500);
                }}
              />
            )}

            {/* TAB: COURSES */}
            {activeTab === 'courses' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
                  <div>
                    <h2 className="text-base font-black text-slate-900">Assigned Digital Courses</h2>
                    <p className="text-xs text-slate-500 font-semibold">{classroomCourses.length} active digital courses assigned</p>
                  </div>
                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => navigate('/course-studio')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#026fc3] hover:bg-[#03589e] text-white rounded-xl text-xs font-extrabold shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Assign / Manage Studio Courses</span>
                    </button>
                  )}
                </div>

                {classroomCourses.length === 0 ? (
                  <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-xs space-y-3">
                    <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-500">No courses assigned to this classroom yet.</p>
                    <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                      {isTeacher
                        ? 'Build courses in Course Studio and assign them to this classroom in one click.'
                        : 'Your teacher has not assigned any digital courses yet.'}
                    </p>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => navigate('/course-studio')}
                        className="px-4 py-2 bg-[#026fc3] text-white text-xs font-black rounded-xl shadow-xs"
                      >
                        Open Course Studio
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {classroomCourses.map((c) => {
                      const course = c.course;
                      const enrollment = c.enrollment;
                      const progressPct = Math.round(enrollment?.progress_percent || 0);

                      return (
                        <div
                          key={c.id}
                          className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-xs flex flex-col justify-between"
                        >
                          <div>
                            {course?.cover_image_url && (
                              <div className={`relative w-full bg-slate-900 overflow-hidden ${
                                course.cover_aspect_ratio === '1:1' ? 'aspect-square max-h-48' : 'h-32'
                              }`}>
                                <img
                                  src={course.cover_image_url}
                                  alt={course.title || 'Course Cover'}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                              </div>
                            )}

                            <div className="p-5 pb-0 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-black uppercase tracking-wider text-[#026fc3] bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-100">
                                  {course?.subject || 'Subject'}
                                </span>
                                <span className="text-xs font-bold text-slate-400">
                                  {course?.grade_level || 'All Grades'}
                                </span>
                              </div>

                              <h3 className="text-base font-black text-slate-900 line-clamp-1">{course?.title}</h3>
                              {course?.short_description && (
                                <p className="text-xs text-slate-500 font-medium line-clamp-2">{course.short_description}</p>
                              )}
                            </div>

                            {!isTeacher && (
                              <div className="mt-4 space-y-1.5">
                                <div className="flex items-center justify-between text-xs font-bold">
                                  <span className="text-slate-500">Your Progress</span>
                                  <span className="text-[#026fc3] font-black">{progressPct}%</span>
                                </div>
                                <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                                  <div className="bg-[#026fc3] h-full rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                            {isTeacher ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/course-studio/${c.course_id}/analytics`)}
                                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-slate-700 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
                                >
                                  Analytics
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/course-studio/${c.course_id}`)}
                                  className="px-3 py-1.5 bg-[#026fc3] hover:bg-[#03589e] text-white rounded-xl text-xs font-extrabold shadow-2xs transition-all cursor-pointer"
                                >
                                  Edit Course
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => navigate(`/classes/${id}/courses/${c.course_id}/learn`)}
                                className="w-full py-2 bg-[#026fc3] hover:bg-[#03589e] text-white rounded-xl text-xs font-extrabold shadow-2xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                <span>{progressPct > 0 ? 'Continue Learning' : 'Start Course'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

          </div>
        )}

      </main>

      {/* ========================================================================= */}
      {/* ALL MODALS FULLY PRESERVED AND WIRED                                      */}
      {/* ========================================================================= */}
      <StudentSubmitModal
        isOpen={Boolean(activeSubmitAssignment)}
        assignment={activeSubmitAssignment}
        classroomId={classroom.id}
        onClose={() => setActiveSubmitAssignment(null)}
        onSuccess={() => {
          loadAllClassroomData();
          setActiveSubmitAssignment(null);
        }}
      />

      <SubmissionListModal
        isOpen={Boolean(activeReviewAssignment)}
        assignment={activeReviewAssignment}
        classroomId={classroom.id}
        onClose={() => setActiveReviewAssignment(null)}
        onGraded={loadAllClassroomData}
      />

      <CreateTaskModal
        isOpen={activityHubOpen}
        classroomId={classroom.id}
        members={members}
        onClose={() => setActivityHubOpen(false)}
        onTaskCreated={loadAllClassroomData}
      />

      <OCRGradingModal
        isOpen={ocrModalOpen}
        classroomId={classroom.id}
        members={members}
        onClose={() => setOcrModalOpen(false)}
        onSuccess={loadAllClassroomData}
      />

      <ExamPlatformModal
        isOpen={examModalOpen}
        classroomId={classroom.id}
        isTeacher={isTeacher}
        activeExam={selectedExam}
        initialTab={isTeacher ? (selectedExam ? 'results' : 'creator') : (selectedExam?.latest_result ? 'results' : 'taking')}
        onClose={() => {
          setExamModalOpen(false);
          setSelectedExam(null);
        }}
        onSuccess={loadAllClassroomData}
      />

      <AssessmentTypeSelectionModal
        isOpen={assessmentTypeModalOpen}
        onClose={() => setAssessmentTypeModalOpen(false)}
        onSelectType={(type) => {
          setAssessmentTypeModalOpen(false);
          navigate(`/classes/${classroom.id}/assessments/builder?type=${type}`);
        }}
        onOpenLibrary={() => {
          setAssessmentTypeModalOpen(false);
          setExamLibraryOpen(true);
        }}
      />

      <ExamLibraryModal
        isOpen={examLibraryOpen}
        classroomId={classroom.id}
        onClose={() => setExamLibraryOpen(false)}
        onExamRepublished={loadAllClassroomData}
      />

      {isTeacher && (
        <AITeachingIntelligenceModal
          isOpen={aiReportModalOpen}
          classroom={classroom}
          courses={classroomCourses}
          initialTab={aiReportInitialTab}
          onClose={() => setAiReportModalOpen(false)}
        />
      )}

      <StudentReportModal
        isOpen={studentReportModalOpen}
        classroomId={classroom.id}
        classroomTitle={classroom.title}
        initialTab={studentReportInitialTab}
        onClose={() => setStudentReportModalOpen(false)}
      />

      <LiveQuizBankModal
        isOpen={liveQuizBankOpen}
        classroomId={classroom.id}
        onClose={() => setLiveQuizBankOpen(false)}
        onSelectQuiz={handleOpenLaunchDecision}
        onCreateCustomQuiz={handleOpenCreateQuiz}
        onEditQuiz={handleEditQuizFromBank}
      />

      <CreateLiveQuizModal
        isOpen={createLiveQuizOpen}
        classroomId={classroom.id}
        initialQuiz={quizToEdit}
        onClose={() => {
          setCreateLiveQuizOpen(false);
          if (quizToEdit) {
            setQuizToEdit(null);
            setLiveQuizBankOpen(true);
          }
        }}
        onSuccess={(savedQuiz) => {
          setCreateLiveQuizOpen(false);
          if (quizToEdit) {
            setQuizToEdit(null);
            setLiveQuizBankOpen(true);
          } else {
            handleOpenLaunchDecision(savedQuiz);
          }
        }}
      />

      <LiveQuizLaunchDecisionModal
        isOpen={launchDecisionModalOpen}
        quiz={quizToLaunch}
        onClose={() => {
          setLaunchDecisionModalOpen(false);
          setQuizToLaunch(null);
        }}
        onLaunchNow={handleLaunchNow}
        onScheduleQuiz={handleScheduleQuiz}
      />

      <ChallengeListModal
        isOpen={challengeListModalOpen}
        classroomId={classroom.id}
        isTeacher={isTeacher}
        onClose={() => setChallengeListModalOpen(false)}
        onUpdated={() => loadAllClassroomData(true)}
        gameAssignments={assignments.filter(
          (a) =>
            Boolean(a.settings?.is_game_library) &&
            (isTeacher || (isAssignmentPublished(a) && isStudentAssignedToActivity(a, user?.id)))
        )}
        onTogglePublish={handleToggleAssignmentPublish}
        publishingAssignmentId={publishingAssignmentId}
        onOpenGameLibrary={(gameId) => {
          setEditingSavedGame(null);
          setInitialGameIdForLibrary(gameId || null);
          setGameLibraryModalOpen(true);
        }}
        onEditSavedGame={(savedGame) => {
          setInitialGameIdForLibrary(null);
          setEditingSavedGame(savedGame);
          setGameLibraryModalOpen(true);
        }}
        onPreviewGame={(gameId, title, config, points = 100) => {
          setActiveGamePlay({
            gameId,
            title,
            config,
            maxPoints: points,
            isPreview: true
          });
        }}
        libraryRefreshKey={libraryRefreshKey}
        onPlayGameAssignment={(a) => {
          handleOpenStudentGame(a);
        }}
      />

      <TaskWorkspaceModal
        isOpen={taskWorkspaceOpen}
        onClose={() => setTaskWorkspaceOpen(false)}
        onSelectAssignTask={() => {
          setTaskWorkspaceOpen(false);
          setActivityHubOpen(true);
        }}
        onSelectQuickAssessment={() => {
          setTaskWorkspaceOpen(false);
          setQuickAssessmentOpen(true);
        }}
        onSelectViewTasks={() => {
          setTaskWorkspaceOpen(false);
          setTaskDashboardOpen(true);
        }}
      />

      <TaskDashboardModal
        isOpen={taskDashboardOpen}
        classroomId={classroom.id}
        isTeacher={isTeacher}
        members={members}
        onClose={() => setTaskDashboardOpen(false)}
      />

      <QuickAssessmentModal
        isOpen={quickAssessmentOpen}
        classroomId={classroom.id}
        members={members}
        onClose={() => setQuickAssessmentOpen(false)}
        onSuccess={loadAllClassroomData}
      />

      <StudentAssessmentHistoryModal
        isOpen={studentAssessmentHistoryOpen}
        classroomId={classroom.id}
        student={myMemberRecord || (user ? {
          id: user.id,
          classroom_id: classroom.id,
          profile_id: user.id,
          role: 'student',
          points: 0,
          status: 'active',
          joined_at: new Date().toISOString(),
          profile: profile as any
        } : null)}
        onClose={() => setStudentAssessmentHistoryOpen(false)}
      />

      {/* Edit Classroom Modal (Teacher only) */}
      {isTeacher && (
        <EditClassroomModal
          isOpen={editClassroomModalOpen}
          classroom={classroom}
          initialTab={editModalInitialTab}
          onClose={() => setEditClassroomModalOpen(false)}
          onSuccess={(updated) => {
            setClassroom((prev) =>
              prev
                ? {
                    ...prev,
                    title: updated.title,
                    theme: updated.theme,
                    banner_url: updated.banner_url !== undefined ? updated.banner_url : prev.banner_url,
                    classroom_header_image:
                      updated.classroom_header_image !== undefined
                        ? updated.classroom_header_image
                        : prev.classroom_header_image
                  }
                : null
            );
            setToastMessage('Classroom updated');
            setTimeout(() => setToastMessage(null), 3500);
            loadAllClassroomData(true);
          }}
        />
      )}

      {/* Assign Course to Classroom Modal (Teacher only) */}
      {isTeacher && classroom && (
        <AssignCourseToClassModal
          isOpen={assignCourseModalOpen}
          classroom={classroom}
          onClose={() => setAssignCourseModalOpen(false)}
          onAssigned={() => {
            if (id) {
              courseStudioService.getClassroomCourses(id).then(data => {
                setClassroomCourses(data || []);
              });
            }
            setToastMessage('Course assignments updated');
            setTimeout(() => setToastMessage(null), 3500);
          }}
        />
      )}

      {/* Game Library Modal (Teacher create/assign, Student play list) */}
      {classroom && (
        <GameLibraryModal
          isOpen={gameLibraryModalOpen}
          onClose={() => {
            setGameLibraryModalOpen(false);
            setInitialGameIdForLibrary(null);
            setEditingSavedGame(null);
          }}
          classroomId={classroom.id}
          classroomName={classroom.title}
          isTeacher={isTeacher}
          assignments={assignments}
          initialGameId={initialGameIdForLibrary}
          editingSavedGame={editingSavedGame}
          onSavedToLibrary={() => setLibraryRefreshKey((k) => k + 1)}
          onPlayAssignment={(a) => {
            if (!a.settings?.is_game_library) return;
            setGameLibraryModalOpen(false);
            handleOpenStudentGame(a);
          }}
          onPreviewGame={(gameId, title, config, points = 100) => {
            setActiveGamePlay({
              gameId,
              title,
              config,
              maxPoints: points,
              isPreview: true
            });
          }}
          onPublished={(targetCid) => {
            setToastMessage('Activity assigned and announced to classroom!');
            setTimeout(() => setToastMessage(null), 4000);
            if (targetCid === classroom.id) {
              loadAllClassroomData(true);
            }
          }}
        />
      )}

      {/* Student Level Selection Modal */}
      {classroom && activeGameAssignment && (() => {
        const matchedAssignment = assignments.find((a) => a.id === activeGameAssignment.id);
        const latestAssignment = matchedAssignment || activeGameAssignment;
        const optimisticMap = recentLevelCompletions[latestAssignment.id] || {};
        const parsedProgress = parseStudentLevelProgress(latestAssignment.my_submission);
        const mergedMap: Record<string, CompletedLevelRecord> = {
          ...parsedProgress.completedMap,
          ...optimisticMap
        };
        const mergedSubmission: AssignmentSubmission | null | undefined =
          Object.keys(optimisticMap).length > 0
            ? {
                ...(latestAssignment.my_submission || {
                  id: 'optimistic',
                  assignment_id: latestAssignment.id,
                  classroom_id: classroom.id,
                  student_id: user?.id || '',
                  status: 'submitted' as const,
                  points_awarded: 0,
                  file_urls: [],
                  submitted_at: new Date().toISOString(),
                  updated_at: new Date().toISOString()
                }),
                text_response: JSON.stringify({
                  levels_completed: mergedMap
                })
              }
            : latestAssignment.my_submission;
        const assignmentWithProgress: Assignment = {
          ...latestAssignment,
          my_submission: mergedSubmission
        };
        const isGameUnavailable =
          !isTeacher && !loading && (!matchedAssignment || !isAssignmentPublished(matchedAssignment));

        return (
          <GameLevelSelectModal
            isOpen={Boolean(activeGameAssignment)}
            onClose={() => setActiveGameAssignment(null)}
            assignment={assignmentWithProgress}
            classroomTimezone={classroom.leaderboard_timezone || 'UTC'}
            isUnavailable={isGameUnavailable}
            onPlayLevel={(level: GameLevelDefinition) => {
              const gId = (assignmentWithProgress.settings?.game_id as GameId) || 'liquid-sentences';
              const existingRec = mergedMap[level.id] || null;
              setActiveGamePlay({
                gameId: gId,
                title: `${assignmentWithProgress.title} — ${level.title}`,
                config: level.config,
                assignmentId: assignmentWithProgress.id,
                levelId: level.id,
                levelNumber: level.levelNumber,
                levelTitle: level.title,
                questionCount: getLevelQuestionCount(gId, level.config),
                maxPoints: level.points,
                isPreview: false,
                alreadyCompletedScore: existingRec ? existingRec.scoreEarned : null,
                alreadyCompletedRecord: existingRec
              });
            }}
          />
        );
      })()}

      {/* Game Player Modal (Runs preserved HTML5 game in iframe) */}
      {classroom && activeGamePlay && (() => {
        const matchedPlayAssignment = activeGamePlay.assignmentId
          ? assignments.find((a) => a.id === activeGamePlay.assignmentId)
          : undefined;
        const playAssignment = matchedPlayAssignment || activeGameAssignment || undefined;
        const playUnavailable =
          !activeGamePlay.isPreview &&
          !isTeacher &&
          Boolean(activeGamePlay.assignmentId) &&
          !loading &&
          (!matchedPlayAssignment || !isAssignmentPublished(matchedPlayAssignment));

        const optimisticMap = playAssignment
          ? recentLevelCompletions[playAssignment.id] || {}
          : {};
        const parsedPlayProg = playAssignment
          ? parseStudentLevelProgress(playAssignment.my_submission)
          : { completedMap: {} as Record<string, CompletedLevelRecord> };
        const mergedPlayMap: Record<string, CompletedLevelRecord> = {
          ...parsedPlayProg.completedMap,
          ...optimisticMap
        };

        const levels = playAssignment ? normalizeAssignmentLevels(playAssignment) : [];
        const unlockMode: LevelUnlockMode =
          (playAssignment?.settings?.unlock_mode as LevelUnlockMode) || 'sequential';
        const dailyLimit = Number(playAssignment?.settings?.daily_limit || 1);
        const evaluated = evaluateLevelsForStudent(
          levels,
          unlockMode,
          dailyLimit,
          mergedPlayMap,
          classroom.leaderboard_timezone || 'UTC'
        );
        const currentIdx = evaluated.findIndex((e) => e.level.id === activeGamePlay.levelId);
        const nextEval =
          currentIdx >= 0 && currentIdx + 1 < evaluated.length ? evaluated[currentIdx + 1] : null;

        const openNextLevel = (nextLvl: GameLevelDefinition) => {
          if (!playAssignment) return;
          const gId = (playAssignment.settings?.game_id as GameId) || activeGamePlay.gameId;
          const existingRec = mergedPlayMap[nextLvl.id] || null;
          setActiveGamePlay({
            gameId: gId,
            title: `${playAssignment.title} — ${nextLvl.title}`,
            config: nextLvl.config,
            assignmentId: playAssignment.id,
            levelId: nextLvl.id,
            levelNumber: nextLvl.levelNumber,
            levelTitle: nextLvl.title,
            questionCount: getLevelQuestionCount(gId, nextLvl.config),
            maxPoints: nextLvl.points,
            isPreview: false,
            alreadyCompletedScore: existingRec ? existingRec.scoreEarned : null,
            alreadyCompletedRecord: existingRec
          });
        };

        return (
          <GamePlayerModal
            isOpen={Boolean(activeGamePlay)}
            onClose={handleCloseGamePlay}
            gameId={activeGamePlay.gameId}
            title={activeGamePlay.title}
            config={activeGamePlay.config}
            classroomId={classroom.id}
            assignmentId={activeGamePlay.assignmentId}
            levelId={activeGamePlay.levelId}
            levelNumber={activeGamePlay.levelNumber}
            levelTitle={activeGamePlay.levelTitle}
            questionCount={activeGamePlay.questionCount}
            maxPoints={activeGamePlay.maxPoints}
            assignmentSettings={(playAssignment?.settings as GameAssignmentSettings) || undefined}
            assignmentInstructions={playAssignment?.instructions}
            assignmentDueDate={playAssignment?.due_date}
            isPreview={activeGamePlay.isPreview}
            isUnavailable={playUnavailable}
            alreadyCompletedScore={activeGamePlay.alreadyCompletedScore}
            alreadyCompletedRecord={activeGamePlay.alreadyCompletedRecord}
            nextLevel={nextEval?.level || null}
            nextLevelStatus={nextEval?.status || null}
            nextLevelLockReason={nextEval?.lockReason}
            onBackToLevelMap={() => {
              if (playAssignment) {
                setActiveGameAssignment(playAssignment);
              }
              handleCloseGamePlay();
            }}
            onContinueToNextLevel={openNextLevel}
            onSubmitted={(result) => {
              if (result.success) {
                const isBonusSubmission = Boolean(result.details?.isBonusSubmission);
                const completedLevelKey = result.levelId || activeGamePlay.levelId;
                if (!isBonusSubmission && activeGamePlay.assignmentId && completedLevelKey) {
                  const earnedVal = result.alreadySubmitted
                    ? result.existingScore ?? activeGamePlay.alreadyCompletedScore ?? 0
                    : result.pointsAwarded;
                  const newRec: CompletedLevelRecord = {
                    levelId: completedLevelKey,
                    levelNumber: Number(result.levelId || activeGamePlay.levelNumber || 1),
                    title: result.levelId ? `Level ${result.levelId}` : (activeGamePlay.levelTitle || activeGamePlay.title),
                    scoreEarned: earnedVal,
                    maxPoints: activeGamePlay.maxPoints,
                    percentage: result.percentage ?? 100,
                    timeTakenSeconds: result.timeTakenSeconds ?? 0,
                    completedAt: new Date().toISOString()
                  };
                  setRecentLevelCompletions((prev) => ({
                    ...prev,
                    [activeGamePlay.assignmentId!]: {
                      ...(prev[activeGamePlay.assignmentId!] || {}),
                      [completedLevelKey]: newRec
                    }
                  }));
                }

                const isNonScoring =
                  playAssignment?.settings?.supports_scoring === false ||
                  (!isBonusSubmission && result.maxPoints === 0 && result.pointsAwarded === 0);
                showTransientToast(
                  isNonScoring
                    ? 'Activity session completed and recorded!'
                    : isBonusSubmission
                      ? result.pointsAwarded > 0
                        ? `+${result.pointsAwarded} bonus points added to leaderboard!`
                        : 'Bonus question attempt recorded.'
                      : result.alreadySubmitted
                        ? 'Activity completed (score already recorded).'
                        : `+${result.pointsAwarded} points added to leaderboard!`,
                  4000
                );

                const isCampaignGame = Boolean(getGameCatalogItem(activeGamePlay.gameId).isCampaignGame);
                if (isCampaignGame && activeGamePlayRef.current) {
                  // Immediately refresh classroom leaderboard total points/rankings while deferring
                  // full 12-request classroom reload until the student exits the game modal.
                  pendingGameRefreshRef.current = true;
                  refreshLeaderboard().catch(() => {});
                } else {
                  loadAllClassroomData(true);
                  refreshLeaderboard();
                }
              }
            }}
          />
        );
      })()}

      {/* Course Studio Game & Competition Player Modal */}
      <CourseGamePlayerModal
        isOpen={Boolean(activeCourseGameAssignmentId)}
        gameAssignmentId={activeCourseGameAssignmentId}
        onClose={() => setActiveCourseGameAssignmentId(null)}
        onCompleted={() => {
          loadAllClassroomData(true);
          refreshLeaderboard();
        }}
      />

      {/* Subtle, non-intrusive success notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-slate-900/95 text-white rounded-2xl shadow-xl border border-slate-700/80 text-xs font-bold animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
};
