// ============================================================================
// Extracts every component from the EdTechra Knowledge Bitz PNG asset sheet
// into organized transparent PNG files under /public/assets/knowledge-bitz/.
// Preserves original proportions, alpha transparency, and visual quality.
// ============================================================================

import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const SRC =
  process.argv[2] ||
  'C:/Users/hecsb/.gemini/antigravity/brain/95bdf47e-4802-41bd-a749-ce722d48e2ff/.user_uploaded/media_1798130968186_a56e074e.png';

const OUT_ROOT = path.join(process.cwd(), 'public', 'assets', 'knowledge-bitz');
const DIRS = {
  hero: path.join(OUT_ROOT, 'hero'),
  badges: path.join(OUT_ROOT, 'badges'),
  categories: path.join(OUT_ROOT, 'categories'),
  categoryIcons: path.join(OUT_ROOT, 'categories', 'icons'),
  ui: path.join(OUT_ROOT, 'ui')
};

Object.values(DIRS).forEach((d) => fs.mkdirSync(d, { recursive: true }));

function findAlphaBounds(data, imgW, x0, y0, x1, y1, threshold = 15) {
  let minX = x1, maxX = x0, minY = y1, maxY = y0;
  let found = false;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (data[(y * imgW + x) * 4 + 3] > threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  if (!found) return null;
  return {
    left: minX,
    top: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1
  };
}

// Flood-fill remove uniform dark-navy tile background from a cropped category icon
async function removeDarkTileBgAndExport(srcBuffer, outPath, tolerance = 48) {
  const { data, info } = await sharp(srcBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;

  // Sample average dark navy color from top-left, top-right, bottom-left, bottom-right
  const samples = [
    [4, 4],
    [w - 5, 4],
    [4, Math.min(12, h - 1)],
    [w - 5, Math.min(12, h - 1)]
  ];
  let sumR = 0, sumG = 0, sumB = 0, cnt = 0;
  for (const [sx, sy] of samples) {
    const i = (sy * w + sx) * 4;
    if (data[i + 3] > 200) {
      sumR += data[i];
      sumG += data[i + 1];
      sumB += data[i + 2];
      cnt++;
    }
  }
  const bgR = cnt ? sumR / cnt : 10;
  const bgG = cnt ? sumG / cnt : 36;
  const bgB = cnt ? sumB / cnt : 68;

  const isBg = (idx) => {
    const a = data[idx + 3];
    if (a < 30) return true;
    const dr = data[idx] - bgR;
    const dg = data[idx + 1] - bgG;
    const db = data[idx + 2] - bgB;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    // Keep bright highlights, only flood-remove pixels close to the dark navy background
    return dist <= tolerance;
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h * 2);
  let head = 0, tail = 0;

  const push = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    const idx = p * 4;
    if (isBg(idx)) {
      visited[p] = 1;
      queue[tail++] = x;
      queue[tail++] = y;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const x = queue[head++];
    const y = queue[head++];
    const idx = (y * w + x) * 4;
    data[idx + 3] = 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // Soft feather 1px edge next to transparent background for clean compositing
  const out = Buffer.from(data);

  // Remove tiny stray disconnected background islands (keep components >= 3% of largest)
  const compIds = new Int32Array(w * h);
  const compSizes = [0];
  let nextComp = 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (compIds[p] !== 0 || out[p * 4 + 3] < 40) continue;
      const cid = nextComp++;
      let size = 0;
      let qh = 0, qt = 0;
      queue[qt++] = x;
      queue[qt++] = y;
      compIds[p] = cid;
      while (qh < qt) {
        const cx = queue[qh++];
        const cy = queue[qh++];
        size++;
        const neighbors = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1]
        ];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const np = ny * w + nx;
          if (compIds[np] === 0 && out[np * 4 + 3] >= 40) {
            compIds[np] = cid;
            queue[qt++] = nx;
            queue[qt++] = ny;
          }
        }
      }
      compSizes.push(size);
    }
  }
  const maxSize = Math.max(1, ...compSizes);
  for (let p = 0; p < w * h; p++) {
    const cid = compIds[p];
    if (cid > 0 && compSizes[cid] < maxSize * 0.04) {
      out[p * 4 + 3] = 0;
    }
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (out[idx + 3] > 0) {
        const neighborsTransparent =
          (out[((y - 1) * w + x) * 4 + 3] === 0 ? 1 : 0) +
          (out[((y + 1) * w + x) * 4 + 3] === 0 ? 1 : 0) +
          (out[(y * w + (x - 1)) * 4 + 3] === 0 ? 1 : 0) +
          (out[(y * w + (x + 1)) * 4 + 3] === 0 ? 1 : 0);
        if (neighborsTransparent >= 2) {
          out[idx + 3] = Math.round(out[idx + 3] * 0.55);
        }
      }
    }
  }

  // Trim tight to visible pixels
  const bounds = findAlphaBounds(out, w, 0, 0, w - 1, h - 1, 20);
  const rawImg = sharp(out, { raw: { width: w, height: h, channels: 4 } });
  if (bounds) {
    const pad = 4;
    const left = Math.max(0, bounds.left - pad);
    const top = Math.max(0, bounds.top - pad);
    const width = Math.min(w - left, bounds.width + pad * 2);
    const height = Math.min(h - top, bounds.height + pad * 2);
    await rawImg.extract({ left, top, width, height }).png({ compressionLevel: 9 }).toFile(outPath);
  } else {
    await rawImg.png({ compressionLevel: 9 }).toFile(outPath);
  }
}

async function saveCrop(rawSrcData, imgW, imgH, box, outPath) {
  const b = findAlphaBounds(rawSrcData, imgW, box.x0, box.y0, box.x1, box.y1, 12);
  if (!b) throw new Error(`Empty region for ${outPath}`);
  await sharp(SRC)
    .extract(b)
    .png({ compressionLevel: 9 })
    .toFile(outPath);
  console.log(`  saved ${path.relative(process.cwd(), outPath)} (${b.width}x${b.height})`);
  return b;
}

async function main() {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  console.log(`Source sheet: ${w}x${h}`);

  // 1. HERO BANNER + right-side ILLUSTRATION ONLY (for HTML/CSS hero rebuild)
  console.log('\n[Hero]');
  const heroBox = await saveCrop(
    data, w, h,
    { x0: 18, y0: 10, x1: 1660, y1: 278 },
    path.join(DIRS.hero, 'hero-banner.png')
  );

  // Extract right-side hero collage (Colosseum, rocket, books, Earth globe, DNA, whale, mountains)
  // Softly fade left edge to transparent so it blends seamlessly into any CSS dark-navy hero banner
  const illLeft = heroBox.left + Math.round(heroBox.width * 0.42);
  const illWidth = heroBox.width - Math.round(heroBox.width * 0.42);
  const illRaw = await sharp(SRC)
    .extract({ left: illLeft, top: heroBox.top, width: illWidth, height: heroBox.height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const fadePx = Math.round(illRaw.info.width * 0.14);
  for (let y = 0; y < illRaw.info.height; y++) {
    for (let x = 0; x < fadePx; x++) {
      const i = (y * illRaw.info.width + x) * 4;
      const factor = x / fadePx;
      illRaw.data[i + 3] = Math.round(illRaw.data[i + 3] * factor * factor);
    }
  }
  await sharp(illRaw.data, { raw: illRaw.info })
    .png({ compressionLevel: 9 })
    .toFile(path.join(DIRS.hero, 'hero-illustration.png'));
  console.log(`  saved public/assets/knowledge-bitz/hero/hero-illustration.png (${illRaw.info.width}x${illRaw.info.height})`);

  // 2. BADGES (split stacked right column of Row 0)
  console.log('\n[Badges]');
  const badgeRowHas = [];
  for (let y = 14; y <= 274; y++) {
    let cnt = 0;
    for (let x = 1676; x <= 1981; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) cnt++;
    }
    badgeRowHas.push({ y, active: cnt > 10 });
  }
  const badgeBands = [];
  let inB = false, bs = 0;
  for (const r of badgeRowHas) {
    if (r.active && !inB) { inB = true; bs = r.y; }
    else if (!r.active && inB) { inB = false; badgeBands.push([bs, r.y - 1]); }
  }
  if (inB) badgeBands.push([bs, 274]);
  if (badgeBands.length >= 2) {
    await saveCrop(
      data, w, h,
      { x0: 1674, y0: badgeBands[0][0] - 2, x1: 1984, y1: badgeBands[0][1] + 2 },
      path.join(DIRS.badges, 'badge-100-facts.png')
    );
    await saveCrop(
      data, w, h,
      { x0: 1674, y0: badgeBands[1][0] - 2, x1: 1984, y1: badgeBands[1][1] + 2 },
      path.join(DIRS.badges, 'badge-10-categories.png')
    );
  }
  await saveCrop(
    data, w, h,
    { x0: 952, y0: 572, x1: 1185, y1: 650 },
    path.join(DIRS.badges, 'badge-quick-fact.png')
  );

  // 3. CATEGORIES (all 10 full rounded cards + transparent-bg cropped illustration icons)
  console.log('\n[Categories]');
  const cats = [
    ['science-wonders', 18, 218],
    ['nature-earth', 226, 417],
    ['space-universe', 425, 615],
    ['animal-kingdom', 621, 809],
    ['weird-history', 817, 1005],
    ['mysteries-unsolved', 1013, 1201],
    ['psychology-human-mind', 1208, 1401],
    ['human-body', 1408, 1592],
    ['technology-future', 1598, 1788],
    ['life-lessons', 1794, 1983]
  ];

  for (const [slug, x0, x1] of cats) {
    const tileBounds = await saveCrop(
      data, w, h,
      { x0, y0: 290, x1, y1: 468 },
      path.join(DIRS.categories, `${slug}.png`)
    );

    // Extract upper ~55% (pure illustration area strictly above the baked-in text label)
    const iconH = Math.round(tileBounds.height * (slug === 'science-wonders' || slug === 'animal-kingdom' || slug === 'human-body' || slug === 'technology-future' ? 0.54 : 0.55));
    const iconTop = tileBounds.top + 8;
    const iconLeft = tileBounds.left + 8;
    const iconW = tileBounds.width - 16;

    const iconBuf = await sharp(SRC)
      .extract({ left: iconLeft, top: iconTop, width: iconW, height: Math.min(iconH, tileBounds.height - 16) })
      .png()
      .toBuffer();

    const iconOut = path.join(DIRS.categoryIcons, `${slug}.png`);
    const tol = slug === 'nature-earth' ? 24 : 38;
    await removeDarkTileBgAndExport(iconBuf, iconOut, tol);
    const im = await sharp(iconOut).metadata();
    console.log(`    icon -> ${path.relative(process.cwd(), iconOut)} (${im.width}x${im.height})`);
  }

  // 4. UI ELEMENTS (search bar, filter buttons, navigation arrows, action buttons)
  console.log('\n[UI Elements]');
  const uiItems = [
    ['search-bar.png', { x0: 18, y0: 486, x1: 732, y1: 554 }],
    ['btn-all-100.png', { x0: 765, y0: 486, x1: 955, y1: 554 }],
    ['btn-by-category.png', { x0: 967, y0: 486, x1: 1238, y1: 554 }],
    ['btn-saved.png', { x0: 1265, y0: 486, x1: 1447, y1: 554 }],
    ['btn-todays-fact.png', { x0: 1530, y0: 486, x1: 1796, y1: 554 }],
    ['nav-prev.png', { x0: 1834, y0: 486, x1: 1902, y1: 554 }],
    ['nav-next.png', { x0: 1917, y0: 486, x1: 1984, y1: 554 }],
    ['btn-read-more.png', { x0: 18, y0: 572, x1: 317, y1: 650 }],
    ['btn-save.png', { x0: 369, y0: 572, x1: 532, y1: 650 }],
    ['btn-share.png', { x0: 541, y0: 572, x1: 714, y1: 650 }],
    ['btn-more.png', { x0: 725, y0: 572, x1: 893, y1: 650 }],
    ['btn-learn-more.png', { x0: 1259, y0: 572, x1: 1984, y1: 650 }]
  ];

  for (const [name, box] of uiItems) {
    await saveCrop(data, w, h, box, path.join(DIRS.ui, name));
  }

  console.log('\nDone exporting all Knowledge Bitz assets!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
