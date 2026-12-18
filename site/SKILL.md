---
name: gimmikghoul
description: Investigate Pokémon Champions doubles teams, unusual VGC sets, counterplay and switch-ins with Gimmikghoul. Use for a team critique, matchup, or reproducible offline experiment.
---

Start with the player's non-negotiable idea. Distinguish keeping a favourite from forcing its signature move. State assumptions when the player's rank, sheet visibility or likely opponents are unknown.

Use the local Gimmikghoul MCP tools, or run `node harness/tools.mjs TOOL` in the checkout with a JSON object on stdin. The CLI and MCP both return a result under `result`. For tool names run the CLI without arguments. Set up a fresh checkout with `npm ci` and `npm run prepare:lab` when authorized.

- `find_sets` takes a species string. Treat the archived sheets as inspiration. Their records belong to whole teams.
- `check_team` takes a six-set Showdown paste in team. Use Champions points. Check the intended Mega, entry effects, field, partner and available four before claiming a weakness.
- `get_example` accepts name torterra, lum, scarf, delphox or breaker. Its result is editable input to `compare_plans`. Keep exact four-slot order. The first two lead. A switch uses the reserve's position in those four.
- Hold each plan fixed across credible simultaneous replies. Include the punish for switching, a partner attack, or a defensive response. Compare a control that changes one decision. Limit a request to 1,024 simulated turns.
- `inspect_turn` takes one plan and one reply in their arrays, the original count and seed and a one-based trial. Use the event log to check the mechanism. Hidden choices seen after the fact cannot guide the original decision.

Revise the weakest assumption and run again. Report the observation available to the player, the line worth trying, a reply that breaks it, what the reserve spends, and a testable next question. Keep one-turn events distinct from game wins. Never claim an opponent frequency from a constructed panel. Credit sources and identify synthetic teams. Keep private pastes local unless the player requests sharing.
