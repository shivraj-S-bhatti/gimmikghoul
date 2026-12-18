import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { selectSeason } from './seasons.mjs';
import { cases } from './examples.mjs';

const require = createRequire(import.meta.url);
export const season = selectSeason(process.env.GG_REGULATION);
export const { format, revision } = season;
const dist = new URL('../' + season.cache + '/showdown/dist/', import.meta.url);
if (
  !existsSync(new URL('revision', dist)) ||
  readFileSync(new URL('revision', dist), 'utf8') !== revision
)
  throw Error('Restore this engine with GG_REGULATION=' + season.label + ' npm run prepare:lab');
const { Teams, TeamValidator, Battle, Dex, toID } = require(
  fileURLToPath(new URL('sim/index.js', dist)),
);
if (
  !Dex.formats.get(format).exists ||
  Dex.formats.get(format).gameType !== 'doubles' ||
  Dex.formats.get(format).mod !== 'champions'
)
  throw Error('Expected Champions doubles rules.');
const validator = TeamValidator.get(format);
export const dex = Dex.forFormat(format);
const check = (ok, message) => {
  if (!ok) throw Error(message);
};
export function sheet(text) {
  check(
    typeof text === 'string' &&
      text.length < 12000 &&
      !/[|\x00]/.test(text) &&
      !text.trim().startsWith('['),
    'Paste six Showdown text sets.',
  );
  const team = Teams.import(text.replace(/^SPs?: /gm, 'EVs: '));
  check(team?.length === 6, 'Each team needs six Pokémon separated by blank lines.');
  for (const set of team) {
    check(set.moves.length === 4, set.species + ' needs four moves.');
    const points = Object.values(set.evs);
    check(
      points.every((x) => Number.isInteger(x) && x >= 0 && x <= 32) &&
        points.reduce((a, b) => a + b, 0) <= 66,
      'Use Champions points (32 per stat, 66 total).',
    );
    set.name = set.species;
  }
  const errors = validator.validateTeam(team);
  if (errors) throw Error(errors.join(' '));
  return team;
}

function choose(b, id, s) {
  if (!b.choose(id, s)) throw Error(b[id].choice.error || 'Illegal choice');
}
export function start(teams, orders, seed) {
  const b = new Battle({ formatid: format, seed, strictChoices: true });
  for (let k = 0; k < 2; k++)
    b.setPlayer('p' + (k + 1), { name: k ? 'Opponent' : 'Player', team: structuredClone(teams[k]) });
  for (let k = 0; k < 2; k++) choose(b, 'p' + (k + 1), 'team ' + orders[k].join(''));
  return b;
}
export function seedFor(seed, i) {
  const hash = createHash('sha256')
    .update('gg-v1/' + seed + '/' + i)
    .digest();
  return [0, 2, 4, 6].map((offset) => hash.readUInt16BE(offset));
}
// A single closed-sheet turn. Pre-choice messages reveal e.g. Frisk or Mold Breaker.
// Never pass the battle object, private opponent request or future log to a bot.
export function observation(r) {
  const { extractChannelMessages } = require(fileURLToPath(new URL('sim/battle.js', dist)));
  const b = start([sheet(r.team), sheet(r.opponent)], [r.us, r.them], seedFor(r.seed, 0));
  try {
    return {
      protocol: 'gg-turn-1',
      format,
      turn: 1,
      request: structuredClone(b.p1.activeRequest),
      events: extractChannelMessages(b.log.slice(b.log.indexOf('|start')).join('\n'), [1])[1].filter(
        (line) => line && !/^\|(t:|uhtmlchange)\|/.test(line) && line !== '|',
      ),
    };
  } finally {
    b.destroy();
  }
}
function describe(set, p) {
  return {
    name: set.species,
    id: toID(set.species),
    item: set.item,
    ability: set.ability,
    nature: set.nature,
    moves: set.moves.map((m) => ({
      name: dex.moves.get(m).name,
      target: dex.moves.get(m).target,
      type: dex.moves.get(m).type,
    })),
    types: p.species.types,
    stats: { hp: p.maxhp, ...p.storedStats },
  };
}
export function trial(b, commands, focus, goal) {
  const subject = b.p1.active[focus - 1],
    before = subject.boosts.atk;
  for (let k = 0; k < 2; k++) choose(b, 'p' + (k + 1), commands[k]);
  check(
    b.turn >= 2 || b.ended || b.log.includes('|upkeep'),
    'The turn requires another choice. Use moves without a mid-turn switch.',
  );
  const log = b.log.filter(
    (line, i, all) =>
      i >= all.indexOf('|start') &&
      line !== '|' &&
      !/^\|(split|t:)\|/.test(line) &&
      !all[i - 2]?.startsWith('|split|'),
  );
  const awake = subject.status !== 'slp',
    alive = subject.hp > 0;
  const success =
    goal === 'boost'
      ? alive && awake && subject.boosts.atk > before
      : goal === 'untouched'
        ? subject.hp === subject.maxhp
        : alive;
  return {
    success,
    hp: subject.hp,
    maxhp: subject.maxhp,
    status: subject.status || '',
    attack: subject.boosts.atk,
    speed: subject.getStat('spe'),
    terrain: b.field.terrain,
    log,
  };
}
export function run(r) {
  check(Number.isSafeInteger(r.count) && r.count >= 1 && r.count <= 128, 'Choose 1 to 128 trials.');
  check(Number.isInteger(r.seed) && r.seed > 0 && r.seed <= 999999, 'Seed must be 1 to 999999.');
  check(
    [1, 2].includes(r.focus) && ['boost', 'untouched', 'alive'].includes(r.goal),
    'Invalid goal or lead.',
  );
  check(
    Array.isArray(r.labels) &&
      r.labels.length === 2 &&
      r.labels.every((x) => typeof x === 'string' && x.trim() && x.length <= 60),
    'Name both lines.',
  );
  check(
    typeof r.title === 'string' &&
      r.title.length <= 80 &&
      typeof r.question === 'string' &&
      r.question.length <= 250,
    'Name the study and question.',
  );
  const teams = [sheet(r.team), sheet(r.opponent)],
    orders = [r.us, r.them];
  for (const a of orders)
    check(
      Array.isArray(a) &&
        a.length === 4 &&
        new Set(a).size === 4 &&
        a.every((i) => Number.isInteger(i) && i >= 1 && i <= 6),
      'Choose four different slots per side.',
    );
  const commands = [r.moves, r.alternative.moves];
  for (const pair of commands)
    check(
      Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every(
          (s) =>
            typeof s === 'string' &&
            s.length < 160 &&
            /^move [a-z0-9]+( -?[12])?( mega)?, move [a-z0-9]+( -?[12])?( mega)?$/.test(s),
        ),
      'Use two move commands per side, e.g. move fakeout 1, move protect',
    );
  const branches = [[], []];
  let rosters;
  for (let i = 0; i < r.count; i++) {
    const seed = seedFor(r.seed, i);
    for (let k = 0; k < 2; k++) {
      const b = start(teams, orders, seed.slice());
      try {
        if (!rosters)
          rosters = teams.map((team, side) =>
            team.map((set) => {
              const p = b.sides[side].pokemon.find((p) => p.species.id === toID(set.species));
              return describe(
                set,
                p || { species: dex.species.get(set.species), maxhp: null, storedStats: {} },
              );
            }),
          );
        branches[k].push({ ...trial(b, commands[k], r.focus, r.goal), seed });
      } finally {
        b.destroy();
      }
    }
  }
  const counts = branches.map((rows) => rows.filter((x) => x.success).length);
  const paired = { both: 0, firstOnly: 0, secondOnly: 0, neither: 0 };
  branches[0].forEach((a, i) => {
    const b = branches[1][i];
    paired[a.success ? (b.success ? 'both' : 'firstOnly') : b.success ? 'secondOnly' : 'neither']++;
  });
  return { version: 1, revision, format, input: r, rosters, counts, paired, branches };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2] || '1';
  const payload = arg === '-' ? JSON.parse(readFileSync(0, 'utf8')) : cases[Number(arg) - 1];
  if (
    (payload?.format && payload.format !== format) ||
    (payload?.revision && payload.revision !== revision)
  )
    throw Error('Export format or engine revision differs. Select the matching engine.');
  const task = payload?.input ?? payload;
  if (!task) throw Error('Pick case 1 to 5. Use - for JSON on stdin.');
  console.log(JSON.stringify(run(task)));
}
