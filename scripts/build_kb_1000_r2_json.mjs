import fs from 'node:fs';
import path from 'node:path';

const IMPROVED_900_PATH = 'server/data/improved_900_topics.json';
const THUMB_900_MAP_PATH = 'server/data/kb_900_thumbnails_map.json';
const THUMB_100_MAP_PATH = 'src/data/knowledgeBitzThumbnails.json';
const OUT_DIR = 'public/data/knowledge-bitz';

const CATEGORY_NAMES = {
  'science-wonders': 'Science Wonders',
  'nature-earth': 'Nature & Earth',
  'space-universe': 'Space & Universe',
  'animal-kingdom': 'Animal Kingdom',
  'weird-history': 'Weird History',
  'mysteries-unsolved': 'Mysteries & Unsolved',
  'psychology-human-mind': 'Psychology & Human Mind',
  'human-body': 'Human Body',
  'technology-future': 'Technology & Future',
  'life-lessons': 'Life Lessons',
};

function parseExisting100Facts() {
  const thumbMap = fs.existsSync(THUMB_100_MAP_PATH)
    ? JSON.parse(fs.readFileSync(THUMB_100_MAP_PATH, 'utf8'))
    : {};
  const facts = [];

  for (const rel of ['src/data/knowledgeBitzFactsPart1.ts', 'src/data/knowledgeBitzFactsPart2.ts']) {
    if (!fs.existsSync(rel)) continue;
    const raw = fs.readFileSync(rel, 'utf8');
    // Extract each object literal inside the array using bracket matching
    const blockRe = /\{\s*id:\s*'(kb-\d+)'([\s\S]*?)\n\s*\}/g;
    let m;
    while ((m = blockRe.exec(raw))) {
      const id = m[1];
      const body = m[2];
      const getStr = (key) => {
        const re = new RegExp(`${key}:\\s*'((?:\\\\'|[^'])*)'`);
        const gm = body.match(re);
        return gm ? gm[1].replace(/\\'/g, "'").replace(/\\n/g, '\n') : '';
      };
      const getNum = (key) => {
        const re = new RegExp(`${key}:\\s*(\\d+)`);
        const gm = body.match(re);
        return gm ? Number(gm[1]) : 0;
      };
      const getTemplate = (key) => {
        const re = new RegExp(`${key}:\\s*\`([\\s\\S]*?)\``);
        const gm = body.match(re);
        return gm ? gm[1].trim() : getStr(key);
      };

      const category_id = getStr('category_id');
      const thumb = thumbMap[id];
      facts.push({
        id,
        number: getNum('number'),
        category_id,
        category: CATEGORY_NAMES[category_id] || category_id,
        title: getStr('title'),
        quick_fact: getStr('quick_fact'),
        learn_more: getTemplate('learn_more'),
        image_search_keywords: getStr('image_search_keywords'),
        thumbnail_url: thumb?.url || '',
        image_url: thumb?.url || '',
        image_source: thumb?.source === 'local-webp' ? 'Pixabay (cached WebP)' : 'Pixabay',
        difficulty: 'A1-A2',
        created_at: getStr('created_at') || '2026-12-24T00:00:00.000Z',
        attribution: thumb?.photographer || undefined,
        pixabay_page_url: thumb?.pixabay_id ? `https://pixabay.com/photos/${thumb.pixabay_id}/` : undefined,
      });
    }
  }
  return facts;
}

function main() {
  const existing100 = parseExisting100Facts();
  console.log(`Parsed existing facts: ${existing100.length}`);

  const improved900 = fs.existsSync(IMPROVED_900_PATH)
    ? JSON.parse(fs.readFileSync(IMPROVED_900_PATH, 'utf8'))
    : [];
  const thumb900Map = fs.existsSync(THUMB_900_MAP_PATH)
    ? JSON.parse(fs.readFileSync(THUMB_900_MAP_PATH, 'utf8'))
    : {};
  console.log(`Loaded improved v2 facts: ${improved900.length}`);

  const byCat = Object.fromEntries(Object.keys(CATEGORY_NAMES).map((k) => [k, []]));
  const manifestItems = [];

  for (const f of existing100) {
    if (!byCat[f.category_id]) byCat[f.category_id] = [];
    byCat[f.category_id].push(f);
    manifestItems.push({
      id: f.id,
      n: f.number,
      c: f.category_id,
      t: f.title,
      q: f.quick_fact,
      img: f.thumbnail_url,
    });
  }

  for (const t of improved900) {
    const thumb = thumb900Map[t.id];
    const thumbUrl = thumb?.status === 'ready' && thumb.url ? thumb.url : '';
    const item = {
      id: t.id,
      number: t.number,
      category_id: t.category_id,
      category: CATEGORY_NAMES[t.category_id] || t.category_id,
      title: t.title,
      quick_fact: t.quick_fact,
      learn_more: t.learn_more,
      image_search_keywords: t.image_search_keywords || '',
      thumbnail_url: thumbUrl,
      image_url: thumbUrl,
      image_source: thumb?.status === 'ready' ? 'Pixabay' : 'pending',
      difficulty: 'A1-A2',
      created_at: t.updated_at || new Date().toISOString(),
      references: Array.isArray(t.references) ? t.references : [],
      comprehension_question: t.comprehension_question || null,
      attribution: thumb?.attribution || undefined,
      pixabay_page_url: thumb?.pixabay_page_url || undefined,
      qa_note: t.qa_note || undefined,
    };
    if (!byCat[item.category_id]) byCat[item.category_id] = [];
    byCat[item.category_id].push(item);
    manifestItems.push({
      id: item.id,
      n: item.number,
      c: item.category_id,
      t: item.title,
      q: item.quick_fact,
      img: item.thumbnail_url,
    });
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  let totalWritten = 0;
  const categoryTotals = {};
  for (const [catId, list] of Object.entries(byCat)) {
    list.sort((a, b) => a.number - b.number);
    const payload = {
      category_id: catId,
      category: CATEGORY_NAMES[catId] || catId,
      total: list.length,
      topics: list,
    };
    fs.writeFileSync(path.join(OUT_DIR, `${catId}.json`), JSON.stringify(payload), 'utf8');
    totalWritten += list.length;
    categoryTotals[catId] = list.length;
  }

  const manifest = {
    version: 2,
    generated_at: new Date().toISOString(),
    total_topics: totalWritten,
    categories: categoryTotals,
    items: manifestItems.sort((a, b) => a.n - b.n),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest), 'utf8');

  console.log(`\nBuilt 10 category JSON files + manifest.json (${totalWritten} total topics) in ${OUT_DIR}`);
  console.log(JSON.stringify(categoryTotals, null, 2));
}

main();
