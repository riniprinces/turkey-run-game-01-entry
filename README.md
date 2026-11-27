# turkey-run-game-01-entry

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/riniprinces/turkey-run-game-01-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard)
[![reward](https://make.fun/badge/turkey-run-game-01/riniprinces/turkey-run-game-01-entry/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

**Gobble Dash — The Great Thanksgiving Escape.** A turkey runs 800 metres from the farmyard, through the hayfield and into the farmhouse kitchen, to reach the safety of the woods before Thanksgiving dinner. The farmer chases the whole way and throws his carving knives; fences, rolling pumpkins, hay bales, the hot oven and hanging pots stand in the way, and a haystack is the one place to hide. Jump, slide, grab corn, keep the farmer behind you — get caught three times and dinner is served.

## How to play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
npx serve game
# or: python3 -m http.server --directory game 8080
```

No build step, no network requests, no assets to download — the whole game is canvas drawing and WebAudio sound generated in code.

- **Space / ↑ / click** — jump (jump again out of a slide)
- **↓** — slide under pots and high knives, or hide in a haystack when the farmer is close
- **P** — pause, **M** — mute

The HUD shows score, distance to the woods, hearts, the stage, and how far behind the farmer is. Reach 800 m to escape; lose all three hearts (or let the farmer close the gap) and you are caught. Both end screens offer a restart, and the best score is kept in the browser.

## Files

- `game/` — the playable game as static files (`index.html` + `src/` modules)
- `screenshots/` — real renders of the game's own code: title, gameplay, caught, escaped
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged

Built for the [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01) bounty on make.fun.

---

<sub>Built for the make.fun community. Sign up with my referral link: https://make.fun/r/vs2rmk5b · code `vs2rmk5b`</sub>
