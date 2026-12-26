import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const env = {};
for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
}

const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const backupDir = 'server/data/backups';
fs.mkdirSync(backupDir, { recursive: true });

const { data, error } = await sb.from('knowledge_bitz').select('*').order('created_at', { ascending: true });
if (error) {
  console.error('Backup error:', error.message);
  process.exit(1);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outPath = path.join(backupDir, `supabase_knowledge_bitz_${stamp}.json`);
fs.writeFileSync(outPath, JSON.stringify(data || [], null, 2), 'utf8');
console.log(`Backed up ${data?.length || 0} rows from Supabase knowledge_bitz -> ${outPath}`);
