# 🌿 The Twin Glass Conservatory

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/longlong520dandan-eng/twin-glass-conservatory/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/longlong520dandan-eng/twin-glass-conservatory/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

A spot-the-difference game in four hand-drawn pictures. Every scene is shown
twice, side by side — the original and its near-identical twin — with ten
differences hidden between them: a cat that vanishes from a bench, a
lighthouse that changes its bands, a candle that goes out, a balloon that
drifts away. Click a difference on either picture and a red ring marks it on
both, while the big counter up top ticks down how many remain.

It runs in a desktop browser from static files with **no network requests**:
all artwork is drawn procedurally with Canvas 2D and every sound is
synthesized with WebAudio. No assets, no libraries, no build step.

## The four scenes

1. **The Glass Conservatory** — morning under the dome: fountain, tea table,
   hanging lamps, a butterfly and one very smug cat.
2. **Harbour at Dusk** — lighthouse, sailboat, cottages and a rope coil on
   the dock as the sun goes down.
3. **The Observatory Library** — bookcases, a brass telescope, a globe,
   candlelight and an owl on the sill.
4. **Night Market Garden** — lanterns, awnings, fruit crates, jam jars and
   a market cat among the stalls.

Scenes unlock in order. Each is timed, scored, and rated up to three stars;
finishing all four gives the full-tour results screen. Progress (unlocked
scenes) is kept in `localStorage`. Add `?seed=1234` to the URL for a
deterministic hint order.

## How to play

| Input | Action |
| --- | --- |
| Mouse click | Mark a difference on either picture |
| Arrow keys | Move the crosshair (mirrored on both pictures; Shift = faster) |
| Enter / Space | Mark at the crosshair · advance on result screens |
| H | Hint — a pulsing ring around one difference (3 per scene, −50 pts) |
| M | Magnifier loupe (2.2×) following the mouse |
| P | Pause / resume |
| R | Restart the current scene |
| 1–4 | Jump to an unlocked scene |
| ? | Help overlay |
| Esc | Scene select / back |

Scoring: 100 points per find, +25 for each chained find in a combo (find
another within 7 seconds), a completion bonus, and a time bonus for beating
par. A wrong click costs +5 seconds and breaks your combo.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8000
# then visit localhost:8000
```

## Build / hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` into the output directory and writes `dossier.json` there
using the vendored make.fun library:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/spotdiff-out node main.ts
```

In the grading container the output directory defaults to `/output`.

## Layout

```
game/index.html       page shell and canvas
game/src/scenes.js   scene catalogue: the ten differences per scene
game/src/art.js      all procedural Canvas artwork (original + twin)
game/src/audio.js    WebAudio-synthesized sound effects
game/src/main.js     game state, input, HUD, markers, overlays
main.ts              hand-in program (copies game + screenshots, dossier)
vendor/makefun-game.ts  vendored make.fun library (unchanged)
screenshots/          four 1280×720 screenshots of real gameplay
```

## License

MIT — see [LICENSE](LICENSE).
