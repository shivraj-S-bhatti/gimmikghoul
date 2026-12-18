// A tiny scripted specialist for the supplied Typhlosion studies.
import { readFileSync } from 'node:fs';
const { protocol, request, events } = JSON.parse(readFileSync(0, 'utf8'));
if (
  protocol !== 'gg-turn-1' ||
  !request.active[0].moves.some((m) => m.id === 'eruption') ||
  !request.active[1].moves.some((m) => m.id === 'lowsweep') ||
  !events.some((s) => s.startsWith('|switch|p2a: Basculegion|')) ||
  !events.some((s) => s.startsWith('|switch|p2b: Garchomp|'))
)
  throw Error('Unsupported lead pair.');
const [objective = 'eruption'] = process.argv.slice(2);
if (!['eruption', 'knockouts'].includes(objective)) throw Error('Choose eruption or knockouts.');
const faster = events.some((s) => s.startsWith('|-item|p2b: Garchomp|Choice Scarf|'));
console.log(
  JSON.stringify({
    action:
      objective === 'knockouts' || faster
        ? 'move shadowball 1, move tripleaxel 2'
        : 'move eruption, move lowsweep 2',
  }),
);
