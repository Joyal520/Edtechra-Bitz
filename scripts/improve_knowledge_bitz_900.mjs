import fs from 'node:fs';
import path from 'node:path';
import OpenAI from 'openai';

// Load .env.local without printing secrets
function loadEnvLocal() {
  const envPath = path.resolve('.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error('OPENAI_API_KEY not found in environment or .env.local');
  process.exit(1);
}

const openai = new OpenAI({ apiKey });

const MODEL = process.env.KB_IMPROVE_MODEL || 'gpt-4o-mini';
const RAW_PATH = 'server/data/raw_900_topics.json';
const OUT_PATH = 'server/data/improved_900_topics.json';

// Must match scripts/validate_knowledge_bitz_900.mjs exactly!
export function countWords(text) {
  if (!text || typeof text !== 'string') return 0;
  return text
    .replace(/[\u2014\u2013]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ''))
    .filter((t) => t.length > 0 && /[A-Za-z0-9]/.test(t)).length;
}

function findRepeatedAdjacentWords(text) {
  const words = String(text || '')
    .split(/\s+/)
    .map((w) => w.toLowerCase().replace(/[^a-z0-9']/g, ''))
    .filter(Boolean);
  const dupes = [];
  for (let i = 1; i < words.length; i++) {
    if (words[i] === words[i - 1] && words[i].length > 1) dupes.push(words[i]);
  }
  return dupes;
}

const CATEGORY_REFS = {
  'science-wonders': [
    { name: 'NIST (National Institute of Standards and Technology)', url: 'https://www.nist.gov' },
    { name: 'Royal Society — Science Topics', url: 'https://royalsociety.org' },
    { name: 'American Chemical Society', url: 'https://www.acs.org' },
    { name: 'Britannica Science', url: 'https://www.britannica.com/science' },
  ],
  'nature-earth': [
    { name: 'NOAA (National Oceanic and Atmospheric Administration)', url: 'https://www.noaa.gov' },
    { name: 'USGS (U.S. Geological Survey)', url: 'https://www.usgs.gov' },
    { name: 'National Geographic — Environment', url: 'https://www.nationalgeographic.com/environment' },
    { name: 'Smithsonian Ocean Portal', url: 'https://ocean.si.edu' },
  ],
  'space-universe': [
    { name: 'NASA Science', url: 'https://science.nasa.gov' },
    { name: 'European Space Agency (ESA)', url: 'https://www.esa.int' },
    { name: 'Britannica Space & Astronomy', url: 'https://www.britannica.com/science/astronomy' },
  ],
  'animal-kingdom': [
    { name: 'National Geographic Animals', url: 'https://www.nationalgeographic.com/animals' },
    { name: 'Smithsonian National Zoo', url: 'https://nationalzoo.si.edu' },
    { name: 'Britannica Animal Kingdom', url: 'https://www.britannica.com/animal' },
  ],
  'weird-history': [
    { name: 'Smithsonian History & Culture', url: 'https://www.smithsonianmag.com/history' },
    { name: 'Britannica History', url: 'https://www.britannica.com/history' },
    { name: 'World History Encyclopedia', url: 'https://www.worldhistory.org' },
  ],
  'mysteries-unsolved': [
    { name: 'Smithsonian Magazine', url: 'https://www.smithsonianmag.com' },
    { name: 'National Geographic History', url: 'https://www.nationalgeographic.com/history' },
    { name: 'Britannica Mysteries & History', url: 'https://www.britannica.com' },
  ],
  'psychology-human-mind': [
    { name: 'American Psychological Association (APA)', url: 'https://www.apa.org' },
    { name: 'National Institute of Mental Health', url: 'https://www.nimh.nih.gov' },
    { name: 'Britannica Psychology', url: 'https://www.britannica.com/science/psychology' },
  ],
  'human-body': [
    { name: 'National Health Service (NHS)', url: 'https://www.nhs.uk' },
    { name: 'MedlinePlus (NIH)', url: 'https://medlineplus.gov' },
    { name: 'Britannica Human Body', url: 'https://www.britannica.com/science/human-body' },
  ],
  'technology-future': [
    { name: 'IEEE Spectrum', url: 'https://spectrum.ieee.org' },
    { name: 'MIT Technology Review', url: 'https://www.technologyreview.com' },
    { name: 'NASA Technology', url: 'https://www.nasa.gov/technology' },
  ],
  'life-lessons': [
    { name: 'Harvard Health Publishing', url: 'https://www.health.harvard.edu' },
    { name: 'American Psychological Association (APA)', url: 'https://www.apa.org' },
    { name: 'Greater Good Science Center (UC Berkeley)', url: 'https://greatergood.berkeley.edu' },
  ],
};

function saveJsonWithRetry(filePath, data) {
  const json = JSON.stringify(data, null, 2);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      fs.writeFileSync(filePath, json, 'utf8');
      return;
    } catch (err) {
      if (attempt === 6) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200 * attempt);
    }
  }
}

function getIssues(item) {
  const issues = [];
  const qf = countWords(item.quick_fact);
  const lm = countWords(item.learn_more);
  if (qf !== 30) issues.push(`quick_fact has ${qf} words (must be EXACTLY 30)`);
  if (lm !== 100) issues.push(`learn_more has ${lm} words (must be EXACTLY 100)`);
  if (!item.title || !item.title.trim().endsWith('?')) issues.push('title must end with ?');
  if (/[^.!?]\s*$/.test(String(item.quick_fact || '').trim())) issues.push('quick_fact must end with punctuation');
  if (/[^.!?]\s*$/.test(String(item.learn_more || '').trim())) issues.push('learn_more must end with punctuation');
  const dupes = [
    ...findRepeatedAdjacentWords(item.title),
    ...findRepeatedAdjacentWords(item.quick_fact),
    ...findRepeatedAdjacentWords(item.learn_more),
  ];
  if (dupes.length) issues.push(`repeated adjacent word(s): ${dupes.join(', ')}`);
  return issues;
}

const SYSTEM_PROMPT = `You are a senior educational editor for EdTechra Knowledge Bitz (British English, CEFR A1-A2 learners, teenagers & adults).
For each input topic, return a JSON object: { "items": [ ... ] } with the exact same "id" values.

STRICT RULES FOR EACH ITEM:
1. "title": Rewrite as a clear, short, natural, curious A1-A2 question ending with "?". Not childish. Fix misleading titles.
2. "quick_fact": EXACTLY 30 words. Simple A1-A2 English, accurate, memorable, ends with a period. Count words carefully (whitespace-separated; contractions like "don't" = 1 word; avoid em-dashes).
3. "learn_more": EXACTLY 100 words. One natural, smooth speech passage (NO bullet points, NO labels like "HOOK:"). Follow this exact flow:
   - Hook: an engaging opening question or surprising statement.
   - First, ... (clear first idea in simple English)
   - Second, ... (clear second idea in simple English)
   - Third, ... (third idea, real-world example, or experiment)
   - Conclusion: one memorable closing sentence.
   Use British English spelling (colour, travelling, centre, practise). Fact-check carefully: never invent facts, clearly hedge uncertain claims (e.g. "scientists think", "some researchers believe"). Eliminate typos, repeated words, and generic filler.
4. "image_search_keywords": 3 to 5 concrete visual English words suitable for a Pixabay landscape photo search (no abstract concepts).
5. "comprehension_question": { "question": short A1-A2 question ending with "?", "options": [4 short options], "correctIndex": integer 0-3, "explanation": 1 short simple sentence }.
6. "qa_note": brief note only if you corrected a typo, misleading claim, or uncertainty (or "" if clean).

Do NOT include markdown fences. Output valid JSON only.`;

async function callImproveBatch(batch) {
  const payload = batch.map((t) => ({
    id: t.id,
    category_id: t.category_id,
    original_title: t.title,
    original_quick_fact: t.quick_fact,
    original_learn_more: t.learn_more,
  }));

  const resp = await openai.chat.completions.create({
    model: MODEL,
    temperature: 0.35,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Improve these ${batch.length} topics. Ensure quick_fact is EXACTLY 30 words and learn_more is EXACTLY 100 words.\n\n${JSON.stringify(payload)}` },
    ],
  });

  const parsed = JSON.parse(resp.choices[0].message.content || '{"items":[]}');
  return Array.isArray(parsed.items) ? parsed.items : [];
}

function splitSentences(text) {
  const s = String(text || '').trim();
  const parts = s.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [];
  return parts.map((p) => p.trim()).filter(Boolean);
}

async function adjustExactWords(text, targetWords, label, title) {
  let current = String(text || '').trim();
  for (let attempt = 1; attempt <= 6; attempt++) {
    const wc = countWords(current);
    const dupes = findRepeatedAdjacentWords(current);
    if (wc === targetWords && dupes.length === 0 && /[.!?]$/.test(current)) {
      return current;
    }

    const sents = splitSentences(current);
    const prefix = sents.length > 1 ? sents.slice(0, -1).join(' ') : '';
    const last = sents.length > 0 ? sents[sents.length - 1] : current;
    const prefixCount = prefix ? countWords(prefix) : 0;
    const neededLast = targetWords - prefixCount;

    if (neededLast < 4 && sents.length > 2) {
      // Combine last two sentences so target is comfortable
      const prefix2 = sents.slice(0, -2).join(' ');
      const last2 = sents.slice(-2).join(' ');
      const needed2 = targetWords - countWords(prefix2);
      const r = await rewriteSentenceToCount(prefix2, last2, needed2, label, title);
      current = prefix2 ? `${prefix2} ${r}`.trim() : r;
      continue;
    }

    if (neededLast > 28 && label === 'learn_more') {
      // Add one short new conclusion sentence first, keeping exact word math
      const r = await rewriteSentenceToCount(
        current,
        'This surprising fact reminds us how amazing our world truly is.',
        targetWords - wc,
        label,
        title
      );
      current = `${current} ${r}`.trim();
      continue;
    }

    const rewritten = await rewriteSentenceToCount(prefix, last, neededLast, label, title);
    current = prefix ? `${prefix} ${rewritten}`.trim() : rewritten;
  }
  return current;
}

async function rewriteSentenceToCount(prefix, sentence, exactCount, label, title) {
  const resp = await openai.chat.completions.create({
    model: MODEL,
    temperature: 0.25,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You rewrite a SINGLE sentence to have an EXACT word count (British English, simple A1-A2).
Provide 3 natural candidate sentences, each having EXACTLY the requested word count.
Word count rule: split on single spaces. Hyphenated words = 1 word. Contractions = 1 word. No em-dashes. No repeated adjacent words. End with a period.
Return JSON: { "candidates": ["...", "...", "..."] }`,
      },
      {
        role: 'user',
        content: `Topic: ${title}
Section: ${label}
Preceding text (do NOT repeat): ${prefix || '(none)'}
Sentence to rewrite: ${sentence}
EXACT word count required for the rewritten sentence: ${exactCount} words (current: ${countWords(sentence)} words).
Make each candidate flow naturally as the closing sentence and match the meaning.`,
      },
    ],
  });

  const data = JSON.parse(resp.choices[0].message.content || '{"candidates":[]}');
  const candidates = Array.isArray(data.candidates) ? data.candidates : [];
  for (const c of candidates) {
    const clean = String(c || '').replace(/\s+/g, ' ').trim();
    if (countWords(clean) === exactCount && findRepeatedAdjacentWords(clean).length === 0 && /[.!?]$/.test(clean)) {
      return clean;
    }
  }
  // Pick closest candidate to converge quickly on next iteration
  let best = sentence;
  let bestDiff = Math.abs(countWords(sentence) - exactCount);
  for (const c of candidates) {
    const clean = String(c || '').replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const diff = Math.abs(countWords(clean) - exactCount);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = clean;
    }
  }
  return best;
}

async function fixSingleItemWordCount(item, _orig) {
  if (!item.title.trim().endsWith('?')) {
    item.title = item.title.trim().replace(/[.!]+$/, '') + '?';
  }
  // Quick cleanup of simple adjacent duplicates if any
  item.title = item.title.replace(/\b([A-Za-z]{2,})\s+\1\b/gi, '$1');

  if (countWords(item.quick_fact) !== 30 || findRepeatedAdjacentWords(item.quick_fact).length > 0 || !/[.!?]$/.test(item.quick_fact.trim())) {
    item.quick_fact = await adjustExactWords(item.quick_fact, 30, 'quick_fact', item.title);
  }
  if (countWords(item.learn_more) !== 100 || findRepeatedAdjacentWords(item.learn_more).length > 0 || !/[.!?]$/.test(item.learn_more.trim())) {
    item.learn_more = await adjustExactWords(item.learn_more, 100, 'learn_more', item.title);
  }
  return item;
}

async function processBatch(batch, origById) {
  let improved = [];
  for (let retry = 0; retry < 3; retry++) {
    try {
      improved = await callImproveBatch(batch);
      break;
    } catch (err) {
      if (retry === 2) throw err;
      await new Promise((r) => setTimeout(r, 1500 * (retry + 1)));
    }
  }

  const out = [];
  const impMap = new Map(improved.map((x) => [x.id, x]));

  for (const raw of batch) {
    const got = impMap.get(raw.id) || {};
    const catRefs = CATEGORY_REFS[raw.category_id] || CATEGORY_REFS['science-wonders'];
    const refs = catRefs.slice(0, 2);

    const item = {
      id: raw.id,
      number: raw.number,
      raw_topic_number: raw.raw_topic_number,
      chapter_topic_number: raw.chapter_topic_number,
      category_id: raw.category_id,
      title: String(got.title || raw.title).trim(),
      quick_fact: String(got.quick_fact || raw.quick_fact).trim(),
      learn_more: String(got.learn_more || raw.learn_more).trim(),
      image_search_keywords: String(got.image_search_keywords || raw.title).trim(),
      references: refs,
      comprehension_question: got.comprehension_question && Array.isArray(got.comprehension_question.options) && got.comprehension_question.options.length === 4
        ? got.comprehension_question
        : null,
      qa_note: String(got.qa_note || '').trim(),
      updated_at: new Date().toISOString(),
    };

    if (getIssues(item).length > 0) {
      await fixSingleItemWordCount(item, origById.get(raw.id));
    }

    const finalIssues = getIssues(item);
    item.validation_passed = finalIssues.length === 0;
    if (finalIssues.length > 0) {
      item.validation_issues = finalIssues;
    }
    out.push(item);
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const batchArg = args.find((a) => a.startsWith('--batch='));
  const concArg = args.find((a) => a.startsWith('--concurrency='));
  const fixOnly = args.includes('--fix-only');

  const limit = limitArg ? parseInt(limitArg.split('=')[1], 10) : 900;
  const batchSize = batchArg ? parseInt(batchArg.split('=')[1], 10) : 5;
  const concurrency = concArg ? parseInt(concArg.split('=')[1], 10) : 4;

  const rawTopics = JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'));
  const origById = new Map(rawTopics.map((t) => [t.id, t]));

  let existing = [];
  if (fs.existsSync(OUT_PATH)) {
    try {
      existing = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
    } catch {
      existing = [];
    }
  }
  const doneMap = new Map(existing.map((x) => [x.id, x]));

  if (fixOnly) {
    const toFix = existing.filter((x) => getIssues(x).length > 0);
    console.log(`Fix-only mode: ${toFix.length} items need fixing`);
    for (let i = 0; i < toFix.length; i += concurrency) {
      const slice = toFix.slice(i, i + concurrency);
      await Promise.all(slice.map(async (item) => {
        await fixSingleItemWordCount(item, origById.get(item.id));
        const iss = getIssues(item);
        item.validation_passed = iss.length === 0;
        if (iss.length) item.validation_issues = iss;
        else delete item.validation_issues;
        doneMap.set(item.id, item);
      }));
      saveJsonWithRetry(OUT_PATH, rawTopics.filter((r) => doneMap.has(r.id)).map((r) => doneMap.get(r.id)));
      console.log(`Fixed ${Math.min(i + concurrency, toFix.length)}/${toFix.length}`);
    }
    const finalArr = Array.from(doneMap.values());
    const passed = finalArr.filter((x) => x.validation_passed).length;
    console.log(`Fix-only complete. Passed: ${passed}/${finalArr.length}`);
    return;
  }

  const target = rawTopics.slice(0, limit).filter((t) => !doneMap.has(t.id));
  console.log(`Total raw: ${rawTopics.length}, already done: ${doneMap.size}, remaining in run: ${target.length}`);

  const batches = [];
  for (let i = 0; i < target.length; i += batchSize) {
    batches.push(target.slice(i, i + batchSize));
  }

  let completedBatches = 0;
  let passedCount = Array.from(doneMap.values()).filter((x) => x.validation_passed).length;

  for (let i = 0; i < batches.length; i += concurrency) {
    const wave = batches.slice(i, i + concurrency);
    const waveResults = await Promise.all(wave.map((b) => processBatch(b, origById)));
    for (const batchItems of waveResults) {
      for (const item of batchItems) {
        doneMap.set(item.id, item);
        if (item.validation_passed) passedCount++;
      }
      completedBatches++;
    }
    const ordered = rawTopics.filter((r) => doneMap.has(r.id)).map((r) => doneMap.get(r.id));
    saveJsonWithRetry(OUT_PATH, ordered);
    console.log(
      `Wave done: ${completedBatches}/${batches.length} batches | total saved: ${ordered.length} | exact-pass: ${passedCount}/${ordered.length}`
    );
  }

  const finalOrdered = rawTopics.filter((r) => doneMap.has(r.id)).map((r) => doneMap.get(r.id));
  const finalPassed = finalOrdered.filter((x) => getIssues(x).length === 0).length;
  console.log(`DONE! Saved ${finalOrdered.length} topics to ${OUT_PATH}. Exact pass: ${finalPassed}/${finalOrdered.length}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
