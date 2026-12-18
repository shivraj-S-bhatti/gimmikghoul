import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { format, revision, run, observation } from './engine.mjs';
import { studies } from './studies.mjs';

if (format !== 'gen9championsvgc2026regmd') throw Error('Use npm run studies to select M-D.');

// Track the actor's HP at move time, before the turn finishes. No switches in these fixtures.
export function events({ log, hp, maxhp }) {
  let full = true,
    move = '';
  const e = { alive: hp > 0, foeLeftFainted: false, foeRightFainted: false };
  for (const line of log) {
    const [, kind, actor, detail] = line.split('|');
    if (kind === 'faint' && actor.startsWith('p2'))
      e[actor.startsWith('p2a:') ? 'foeLeftFainted' : 'foeRightFainted'] = true;
    if (kind === 'move') move = detail;
    if (!actor?.startsWith('p1a:')) continue;
    if (kind === '-damage' && move === 'Earthquake') e.quakeDamage = true;
    if (kind === '-damage' || kind === '-heal') full = parseInt(detail, 10) === maxhp;
    if (kind === '-immune' && line.includes('ability: Levitate')) e.levitate = true;
    if (kind === 'move' && detail === 'Expanding Force')
      e.spread = line.includes('[spread] p2a,p2b') || line.includes('[spread] p2b,p2a');
    if (kind === 'move' && detail === 'Eruption') {
      e.erupted = true;
      e.fullHpEruption = full;
    }
  }
  e.bothFoesFainted = e.foeLeftFainted && e.foeRightFainted;
  return e;
}
export function evidence(r) {
  if (r.focus !== 1) throw Error('Put the subject in the left lead position.');
  if (r.moves[1] !== r.alternative.moves[1]) throw Error('Hold the opposing reply fixed.');
  const result = run(r);
  const metrics = ['alive', 'foeLeftFainted', 'foeRightFainted', 'bothFoesFainted'];
  const lead = result.rosters[0][r.us[r.focus - 1] - 1].name;
  if (lead.startsWith('Typhlosion')) metrics.push('erupted', 'fullHpEruption');
  if (lead === 'Delphox') metrics.push('levitate', 'spread');
  if (lead === 'Metagross') metrics.push('quakeDamage');
  const trials = result.branches.map((rows) => rows.map(events));
  const counts = Object.fromEntries(
    metrics.map((key) => [key, trials.map((rows) => rows.filter((e) => e[key]).length)]),
  );
  return {
    question: r.question,
    sha256: createHash('sha256').update(JSON.stringify(r)).digest('hex'),
    leads: result.rosters.map((t, i) => [r.us, r.them][i].slice(0, 2).map((j) => t[j - 1].name)),
    lines: [r.moves[0], r.alternative.moves[0]],
    reply: r.moves[1],
    seed: r.seed,
    trialsPerLine: r.count,
    counts,
  };
}
export function withAction(r, answer) {
  if (typeof answer?.action !== 'string' || Object.keys(answer).length !== 1)
    throw Error('Expected {"action":"move ..., move ..."}');
  return {
    ...r,
    moves: [answer.action, r.moves[1]],
    alternative: { moves: r.moves },
    labels: ['Bot', 'Reference'],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [arg, mode, ...extra] = process.argv.slice(2);
  if (!arg || arg === '--check') {
    const json =
      JSON.stringify(
        {
          format,
          revision,
          studies: Object.fromEntries(Object.entries(studies).map(([id, r]) => [id, evidence(r)])),
        },
        null,
        2,
      ) + '\n';
    if (arg === '--check') {
      if (readFileSync(new URL('../research/evidence/turns-md.json', import.meta.url), 'utf8') !== json)
        throw Error('The saved turn studies differ.');
      console.log('Matched ' + Object.keys(studies).length + ' saved studies.');
    } else process.stdout.write(json);
  } else {
    if (arg === '-') {
      if (mode) throw Error('Pipe a study export without additional arguments.');
      const data = JSON.parse(readFileSync(0, 'utf8'));
      if (data.format !== format || data.revision !== revision)
        throw Error('Engine or format mismatch.');
      console.log(JSON.stringify({ format, revision, ...evidence(data.input) }, null, 2));
    } else {
      if (!Object.hasOwn(studies, arg) || extra.length)
        throw Error('Choose ' + Object.keys(studies).join(', '));
      const r = studies[arg];
      if (mode === '--offer') console.log(JSON.stringify(observation(r)));
      else if (mode === '--panel') {
        const view = JSON.stringify(observation(r));
        const action = JSON.parse(readFileSync(0, 'utf8'));
        const unique = new Map();
        for (const test of Object.values(studies)) {
          if (JSON.stringify(observation(test)) !== view) continue;
          // Duplicate experiments with the same full position and reply add no support.
          const key = JSON.stringify([
            test.team,
            test.opponent,
            test.us,
            test.them,
            test.moves,
            test.seed,
            test.count,
          ]);
          if (unique.has(key)) continue;
          const { sha256, reply, counts, lines, trialsPerLine } = evidence(withAction(test, action));
          unique.set(key, { sha256, reply, counts, lines, trialsPerLine });
        }
        console.log(
          JSON.stringify(
            { format, revision, columns: ['bot', 'reference'], results: [...unique.values()] },
            null,
            2,
          ),
        );
      } else if (mode === '--raw') console.log(JSON.stringify(run(r)));
      else if (mode === '--input') console.log(JSON.stringify({ format, revision, input: r }));
      else if (!mode || mode === '--score')
        console.log(
          JSON.stringify(
            {
              format,
              revision,
              ...evidence(mode ? withAction(r, JSON.parse(readFileSync(0, 'utf8'))) : r),
            },
            null,
            2,
          ),
        );
      else throw Error('Use --offer, --score, --panel, --input or --raw.');
    }
  }
}
