import fs from 'node:fs';
import path from 'node:path';

/**
 * Comprehensive verification test suite for:
 *   1. public/games/data/game-of-words-2000-vocab.json
 *   2. public/games/data/game-of-words-2000-bonus.json
 */

const vocabPath = path.resolve('public/games/data/game-of-words-2000-vocab.json');
const bonusPath = path.resolve('public/games/data/game-of-words-2000-bonus.json');

const vocab = JSON.parse(fs.readFileSync(vocabPath, 'utf8'));
const bonus = JSON.parse(fs.readFileSync(bonusPath, 'utf8'));

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`VALIDATION FAILED: ${msg}`);
  }
}

function countLetters(word) {
  const m = {};
  for (let i = 0; i < word.length; i++) {
    m[word[i]] = (m[word[i]] || 0) + 1;
  }
  return m;
}

function canForm(subCount, rootCount) {
  for (const ch in subCount) {
    if ((rootCount[ch] || 0) < subCount[ch]) return false;
  }
  return true;
}

function layoutCrossword(wordsInput) {
  const words = [...wordsInput].sort((a, b) => (b.length - a.length) || a.localeCompare(b));
  if (words.length === 0) return null;

  const tryWithOrder = (orderedWords, firstDir) => {
    const grid = new Map();
    const placed = [];
    const placedSet = new Set();

    const placeWord = (word, r, c, dir) => {
      for (let i = 0; i < word.length; i++) {
        const rr = dir === 'H' ? r : r + i;
        const cc = dir === 'H' ? c + i : c;
        grid.set(`${rr},${cc}`, word[i]);
      }
      placed.push({ word, r, c, dir });
      placedSet.add(word);
    };

    const canPlace = (word, r, c, dir) => {
      const br = dir === 'H' ? r : r - 1;
      const bc = dir === 'H' ? c - 1 : c;
      const ar = dir === 'H' ? r : r + word.length;
      const ac = dir === 'H' ? c + word.length : c;
      if (grid.has(`${br},${bc}`) || grid.has(`${ar},${ac}`)) return false;

      let intersections = 0;
      for (let i = 0; i < word.length; i++) {
        const rr = dir === 'H' ? r : r + i;
        const cc = dir === 'H' ? c + i : c;
        const key = `${rr},${cc}`;
        if (grid.has(key)) {
          if (grid.get(key) !== word[i]) return false;
          intersections++;
        } else {
          if (dir === 'H') {
            if (grid.has(`${rr - 1},${cc}`) || grid.has(`${rr + 1},${cc}`)) return false;
          } else {
            if (grid.has(`${rr},${cc - 1}`) || grid.has(`${rr},${cc + 1}`)) return false;
          }
        }
      }
      return intersections > 0;
    };

    placeWord(orderedWords[0], 0, 0, firstDir);

    let progress = true;
    while (placed.length < orderedWords.length && progress) {
      progress = false;
      for (const w of orderedWords) {
        if (placedSet.has(w)) continue;
        let placedThis = false;
        for (const p of placed) {
          const newDir = p.dir === 'H' ? 'V' : 'H';
          for (let pi = 0; pi < p.word.length; pi++) {
            const pr = p.dir === 'H' ? p.r : p.r + pi;
            const pc = p.dir === 'H' ? p.c + pi : p.c;
            for (let wi = 0; wi < w.length; wi++) {
              if (w[wi] === p.word[pi]) {
                const sr = newDir === 'H' ? pr : pr - wi;
                const sc = newDir === 'H' ? pc - wi : pc;
                if (canPlace(w, sr, sc, newDir)) {
                  placeWord(w, sr, sc, newDir);
                  placedThis = true;
                  progress = true;
                  break;
                }
              }
            }
            if (placedThis) break;
          }
          if (placedThis) break;
        }
      }
    }

    if (placed.length !== orderedWords.length) return null;
    return placed;
  };

  let res = tryWithOrder(words, 'H') || tryWithOrder(words, 'V');
  if (res) return res;

  for (let i = 1; i < words.length; i++) {
    const rotated = [words[i], ...words.slice(0, i), ...words.slice(i + 1)];
    res = tryWithOrder(rotated, 'H') || tryWithOrder(rotated, 'V');
    if (res) return res;
  }
  return null;
}

// 1. Validate 2,000 unique words
assert(Array.isArray(vocab.words), 'vocab.words must be an array');
assert(vocab.words.length === 2000, `Expected exactly 2000 words, got ${vocab.words.length}`);

const wordSet = new Set();
const idSet = new Set();
const byCefr = { A1: [], A2: [], B1: [], B2: [], C1: [] };
const validPos = new Set(['noun', 'verb', 'adjective', 'adverb']);
const bannedCheck = new Set(['LAC','LOO','NOG','OVA','PAP','PEW','POL','PUS','REM','ROE','SAC','SOT','STY','SUP','TOR','TUN','VIM','WAD','WAN','WOO','WRY','YAW','YEW','ZIT','CAGEY','CURDLE','BURNISH','CORONET','ALLUVIAL','FIDUCIARY']);

for (const w of vocab.words) {
  assert(typeof w.id === 'number' && !idSet.has(w.id), `Invalid or duplicate id: ${w.id}`);
  idSet.add(w.id);
  assert(/^[A-Z]{3,8}$/.test(w.word), `Word must be 3-8 uppercase letters: ${w.word}`);
  assert(!wordSet.has(w.word), `Duplicate word found: ${w.word}`);
  assert(!bannedCheck.has(w.word), `Banned obscure word found: ${w.word}`);
  wordSet.add(w.word);
  assert(byCefr[w.cefr], `Invalid CEFR level: ${w.cefr} for ${w.word}`);
  assert(validPos.has(w.pos), `Invalid POS: ${w.pos} for ${w.word}`);
  byCefr[w.cefr].push(w);
}

assert(wordSet.size === 2000, `Unique word count must be 2000, got ${wordSet.size}`);

// 2. Validate progressive CEFR distribution & POS coverage in every tier
let prevAvgLen = 0;
for (const cefr of ['A1', 'A2', 'B1', 'B2', 'C1']) {
  const list = byCefr[cefr];
  assert(list.length === 400, `Tier ${cefr} must have 400 words, got ${list.length}`);
  const posCounts = list.reduce((a, w) => { a[w.pos] = (a[w.pos] || 0) + 1; return a; }, {});
  for (const pos of validPos) {
    assert((posCounts[pos] || 0) >= 15, `Tier ${cefr} has too few ${pos}s (${posCounts[pos] || 0})`);
  }
  const avgLen = list.reduce((s, w) => s + w.word.length, 0) / list.length;
  assert(avgLen > prevAvgLen, `Average length must progress upward: ${cefr}=${avgLen.toFixed(2)} vs prev=${prevAvgLen.toFixed(2)}`);
  prevAvgLen = avgLen;
  console.log(`CEFR ${cefr}: count=${list.length}, avgLen=${avgLen.toFixed(2)}, POS=${JSON.stringify(posCounts)}`);
}

// 3. Validate all strictly disjoint base levels covering ALL 2,000 words
assert(Array.isArray(vocab.levels) && typeof vocab.totalBaseLevels === 'number', 'vocab.levels and totalBaseLevels required');
assert(vocab.levels.length === vocab.totalBaseLevels && vocab.levels.length >= 480 && vocab.levels.length <= 680, `Expected 480..680 base levels matching totalBaseLevels=${vocab.totalBaseLevels}, got ${vocab.levels?.length}`);
const wordById = new Map(vocab.words.map((w) => [w.id, w]));
const seenInLevels = new Set();

for (let i = 0; i < vocab.levels.length; i++) {
  const lvl = vocab.levels[i];
  const maxWheel = lvl.cefr === 'C1' ? 9 : 8;
  assert(lvl.level === i + 1, `Level index mismatch at ${i}: got ${lvl.level}`);
  assert(typeof lvl.letters === 'string' && lvl.letters.length >= 4 && lvl.letters.length <= maxWheel, `Level ${lvl.level} (${lvl.cefr}) wheel letters must be 4..${maxWheel}, got "${lvl.letters}"`);
  assert(Array.isArray(lvl.wordIds) && lvl.wordIds.length >= 3 && lvl.wordIds.length <= 5, `Level ${lvl.level} word count must be 3..5, got ${lvl.wordIds?.length}`);

  const rootCount = countLetters(lvl.letters);
  const wordsInLvl = [];
  for (const id of lvl.wordIds) {
    assert(!seenInLevels.has(id), `Word ID ${id} repeated across base levels (level ${lvl.level})`);
    seenInLevels.add(id);
    const entry = wordById.get(id);
    assert(entry, `Missing word ID ${id} in level ${lvl.level}`);
    assert(entry.cefr === lvl.cefr, `Tier mismatch at level ${lvl.level}: level is ${lvl.cefr} but word ${entry.word} is ${entry.cefr}`);
    assert(canForm(countLetters(entry.word), rootCount), `Word ${entry.word} cannot be formed from wheel ${lvl.letters} at level ${lvl.level}`);
    wordsInLvl.push(entry.word);
  }

  const layout = layoutCrossword(wordsInLvl);
  assert(layout && layout.length === wordsInLvl.length, `Level ${lvl.level} crossword layout failed for [${wordsInLvl.join(', ')}]`);
}
assert(seenInLevels.size === 2000, `Base levels must cover all 2000 words without repetition, covered=${seenInLevels.size}`);
console.log(`✅ All ${vocab.levels.length} base levels verified: strictly disjoint, 100% of 2,000 words covered, 0 repeats, all layouts valid!`);

// 4. Validate Bonus Question Bank
assert(Array.isArray(bonus.questions) && bonus.questions.length >= 40, `Expected >=40 bonus questions, got ${bonus.questions?.length}`);
const bIds = new Set();
const ansDist = { 0: 0, 1: 0, 2: 0, 3: 0 };
let longPrompts = 0;
let shortPrompts = 0;
let longOptions = 0;

for (const q of bonus.questions) {
  assert(q.id && !bIds.has(q.id), `Duplicate or missing bonus id: ${q.id}`);
  bIds.add(q.id);
  assert(typeof q.prompt === 'string' && q.prompt.length >= 25, `Invalid prompt in ${q.id}`);
  assert(Array.isArray(q.options) && q.options.length === 4, `Question ${q.id} must have 4 options`);
  assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `Invalid answer index in ${q.id}`);
  assert(typeof q.explanation === 'string' && q.explanation.length > 10, `Missing explanation in ${q.id}`);
  ansDist[q.answer]++;
  if (q.prompt.length >= 160) longPrompts++;
  if (q.prompt.length <= 85) shortPrompts++;
  if (q.options.some((o) => o.length >= 30)) longOptions++;
}
assert(longPrompts >= 5, `Need >=5 long prompts (>=160 chars), got ${longPrompts}`);
assert(shortPrompts >= 5, `Need >=5 short prompts (<=85 chars), got ${shortPrompts}`);
assert(longOptions >= 5, `Need >=5 questions with long options (>=30 chars), got ${longOptions}`);
console.log(`✅ Bonus Bank verified: ${bonus.questions.length} questions (short=${shortPrompts}, long=${longPrompts}, longOpts=${longOptions}), answerDist=${JSON.stringify(ansDist)}`);
