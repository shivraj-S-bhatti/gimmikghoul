import { dex, revision, season } from '../harness/engine.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const { teams, events } = JSON.parse(readFileSync('site/data/teams.json', 'utf8'));
const types = dex.types
  .all()
  .map((x) => x.name)
  .filter((x) => x !== 'Stellar');
const chart = Object.fromEntries(
  types.map((a) => [
    a,
    Object.fromEntries(
      types.map((b) => [b, dex.getImmunity(a, b) ? 2 ** dex.getEffectiveness(a, b) : 0]),
    ),
  ]),
);
const id = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
const mons = {};
for (const m of dex.species.all()) {
  if (!m.exists || !m.types.every((t) => types.includes(t))) continue;
  mons[id(m.name)] = { name: m.name, types: m.types };
}
const stones = {};
for (const item of dex.items.all())
  if (item.megaStone) {
    for (const [from, to] of Object.entries(item.megaStone)) {
      const form = dex.species.get(to);
      if (form.exists)
        stones[id(item.name) + '/' + id(from)] = {
          name: form.name,
          types: form.types,
          ability: form.abilities[0],
        };
    }
  }
const history = {};
for (const [i, t] of teams.entries())
  for (const s of t.sets) {
    const k = id(s.species),
      h = (history[k] ??= { count: 0, sets: [] });
    h.count++;
    if (h.sets.length < 4 && !h.sets.some((x) => x.moves.join() == s.moves.join()))
      h.sets.push({ index: i, city: events[t.event].city, item: s.item, moves: s.moves });
  }
writeFileSync(
  'site/data/team-index.json',
  JSON.stringify({ revision, season: season.label, chart, mons, stones, history }) + '\n',
);
