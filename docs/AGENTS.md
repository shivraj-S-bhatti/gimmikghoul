# Use Gimmikghoul in your own agent

Clone [the repository](https://github.com/shivraj-S-bhatti/gimmikghoul), review the code, then run in its root with Node 22.18 or newer.

```sh
npm ci
npm run prepare:lab
node harness/tools.mjs
```

Preparation downloads the pinned engine. The five tools subsequently run offline. The local server uses standard input and output with the [official MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk). It opens no network listener, needs no account, and accepts no paths or shell commands. Your agent provider may still receive your prompt and tool results. Use public or synthetic teams when that matters.

## Connect a client

Run one command from this checkout for the client you use. Restart the client afterwards.

```sh
codex mcp add gimmikghoul -- node "$PWD/harness/mcp.mjs"
claude mcp add --scope local --transport stdio gimmikghoul -- node "$PWD/harness/mcp.mjs"
```

[Codex](https://developers.openai.com/codex/mcp/) and [Claude Code](https://code.claude.com/docs/en/mcp) have separate registration scopes. For [Gemini CLI](https://geminicli.com/docs/tools/mcp-server/) and clients with an mcpServers map, merge this entry using your absolute path.

```json
{"mcpServers":{"gimmikghoul":{"command":"node","args":["/absolute/path/to/gimmikghoul/harness/mcp.mjs"]}}}
```

[OpenCode](https://opencode.ai/docs/mcp-servers/) uses a different shape in opencode.json.

```json
{"mcp":{"gimmikghoul":{"type":"local","command":["node","/absolute/path/to/gimmikghoul/harness/mcp.mjs"],"enabled":true}}}
```

Other local stdio clients can start the same Node entry point. Use a full Node path if a GUI client cannot find it. A remote-only client cannot launch a local process. The [Agent Skill](../.agents/skills/gimmikghoul/SKILL.md) gives compatible agents the procedure. See the [skill specification](https://github.com/agentskills/agentskills) and [MCP examples](https://github.com/modelcontextprotocol/servers). The optional FalkorDB graph service is independent.

## Try one question

> Keep Torterra. Find historical sets and check their assumptions against M-D. Keep the parts of the team I like. Compare what the two drafts gain or lose. Separate historical evidence, type-chart checks and speculation.

Or run this from any shell with Node.

```sh
echo '{"species":"Torterra"}' | node harness/tools.mjs find_sets
echo '{"name":"torterra"}' | node harness/tools.mjs get_example |
  node -e 'process.stdout.write(JSON.stringify(JSON.parse(require("node:fs").readFileSync(0)).result))' |
  node harness/tools.mjs compare_plans
```

`get_example` returns a position, plans, replies, trial count and seed. Use the result object directly. Pass the selected six as `{"team":"..."}` to `check_team`. The order arrays contain original sheet numbers. Commands use active positions 1 and 2, opposing targets 1 and 2, allied targets −1 and −2 (ASCII minus), and reserve positions 3 and 4 in the selected four. A line like `switch 3, move tripleaxel 2` withdraws the left lead and aims Triple Axel at the opposing right slot. Include one command per lead. No mid-turn selections.

`compare_plans` crosses up to four plans with five replies and up to 128 trials each, capped at 1,024 turns. Each member stays in its original selected-four position in the report even after a switch. Losses count fainted members, including replacements. Mean HP includes zeros. For `inspect_turn` keep a single plan and reply, reuse the count and seed and add a one-based trial number. Logs are evaluator evidence and include private information. A panel is a stress test. No model has estimated reply probabilities.

Full worked data live in [position.json](../site/research/position.json) and [torterra.json](../site/research/torterra.json). Recreate both with `node scripts/publish-matrix.mjs` under the original M-D engine. Compare the committed files before replacing them.
