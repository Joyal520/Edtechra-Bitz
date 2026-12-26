import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Loader2,
  Lock,
  Map,
  Music,
  Play,
  RefreshCw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { ACTIVITY_TYPE_LABELS, gameLibraryService, getGameCatalogItem } from '@/services/gameLibraryService';
import { gameMusicService, type GameMusicSnapshot } from '@/services/gameMusicService';
import { useAuth } from '@/context/AuthContext';
import type {
  CampaignProgressState,
  CompletedLevelRecord,
  GameAssignmentSettings,
  GameCompletionPayload,
  GameConfig,
  GameId,
  GameLevelDefinition,
  GameSubmissionResponse,
  PreservedGameCompletion
} from '@/types/gameLibrary';

function generateAttemptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function formatDurationMmSs(secondsInput: number): string {
  const totalSec = Math.max(0, Math.round(Number(secondsInput) || 0));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getPendingSubmissionStorageKey(
  studentId: string | undefined,
  classroomId: string,
  assignmentId: string | undefined,
  levelId: string | undefined
): string | null {
  if (!classroomId || !assignmentId) return null;
  return `edtechra_pending_game_result_${studentId || 'guest'}_${classroomId}_${assignmentId}_${levelId || 'default'}`;
}

function loadPendingSubmission(storageKey: string | null): PreservedGameCompletion | null {
  if (!storageKey || typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PreservedGameCompletion;
    if (parsed && parsed.payload && typeof parsed.attemptId === 'string') {
      return parsed;
    }
  } catch {
    // Ignore corrupted storage entries
  }
  return null;
}

function savePendingSubmission(storageKey: string | null, record: PreservedGameCompletion): void {
  if (!storageKey || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

function clearPendingSubmission(storageKey: string | null): void {
  if (!storageKey || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
}

interface PendingCampaignLevelPayload {
  assignmentId: string;
  classroomId: string;
  gameId: GameId;
  difficulty?: 'easy' | 'intermediate' | 'hard';
  levelNumber: number;
  scoreEarned: number;
  maxPoints: number;
  stars?: number;
  timeTakenSeconds?: number;
  details?: Record<string, unknown>;
}

function getPendingCampaignLevelStorageKey(studentId: string, assignmentId: string | undefined): string | null {
  if (!studentId || !assignmentId) return null;
  return `edtechra_pending_campaign_lvl_${studentId}_${assignmentId}`;
}

function loadPendingCampaignLevel(storageKey: string | null): PendingCampaignLevelPayload | null {
  if (!storageKey || typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingCampaignLevelPayload;
    if (parsed && parsed.assignmentId && Number(parsed.levelNumber) >= 1) {
      return parsed;
    }
  } catch {
    // Ignore corrupted storage entries
  }
  return null;
}

function savePendingCampaignLevel(storageKey: string | null, payload: PendingCampaignLevelPayload): void {
  if (!storageKey || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

function clearPendingCampaignLevel(storageKey: string | null): void {
  if (!storageKey || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
}

const GameMusicHeaderControl: React.FC = React.memo(() => {
  const [musicSnap, setMusicSnap] = useState<GameMusicSnapshot>(() => gameMusicService.getSnapshot());

  useEffect(() => {
    return gameMusicService.subscribe(setMusicSnap);
  }, []);

  return (
    <>
      {musicSnap.status === 'blocked' && musicSnap.enabled && (
        <button
          type="button"
          onClick={() => gameMusicService.unlockFromUserGesture()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 text-[11px] font-bold animate-pulse cursor-pointer"
          title="Browser blocked autoplay — tap to start 8D background music"
        >
          <Music className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xs:inline sm:inline">Enable 8D Music</span>
          <span className="sm:hidden">Play Music</span>
        </button>
      )}

      {/* Shared 8D Background Music Control */}
      <div
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/10 border border-white/15"
        title="8D Background Music Control (independent of game SFX)"
      >
        <button
          type="button"
          onClick={() => gameMusicService.toggleEnabled()}
          aria-label={musicSnap.enabled ? 'Turn off background music' : 'Turn on background music'}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-white hover:text-amber-300 transition cursor-pointer"
        >
          {musicSnap.enabled ? (
            <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
          <span className="hidden md:inline">
            {musicSnap.enabled ? '8D Music On' : 'Music Off'}
          </span>
        </button>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(musicSnap.volume * 100)}
          onChange={(e) => gameMusicService.setVolume(Number(e.target.value) / 100)}
          aria-label="8D Background music volume"
          disabled={!musicSnap.enabled}
          className="hidden sm:block w-14 md:w-16 h-1.5 accent-emerald-400 cursor-pointer disabled:opacity-40"
        />
      </div>
    </>
  );
});
GameMusicHeaderControl.displayName = 'GameMusicHeaderControl';

interface GamePlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameId: GameId;
  title: string;
  config: GameConfig;
  classroomId: string;
  assignmentId?: string;
  assignmentSettings?: GameAssignmentSettings;
  assignmentInstructions?: string;
  assignmentDueDate?: string | null;
  levelId?: string;
  levelNumber?: number;
  levelTitle?: string;
  questionCount?: number;
  maxPoints?: number;
  isPreview?: boolean;
  isUnavailable?: boolean;
  alreadyCompletedScore?: number | null;
  alreadyCompletedRecord?: CompletedLevelRecord | null;
  nextLevel?: GameLevelDefinition | null;
  nextLevelStatus?: 'completed' | 'available' | 'locked' | null;
  nextLevelLockReason?: string;
  onBackToLevelMap?: () => void;
  onContinueToNextLevel?: (nextLevel: GameLevelDefinition) => void;
  onSubmitted?: (result: GameSubmissionResponse) => void;
}

export const GamePlayerModal: React.FC<GamePlayerModalProps> = ({
  isOpen,
  onClose,
  gameId,
  title,
  config,
  classroomId,
  assignmentId,
  assignmentSettings,
  assignmentInstructions,
  assignmentDueDate,
  levelId,
  levelNumber,
  levelTitle,
  questionCount = 0,
  maxPoints = 100,
  isPreview = false,
  isUnavailable = false,
  alreadyCompletedScore = null,
  alreadyCompletedRecord = null,
  nextLevel = null,
  nextLevelStatus = null,
  nextLevelLockReason,
  onBackToLevelMap,
  onContinueToNextLevel,
  onSubmitted
}) => {
  const { user, profile } = useAuth();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const submittingRef = useRef(false);
  const hasSubmittedThisSessionRef = useRef(false);
  const lastPayloadRef = useRef<GameCompletionPayload | null>(null);

  const [hasStarted, setHasStarted] = useState(isPreview);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<GameSubmissionResponse | null>(null);
  const [preservedCompletion, setPreservedCompletion] = useState<PreservedGameCompletion | null>(null);
  const [completedDetails, setCompletedDetails] = useState<Record<string, unknown> | null>(null);
  const [previewResult, setPreviewResult] = useState<{ score: number; max: number; time: number } | null>(null);
  const campaignStateRef = useRef<CampaignProgressState | null>(null);
  const campaignLevelInFlightRef = useRef<Set<string>>(new Set());
  const campaignBonusInFlightRef = useRef<Set<number>>(new Set());
  const campaignSyncTimerRef = useRef<number | null>(null);
  const [campaignSyncStatus, setCampaignSyncStatus] = useState<{
    state: 'idle' | 'saving' | 'saved' | 'error';
    message: string;
    levelNumber?: number;
  }>({ state: 'idle', message: '' });
  const onCloseRef = useRef(onClose);
  const onSubmittedRef = useRef(onSubmitted);
  const configRef = useRef(config);
  const titleRef = useRef(title);
  const levelTitleRef = useRef(levelTitle);
  const levelNumberRef = useRef(levelNumber);
  const assignmentSettingsRef = useRef(assignmentSettings);

  onCloseRef.current = onClose;
  onSubmittedRef.current = onSubmitted;
  configRef.current = config;
  titleRef.current = title;
  levelTitleRef.current = levelTitle;
  levelNumberRef.current = levelNumber;
  assignmentSettingsRef.current = assignmentSettings;

  const studentId = user?.id || '';
  const studentDisplayName =
    profile?.full_name?.trim() ||
    profile?.name?.trim() ||
    user?.user_metadata?.full_name?.trim() ||
    user?.email ||
    undefined;
  const pendingStorageKey = getPendingSubmissionStorageKey(studentId, classroomId, assignmentId, levelId);
  const pendingCampaignStorageKey = getPendingCampaignLevelStorageKey(studentId, assignmentId);

  const catalogItem = getGameCatalogItem(gameId);
  const isCampaign = Boolean(assignmentSettings?.is_campaign_game) || Boolean(catalogItem.isCampaignGame);
  const supportsScoring = assignmentSettings?.supports_scoring !== false && catalogItem.supportsScoring !== false;
  const showScoresToStudents = supportsScoring && assignmentSettings?.show_scores_to_students !== false;
  const maxAttempts = assignmentSettings?.max_attempts ?? 1;
  const usedAttempts = Number(alreadyCompletedRecord?.attempts || (alreadyCompletedScore !== null ? 1 : 0));
  const attemptsExhausted =
    !isCampaign && alreadyCompletedScore !== null && maxAttempts !== 0 && usedAttempts >= Math.max(1, maxAttempts);

  const syncCampaignLevelCompletion = useCallback(
    async (payload: PendingCampaignLevelPayload) => {
      if (isPreview || !payload.assignmentId) return null;
      const inFlightKey = `${payload.difficulty || 'default'}:${payload.levelNumber}`;
      if (campaignLevelInFlightRef.current.has(inFlightKey)) return null;
      campaignLevelInFlightRef.current.add(inFlightKey);

      savePendingCampaignLevel(pendingCampaignStorageKey, payload);
      if (campaignSyncTimerRef.current !== null) {
        window.clearTimeout(campaignSyncTimerRef.current);
        campaignSyncTimerRef.current = null;
      }
      setCampaignSyncStatus({
        state: 'saving',
        message: `Saving Level ${payload.levelNumber} to classroom leaderboard...`,
        levelNumber: payload.levelNumber
      });
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'EDTECHRA_CAMPAIGN_SYNC_STATUS', status: 'saving', levelNumber: payload.levelNumber },
        window.location.origin
      );

      try {
        const res = await gameLibraryService.completeCampaignLevel(payload);
        if (res.success && res.campaignState) {
          clearPendingCampaignLevel(pendingCampaignStorageKey);
          campaignStateRef.current = res.campaignState;
          const totalPts = res.totalPointsEarned ?? res.campaignState.totalScore ?? 0;
          const lvlPts = res.levelPointsEarned ?? res.campaignState.levelScore ?? totalPts;
          const bonusPts = res.bonusPointsEarned ?? res.campaignState.bonusScore ?? 0;
          const earnedNow = res.pointsAwarded ?? 0;

          setCampaignSyncStatus({
            state: 'saved',
            levelNumber: payload.levelNumber,
            message: res.alreadySubmitted
              ? `Level ${payload.levelNumber} synced · Activity Total: ${totalPts} pts`
              : `+${earnedNow} pts saved to classroom leaderboard! Total: ${totalPts} pts`
          });
          campaignSyncTimerRef.current = window.setTimeout(() => {
            setCampaignSyncStatus((prev) => (prev.state === 'saved' ? { state: 'idle', message: '' } : prev));
          }, 4200);

          iframeRef.current?.contentWindow?.postMessage(
            { type: 'EDTECHRA_CAMPAIGN_STATE_SYNC', campaignState: res.campaignState },
            window.location.origin
          );
          iframeRef.current?.contentWindow?.postMessage(
            {
              type: 'EDTECHRA_CAMPAIGN_SYNC_STATUS',
              status: 'saved',
              levelNumber: payload.levelNumber,
              alreadySubmitted: Boolean(res.alreadySubmitted),
              pointsAwarded: earnedNow,
              levelPointsEarned: lvlPts,
              bonusPointsEarned: bonusPts,
              totalPointsEarned: totalPts,
              completedAllReleased: Boolean(res.completedAllReleased),
              campaignState: res.campaignState
            },
            window.location.origin
          );

          onSubmittedRef.current?.({
            success: true,
            alreadySubmitted: Boolean(res.alreadySubmitted),
            pointsAwarded: earnedNow,
            maxPoints: payload.maxPoints,
            percentage: 100,
            timeTakenSeconds: payload.timeTakenSeconds ?? 0,
            levelId: String(payload.levelNumber),
            completedLevelsCount: res.completedCount,
            totalLevels: res.campaignState.releasedCount,
            totalPointsEarned: totalPts
          });
          return res;
        }

        const errMsg = res.error || 'Could not sync level score to leaderboard. Please retry.';
        setCampaignSyncStatus({
          state: 'error',
          message: errMsg,
          levelNumber: payload.levelNumber
        });
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'EDTECHRA_CAMPAIGN_SYNC_STATUS', status: 'error', levelNumber: payload.levelNumber, error: errMsg },
          window.location.origin
        );
        return res;
      } finally {
        campaignLevelInFlightRef.current.delete(inFlightKey);
      }
    },
    [isPreview, pendingCampaignStorageKey]
  );

  useEffect(() => {
    if (!isOpen || !isCampaign || isPreview || !assignmentId) {
      campaignStateRef.current = null;
      setCampaignSyncStatus({ state: 'idle', message: '' });
      return;
    }
    let cancelled = false;
    gameLibraryService.getCampaignState(assignmentId).then(async (res) => {
      if (cancelled) return;
      if (res.campaignState) {
        campaignStateRef.current = res.campaignState;
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'EDTECHRA_CAMPAIGN_STATE_SYNC', campaignState: res.campaignState },
          window.location.origin
        );
      }
      const pending = loadPendingCampaignLevel(pendingCampaignStorageKey);
      if (pending && pending.assignmentId === assignmentId) {
        await syncCampaignLevelCompletion(pending);
      }
    });
    return () => {
      cancelled = true;
      if (campaignSyncTimerRef.current !== null) {
        window.clearTimeout(campaignSyncTimerRef.current);
        campaignSyncTimerRef.current = null;
      }
    };
  }, [isOpen, isCampaign, isPreview, assignmentId, pendingCampaignStorageKey, syncCampaignLevelCompletion]);

  const submitScorePayload = useCallback(
    async (payload: GameCompletionPayload) => {
      if (!assignmentId || submittingRef.current || hasSubmittedThisSessionRef.current) return;
      lastPayloadRef.current = payload;
      setCompletedDetails(payload.details || null);
      submittingRef.current = true;
      setSubmitting(true);

      const result = await gameLibraryService.submitGameCompletion({
        assignmentId,
        classroomId,
        payload
      });

      if (result?.details && typeof result.details === 'object') {
        setCompletedDetails(result.details);
      }

      submittingRef.current = false;
      setSubmitting(false);
      setSubmissionResult(result);

      if (result.success) {
        hasSubmittedThisSessionRef.current = true;
        clearPendingSubmission(pendingStorageKey);
        onSubmittedRef.current?.(result);
      }
    },
    [assignmentId, classroomId, pendingStorageKey]
  );

  useEffect(() => {
    // Reset attempt state whenever modal closes or switches to a different assignment/level
    submittingRef.current = false;
    hasSubmittedThisSessionRef.current = false;
    lastPayloadRef.current = null;
    setHasStarted(isPreview);
    setSubmitting(false);
    setSubmissionResult(null);
    setPreservedCompletion(null);
    setCompletedDetails(null);
    setPreviewResult(null);

    if (isOpen && !isPreview && assignmentId && !attemptsExhausted) {
      const savedPending = loadPendingSubmission(pendingStorageKey);
      if (savedPending && savedPending.gameId === gameId) {
        lastPayloadRef.current = savedPending.payload;
        setPreservedCompletion(savedPending);
        setCompletedDetails(savedPending.payload.details || null);
        setSubmissionResult({
          success: false,
          pointsAwarded: 0,
          maxPoints: savedPending.maxPoints,
          error: 'Your completed score is saved locally and ready to submit.'
        });
      }
    } else if (isOpen && attemptsExhausted) {
      clearPendingSubmission(pendingStorageKey);
    }
  }, [isOpen, isPreview, assignmentId, gameId, levelId, attemptsExhausted, pendingStorageKey]);

  useEffect(() => {
    if (!isOpen) return;

    const targetOrigin = window.location.origin;

    const handleMessage = async (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      if (event.origin !== targetOrigin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'EDTECHRA_GAME_READY') {
        if (data.gameId && String(data.gameId) !== gameId) return;
        const curSettings = assignmentSettingsRef.current;
        const curLevelNum = levelNumberRef.current;
        const fallbackLr = curSettings?.level_release;
        const fallbackCampaignState = isCampaign
          ? campaignStateRef.current || {
              assignmentId: assignmentId || '',
              classroomId,
              gameId,
              totalLevels: Number(fallbackLr?.total_levels || curSettings?.total_levels || catalogItem.totalLevels || 1000),
              releasedStart: Number(fallbackLr?.released_start ?? 1),
              releasedEnd: Number(fallbackLr?.released_end ?? catalogItem.defaultInitialReleaseEnd ?? 10),
              releasedCount: 0,
              releaseHistory: [],
              pointsPerLevel: Number(curSettings?.points_per_level ?? 10),
              highestUnlockedLevel: Number(curLevelNum || fallbackLr?.released_start || 1),
              currentLevel: Number(curLevelNum || fallbackLr?.released_start || 1),
              completedCount: 0,
              completedInReleased: 0,
              completedAllReleased: false,
              totalScore: 0,
              totalTimeSeconds: 0,
              completedLevels: {}
            }
          : undefined;

        const initPayload = {
          mode: isPreview ? 'preview' : 'student',
          title: titleRef.current,
          levelNumber: curLevelNum,
          levelTitle: levelTitleRef.current,
          maxPoints,
          assignmentId,
          classroomId,
          levelId,
          config: configRef.current,
          ...(fallbackCampaignState ? { campaignState: fallbackCampaignState } : {})
        };
        iframeRef.current.contentWindow?.postMessage(
          {
            type: 'EDTECHRA_INIT_GAME',
            payload: initPayload,
            ...initPayload
          },
          targetOrigin
        );
        return;
      }

      if (data.type === 'EDTECHRA_CAMPAIGN_LEVEL_COMPLETE') {
        if (isPreview || !assignmentId) return;
        const lvlNum = Number(data.levelNumber || 1);
        await syncCampaignLevelCompletion({
          assignmentId,
          classroomId,
          gameId,
          difficulty: data.difficulty ? (String(data.difficulty) as 'easy' | 'intermediate' | 'hard') : undefined,
          levelNumber: lvlNum,
          scoreEarned: Number(data.scoreEarned ?? 0),
          maxPoints: Number(data.maxPoints ?? maxPoints ?? 10),
          stars: data.stars !== undefined ? Number(data.stars) : undefined,
          timeTakenSeconds: Number(data.timeTakenSeconds ?? 0),
          details: data.details && typeof data.details === 'object' ? data.details : undefined
        });
        return;
      }

      if (data.type === 'EDTECHRA_CAMPAIGN_RETRY_SYNC') {
        if (isPreview || !assignmentId) return;
        const pending = loadPendingCampaignLevel(pendingCampaignStorageKey);
        if (pending && pending.assignmentId === assignmentId) {
          await syncCampaignLevelCompletion(pending);
        }
        return;
      }

      if (data.type === 'EDTECHRA_CAMPAIGN_BONUS_SUBMIT') {
        if (isPreview || !assignmentId) return;
        const milestone = Number(data.milestone || 0);
        if (!Number.isInteger(milestone) || milestone < 5) return;
        if (campaignBonusInFlightRef.current.has(milestone)) return;
        campaignBonusInFlightRef.current.add(milestone);

        setCampaignSyncStatus({
          state: 'saving',
          message: `Saving Bonus Question #${milestone / 5} to leaderboard...`
        });

        try {
          const res = await gameLibraryService.submitCampaignBonus({
            assignmentId,
            classroomId,
            gameId,
            milestone,
            questionId: data.questionId ? String(data.questionId) : undefined,
            selectedOption: data.selectedOption !== undefined && data.selectedOption !== null ? Number(data.selectedOption) : null,
            skipped: Boolean(data.skipped)
          });

          if (res.campaignState) {
            campaignStateRef.current = res.campaignState;
            iframeRef.current?.contentWindow?.postMessage(
              { type: 'EDTECHRA_CAMPAIGN_STATE_SYNC', campaignState: res.campaignState },
              targetOrigin
            );
          }

          iframeRef.current?.contentWindow?.postMessage(
            {
              type: 'EDTECHRA_CAMPAIGN_BONUS_RESULT',
              ...res
            },
            targetOrigin
          );

          if (res.success) {
            const totalPts = res.totalPointsEarned ?? res.campaignState?.totalScore ?? 0;
            const bPts = res.bonusPointsAwarded ?? 0;
            setCampaignSyncStatus({
              state: 'saved',
              message:
                bPts > 0
                  ? `+${bPts} bonus pts saved to leaderboard! Total: ${totalPts} pts`
                  : `Bonus question recorded · Total: ${totalPts} pts`
            });
            if (campaignSyncTimerRef.current !== null) {
              window.clearTimeout(campaignSyncTimerRef.current);
            }
            campaignSyncTimerRef.current = window.setTimeout(() => {
              setCampaignSyncStatus((prev) => (prev.state === 'saved' ? { state: 'idle', message: '' } : prev));
            }, 4200);

            onSubmittedRef.current?.({
              success: true,
              alreadySubmitted: Boolean(res.alreadyAttempted),
              pointsAwarded: bPts,
              maxPoints: res.maxBonusPoints ?? 10,
              percentage: res.isCorrect ? 100 : 0,
              timeTakenSeconds: 0,
              completedLevelsCount: res.campaignState?.completedCount,
              totalLevels: res.campaignState?.releasedCount,
              totalPointsEarned: totalPts,
              details: {
                isBonusSubmission: true,
                bonusMilestone: res.milestone,
                bonusNumber: res.bonusNumber,
                isCorrect: Boolean(res.isCorrect)
              }
            });
          } else {
            setCampaignSyncStatus({
              state: res.alreadyAttempted ? 'idle' : 'error',
              message: res.error || 'Could not save bonus answer.'
            });
          }
        } finally {
          campaignBonusInFlightRef.current.delete(milestone);
        }
        return;
      }

      if (data.type === 'EDTECHRA_JIGSAW_FETCH_STATE') {
        const reqId = data.requestId;
        const curConfig = configRef.current as any;
        if (isPreview || !assignmentId) {
          iframeRef.current.contentWindow?.postMessage(
            {
              type: 'EDTECHRA_JIGSAW_RESPONSE',
              requestId: reqId,
              data: {
                success: true,
                alreadyCompleted: false,
                questionsEnabled: Boolean(curConfig?.questionsEnabled),
                questionCount: Array.isArray(curConfig?.questions) ? curConfig.questions.length : 0,
                inProgress: { puzzleCompleted: false, answers: {}, currentQuestionIndex: 0 },
                unlockedQuestions: []
              }
            },
            targetOrigin
          );
          return;
        }
        const result = await gameLibraryService.getJigsawState(assignmentId, levelId);
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'EDTECHRA_JIGSAW_RESPONSE', requestId: reqId, data: result },
          targetOrigin
        );
        return;
      }

      if (data.type === 'EDTECHRA_JIGSAW_UNLOCK_QUESTIONS') {
        const reqId = data.requestId;
        const curConfig = configRef.current as any;
        if (isPreview || !assignmentId) {
          const qs = Array.isArray(curConfig?.questions) ? curConfig.questions : [];
          iframeRef.current.contentWindow?.postMessage(
            {
              type: 'EDTECHRA_JIGSAW_RESPONSE',
              requestId: reqId,
              data: {
                success: true,
                puzzleCompleted: true,
                questionsEnabled: Boolean(curConfig?.questionsEnabled) && qs.length > 0,
                questionCount: qs.length,
                questions: qs,
                answers: {},
                currentQuestionIndex: 0
              }
            },
            targetOrigin
          );
          return;
        }
        const result = await gameLibraryService.unlockJigsawQuestions(assignmentId, levelId);
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'EDTECHRA_JIGSAW_RESPONSE', requestId: reqId, data: result },
          targetOrigin
        );
        return;
      }

      if (data.type === 'EDTECHRA_JIGSAW_SUBMIT_ANSWER') {
        const reqId = data.requestId;
        if (isPreview || !assignmentId) {
          iframeRef.current.contentWindow?.postMessage(
            {
              type: 'EDTECHRA_JIGSAW_RESPONSE',
              requestId: reqId,
              data: { success: true, previewMode: true }
            },
            targetOrigin
          );
          return;
        }
        const result = await gameLibraryService.submitJigsawAnswer({
          assignmentId,
          levelId,
          questionId: String(data.questionId || ''),
          submittedAnswer: data.submittedAnswer
        });
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'EDTECHRA_JIGSAW_RESPONSE', requestId: reqId, data: result },
          targetOrigin
        );
        return;
      }

      if (data.type === 'EDTECHRA_SFX_DUCK') {
        gameMusicService.duck(Number(data.durationMs) || 950);
        return;
      }

      if (data.type === 'EDTECHRA_GAME_EXIT') {
        onCloseRef.current();
        return;
      }

      if (data.type === 'EDTECHRA_GAME_COMPLETE') {
        const raw = data.payload && typeof data.payload === 'object' ? data.payload : data;
        if (raw.gameId && String(raw.gameId) !== gameId) return;

        const attemptId =
          typeof raw.attemptId === 'string' && raw.attemptId.trim()
            ? raw.attemptId.trim()
            : generateAttemptId();
        const completedAt = new Date().toISOString();
        const rawDetails: Record<string, unknown> =
          raw.details && typeof raw.details === 'object' ? { ...raw.details } : {};

        const totalQ = Number(
          rawDetails.totalQuestions ??
            rawDetails.total ??
            rawDetails.totalWords ??
            rawDetails.totalPuzzles ??
            rawDetails.pairs ??
            questionCount ??
            0
        );
        const qCompleted = Number(
          rawDetails.questionsCompleted ?? rawDetails.questionsAnswered ?? totalQ
        );
        const correctAns = Number(
          rawDetails.correctAnswers ??
            rawDetails.solved ??
            rawDetails.wordsSolved ??
            rawDetails.puzzlesCompleted ??
            rawDetails.pairs ??
            qCompleted
        );
        const accuracyVal =
          typeof rawDetails.accuracyPct === 'number'
            ? rawDetails.accuracyPct
            : totalQ > 0
              ? Math.round((correctAns / totalQ) * 100)
              : 100;
        const hintsUsedVal = Number(rawDetails.hintsUsed ?? 0);
        const timeSec = Math.max(0, Number(raw.timeTakenSeconds ?? 0));
        const normalizedScoreEarned = supportsScoring ? Math.max(0, Number(raw.scoreEarned ?? 0)) : 0;
        const normalizedMaxPoints = supportsScoring
          ? Math.max(0, Number(raw.maxAvailablePoints ?? raw.maxPoints ?? maxPoints))
          : 0;
        const displayRawScore =
          typeof rawDetails.rawScore === 'number' ? rawDetails.rawScore : normalizedScoreEarned;

        const enrichedDetails: Record<string, unknown> = {
          ...rawDetails,
          attemptId,
          completedAt,
          ...(totalQ > 0 ? { totalQuestions: totalQ, questionsCompleted: qCompleted, correctAnswers: correctAns, accuracyPct: accuracyVal } : {}),
          completionPct: 100
        };

        const payload: GameCompletionPayload = {
          gameId,
          levelId,
          attemptId,
          completedAt,
          scoreEarned: normalizedScoreEarned,
          maxPoints: normalizedMaxPoints,
          completed: raw.completionStatus
            ? raw.completionStatus === 'completed'
            : Boolean(raw.completed ?? true),
          timeTakenSeconds: timeSec,
          details: enrichedDetails
        };

        if (isPreview || !assignmentId) {
          setPreviewResult({
            score: payload.scoreEarned,
            max: payload.maxPoints,
            time: payload.timeTakenSeconds
          });
          return;
        }

        const preservedRecord: PreservedGameCompletion = {
          attemptId,
          studentId,
          studentName: studentDisplayName,
          classroomId,
          activityId: assignmentId,
          activityName: titleRef.current,
          gameId,
          levelId,
          score: displayRawScore,
          scoreEarned: payload.scoreEarned,
          maxPoints: payload.maxPoints,
          totalQuestions: totalQ,
          correctAnswers: correctAns,
          completionPercentage: 100,
          timeTakenSeconds: timeSec,
          hintsUsed: hintsUsedVal,
          accuracy: accuracyVal,
          completedAt,
          payload
        };

        setPreservedCompletion(preservedRecord);
        savePendingSubmission(pendingStorageKey, preservedRecord);
        await submitScorePayload(payload);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isOpen, isPreview, maxPoints, questionCount, gameId, classroomId, assignmentId, levelId, studentId, studentDisplayName, pendingStorageKey, pendingCampaignStorageKey, supportsScoring, isCampaign, catalogItem.totalLevels, catalogItem.defaultInitialReleaseEnd, submitScorePayload, syncCampaignLevelCompletion]);

  const shouldPlayMusic =
    isOpen &&
    hasStarted &&
    !preservedCompletion &&
    !submissionResult?.success &&
    gameId !== 'box-breathing' &&
    gameId !== 'loopia' &&
    !(!isPreview && isUnavailable) &&
    !(!isPreview && attemptsExhausted);

  useEffect(() => {
    if (shouldPlayMusic) {
      gameMusicService.start();
    } else {
      gameMusicService.stop(350);
    }
    return () => {
      if (!isOpen) {
        gameMusicService.stop(350);
      }
    };
  }, [shouldPlayMusic, isOpen]);

  useEffect(() => {
    return () => {
      gameMusicService.stop(250);
    };
  }, []);

  if (!isOpen) return null;

  const isUnpublishedError = Boolean(
    submissionResult &&
      !submissionResult.success &&
      /unpublished/i.test(submissionResult.error || '')
  );
  const effectiveUnavailable = !isPreview && (isUnavailable || isUnpublishedError);

  const isLockedCompleted =
    !isPreview &&
    !effectiveUnavailable &&
    (attemptsExhausted || Boolean(submissionResult?.success));

  const showCompletionScreen =
    !isPreview &&
    !effectiveUnavailable &&
    (isLockedCompleted || Boolean(preservedCompletion));

  const isPendingSubmission = Boolean(preservedCompletion) && !isLockedCompleted;

  const finalPointsAwarded =
    submissionResult?.success
      ? submissionResult.alreadySubmitted
        ? 0
        : submissionResult.pointsAwarded
      : preservedCompletion?.scoreEarned ?? 0;
  const finalScoreEarned =
    submissionResult?.success
      ? submissionResult.alreadySubmitted
        ? submissionResult.existingScore ?? alreadyCompletedScore ?? 0
        : submissionResult.pointsAwarded
      : alreadyCompletedScore ?? preservedCompletion?.scoreEarned ?? 0;

  const activeDetails =
    completedDetails ||
    preservedCompletion?.payload.details ||
    (alreadyCompletedRecord?.details as Record<string, unknown> | undefined) ||
    null;

  const resolvedTimeSeconds = Number(
    submissionResult?.timeTakenSeconds ??
      preservedCompletion?.timeTakenSeconds ??
      alreadyCompletedRecord?.timeTakenSeconds ??
      0
  );
  const resolvedAccuracyPct =
    typeof activeDetails?.accuracyPct === 'number'
      ? Number(activeDetails.accuracyPct)
      : preservedCompletion
        ? preservedCompletion.accuracy
        : null;
  const resolvedHintsUsed =
    typeof activeDetails?.hintsUsed === 'number'
      ? Number(activeDetails.hintsUsed)
      : preservedCompletion
        ? preservedCompletion.hintsUsed
        : null;

  const resolvedTotalQuestions = Number(
    activeDetails?.totalQuestions ??
      activeDetails?.total ??
      activeDetails?.totalWords ??
      activeDetails?.totalPuzzles ??
      activeDetails?.pairs ??
      questionCount ??
      0
  );
  const resolvedQuestionsCompleted = Number(
    activeDetails?.questionsAnswered ??
      activeDetails?.questionsCompleted ??
      resolvedTotalQuestions
  );
  const resolvedCorrectAnswers = Number(
    activeDetails?.correctAnswers ??
      activeDetails?.solved ??
      activeDetails?.wordsSolved ??
      activeDetails?.puzzlesCompleted ??
      activeDetails?.pairs ??
      resolvedQuestionsCompleted
  );
  const isJigsawWithQuestions =
    gameId === 'classroom-jigsaw' && Boolean(activeDetails?.questionsEnabled);
  const jigsawIncorrectAnswers = Number(
    activeDetails?.incorrectAnswers ?? Math.max(0, resolvedQuestionsCompleted - resolvedCorrectAnswers)
  );
  const jigsawAccuracyPct = Number(
    activeDetails?.accuracyPct ??
      (resolvedTotalQuestions > 0
        ? Math.round((resolvedCorrectAnswers / resolvedTotalQuestions) * 100)
        : 100)
  );
  const jigsawPuzzlePoints = Number(activeDetails?.puzzlePoints ?? 0);
  const jigsawQuestionPoints = Number(activeDetails?.questionPoints ?? 0);

  const displayLevelHeading = levelNumber
    ? `Level ${levelNumber}`
    : levelTitle || 'this level';
  const displayLevelTitle = levelTitle || title;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-slate-950">
      {/* Compact Header Bar */}
      <header className="flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-900/95 border-b border-white/10 text-white shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg bg-gradient-to-br ${catalogItem.accentColor} flex items-center justify-center shrink-0 shadow-sm`}
          >
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold truncate">{title}</h2>
              {isPreview ? (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
                  Teacher Preview
                </span>
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 shrink-0">
                  {catalogItem.name}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {isPreview
                ? 'Testing activity — results are not recorded in preview mode'
                : !supportsScoring
                  ? 'Mindfulness & wellness session — completion recorded'
                  : showScoresToStudents
                    ? `Available Points: ${maxPoints} pts`
                    : 'Activity completion & metrics tracked'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {gameId !== 'loopia' && <GameMusicHeaderControl />}

          {isLockedCompleted && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {showScoresToStudents ? `Completed (${finalScoreEarned} / ${maxPoints} pts)` : 'Completed'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition"
            aria-label="Close game"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Score Submission / Retry Banner (shown only when completion screen is not active) */}
      {submitting && !showCompletionScreen && (
        <div className="px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center justify-center gap-2 shrink-0">
          <Loader2 className="w-4 h-4 animate-spin" />
          Saving your score and updating the classroom leaderboard...
        </div>
      )}

      {submissionResult && !submissionResult.success && !showCompletionScreen && (
        <div className="px-4 py-2.5 bg-rose-600/95 text-white text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{submissionResult.error || 'Could not save score. Your attempt is not locked yet.'}</span>
          </div>
          {(preservedCompletion?.payload || lastPayloadRef.current) && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                const retryPayload = preservedCompletion?.payload || lastPayloadRef.current;
                if (retryPayload) void submitScorePayload(retryPayload);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/20 hover:bg-white/30 disabled:opacity-50 text-xs font-bold shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${submitting ? 'animate-spin' : ''}`} />
              {submitting ? 'Retrying...' : 'Retry Submission'}
            </button>
          )}
        </div>
      )}

      {isCampaign && !isPreview && !showCompletionScreen && campaignSyncStatus.state !== 'idle' && (
        <div
          className={`px-4 py-2 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 shrink-0 ${
            campaignSyncStatus.state === 'saving'
              ? 'bg-sky-600 text-white justify-center'
              : campaignSyncStatus.state === 'saved'
                ? 'bg-emerald-600 text-white justify-center'
                : 'bg-rose-600/95 text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            {campaignSyncStatus.state === 'saving' && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
            {campaignSyncStatus.state === 'saved' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {campaignSyncStatus.state === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{campaignSyncStatus.message}</span>
          </div>
          {campaignSyncStatus.state === 'error' && (
            <button
              type="button"
              onClick={() => {
                const pending = loadPendingCampaignLevel(pendingCampaignStorageKey);
                if (pending) void syncCampaignLevelCompletion(pending);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/20 hover:bg-white/30 text-xs font-bold shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Sync
            </button>
          )}
        </div>
      )}

      {previewResult && (
        <div className="px-4 py-2 bg-amber-500/95 text-slate-950 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 shrink-0">
          <span>
            {supportsScoring
              ? `Preview Complete! Activity reported ${previewResult.score} / ${previewResult.max} in ${previewResult.time}s.`
              : `Preview Complete! Mindfulness session finished in ${previewResult.time}s.`}
          </span>
          <button
            type="button"
            onClick={() => setPreviewResult(null)}
            className="px-2.5 py-0.5 rounded bg-slate-900/15 hover:bg-slate-900/25 text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content: Unavailable Notice OR Level Completion Screen OR Student Pre-Start Briefing OR Live Activity Iframe */}
      {effectiveUnavailable ? (
        <div className="flex-1 w-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 overflow-y-auto">
          <div className="max-w-md w-full rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold uppercase tracking-wider">
                Unavailable
              </span>
              <h3 className="text-xl font-black text-slate-900 pt-1">
                This activity is currently unavailable
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your teacher has unpublished this assignment. New attempts cannot be started, and your existing progress remains safely preserved.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition cursor-pointer"
            >
              Back to Classroom
            </button>
          </div>
        </div>
      ) : showCompletionScreen ? (
        <div className="flex-1 w-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 overflow-y-auto">
          <div className="max-w-lg w-full rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 text-center space-y-5">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-sm ${
                !supportsScoring
                  ? 'bg-teal-100 text-teal-600'
                  : isPendingSubmission
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-emerald-100 text-emerald-600'
              }`}
            >
              {!supportsScoring ? <CheckCircle2 className="w-8 h-8" /> : <Trophy className="w-8 h-8" />}
            </div>

            <div className="space-y-1">
              <p
                className={`text-xs font-black uppercase tracking-widest ${
                  isPendingSubmission ? 'text-amber-600' : 'text-emerald-600'
                }`}
              >
                {!supportsScoring ? 'SESSION COMPLETED' : '🎉 GAME COMPLETE!'}
              </p>
              <h3 className="text-2xl font-black text-slate-900">
                {!supportsScoring
                  ? `Well done finishing ${catalogItem.name}!`
                  : `You've completed ${displayLevelHeading}!`}
              </h3>
              <p className="text-xs font-semibold text-slate-500">
                {displayLevelTitle} • {catalogItem.name}
              </p>
            </div>

            {!supportsScoring ? (
              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-teal-50/70 border border-teal-200 text-left">
                <div className="p-2.5 rounded-xl bg-white border border-teal-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Session Status
                  </p>
                  <p className="text-base font-black text-teal-700 mt-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Completed
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-teal-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Duration
                  </p>
                  <p className="text-lg font-black text-slate-900 mt-0.5">
                    {Number(activeDetails?.durationSeconds ?? submissionResult?.timeTakenSeconds ?? 0)}s
                  </p>
                </div>
                {typeof activeDetails?.cyclesCompleted === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-teal-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Breathing Cycles
                    </p>
                    <p className="text-lg font-black text-slate-900 mt-0.5">
                      {String(activeDetails.cyclesCompleted)}
                    </p>
                  </div>
                )}
                {typeof activeDetails?.paceSeconds === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-teal-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Square Pace
                    </p>
                    <p className="text-lg font-black text-slate-900 mt-0.5">
                      {String(activeDetails.paceSeconds)}s per side
                    </p>
                  </div>
                )}
              </div>
            ) : isJigsawWithQuestions ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left">
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Puzzle Status
                  </p>
                  <p className="text-sm sm:text-base font-black text-emerald-700 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Completed
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Questions Answered
                  </p>
                  <p className="text-lg font-black text-slate-900 mt-0.5">
                    {resolvedQuestionsCompleted}
                    {resolvedTotalQuestions > 0 ? ` / ${resolvedTotalQuestions}` : ''}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Accuracy
                  </p>
                  <p className="text-lg font-black text-indigo-700 mt-0.5">{jigsawAccuracyPct}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Correct / Incorrect
                  </p>
                  <p className="text-base font-black mt-0.5">
                    <span className="text-emerald-700">{resolvedCorrectAnswers} ✓</span>
                    <span className="text-slate-300 mx-1.5">/</span>
                    <span className="text-rose-600">{jigsawIncorrectAnswers} ✗</span>
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Puzzle / Quiz Pts
                  </p>
                  <p className="text-base font-black text-slate-900 mt-0.5">
                    {jigsawPuzzlePoints} + {jigsawQuestionPoints}
                  </p>
                </div>
                {showScoresToStudents && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Total Points
                    </p>
                    <p className="text-lg font-black text-emerald-600 flex items-center gap-1 mt-0.5">
                      <Award className="w-4 h-4 shrink-0" />
                      +{submissionResult?.success && !submissionResult.alreadySubmitted ? finalPointsAwarded : finalScoreEarned}
                      <span className="text-xs font-bold text-slate-400"> / {maxPoints}</span>
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left">
                {typeof activeDetails?.rawScore === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Final Score
                    </p>
                    <p className="text-lg font-black text-slate-900 mt-0.5">
                      {String(activeDetails.rawScore)}
                    </p>
                  </div>
                )}
                {resolvedTotalQuestions > 0 && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Questions Solved
                    </p>
                    <p className="text-lg font-black text-emerald-700 mt-0.5">
                      {resolvedCorrectAnswers} / {resolvedTotalQuestions}
                    </p>
                  </div>
                )}
                {resolvedAccuracyPct !== null && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Accuracy
                    </p>
                    <p className="text-lg font-black text-indigo-700 mt-0.5">
                      {String(resolvedAccuracyPct)}%
                    </p>
                  </div>
                )}
                {resolvedTimeSeconds > 0 && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Time
                    </p>
                    <p className="text-lg font-black text-slate-900 mt-0.5 font-mono">
                      {formatDurationMmSs(resolvedTimeSeconds)}
                    </p>
                  </div>
                )}
                {resolvedHintsUsed !== null && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Hints Used
                    </p>
                    <p className="text-lg font-black text-slate-900 mt-0.5">
                      {String(resolvedHintsUsed)}
                    </p>
                  </div>
                )}
                {typeof activeDetails?.highestNumberRemembered === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Longest Sequence
                    </p>
                    <p className="text-lg font-black text-indigo-700 mt-0.5">
                      {String(activeDetails.highestNumberRemembered)} digits
                    </p>
                  </div>
                )}
                {typeof activeDetails?.longestPattern === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Longest Pattern
                    </p>
                    <p className="text-lg font-black text-indigo-700 mt-0.5">
                      {String(activeDetails.longestPattern)} steps
                    </p>
                  </div>
                )}
                {typeof activeDetails?.levelReached === 'number' && typeof activeDetails?.longestPattern !== 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Level Reached
                    </p>
                    <p className="text-lg font-black text-indigo-700 mt-0.5">
                      Level {String(activeDetails.levelReached)}
                    </p>
                  </div>
                )}
                {typeof activeDetails?.levelsCompleted === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Levels Completed
                    </p>
                    <p className="text-lg font-black text-slate-900 mt-0.5">
                      {String(activeDetails.levelsCompleted)}
                    </p>
                  </div>
                )}
                {typeof activeDetails?.xpEarned === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      XP Earned
                    </p>
                    <p className="text-lg font-black text-amber-600 mt-0.5">
                      +{String(activeDetails.xpEarned)} XP
                    </p>
                  </div>
                )}
                {typeof activeDetails?.bestStreak === 'number' && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Best Streak
                    </p>
                    <p className="text-lg font-black text-orange-600 mt-0.5">
                      {String(activeDetails.bestStreak)} 🔥
                    </p>
                  </div>
                )}
                {showScoresToStudents && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isPendingSubmission ? 'Leaderboard Points' : 'Points Awarded'}
                    </p>
                    <p
                      className={`text-lg font-black flex items-center gap-1 mt-0.5 ${
                        isPendingSubmission ? 'text-amber-600' : 'text-emerald-600'
                      }`}
                    >
                      <Award className="w-4 h-4 shrink-0" />
                      +{submissionResult?.success && !submissionResult.alreadySubmitted ? finalPointsAwarded : finalScoreEarned}
                      <span className="text-xs font-bold text-slate-400"> / {maxPoints}</span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {submitting ? (
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-center justify-center gap-2.5 font-bold">
                <Loader2 className="w-4 h-4 shrink-0 animate-spin text-sky-600" />
                <span>Submitting your score to the classroom leaderboard...</span>
              </div>
            ) : isPendingSubmission ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-amber-950">
                      Your game is complete! Your score hasn&apos;t been submitted yet.
                    </p>
                    {submissionResult?.error && (
                      <p className="text-xs text-amber-800 leading-relaxed">
                        {submissionResult.error}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    const retryPayload = preservedCompletion?.payload || lastPayloadRef.current;
                    if (retryPayload) void submitScorePayload(retryPayload);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} />
                  <span>{submitting ? 'Retrying Submission...' : 'Retry Submission'}</span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  {!supportsScoring
                    ? 'Your mindfulness session completion and duration have been saved.'
                    : submissionResult?.message
                      ? submissionResult.message
                      : alreadyCompletedScore !== null || submissionResult?.alreadySubmitted
                        ? 'Score recorded on the classroom leaderboard.'
                        : 'Score submitted to the classroom leaderboard!'}
                </span>
              </div>
            )}

            {nextLevel && nextLevelStatus === 'locked' && nextLevelLockReason && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center justify-center gap-2 font-semibold text-left">
                <Lock className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  Next level ({nextLevel.title}) is locked: {nextLevelLockReason}
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={onBackToLevelMap || onClose}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-slate-200 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition cursor-pointer"
              >
                <Map className="w-4 h-4" />
                Return to Games &amp; Training
              </button>
              {nextLevel && nextLevelStatus === 'available' && onContinueToNextLevel && (
                <button
                  type="button"
                  onClick={() => onContinueToNextLevel(nextLevel)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  <span>Continue to Level {nextLevel.levelNumber}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : !hasStarted && !isPreview ? (
        <div className="flex-1 w-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 overflow-y-auto">
          <div className="max-w-lg w-full rounded-3xl bg-white overflow-hidden shadow-2xl border border-slate-200">
            <div className="w-full aspect-video bg-slate-100 relative overflow-hidden">
              <img
                src={catalogItem.thumbnailUrl}
                alt={catalogItem.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-900/80 text-white">
                  {catalogItem.category}
                </span>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/90 text-slate-800">
                  {ACTIVITY_TYPE_LABELS[assignmentSettings?.activity_type || catalogItem.activityType]}
                </span>
              </div>
              <span
                className={`absolute top-3 right-3 text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
                  assignmentSettings?.is_compulsory === false
                    ? 'bg-teal-50 text-teal-800 border-teal-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {assignmentSettings?.is_compulsory === false ? 'Optional' : 'Compulsory'}
              </span>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-xl font-black text-slate-900">{title}</h3>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">
                  {catalogItem.name}
                  {catalogItem.estimatedDuration ? ` • ${catalogItem.estimatedDuration}` : ''}
                  {supportsScoring && showScoresToStudents ? ` • Up to ${maxPoints} pts` : ''}
                </p>
              </div>

              {(assignmentSettings?.teacher_instructions || assignmentInstructions) && (
                <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-100 text-xs text-sky-950 leading-relaxed">
                  <div className="font-extrabold text-sky-800 mb-1">Teacher Instructions</div>
                  {assignmentSettings?.teacher_instructions || assignmentInstructions}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-semibold">
                {assignmentDueDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-600" />
                    Due {new Date(assignmentDueDate).toLocaleString()}
                  </span>
                )}
                <span>
                  Attempts: {maxAttempts === 0 ? 'Unlimited' : `${usedAttempts}/${maxAttempts} used`}
                </span>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onBackToLevelMap || onClose}
                  className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHasStarted(true);
                    if (gameId !== 'box-breathing' && gameId !== 'loopia') {
                      void gameMusicService.unlockFromUserGesture();
                    }
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-extrabold shadow-md transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Activity</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 w-full h-full relative bg-slate-950 overflow-hidden">
          <iframe
            key={`${gameId}-${assignmentId || 'preview'}-${levelId || 'single'}`}
            ref={iframeRef}
            src={catalogItem.htmlPath}
            title={`${catalogItem.name} - ${title}`}
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
            onLoad={() => {
              try {
                const win = iframeRef.current?.contentWindow;
                if (!win) return;
                const unlockFromIframe = () => {
                  if (gameId !== 'box-breathing' && gameId !== 'loopia') {
                    void gameMusicService.unlockFromUserGesture();
                  }
                };
                (['pointerdown', 'pointerup', 'click', 'touchstart', 'keydown'] as const).forEach((evt) => {
                  win.addEventListener(evt, unlockFromIframe, {
                    capture: true,
                    passive: true,
                    once: true
                  });
                });
              } catch {
                // ignore cross-origin restrictions if any
              }
            }}
            className="w-full h-full border-0 block"
            allow="autoplay; fullscreen"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
};
