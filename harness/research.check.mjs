import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { observation, run } from './engine.mjs';
import { studies } from './studies.mjs';
import { events, withAction } from './research.mjs';
test('one observation covers three simultaneous replies, Frisk reveals Scarf', () => {
  const view = observation(studies.scarf);
  for (const f of ['fork', 'shield', 'wave', 'pivot']) assert.deepEqual(observation(studies[f]), view);
  assert.match(view.events.join(' '), /Choice Scarf/);
  assert.equal(view.request.side.pokemon.length, 4);
  assert.doesNotMatch(
    JSON.stringify(view),
    /Wave Crash|Rock Slide|Aqua Jet|venusaur|Basculegion.*Adaptability|seed|reply/i,
  );
  const hidden = observation(studies.form);
  assert.doesNotMatch(JSON.stringify(hidden), /Sand Rush|Focus Sash|Earthquake/i);
  assert.match(JSON.stringify(observation(studies.breaker)), /Mold Breaker/);
});
test('illegal commands and attempts to rewrite the opponent fail', () => {
  assert.throws(() => withAction(studies.form, { action: 'move protect, move protect', opponent: 'x' }));
  assert.throws(() =>
    run(withAction({ ...studies.form, count: 1 }, { action: 'move eruption, move protect' })),
  );
});
test('the move-time metric distinguishes chip before and after Eruption', () => {
  const hit = '|-damage|p1a: Typhlosion|50/150',
    move = '|move|p1a: Typhlosion|Eruption|p2a: Basculegion';
  const full = (log) => !!events({ log, hp: 50, maxhp: 150 }).fullHpEruption;
  assert.ok(full([move, hit]));
  assert.ok(!full([hit, move]));
  assert.ok(!full([hit]));
});
test('one bot choice is evaluated against all three replies without re-querying', () => {
  const input = JSON.stringify(observation(studies.scarf));
  const action = execFileSync(process.execPath, ['harness/example-bot.mjs'], { input });
  const panel = JSON.parse(
    execFileSync(process.execPath, ['harness/research.mjs', 'scarf', '--panel'], { input: action }),
  );
  assert.equal(panel.results.length, 3);
  assert.equal(new Set(panel.results.map((x) => x.lines[0])).size, 1);
  assert.deepEqual(
    panel.results.map((x) => x.counts.foeLeftFainted[0]),
    [55, 0, 52],
  );
});
