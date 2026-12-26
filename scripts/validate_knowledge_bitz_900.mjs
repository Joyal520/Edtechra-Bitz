import fs from 'node:fs';
import path from 'node:path';

// Consistent word-counting rule: split on whitespace, strip standalone punctuation tokens.
export function countWords(text) {
  if (!text || typeof text !== 'string') return 0;
  return text
    .replace(/[\u2014\u2013]/g, ' ') // em/en dashes separate words
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ''))
    .filter((t) => t.length > 0 && /[A-Za-z0-9]/.test(t)).length;
}

function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleTokens(title) {
  const stop = new Set([
    'why', 'do', 'does', 'did', 'can', 'could', 'is', 'are', 'was', 'were',
    'what', 'how', 'when', 'where', 'who', 'which', 'the', 'a', 'an', 'in',
    'on', 'at', 'of', 'to', 'for', 'with', 'from', 'by', 'and', 'or', 'if',
    'you', 'your', 'our', 'we', 'it', 'its', 'some', 'really', 'sometimes',
    'make', 'have', 'has', 'happen', 'happens'
  ]);
  return new Set(normalizeTitle(title).split(' ').filter((w) => w.length > 2 && !stop.has(w)));
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

function findRepeatedAdjacentWords(text) {
  const rawTokens = String(text || '').split(/\s+/).filter(Boolean);
  const dupes = [];
  for (let i = 1; i < rawTokens.length; i++) {
    // Do not flag across a sentence boundary like "per second. Second,"
    if (/[.!?]$/.test(rawTokens[i - 1])) continue;
    const prev = rawTokens[i - 1].toLowerCase().replace(/[^a-z0-9']/g, '');
    const cur = rawTokens[i].toLowerCase().replace(/[^a-z0-9']/g, '');
    if (prev && cur && prev === cur && cur.length > 1) {
      dupes.push(cur);
    }
  }
  return dupes;
}

function checkStructureMarkers(lm) {
  const s = String(lm || '');
  const hasHook = /^[A-Z][^?.!]{8,}[?!]/.test(s) || /^(Imagine|Have you|Did you|Would you|Could|Can|Why|How|What|Most people|Scientists|Long ago)/i.test(s);
  const hasFirst = /\b(first|to start|to begin)\b/i.test(s);
  const hasSecond = /\b(second|next|also|in addition)\b/i.test(s);
  const hasThird = /\b(third|for example|finally|another|furthermore|in fact|meanwhile)\b/i.test(s);
  const sentenceCount = (s.match(/[.!?]+/g) || []).length;
  return { hasHook, hasFirst, hasSecond, hasThird, sentenceCount };
}

function avgSentenceLength(text) {
  const sentences = String(text || '')
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!sentences.length) return 0;
  const totalWords = sentences.reduce((acc, s) => acc + countWords(s), 0);
  return +(totalWords / sentences.length).toFixed(1);
}

function longWordRatio(text) {
  const words = String(text || '')
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z]/g, ''))
    .filter(Boolean);
  if (!words.length) return 0;
  const longWords = words.filter((w) => w.length >= 10).length;
  return +(longWords / words.length).toFixed(3);
}

function loadExisting100Titles() {
  const titles = [];
  for (const rel of ['src/data/knowledgeBitzFactsPart1.ts', 'src/data/knowledgeBitzFactsPart2.ts']) {
    if (!fs.existsSync(rel)) continue;
    const raw = fs.readFileSync(rel, 'utf8');
    const re = /title:\s*'([^']+)'/g;
    let m;
    while ((m = re.exec(raw))) {
      titles.push(m[1]);
    }
  }
  return titles;
}

const inputPath = process.argv[2] || 'server/data/raw_900_topics.json';
const outPrefix = process.argv[3] || 'temp_reports/kb_900_validation_before';

const topics = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const existing100 = loadExisting100Titles().map((t) => ({ title: t, norm: normalizeTitle(t), tokens: titleTokens(t) }));

const seenTitles = new Map();
const results = [];
let passed = 0;
let qfWrongCount = 0;
let lmWrongCount = 0;
let missingFields = 0;
let structureIssues = 0;
let dupeInternal = 0;
let dupeVsExisting = 0;
let typoFlags = 0;
let readabilityFlags = 0;
let missingReferences = 0;

for (const t of topics) {
  const issues = [];
  const warnings = [];
  const qfWords = countWords(t.quick_fact);
  const lmWords = countWords(t.learn_more);

  if (!t.title || !t.quick_fact || !t.learn_more || !t.category_id) {
    issues.push('MISSING_FIELDS');
    missingFields++;
  }
  if (qfWords !== 30) {
    issues.push(`QF_WORDS_${qfWords}`);
    qfWrongCount++;
  }
  if (lmWords !== 100) {
    issues.push(`LM_WORDS_${lmWords}`);
    lmWrongCount++;
  }
  if (t.title && !t.title.trim().endsWith('?')) {
    warnings.push('TITLE_NOT_QUESTION');
  }

  const dupAdj = [
    ...findRepeatedAdjacentWords(t.title),
    ...findRepeatedAdjacentWords(t.quick_fact),
    ...findRepeatedAdjacentWords(t.learn_more),
  ];
  if (dupAdj.length) {
    issues.push(`REPEATED_WORD(${dupAdj.join(',')})`);
    typoFlags++;
  }

  if (/\b[a-z]+\s{2,}[a-z]+\b/.test(t.quick_fact) || /\.\s+[a-z]/.test(t.learn_more) || /\ba\s+[aeiou][a-z]+\b/i.test(t.title)) {
    warnings.push('GRAMMAR_CHECK');
  }
  if (/[^.!?]\s*$/.test(String(t.quick_fact || '').trim()) || /[^.!?]\s*$/.test(String(t.learn_more || '').trim())) {
    issues.push('MISSING_FINAL_PUNCT');
    typoFlags++;
  }

  const struct = checkStructureMarkers(t.learn_more);
  if (!struct.hasHook || !struct.hasFirst || !struct.hasSecond || !struct.hasThird || struct.sentenceCount < 4) {
    warnings.push(`STRUCTURE(h=${+struct.hasHook},1=${+struct.hasFirst},2=${+struct.hasSecond},3=${+struct.hasThird},s=${struct.sentenceCount})`);
    structureIssues++;
  }

  const avgSL = avgSentenceLength(t.learn_more);
  const longR = longWordRatio(t.learn_more);
  if (avgSL > 20 || longR > 0.14) {
    warnings.push(`READABILITY(avgSL=${avgSL},longR=${longR})`);
    readabilityFlags++;
  }

  const normT = normalizeTitle(t.title);
  if (seenTitles.has(normT)) {
    issues.push(`DUPLICATE_INTERNAL(${seenTitles.get(normT)})`);
    dupeInternal++;
  } else {
    seenTitles.set(normT, t.id);
  }

  const tok = titleTokens(t.title);
  for (const ex of existing100) {
    if (normT === ex.norm || jaccard(tok, ex.tokens) >= 0.72) {
      warnings.push(`SIMILAR_TO_EXISTING("${ex.title}")`);
      dupeVsExisting++;
      break;
    }
  }

  if (!t.references || !Array.isArray(t.references) || t.references.length === 0) {
    warnings.push('NO_REFERENCES');
    missingReferences++;
  }

  if (issues.length === 0) passed++;

  results.push({
    id: t.id,
    category_id: t.category_id,
    title: t.title,
    qfWords,
    lmWords,
    avgSentenceLength: avgSL,
    longWordRatio: longR,
    issues,
    warnings,
  });
}

const summary = {
  input: inputPath,
  total: topics.length,
  passedExact: passed,
  failed: topics.length - passed,
  qfWrongCount,
  lmWrongCount,
  missingFields,
  typoFlags,
  structureIssues,
  readabilityFlags,
  dupeInternal,
  dupeVsExisting,
  missingReferences,
  categoryCounts: topics.reduce((acc, t) => {
    acc[t.category_id] = (acc[t.category_id] || 0) + 1;
    return acc;
  }, {}),
};

fs.mkdirSync(path.dirname(outPrefix), { recursive: true });
fs.writeFileSync(`${outPrefix}.json`, JSON.stringify({ summary, failedItems: results.filter((r) => r.issues.length > 0), results }, null, 2));

const mdLines = [
  `# Knowledge Bitz 900 Validation Report`,
  ``,
  `- **Source:** \`${inputPath}\``,
  `- **Total Topics:** ${summary.total}`,
  `- **Passed (no blocking issues):** ${summary.passedExact}`,
  `- **Failed (blocking issues):** ${summary.failed}`,
  `- **Quick Fact ≠ 30 words:** ${summary.qfWrongCount}`,
  `- **Learn More ≠ 100 words:** ${summary.lmWrongCount}`,
  `- **Missing fields:** ${summary.missingFields}`,
  `- **Typo / repeated-word / missing-punct flags:** ${summary.typoFlags}`,
  `- **Structure marker warnings:** ${summary.structureIssues}`,
  `- **Readability warnings (avgSL>20 or longWordRatio>0.14):** ${summary.readabilityFlags}`,
  `- **Internal duplicates:** ${summary.dupeInternal}`,
  `- **Similar to existing 100 topics:** ${summary.dupeVsExisting}`,
  `- **Missing references:** ${summary.missingReferences}`,
  ``,
  `## Category Counts`,
  ...Object.entries(summary.categoryCounts).map(([k, v]) => `- \`${k}\`: ${v}`),
  ``,
  `## Sample Blocking Issues (first 25)`,
  ...results
    .filter((r) => r.issues.length > 0)
    .slice(0, 25)
    .map((r) => `- **${r.id}** (${r.category_id}) — "${r.title}" — ${r.issues.join(', ')}`),
];
fs.writeFileSync(`${outPrefix}.md`, mdLines.join('\n'));
console.log(JSON.stringify(summary, null, 2));
