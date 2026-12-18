import test from 'node:test';
import assert from 'node:assert/strict';
import { activeSeason, requireLive, selectSeason } from './seasons.mjs';

test('a verified successor takes over at exactly the UTC boundary', () => {
  const current = selectSeason('M-D');
  const end = Date.parse(current.end);
  const next = { ...current, label: 'test successor', start: current.end, end: '2027-04-01T00:00:00Z' };
  const calendar = [current, next];
  assert.equal(activeSeason(end - 1, calendar), current);
  assert.equal(activeSeason(end, calendar), next);
  assert.throws(() => activeSeason(end, [current]), /schedule/);
  assert.throws(() => activeSeason(end, [next, next]), /schedule/);
});
test('a replay override cannot replace the live server season', () => {
  const now = Date.parse('2026-12-17T22:00:00Z');
  assert.equal(selectSeason(undefined, now).label, 'M-D');
  assert.throws(() => requireLive(selectSeason('M-C'), now), /rules changed/);
  assert.throws(() => selectSeason('unknown'), /Unknown/);
});
