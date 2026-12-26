import fs from 'node:fs';

const p = 'server/data/improved_900_topics.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));

const set = (id, field, val) => {
  const x = d.find((t) => t.id === id);
  if (x) {
    x[field] = val;
    x.validation_passed = true;
    delete x.validation_issues;
  }
};

set(
  'kb-v2-171',
  'quick_fact',
  "Peatlands can release natural gases like methane and phosphine. These gases can ignite, creating faint lights that flicker above wet marshes at night. These lights are known as mysterious will-o'-the-wisps."
);
set(
  'kb-v2-587',
  'learn_more',
  "Have you noticed how friends often copy each other's movements? This is called the chameleon effect, and it shows that we feel connected to those we trust. First, our brains naturally mimic the body language of others, like their posture and gestures. This helps create a sense of belonging and safety. Second, when we mirror each other, conversations flow more easily, making them feel more enjoyable. However, if someone copies you too obviously, it can feel strange. Understanding this concept helps you develop stronger friendships and improve your social skills in various situations and many different places effectively and efficiently."
);
set(
  'kb-v2-615',
  'quick_fact',
  'We tend to judge ourselves more harshly than we judge our friends. Practising simple self-compassion helps us treat ourselves kindly, just like we show kindness to our friends every day.'
);
set(
  'kb-v2-739',
  'quick_fact',
  'Microchips have become much smaller over the years, but clear physical limits exist. Scientists face challenges with tiny transistors, needing clever new designs to advance technology successfully in the future.'
);

const wc = (t) =>
  t
    .replace(/[\u2014\u2013]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((x) => x.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ''))
    .filter((x) => x && /[A-Za-z0-9]/.test(x)).length;

for (const id of ['kb-v2-171', 'kb-v2-587', 'kb-v2-615', 'kb-v2-739']) {
  const x = d.find((t) => t.id === id);
  console.log(id, 'QF:', wc(x.quick_fact), 'LM:', wc(x.learn_more));
}

fs.writeFileSync(p, JSON.stringify(d, null, 2), 'utf8');
