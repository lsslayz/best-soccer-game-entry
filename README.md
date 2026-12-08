# best-soccer-game-entry

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/lsslayz/best-soccer-game-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/lsslayz/best-soccer-game-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Aurora Cup — 5-a-side Soccer: a complete, original 2D arcade soccer game that plays offline in a desktop browser from its own files. You are **Azure FC** (blue) against **Crimson FC** (red) in a 2-minute, 5-a-side match on a night pitch under floodlights.

## Run it

```sh
node serve.ts
# game/ is on http://localhost:8080
```

Open `game/index.html` in a desktop browser, or serve it locally as above.

- **WASD / arrow keys** — move (the yellow ring marks your player; control switches to the teammate nearest the ball when you defend)
- **Hold SPACE, release** — charge and shoot at the goal
- **X** — pass to a teammate upfield
- **Click the pitch** — pass toward the mouse
- **Shift** — sprint · **P** — pause · **M** — mute · **R** — restart after full time

## What is in the game

- A full pitch: striped grass, halfway line, centre circle, penalty boxes and arcs, two goals with nets
- Two teams of five (goalkeeper, defenders, midfielder, forward) with distinct shirts and numbers, plus a ball with spin and a trail
- A scoreboard with both teams and the score, and a match clock — the match ends at 0:00 with a full-time result screen
- Computer opponents that chase, support, dribble, pass and shoot; a goalkeeper that tracks the ball and rushes out to smother it
- Goal celebrations with confetti, screen shake and a crowd cheer, kickoffs after every goal, and WebAudio sound effects generated in code (no audio files, no network requests)

## Layout

- `game/index.html` — the page; `game/src/` — the source, one job per file: `config.js` (pitch, teams, rules), `audio.js` (synth sound), `physics.js` (players, ball, collisions, goals), `ai.js` (team behaviour), `render.js` (everything drawn), `main.js` (loop, input, match flow)
- `main.ts` — hands the game in (copies `game/` and `screenshots/` to `/output` and writes `dossier.json`)
- `screenshots/` — 4 real renders of the game
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4epkaf1m&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
