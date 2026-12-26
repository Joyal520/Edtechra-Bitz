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

if (!R2_ENDPOINT || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
  console.error('Missing R2 credentials in .env.local');
  process.exit(1);
}

const s3 = new S3Client({
  region: 'auto',
  endpoint: R2_ENDPOINT,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const LOCAL_DIR = 'public/data/knowledge-bitz';
const R2_PREFIX = 'knowledge-bitz';

async function main() {
  if (!fs.existsSync(LOCAL_DIR)) {
    console.error(`Directory not found: ${LOCAL_DIR}. Run build_kb_1000_r2_json.mjs first.`);
    process.exit(1);
  }

  const files = fs.readdirSync(LOCAL_DIR).filter((f) => f.endsWith('.json')).sort();
  if (!files.length) {
    console.error(`No JSON files in ${LOCAL_DIR}`);
    process.exit(1);
  }

  let totalBytes = 0;
  for (const file of files) {
    const fullPath = path.join(LOCAL_DIR, file);
    const body = fs.readFileSync(fullPath);
    const key = `${R2_PREFIX}/${file}`;

    await s3.send(new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: 'application/json; charset=utf-8',
      CacheControl: 'public, max-age=3600, stale-while-revalidate=86400',
    }));

    totalBytes += body.length;
    console.log(`Uploaded ${key} (${(body.length / 1024).toFixed(1)} KB) -> ${R2_PUBLIC_URL}/${key}`);
  }

  console.log(`\nDONE! Uploaded ${files.length} JSON files (${(totalBytes / 1024).toFixed(1)} KB total) to R2 bucket "${R2_BUCKET}/${R2_PREFIX}/"`);
}

main().catch((err) => {
  console.error('Upload error:', err);
  process.exit(1);
});
