import { readFileSync, writeFileSync } from 'node:fs';
import { cases } from './examples.mjs';
import { run } from './engine.mjs';
const path = new URL('../site/lab/examples.json', import.meta.url);
const results = cases.map(run);
for (const r of results) console.log(r.input.title, r.counts, r.paired);
const data = JSON.stringify(results) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8') !== data) throw Error('Saved examples differ from current runs.');
} else writeFileSync(path, data);
