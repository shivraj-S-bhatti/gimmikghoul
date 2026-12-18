import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { format, revision, season, sheet, start, seedFor, trial, dex } from './engine.mjs';
import { requireLive } from './seasons.mjs';
import { studies } from './studies.mjs';
import { createHash } from 'node:crypto';

const six = z.string().min(1).max(11999);
const four = z
  .array(z.number().int().min(1).max(6))
  .length(4)
  .refine((a) => new Set(a).size === 4);
const command = z
  .string()
  .regex(
    /^(?:switch [34]|move [a-z0-9]{1,40}(?: -?[12])?(?: mega)?), (?:switch [34]|move [a-z0-9]{1,40}(?: -?[12])?(?: mega)?)$/,
  );
const position = z.object({ team: six, opponent: six, us: four, them: four }).strict();
const board = z
  .object({
    position,
    plans: z.array(command).min(1).max(4),
    replies: z.array(command).min(1).max(5),
    count: z.number().int().min(1).max(128).default(16),
    seed: z.number().int().min(1).max(999999).default(17),
  })
  .strict();
function history({ species, limit }) {
  const { teams, events } = JSON.parse(
    readFileSync(new URL('../site/data/teams.json', import.meta.url), 'utf8'),
  );
  const matches = [];
  teams.forEach((t, index) => {
    const set = t.sets.find((x) =>
      [x.species, x.form].some((n) => n.toLowerCase() === species.trim().toLowerCase()),
    );
    if (set)
      matches.push({
        index,
        event: events[t.event].city,
        date: events[t.event].dates.start,
        teamDay1: t.d1,
        set,
        partners: t.sets.filter((x) => x !== set).map((x) => x.form),
      });
  });
  return {
    archive: 'M-C, Sep-Oct 2026. Sheet order. No bring data, no attribution of wins to a set.',
    source: 'site/data/teams.json',
    sheets: teams.length,
    matching: matches.length,
    examples: matches.slice(0, limit),
  };
}
const turtleSix = studies.lum.team.split('\n\n');
turtleSix[0] = [
  'Torterra @ White Herb',
  'Ability: Shell Armor',
  'EVs: 3 HP / 32 Atk / 2 SpD / 29 Spe',
  'Adamant Nature',
  '- Shell Smash',
  '- Rock Slide',
  '- Headlong Rush',
  '- Wide Guard',
].join('\n');
turtleSix[1] = studies.lum.opponent.split('\n\n')[3];
const turtle = { ...studies.lum, team: turtleSix.join('\n\n') };
const presets = {
  torterra: turtle,
  lum: studies.lum,
  scarf: studies.fork,
  delphox: studies.form,
  breaker: studies.breaker,
};
function example({ name }) {
  const { team, opponent, us, them, moves, alternative } = presets[name];
  if (name === 'torterra')
    return {
      position: { team, opponent, us, them },
      plans: [
        'move shellsmash, move fakeout 2',
        'move wideguard, move woodhammer 1',
        'move shellsmash, move woodhammer 1',
        'move headlongrush 2, move woodhammer 1',
      ],
      replies: [
        'move wavecrash 1, move rockslide',
        'move wavecrash 1, move stompingtantrum 2',
        'move protect, switch 3',
      ],
      count: 32,
      seed: 17,
    };
  const water = name === 'lum' || name === 'scarf';
  return {
    position: { team, opponent, us, them },
    plans: [
      moves[0],
      alternative.moves[0],
      ...(water ? ['switch 3, move tripleaxel 2', 'switch 4, move tripleaxel 2'] : []),
    ],
    replies: water
      ? [
          moves[1],
          'move wavecrash 1, move rockslide',
          'move protect, move rockslide',
          'move wavecrash 1, move stompingtantrum 1',
          'move wavecrash 2, switch 3',
        ]
      : [moves[1]],
    count: 16,
    seed: 17,
  };
}
function hygiene({ team }) {
  const types = dex.types
    .all()
    .filter((t) => t.exists && t.name !== 'Stellar' && t.name !== '???')
    .map((t) => t.name);
  return {
    scope:
      'Base typing only. Check abilities, Mega choice, field, targeting and selected four in a turn test.',
    roster: sheet(team).map((set) => {
      const s = dex.species.get(set.species);
      const multipliers = Object.fromEntries(
        types.map((type) => [type, dex.getImmunity(type, s) ? 2 ** dex.getEffectiveness(type, s) : 0]),
      );
      const stone = dex.items.get(set.item);
      const target = stone.megaStone?.[s.name];
      const form = target && dex.species.get(target);
      return {
        species: s.name,
        types: s.types,
        ability: set.ability,
        multipliers,
        mega: form?.exists ? { name: form.name, types: form.types, abilities: form.abilities } : null,
      };
    }),
  };
}
function matrix(data, witness) {
  const { position: p, plans, replies, count, seed } = data,
    teams = [sheet(p.team), sheet(p.opponent)];
  if (plans.length * replies.length * count > 1024) throw Error('Use at most 1024 trials per request.');
  const id = createHash('sha256').update(JSON.stringify({ format, revision, data })).digest('hex');
  const cells = [];
  for (const plan of plans)
    for (const reply of replies) {
      const rows = [];
      for (let i = 0; i < count; i++) {
        const rng = seedFor(seed, witness ? witness - 1 : i);
        const b = start(teams, [p.us, p.them], rng.slice());
        try {
          const roster = b.sides.map((s) => [...s.pokemon]);
          const turn = trial(b, [plan, reply], 1, 'alive');
          const end = roster.map((side) =>
            side.map((m) => ({
              species: m.species.name,
              hp: m.hp,
              max: m.maxhp,
              active: m.isActive,
              status: m.status,
            })),
          );
          if (witness) return { id, plan, reply, seed: rng, end, log: turn.log };
          rows.push(end);
        } finally {
          b.destroy();
        }
      }
      const n = (predicate) => rows.filter(predicate).length;
      const outcomes = [0, 1].map((i) => ({
        losses: rows.reduce((sum, row) => sum + row[i].filter((m) => !m.hp).length, 0),
        members: rows[0][i].map((m, j) => ({
          name: teams[i][(i ? p.them : p.us)[j] - 1].species,
          fainted: n((row) => !row[i][j].hp),
          full: n((row) => row[i][j].hp === row[i][j].max),
          meanHPPercent: Math.round(
            (100 * rows.reduce((sum, row) => sum + row[i][j].hp / row[i][j].max, 0)) / count,
          ),
        })),
      }));
      cells.push({
        plan,
        reply,
        us: outcomes[0],
        them: outcomes[1],
        bothFoesFainted: n((row) => row[1].filter((m) => !m.hp).length === 2),
      });
    }
  return {
    id,
    trialsPerCell: count,
    scope:
      'One turn. Totals include both slots. Compare the same plan across replies. No match win rates.',
    cells,
  };
}
const witnessSchema = board.extend({
  plans: z.array(command).length(1),
  replies: z.array(command).length(1),
  trial: z.number().int().min(1).max(128),
});
export const tools = {
  find_sets: {
    description:
      'Look up a species or battle form in three historical M-C regionals. Check current legality separately.',
    schema: z
      .object({ species: z.string().min(1).max(60), limit: z.number().int().min(1).max(12).default(4) })
      .strict(),
    execute: history,
  },
  get_example: {
    description:
      'Get an editable constructed Champions doubles position and competing commands. Reserves are switch 3 and switch 4 in selected-four order. Quoted replies are hypotheses.',
    schema: z.object({ name: z.enum(['torterra', 'lum', 'scarf', 'delphox', 'breaker']) }).strict(),
    execute: example,
  },
  check_team: {
    description:
      'Validate a six-set Showdown paste with Champions points and return a base type matrix and possible Mega form. Type multipliers exclude ability effects.',
    schema: z.object({ team: six }).strict(),
    execute: hygiene,
  },
  compare_plans: {
    description:
      'Simulate the Cartesian product of committed turn-one commands and possible simultaneous replies. Use get_example for syntax. Includes opening switches. No forced mid-turn choices.',
    schema: board,
    execute: (d) => matrix(d, false),
  },
  inspect_turn: {
    description:
      'Replay one cell using its plan, reply, same seed and one-based trial index. Returns a post-hoc engine log with private details for analysis.',
    schema: witnessSchema,
    execute: ({ trial: idx, ...d }) => {
      if (idx > d.count) throw Error('Trial exceeds count.');
      return matrix(d, idx);
    },
  },
};
export function invoke(name, args) {
  requireLive(season);
  if (!Object.hasOwn(tools, name)) throw Error('Unknown tool');
  const tool = tools[name];
  return { format, revision, result: tool.execute(tool.schema.parse(args)) };
}
