import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ask, providers } from './agents.mjs';

// Serialized as three actual executables. No network or model calls.
function fakeCLI() {
  const { basename } = require('node:path');
  const input = require('node:fs').readFileSync(0, 'utf8');
  const [, file, ...args] = process.argv;
  const provider = basename(file);
  const check = require('node:assert/strict');
  check.match(basename(process.cwd()), /^gimmikghoul-/);
  check.equal(process.env.OPENAI_API_KEY, undefined);
  console.error('sensitive diagnostics');
  if (!input) {
    if (provider === 'codex') console.error('Logged in using ChatGPT');
    if (provider === 'claude') {
      console.log(JSON.stringify({ loggedIn: false, email: 'account@example.com' }));
      process.exitCode = 1;
    }
    if (provider === 'opencode') console.log('[{"name":"private provider"}]');
    return;
  }
  check.ok(!args.includes(input));
  if (input === 'hang') return setInterval(() => {}, 1000);
  if (input === 'overflow') return console.log('a'.repeat(1024 * 1024 + 1));
  if (input === 'error') {
    console.log('sensitive failure');
    process.exitCode = 1;
    return;
  }
  if (input === 'bad-json') return console.log('sensitive failure');
  if (provider === 'codex') {
    check.ok(args.includes('--ephemeral') && args.includes('--ignore-user-config'));
    check.equal(args[args.indexOf('--sandbox') + 1], 'read-only');
    check.equal(args.at(-1), '-');
    console.log(input);
  } else if (provider === 'claude') {
    check.equal(args[args.indexOf('--tools') + 1], '');
    check.ok(args.includes('--safe-mode') && args.includes('--no-session-persistence'));
    console.log(JSON.stringify({ type: 'result', result: input, metadata: 'private' }));
  } else {
    const conf = JSON.parse(process.env.OPENCODE_CONFIG_CONTENT);
    check.equal(conf.agent[args[args.indexOf('--agent') + 1]].permission['*'], 'deny');
    console.log(JSON.stringify({ type: 'reasoning', part: { text: 'private' } }));
    console.log(JSON.stringify({ type: 'text', part: { text: input } }));
  }
}

test('local agent connections', async (t) => {
  const bin = await mkdtemp(join(tmpdir(), 'agent-mock-'));
  const env = process.env;
  t.after(async () => {
    process.env = env;
    await rm(bin, { recursive: true, force: true });
  });
  for (const id of ['codex', 'claude', 'opencode'])
    await writeFile(join(bin, id), '#!' + process.execPath + '\n(' + fakeCLI.toString() + ')();', {
      mode: 0o700,
    });
  process.env = { ...env, PATH: bin, OPENAI_API_KEY: 'fake-key' };

  await t.test('only public status fields and fixed login commands', async () => {
    assert.deepEqual(await providers(), [
      {
        id: 'codex',
        name: 'ChatGPT via Codex',
        login: 'codex login',
        installed: true,
        status: 'Signed in',
      },
      {
        id: 'claude',
        name: 'Claude Code',
        login: 'claude auth login',
        installed: true,
        status: 'Sign in needed',
      },
      {
        id: 'opencode',
        name: 'OpenCode',
        login: 'opencode auth login',
        installed: true,
        status: 'Configured',
      },
    ]);
  });
  await t.test('questions stay on stdin and only the final answer comes back', async () => {
    const question = '--flag $(whoami) | echo "雪"\nNext line';
    for (const id of ['codex', 'claude', 'opencode']) assert.equal(await ask(id, question), question);
  });
  await t.test('invalid prompts and unknown clients never launch', async () => {
    await assert.rejects(ask('bash', 'test'), /Unknown agent/);
    await assert.rejects(ask('codex', ' '), /nonempty/);
    await assert.rejects(ask('codex', '雪'.repeat(11000)), /32 KiB/);
  });
  await t.test('bounded output, sanitized failures and cancellation', async () => {
    await assert.rejects(
      ask('codex', 'error'),
      /^Error: ChatGPT via Codex could not answer\. Check the CLI version and sign-in in your terminal\.$/,
    );
    await assert.rejects(
      ask('claude', 'bad-json'),
      /^Error: Claude Code could not answer\. Check the CLI version and sign-in in your terminal\.$/,
    );
    await assert.rejects(ask('opencode', 'overflow'), /output limit/);
    await assert.rejects(ask('claude', 'hang', AbortSignal.abort()), /cancelled/);
    await assert.rejects(ask('codex', 'hang', AbortSignal.timeout(150)), /cancelled/);
  });
});
