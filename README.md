<p align="center"><img src="brand/gimmighoul-scientist-v2.png" width="220" alt="Gimmighoul scientist with coin spectacles, lab coat and clipboard"></p>

# Gimmikghoul

**Give a strange team idea somewhere to grow.**

Gimmikghoul is a community experiment in agent-assisted Pokémon teambuilding. Bring an unusual core, a surprising interaction, or a team you cannot quite make work. Explore what enables it, which opponents matter, what it costs, and which alternative preserves the idea.

[Open the team workshop](https://shivraj-s-bhatti.github.io/gimmikghoul/) · [One-page paper](site/gimmikghoul.pdf) · [Torterra teams](https://shivraj-s-bhatti.github.io/gimmikghoul/torterra.html) · [Local MCP and CLI](docs/AGENTS.md) · [Agent skill](.agents/skills/gimmikghoul/SKILL.md)

Paste six Showdown sets, keep a favourite, compare edits and export the original and draft for an agent. The browser handles team differences, archived examples and a type chart. Use the local engine for legality and optional experiments. Run `npm ci && npm run prepare:lab`, then `node harness/tools.mjs` for the available commands. No hosted MCP server is required.

[Explore the visual direction](visuals/README.md) · [Research lineage](research/CITATION_TREE.md) · [Current technical walkthrough](workbench/jit/BLOG.md) · [Contribute an idea](CONTRIBUTING.md)

## Community studies

[Try the Typhlosion puzzle, test Delphox, or bring a bot](docs/COMMUNITY.md) · [Inspect 15 Regulation M-D experiments](research/evidence/turns-md.json)

After `npm ci`, run `npm run prepare:md` and `npm run -s studies -- priority`. Research studies pin their original rules. Turn Lab follows the [current Champions doubles season](harness/seasons.mjs). Search project links with `npm run -s bots`.

## Turn Lab

[Read the two-page paper](site/lab/whitepaper.pdf) · [Inspect the five experiments](harness/examples.mjs)

Can Sneasler set up through Sleep Powder? Start with the turn where both lines used Swords Dance and only one stayed awake. Then try Incineroar’s Fake Out and Raichu’s reply.

```sh
npm ci
npm run prepare:lab
npm run lab
```

Open [Turn Lab](http://127.0.0.1:4336/lab/). Requires Node 22.18 or newer. The first build downloads a pinned Pokémon Showdown archive. The simulator then runs offline. The Pages version under `site/lab/` shows saved trials. Editing and client connections run locally.

- Choose a matchup, then select either result to see the same starting seed on each side. Click a Pokémon to inspect the starting set. The turn log summarizes selected events. Expand the engine log for the underlying turn.
- **Edit & run** creates a copy in this session. Paste six Showdown sets on each side with Champions points. Pick two leads and two reserves per side. Choose both sides’ moves for each line. Turn Lab simulates the first turn under the current Champions doubles rules. Mid-turn replacement choices are unsupported. Each line scores the selected lead against one goal. No game win probability is estimated.
- **Export** saves the input, paired counts and logs. Export before reloading. Run `node harness/engine.mjs - < experiment.json` to replay the file, or supply a case number from 1 to 5. Run `npm run lab:verify` to check the engine and client adapters and reproduce the saved examples. For older exports, set `GG_REGULATION` to the recorded season for preparation and CLI replay. See the [season update procedure](docs/SEASONS.md).
- **Chat** can copy a brief or call a local client. Sign in through your terminal with `codex login`, `claude auth login` or `opencode auth login`. Review context before sending. Your selected provider receives the input teams, results, selected trial, recent chat and your question and may charge for usage. OpenCode may retain chats locally. The CLI tool restrictions do not provide OS isolation. Stop the loopback server with Ctrl+C after use.

## Gimmikwatch: the Reg M-C meta as a market of plans

**[Read the report](https://shivraj-s-bhatti.github.io/gimmikghoul/report.html)** · [Explore the charts](https://shivraj-s-bhatti.github.io/gimmikghoul/explore.html) · [Thesis and math](https://shivraj-s-bhatti.github.io/gimmikghoul/thesis.html) · [Harness and data](https://shivraj-s-bhatti.github.io/gimmikghoul/data.html)

Why the same six Pokémon went 15-2 and 0-8 at Nice Regionals (2027 season, October 2026), read through 3,004 anonymised open team sheets from Frankfurt, Louisville and Nice. Dictionary learning finds 16 plans players already name. Match records show which plans beat which, including rock-paper-scissors cycles. A plan's change in value between events splits exactly into per-opponent terms, which is how "why now" gets answered.

```sh
npm ci && npm run prepare:data                                       # pinned Showdown Champions engine
node meta/events.mjs                                                 # normalise and anonymise sheets
uv run --with numpy --with scikit-learn python -I meta/plans.py      # plans, matchup model, cycles, map
node meta/cases.mjs && node meta/mechanics.cjs                       # every report number, engine checks
```

| Path | What it is |
|---|---|
| [`meta/`](meta/) | The harness: events → plans → cases → mechanics |
| [`site/`](site/) | The static site, deployed to GitHub Pages on push |
| [`site/data/`](site/data/) | Anonymised teams and matches (CSV, JSON), learned plans, report numbers |
| [`workbench/jit/`](workbench/jit/) | The just-in-time idea graph in FalkorDB |

The numbers were cross-checked in an independent Codex review, which also caught claims the data couldn't support (they're corrected on the site). Limits: Day 1 records only for most comparisons, small samples for the exact six (18 players), and no leads, brought four, spreads or turn logs in open sheets.

## Where we are

The runnable starting point builds a FalkorDB graph around an attributed Alcremie / Mega Garchomp Z team, retrieves move candidates from a pinned Champions engine, and attaches selected native calculator results. A separate file-based theory loop preserves revisions and identifies stale receipts. These are useful pieces of the intended workbench; the full interactive theory system in the storyboards is proposed.

The first experiment has not established a graph advantage, competitive win-rate improvement, or autonomous discovery. The next job is to find which representations actually help players and agents create better ideas. [Research agenda](research/AGENDA.md).

## Try the current experiment

Requires Node 22.18+ and, for the graph, Docker Compose. The catalog and examples are pinned to a September 2026 Champions snapshot; they do not follow today's regulation automatically.

```sh
npm ci
npm test
# Read recorded theory evidence without installing the game engine:
node workbench/theory.mjs read data/theories/memento-staraptor/theory.json
```

For a fresh local installation:

```sh
docker compose --profile explore up -d --build --wait
npm run prepare:data
node workbench/tools/prepare-calculator.mjs
# Step 1 clears ONLY the selected demo graph (default: gk_gimmikghoul).
for step in 1 2 3 4 5 6; do npm run demo:jit -- "$step"; done
node scripts/experiment-sprites.mjs gk_gimmikghoul
```

Open **http://localhost:4319**, choose `gk_gimmikghoul`, and explore:

```cypher
MATCH p=(:Mon)-[:CAN_LEARN]->(:Move)-[:ENABLES]->(:Mon) RETURN p
```

If the earlier Pokémon lab database is already running on ports 6388/4319, reuse it and skip Docker startup. This repo's new graph name keeps the existing `gk_jit` demonstration intact. Database and Browser ports bind to localhost, the DB stays writable, and Docker stores its data in a persistent volume. Do not run `down -v` unless you intend to erase that installation's data.

[Six-step explanation](workbench/jit/README.md) · [Calculator adapters](workbench/tools/README.md) · [Agent connection](workbench/mcp/README.md) · [Revision example](data/theories/memento-staraptor/README.md)

## Intended workbench

![Intended reasoning fabric](visuals/intended-data-fabric.png)

A mechanics layer describes what can happen. A temporal layer records which teams and ideas were observed, where, and under which rules. An idea layer connects goals to alternative routes, joint requirements, costs, and counterplay. Agents create temporary projections of that material; a player sees a small, legible map of the decision in front of them.

We can build and use one useful loop at a time. See the [vision](docs/VISION.md) and [two storyboards](visuals/README.md).

## Origins and credits

The demo attributes its seed team to London Faust, presented by Aaron Zheng. Its source locator is incomplete; finding the exact public video is an open contribution.

We reuse Pokémon Showdown, Smogon's calculator and FalkorDB. Research references and executable dependencies are distinguished in the [citation tree](research/CITATION_TREE.md). Pokémon names and artwork belong to their respective owners; this is an independent fan research project. See [asset attribution](brand/ATTRIBUTION.md).
