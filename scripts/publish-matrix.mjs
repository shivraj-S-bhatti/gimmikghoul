import { invoke } from '../harness/position.mjs';
import { writeFileSync } from 'node:fs';
const input = invoke('get_example', { name: 'lum' }).result;
input.count = 48;
if (invoke('get_example', { name: 'lum' }).format !== 'gen9championsvgc2026regmd')
  throw Error('This paper uses M-D. Preserve historical experiments.');
const output = invoke('compare_plans', input);
writeFileSync(
  new URL('../site/research/position.json', import.meta.url),
  JSON.stringify({ input, ...output }, null, 2) + '\n',
);
for (const c of output.result.cells)
  console.log(
    input.plans.indexOf(c.plan),
    input.replies.indexOf(c.reply),
    c.us.members.map((x) => x.fainted).join('/'),
    c.them.members.map((x) => x.fainted).join('/'),
    c.us.members.map((x) => x.meanHPPercent).join('/'),
  );
const t = invoke('get_example', { name: 'torterra' }).result;
const matrix = invoke('compare_plans', t);
const witness = invoke('inspect_turn', { ...t, plans: [t.plans[1]], replies: [t.replies[0]], trial: 1 });
writeFileSync(
  new URL('../site/research/torterra.json', import.meta.url),
  JSON.stringify({ input: t, ...matrix, witness: witness.result }, null, 2) + '\n',
);
writeFileSync(new URL('../site/research/torterra.txt', import.meta.url), t.position.team + '\n');
