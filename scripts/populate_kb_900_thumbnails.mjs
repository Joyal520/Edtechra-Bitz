import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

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

const PIXABAY_KEY = process.env.PIXABAY_API_KEY;
if (!PIXABAY_KEY) {
  console.error('PIXABAY_API_KEY missing in .env.local');
  process.exit(1);
}

const IMPROVED_PATH = 'server/data/improved_900_topics.json';
const RAW_PATH = 'server/data/raw_900_topics.json';
const MAP_PATH = 'server/data/kb_900_thumbnails_map.json';
const OUT_DIR = 'public/assets/knowledge-bitz/thumbnails-v2';

// Also reserve existing 100 Pixabay IDs so we don't duplicate them
function loadExistingPixabayIds() {
  const used = new Set();
  const p = 'src/data/knowledgeBitzThumbnails.json';
  if (fs.existsSync(p)) {
    try {
      const m = JSON.parse(fs.readFileSync(p, 'utf8'));
      for (const entry of Object.values(m)) {
        if (entry?.pixabay_id) used.add(Number(entry.pixabay_id));
      }
    } catch { /* ignore */ }
  }
  return used;
}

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

// Simple rate limiter: Pixabay free tier allows 100 requests per 60 seconds
const reqTimes = [];
async function waitForRateLimit() {
  const now = Date.now();
  while (reqTimes.length > 0 && now - reqTimes[0] > 60500) {
    reqTimes.shift();
  }
  if (reqTimes.length >= 90) {
    const waitMs = 60500 - (now - reqTimes[0]) + 250;
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
  reqTimes.push(Date.now());
}

function buildQueries(topic) {
  const queries = [];
  const rawKw = String(topic.image_search_keywords || '')
    .replace(/,/g, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (rawKw) {
    queries.push(rawKw.split(' ').slice(0, 4).join(' '));
    const shorter = rawKw.split(' ').slice(0, 2).join(' ');
    if (shorter && shorter !== queries[0]) queries.push(shorter);
  }
  const stop = new Set([
    'why', 'do', 'does', 'did', 'can', 'could', 'is', 'are', 'was', 'were',
    'what', 'how', 'when', 'where', 'who', 'which', 'the', 'a', 'an', 'in',
    'on', 'at', 'of', 'to', 'for', 'with', 'from', 'by', 'and', 'or', 'if',
    'you', 'your', 'our', 'we', 'it', 'its', 'some', 'really', 'sometimes',
    'ever', 'even', 'most', 'more', 'less', 'than', 'very', 'many', 'much',
    'still', 'always', 'never', 'actually', 'happen', 'happens', 'make', 'makes'
  ]);
  const titleWords = String(topic.title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w))
    .slice(0, 3);
  if (titleWords.length >= 2) {
    const q = titleWords.join(' ');
    if (!queries.includes(q)) queries.push(q);
  }
  return queries;
}

const BAD_TAG_RE = /\b(logo|icon|watermark|vector\s*icon|silhouette|clipart|template|banner|frame|background\s*text|alphabet|number)\b/i;

async function searchPixabay(query, usedIds) {
  await waitForRateLimit();
  const url = new URL('https://pixabay.com/api/');
  url.searchParams.set('key', PIXABAY_KEY);
  url.searchParams.set('q', query.slice(0, 95));
  url.searchParams.set('image_type', 'photo');
  url.searchParams.set('orientation', 'horizontal');
  url.searchParams.set('safesearch', 'true');
  url.searchParams.set('per_page', '15');
  url.searchParams.set('min_width', '640');

  const res = await fetch(url);
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 15000));
    return null;
  }
  if (!res.ok) return null;
  const data = await res.json();
  const hits = Array.isArray(data.hits) ? data.hits : [];

  for (const h of hits) {
    if (!h?.id || usedIds.has(Number(h.id))) continue;
    if (BAD_TAG_RE.test(String(h.tags || ''))) continue;
    const w = Number(h.imageWidth || h.webformatWidth || 0);
    const ht = Number(h.imageHeight || h.webformatHeight || 1);
    if (w < ht * 1.15) continue; // prefer landscape
    return h;
  }
  return null;
}

async function downloadAsWebp(imageUrl, outPath) {
  const res = await fetch(imageUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf)
    .resize(640, 360, { fit: 'cover', position: 'center' })
    .webp({ quality: 76 })
    .toFile(outPath);
}

async function main() {
  const args = process.argv.slice(2);
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const limit = limitArg ? parseInt(limitArg.split('=')[1], 10) : 900;
  const noDownload = args.includes('--map-only');

  const sourcePath = fs.existsSync(IMPROVED_PATH) ? IMPROVED_PATH : RAW_PATH;
  const topics = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));

  fs.mkdirSync(OUT_DIR, { recursive: true });
  let map = {};
  if (fs.existsSync(MAP_PATH)) {
    try {
      map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));
    } catch {
      map = {};
    }
  }

  const usedIds = loadExistingPixabayIds();
  for (const entry of Object.values(map)) {
    if (entry?.pixabay_id) usedIds.add(Number(entry.pixabay_id));
  }

  const target = topics.slice(0, limit).filter((t) => !map[t.id] || map[t.id].status === 'retry');
  console.log(`Pixabay pipeline: source=${sourcePath}, existing_mapped=${Object.keys(map).length}, to_fetch=${target.length}`);

  let readyCount = Object.values(map).filter((e) => e.status === 'ready').length;
  let manualCount = Object.values(map).filter((e) => e.status === 'manual_review').length;

  for (let i = 0; i < target.length; i++) {
    const topic = target[i];
    const queries = buildQueries(topic);
    let chosen = null;
    let matchedQuery = '';

    for (const q of queries) {
      const hit = await searchPixabay(q, usedIds);
      if (hit) {
        chosen = hit;
        matchedQuery = q;
        break;
      }
    }

    if (!chosen) {
      map[topic.id] = {
        topic_id: topic.id,
        status: 'manual_review',
        queries_tried: queries,
        url: '',
        source: 'pixabay',
      };
      manualCount++;
    } else {
      usedIds.add(Number(chosen.id));
      const localRel = `/assets/knowledge-bitz/thumbnails-v2/${topic.id}.webp`;
      const localFull = path.join(OUT_DIR, `${topic.id}.webp`);
      const downloadUrl = chosen.webformatURL || chosen.largeImageURL;

      if (!noDownload) {
        try {
          await downloadAsWebp(downloadUrl, localFull);
        } catch (err) {
          console.warn(`Download failed for ${topic.id}: ${err.message}`);
          map[topic.id] = {
            topic_id: topic.id,
            status: 'manual_review',
            pixabay_id: Number(chosen.id),
            pixabay_page_url: chosen.pageURL,
            reason: `download_failed: ${err.message}`,
            url: '',
            source: 'pixabay',
          };
          manualCount++;
          continue;
        }
      }

      map[topic.id] = {
        topic_id: topic.id,
        status: 'ready',
        url: localRel,
        pixabay_id: Number(chosen.id),
        pixabay_page_url: chosen.pageURL,
        attribution: chosen.user || 'Pixabay',
        tags: chosen.tags || '',
        width: noDownload ? Number(chosen.imageWidth || chosen.webformatWidth || 640) : 640,
        height: noDownload ? Number(chosen.imageHeight || chosen.webformatHeight || 360) : 360,
        query: matchedQuery,
        source: 'local-webp',
      };
      readyCount++;
    }

    if ((i + 1) % 25 === 0 || i === target.length - 1) {
      saveJsonWithRetry(MAP_PATH, map);
      console.log(`Progress: ${i + 1}/${target.length} | ready=${readyCount} | manual_review=${manualCount}`);
    }
  }

  saveJsonWithRetry(MAP_PATH, map);
  console.log(`DONE! Mapped ${Object.keys(map).length} topics (ready=${readyCount}, manual_review=${manualCount}) -> ${MAP_PATH}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
