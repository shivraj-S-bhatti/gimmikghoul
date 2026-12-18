import { test } from 'node:test';
import assert from 'node:assert/strict';
import { invoke } from './position.mjs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

test('local MCP discovers, edits, tests and inspects a switch outside the checkout', async () => {
  const client = new Client({ name: 'gg-test', version: '1.0.0' });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [fileURLToPath(new URL('mcp.mjs', import.meta.url))],
        cwd: tmpdir(),
      }),
    );
    const call = async (name, args) => {
      const x = await client.callTool({ name, arguments: args });
      assert.ok(!x.isError, x.content[0].text);
      return JSON.parse(x.content[0].text).result;
    };
    assert.equal((await client.listTools()).tools.length, 5);
    assert.equal((await call('find_sets', { species: 'Torterra' })).matching, 2);
    const d = await call('get_example', { name: 'lum' });
    const view = await call('check_team', { team: d.position.team });
    assert.equal(view.roster[3].multipliers.Ground, 0);
    const input = { ...d, plans: d.plans.slice(2), replies: [d.replies[1]], count: 2 };
    const matrix = await call('compare_plans', input);
    assert.equal(matrix.cells.length, 2);
    const w = await call('inspect_turn', { ...input, plans: [input.plans[1]], trial: 1 });
    assert.ok(w.log.some((l) => l.includes('ability: Drizzle')));
    assert.equal(w.end[0][0].hp, w.end[0][0].max);
    assert.ok(w.end[0][3].hp < w.end[0][3].max);
    assert.ok(
      (
        await client.callTool({
          name: 'compare_plans',
          arguments: { ...input, plans: ['switch 2, move protect'] },
        })
      ).isError,
    );
  } finally {
    await client.close();
  }
});
test('base typing stays separate from Mega form, malformed inputs fail closed', () => {
  const d = invoke('get_example', { name: 'delphox' }).result;
  const fox = invoke('check_team', { team: d.position.team }).result.roster[0];
  assert.equal(fox.multipliers.Ground, 2);
  assert.equal(fox.mega.abilities[0], 'Levitate');
  assert.throws(() => invoke('compare_plans', { ...d, count: 129 }));
  assert.throws(() => invoke('compare_plans', { ...d, plans: ['switch 3, switch 3'] }));
  assert.throws(() => invoke('compare_plans', { ...d, position: { ...d.position, us: [1, 2, 2, 4] } }));
});
