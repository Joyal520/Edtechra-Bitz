import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = {};
for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
}

const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

for (const tbl of ['knowledge_bitz', 'knowledge_bitz_progress', 'bitz_learning_history', 'bitz_user_topic_preferences']) {
  const { count, error } = await sb.from(tbl).select('*', { count: 'exact', head: true });
  console.log(tbl, '-> count:', count, error ? `ERR: ${error.message}` : 'OK');
}

const { data: sample } = await sb.from('knowledge_bitz').select('id,bitz_code,category,title,status,visual_url').limit(5);
console.log('Sample knowledge_bitz rows:', sample);

if (fs.existsSync('server/data/improved_900_topics.json')) {
  const d = JSON.parse(fs.readFileSync('server/data/improved_900_topics.json', 'utf8'));
  const passed = d.filter((x) => x.validation_passed).length;
  console.log(`improved_900_topics progress: ${d.length} saved | ${passed} exact-pass`);
}
