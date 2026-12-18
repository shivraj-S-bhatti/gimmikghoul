# Champions doubles season updates

Turn Lab serves one current season. The browser, validator, simulator and chat brief share the same format and engine. The CLI can replay archived studies. Gimmikwatch, the whitepaper and the September usage dataset describe their original periods.

## Release process

1. Check the [official ranked schedule](https://www.pokemon.com/es/noticias/el-reglamento-m-d-ya-esta-disponible-en-pokemon-champions) and [Showdown formats](https://github.com/smogon/pokemon-showdown/blob/master/config/formats.ts). Record a successor in [seasons.mjs](../harness/seasons.mjs) with UTC start, exclusive end, official link, format ID, reviewed engine commit, archive SHA-256 and a separate cache directory. Preserve existing engine pins.
2. Before rollover, use the new label in `GG_REGULATION=<label> npm run prepare:lab` and `GG_REGULATION=<label> node --test harness/engine.test.mjs`. Check at least one changed legality case and the effects on all five example explanations. Keep historic studies pinned.
3. At rollover, run `npm run prepare:lab`, `node harness/snapshots.mjs`, `node scripts/team-index.mjs`, `npm run lab:verify` and `npm run season:check`. Review the regenerated examples, then release the changes and restart the local server. If there is no verified season, the app refuses new runs. A stale client must refresh.
4. When enabled on the default branch, the [daily workflow](../.github/workflows/season.yml) fails on a featured-format mismatch, stale snapshots, or an unregistered successor in the final 14 days. It only reads upstream format metadata. A maintainer approves and deploys engine updates. Team usage and tournament results have a separate refresh cycle.

## Historical replay

For a saved M-C export, run

```sh
GG_REGULATION=M-C npm run prepare:lab
GG_REGULATION=M-C node harness/engine.mjs - < experiment.json
```

The M-D research suite uses `npm run prepare:md` followed by `npm run studies:verify`. Neither replay path changes what players see.
