// ============================================================================
// Downloads & optimizes all 100 Knowledge Bitz fact thumbnails + 10 category
// thumbnails directly from Pixabay API into local WebP files served from
// Vercel's CDN (/public/assets/knowledge-bitz/thumbnails/<id>.webp).
// Eliminates expiring Pixabay /get/ URLs, hotlink blocks, and loading delay!
// ============================================================================

import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import sharp from 'sharp';

dotenv.config({ path: path.join(process.cwd(), '.env.local') });
dotenv.config();

const PIXABAY_API_KEY = (process.env.PIXABAY_API_KEY || '').trim();
if (!PIXABAY_API_KEY) {
  console.error('[ERROR] PIXABAY_API_KEY is not set in .env.local.');
  process.exit(1);
}

const OUT_DIR = path.join(process.cwd(), 'public', 'assets', 'knowledge-bitz', 'thumbnails');
const OUT_JSON = path.join(process.cwd(), 'src', 'data', 'knowledgeBitzThumbnails.json');
fs.mkdirSync(OUT_DIR, { recursive: true });

function extractEntriesFromTs(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const entries = [];
  const blockRegex = /\{\s*id:\s*'([^']+)'[\s\S]*?category_id:\s*'([^']+)'[\s\S]*?image_search_keywords:\s*'([^']+)'/g;
  let match;
  while ((match = blockRegex.exec(content)) !== null) {
    entries.push({
      id: match[1],
      category_id: match[2],
      keywords: match[3]
    });
  }
  return entries;
}

const CATEGORY_FALLBACK_QUERY = {
  'science-wonders': 'science laboratory blue',
  'nature-earth': 'earth nature landscape',
  'space-universe': 'galaxy stars space',
  'animal-kingdom': 'wildlife animal nature',
  'weird-history': 'ancient history ruins',
  'mysteries-unsolved': 'mystery fog ruins',
  'psychology-human-mind': 'human mind abstract light',
  'human-body': 'medical biology science',
  'technology-future': 'technology future blue',
  'life-lessons': 'inspiration sunrise books'
};

const BANNED_TAG_WORDS = ['logo', 'watermark', 'vector', 'clipart', 'icon', 'text', 'banner', 'template', 'mockup', 'isolated'];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPixabayHits(query, perPage = 15, attempt = 1) {
  const url = new URL('https://pixabay.com/api/');
  url.searchParams.set('key', PIXABAY_API_KEY);
  url.searchParams.set('q', query.slice(0, 95));
  url.searchParams.set('image_type', 'photo');
  url.searchParams.set('orientation', 'horizontal');
  url.searchParams.set('safesearch', 'true');
  url.searchParams.set('min_width', '640');
  url.searchParams.set('per_page', String(perPage));
  url.searchParams.set('order', 'popular');

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
  if (res.status === 429 && attempt <= 3) {
    const waitMs = attempt * 3000;
    console.warn(`  [429] Waiting ${waitMs}ms...`);
    await sleep(waitMs);
    return fetchPixabayHits(query, perPage, attempt + 1);
  }
  if (!res.ok) throw new Error(`Pixabay HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.hits) ? data.hits : [];
}

function pickBestHit(hits, usedIds) {
  const candidates = hits.filter((hit) => {
    if (!hit || !hit.webformatURL) return false;
    if (usedIds.has(hit.id)) return false;
    const w = hit.imageWidth || hit.webformatWidth || 0;
    const h = hit.imageHeight || hit.webformatHeight || 0;
    if (w <= h) return false;
    const tags = String(hit.tags || '').toLowerCase();
    if (BANNED_TAG_WORDS.some((bad) => tags.includes(bad))) return false;
    return true;
  });

  if (candidates.length === 0) {
    return hits.find((hit) => hit && hit.webformatURL && !usedIds.has(hit.id)) || null;
  }

  candidates.sort((a, b) => {
    const ratioA = (a.imageWidth || 16) / (a.imageHeight || 9);
    const ratioB = (b.imageWidth || 16) / (b.imageHeight || 9);
    const scoreA = (a.likes || 0) * 0.5 + (a.downloads || 0) * 0.002 - Math.abs(ratioA - 16 / 10) * 40;
    const scoreB = (b.likes || 0) * 0.5 + (b.downloads || 0) * 0.002 - Math.abs(ratioB - 16 / 10) * 40;
    return scoreB - scoreA;
  });

  return candidates[0];
}

async function downloadAsWebp(url, outPath) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'EdTechra-KnowledgeBitz/1.0' }
  });
  if (!res.ok) throw new Error(`Image download HTTP ${res.status}`);
  const raw = Buffer.from(await res.arrayBuffer());
  await sharp(raw)
    .resize(640, 400, { fit: 'cover', position: 'attention' })
    .webp({ quality: 76, effort: 4 })
    .toFile(outPath);
  return fs.statSync(outPath).size;
}

async function main() {
  const existing = fs.existsSync(OUT_JSON) ? JSON.parse(fs.readFileSync(OUT_JSON, 'utf8')) : {};
  const facts1 = extractEntriesFromTs(path.join(process.cwd(), 'src', 'data', 'knowledgeBitzFactsPart1.ts'));
  const facts2 = extractEntriesFromTs(path.join(process.cwd(), 'src', 'data', 'knowledgeBitzFactsPart2.ts'));
  const allFacts = [...facts1, ...facts2];

  const usedIds = new Set();
  const nextMap = { ...existing };
  let totalBytes = 0;
  let downloaded = 0;
  let failed = 0;

  console.log(`Downloading & compressing ${allFacts.length} unique 640x400 WebP thumbnails...`);

  for (let i = 0; i < allFacts.length; i++) {
    const entry = allFacts[i];
    const outPath = path.join(OUT_DIR, `${entry.id}.webp`);
    const localUrl = `/assets/knowledge-bitz/thumbnails/${entry.id}.webp`;

    // Skip if already downloaded and non-empty
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 2000) {
      totalBytes += fs.statSync(outPath).size;
      if (existing[entry.id]?.pixabay_id) usedIds.add(existing[entry.id].pixabay_id);
      nextMap[entry.id] = {
        ...existing[entry.id],
        url: localUrl,
        source: 'local-webp'
      };
      continue;
    }

    const terms = entry.keywords.split(/\s+/).filter(Boolean);
    const queries = [
      entry.keywords,
      terms.slice(0, 3).join(' '),
      terms.slice(0, 2).join(' '),
      CATEGORY_FALLBACK_QUERY[entry.category_id] || 'education science'
    ].filter((q, idx, arr) => q && arr.indexOf(q) === idx);

    let success = false;
    for (const q of queries) {
      try {
        const hits = await fetchPixabayHits(q, 15);
        const best = pickBestHit(hits, usedIds);
        if (best) {
          // webformatURL (640px) is fast and ideal for 640x400 card thumbnails
          const imgUrl = best.webformatURL || best.largeImageURL;
          const bytes = await downloadAsWebp(imgUrl, outPath);
          usedIds.add(best.id);
          totalBytes += bytes;
          downloaded++;
          nextMap[entry.id] = {
            url: localUrl,
            pixabay_id: best.id,
            tags: best.tags || '',
            photographer: best.user || '',
            source: 'local-webp'
          };
          console.log(`[${i + 1}/${allFacts.length}] ${entry.id} -> ${Math.round(bytes / 1024)}KB (#${best.id})`);
          success = true;
          break;
        }
        await sleep(150);
      } catch (err) {
        console.warn(`  [WARN] ${entry.id} "${q}": ${err.message}`);
      }
    }

    if (!success) {
      failed++;
      console.error(`[FAIL] ${entry.id}`);
    }

    // Respect Pixabay rate limit cleanly
    await sleep(650);
  }

  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      fs.writeFileSync(OUT_JSON, JSON.stringify(nextMap, null, 2));
      break;
    } catch (e) {
      console.warn(`[WARN] JSON write retry ${attempt}: ${e.message}`);
      await sleep(800 * attempt);
    }
  }
  console.log('\n=== DONE ===');
  console.log(`Downloaded: ${downloaded} | Failed: ${failed} | Total size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
