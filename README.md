# Lantern Tide

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/baburousaburo-a11y/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/baburousaburo-a11y/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A fishing day on the quiet lake. Cast at dawn, watch the shadows circle your
bobber, strike when it plunges, and reel against the fish's runs without
snapping the line. When lantern time comes, the log tallies what the day was
worth — sell the creel, upgrade your tackle, and come back tomorrow for the
ones that got away. Everything is drawn and sounded from code: no images, no
audio files, no libraries, no network.

## How to play

1. **Aim** — mouse or ←/→ chooses where on the lake to cast. Farther is
   deeper: the shallows are eager and small, the deep is slow, grand and rare.
2. **Cast** — hold Click or Space to charge power, release to let it fly.
   The gold ring shows where the lure will land.
3. **Wait** — fish shadows circle the bobber. Nibbles dip it; a real bite
   plunges it with a **!**. Striking early spooks the fish.
4. **Strike** — click fast when the bobber plunges. A strike in the first
   blink is a *perfect hook* and builds a combo that fattens every price.
5. **Reel** — hold to reel, ease off while the fish runs. Keep the line
   tension in the gold to tire the fish; red tension snaps the line.
6. **Count it** — keep the catch in the creel (or release it for goodwill
   coins). Each cast costs clock; at 20:00 the day ends.
7. **Log & shop** — press **L** any time: today's catch list, the species
   log (14 to find, common to legendary), the day's worth against quota,
   and six upgrades — rod, line, creel, lantern, quiet boots, lucky charm.

Four baits (garden worm, sweet corn, copper spinner, glow grub), four
weathers, dawn/dusk feeding hours, and a lake that changes colour from first
light to lantern-lit dusk — fireflies included.

## Controls

| Input | Action |
| --- | --- |
| Mouse / ← → | Aim the cast |
| Hold + release Click / Space | Charge and cast |
| Click / Space on the plunge | Strike |
| Hold Click / Space | Reel (release to ease tension) |
| Enter / R | Keep catch / release catch |
| Q / E (or click the bait tin) | Change bait |
| L | Log & dockside shop (1–6 buy, S sell, N next day) |
| H | Help |
| M | Mute |
| P / Esc | Pause |

Add `?seed=N` to the URL to replay the same lake's luck.

## Running it

No build step. Serve the `game/` folder with any static server:

```sh
node serve.ts          # then open http://localhost:8080
```

(or `python3 -m http.server -d game`). It runs fully offline in desktop Chrome.

To produce the submission output (`game/`, `screenshots/`, `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## What's inside

- `game/index.html` — the page (one canvas, no external requests).
- `game/src/config.js` — the lake's catalogue: 14 species, baits, shop, day shape.
- `game/src/state.js` — the rules: cast → wait → bite → reel → catch, clock,
  weather, economy. No DOM, so it can be simulated headlessly.
- `game/src/art.js` — procedural painting: sky colour script, mountains, pine
  shore, cutaway lake, dock, angler, and one parametric fish drawn 14 ways.
- `game/src/render.js` — HUD, power/tension meters, catch card, creel tally,
  log & shop, help; registers the clickable buttons as it draws them.
- `game/src/audio.js` — WebAudio synth: splashes, nibbles, reel ratchet,
  catch chimes, ambient water and birds. No audio files.
- `game/src/input.js` — keyboard/mouse intentions with queued edge events.
- `game/src/shots.js` — deterministic `?shot=cast|reel|catch|log` poses used
  for the screenshots in `screenshots/` (see `shots.json`).
- `main.ts` / `vendor/` — the make.fun entry hand-in (copies the game and
  screenshots out and writes the dossier).
- `serve.ts` — a tiny local static server for development.
