# Codex — game file conventions

> The public route lives at `/codex`, but files on disk still live under
> `src/pages/arcade/` and `src/components/arcade/`. This is deliberate:
> renaming 60+ files would have been pure churn on top of the "Arcade →
> Codex" rename. Only the hub page file itself (`Codex.jsx`) and the
> user-visible strings + routes were renamed. When you write a new game,
> add it here and give it a **user-visible name** matching how it should
> render on the hub grid.

## Two shapes: simple game vs. structured game

Small games (< 500 lines of source, one canvas + minimal state) stay as a
**single file**. Big games (> 500 lines, or games with meaningful physics
/ AI / procedural art) live inside a **folder** so each concern can be
split into its own file and reviewed independently.

### Simple (default)

```
src/pages/arcade/
  Blackjack.jsx        ← one file, under 500 lines
```

- The whole game — rules, engine, sprites, UI — lives in one component.
- Use `<GameShell>` from `src/components/arcade/GameShell.jsx`.
- Pass `goal`: what to do, in one sentence. It stands in the panel, and on a
  small phone on the board until the first move.
- Pass `score` and `numbers={[{ label, value, of, Icon, bar, low }]}`, at most
  four, only what a player looks at while playing. `Icon: Heart` draws lives.
  A game with levels adds `heading`, `name` and `way`, and opens `LevelMap`.
- Pass `rules` (array of `{heading, body}`) so the shell surfaces a `?`
  button that opens the rulebook modal.
- Pass `difficulty` + `onDifficultyChange` so the shell renders the
  segmented picker and persists the choice to
  `codex.<slug>.difficulty`.

- Hits, catches and wins: `makeFeel()` from `feel.js` (sparks, rings, words, a
  knock; quiet for people who asked for less motion) and `getSfx().play(…)`.
  Mute is `useSound()`, one switch for all games.
- What is hit sounds like what it is made of: `strike('wood', 0.7)` from
  `matter.js` (steel, wood, stone, rubber, felt, sand, glass, paper, coil, bell),
  louder and brighter the harder it is. What rolls or is pulled uses
  `getSfx().going(…)`: silence it on pause, stop it on close.
- Check it with `BASE_URL=… node scripts/smoke-game-frame.mjs <slug>`.

### Structured (folder)

```
src/pages/arcade/
  <Slug>/
    index.jsx        ← React shell — reads engine.js state, drives render
    engine.js        ← game state + physics + AI (pure, no React)
    sprites.jsx      ← SVG components + procedural canvas art
    rules.js         ← exports RULES = [{heading, body}] used by <GameRules>
    difficulty.js    ← preset configs + custom-tunable schema
```

Rules of thumb for structured games:

- **`engine.js`** — pure, no React. Exposes `createGame(config)` returning
  a plain-object state + a `step(state, dt, input) → state` reducer.
  Testable without a DOM. Import `Math.random` seeds explicitly so tests
  are deterministic.
- **`sprites.jsx`** — SVG or `<canvas>` painters, no gameplay logic.
  Small components / draw helpers only.
- **`rules.js`** — static array of `{ heading, body }` — passed to the
  `<GameRules>` modal via `<GameShell rules={RULES} />`.
- **`difficulty.js`** — export `PRESETS` (a map from mode-name to config)
  and `CUSTOM_SCHEMA` (a map from key → `{ label, min, max, step, default }`)
  consumed by `<DifficultySelect>`.
- **`index.jsx`** — thin React shell. Owns `useState` for
  `{state, mode, customValues}`, calls `engine.step()` in a
  `requestAnimationFrame` loop, and passes everything to `<GameShell>`.

## The shared parts of the two runners

`src/components/arcade/runner/` draws the people and the stage of Subway Runner
and Temple Runner. Each file explains its use in its first lines.

- `stage.js`: one canvas, one WebGL context, light, fog, quality that adapts. It
  returns null without WebGL; the game then shows a card.
- `castView.js` with `CastPicker.jsx`: choosing a figure, and the camera from
  there to the run. The choice is kept in `codex.<slug>.figure`.
- `figures.js`: a person that moves. `folk.js` holds build and running style,
  `people.js` the clothes, `moves.js` the moves, `cloth.js` everything that swings.
- `bodies.worker.js` models the bodies when the page opens, there are no model
  files. Wait for `cast.here` before the run begins.
- `hits.js`: every way to be hit, and when the end card may come. A game names
  the hit (`{ move: 'trip', hit: { … } }`), `falls.js` moves the body,
  `contact.js` keeps it out of the floor and the wall, `loose.js` lets a hat or
  a loaf fly. Nobody smiles from the hit until the next run.
- `pickups.js`, `PowerUps.jsx`, `auras.js`: a power-up on the track, in the
  corner of the screen and on the figure. They work together: `powers` holds the
  seconds of each, `layers` how many hits the shield still takes.

What was hit answers too: `subway-runner/wreck.js` with the camera in `fall.js`,
and `temple-runner/show.js`. `node src/pages/__tests__/codex.runnerHits.mjs`
takes every person through every hit without a browser, `codex.templeView.mjs`
checks that nothing hides the runner after the vines, and `codex.subwayPowers.mjs`
and `codex.templePowers.mjs` play the rounds with several power-ups at once.

---

## Naming conventions

- Filename is `PascalCase.jsx` — e.g. `SpaceInvaders.jsx`,
  `MissileCommand.jsx`.
- Route slug is `kebab-case` — e.g. `/codex/space-invaders`.
- The `gameRegistry.js` slug MUST match the route slug and is used by
  `<GameShell>` for the localStorage best-score key
  (`codex.<slug>.best`).

## localStorage keys

All persisted state uses the `codex.*` namespace:

| Key | What |
|---|---|
| `codex.<slug>.best`        | Best score (auto-tracked by shell) |
| `codex.<slug>.difficulty`  | Last-picked difficulty mode string |
| `codex.<slug>.custom`      | `{ key: value }` object for Custom mode |
| `codex.<slug>.times`       | Best time and fewest moves of each level: `{ 'Easy\|3': { time: 42300, moves: 12 } }`, time in ms |
| `codex.<slug>.*` (custom)  | Game-specific bespoke keys — please still prefix `codex.<slug>.` |

Old `arcade.<slug>.*` entries are transparently migrated forward by
`<GameShell>` on first read, so existing users don't lose progress.

A key that is progress stands in `src/lib/player/saves.js`, together with how
the values of two devices become one; one that stays with the browser stands in
`scripts/saves-left-out.mjs` with the reason. `node scripts/check-saves.mjs`
fails when a key is on neither list. After a change to the first list run
`node scripts/share-saves.mjs <folder of sid-be>`: the server has the same one.
It takes 64 KB for one key. The drawings of Line Rider can grow larger:
`src/lib/player/travel.js` says what of them goes along and what stays.

## Times

A game with levels, or with one goal, records how long it took:

```js
import { clearedIn, timesOf } from '../../lib/player/times'

const { text } = clearedIn('breakout', difficulty, level, ms) // level from 0, null without levels
// '0:42.3, your best' or '0:47.2, 4.9 s over your best': for the card at the end
<LevelMap parts={[{ levels: [{ time: timesOf('breakout', difficulty)[level + 1] }] }]} />
```

Time counts from the first move and rests while the game is paused or something
lies over it. A game with a loop adds up its own frames, one without a clock
takes `useTimePlayed.js`. Games played for points record nothing here. What ends
on a scoreboard is said to the page by `useScoreboard.js`, times by `clearedIn`:
whoever is logged in finds them in the account, for a guest nothing is sent.
`scripts/test-times.mjs` and `scripts/test-times-browser.mjs` try it out.

## Migration checklist for existing games

When you refactor a `<500 lines` game into a folder because it grew:

1. Create `src/pages/arcade/<Slug>/index.jsx` — move the component in.
2. Extract engine logic (state + step reducer) into `engine.js`.
3. Extract art (SVG components, canvas painters) into `sprites.jsx`.
4. Move the rulebook array (or write one) to `rules.js`.
5. Move the difficulty preset table (or write one) to `difficulty.js`.
6. Update the lazy import in `src/App.jsx`:
   `import("./pages/arcade/<Slug>")` — no filename change; Vite will
   pick up `<Slug>/index.jsx` transparently.
7. Delete the old flat file.
