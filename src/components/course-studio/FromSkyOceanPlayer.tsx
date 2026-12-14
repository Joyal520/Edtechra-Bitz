import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  BookOpen,
  Trophy,
  Award,
  Sparkles,
  X,
  Lock,
  ChevronRight,
  Compass,
  Link2,
  ArrowLeft,
  Check
} from 'lucide-react';
import {
  SKY_OCEAN_AUDIO_TIMINGS,
  SKY_OCEAN_CHAPTER_IMAGES,
  SKY_OCEAN_CLUES,
  SKY_OCEAN_DATES,
  SKY_OCEAN_FINAL_QUESTIONS,
  SKY_OCEAN_GAPS,
  SKY_OCEAN_NARRATION_AUDIO,
  SKY_OCEAN_QUESTIONS,
  SKY_OCEAN_SHORT_LABELS,
  SKY_OCEAN_STORIES,
  SKY_OCEAN_TITLES,
  SKY_OCEAN_VOCAB
} from '@/data/skyOceanCourseData';
import { authenticatedFetch, getAuthHeaders } from '@/lib/apiAuth';

interface ChapterSummary {
  chapter_index: number;
  episode_id: string;
  title: string;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number;
  max_score: number;
  percentage: number;
  breakdown?: {
    reading?: number;
    reading_max?: number;
    vocabulary?: number;
    vocabulary_max?: number;
    interactive?: number;
    interactive_max?: number;
    investigation?: number;
    investigation_max?: number;
  };
}

interface LeaderboardEntry {
  rank: number;
  student_id: string;
  student_name: string;
  avatar_url?: string | null;
  points: number;
  max_points: number;
  status: string;
  progress_percent: number;
}

interface MysteryState {
  gap_words?: Record<string, string>;
  gap_locked?: Record<string, boolean>;
  quiz_answers?: Record<string, any>;
  vocab_answers?: Record<string, string>;
  investigation_notes?: Record<string, string>;
  notebook_links?: Array<[number, number]>;
  words_explored?: Record<string, boolean>;
  final_answers?: Record<string, number>;
  solved?: boolean;
}

interface FromSkyOceanPlayerProps {
  classroomId: string;
  chapterIndex: number;
  onSelectChapter: (idx: number) => void;
  onProgressSynced?: (completedChapterIds: string[], totalScore: number) => void;
  onBack?: () => void;
}

interface ParsedSentence {
  index: number;
  rawText: string;
  paragraphIndex: number;
  tokens: Array<{
    type: 'text' | 'word' | 'vocab' | 'gap';
    text: string;
    wordIdx?: number;
    gapWord?: string;
  }>;
}

function parseChapterParagraphs(chapterIdx: number): { paragraphs: ParsedSentence[][]; flatSentences: ParsedSentence[] } {
  const story = SKY_OCEAN_STORIES[chapterIdx] || '';
  const vocabWords = SKY_OCEAN_VOCAB[chapterIdx].map(v => v[0].toLowerCase());
  const gapWords = SKY_OCEAN_GAPS[chapterIdx];

  const paragraphsRaw = story.split('\n');
  const paragraphs: ParsedSentence[][] = [];
  const flatSentences: ParsedSentence[] = [];
  let sCounter = 0;

  paragraphsRaw.forEach((p, pIdx) => {
    const matches = p.replace(/Mr\./g, 'Mr§').match(/[^.!?]+[.!?]*["”]?\s*/g) || [];
    const pSents: ParsedSentence[] = [];

    matches.forEach(raw => {
      const cleanSentence = raw.replace(/§/g, '.').trim();
      const currentSentIdx = sCounter++;
      const tokens: ParsedSentence['tokens'] = [];

      // Split into word and whitespace/punctuation tokens to align 1:1 with A.w[ch][sIdx]
      const parts = cleanSentence.split(/(\s+)/);
      let wordIdx = 0;

      parts.forEach(part => {
        if (!part) return;
        if (!/[A-Za-z0-9]/.test(part)) {
          tokens.push({ type: 'text', text: part });
          return;
        }

        const strippedAlpha = part.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').toLowerCase();
        const leadingPunct = part.match(/^[^A-Za-z0-9]+/)?.[0] || '';
        const trailingPunct = part.match(/[^A-Za-z0-9]+$/)?.[0] || '';
        const coreWord = part.slice(leadingPunct.length, part.length - trailingPunct.length);

        if (leadingPunct) tokens.push({ type: 'text', text: leadingPunct });

        const matchedGap = gapWords.find(g => g.toLowerCase() === strippedAlpha);
        if (matchedGap) {
          tokens.push({
            type: 'gap',
            text: coreWord,
            gapWord: matchedGap,
            wordIdx: wordIdx++
          });
        } else if (vocabWords.includes(strippedAlpha)) {
          tokens.push({
            type: 'vocab',
            text: coreWord,
            wordIdx: wordIdx++
          });
        } else {
          tokens.push({
            type: 'word',
            text: coreWord,
            wordIdx: wordIdx++
          });
        }

        if (trailingPunct) tokens.push({ type: 'text', text: trailingPunct });
      });

      const parsed: ParsedSentence = {
        index: currentSentIdx,
        rawText: cleanSentence,
        paragraphIndex: pIdx,
        tokens
      };
      pSents.push(parsed);
      flatSentences.push(parsed);
    });

    paragraphs.push(pSents);
  });

  return { paragraphs, flatSentences };
}

export const FromSkyOceanPlayer: React.FC<FromSkyOceanPlayerProps> = ({
  classroomId,
  chapterIndex,
  onSelectChapter,
  onProgressSynced,
  onBack
}) => {
  const [subView, setSubView] = useState<'story' | 'activities' | 'vocab' | 'notebook' | 'leaderboard' | 'summary'>('story');

  // Audio & Sync State
  const playerRootRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const clipEndRef = useRef<number>(SKY_OCEAN_AUDIO_TIMINGS.e[chapterIndex]);
  const sentenceRefs = useRef<Record<number, HTMLSpanElement | null>>({});

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(0);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const [hasPausedPosition, setHasPausedPosition] = useState(false);

  // Vocabulary Popup (non-blocking, never interrupts narration)
  const [vocabPopup, setVocabPopup] = useState<[string, string, string] | null>(null);

  // Persistent Mystery & Scoring State
  const [loadingState, setLoadingState] = useState(true);
  const [savingChapter, setSavingChapter] = useState(false);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [totalScore, setTotalScore] = useState(0);
  const [isCourseCompleted, setIsCourseCompleted] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [currentRank, setCurrentRank] = useState<number | null>(null);

  const [mysteryState, setMysteryState] = useState<MysteryState>({
    gap_words: {},
    gap_locked: {},
    quiz_answers: {},
    vocab_answers: {},
    investigation_notes: {},
    notebook_links: [],
    words_explored: {},
    final_answers: {},
    solved: false
  });

  // Activity local interaction state
  const [orderSelection, setOrderSelection] = useState<number[]>([]);
  const [activityFeedback, setActivityFeedback] = useState<Record<string, string>>({});
  const [linkA, setLinkA] = useState<number>(0);
  const [linkB, setLinkB] = useState<number>(1);
  const [scoreToast, setScoreToast] = useState<string | null>(null);

  const { paragraphs, flatSentences } = useMemo(() => parseChapterParagraphs(chapterIndex), [chapterIndex]);
  const currentChapterSummary = chapters[chapterIndex] || {
    chapter_index: chapterIndex,
    episode_id: '',
    title: SKY_OCEAN_TITLES[chapterIndex],
    status: 'not_started' as const,
    score: 0,
    max_score: 20,
    percentage: 0
  };

  // Load initial server state
  const loadServerState = useCallback(async () => {
    setLoadingState(true);
    try {
      const headers = await getAuthHeaders();
      const res = await authenticatedFetch(
        `/api/courses/sky-ocean/state?classroom_id=${encodeURIComponent(classroomId || 'direct')}`,
        { headers }
      );
      const json = await res.json();
      if (res.ok && json?.success) {
        setChapters(json.chapters || []);
        setTotalScore(Number(json.total_score || 0));
        setIsCourseCompleted(Boolean(json.is_course_completed));
        if (json.mystery_state) {
          setMysteryState(prev => ({ ...prev, ...json.mystery_state }));
        }
        if (json.leaderboard) {
          setLeaderboardEntries(json.leaderboard.entries || []);
          setCurrentRank(json.leaderboard.current_rank || null);
        }
        if (json.is_course_completed) {
          setSubView('summary');
        }
      }
    } catch (err) {
      console.error('Failed to load From Sky to the Deep Ocean state:', err);
    } finally {
      setLoadingState(false);
    }
  }, [classroomId]);

  useEffect(() => {
    loadServerState();
  }, [loadServerState]);

  // Persist chapter answers to server (idempotent, server-validated 20-pt scoring + leaderboard sync)
  const syncChapterToServer = useCallback(
    async (chIdx: number, nextMysteryState: MysteryState, showNotification = false): Promise<boolean> => {
      setSavingChapter(true);
      try {
        const headers = await getAuthHeaders();
        const res = await authenticatedFetch('/api/courses/sky-ocean/submit-chapter', {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            classroom_id: classroomId || 'direct',
            chapter_index: chIdx,
            gap_words: nextMysteryState.gap_words || {},
            quiz_answers: nextMysteryState.quiz_answers || {},
            vocab_answers: nextMysteryState.vocab_answers || {},
            investigation_note: nextMysteryState.investigation_notes?.[String(chIdx)] || '',
            notebook_links: nextMysteryState.notebook_links || [],
            final_answers: nextMysteryState.final_answers || {},
            mystery_state: nextMysteryState
          })
        });
        const json = await res.json();
        if (res.ok && json?.success) {
          let effectiveTotal = Number(json.total_score || 0);

          if (Array.isArray(json.chapters)) {
            setChapters(json.chapters);
            const completedIds = json.chapters
              .filter((c: ChapterSummary) => c.status === 'completed')
              .map((c: ChapterSummary) => c.episode_id);
            onProgressSynced?.(completedIds, effectiveTotal);
            setIsCourseCompleted(Boolean(json.is_course_completed));
          } else if (json.chapter) {
            // Preview mode returns scored single chapter without DB chapters array
            const scored = json.chapter;
            setChapters(prev => {
              const base: ChapterSummary[] =
                prev.length === 5
                  ? [...prev]
                  : SKY_OCEAN_TITLES.map((title, idx) => ({
                      chapter_index: idx,
                      episode_id: '',
                      title,
                      status: 'not_started' as const,
                      score: 0,
                      max_score: 20,
                      percentage: 0
                    }));
              const existing = base[chIdx] || {
                chapter_index: chIdx,
                episode_id: scored.episodeId || '',
                title: SKY_OCEAN_TITLES[chIdx],
                status: 'not_started' as const,
                score: 0,
                max_score: 20,
                percentage: 0
              };
              base[chIdx] = {
                ...existing,
                episode_id: existing.episode_id || scored.episodeId || '',
                status: scored.isCompleted ? 'completed' : 'in_progress',
                score: Number(scored.points || 0),
                max_score: Number(scored.maxPoints || 20),
                percentage: Number(scored.percentage || 0),
                breakdown: scored.breakdown
              };
              const sum = base.reduce((acc, c) => acc + Number(c.score || 0), 0);
              effectiveTotal = sum;
              setTotalScore(sum);
              const allDone = base.every(c => c.status === 'completed');
              setIsCourseCompleted(allDone);
              const completedIds = base.filter(c => c.status === 'completed' && c.episode_id).map(c => c.episode_id);
              onProgressSynced?.(completedIds, sum);
              return base;
            });
          }

          if (Array.isArray(json.chapters)) {
            setTotalScore(effectiveTotal);
          }
          if (json.leaderboard) {
            setLeaderboardEntries(json.leaderboard.entries || []);
            setCurrentRank(json.leaderboard.current_rank || null);
          }
          if (showNotification) {
            setScoreToast(
              `Chapter ${chIdx + 1} Saved: ${json.chapter?.points ?? 0}/20 pts • Course Total: ${effectiveTotal}/100`
            );
            setTimeout(() => setScoreToast(null), 5000);
          }
          return true;
        } else {
          if (showNotification) {
            setScoreToast(json?.error || 'Could not save chapter progress. Please try again.');
            setTimeout(() => setScoreToast(null), 5000);
          }
          return false;
        }
      } catch (err) {
        console.error('Failed to sync chapter score:', err);
        if (showNotification) {
          setScoreToast('Network error while saving chapter progress.');
          setTimeout(() => setScoreToast(null), 5000);
        }
        return false;
      } finally {
        setSavingChapter(false);
      }
    },
    [classroomId, onProgressSynced]
  );

  // ========================================================================
  // AUDIO SYNCHRONISATION ENGINE (Sentence + Word level via audio.currentTime)
  // ========================================================================
  const stopAudioCompletely = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setActiveWordIdx(-1);
  }, []);

  // Initialize single shared HTMLAudioElement
  useEffect(() => {
    const au = new Audio(SKY_OCEAN_NARRATION_AUDIO);
    au.preload = 'auto';
    audioRef.current = au;

    const handleEnded = () => {
      setIsPlaying(false);
      setActiveWordIdx(-1);
      setHasPausedPosition(false);
    };

    au.addEventListener('ended', handleEnded);

    return () => {
      au.removeEventListener('ended', handleEnded);
      au.pause();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Reset narration completely when chapter changes
  useEffect(() => {
    setSubView('story');
    stopAudioCompletely();
    setActiveSentenceIdx(0);
    setActiveWordIdx(-1);
    setHasPausedPosition(false);
    setOrderSelection([]);
    setActivityFeedback({});
    setVocabPopup(null);
    if (audioRef.current) {
      audioRef.current.currentTime = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex][0];
    }
    clipEndRef.current = SKY_OCEAN_AUDIO_TIMINGS.e[chapterIndex];
  }, [chapterIndex, stopAudioCompletely]);

  // Apply playback speed immediately without breaking position
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  // Continuous RAF sync loop locked to audio.currentTime
  const runSyncTick = useCallback(() => {
    const au = audioRef.current;
    if (!au || au.paused || au.ended) {
      setIsPlaying(false);
      return;
    }

    const t = au.currentTime;
    const chStarts = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex];
    const chWords = SKY_OCEAN_AUDIO_TIMINGS.w[chapterIndex];
    const chEnd = clipEndRef.current;

    if (t >= chEnd) {
      au.pause();
      setIsPlaying(false);
      setActiveWordIdx(-1);
      setHasPausedPosition(false);
      return;
    }

    // Find exact sentence matching current audio timestamp
    let sIdx = 0;
    for (let i = chStarts.length - 1; i >= 0; i--) {
      if (t + 0.03 >= chStarts[i]) {
        sIdx = i;
        break;
      }
    }

    setActiveSentenceIdx(prev => {
      if (prev !== sIdx) {
        const el = sentenceRefs.current[sIdx];
        if (el) {
          el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }
      return sIdx;
    });

    // Find exact word matching current audio timestamp
    const wordStarts = chWords[sIdx] || [];
    let wIdx = -1;
    for (let k = wordStarts.length - 1; k >= 0; k--) {
      if (t + 0.04 >= wordStarts[k]) {
        wIdx = k;
        break;
      }
    }
    if (wordStarts.length > 0 && t > wordStarts[wordStarts.length - 1] + 0.85) {
      wIdx = -1;
    }
    setActiveWordIdx(wIdx);

    rafRef.current = requestAnimationFrame(runSyncTick);
  }, [chapterIndex]);

  const playFromTime = useCallback(
    (startSec: number, endSec: number, sentenceIdx: number) => {
      const au = audioRef.current;
      if (!au) return;

      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      clipEndRef.current = endSec;
      au.playbackRate = playbackSpeed;
      au.currentTime = startSec;
      setActiveSentenceIdx(sentenceIdx);
      setActiveWordIdx(0);
      setHasPausedPosition(false);

      const el = sentenceRefs.current[sentenceIdx];
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

      au.play()
        .then(() => {
          setIsPlaying(true);
          rafRef.current = requestAnimationFrame(runSyncTick);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    },
    [playbackSpeed, runSyncTick]
  );

  const handlePlayOrResume = () => {
    const au = audioRef.current;
    if (!au) return;

    if (isPlaying) {
      // Pause at exact position
      au.pause();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setIsPlaying(false);
      setHasPausedPosition(true);
      return;
    }

    const chStart = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex][0];
    const chEnd = SKY_OCEAN_AUDIO_TIMINGS.e[chapterIndex];

    if (hasPausedPosition && au.currentTime >= chStart && au.currentTime < chEnd) {
      // Resume from exact paused position
      clipEndRef.current = chEnd;
      au.playbackRate = playbackSpeed;
      au.play()
        .then(() => {
          setIsPlaying(true);
          rafRef.current = requestAnimationFrame(runSyncTick);
        })
        .catch(() => setIsPlaying(false));
    } else {
      const startTime = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex][activeSentenceIdx] ?? chStart;
      playFromTime(startTime, chEnd, activeSentenceIdx);
    }
  };

  const handleReplaySentence = () => {
    const chStarts = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex];
    const chEnd = SKY_OCEAN_AUDIO_TIMINGS.e[chapterIndex];
    const startSec = chStarts[activeSentenceIdx] ?? chStarts[0];
    const nextStart = chStarts[activeSentenceIdx + 1] ?? chEnd;
    playFromTime(startSec, nextStart, activeSentenceIdx);
  };

  const handlePrevSentence = () => {
    const prevIdx = Math.max(0, activeSentenceIdx - 1);
    const chStarts = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex];
    const chEnd = SKY_OCEAN_AUDIO_TIMINGS.e[chapterIndex];
    playFromTime(chStarts[prevIdx], chEnd, prevIdx);
  };

  const handleNextSentence = () => {
    const chStarts = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex];
    const nextIdx = Math.min(chStarts.length - 1, activeSentenceIdx + 1);
    const chEnd = SKY_OCEAN_AUDIO_TIMINGS.e[chapterIndex];
    playFromTime(chStarts[nextIdx], chEnd, nextIdx);
  };

  const handleSentenceClick = (sIdx: number) => {
    const chStarts = SKY_OCEAN_AUDIO_TIMINGS.t[chapterIndex];
    const chEnd = SKY_OCEAN_AUDIO_TIMINGS.e[chapterIndex];
    const startSec = chStarts[sIdx] ?? chStarts[0];
    const endSec = chStarts[sIdx + 1] ?? chEnd;
    playFromTime(startSec, endSec, sIdx);
  };

  const openWordPopup = (wordStr: string) => {
    const clean = wordStr.toLowerCase();
    const found =
      SKY_OCEAN_VOCAB[chapterIndex].find(v => v[0].toLowerCase() === clean) ||
      SKY_OCEAN_VOCAB.flat().find(v => v[0].toLowerCase() === clean);
    if (!found) return;

    // Does NOT interrupt narration
    setVocabPopup(found);
    setMysteryState(prev => ({
      ...prev,
      words_explored: { ...(prev.words_explored || {}), [found[0]]: true }
    }));
  };

  // ========================================================================
  // ACTIVITY HANDLERS (Gap Fill, Comprehension, Vocab Challenge, Investigation)
  // ========================================================================
  const handleGapChange = (gapWord: string, value: string) => {
    const key = `${chapterIndex}:${gapWord}`;
    if (mysteryState.gap_locked?.[key]) return;
    const isExactMatch = value.trim().toLowerCase() === gapWord.toLowerCase();
    const nextState: MysteryState = {
      ...mysteryState,
      gap_words: { ...(mysteryState.gap_words || {}), [key]: value },
      gap_locked: isExactMatch
        ? { ...(mysteryState.gap_locked || {}), [key]: true }
        : mysteryState.gap_locked
    };
    setMysteryState(nextState);

    if (isExactMatch) {
      syncChapterToServer(chapterIndex, nextState, false);
    }
  };

  const handleGapCommit = (gapWord: string) => {
    const key = `${chapterIndex}:${gapWord}`;
    if (mysteryState.gap_locked?.[key]) return;
    const val = (mysteryState.gap_words?.[key] || '').trim();
    if (!val) return;
    const nextState: MysteryState = {
      ...mysteryState,
      gap_words: { ...(mysteryState.gap_words || {}), [key]: val },
      gap_locked: { ...(mysteryState.gap_locked || {}), [key]: true }
    };
    setMysteryState(nextState);
    syncChapterToServer(chapterIndex, nextState, false);
  };

  const handleSelectQuizOption = (qIdx: number, optIdx: number) => {
    const q = SKY_OCEAN_QUESTIONS[chapterIndex][qIdx];
    const expected = q[2];
    const key = `${chapterIndex}-${qIdx}`;

    if (expected === 'o') return;
    // Once answered, do not allow changing the answer
    if (mysteryState.quiz_answers?.[key] !== undefined) return;

    const isCorrect = optIdx === expected;
    setActivityFeedback(prev => ({
      ...prev,
      [key]: isCorrect ? 'Correct! Points recorded.' : 'Incorrect. Answer locked.'
    }));

    const nextState: MysteryState = {
      ...mysteryState,
      quiz_answers: { ...(mysteryState.quiz_answers || {}), [key]: optIdx }
    };
    setMysteryState(nextState);
    syncChapterToServer(chapterIndex, nextState, false);
  };

  const handleOrderTap = (qIdx: number, optIdx: number) => {
    const key = `${chapterIndex}-${qIdx}`;
    // Once answered, do not allow changing the answer
    if (Array.isArray(mysteryState.quiz_answers?.[key])) return;
    if (orderSelection.includes(optIdx)) return;

    const nextSeq = [...orderSelection, optIdx];
    setOrderSelection(nextSeq);
    if (nextSeq.length === 4) {
      const isCorrect = nextSeq[0] === 0 && nextSeq[1] === 1 && nextSeq[2] === 2 && nextSeq[3] === 3;
      setActivityFeedback(prev => ({
        ...prev,
        [key]: isCorrect ? 'Correct order! Points recorded.' : 'Incorrect order. Answer locked.'
      }));
      const nextState: MysteryState = {
        ...mysteryState,
        quiz_answers: { ...(mysteryState.quiz_answers || {}), [key]: nextSeq }
      };
      setMysteryState(nextState);
      syncChapterToServer(chapterIndex, nextState, false);
    }
  };

  const handleVocabChallengeAnswer = (vIdx: number, chosenWord: string) => {
    const key = `w${chapterIndex}-${vIdx}`;
    // Once answered, do not allow changing the answer
    if (mysteryState.vocab_answers?.[key]) return;

    const targetWord = SKY_OCEAN_VOCAB[chapterIndex][vIdx][0];
    const isCorrect = chosenWord.toLowerCase() === targetWord.toLowerCase();

    setActivityFeedback(prev => ({
      ...prev,
      [key]: isCorrect ? `Correct! "${targetWord}"` : `Incorrect. "${chosenWord}" locked.`
    }));

    const nextState: MysteryState = {
      ...mysteryState,
      vocab_answers: { ...(mysteryState.vocab_answers || {}), [key]: chosenWord }
    };
    setMysteryState(nextState);
    syncChapterToServer(chapterIndex, nextState, false);
  };

  const handleSaveInvestigation = async () => {
    const ok = await syncChapterToServer(chapterIndex, mysteryState, true);
    if (ok && chapterIndex === 4) {
      setSubView('summary');
      playerRootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAddNotebookLink = () => {
    if (linkA === linkB) return;
    const sorted: [number, number] = linkA < linkB ? [linkA, linkB] : [linkB, linkA];
    const existing = mysteryState.notebook_links || [];
    if (existing.some(l => l[0] === sorted[0] && l[1] === sorted[1])) return;
    const nextState: MysteryState = {
      ...mysteryState,
      notebook_links: [...existing, sorted]
    };
    setMysteryState(nextState);
    syncChapterToServer(chapterIndex, nextState, false);
  };

  const totalReadingPts = chapters.reduce((s, c) => s + Number(c.breakdown?.reading || 0), 0);
  const totalVocabPts = chapters.reduce((s, c) => s + Number(c.breakdown?.vocabulary || 0), 0);
  const completedCount = chapters.filter(c => c.status === 'completed').length;
  const coursePct = Math.round((completedCount / 5) * 100);

  return (
    <div ref={playerRootRef} className="bg-[#061425] text-[#e8f6f8] md:rounded-3xl md:border md:border-cyan-500/25 md:shadow-2xl overflow-hidden font-sans">
      {/* ==================================================================== */}
      {/* MOBILE STORYBOOK EXPERIENCE (< md):                                  */}
      {/* Chapter Title -> Full-Width Image -> Play/Pause -> Story -> Quiz     */}
      {/* ==================================================================== */}
      <div className="md:hidden">
        {/* SECTION 1: Simple Chapter Header */}
        <header className="flex items-center gap-3 px-4 py-3 bg-[#061425]">
          <button
            type="button"
            onClick={() => {
              if (subView === 'leaderboard' || subView === 'summary') {
                setSubView('story');
                return;
              }
              if (onBack) onBack();
              else window.history.back();
            }}
            aria-label="Back"
            className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-slate-200 hover:bg-white/10 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#43e0d4]">
              CHAPTER {String(chapterIndex + 1).padStart(2, '0')}
            </p>
            <h1 className="text-lg font-black text-white truncate leading-tight">
              {SKY_OCEAN_TITLES[chapterIndex]}
            </h1>
          </div>
        </header>

        {loadingState ? (
          <div className="py-16 px-4 text-center text-sm font-bold text-cyan-200/75">
            Loading story...
          </div>
        ) : subView === 'summary' ? (
          <div className="px-4 py-6 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#43e0d4]/15 text-[#43e0d4] flex items-center justify-center mx-auto">
              <Trophy className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#43e0d4]">CONGRATULATIONS!</p>
              <h2 className="text-xl font-black text-white mt-1">FROM SKY TO THE DEEP OCEAN</h2>
              <p className="text-3xl font-black text-[#43e0d4] mt-3">{totalScore}/100</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-left">
              {chapters.map(c => (
                <div key={c.episode_id || c.chapter_index} className="p-3 rounded-2xl bg-[#0b2236] border border-white/10">
                  <p className="text-[11px] font-bold text-cyan-300">Chapter 0{c.chapter_index + 1}</p>
                  <p className="text-base font-black text-white">{c.score}/20</p>
                </div>
              ))}
            </div>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSubView('leaderboard')}
                className="w-full h-12 rounded-2xl bg-[#43e0d4] text-[#04202a] text-sm font-black cursor-pointer"
              >
                VIEW LEADERBOARD
              </button>
              <button
                type="button"
                onClick={() => setSubView('story')}
                className="w-full h-12 rounded-2xl bg-[#0e273d] text-white text-sm font-bold cursor-pointer"
              >
                Back to Chapter
              </button>
            </div>
          </div>
        ) : subView === 'leaderboard' ? (
          <div className="px-4 py-5 space-y-4">
            <h2 className="text-lg font-black text-white">Course Leaderboard</h2>
            {leaderboardEntries.length === 0 ? (
              <p className="text-sm text-slate-300 py-6">Complete chapter activities to appear on the leaderboard.</p>
            ) : (
              <div className="space-y-2">
                {leaderboardEntries.map(entry => (
                  <div
                    key={entry.student_id}
                    className="p-3.5 rounded-2xl bg-[#0b2236] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#061425] text-[#43e0d4] flex items-center justify-center text-xs font-black shrink-0">
                        #{entry.rank}
                      </span>
                      <p className="text-sm font-bold text-white truncate">{entry.student_name}</p>
                    </div>
                    <span className="text-sm font-black text-[#43e0d4] shrink-0">
                      {entry.points}/{entry.max_points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* SECTION 2: Full-Width Chapter Image */}
            <div className="w-full overflow-hidden">
              <img
                src={SKY_OCEAN_CHAPTER_IMAGES[chapterIndex]}
                alt={SKY_OCEAN_TITLES[chapterIndex]}
                className="w-full aspect-[4/3] max-h-[320px] object-cover block"
              />
            </div>

            {/* SECTION 3: Audio Controls (ONLY Play and Pause) */}
            <div className="flex items-center justify-center gap-3 px-4 py-4">
              <button
                type="button"
                onClick={() => {
                  if (!isPlaying) handlePlayOrResume();
                }}
                aria-label="Play narration"
                className={`inline-flex items-center justify-center gap-2 min-w-[120px] h-12 px-6 rounded-full text-sm font-black transition-all active:scale-95 cursor-pointer ${
                  isPlaying
                    ? 'bg-[#43e0d4]/20 text-[#43e0d4] border border-[#43e0d4]/50 shadow-[0_0_20px_rgba(67,224,212,0.25)]'
                    : 'bg-[#43e0d4] text-[#04202a] shadow-lg hover:brightness-110'
                }`}
              >
                <Play className={`w-4 h-4 fill-current ${isPlaying ? 'animate-pulse' : ''}`} />
                <span>Play</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isPlaying) handlePlayOrResume();
                }}
                aria-label="Pause narration"
                className={`inline-flex items-center justify-center gap-2 min-w-[120px] h-12 px-6 rounded-full text-sm font-black transition-all active:scale-95 cursor-pointer ${
                  !isPlaying && hasPausedPosition
                    ? 'bg-white/15 text-white border border-white/30'
                    : 'bg-[#0e273d] text-slate-200 border border-white/15 hover:bg-[#143450]'
                }`}
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>
            </div>

            {/* SECTION 4: Story Content (Full Mobile Width, Clean Storybook Typography) */}
            <article className="px-4 pb-8 space-y-5 text-[18px] leading-[1.75] text-[#f1f7fa]">
              {paragraphs.map((pSents, pIdx) => (
                <p key={pIdx} className="leading-[1.75]">
                  {pSents.map(sent => {
                    const isActiveSent = sent.index === activeSentenceIdx;
                    return (
                      <span
                        key={sent.index}
                        onClick={() => handleSentenceClick(sent.index)}
                        className={`inline rounded-md px-0.5 transition-colors cursor-pointer ${
                          isActiveSent && (isPlaying || hasPausedPosition)
                            ? 'bg-[#15566a]/90 text-white'
                            : ''
                        }`}
                      >
                        {sent.tokens.map((tok, tIdx) => {
                          const isHotWord = isActiveSent && isPlaying && tok.wordIdx !== undefined && tok.wordIdx === activeWordIdx;

                          if (tok.type === 'text') {
                            return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
                          }

                          if (tok.type === 'gap' && tok.gapWord) {
                            const key = `${chapterIndex}:${tok.gapWord}`;
                            const val = mysteryState.gap_words?.[key] || '';
                            const isCorrect = val.trim().toLowerCase() === tok.gapWord.toLowerCase();
                            const isLocked = isCorrect || Boolean(mysteryState.gap_locked?.[key]);
                            return (
                              <span
                                key={tIdx}
                                onClick={e => e.stopPropagation()}
                                className="inline-block mx-1 align-baseline"
                              >
                                <input
                                  type="text"
                                  value={val}
                                  readOnly={isLocked}
                                  disabled={isLocked}
                                  onChange={e => handleGapChange(tok.gapWord!, e.target.value)}
                                  onBlur={() => handleGapCommit(tok.gapWord!)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleGapCommit(tok.gapWord!);
                                    }
                                  }}
                                  aria-label={`Missing word (${tok.gapWord.length} letters)`}
                                  style={{ width: `${Math.max(5, tok.gapWord.length + 1.5)}ch` }}
                                  className={`h-8 px-2 text-center text-base font-bold rounded-lg border-b-2 focus:outline-none transition-colors ${
                                    isCorrect
                                      ? 'bg-emerald-700/80 border-emerald-300 text-white'
                                      : isLocked
                                      ? 'bg-rose-800/80 border-rose-400 text-white'
                                      : 'bg-cyan-500/15 border-[#43e0d4] text-white focus:bg-cyan-500/25'
                                  }`}
                                />
                              </span>
                            );
                          }

                          if (tok.type === 'vocab') {
                            return (
                              <button
                                key={tIdx}
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  openWordPopup(tok.text);
                                }}
                                className={`inline px-0.5 border-b-2 border-dotted border-[#6ff3e6] cursor-pointer rounded ${
                                  isHotWord
                                    ? 'bg-[#ffd60a] text-slate-950 font-bold'
                                    : 'text-[#6ff3e6]'
                                }`}
                              >
                                {tok.text}
                              </button>
                            );
                          }

                          return (
                            <span
                              key={tIdx}
                              className={
                                isHotWord
                                  ? 'inline-block px-0.5 rounded bg-[#ffd60a] text-slate-950 font-bold'
                                  : undefined
                              }
                            >
                              {tok.text}
                            </span>
                          );
                        })}{' '}
                      </span>
                    );
                  })}
                </p>
              ))}
            </article>

            {/* SECTION 5: Interactive Questions (Directly After the Story) */}
            <section className="px-4 pt-6 pb-10 border-t border-white/10 space-y-8">
              <div className="space-y-6">
                {SKY_OCEAN_QUESTIONS[chapterIndex].map((q, qIdx) => {
                  const [prompt, options, expected] = q;
                  const key = `${chapterIndex}-${qIdx}`;
                  const savedVal = mysteryState.quiz_answers?.[key];
                  const isOrder = expected === 'o';
                  const isLocked = isOrder
                    ? Array.isArray(savedVal) && savedVal.length === 4
                    : savedVal !== undefined;
                  const isCorrectFinal = isOrder
                    ? Array.isArray(savedVal) && savedVal.length === 4 && savedVal[0] === 0 && savedVal[1] === 1 && savedVal[2] === 2 && savedVal[3] === 3
                    : Number(savedVal) === expected;

                  return (
                    <div key={qIdx} className="space-y-3">
                      <div className="space-y-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43e0d4]">
                          Question {qIdx + 1} of {SKY_OCEAN_QUESTIONS[chapterIndex].length}
                        </span>
                        <h3 className="text-[17px] font-extrabold text-white leading-snug">
                          {prompt}
                        </h3>
                      </div>

                      <div className="space-y-2.5">
                        {(isOrder ? [2, 0, 3, 1] : options.map((_, idx) => idx)).map(optIdx => {
                          const isChosen = isOrder
                            ? orderSelection.includes(optIdx) || (Array.isArray(savedVal) && savedVal.includes(optIdx))
                            : Number(savedVal) === optIdx;
                          const isRightBtn = isOrder ? isCorrectFinal : optIdx === expected;

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={isLocked}
                              onClick={() => (isOrder ? handleOrderTap(qIdx, optIdx) : handleSelectQuizOption(qIdx, optIdx))}
                              className={`w-full min-h-[52px] px-4 py-3.5 rounded-2xl text-left text-[15px] font-semibold transition-all flex items-center justify-between gap-3 ${
                                isLocked ? 'cursor-default' : 'active:scale-[0.99] cursor-pointer'
                              } ${
                                isChosen
                                  ? isLocked && !isRightBtn
                                    ? 'bg-rose-500/20 border-2 border-rose-400 text-rose-100'
                                    : 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-100'
                                  : isLocked && !isOrder && isRightBtn
                                  ? 'bg-emerald-500/10 border border-emerald-400/40 text-emerald-200'
                                  : 'bg-[#0c2238] border border-white/10 text-slate-100 hover:bg-[#12304d]'
                              }`}
                            >
                              <span>{options[optIdx]}</span>
                              {isChosen && isLocked && isRightBtn && (
                                <Check className="w-5 h-5 text-emerald-400 shrink-0 animate-in zoom-in-75 duration-200" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {isLocked && (
                        <p className={`text-xs font-bold ${isCorrectFinal ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {isCorrectFinal
                            ? '✓ Correct! Great job.'
                            : isOrder
                            ? 'Not quite — sequence locked.'
                            : `Not quite. The correct answer is "${options[Number(expected)]}".`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Vocabulary Check */}
              <div className="space-y-6 pt-4 border-t border-white/10">
                {SKY_OCEAN_VOCAB[chapterIndex].map(([targetWord, def], vIdx) => {
                  const key = `w${chapterIndex}-${vIdx}`;
                  const chosen = mysteryState.vocab_answers?.[key];
                  const sortedChoices = SKY_OCEAN_VOCAB[chapterIndex].map(x => x[0]).sort();
                  const isLocked = Boolean(chosen);
                  const isRight = chosen?.toLowerCase() === targetWord.toLowerCase();

                  return (
                    <div key={key} className="space-y-3">
                      <div className="space-y-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">
                          Vocabulary {vIdx + 1} of {SKY_OCEAN_VOCAB[chapterIndex].length}
                        </span>
                        <h3 className="text-[16px] font-extrabold text-white leading-snug">
                          Which word means &ldquo;{def.toLowerCase()}&rdquo;?
                        </h3>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {sortedChoices.map(choice => {
                          const isThisChosen = chosen === choice;
                          const isCorrectChoice = choice.toLowerCase() === targetWord.toLowerCase();
                          return (
                            <button
                              key={choice}
                              type="button"
                              disabled={isLocked}
                              onClick={() => handleVocabChallengeAnswer(vIdx, choice)}
                              className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                                isLocked ? 'cursor-default' : 'active:scale-[0.98] cursor-pointer'
                              } ${
                                isThisChosen
                                  ? isCorrectChoice
                                    ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-100'
                                    : 'bg-rose-500/20 border-2 border-rose-400 text-rose-100'
                                  : isLocked && isCorrectChoice
                                  ? 'bg-emerald-500/10 border border-emerald-400/40 text-emerald-200'
                                  : 'bg-[#0c2238] border border-white/10 text-slate-100 hover:bg-[#12304d]'
                              }`}
                            >
                              {choice}
                            </button>
                          );
                        })}
                      </div>
                      {isLocked && (
                        <p className={`text-xs font-bold ${isRight ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {isRight ? `✓ Correct! "${targetWord}"` : `Not quite. The word is "${targetWord}".`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Final Mystery Investigation (Chapter 5) */}
              {chapterIndex === 4 && (
                <div className="space-y-6 pt-4 border-t border-white/10">
                  {SKY_OCEAN_FINAL_QUESTIONS.map(([prompt, options, exp], fIdx) => {
                    const chosen = mysteryState.final_answers?.[`f-${fIdx}`];
                    const isLocked = chosen !== undefined;
                    return (
                      <div key={fIdx} className="space-y-3">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43e0d4]">
                          Mystery Question {fIdx + 1}
                        </span>
                        <h3 className="text-[16px] font-extrabold text-white leading-snug">{prompt}</h3>
                        <div className="space-y-2">
                          {options.map((opt, oIdx) => (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={isLocked}
                              onClick={() => {
                                if (isLocked) return;
                                const nextState: MysteryState = {
                                  ...mysteryState,
                                  final_answers: { ...(mysteryState.final_answers || {}), [`f-${fIdx}`]: oIdx }
                                };
                                setMysteryState(nextState);
                                syncChapterToServer(chapterIndex, nextState, false);
                              }}
                              className={`w-full min-h-[48px] px-4 py-3 rounded-2xl text-left text-[15px] font-semibold transition-all ${
                                isLocked ? 'cursor-default' : 'active:scale-[0.99] cursor-pointer'
                              } ${
                                chosen === oIdx
                                  ? oIdx === exp
                                    ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-100'
                                    : 'bg-rose-500/20 border-2 border-rose-400 text-rose-100'
                                  : isLocked && oIdx === exp
                                  ? 'bg-emerald-500/10 border border-emerald-400/40 text-emerald-200'
                                  : 'bg-[#0c2238] border border-white/10 text-slate-100'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Bottom Chapter Action */}
              <div className="pt-4 space-y-3">
                <button
                  type="button"
                  disabled={savingChapter}
                  onClick={async () => {
                    const ok = await syncChapterToServer(chapterIndex, mysteryState, true);
                    if (ok) {
                      if (chapterIndex < 4) {
                        onSelectChapter(chapterIndex + 1);
                        playerRootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else {
                        setSubView('summary');
                        playerRootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }
                  }}
                  className="w-full h-13 rounded-2xl bg-[#43e0d4] text-[#04202a] text-sm font-black shadow-lg active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
                >
                  {savingChapter
                    ? 'Saving...'
                    : chapterIndex < 4
                    ? `Save & Continue to Chapter ${chapterIndex + 2} →`
                    : 'Save & View Final Summary →'}
                </button>
                {scoreToast && (
                  <p className="text-xs font-bold text-center text-emerald-300">✓ {scoreToast}</p>
                )}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* DESKTOP & TABLET EXPERIENCE (>= md): PRESERVED UNCHANGED             */}
      {/* ==================================================================== */}
      <div className="hidden md:block">
      {/* Top Chapter Status & Score Strip */}
      <div className="bg-[#081c2f] border-b border-cyan-500/20 px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-[#43e0d4] border border-cyan-400/30">
              Chapter 0{chapterIndex + 1} — {SKY_OCEAN_TITLES[chapterIndex]}
            </span>
            <span
              className={`text-[11px] font-black px-2.5 py-0.5 rounded-full ${
                currentChapterSummary.status === 'completed'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : currentChapterSummary.status === 'in_progress'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                  : 'bg-slate-700/60 text-slate-300 border border-slate-600'
              }`}
            >
              {currentChapterSummary.status === 'completed'
                ? 'Completed'
                : currentChapterSummary.status === 'in_progress'
                ? 'In Progress'
                : 'Not Started'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-300">
            <span>Score: <strong className="text-[#43e0d4]">{currentChapterSummary.score}/20</strong></span>
            <span>Progress: <strong className="text-[#43e0d4]">{currentChapterSummary.percentage}%</strong></span>
            <span>Course Total: <strong className="text-amber-300">{totalScore}/100</strong></span>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'story', label: 'Story & Audio', icon: Volume2 },
            { id: 'activities', label: 'Activities', icon: Sparkles },
            { id: 'vocab', label: 'Vocabulary', icon: BookOpen },
            { id: 'notebook', label: 'Notebook', icon: Compass },
            { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
            ...(isCourseCompleted || chapterIndex === 4 ? [{ id: 'summary' as const, label: 'Summary', icon: Award }] : [])
          ] as const).map(tab => {
            const Icon = tab.icon;
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id as any)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#43e0d4] text-[#04202a]'
                    : 'bg-[#0c2a3d] text-cyan-100/80 border border-[#1f5666] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {scoreToast && (
        <div className="bg-emerald-900/60 border-b border-emerald-400/40 px-4 py-2 text-center text-xs font-black text-emerald-200">
          ✓ {scoreToast}
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto space-y-6">
        {loadingState ? (
          <div className="py-12 text-center text-xs font-bold text-cyan-200/70">
            Loading mystery progress and audio timestamps...
          </div>
        ) : subView === 'summary' ? (
          /* ================================================================ */
          /* TASK 4: COURSE PERFORMANCE SUMMARY SCREEN                        */
          /* ================================================================ */
          <div className="space-y-6">
            <div className="rounded-3xl bg-gradient-to-br from-[#0b2236] via-[#0e2d47] to-[#081b2c] border border-[#43e0d4]/40 p-6 sm:p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-[#43e0d4]/15 border border-[#43e0d4]/40 text-[#43e0d4] flex items-center justify-center mx-auto">
                <Trophy className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-black uppercase tracking-widest text-[#43e0d4]">CONGRATULATIONS!</p>
                <h2 className="text-2xl sm:text-3xl font-black text-white">You have completed:</h2>
                <p className="text-lg sm:text-xl font-black text-cyan-200">FROM SKY TO THE DEEP OCEAN</p>
              </div>

              <div className="inline-block px-6 py-4 rounded-2xl bg-[#061425] border border-[#43e0d4]/35">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Your Final Score</p>
                <p className="text-4xl font-black text-[#43e0d4] mt-1">{totalScore}/100</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 text-left">
                {chapters.map(c => (
                  <div key={c.episode_id} className="p-3 rounded-xl bg-[#081c2f] border border-[#17475a] space-y-1">
                    <p className="text-[11px] font-bold text-cyan-300">Chapter 0{c.chapter_index + 1}</p>
                    <p className="text-sm font-black text-white">{c.score}/20</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-[#081c2f] border border-[#17475a]">
                  <p className="text-slate-400 font-semibold">Total Points</p>
                  <p className="text-base font-black text-white mt-0.5">{totalScore} pts</p>
                </div>
                <div className="p-3 rounded-xl bg-[#081c2f] border border-[#17475a]">
                  <p className="text-slate-400 font-semibold">Completion</p>
                  <p className="text-base font-black text-emerald-300 mt-0.5">{coursePct}%</p>
                </div>
                <div className="p-3 rounded-xl bg-[#081c2f] border border-[#17475a]">
                  <p className="text-slate-400 font-semibold">Reading Comprehension</p>
                  <p className="text-base font-black text-sky-300 mt-0.5">{totalReadingPts}/40</p>
                </div>
                <div className="p-3 rounded-xl bg-[#081c2f] border border-[#17475a]">
                  <p className="text-slate-400 font-semibold">Vocabulary</p>
                  <p className="text-base font-black text-cyan-300 mt-0.5">{totalVocabPts}/20</p>
                </div>
              </div>

              {currentRank && (
                <p className="text-xs font-bold text-amber-300">
                  Final Leaderboard Position: #{currentRank}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubView('leaderboard')}
                  className="px-6 py-3 rounded-xl bg-[#43e0d4] text-[#04202a] text-xs font-black hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <Trophy className="w-4 h-4" />
                  <span>VIEW LEADERBOARD</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubView('notebook')}
                  className="px-6 py-3 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-white text-xs font-black hover:bg-[#133b54] transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <Compass className="w-4 h-4" />
                  <span>REVISIT MYSTERY</span>
                </button>
              </div>
            </div>
          </div>
        ) : subView === 'leaderboard' ? (
          /* ================================================================ */
          /* TASK 3: INTEGRATED EDTECHRA CLASSROOM LEADERBOARD                */
          /* ================================================================ */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-white">Course Leaderboard</h2>
                <p className="text-xs text-slate-400">
                  Live rankings synchronized with the EdTechra Digital Classroom leaderboard (max 100 pts).
                </p>
              </div>
              {currentRank && (
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-xs font-black">
                  Your Rank: #{currentRank}
                </span>
              )}
            </div>

            {leaderboardEntries.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#0b2236] border border-[#17475a] text-center text-xs text-slate-300">
                Complete chapter activities to appear on your classroom leaderboard.
              </div>
            ) : (
              <div className="space-y-2">
                {leaderboardEntries.map(entry => (
                  <div
                    key={entry.student_id}
                    className="p-3.5 rounded-2xl bg-[#0b2236] border border-[#17475a] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${
                          entry.rank === 1
                            ? 'bg-amber-400 text-slate-950'
                            : entry.rank === 2
                            ? 'bg-slate-300 text-slate-950'
                            : entry.rank === 3
                            ? 'bg-amber-700 text-white'
                            : 'bg-[#081c2f] text-cyan-200 border border-[#1f5666]'
                        }`}
                      >
                        #{entry.rank}
                      </span>
                      <div>
                        <p className="text-sm font-black text-white">{entry.student_name}</p>
                        <p className="text-[11px] text-slate-400">
                          {entry.progress_percent}% Complete • {entry.status === 'completed' ? 'Completed' : 'In Progress'}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-black text-[#43e0d4]">
                      {entry.points}/{entry.max_points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : subView === 'story' ? (
          /* ================================================================ */
          /* STORY VIEW WITH SENTENCE & WORD-LEVEL AUDIO SYNCHRONISATION      */
          /* ================================================================ */
          <div className="space-y-5">
            <img
              src={SKY_OCEAN_CHAPTER_IMAGES[chapterIndex]}
              alt={SKY_OCEAN_TITLES[chapterIndex]}
              className="w-full aspect-[16/9] object-cover rounded-2xl border border-cyan-500/20 shadow-lg"
            />

            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                Chapter {chapterIndex + 1}: {SKY_OCEAN_TITLES[chapterIndex]}
              </h2>
              {SKY_OCEAN_DATES[chapterIndex] && (
                <p className="text-xs font-bold text-cyan-300/80 mt-1">{SKY_OCEAN_DATES[chapterIndex]}</p>
              )}
            </div>

            {/* Synchronised Narration Controls */}
            <div className="p-3.5 rounded-2xl bg-[#0b2236] border border-[#17475a] space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayOrResume}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#43e0d4] text-[#04202a] text-xs font-black hover:brightness-110 transition-all cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  <span>{isPlaying ? 'Pause' : hasPausedPosition ? 'Resume' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReplaySentence}
                  title="Replay current sentence"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-xs font-bold text-white hover:bg-[#143d57] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay Sentence</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrevSentence}
                  disabled={activeSentenceIdx === 0}
                  title="Previous sentence"
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-xs font-bold text-white hover:bg-[#143d57] disabled:opacity-40 cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextSentence}
                  disabled={activeSentenceIdx >= flatSentences.length - 1}
                  title="Next sentence"
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-xs font-bold text-white hover:bg-[#143d57] disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <SkipForward className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-1 ml-auto">
                  {([0.75, 1, 1.25] as const).map(spd => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPlaybackSpeed(spd)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                        playbackSpeed === spd
                          ? 'bg-[#43e0d4] text-[#04202a]'
                          : 'bg-[#081c2f] text-cyan-100/80 border border-[#1f5666]'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-cyan-200/80">
                  <span>Sentence {activeSentenceIdx + 1} of {flatSentences.length}</span>
                  <span>Tap any sentence to hear it • Tap a highlighted blue word to learn it</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#061425] overflow-hidden">
                  <div
                    className="h-full bg-[#43e0d4] transition-all duration-200"
                    style={{ width: `${Math.round(((activeSentenceIdx + 1) / Math.max(1, flatSentences.length)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Interactive Story Panel */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#0b2236cc] border border-[#17475a] space-y-4 text-base sm:text-lg leading-relaxed">
              <p className="text-xs font-bold text-cyan-300">
                Listen and type the missing words. A box glows green when the word is correct.
              </p>

              {paragraphs.map((pSents, pIdx) => (
                <p key={pIdx} className="leading-[1.95]">
                  {pSents.map(sent => {
                    const isActiveSent = sent.index === activeSentenceIdx;
                    return (
                      <span
                        key={sent.index}
                        ref={el => {
                          sentenceRefs.current[sent.index] = el;
                        }}
                        onClick={() => handleSentenceClick(sent.index)}
                        className={`inline rounded-md px-1 py-0.5 transition-colors cursor-pointer ${
                          isActiveSent ? 'bg-[#15566a] shadow-[0_0_12px_rgba(67,224,212,0.35)]' : 'hover:bg-white/5'
                        }`}
                      >
                        {sent.tokens.map((tok, tIdx) => {
                          const isHotWord = isActiveSent && isPlaying && tok.wordIdx !== undefined && tok.wordIdx === activeWordIdx;

                          if (tok.type === 'text') {
                            return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
                          }

                          if (tok.type === 'gap' && tok.gapWord) {
                            const key = `${chapterIndex}:${tok.gapWord}`;
                            const val = mysteryState.gap_words?.[key] || '';
                            const isCorrect = val.trim().toLowerCase() === tok.gapWord.toLowerCase();
                            const isLocked = isCorrect || Boolean(mysteryState.gap_locked?.[key]);
                            return (
                              <span
                                key={tIdx}
                                onClick={e => e.stopPropagation()}
                                className={`inline-block mx-0.5 align-baseline ${
                                  isHotWord ? 'ring-2 ring-amber-300 rounded-lg' : ''
                                }`}
                              >
                                <input
                                  type="text"
                                  value={val}
                                  readOnly={isLocked}
                                  disabled={isLocked}
                                  onChange={e => handleGapChange(tok.gapWord!, e.target.value)}
                                  onBlur={() => handleGapCommit(tok.gapWord!)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleGapCommit(tok.gapWord!);
                                    }
                                  }}
                                  aria-label={`Missing word (${tok.gapWord.length} letters)`}
                                  style={{ width: `${Math.max(5, tok.gapWord.length + 1.5)}ch` }}
                                  className={`h-8 px-2 text-center text-sm sm:text-base font-bold rounded-lg border-b-2 focus:outline-none transition-colors ${
                                    isCorrect
                                      ? 'bg-emerald-700/80 border-emerald-300 text-white'
                                      : isLocked
                                      ? 'bg-rose-800/80 border-rose-400 text-white'
                                      : 'bg-cyan-500/15 border-[#43e0d4] text-white focus:bg-cyan-500/25'
                                  }`}
                                />
                              </span>
                            );
                          }

                          if (tok.type === 'vocab') {
                            return (
                              <button
                                key={tIdx}
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  openWordPopup(tok.text);
                                }}
                                className={`inline px-0.5 border-b-2 border-dotted border-[#6ff3e6] cursor-pointer rounded transition-transform ${
                                  isHotWord
                                    ? 'bg-[#ffd60a] text-slate-950 font-bold scale-105'
                                    : 'text-[#6ff3e6] hover:text-white'
                                }`}
                              >
                                {tok.text}
                              </button>
                            );
                          }

                          return (
                            <span
                              key={tIdx}
                              className={
                                isHotWord
                                  ? 'inline-block px-0.5 rounded bg-[#ffd60a] text-slate-950 font-bold'
                                  : undefined
                              }
                            >
                              {tok.text}
                            </span>
                          );
                        })}{' '}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSubView('activities')}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#43e0d4] text-[#04202a] text-xs font-black hover:brightness-110 transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span>Continue to Chapter Activities</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : subView === 'activities' ? (
          /* ================================================================ */
          /* CHAPTER COMPREHENSION, GRAMMAR & INVESTIGATION (20 PTS/CHAPTER)  */
          /* ================================================================ */
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-[#0b2236] border border-[#17475a] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <h3 className="text-base font-black text-white">
                  Chapter {chapterIndex + 1} Activities (Max 20 pts)
                </h3>
                <p className="text-slate-400">
                  Reading &amp; Grammar (10 pts) • Vocabulary Challenge (5 pts) • Gap Fill (5 pts)
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-[#43e0d4] font-black border border-cyan-400/30">
                Earned: {currentChapterSummary.score}/20 pts
              </span>
            </div>

            {/* Comprehension & Grammar Questions */}
            {SKY_OCEAN_QUESTIONS[chapterIndex].map((q, qIdx) => {
              const [prompt, options, expected, audioLine] = q;
              const key = `${chapterIndex}-${qIdx}`;
              const savedVal = mysteryState.quiz_answers?.[key];
              const isOrder = expected === 'o';

              return (
                <div key={qIdx} className="p-5 rounded-2xl bg-[#0b2236] border border-[#17475a] space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm sm:text-base font-black text-white">
                      {qIdx + 1}. {prompt}
                    </h4>
                    {audioLine && (
                      <button
                        type="button"
                        onClick={() => {
                          const idx = flatSentences.findIndex(s => s.rawText.includes('mission'));
                          if (idx >= 0) handleSentenceClick(idx);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#43e0d4] text-[#04202a] text-xs font-black shrink-0 cursor-pointer"
                      >
                        Play Sentence
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {(isOrder ? [2, 0, 3, 1] : options.map((_, idx) => idx)).map(optIdx => {
                      const isLocked = isOrder
                        ? Array.isArray(savedVal) && savedVal.length === 4
                        : savedVal !== undefined;
                      const isChosen = isOrder
                        ? orderSelection.includes(optIdx) || (Array.isArray(savedVal) && savedVal.includes(optIdx))
                        : Number(savedVal) === optIdx;
                      const isCorrectChoice = isOrder
                        ? Array.isArray(savedVal) && savedVal.length === 4 && savedVal[0] === 0 && savedVal[1] === 1 && savedVal[2] === 2 && savedVal[3] === 3
                        : optIdx === expected;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isLocked}
                          onClick={() => (isOrder ? handleOrderTap(qIdx, optIdx) : handleSelectQuizOption(qIdx, optIdx))}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                            isLocked ? 'cursor-default' : 'cursor-pointer'
                          } ${
                            isChosen
                              ? isLocked && !isCorrectChoice
                                ? 'bg-rose-800/70 border-rose-400 text-white'
                                : 'bg-emerald-700/70 border-emerald-400 text-white'
                              : isLocked
                              ? 'bg-[#0c2a3d]/60 border-[#1f5666]/60 text-slate-400'
                              : 'bg-[#0c2a3d] border-[#1f5666] text-slate-100 hover:bg-[#133b54]'
                          }`}
                        >
                          {options[optIdx]}
                        </button>
                      );
                    })}
                  </div>

                  {activityFeedback[key] && (
                    <p className="text-xs font-bold text-[#43e0d4]">{activityFeedback[key]}</p>
                  )}
                </div>
              );
            })}

            {/* Final Investigation Questions (Chapter 5) */}
            {chapterIndex === 4 && (
              <div className="p-5 rounded-2xl bg-[#0e2a42] border border-cyan-400/35 space-y-4">
                <h4 className="text-base font-black text-[#43e0d4]">Final Mystery Investigation</h4>
                {SKY_OCEAN_FINAL_QUESTIONS.map(([prompt, options, exp], fIdx) => {
                  const chosen = mysteryState.final_answers?.[`f-${fIdx}`];
                  return (
                    <div key={fIdx} className="space-y-2">
                      <p className="text-xs sm:text-sm font-bold text-white">{prompt}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {options.map((opt, oIdx) => (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={chosen !== undefined}
                            onClick={() => {
                              if (chosen !== undefined) return;
                              const nextState: MysteryState = {
                                ...mysteryState,
                                final_answers: { ...(mysteryState.final_answers || {}), [`f-${fIdx}`]: oIdx }
                              };
                              setMysteryState(nextState);
                              syncChapterToServer(chapterIndex, nextState, false);
                            }}
                            className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold text-left ${
                              chosen !== undefined ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              chosen === oIdx
                                ? oIdx === exp
                                  ? 'bg-emerald-700/70 border-emerald-400 text-white'
                                  : 'bg-rose-800/70 border-rose-400 text-white'
                                : 'bg-[#0c2a3d] border-[#1f5666] text-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Save & Navigation */}
            <div className="p-4 rounded-2xl bg-[#0b2236] border border-[#17475a] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={savingChapter}
                  onClick={handleSaveInvestigation}
                  className="px-5 py-2.5 rounded-xl bg-[#43e0d4] text-[#04202a] text-xs font-black hover:brightness-110 cursor-pointer disabled:opacity-50"
                >
                  {savingChapter
                    ? 'Validating & Saving...'
                    : chapterIndex === 4
                    ? 'Save Final Chapter & View Summary'
                    : 'Save Chapter Progress & Sync Score'}
                </button>
                {chapterIndex < 4 ? (
                  <button
                    type="button"
                    onClick={() => onSelectChapter(chapterIndex + 1)}
                    className="px-4 py-2.5 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-xs font-bold text-white hover:bg-[#143d57] cursor-pointer"
                  >
                    Next Chapter →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSubView('summary');
                      playerRootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-xs font-bold text-white hover:bg-[#143d57] cursor-pointer"
                  >
                    View Final Summary →
                  </button>
                )}
              </div>
              {scoreToast && (
                <p className="text-xs font-bold text-emerald-300">✓ {scoreToast}</p>
              )}
            </div>
          </div>
        ) : subView === 'vocab' ? (
          /* ================================================================ */
          /* VOCABULARY LAB & 4-POINT VOCABULARY CHALLENGE                    */
          /* ================================================================ */
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-[#0b2236] border border-[#17475a] flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">Chapter {chapterIndex + 1} Vocabulary Challenge</h3>
                <p className="text-xs text-slate-400">Match all 5 vocabulary words to earn up to 5 points.</p>
              </div>
              <span className="text-xs font-black text-[#43e0d4]">
                {currentChapterSummary.breakdown?.vocabulary ?? 0}/5 pts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SKY_OCEAN_VOCAB[chapterIndex].map(([word, def, ex]) => (
                <div key={word} className="p-4 rounded-2xl bg-[#0b2236] border border-[#17475a] space-y-1.5">
                  <p className="text-sm font-black text-[#6ff3e6]">{word}</p>
                  <p className="text-xs text-slate-200">{def}.</p>
                  <p className="text-[11px] text-slate-400 italic">{ex}</p>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              {SKY_OCEAN_VOCAB[chapterIndex].map(([_word, def], vIdx) => {
                const key = `w${chapterIndex}-${vIdx}`;
                const chosen = mysteryState.vocab_answers?.[key];
                const sortedChoices = SKY_OCEAN_VOCAB[chapterIndex].map(x => x[0]).sort();

                return (
                  <div key={key} className="p-4 rounded-2xl bg-[#0b2236] border border-[#17475a] space-y-2.5">
                    <p className="text-xs sm:text-sm font-black text-white">
                      {vIdx + 1}. Which word means &ldquo;{def.toLowerCase()}&rdquo;?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sortedChoices.map(choice => {
                        const targetWord = SKY_OCEAN_VOCAB[chapterIndex][vIdx][0];
                        const isLocked = Boolean(chosen);
                        const isThisChosen = chosen === choice;
                        const isCorrectChoice = choice.toLowerCase() === targetWord.toLowerCase();
                        return (
                          <button
                            key={choice}
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleVocabChallengeAnswer(vIdx, choice)}
                            className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                              isLocked ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              isThisChosen
                                ? isCorrectChoice
                                  ? 'bg-emerald-700/80 border-emerald-400 text-white'
                                  : 'bg-rose-800/80 border-rose-400 text-white'
                                : isLocked
                                ? 'bg-[#0c2a3d]/60 border-[#1f5666]/60 text-slate-400'
                                : 'bg-[#0c2a3d] border-[#1f5666] text-slate-200 hover:bg-[#143d57]'
                            }`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                    {activityFeedback[key] && (
                      <p className="text-[11px] font-bold text-[#43e0d4]">{activityFeedback[key]}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* ================================================================ */
          /* DETECTIVE NOTEBOOK & MYSTERY REVEAL                              */
          /* ================================================================ */
          <div className="space-y-6">
            <h3 className="text-xl font-black text-white">Detective Notebook</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SKY_OCEAN_TITLES.map((title, idx) => {
                const unlocked = chapters[idx]?.status === 'completed' || idx <= chapterIndex;
                return (
                  <div key={idx} className="p-4 rounded-2xl bg-[#0b2236] border border-[#17475a] flex gap-3 items-start">
                    {unlocked ? (
                      <>
                        <img
                          src={SKY_OCEAN_CHAPTER_IMAGES[idx]}
                          alt={title}
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div className="space-y-1">
                          <p className="text-xs font-black text-[#43e0d4]">Clue {idx + 1}: {title}</p>
                          <p className="text-xs text-slate-200">{SKY_OCEAN_CLUES[idx]}</p>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Lock className="w-4 h-4" />
                        <span>Clue {idx + 1} is locked until you reach Chapter {idx + 1}.</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mystery Board */}
            <div className="p-5 rounded-2xl bg-[#0b2236] border border-[#17475a] space-y-3">
              <h4 className="text-sm font-black text-white flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#43e0d4]" />
                <span>Mystery Board — Connect Two Incidents</span>
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={linkA}
                  onChange={e => setLinkA(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-xs font-bold text-white"
                >
                  {SKY_OCEAN_SHORT_LABELS.map((lbl, idx) => (
                    <option key={idx} value={idx}>{lbl}</option>
                  ))}
                </select>
                <select
                  value={linkB}
                  onChange={e => setLinkB(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl bg-[#0c2a3d] border border-[#1f5666] text-xs font-bold text-white"
                >
                  {SKY_OCEAN_SHORT_LABELS.map((lbl, idx) => (
                    <option key={idx} value={idx}>{lbl}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddNotebookLink}
                  className="px-4 py-2 rounded-xl bg-[#43e0d4] text-[#04202a] text-xs font-black cursor-pointer"
                >
                  Connect
                </button>
              </div>
              {(mysteryState.notebook_links || []).map((pair, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[#081c2f] border-l-4 border-rose-400 text-xs font-bold text-white">
                  {SKY_OCEAN_SHORT_LABELS[pair[0]]} 🧵 {SKY_OCEAN_SHORT_LABELS[pair[1]]}
                </div>
              ))}
            </div>

            {/* Final Truth Reveal */}
            {isCourseCompleted && (
              <div className="p-5 rounded-2xl bg-[#0e2a42] border border-[#43e0d4]/40 space-y-2.5">
                <h4 className="text-lg font-black text-[#43e0d4]">The truth is revealed…</h4>
                {[
                  'The strange object was an alien spaceship.',
                  'The visitors were invisible energy beings.',
                  'They could enter living bodies.',
                  'They erased the owners’ memories.',
                  'Their spaceship was hidden 12,000 feet under the sea.',
                  'What was their mission on Earth?',
                  'The mystery is not over… Another talking fish has been caught in Vancouver.'
                ].map((line, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#081c2f] border border-[#17475a] text-xs sm:text-sm text-white">
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>

      {/* Non-blocking Vocabulary Popup (Never interrupts audio narration) */}
      {vocabPopup && (
        <div className="fixed bottom-20 left-4 right-4 max-w-md mx-auto z-50 rounded-2xl bg-[#0b2a3e] border-2 border-[#43e0d4] p-4 shadow-2xl space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-black text-[#6ff3e6]">{vocabPopup[0]}</h4>
            <button
              type="button"
              onClick={() => setVocabPopup(null)}
              aria-label="Close vocabulary popup"
              className="p-1 rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-white">
            {vocabPopup[1]}. <br />
            <em className="text-cyan-200">{vocabPopup[2]}</em>
          </p>
        </div>
      )}
    </div>
  );
};
