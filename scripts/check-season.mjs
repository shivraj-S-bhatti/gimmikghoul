import { activeSeason } from '../harness/seasons.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const now = Date.now();
const live = activeSeason(now);
const snapshots = JSON.parse(readFileSync(new URL('../site/lab/examples.json', import.meta.url)));
assert.ok(
  snapshots.length &&
    snapshots.every(
      (s) =>
        s.format === live.format &&
        s.revision === live.revision &&
        s.rules?.start === live.start &&
        s.rules?.end === live.end &&
        s.rules?.label === live.label,
    ),
  'Rebuild and verify the live snapshots for ' + live.label,
);
const url = 'https://raw.githubusercontent.com/smogon/pokemon-showdown/master/config/formats.ts';
const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
if (!res.ok) throw Error('Showdown format lookup failed ' + res.status);
const text = await res.text();
// Parse the first featured Champions regulation only. Never execute upstream code.
const block = text.split('// S/V Singles')[0];
const featured = block.match(/name:\s*["'](\[Gen \d+ Champions\] VGC \d{4} Reg M-[A-Z])["']/);
assert.ok(featured, 'Check Showdown featured format layout manually.');
assert.equal(
  featured[1].toLowerCase().replace(/[^a-z0-9]/g, ''),
  live.format,
  'Review the new featured regulation against the official schedule.',
);
console.log(live.label, live.end, live.source);
const end = Date.parse(live.end);
if (end - now <= 14 * 86400000) activeSeason(end);

const teamIndex = JSON.parse(readFileSync(new URL('../site/data/team-index.json', import.meta.url)));
assert.equal(
  teamIndex.revision,
  live.revision,
  'Regenerate the team index with node scripts/team-index.mjs',
);
assert.equal(teamIndex.season, live.label);
