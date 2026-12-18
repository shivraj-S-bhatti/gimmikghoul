import { readFileSync, writeFileSync } from 'node:fs';
import { cases } from './examples.mjs';
import { requireLive } from './seasons.mjs';
import { season, run } from './engine.mjs';
requireLive(season);
const path = new URL('../site/lab/examples.json', import.meta.url);
const results = cases.map((c) => ({
  ...run(c),
  rules: { label: season.label, start: season.start, end: season.end },
}));
for (const r of results) console.log(r.input.title, r.counts, r.paired);
const data = JSON.stringify(results) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8') !== data) throw Error('Saved examples differ from current runs.');
} else writeFileSync(path, data);
