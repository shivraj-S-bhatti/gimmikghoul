// Original scenarios built from the Gimmikwatch mechanics checks. No player exports.
const fast = '2 HP / 32 Atk / 32 Spe',
  special = '2 HP / 32 SpA / 32 Spe';
const set = (name, item, ability, nature, moves, points = fast) =>
  [
    name + ' @ ' + item,
    'Ability: ' + ability,
    'EVs: ' + points,
    nature + ' Nature',
    ...moves.split('/').map((m) => '- ' + m),
  ].join('\n');
const a = [
  set('Raichu', 'Raichunite X', 'Lightning Rod', 'Jolly', 'Volt Tackle/Volt Switch/Feint/Fake Out'),
  set(
    'Sneasler',
    'Electric Seed',
    'Unburden',
    'Adamant',
    'Poison Jab/Close Combat/Swords Dance/Protect',
  ),
  set(
    'Archaludon',
    'Leftovers',
    'Stamina',
    'Calm',
    'Electro Shot/Dragon Pulse/Snarl/Protect',
    '32 HP / 2 SpA / 32 SpD',
  ),
  set('Pelipper', 'Life Orb', 'Drizzle', 'Modest', 'Weather Ball/Hurricane/Wide Guard/Protect', special),
  set(
    'Garchomp',
    'Choice Scarf',
    'Rough Skin',
    'Jolly',
    'Earthquake/Rock Slide/Dragon Claw/Stomping Tantrum',
  ),
  set(
    'Incineroar',
    'Sitrus Berry',
    'Intimidate',
    'Careful',
    'Fake Out/Flare Blitz/Parting Shot/Protect',
    '32 HP / 2 Atk / 32 SpD',
  ),
];
const b = [
  set(
    'Venusaur',
    'Focus Sash',
    'Chlorophyll',
    'Modest',
    'Sleep Powder/Leaf Storm/Sludge Bomb/Protect',
    special,
  ),
  a[5],
  set(
    'Charizard',
    'Charizardite Y',
    'Blaze',
    'Timid',
    'Heat Wave/Solar Beam/Air Slash/Protect',
    special,
  ),
  set(
    'Rillaboom',
    'Miracle Seed',
    'Grassy Surge',
    'Adamant',
    'Fake Out/Grassy Glide/Wood Hammer/U-turn',
  ),
  a[4],
  a[3],
];
const base = {
  team: a.join('\n\n'),
  opponent: b.join('\n\n'),
  us: [1, 2, 3, 4],
  them: [1, 2, 3, 4],
  moves: ['move volttackle 2 mega, move swordsdance', 'move sleeppowder 2, move protect'],
  focus: 2,
  goal: 'boost',
  count: 64,
  seed: 17,
};
export const cases = [
  {
    ...base,
    title: 'Sleep Powder',
    question: 'Can Sneasler set up through Sleep Powder?',
    description:
      'Venusaur targets Sneasler. Incineroar protects itself. Compare Mega Evolution with holding it back.',
    labels: ['Mega evolve', 'Stay in base form'],
    alternative: { moves: ['move volttackle 2, move swordsdance', base.moves[1]] },
  },
  {
    ...base,
    title: 'Fake Out',
    question: 'What if Incineroar hits Sneasler first?',
    description: 'Keep the same attack and terrain. Change only Incineroar’s reply.',
    labels: ['Incineroar protects', 'Fake Out on Sneasler'],
    alternative: { moves: [base.moves[0], 'move sleeppowder 2, move fakeout 2'] },
  },
  {
    ...base,
    title: 'Spread damage',
    question: 'Can Pelipper block both spread attacks?',
    description:
      'Garchomp uses Rock Slide and Charizard uses Heat Wave. Compare team protection with protecting Pelipper alone.',
    us: [4, 3, 1, 2],
    them: [5, 3, 2, 1],
    goal: 'untouched',
    labels: ['Wide Guard', 'Protect'],
    moves: ['move wideguard, move dragonpulse 1', 'move rockslide, move heatwave mega'],
    alternative: { moves: ['move protect, move dragonpulse 1', 'move rockslide, move heatwave mega'] },
  },
];

const fake = cases[1].alternative.moves[1];
cases.push({
  ...base,
  title: 'Flinch control',
  question: 'Does Mega Evolution help against Fake Out?',
  description:
    'Incineroar targets Sneasler with Fake Out in both lines. Venusaur follows with Sleep Powder.',
  labels: cases[0].labels,
  moves: [base.moves[0], fake],
  alternative: { moves: [cases[0].alternative.moves[0], fake] },
});
cases.push({
  ...base,
  title: 'Raichu replies',
  question: 'Can Raichu stop Incineroar’s Fake Out?',
  description:
    'Both sides have Fake Out. Mega Raichu X moves first here. Sneasler still has to face Sleep Powder.',
  labels: ['Fake Out first', 'Use Volt Tackle'],
  moves: ['move fakeout 2 mega, move swordsdance', fake],
  alternative: { moves: cases[1].alternative.moves },
});
