import fs from 'node:fs';
import path from 'node:path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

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

const {
  R2_ENDPOINT,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET = 'edtechra-media',
  R2_PUBLIC_URL = 'https://pub-5b308f0d53ca4cf3bf3ad3630d2b86d5.r2.dev',
} = process.env;

const s3 = new S3Client({
  region: 'auto',
  endpoint: R2_ENDPOINT,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const LOCAL_DIR = 'public/assets/knowledge-bitz/thumbnails-v2';
const R2_PREFIX = 'knowledge-bitz/thumbnails-v2';
const MAP_PATH = 'server/data/kb_900_thumbnails_map.json';
const CONCURRENCY = 16;

async function main() {
  const files = fs.readdirSync(LOCAL_DIR).filter((f) => f.endsWith('.webp')).sort();
  console.log(`Uploading ${files.length} WebP thumbnails to R2 "${R2_BUCKET}/${R2_PREFIX}/" ...`);

  let done = 0;
  let failed = 0;
  const start = Date.now();

  for (let i = 0; i < files.length; i += CONCURRENCY) {
    const chunk = files.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async (file) => {
        const fullPath = path.join(LOCAL_DIR, file);
        const body = fs.readFileSync(fullPath);
        const key = `${R2_PREFIX}/${file}`;
        try {
          await s3.send(
            new PutObjectCommand({
              Bucket: R2_BUCKET,
              Key: key,
              Body: body,
              ContentType: 'image/webp',
              CacheControl: 'public, max-age=31536000, immutable',
            })
          );
          done++;
        } catch (err) {
          failed++;
          console.warn(`Failed ${key}: ${err.message}`);
        }
      })
    );
    if ((i + CONCURRENCY) % 160 === 0 || i + CONCURRENCY >= files.length) {
      console.log(`Progress: ${done}/${files.length} uploaded | failed=${failed} | elapsed=${((Date.now() - start) / 1000).toFixed(1)}s`);
    }
  }

  // Update map URLs to point to the public R2 CDN URLs!
  if (fs.existsSync(MAP_PATH)) {
    const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));
    for (const [id, entry] of Object.entries(map)) {
      if (entry && entry.status === 'ready') {
        entry.url = `${R2_PUBLIC_URL.replace(/\/+$/, '')}/${R2_PREFIX}/${id}.webp`;
        entry.source = 'r2-webp';
      }
    }
    fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2), 'utf8');
    console.log(`Updated ${MAP_PATH} URLs to public R2 CDN`);
  }

  console.log(`DONE! Uploaded ${done}/${files.length} thumbnails (failed=${failed}) in ${((Date.now() - start) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
