// ============================================================================
// One-time Pixabay Landscape Thumbnail Populator for EdTechra Knowledge Bitz
// Strictly Server/CLI-side: Reads PIXABAY_API_KEY from .env.local (never exposed)
// Usage: node scripts/populate_knowledge_bitz_images.mjs [--refresh]
// ============================================================================

import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(process.cwd(), '.env.local') });
dotenv.config();

const PIXABAY_API_KEY = (process.env.PIXABAY_API_KEY || '').trim();
if (!PIXABAY_API_KEY) {
  console.error('[ERROR] PIXABAY_API_KEY is not set in .env.local or environment.');
  process.exit(1);
}

const FORCE_REFRESH = process.argv.includes('--refresh');
const OUT_FRONTEND = path.join(process.cwd(), 'src', 'data', 'knowledgeBitzThumbnails.json');
const OUT_SERVER = path.join(process.cwd(), 'server', 'data', 'knowledge_bitz_100_thumbnails.json');

// Parse IDs + image_search_keywords + category_id directly from the TS source files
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

function extractCategoriesFromTs(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const start = content.indexOf('const RAW_CATEGORIES');
  const end = content.indexOf('export const KNOWLEDGE_BITZ_CATEGORIES');
  if (start === -1 || end === -1) return [];
  const slice = content.slice(start, end);
  const categories = [];
  const blockRegex = /id:\s*'([^']+)'[\s\S]*?image_search_keywords:\s*'([^']+)'[\s\S]*?fallback_thumbnail_url:\s*'([^']+)'/g;
  let match;
  while ((match = blockRegex.exec(slice)) !== null) {
    categories.push({
      id: `cat-${match[1]}`,
      category_id: match[1],
      keywords: match[2],
      fallback: match[3]
    });
  }
  return categories;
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

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' }
  });

  if (res.status === 429 && attempt <= 3) {
    const waitMs = attempt * 2500;
    console.warn(`  [Rate limit 429] Waiting ${waitMs}ms before retry #${attempt}...`);
    await sleep(waitMs);
    return fetchPixabayHits(query, perPage, attempt + 1);
  }

  if (!res.ok) {
    throw new Error(`Pixabay HTTP ${res.status}`);
  }

  const data = await res.json();
  return Array.isArray(data.hits) ? data.hits : [];
}

function pickBestLandscapeHit(hits, usedIds) {
  const candidates = hits.filter((hit) => {
    if (!hit || !hit.webformatURL) return false;
    if (usedIds.has(hit.id)) return false;
    const w = hit.imageWidth || hit.webformatWidth || 0;
    const h = hit.imageHeight || hit.webformatHeight || 0;
    if (w <= h) return false; // landscape preferred
    const tags = String(hit.tags || '').toLowerCase();
    if (BANNED_TAG_WORDS.some((bad) => tags.includes(bad))) return false;
    return true;
  });

  if (candidates.length === 0) {
    // Allow non-banned unused hit even if square-ish
    return hits.find((hit) => hit && hit.webformatURL && !usedIds.has(hit.id)) || null;
  }

  candidates.sort((a, b) => {
    const ratioA = (a.imageWidth || 16) / (a.imageHeight || 9);
    const ratioB = (b.imageWidth || 16) / (b.imageHeight || 9);
    const idealDistA = Math.abs(ratioA - 16 / 9);
    const idealDistB = Math.abs(ratioB - 16 / 9);
    const scoreA = (a.likes || 0) * 0.5 + (a.downloads || 0) * 0.002 - idealDistA * 40;
    const scoreB = (b.likes || 0) * 0.5 + (b.downloads || 0) * 0.002 - idealDistB * 40;
    return scoreB - scoreA;
  });

  return candidates[0];
}

async function resolveImageForEntry(entry, usedIds) {
  // Build fallback query cascade: full keywords -> shorter keywords -> category default
  const terms = entry.keywords.split(/\s+/).filter(Boolean);
  const queries = [
    entry.keywords,
    terms.slice(0, 3).join(' '),
    terms.slice(0, 2).join(' '),
    CATEGORY_FALLBACK_QUERY[entry.category_id] || 'education science'
  ].filter((q, idx, arr) => q && arr.indexOf(q) === idx);

  for (const q of queries) {
    try {
      const hits = await fetchPixabayHits(q, 15);
      const best = pickBestLandscapeHit(hits, usedIds);
      if (best) {
        usedIds.add(best.id);
        // Prefer largeImageURL (1280px wide) or webformatURL (640px wide)
        return {
          url: best.largeImageURL || best.webformatURL,
          pixabay_id: best.id,
          tags: best.tags || '',
          photographer: best.user || '',
          source: 'pixabay'
        };
      }
      await sleep(180);
    } catch (err) {
      console.warn(`  [WARN] Query "${q}" failed for ${entry.id}: ${err.message}`);
    }
  }

  return {
    url: entry.fallback || '/images/classroom/covers/general.jpg',
    source: 'fallback'
  };
}

async function main() {
  const existing =
    !FORCE_REFRESH && fs.existsSync(OUT_FRONTEND)
      ? JSON.parse(fs.readFileSync(OUT_FRONTEND, 'utf8'))
      : {};

  const categories = extractCategoriesFromTs(
    path.join(process.cwd(), 'src', 'data', 'knowledgeBitzCollection.ts')
  );
  const facts1 = extractEntriesFromTs(
    path.join(process.cwd(), 'src', 'data', 'knowledgeBitzFactsPart1.ts')
  );
  const facts2 = extractEntriesFromTs(
    path.join(process.cwd(), 'src', 'data', 'knowledgeBitzFactsPart2.ts')
  );

  const allEntries = [...categories, ...facts1, ...facts2];
  console.log(`Found ${categories.length} categories + ${facts1.length + facts2.length} facts = ${allEntries.length} total entries.`);

  const usedIds = new Set();
  for (const val of Object.values(existing)) {
    if (val && val.pixabay_id) usedIds.add(val.pixabay_id);
  }

  const results = { ...existing };
  let fetchedCount = 0;
  let skippedCount = 0;
  let fallbackCount = 0;

  for (let i = 0; i < allEntries.length; i++) {
    const entry = allEntries[i];
    if (!FORCE_REFRESH && results[entry.id] && results[entry.id].source === 'pixabay' && results[entry.id].url) {
      skippedCount++;
      continue;
    }

    process.stdout.write(`[${i + 1}/${allEntries.length}] Fetching ${entry.id} ("${entry.keywords}")... `);
    const img = await resolveImageForEntry(entry, usedIds);
    results[entry.id] = img;
    if (img.source === 'pixabay') {
      fetchedCount++;
      console.log(`OK (#${img.pixabay_id})`);
    } else {
      fallbackCount++;
      console.log(`FALLBACK (${img.url})`);
    }

    // Periodically persist progress so interruptions never lose work
    if ((i + 1) % 10 === 0) {
      fs.writeFileSync(OUT_FRONTEND, JSON.stringify(results, null, 2));
      fs.writeFileSync(OUT_SERVER, JSON.stringify(results, null, 2));
    }

    // Gentle pacing (~3-4 req/s well under Pixabay's 100 req/60s limit)
    await sleep(680);
  }

  fs.mkdirSync(path.dirname(OUT_SERVER), { recursive: true });
  fs.writeFileSync(OUT_FRONTEND, JSON.stringify(results, null, 2));
  fs.writeFileSync(OUT_SERVER, JSON.stringify(results, null, 2));

  const totalPixabay = Object.values(results).filter((v) => v && v.source === 'pixabay').length;
  const uniqueIds = new Set(Object.values(results).map((v) => v && v.pixabay_id).filter(Boolean)).size;

  console.log('\n=== DONE ===');
  console.log(`Total entries stored: ${Object.keys(results).length}`);
  console.log(`Fetched now: ${fetchedCount} | Skipped (cached): ${skippedCount} | Fallback: ${fallbackCount}`);
  console.log(`Pixabay images: ${totalPixabay} | Unique Pixabay IDs: ${uniqueIds}`);
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
