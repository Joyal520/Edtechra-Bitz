/**
 * Campaign Games Service (Neon Flow 1000, Arrow Escape 1000, Game of Words 2000)
 * Pure helpers + backend enforcement for teacher-controlled level releases,
 * student progression unlocking, strict 5-level bonus progression, idempotent scoring,
 * and classroom analytics.
 */

import fs from 'node:fs';

export const GOW_BONUS_INTERVAL = 5;

let cachedGowBonusBank = null;
export function getGowBonusBank() {
  if (cachedGowBonusBank) return cachedGowBonusBank;
  try {
    const raw = fs.readFileSync(
      new URL('../public/games/data/game-of-words-2000-bonus.json', import.meta.url),
      'utf8'
    );
    const parsed = JSON.parse(raw);
    cachedGowBonusBank = Array.isArray(parsed?.questions) ? parsed.questions : [];
  } catch (err) {
    console.error('[campaignGamesService] Failed to load bonus bank:', err?.message || err);
    cachedGowBonusBank = [];
  }
  return cachedGowBonusBank;
}

export const CAMPAIGN_GAMES_META = {
  'neon-flow': {
    gameId: 'neon-flow',
    name: 'Neon Flow',
    subtitle: 'Connect the Pipes',
    category: 'Logic & Puzzle Training',
    totalLevels: 1000,
    defaultInitialEnd: 10,
    defaultPointsPerLevel: 10
  },
  'arrow-escape': {
    gameId: 'arrow-escape',
    name: 'Arrow Escape',
    subtitle: 'Arrow Direction Puzzle',
    category: 'Logic & Brain Training',
    totalLevels: 1000,
    defaultInitialEnd: 10,
    defaultPointsPerLevel: 10
  },
  'game-of-words-2000': {
    gameId: 'game-of-words-2000',
    name: 'Game of Words 2000',
    subtitle: 'Word Formation',
    category: 'Language & Vocabulary Training',
    totalLevels: 2000,
    defaultInitialEnd: 20,
    defaultPointsPerLevel: 10
  },
  'save-the-balloon': {
    gameId: 'save-the-balloon',
    name: 'Save the Balloon',
    subtitle: 'Spelling & Vocabulary',
    category: 'Vocabulary & Spelling',
    totalLevels: 100,
    defaultInitialEnd: 10,
    defaultPointsPerLevel: 10
  },
  'rapid-knowledge-challenge': {
    gameId: 'rapid-knowledge-challenge',
    name: 'Rapid Knowledge Challenge',
    subtitle: '100-Level Knowledge Sprint',
    category: 'General Knowledge',
    totalLevels: 100,
    defaultInitialEnd: 10,
    defaultPointsPerLevel: 10
  },
  'image-recognition': {
    gameId: 'image-recognition',
    name: 'Image Recognition Challenge',
    subtitle: 'Visual Intelligence & General Knowledge',
    category: 'Visual Intelligence & General Knowledge',
    totalLevels: 200,
    hasDifficultyPaths: true,
    difficultyTotals: { easy: 80, intermediate: 70, hard: 50 },
    defaultInitialEnd: 10,
    defaultPointsPerLevel: 25
  },
  'loopia': {
    gameId: 'loopia',
    name: 'Loopia',
    subtitle: 'Minimalist Loop Puzzle',
    category: 'Logic & Puzzle Training',
    totalLevels: 100,
    defaultInitialEnd: 10,
    defaultPointsPerLevel: 10
  }
};

export const DIFFICULTY_ORDER = ['easy', 'intermediate', 'hard'];
export const DIFFICULTY_TOTALS = { easy: 80, intermediate: 70, hard: 50 };

export function isCampaignGameId(gameId) {
  return Boolean(gameId && CAMPAIGN_GAMES_META[String(gameId)]);
}

export function resolveCampaignRelease(assignment) {
  const gameId = String(assignment?.settings?.game_id || '');
  const meta = CAMPAIGN_GAMES_META[gameId] || {
    totalLevels: Number(assignment?.settings?.total_levels || 1000),
    defaultInitialEnd: 10,
    defaultPointsPerLevel: 10
  };
  const lr = assignment?.settings?.level_release || {};
  const totalLevels = Math.max(1, Number(lr.total_levels || assignment?.settings?.total_levels || meta.totalLevels));
  const releasedStart = Math.max(1, Math.min(totalLevels, Number(lr.released_start ?? 1)));
  const rawEnd = lr.released_end !== undefined && lr.released_end !== null
    ? Number(lr.released_end)
    : Math.min(totalLevels, meta.defaultInitialEnd);
  const releasedEnd = Math.max(0, Math.min(totalLevels, rawEnd));
  const releaseHistory = Array.isArray(lr.release_history) ? lr.release_history : [];
  const pointsPerLevel = Math.max(0, Number(assignment?.settings?.points_per_level ?? meta.defaultPointsPerLevel ?? 10));

  return {
    gameId,
    totalLevels,
    releasedStart,
    releasedEnd,
    releaseHistory,
    pointsPerLevel
  };
}

export function parseCampaignSubmissionData(textResponse) {
  if (!textResponse) return { levelsCompleted: {}, bonusQuestions: {} };
  try {
    const parsed = typeof textResponse === 'string' ? JSON.parse(textResponse) : textResponse;
    const levelsCompleted =
      parsed?.levels_completed && typeof parsed.levels_completed === 'object' && !Array.isArray(parsed.levels_completed)
        ? { ...parsed.levels_completed }
        : {};
    const bonusQuestions =
      parsed?.bonus_questions && typeof parsed.bonus_questions === 'object' && !Array.isArray(parsed.bonus_questions)
        ? { ...parsed.bonus_questions }
        : {};
    return { levelsCompleted, bonusQuestions };
  } catch {
    // ignore malformed JSON
  }
  return { levelsCompleted: {}, bonusQuestions: {} };
}

export function parseCampaignLevelsCompleted(textResponse) {
  return parseCampaignSubmissionData(textResponse).levelsCompleted;
}

export function resolveBonusPointsPerQuestion(assignment, pointsPerLevel) {
  const configured = Number(assignment?.settings?.bonus_points_per_question);
  if (Number.isFinite(configured) && configured > 0) {
    return Math.round(configured);
  }
  const ppl = Number(pointsPerLevel);
  return Math.max(1, Number.isFinite(ppl) && ppl > 0 ? Math.round(ppl) : 10);
}

export function getDeterministicBonusQuestion(milestone) {
  const m = Number(milestone);
  if (!Number.isInteger(m) || m < GOW_BONUS_INTERVAL || m % GOW_BONUS_INTERVAL !== 0) {
    return null;
  }
  const bank = getGowBonusBank();
  if (!bank.length) return null;
  const bonusNumber = m / GOW_BONUS_INTERVAL;
  return bank[(bonusNumber - 1) % bank.length] || null;
}

export function sanitizeBonusQuestionForClient(canonicalQ, milestone, maxBonusPoints) {
  if (!canonicalQ) return null;
  const m = Number(milestone);
  return {
    milestone: m,
    bonusNumber: m / GOW_BONUS_INTERVAL,
    questionId: String(canonicalQ.id),
    cefr: String(canonicalQ.cefr || 'A1'),
    tier: String(canonicalQ.tier || 'Basic'),
    category: String(canonicalQ.category || 'English'),
    prompt: String(canonicalQ.prompt || ''),
    options: Array.isArray(canonicalQ.options) ? canonicalQ.options.map((o) => String(o)) : [],
    maxBonusPoints: Math.max(1, Number(maxBonusPoints || 10))
  };
}

export function autoLockSkippedPriorMilestones(bonusQuestions, completedCount, maxBonusPoints, nowIso = new Date().toISOString()) {
  const next = bonusQuestions && typeof bonusQuestions === 'object' ? { ...bonusQuestions } : {};
  const maxM = Math.max(0, Number(completedCount || 0));
  for (let m = GOW_BONUS_INTERVAL; m < maxM; m += GOW_BONUS_INTERVAL) {
    const key = String(m);
    if (!next[key]) {
      const q = getDeterministicBonusQuestion(m);
      next[key] = {
        milestone: m,
        bonusNumber: m / GOW_BONUS_INTERVAL,
        questionId: q?.id || `bq-${m}`,
        status: 'skipped',
        selectedOption: null,
        correctOption: null,
        isCorrect: false,
        bonusPointsAwarded: 0,
        maxBonusPoints: Math.max(1, Number(maxBonusPoints || 10)),
        attemptedAt: nowIso,
        locked: true
      };
    }
  }
  return next;
}

export function computeBonusProgression({ gameId, completedCount, bonusQuestions, assignment, pointsPerLevel }) {
  if (String(gameId) !== 'game-of-words-2000') {
    return {
      bonusScore: 0,
      bonusInterval: 0,
      bonusPointsPerQuestion: 0,
      bonusQuestions: {},
      bonusAttemptedCount: 0,
      bonusCorrectCount: 0,
      activeBonus: null,
      nextBonusAtLevel: 0,
      levelsUntilNextBonus: 0
    };
  }

  const maxBonusPoints = resolveBonusPointsPerQuestion(assignment, pointsPerLevel);
  const safeBonusMap = bonusQuestions && typeof bonusQuestions === 'object' ? bonusQuestions : {};
  const entries = Object.values(safeBonusMap);
  const bonusScore = entries.reduce((sum, rec) => sum + Math.max(0, Number(rec?.bonusPointsAwarded || 0)), 0);
  const bonusAttemptedCount = entries.length;
  const bonusCorrectCount = entries.filter((rec) => Boolean(rec?.isCorrect)).length;

  const isMilestone = completedCount > 0 && completedCount % GOW_BONUS_INTERVAL === 0;
  const currentMilestoneRecord = isMilestone ? (safeBonusMap[String(completedCount)] || null) : null;
  const isEligible = isMilestone && !currentMilestoneRecord;

  const canonicalQ = isEligible ? getDeterministicBonusQuestion(completedCount) : null;
  const activeBonus = canonicalQ
    ? sanitizeBonusQuestionForClient(canonicalQ, completedCount, maxBonusPoints)
    : null;

  const nextBonusAtLevel = activeBonus
    ? completedCount
    : (Math.floor(Math.max(0, completedCount) / GOW_BONUS_INTERVAL) + 1) * GOW_BONUS_INTERVAL;
  const levelsUntilNextBonus = activeBonus ? 0 : Math.max(0, nextBonusAtLevel - completedCount);

  return {
    bonusScore,
    bonusInterval: GOW_BONUS_INTERVAL,
    bonusPointsPerQuestion: maxBonusPoints,
    bonusQuestions: safeBonusMap,
    bonusAttemptedCount,
    bonusCorrectCount,
    activeBonus,
    nextBonusAtLevel,
    levelsUntilNextBonus
  };
}

export function validateCampaignBonusSubmission({ progress, milestone }) {
  if (!progress || String(progress.gameId) !== 'game-of-words-2000') {
    return {
      allowed: false,
      status: 400,
      code: 'UNSUPPORTED_BONUS_GAME',
      error: 'Bonus milestones are only supported for Game of Words 2000.'
    };
  }
  const m = Number(milestone);
  if (!Number.isInteger(m) || m < GOW_BONUS_INTERVAL || m > progress.totalLevels || m % GOW_BONUS_INTERVAL !== 0) {
    return {
      allowed: false,
      status: 400,
      code: 'INVALID_BONUS_MILESTONE',
      error: `Invalid bonus milestone (${milestone}). Bonus questions unlock every ${GOW_BONUS_INTERVAL} completed levels.`
    };
  }

  const existing = progress.bonusQuestions?.[String(m)] || null;
  if (existing) {
    return {
      allowed: false,
      status: 409,
      code: 'BONUS_ALREADY_ATTEMPTED',
      alreadyAttempted: true,
      locked: true,
      record: existing,
      error: `Bonus Question #${m / GOW_BONUS_INTERVAL} has already been attempted and is permanently locked.`
    };
  }

  if (progress.completedCount < m) {
    const remaining = m - progress.completedCount;
    return {
      allowed: false,
      status: 403,
      code: 'BONUS_NOT_UNLOCKED',
      error: `Complete ${remaining} more level${remaining === 1 ? '' : 's'} to unlock Bonus Question #${m / GOW_BONUS_INTERVAL}.`
    };
  }

  if (progress.completedCount > m) {
    return {
      allowed: false,
      status: 403,
      code: 'BONUS_MILESTONE_EXPIRED',
      error: `Bonus Question #${m / GOW_BONUS_INTERVAL} is locked because you have already advanced past Level ${m}.`
    };
  }

  return {
    allowed: true,
    milestone: m,
    bonusNumber: m / GOW_BONUS_INTERVAL
  };
}

export function computeHighestUnlockedLevel(levelsCompleted, releasedStart, releasedEnd) {
  if (releasedEnd < releasedStart || releasedEnd <= 0) return 0;
  for (let lvl = releasedStart; lvl <= releasedEnd; lvl++) {
    if (!levelsCompleted[String(lvl)]) {
      return lvl;
    }
  }
  return releasedEnd;
}

export function computeCampaignProgress(assignment, submissionRow) {
  const release = resolveCampaignRelease(assignment);
  const { levelsCompleted, bonusQuestions } = parseCampaignSubmissionData(submissionRow?.text_response);
  const { totalLevels, releasedStart, releasedEnd, releaseHistory, pointsPerLevel } = release;

  const highestUnlockedLevel = computeHighestUnlockedLevel(levelsCompleted, releasedStart, releasedEnd);
  const releasedCount = releasedEnd >= releasedStart ? (releasedEnd - releasedStart + 1) : 0;

  let completedInReleased = 0;
  for (let lvl = releasedStart; lvl <= releasedEnd; lvl++) {
    if (levelsCompleted[String(lvl)]) completedInReleased++;
  }

  const allCompletedEntries = Object.values(levelsCompleted);
  const completedCount = allCompletedEntries.length;
  const levelScore = allCompletedEntries.reduce((sum, rec) => sum + Math.max(0, Number(rec?.scoreEarned || 0)), 0);
  const totalTimeSeconds = allCompletedEntries.reduce((sum, rec) => sum + Math.max(0, Number(rec?.timeTakenSeconds || 0)), 0);
  const completedAllReleased = releasedCount > 0 && completedInReleased >= releasedCount;

  const bonusProg = computeBonusProgression({
    gameId: release.gameId,
    completedCount,
    bonusQuestions,
    assignment,
    pointsPerLevel
  });
  const totalScore = levelScore + bonusProg.bonusScore;

  const currentLevel = releasedEnd >= releasedStart
    ? Math.max(releasedStart, Math.min(releasedEnd, highestUnlockedLevel || releasedStart))
    : 1;

  return {
    assignmentId: assignment.id,
    classroomId: assignment.classroom_id,
    gameId: release.gameId,
    totalLevels,
    releasedStart,
    releasedEnd,
    releasedCount,
    releaseHistory,
    pointsPerLevel,
    highestUnlockedLevel,
    currentLevel,
    completedCount,
    completedInReleased,
    completedAllReleased,
    levelScore,
    bonusScore: bonusProg.bonusScore,
    totalScore,
    totalTimeSeconds,
    completedLevels: levelsCompleted,
    bonusInterval: bonusProg.bonusInterval,
    bonusPointsPerQuestion: bonusProg.bonusPointsPerQuestion,
    bonusQuestions: bonusProg.bonusQuestions,
    bonusAttemptedCount: bonusProg.bonusAttemptedCount,
    bonusCorrectCount: bonusProg.bonusCorrectCount,
    activeBonus: bonusProg.activeBonus,
    nextBonusAtLevel: bonusProg.nextBonusAtLevel,
    levelsUntilNextBonus: bonusProg.levelsUntilNextBonus
  };
}

export function validateCampaignLevelAccess(progress, requestedLevel) {
  const lvl = Number(requestedLevel);
  if (!Number.isInteger(lvl) || lvl < 1 || lvl > progress.totalLevels) {
    return {
      allowed: false,
      status: 400,
      code: 'INVALID_LEVEL',
      error: `Level must be between 1 and ${progress.totalLevels}.`
    };
  }
  if (progress.releasedEnd < progress.releasedStart || lvl < progress.releasedStart || lvl > progress.releasedEnd) {
    return {
      allowed: false,
      status: 403,
      code: 'LEVEL_NOT_RELEASED',
      error: `Level ${lvl} has not been released by your teacher yet.`
    };
  }
  if (lvl > progress.highestUnlockedLevel) {
    return {
      allowed: false,
      status: 403,
      code: 'LEVEL_PROGRESSION_LOCKED',
      error: `Complete Level ${Math.max(progress.releasedStart, progress.highestUnlockedLevel)} first to unlock Level ${lvl}.`
    };
  }
  return { allowed: true, levelNumber: lvl };
}

export function applyReleaseAction({ currentRelease, action, batchSize, startLevel, endLevel, teacherId }) {
  const total = currentRelease.totalLevels;
  const prevStart = currentRelease.releasedStart;
  const prevEnd = currentRelease.releasedEnd;
  let nextStart = prevStart;
  let nextEnd = prevEnd;

  if (action === 'batch') {
    const step = Math.max(1, Math.min(total, Math.round(Number(batchSize || 10))));
    nextStart = prevEnd < prevStart ? 1 : prevStart;
    nextEnd = Math.min(total, Math.max(0, prevEnd) + step);
  } else if (action === 'range') {
    const s = Math.max(1, Math.min(total, Math.round(Number(startLevel ?? 1))));
    const e = Math.max(s, Math.min(total, Math.round(Number(endLevel ?? s))));
    nextStart = s;
    nextEnd = e;
  } else if (action === 'release_all') {
    nextStart = 1;
    nextEnd = total;
  } else if (action === 'lock') {
    if (endLevel !== undefined && endLevel !== null) {
      nextEnd = Math.max(0, Math.min(total, Math.round(Number(endLevel))));
      if (nextEnd < nextStart && nextEnd > 0) nextStart = 1;
    } else {
      nextEnd = 0;
    }
  } else {
    throw new Error('Unsupported release action');
  }

  const newlyUnlockedRange = nextEnd > prevEnd
    ? { start: Math.max(nextStart, prevEnd + 1), end: nextEnd }
    : null;

  const history = [...(currentRelease.releaseHistory || [])];
  history.push({
    start: nextStart,
    end: nextEnd,
    action,
    releasedAt: new Date().toISOString(),
    releasedBy: teacherId || null
  });

  return {
    nextRelease: {
      total_levels: total,
      released_start: nextStart,
      released_end: nextEnd,
      release_history: history.slice(-50)
    },
    newlyUnlockedRange
  };
}

export function resolveDifficultyReleases(assignment) {
  const settings = assignment?.settings || {};
  const meta = CAMPAIGN_GAMES_META[String(settings.game_id || 'image-recognition')] || CAMPAIGN_GAMES_META['image-recognition'];
  const totals = meta.difficultyTotals || DIFFICULTY_TOTALS;
  const allowedList = Array.isArray(settings.allowed_difficulties) && settings.allowed_difficulties.length > 0
    ? settings.allowed_difficulties.map((d) => String(d).toLowerCase())
    : ['easy'];
  const rawDr = settings.difficulty_releases || {};
  const pointsPerLevel = Math.max(1, Number(settings.points_per_level ?? meta.defaultPointsPerLevel ?? 25));

  const paths = {};
  for (const diff of DIFFICULTY_ORDER) {
    const totalLevels = totals[diff] || 50;
    const isAllowed = allowedList.includes(diff);
    const entry = rawDr[diff] || {};
    const releasedStart = Math.max(1, Math.min(totalLevels, Number(entry.released_start ?? 1)));
    const defaultEnd = isAllowed ? (diff === allowedList[0] ? Math.min(totalLevels, 10) : 0) : 0;
    const rawEnd = entry.released_end !== undefined && entry.released_end !== null ? Number(entry.released_end) : defaultEnd;
    const releasedEnd = isAllowed ? Math.max(0, Math.min(totalLevels, rawEnd)) : 0;
    paths[diff] = {
      difficulty: diff,
      totalLevels,
      isAllowed,
      releasedStart,
      releasedEnd,
      releasedCount: isAllowed && releasedEnd >= releasedStart ? (releasedEnd - releasedStart + 1) : 0,
      releaseHistory: Array.isArray(entry.release_history) ? entry.release_history : []
    };
  }
  return {
    gameId: String(settings.game_id || 'image-recognition'),
    allowedDifficulties: allowedList,
    pointsPerLevel,
    paths
  };
}

export function computeDifficultyCampaignProgress(assignment, submissionRow) {
  const rel = resolveDifficultyReleases(assignment);
  const completedLevels = parseCampaignLevelsCompleted(submissionRow?.text_response);

  const paths = {};
  let totalReleasedCount = 0;
  let totalCompletedInReleased = 0;

  for (const diff of DIFFICULTY_ORDER) {
    const p = rel.paths[diff];
    const diffCompletedMap = {};
    for (const [k, rec] of Object.entries(completedLevels)) {
      const recDiff = String(rec?.difficulty || (k.includes(':') ? k.split(':')[0] : 'easy')).toLowerCase();
      if (recDiff === diff) {
        const lvlNum = Number(rec?.levelNumber || (k.includes(':') ? k.split(':')[1] : k));
        if (Number.isInteger(lvlNum) && lvlNum >= 1) {
          diffCompletedMap[String(lvlNum)] = rec;
        }
      }
    }

    const highestUnlockedLevel = p.isAllowed
      ? computeHighestUnlockedLevel(diffCompletedMap, p.releasedStart, p.releasedEnd)
      : 0;

    let completedInReleased = 0;
    if (p.isAllowed && p.releasedEnd >= p.releasedStart) {
      for (let l = p.releasedStart; l <= p.releasedEnd; l++) {
        if (diffCompletedMap[String(l)]) completedInReleased++;
      }
    }

    const completedAllReleased = p.isAllowed && p.releasedCount > 0 && completedInReleased >= p.releasedCount;
    const currentLevel = p.isAllowed && p.releasedEnd >= p.releasedStart
      ? Math.max(p.releasedStart, Math.min(p.releasedEnd, highestUnlockedLevel || p.releasedStart))
      : 1;
    const diffScore = Object.values(diffCompletedMap).reduce((s, r) => s + Math.max(0, Number(r?.scoreEarned || 0)), 0);

    totalReleasedCount += p.releasedCount;
    totalCompletedInReleased += completedInReleased;

    paths[diff] = {
      ...p,
      highestUnlockedLevel,
      currentLevel,
      completedInReleased,
      completedAllReleased,
      score: diffScore,
      completedLevels: diffCompletedMap
    };
  }

  const allEntries = Object.values(completedLevels);
  const completedCount = allEntries.length;
  const totalScore = allEntries.reduce((s, r) => s + Math.max(0, Number(r?.scoreEarned || 0)), 0);
  const totalTimeSeconds = allEntries.reduce((s, r) => s + Math.max(0, Number(r?.timeTakenSeconds || 0)), 0);
  const defaultDiff = rel.allowedDifficulties.find((d) => paths[d]?.releasedCount > 0) || rel.allowedDifficulties[0] || 'easy';

  return {
    assignmentId: assignment.id,
    classroomId: assignment.classroom_id,
    gameId: rel.gameId,
    hasDifficultyPaths: true,
    allowedDifficulties: rel.allowedDifficulties,
    defaultDifficulty: defaultDiff,
    pointsPerLevel: rel.pointsPerLevel,
    totalLevels: DIFFICULTY_ORDER.reduce((s, d) => s + paths[d].totalLevels, 0),
    releasedCount: totalReleasedCount,
    completedInReleased: totalCompletedInReleased,
    completedAllReleased: totalReleasedCount > 0 && totalCompletedInReleased >= totalReleasedCount,
    completedCount,
    totalScore,
    totalTimeSeconds,
    paths,
    completedLevels
  };
}

export function validateDifficultyLevelAccess(diffProgress, difficulty, requestedLevel) {
  const diff = String(difficulty || '').toLowerCase();
  if (!DIFFICULTY_ORDER.includes(diff)) {
    return { allowed: false, status: 400, code: 'INVALID_DIFFICULTY', error: 'Invalid difficulty mode.' };
  }
  const pathInfo = diffProgress?.paths?.[diff];
  if (!pathInfo || !pathInfo.isAllowed || pathInfo.releasedEnd < pathInfo.releasedStart) {
    return {
      allowed: false,
      status: 403,
      code: 'DIFFICULTY_NOT_RELEASED',
      error: `The ${diff} difficulty mode has not been released by your teacher.`
    };
  }
  const lvl = Number(requestedLevel);
  if (!Number.isInteger(lvl) || lvl < 1 || lvl > pathInfo.totalLevels) {
    return {
      allowed: false,
      status: 400,
      code: 'INVALID_LEVEL',
      error: `Level must be between 1 and ${pathInfo.totalLevels}.`
    };
  }
  if (lvl < pathInfo.releasedStart || lvl > pathInfo.releasedEnd) {
    return {
      allowed: false,
      status: 403,
      code: 'LEVEL_NOT_RELEASED',
      error: `Level ${lvl} (${diff}) has not been released by your teacher yet.`
    };
  }
  if (lvl > pathInfo.highestUnlockedLevel) {
    return {
      allowed: false,
      status: 403,
      code: 'LEVEL_PROGRESSION_LOCKED',
      error: `Complete Level ${Math.max(pathInfo.releasedStart, pathInfo.highestUnlockedLevel)} (${diff}) first.`
    };
  }
  return { allowed: true, difficulty: diff, levelNumber: lvl };
}
