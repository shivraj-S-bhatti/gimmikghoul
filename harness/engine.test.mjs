import test from 'node:test';
import assert from 'node:assert/strict';
import { run, sheet } from './engine.mjs';
import { cases } from './examples.mjs';

const task = { ...cases[0], count: 1 };
test('seed pairs repeat and distinguish sleep after setup', () => {
  const a = run(task);
  assert.deepEqual(a, run(task));
  assert.deepEqual(a.counts, [1, 0]);
  const [x, y] = a.branches.map((b) => b[0]);
  assert.deepEqual(x.seed, y.seed);
  assert.equal(x.attack, 1);
  assert.equal(y.attack, 1);
  assert.equal(y.status, 'slp');
  assert.equal(x.terrain, 'electricterrain');
  assert.equal(a.paired.firstOnly, 1);
});
test('control and intervention change which Pokémon flinches', () => {
  const control = run({ ...cases[3], count: 4 });
  assert.deepEqual(control.counts, [0, 0]);
  assert.equal(control.paired.neither, 4);
  const reply = run({ ...cases[4], count: 4 });
  assert.deepEqual(reply.counts, [4, 0]);
  assert.ok(reply.branches[0].every((t) => t.log.includes('|cant|p2b: Incineroar|flinch')));
  assert.ok(reply.branches[1].every((t) => t.log.includes('|cant|p1b: Sneasler|flinch')));
});
test('invalid sheets, slots and moves fail before giving a score', () => {
  assert.throws(() => sheet(task.team.replace('32 Atk', '33 Atk')), /points/);
  assert.throws(() => sheet(task.team.replace('2 HP', '3 HP')), /points/);
  assert.throws(() => run({ ...task, them: [1, 2, 2, 3] }), /four different/);
  assert.throws(() => run({ ...task, count: 129 }), /128/);
  assert.throws(() => run({ ...task, moves: ['move flamethrower 1, move protect', task.moves[1]] }));
  assert.throws(
    () => run({ ...task, moves: ['move voltswitch 1, move protect', task.moves[1]] }),
    /mid-turn/,
  );
});
