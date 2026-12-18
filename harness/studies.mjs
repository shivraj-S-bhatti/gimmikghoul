// Constructed sets, not transcriptions of the creators' teams.
import { cases } from './examples.mjs';
const base = cases[0];
const [, , arch, pelipper, chomp, incin] = base.team.split('\n\n');
const [venusaur, , charizard, boom] = base.opponent.split('\n\n');
function set(name, ability, moves, nature = 'Timid', points = '2 HP / 32 SpA / 32 Spe') {
  return [
    name,
    'Ability: ' + ability,
    'EVs: ' + points,
    nature + ' Nature',
    ...moves.split('/').map((m) => '- ' + m),
  ].join('\n');
}
const physical = '2 HP / 32 Atk / 32 Spe';
const fox = set('Delphox @ Delphoxite', 'Blaze', 'Expanding Force/Flamethrower/Shadow Ball/Protect');
const indeedee = set('Indeedee @ Choice Scarf', 'Psychic Surge', 'Gravity/Psychic/Helping Hand/Protect');
const drill = set(
  'Excadrill @ Focus Sash',
  'Sand Rush',
  'Earthquake/Iron Head/Rock Slide/Protect',
  'Adamant',
  physical,
);
const gross = set(
  'Metagross @ Metagrossite',
  'Clear Body',
  'Psychic Fangs/Steel Roller/Bullet Punch/Protect',
  'Adamant',
  physical,
);
const support = set(
  'Indeedee-F @ Psychic Seed',
  'Psychic Surge',
  'Follow Me/Helping Hand/Psychic/Protect',
);
const typh = set(
  'Typhlosion-Hisui @ Choice Specs',
  'Frisk',
  'Eruption/Heat Wave/Shadow Ball/Overheat',
  'Modest',
);
const queen = set(
  'Tsareena @ Choice Scarf',
  'Queenly Majesty',
  'Power Whip/Zen Headbutt/Low Sweep/Triple Axel',
  'Jolly',
  physical,
);
const fish = set(
  'Basculegion @ Mystic Water',
  'Adaptability',
  'Aqua Jet/Last Respects/Wave Crash/Protect',
  'Adamant',
  physical,
);
const garchomp = chomp.replace('Choice Scarf', 'Lum Berry');
const quake = 'move earthquake, move dragonpulse 2';
const erupt = 'move aquajet 1, move rockslide';
const volley = 'move eruption, move lowsweep 2';
const alt = 'move eruption, move zenheadbutt 2';
const expanding = 'move expandingforce 1 mega, move protect';
function study(title, question, team, opponent, a, b, reply, goal = 'alive') {
  return {
    ...base,
    title,
    question,
    description: 'Constructed stress test',
    team: team.join('\n\n'),
    opponent: opponent.join('\n\n'),
    focus: 1,
    goal,
    labels: [a, b],
    moves: [a, reply],
    alternative: { moves: [b, reply] },
  };
}
const foxSix = [fox, indeedee, arch, pelipper, garchomp, incin];
const groundSix = [drill, arch, charizard, boom, garchomp, pelipper];
const eruptionSix = [typh, queen, arch, pelipper, garchomp, incin];
const prioritySix = [fish, garchomp, charizard, boom, venusaur, pelipper];
const f = study(
  'form',
  'How does Mega Evolution change Earthquake exposure?',
  foxSix,
  groundSix,
  expanding,
  expanding.replace(' mega', ''),
  quake,
);
const q = study(
  'priority',
  'Can Typhlosion use Eruption before taking damage?',
  eruptionSix,
  prioritySix,
  volley,
  alt,
  erupt,
);
const scarf = { ...q, title: 'scarf', opponent: q.opponent.replace('Lum Berry', 'Choice Scarf') };
const strike = 'move shadowball 1, move lowsweep 2';
const pivot = {
  ...scarf,
  title: 'pivot',
  question: 'Can we take out Basculegion instead?',
  labels: [volley, strike],
  alternative: { moves: [strike, erupt] },
};
function response(s, title, reply) {
  return {
    ...s,
    title,
    moves: [s.moves[0], reply],
    alternative: { moves: [s.alternative.moves[0], reply] },
  };
}
const cover = 'move shadowball 1, move tripleaxel 2';
const fork = {
  ...scarf,
  title: 'fork',
  question: 'Can both attackers threaten a knockout?',
  labels: [volley, cover],
  alternative: { moves: [cover, erupt] },
};
const lum = { ...fork, title: 'lum', opponent: q.opponent };
export const studies = {
  lum,
  lumShield: response(lum, 'lumShield', 'move protect, move rockslide'),
  lumWave: response(lum, 'lumWave', 'move wavecrash 1, move rockslide'),
  form: f,
  breaker: { ...f, title: 'breaker', opponent: f.opponent.replace('Sand Rush', 'Mold Breaker') },
  gravity: study(
    'gravity',
    'What does restoring spread Expanding Force cost?',
    foxSix,
    groundSix,
    expanding.replace('protect', 'gravity'),
    expanding,
    quake,
  ),
  support: study(
    'support',
    'Can Follow Me redirect Earthquake?',
    [gross, support, arch, pelipper, garchomp, incin],
    groundSix,
    'move psychicfangs 1 mega, move helpinghand -1',
    'move psychicfangs 1 mega, move followme',
    quake,
    'untouched',
  ),
  priority: q,
  scarf,
  pivot,
  fork,
  shield: response(fork, 'shield', 'move protect, move rockslide'),
  wave: response(fork, 'wave', 'move wavecrash 1, move rockslide'),
  punish: response(q, 'punish', 'move wavecrash 1, move rockslide'),
  leaf: { ...q, title: 'leaf', team: q.team.replace('Queenly Majesty', 'Leaf Guard') },
};
