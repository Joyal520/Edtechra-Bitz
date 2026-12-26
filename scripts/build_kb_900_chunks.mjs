import fs from 'node:fs';
import path from 'node:path';

const IMPROVED_PATH = 'server/data/improved_900_topics.json';
const THUMB_MAP_PATH = 'server/data/kb_900_thumbnails_map.json';
const OUT_DIR = 'public/data/knowledge-bitz';
const BACKUP_DIR = 'server/data/backups';

const CATEGORIES = [
  'science-wonders',
  'nature-earth',
  'space-universe',
  'animal-kingdom',
  'weird-history',
  'mysteries-unsolved',
  'psychology-human-mind',
  'human-body',
  'technology-future',
  'life-lessons',
];

function backupIfExists(srcPath) {
  if (!fs.existsSync(srcPath)) return;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const base = path.basename(srcPath);
  fs.copyFileSync(srcPath, path.join(BACKUP_DIR, `${stamp}-${base}`));
}

function main() {
  if (!fs.existsSync(IMPROVED_PATH)) {
    console.error(`Missing ${IMPROVED_PATH}`);
    process.exit(1);
  }

  backupIfExists('src/data/knowledgeBitzThumbnails.json');
  backupIfExists('server/data/knowledge_bitz_cache.json');

  const topics = JSON.parse(fs.readFileSync(IMPROVED_PATH, 'utf8'));
  const thumbMap = fs.existsSync(THUMB_MAP_PATH)
    ? JSON.parse(fs.readFileSync(THUMB_MAP_PATH, 'utf8'))
    : {};

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const byCat = Object.fromEntries(CATEGORIES.map((c) => [c, []]));
  const manifest = [];

  for (const t of topics) {
    const thumb = thumbMap[t.id];
    const thumbUrl = thumb?.status === 'ready' && thumb.url ? thumb.url : '';

    const normalized = {
      id: t.id,
      number: t.number,
      category_id: t.category_id,
      title: t.title,
      quick_fact: t.quick_fact,
      learn_more: t.learn_more,
      image_search_keywords: t.image_search_keywords || '',
      thumbnail_url: thumbUrl,
      created_at: t.updated_at || new Date().toISOString(),
      references: Array.isArray(t.references) ? t.references : [],
      comprehension_question: t.comprehension_question || null,
      attribution: thumb?.attribution || undefined,
      pixabay_page_url: thumb?.pixabay_page_url || undefined,
      qa_note: t.qa_note || undefined,
    };

    if (!byCat[t.category_id]) byCat[t.category_id] = [];
    byCat[t.category_id].push(normalized);

    manifest.push({
      id: normalized.id,
      n: normalized.number,
      c: normalized.category_id,
      t: normalized.title,
      q: normalized.quick_fact,
      img: normalized.thumbnail_url,
    });
  }

  for (const [catId, list] of Object.entries(byCat)) {
    fs.writeFileSync(
      path.join(OUT_DIR, `${catId}.json`),
      JSON.stringify(list),
      'utf8'
    );
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify({
      version: 2,
      generated_at: new Date().toISOString(),
      total_new_topics: topics.length,
      categories: Object.fromEntries(Object.entries(byCat).map(([k, v]) => [k, v.length])),
      items: manifest,
    }),
    'utf8'
  );

  console.log(`Built ${CATEGORIES.length} category chunks + manifest.json (${topics.length} topics) in ${OUT_DIR}`);
}

main();
