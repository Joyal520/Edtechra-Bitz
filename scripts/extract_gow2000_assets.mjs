import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const HTML_PATH = path.resolve('public/games/game-of-words-2000.html');
const OUT_DIR = path.resolve('public/games/assets/gow2000');

const html = fs.readFileSync(HTML_PATH, 'utf8');
const matches = [...html.matchAll(/<img\s+id="bg-([^"]+)"[^>]*src="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/g)];

if (matches.length < 3) {
  throw new Error(`Expected 3 background base64 images in ${HTML_PATH}, found ${matches.length}`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const match of matches) {
  const id = match[1];
  const base64 = match[2];
  const buf = Buffer.from(base64, 'base64');

  const variants = [
    { suffix: 'desktop', width: 1280, quality: 78 },
    { suffix: 'mobile', width: 720, quality: 74 }
  ];

  for (const v of variants) {
    const outPath = path.join(OUT_DIR, `${id}-${v.suffix}.webp`);
    await sharp(buf)
      .resize({ width: v.width, withoutEnlargement: true })
      .modulate({ brightness: 1.15, saturation: 1.14 })
      .linear(1.03, -3)
      .webp({ quality: v.quality, effort: 6 })
      .toFile(outPath);

    const stat = fs.statSync(outPath);
    console.log(`Generated ${path.relative(process.cwd(), outPath)}: ${(stat.size / 1024).toFixed(1)} KB`);
  }
}
