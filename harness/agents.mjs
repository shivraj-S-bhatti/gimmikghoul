// Local CLI logins belong to their respective clients. Never accept executable
// paths, command flags, environment variables or credentials from a browser.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir, homedir } from 'node:os';
import { join, delimiter } from 'node:path';

const clients = [
  {
    id: 'codex',
    name: 'ChatGPT via Codex',
    login: 'codex login',
    probe: ['login', 'status'],
    check({ out, err }) {
      const info = out + err;
      if (/not logged in/i.test(info)) return 'Sign in needed';
      if (/logged in using ChatGPT/i.test(info)) return 'Signed in';
      if (/logged in using API key/i.test(info)) return 'Configured';
    },
    args: [
      'exec',
      '--ephemeral',
      '--ignore-user-config',
      '--sandbox',
      'read-only',
      '--skip-git-repo-check',
      '-c',
      'web_search="disabled"',
      ...[
        'apps',
        'plugins',
        'hooks',
        'shell_tool',
        'image_generation',
        'view_image',
        'multi_agent',
      ].flatMap((name) => ['--disable', name]),
      '--color',
      'never',
      '-',
    ],
    // codex exec writes the final response to stdout and progress to stderr.
    reply: (out) => out,
  },
  {
    id: 'claude',
    name: 'Claude Code',
    login: 'claude auth login',
    probe: ['auth', 'status', '--json'],
    check({ out }) {
      const status = JSON.parse(out);
      if (typeof status.loggedIn === 'boolean') return status.loggedIn ? 'Signed in' : 'Sign in needed';
    },
    args: [
      '--print',
      '--safe-mode',
      '--tools',
      '',
      '--strict-mcp-config',
      '--no-session-persistence',
      '--output-format',
      'json',
    ],
    reply(out) {
      const response = JSON.parse(out);
      if (!response.is_error && response.type === 'result') return response.result;
    },
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    login: 'opencode auth login',
    probe: ['auth', 'list', '--format', 'json', '--standalone'],
    check({ out }) {
      const list = JSON.parse(out);
      if (Array.isArray(list)) return list.length ? 'Configured' : 'Sign in needed';
    },
    args: ['run', '--standalone', '--agent', 'gimmikghoul', '--format', 'json'],
    env: {
      OPENCODE_DISABLE_AUTOUPDATE: '1',
      OPENCODE_DISABLE_PROJECT_CONFIG: '1',
      OPENCODE_CONFIG_CONTENT: JSON.stringify({
        agent: {
          gimmikghoul: {
            mode: 'primary',
            permission: { '*': 'deny' },
          },
        },
      }),
    },
    reply(out) {
      const events = out
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => JSON.parse(line));
      if (events.some((event) => event.type === 'error')) return;
      return events
        .filter((event) => event.type === 'text')
        .map((event) => event.part?.text)
        .join('\n');
    },
  },
];

function environment(client) {
  const keys = [
    'HOME',
    'USER',
    'TMPDIR',
    'CODEX_HOME',
    'CLAUDE_CONFIG_DIR',
    'XDG_CONFIG_HOME',
    'XDG_DATA_HOME',
    'XDG_CACHE_HOME',
    'XDG_STATE_HOME',
  ];
  return {
    ...Object.fromEntries(keys.filter((k) => process.env[k]).map((k) => [k, process.env[k]])),
    PATH: [
      ...(process.env.PATH || '').split(delimiter).filter(Boolean),
      join(homedir(), '.local', 'bin'),
    ].join(delimiter),
    ...client.env,
    NO_COLOR: '1',
  };
}

async function invoke(client, args, { prompt = '', signal, timeout }) {
  const cwd = await mkdtemp(join(tmpdir(), 'gimmikghoul-'));
  try {
    return await new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new Error('Agent request cancelled.'));
      const grouped = process.platform !== 'win32';
      const child = spawn(client.id, args, {
        cwd,
        shell: false,
        detached: grouped,
        stdio: 'pipe',
        env: environment(client),
      });
      let size = 0,
        failure;
      const out = [],
        err = [];
      function stop(message) {
        if (failure) return;
        failure = new Error(message);
        if (!child.pid) return;
        try {
          if (grouped) process.kill(-child.pid, 'SIGKILL');
          else child.kill('SIGKILL');
        } catch {
          /* Already exited. */
        }
      }
      const cancel = () => stop('Agent request cancelled.');
      signal?.addEventListener('abort', cancel, { once: true });
      const timer = setTimeout(() => stop('Agent timed out. Try a shorter question.'), timeout);
      for (const [stream, buffers] of [
        [child.stdout, out],
        [child.stderr, err],
      ]) {
        stream.on('data', (bytes) => {
          size += bytes.length;
          if (size > 1024 * 1024) return stop('Agent exceeded the output limit.');
          buffers.push(bytes);
        });
      }
      child.once('error', (e) => {
        failure = Object.assign(new Error('Could not start ' + client.name + '.'), { code: e.code });
      });
      child.once('close', (code) => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', cancel);
        if (failure) reject(failure);
        else resolve({ code, out: Buffer.concat(out).toString(), err: Buffer.concat(err).toString() });
      });
      child.stdin.on('error', () => {}); // Early exits close the input pipe.
      child.stdin.end(prompt);
    });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

export async function providers() {
  return Promise.all(
    clients.map(async (client) => {
      const { id, name, login } = client;
      let installed = true,
        status = 'Check sign-in';
      try {
        const result = await invoke(client, client.probe, { timeout: 6000 });
        status = client.check(result) || status;
      } catch (error) {
        if (error.code === 'ENOENT') {
          installed = false;
          status = 'Not installed';
        }
      }
      return { id, name, installed, login, status };
    }),
  );
}

export async function ask(id, prompt, signal) {
  const client = clients.find((candidate) => candidate.id === id);
  if (!client) throw new Error('Unknown agent.');
  if (typeof prompt !== 'string' || !prompt.trim() || Buffer.byteLength(prompt) > 32768)
    throw new Error('Send a nonempty question up to 32 KiB.');
  const { code, out } = await invoke(client, client.args, { prompt, signal, timeout: 90000 });
  if (code === 0) {
    try {
      const answer = client.reply(out)?.trim();
      if (answer) return answer;
    } catch {
      /* Never forward CLI diagnostics or raw JSON. */
    }
  }
  throw new Error(
    client.name + ' could not answer. Check the CLI version and sign-in in your terminal.',
  );
}
