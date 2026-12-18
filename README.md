# ![Gimmikghoul — Pokémon Champions team workshop](brand/readme.png)

**[Open the workshop](https://shivraj-s-bhatti.github.io/gimmikghoul/)** · [Try Torterra](https://shivraj-s-bhatti.github.io/gimmikghoul/torterra.html) · [Read the one-page paper](site/gimmikghoul.pdf)

Paste six Pokémon Showdown sets. Pick the Pokémon you want to keep. Compare drafts side by side, check type weaknesses and see how tournament players built around your favourite.

## How it works

![A player or agent drafts alternatives using team reports, mechanics and archived sheets. The local harness tests one turn against different replies. Players can share a counterexample and fork the experiment. Automated search, a bot arena and transcript and replay feeds are planned.](visuals/architecture.svg)

## Run locally

With Node 22.18 or newer, run these commands from the repository root.

```sh
npm ci
npm run prepare:lab
npm run lab
```

[Open Turn Lab](http://127.0.0.1:4336/lab/) to replay a turn and change either side’s moves. Trials measure what happened that turn. They don’t estimate match win rates.

[Connect your agent](docs/AGENTS.md) · [Agent skill](.agents/skills/gimmikghoul/SKILL.md) · [Bring a bot](docs/COMMUNITY.md) · [Share an idea](CONTRIBUTING.md)

[Metagame report](https://shivraj-s-bhatti.github.io/gimmikghoul/report.html) · [Reproduce the experiments](docs/EXPERIMENTS.md) · [Sources](research/CITATION_TREE.md) · [Art credits](brand/ATTRIBUTION.md)
