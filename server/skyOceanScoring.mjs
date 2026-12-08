// ============================================================================
// EDTECHRA: "FROM SKY TO THE DEEP OCEAN" SERVER-SIDE 100-POINT SCORING ENGINE
// Validates all chapter activities server-side (max 20 pts/chapter, 100 pts total)
// and atomically syncs with the existing EdTechra classroom_points leaderboard.
// ============================================================================

export const SKY_OCEAN_COURSE_ID = 'e10c7ee9-0025-4000-8000-000000000025';
export const SKY_OCEAN_EPISODE_IDS = [
  'e10c7ee9-0025-4000-8002-000000000001',
  'e10c7ee9-0025-4000-8002-000000000002',
  'e10c7ee9-0025-4000-8002-000000000003',
  'e10c7ee9-0025-4000-8002-000000000004',
  'e10c7ee9-0025-4000-8002-000000000005'
];

export const CHAPTER_TITLES = [
  'The Strange Object',
  'The Talking Fish',
  'The Strange Transformation',
  'The Man Inside the Whale',
  'The Secret Visitors'
];

export const CHAPTER_GAPS = [
  ['calm', 'shocked', 'experts'],
  ['fisherman', 'basket', 'voice', 'afraid'],
  ['underwater', 'force', 'shout', 'silent'],
  ['huge', 'oxygen', 'hospital', 'reporters'],
  ['invisible', 'television', 'spaceship', 'coffee']
];

export const CHAPTER_VOCAB_WORDS = [
  ['photographer', 'calm', 'suddenly', 'object', 'experts'],
  ['fisherman', 'strange', 'basket', 'afraid', 'remember'],
  ['explore', 'underwater', 'force', 'suddenly', 'transformation'],
  ['marine biologist', 'huge', 'swallowed', 'hospital', 'reporters'],
  ['mission', 'invisible', 'erase', 'spaceship', 'patient']
];

// Canonical correct answers per chapter:
// number = exact option index; 'o' = exact sequence [0, 1, 2, 3]
export const CHAPTER_QUESTION_KEYS = [
  [1, 2, 1, 1],
  [1, 1, 2, 0, 0],
  [1, 2, 1, 'o'],
  [2, 1, 2, 2, 1],
  [0, 2, 1, 1]
];

export const FINAL_INVESTIGATION_KEYS = [1, 0, 1];

export function scoreSkyOceanChapter(chapterIndex, payload = {}) {
  const ch = Number(chapterIndex);
  if (!Number.isInteger(ch) || ch < 0 || ch > 4) {
    throw new Error('Invalid chapter index (must be 0..4).');
  }

  const gapWords = payload.gap_words && typeof payload.gap_words === 'object' ? payload.gap_words : {};
  const quizAnswers = payload.quiz_answers && typeof payload.quiz_answers === 'object' ? payload.quiz_answers : {};
  const vocabAnswers = payload.vocab_answers && typeof payload.vocab_answers === 'object' ? payload.vocab_answers : {};
  const investigationNote = typeof payload.investigation_note === 'string' ? payload.investigation_note.trim() : '';
  const notebookLinks = Array.isArray(payload.notebook_links) ? payload.notebook_links : [];
  const finalAnswers = payload.final_answers && typeof payload.final_answers === 'object' ? payload.final_answers : {};

  // 1. Interactive Activities (Gap Fill): max 4 pts
  const targetGaps = CHAPTER_GAPS[ch];
  let correctGaps = 0;
  targetGaps.forEach((word) => {
    const val = String(gapWords[`${ch}:${word}`] ?? gapWords[word] ?? '').trim().toLowerCase();
    if (val === word.toLowerCase()) {
      correctGaps += 1;
    }
  });
  const interactivePoints = Math.min(4, Math.round((correctGaps / targetGaps.length) * 4));
  const allGapsDone = correctGaps === targetGaps.length;

  // 2. Reading Comprehension: max 8 pts
  const keys = CHAPTER_QUESTION_KEYS[ch];
  let correctQuestions = 0;
  let answeredQuestions = 0;
  keys.forEach((expected, qIdx) => {
    const ans = quizAnswers[`${ch}-${qIdx}`];
    if (ans !== undefined && ans !== null && ans !== '') {
      answeredQuestions += 1;
      if (expected === 'o') {
        if (Array.isArray(ans) && ans.length === 4 && ans[0] === 0 && ans[1] === 1 && ans[2] === 2 && ans[3] === 3) {
          correctQuestions += 1;
        } else if (ans === true || ans === '0,1,2,3') {
          correctQuestions += 1;
        }
      } else if (Number(ans) === expected) {
        correctQuestions += 1;
      }
    }
  });
  const readingPoints = Math.min(8, Math.round((correctQuestions / keys.length) * 8));
  const allQuestionsAnswered = answeredQuestions === keys.length;

  // 3. Vocabulary Challenge: max 4 pts
  const vocabList = CHAPTER_VOCAB_WORDS[ch];
  let correctVocab = 0;
  let answeredVocab = 0;
  vocabList.forEach((targetWord, vIdx) => {
    const chosen = vocabAnswers[`w${ch}-${vIdx}`];
    if (typeof chosen === 'string' && chosen.trim() !== '') {
      answeredVocab += 1;
      if (chosen.trim().toLowerCase() === targetWord.toLowerCase()) {
        correctVocab += 1;
      }
    }
  });
  const vocabPoints = Math.min(4, Math.round((correctVocab / vocabList.length) * 4));

  // 4. Chapter Investigation: max 4 pts (open-ended reflection >= 3 words, or Ch 5 final investigation / notebook links)
  const wordCount = investigationNote.split(/\s+/).filter(Boolean).length;
  let investigationPoints = 0;
  let investigationDone = false;

  if (ch === 4) {
    let finalCorrect = 0;
    FINAL_INVESTIGATION_KEYS.forEach((exp, idx) => {
      if (Number(finalAnswers[`f-${idx}`]) === exp) finalCorrect += 1;
    });
    if (wordCount >= 3 || notebookLinks.length > 0 || finalCorrect > 0) {
      const basePts = wordCount >= 3 || notebookLinks.length > 0 ? 2 : 0;
      const finalPts = Math.round((finalCorrect / FINAL_INVESTIGATION_KEYS.length) * 2);
      investigationPoints = Math.min(4, Math.max(wordCount >= 3 ? 4 : 0, basePts + finalPts));
      investigationDone = wordCount >= 3 || finalCorrect === FINAL_INVESTIGATION_KEYS.length;
    }
  } else if (wordCount >= 3 || notebookLinks.length > 0) {
    investigationPoints = 4;
    investigationDone = true;
  }

  const totalChapterPoints = Math.min(
    20,
    readingPoints + vocabPoints + interactivePoints + investigationPoints
  );

  // Chapter becomes Completed only when all required activities are finished
  const isChapterCompleted = Boolean(allGapsDone && allQuestionsAnswered && investigationDone);

  return {
    chapterIndex: ch,
    episodeId: SKY_OCEAN_EPISODE_IDS[ch],
    chapterTitle: CHAPTER_TITLES[ch],
    points: totalChapterPoints,
    maxPoints: 20,
    percentage: Math.round((totalChapterPoints / 20) * 100),
    isCompleted: isChapterCompleted,
    breakdown: {
      reading: readingPoints,
      reading_max: 8,
      vocabulary: vocabPoints,
      vocabulary_max: 4,
      interactive: interactivePoints,
      interactive_max: 4,
      investigation: investigationPoints,
      investigation_max: 4
    },
    counts: {
      correctGaps,
      totalGaps: targetGaps.length,
      correctQuestions,
      totalQuestions: keys.length,
      correctVocab,
      totalVocab: vocabList.length
    }
  };
}

export async function syncChapterLeaderboardPoints(supabaseClient, { classroomId, studentId, episodeId, chapterIndex, points }) {
  if (!classroomId || classroomId === 'direct' || !studentId || !episodeId) {
    return { synced: false, points_awarded: 0 };
  }

  const safePoints = Math.max(0, Math.min(20, Math.round(Number(points) || 0)));
  const reason = `From Sky to the Deep Ocean — Chapter ${chapterIndex + 1}: ${CHAPTER_TITLES[chapterIndex]}`;

  const { data: existingRows } = await supabaseClient
    .from('classroom_points')
    .select('id, points, created_at')
    .eq('classroom_id', classroomId)
    .eq('student_id', studentId)
    .eq('source_type', 'activity')
    .eq('source_id', episodeId)
    .order('created_at', { ascending: true });

  const rows = existingRows || [];
  if (rows.length === 0) {
    if (safePoints > 0) {
      await supabaseClient.from('classroom_points').insert({
        classroom_id: classroomId,
        student_id: studentId,
        points: safePoints,
        reason,
        source_type: 'activity',
        source_id: episodeId
      });
    }
    return { synced: true, points_awarded: safePoints };
  }

  const primary = rows[0];
  // Clean up any accidental legacy duplicates
  if (rows.length > 1) {
    const dupIds = rows.slice(1).map((r) => r.id);
    await supabaseClient.from('classroom_points').delete().in('id', dupIds);
  }

  const prevPts = Number(primary.points || 0);
  if (safePoints > prevPts) {
    await supabaseClient
      .from('classroom_points')
      .update({ points: safePoints, reason })
      .eq('id', primary.id);
    return { synced: true, points_awarded: safePoints - prevPts };
  }

  return { synced: true, points_awarded: 0 };
}
