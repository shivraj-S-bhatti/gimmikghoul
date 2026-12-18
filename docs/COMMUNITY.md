# Gimmikghoul | What survives a change of plan?

**Keep the part the player loves. Find the smallest change that makes them play differently. Give the next player a way to prove you wrong.**

The shared object is a playable question. Someone brings a moment from a game, another person finds a counterexample, a third finds a new use for the same pair. Each keeps credit for their part. Most people should be able to contribute without touching code.

## One team, two perfectly reasonable requests

A demonstration by pokeaim of Hisuian Typhlosion and Tsareena inspired this example. Imagine the player says “I want one big Eruption.” Give them this puzzle. Typhlosion and Tsareena face Basculegion and Garchomp. Frisk shows Lum Berry on Garchomp. Queenly Majesty can deny Aqua Jet. What else could spoil Eruption?

**Rock Slide can get there first.** Scarf Tsareena can slow this Garchomp with Low Sweep. In our constructed Regulation M-D position, Typhlosion lived through the turn 64 times out of 64 with either Low Sweep or Zen Headbutt. Yet it fired Eruption from full HP 64 times with Low Sweep and only nine with Zen Headbutt. In the other 55 trials it fired after damage 42 times and never fired 13 times.

Now change the request to “I want to win with these two.” Both targets resist Fire. Try Shadow Ball into Basculegion while Tsareena aims Triple Axel at Garchomp. The pair gets to abandon its signature move while keeping the reason the player likes the team. These are [simulator counts](../research/evidence/turns-md.json) for [constructed sets](../harness/studies.mjs), each out of 64. Garchomp always picks Rock Slide.

| Frisk reveals | Basculegion picks | Full HP Eruptions with Low Sweep | Typhlosion survives that line | Both foes faint to Shadow Ball + Triple Axel | Typhlosion survives that line |
|---|---|---:|---:|---:|---:|
| Lum Berry | Aqua Jet | 64 | 64 | 44 | 64 |
| Lum Berry | Wave Crash | 64 | 0 | 48 | 62 |
| Lum Berry | Protect | 64 | 64 | 0 | 64 |
| Choice Scarf | Aqua Jet | 2 | 64 | 33 | 64 |
| Choice Scarf | Wave Crash | 2 | 0 | 35 | 52 |
| Choice Scarf | Protect | 2 | 64 | 0 | 64 |

In this panel both foes fainted zero times with Eruption plus Low Sweep. Against Protect, Shadow Ball fails. Triple Axel still removes Garchomp in 44 Lum trials or 39 Scarf trials. The price is Choice lock on both of our attackers. What can switch in next? That question needs another turn. A double KO says nothing by itself about the final result.

Frisk is the crucial distinction. You can condition your choice on the item you saw. You cannot condition it on which move Basculegion is about to choose. Practice committing once against all three. Then add a reply that hurts your favourite plan.

The most interesting moment in the supplied pokeaim transcript is when the player *wants* Primarina to faint so Typhlosion can enter safely. Blocking a priority move could strand the partner. A useful agent should notice when protecting the current board gets in the way of creating the next one. That case remains a proposed multi-turn test. The transcript is a lead for investigation and the synthetic turns above are our own.

## Put the rules where an agent can use them

Ask “will **this attack** hit **this form** when it resolves?” Model a transition with prerequisites, an effect and exceptions. Distinguish team sheet, planned mode, announced action, realized state and opponent knowledge. A player's usual Mega choice is a prior until the choice resolves.

| Delphox beside Psychic Surge Indeedee | Levitate blocks Earthquake | Expanding Force hits both | Delphox lives |
|---|---:|---:|---:|
| Stay in base form | 0 | 64 | 0 |
| Mega Evolve | 64 | 0 | 64 |
| Mega Evolve, opposing Excadrill has Mold Breaker | 0 | 0 | 0 |
| Mega Evolve, Scarf Indeedee uses Gravity first | 0 | 64 | 0 |

These findings apply to these specific sets and actions. A [Mega Delphox with Levitate](https://www.smogon.com/dex/champions/pokemon/delphox/) gives up grounded benefits. Mold Breaker lets Excadrill ignore Levitate for its attack. Gravity changes grounding for both moves. Both exceptions end in a faint but only Gravity unlocks the spread attack. A single “weak to Ground” flag throws that distinction away.

The same discipline applies to a “59 of 70” Metagross claim. [Psychic Fangs](https://www.smogon.com/dex/champions/moves/psychic-fangs/) has 85 base power. Multiplying by 1.3, 1.3 and 1.5 gives a nominal 215.475 before STAB and engine rounding. Indeedee spends its action on Helping Hand **or** Follow Me. In study `support`, Earthquake damaged Mega Metagross on all 64 trials in both cases. Focus Sash Excadrill survived both. This cannot settle the original count.

To audit that headline, pin the 70 targets, date, format, actual defensive sets, allowable ally turns, damage rolls, full-HP items and which move the attacker can select. Publish three columns per target — guaranteed KO, possible KO and probability of getting to use the move. Keep a best-move-per-target ceiling separate from one choice made under uncertainty. The September M-C summary here contains only 60 species and marginal set frequencies. The missing joint sets and reference population leave the headline unverified.

## How the pieces fit

```text
player goal + permitted changes + source
    -> proposed plan and competing explanation
    -> format validator -> state before the decision -> public view for each actor
    -> commit choices -> pinned engine -> event log -> measured outcomes
    -> compare replies -> show one turning point -> player keeps, revises or rejects
                  ^                                      |
                  +-------- community challenge ----------+
```

**Working today.** The [theory workbench](../workbench/theory.mjs) tracks hypotheses and checks. [Turn Lab](../site/lab/) uses the [current Champions doubles season](SEASONS.md). The separate M-D command line below provides a small set of turn studies, bot observations, replayable choices and event counts. It uses a [pinned Showdown revision](https://github.com/smogon/pokemon-showdown/tree/7aa073fb2e466ad984fa24619312f87e42543a46). The browser's chat clients have tools disabled. A repo-aware Claude Code or Codex session can run these commands directly. There is no autonomous browser control of bots.

**Next design.** Give both clients the same small set of read-only tools backed by these functions. Retrieve a source with its context, resolve a state, list legal actions, run a paired change, find a witness and find a counterexample. Return engine version, exact input, count, denominator, exceptions and a short log excerpt. Keep public observations separate from the evaluator's hidden worlds. A graph can find analogies. Only the pinned engine settles an engine claim. Compare any suspected discrepancy with a cartridge replay.

A useful instruction for a repo agent is

> Preserve the player's chosen pair. Find one way to enable their plan and one way to use the same pieces when it fails. Before reading the opponent's reply, commit to moves using only the offered information. Run each against the same replies. Find a case where your proxy succeeds and the player still loses something important. Lead with what the player saw, what to try, what punishes it and what you could not measure. Link the study.

## What to optimize

Let I be what the player knows, h a hidden set, a our joint action, b a simultaneous reply and z the game randomness. For goal g choose an observable outcome u. Estimate

```text
Q_g(a | I) = Σ_(h,b) P(h,b | I) E_z [u_g(engine(h,a,b,z))]
Δ_g(a,c | h,b) = mean_z [u_g(h,a,b,z) − u_g(h,c,b,z)]
```

A player can use the best action for each **observed** I. Averaging the best action after seeing every hidden reply gives an oracle ceiling. It overstates playable value. For example, at the Lum board against just Aqua Jet and Wave Crash, let p be the chance of Wave Crash. In this sample Low Sweep plus Eruption delivers the full-power attack with probability 1 under either reply, while the survival estimate is 1 − p. The coverage line estimates survival at 1 − 2p/64. Nobody measured p here. Show the rows until there is a justified distribution. This also tells us exactly which frequency would be worth collecting.

Pair starting seeds across actions. Different action paths can consume randomness in a different order. Each study uses 64 seeds, with repeated positions across studies. Estimate uncertainty across independently sampled teams or players for population claims. Hold back opponents, pilots and random seeds before selecting a favourite. Report opportunity frequency, attempted action, realized effect, and the change in match outcomes separately. For end-to-end comparisons retain games where the situation never occurred. These studies address one-turn effects only.

**Creativity test.** Fix a player's constraints and an equal simulation budget. Compare the same tools with and without an agent. Keep plans with different consequences across opponent replies. Group duplicates by what enables the plan, what it spends and what breaks it. Keep alternatives when neither dominates on the player's goals. Ask players blind which idea they would actually try, whether it was new to them, then check whether they use it later or recognize the idea on a fresh board. Count independently reproduced, player-adopted mechanisms per hour. Track factual errors and dropped favourite Pokémon alongside that count. More generated text earns nothing.

## How people join

| Player arrives with | First exchange | What they can leave behind |
|---|---|---|
| A new player's loss | Predict which move interrupts the combo. Show one turn, then change the item and try again. | The misconception that made a good lesson |
| A favourite Pokémon | Name the part worth keeping. Show a support line and a surprise attack using the same slots. | A fork that preserves their idea |
| A tournament matchup | Lock sheet visibility and format, commit before revealing replies, practise a bad response | A specific counterexample or a set range |
| A creator's experiment | Annotate the moment they changed their mind. Credit the builder separately from the demonstrator. | A linked challenge with a timestamp |
| A bot or research question | Pick from a public observation. Compare identical actions against multiple replies and inspect failures. | A policy adapter, reproducible fixture or mechanics correction |
| Local metagame knowledge | Identify event, date, region, sample and missing information | An update to one assumption |

Let people switch depth by asking “show me why”, “let me play it” or “give me the test”. Keep raw logs one step away. For practice, ask for their prediction before showing the answer. Invite contributions from the point where a person disagrees.

**Community process.** Start with a [small issue](../.github/ISSUE_TEMPLATE/idea.md). Link remixes to the parent. Keep builder, demonstrator, tester, challenger and translator credit separately. A maintainer can accept an interesting question immediately. Mark an engine result reproduced only after a second person reruns it. Keep counterexamples next to the original, including ones that fail to replicate. Publish a weekly challenge with one open question and invite translated answers. Keep competition play and private logs outside the service.

**Keeping current.** A maintainer should review new public reports, patches and event sheets by format. For example, [The Battle Room's discussion at 24:27](https://www.youtube.com/watch?v=QXQ1Gn3jpzQ&t=1467s) links a flying partner to Earthquake, then raises High Horsepower in the presence of Rillaboom. That suggests a test of actual move choice by partner and field. A mention supplies a hypothesis. Estimate prevalence from dated joint sets or observed moves with denominators and missingness. Distinguish open-sheet events from closed-sheet ladder play. On a rules patch retest affected mechanics. On a usage shift reweight old rows only where there is support, and queue unseen sets. Keep old versions available. No live ingestion service runs here.

**Release decision.** This checkout has no root code license. My recommendation is a permissive license for original code after ownership review, separate opt-in terms for contributed examples and explicit third-party attribution. Preserve upstream terms on engines, weights, artwork and source material. Keep originals linked and keep private replays local. Choosing and applying the license is an owner decision.

## Run it from Claude Code, Codex or a shell

From the repository root with Node 22.18 or newer, use a POSIX shell. Preparation downloads one checksum-pinned engine. Subsequent turn studies run offline.

```sh
npm ci
npm run prepare:md
npm run -s studies -- form
npm run -s studies -- breaker
npm run -s studies -- gravity
npm run -s studies -- priority --raw
npm run studies:verify
```

To change a fixture without modifying the repository, export it and pipe the changed JSON back. The engine validates both sixes. Keep the subject in the first active slot, both replies equal, and the board within the supported one-turn cases. The raw engine's legacy success boolean measures a simple goal such as survival. The study summary separately measures move-time events.

```sh
npm run -s studies -- punish --input |
  node -e 'const d=JSON.parse(require("node:fs").readFileSync(0)); d.input.seed=92371; d.input.count=128; console.log(JSON.stringify(d))' |
  npm run -s studies -- -
```

This seed check produced 128 full-health Eruptions with Low Sweep and zero Typhlosion survivors. The other branch had 27 full-health Eruptions. This checks seed sensitivity on the same board.

### Bring a bot

```sh
npm run -s studies -- priority --offer |
  node harness/example-bot.mjs knockouts |
  npm run -s studies -- priority --panel
```

Replace the middle command with your own trusted program in any language. The [example policy](../harness/example-bot.mjs) is a scripted specialist. Try its `eruption` objective too. A bot reads one JSON object containing protocol `gg-turn-1`, format, turn, the player's Showdown request and events visible to that player from lead reveal. It replies once on stdout with a JSON object like

```json
{"action":"move shadowball 1, move tripleaxel 2"}
```

The numbers target opposing positions. Each command controls one active Pokémon in order. Log diagnostics to stderr. `--score` compares to the first stored line against one reply. `--panel` holds the bot's choice fixed across matching observations, reporting bot first and reference second. Invalid moves fail. The initial observation comes from the first seed. Keep panels to positions where the decision-relevant information stays fixed across seeds. No switches, mid-turn selections, hidden test set, full battles or remote execution. Local pipes do not sandbox programs. Any public evaluation would require isolated workers with no secrets, limited resources, network disabled and unseen fixtures.

### Find existing projects

```sh
npm run -s bots
npm run -s bots -- poke-env
npm run -s bots -- --all
```

The [pinned pkmn/ai project list](https://github.com/pkmn/ai/blob/f335ec5618aa2b687c62c1fbbf724b6fa2a445f4/static/projects.yml) contains 124 entries, 70 with a source field. The default text search for VGC or doubles returns 11, eight with source links. This includes frameworks and engines. The local search caches metadata on first use and never installs a project. Directory credit goes to [pkmn/ai contributors](https://github.com/pkmn/ai) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Start adapter review with [Nolelle's VGC project](https://github.com/Nolelle/pokemon-vgc-ai). For each project record format, visibility, action space, commit, weights, redistribution terms and CPU budget. Promote a directory entry to runnable only after a maintainer validates its adapter against public observations, legal moves and a deterministic replay. Publish failures as well. Give each bot a role such as a weather specialist, a human imitation or a worst-case responder. Compare disagreements to pick good practice positions. Currently only the bundled example has been exercised here.

## Next experiment

Give builders a pair they care about and the same budget. Randomly assign the order in which they see tool-only and agent-assisted suggestions on matched, different boards. Hide the origin, log prior familiarity and ask for one remix. A week later, show a new opponent that breaks the original trick. Can the player find a useful second plan unaided? Measure within-player differences and uncertainty across players. That is the first evidence I would want before training a model to generate more ideas.
