import fs from 'node:fs';
import path from 'node:path';
import OpenAI from 'openai';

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
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = 'gpt-4o';
const DATA_PATH = 'server/data/improved_900_topics.json';

function countWords(text) {
  if (!text || typeof text !== 'string') return 0;
  return text
    .replace(/[\u2014\u2013]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ''))
    .filter((t) => t.length > 0 && /[A-Za-z0-9]/.test(t)).length;
}

function findDupes(text) {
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

function splitSentences(text) {
  const s = String(text || '').trim();
  const parts = s.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [];
  return parts.map((p) => p.trim()).filter(Boolean);
}

async function exactFixField(text, targetWords, label, title) {
  let cur = String(text || '').trim();
  // Clean accidental immediate duplicate words first
  cur = cur.replace(/\b([A-Za-z]{2,})\s+\1\b/gi, '$1');

  for (let attempt = 1; attempt <= 4; attempt++) {
    const wc = countWords(cur);
    const dupes = findDupes(cur);
    if (wc === targetWords && dupes.length === 0 && /[.!?]$/.test(cur)) return cur;

    const sents = splitSentences(cur);
    const prefix = sents.length > 1 ? sents.slice(0, -1).join(' ') : '';
    const last = sents.length > 0 ? sents[sents.length - 1] : cur;
    const needed = targetWords - (prefix ? countWords(prefix) : 0);

    const resp = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Rewrite ONLY the given sentence so it contains EXACTLY ${needed} words (British English, A1-A2).
Give 5 natural candidate sentences, EVERY ONE with EXACTLY ${needed} whitespace-separated words. No em-dashes, no hyphenated words, no contractions, no repeated adjacent words, end with a period.
Return JSON: { "candidates": ["...", "...", "...", "...", "..."] }`,
        },
        {
          role: 'user',
          content: `Topic: ${title}
Section: ${label}
Preceding text: ${prefix || '(none)'}
Original sentence (${countWords(last)} words): ${last}
Target: EXACTLY ${needed} words.`,
        },
      ],
    });

    const data = JSON.parse(resp.choices[0].message.content || '{"candidates":[]}');
    const cands = Array.isArray(data.candidates) ? data.candidates : [];
    for (const c of cands) {
      const clean = String(c || '').replace(/\s+/g, ' ').trim();
      if (countWords(clean) === needed && findDupes(clean).length === 0 && /[.!?]$/.test(clean)) {
        return prefix ? `${prefix} ${clean}`.trim() : clean;
      }
    }
    if (cands[0]) {
      const clean = String(cands[0]).replace(/\s+/g, ' ').trim();
      cur = prefix ? `${prefix} ${clean}`.trim() : clean;
    }
  }
  return cur;
}

function getIssues(item) {
  const iss = [];
  const qf = countWords(item.quick_fact);
  const lm = countWords(item.learn_more);
  if (qf !== 30) iss.push(`quick_fact has ${qf} words (must be EXACTLY 30)`);
  if (lm !== 100) iss.push(`learn_more has ${lm} words (must be EXACTLY 100)`);
  if (!item.title.trim().endsWith('?')) iss.push('title must end with ?');
  if (!/[.!?]$/.test(item.quick_fact.trim())) iss.push('quick_fact missing final punct');
  if (!/[.!?]$/.test(item.learn_more.trim())) iss.push('learn_more missing final punct');
  const dupes = [...findDupes(item.title), ...findDupes(item.quick_fact), ...findDupes(item.learn_more)];
  if (dupes.length) iss.push(`repeated adjacent word(s): ${dupes.join(', ')}`);
  return iss;
}

async function main() {
  const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const toFix = data.filter((x) => getIssues(x).length > 0);
  console.log(`Fixing ${toFix.length} remaining items using ${MODEL}...`);

  const CONC = 10;
  for (let i = 0; i < toFix.length; i += CONC) {
    const slice = toFix.slice(i, i + CONC);
    await Promise.all(
      slice.map(async (item) => {
        item.title = item.title.replace(/\b([A-Za-z]{2,})\s+\1\b/gi, '$1').trim();
        if (countWords(item.quick_fact) !== 30 || findDupes(item.quick_fact).length > 0) {
          item.quick_fact = await exactFixField(item.quick_fact, 30, 'quick_fact', item.title);
        }
        if (countWords(item.learn_more) !== 100 || findDupes(item.learn_more).length > 0) {
          item.learn_more = await exactFixField(item.learn_more, 100, 'learn_more', item.title);
        }
        const iss = getIssues(item);
        item.validation_passed = iss.length === 0;
        if (iss.length) item.validation_issues = iss;
        else delete item.validation_issues;
      })
    );
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
    console.log(`Progress: ${Math.min(i + CONC, toFix.length)}/${toFix.length}`);
  }

  const finalPassed = data.filter((x) => getIssues(x).length === 0).length;
  console.log(`DONE! Exact pass: ${finalPassed}/${data.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
