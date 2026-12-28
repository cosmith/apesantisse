# Apesantisse

A cooperative platform game for children, two players on one keyboard, in a sky where gravity has gone.

Play it: https://apesantisse.cosmith.fr

The game is written in [Blood](https://github.com/anomalyco/blood) (0.0.25). The same code runs on the Mac and in the browser. The code is in English; everything the players read is in French.

## Where things are

| Folder | What it holds |
| --- | --- |
| `game/` | The game: one folder per layer of code, then `native/` and `web/` for each machine, `assets/` and `fonts/` |
| `docs/architecture.md` | **Read this before changing the code**: the layers, what each may use, and how a frame runs |
| `game/scripts/` | Checks and generators |
| `art/` | Source pictures that `tools/` turns into game pictures (Git LFS) |
| `tools/` | Programs that make the music and some of the pictures. The game does not need them to run |

## Everyday commands

Run them from the root of the repository.

| To | Run | Needs |
| --- | --- | --- |
| Run all the tests (a robot plays the ten worlds) | `sh game/scripts/test.sh` | Blood |
| Check that no layer uses a layer above it | `python3 game/scripts/check-layers.py` | Blood, Python |
| Look for dead code and suspicious code | `cd game && blood lint --dead` | Blood |
| Build the browser game into `game/build/web` | `sh game/web/build.sh` | Blood, `wasm-ld` |
| Build the desktop game into `game/build/native` | `sh game/native/build.sh` | Blood, git, cmake, a C compiler |
| Update the list of pictures after adding one | `node game/scripts/pictures.mjs` | Node |

To try the browser game, serve the folder: `npx serve game/build/web`. Opening `index.html` directly does not work.

## Publishing

Each change on `main` updates the site: `.github/workflows/site.yml` checks the layers, dead code and the pictures, runs the tests, builds the game, publishes it with wrangler, then checks that the site serves the new version. If a check fails, the site does not change. Other branches are checked and built, but not published. The repository needs two secrets: `CLOUDFLARE_API_TOKEN` (template "Edit Cloudflare Workers") and `CLOUDFLARE_ACCOUNT_ID`.

By hand: `sh game/web/build.sh`, then `npx wrangler deploy`. On a machine without `wasm-ld`, `sh game/web/build.sh --prebuilt` uses the committed `game/web/game.wasm`.

## Changing the game

| What | Where |
| --- | --- |
| Speeds, jumps, delays, damage, costs | `game/content/tuning.blood` |
| Worlds: name, monsters, boss, music | `game/content/worlds.blood` |
| Monsters and bosses: pictures, size, animations | `game/content/creatures.blood` |
| Items of the shop and the workshop, prices | `game/content/items.blood` |
| Islands of the map | `game/content/places.blood` |
| The plan of a level | `game/levels/<world>.blood`, with the pieces of `builder.blood` and `passages.blood` |
| The order of the worlds | `WORLD_ORDER` in `game/levels/worlds.blood` |

Each world teaches something new, and the next ones use it again:

| World | New |
| --- | --- |
| Sky | walk, jump, strike, strike together |
| Underground | double jump, climb on the other hero |
| Sea | gather wood and build |
| Volcanoes | geysers that lift, fire |
| Space | low gravity, moving rocks |
| Ice | slippery ground |
| Jungle | bouncing mushrooms, flying |
| Castle | lanterns that reveal steps |
| Candy | biscuits that fall |
| City | a lift moved by the other hero, and all the rest |

Players learn by watching, not by reading: keys above the heroes, ghosts that show the move, and one sentence from Plume, the guide, after 28 seconds without progress (`game/systems/lessons.blood`).

## Playing by script

In the browser, add `?test` to the address: `testHooks.level = 3` enters a world, `testHooks.moveTo = [x, y]` places the heroes, `testHooks.audio()` describes what is playing.

On the desktop, these environment variables drive the game:

| Variable | Effect |
| --- | --- |
| `APESANTISSE_SCRIPT=file` | Plays the orders of a file, one per line, each starting with the frame it happens at: `10 level 3`, `90 shot view.png`, `20 down 10`, `22 up 10`, `200 end x` |
| `APESANTISSE_SIZE=1920x1080` | Size of the window |
| `APESANTISSE_SILENT=1` | No sound |
| `APESANTISSE_SAVES=folder` | Keeps the saved game elsewhere |
| `APESANTISSE_ASSETS=folder` | Reads the pictures and the music elsewhere |

## Saved games

The saved game is a JSON text. Its keys are French and must not change, or players lose their progress: the code gives each field an English name and keeps the key with `@std.Json(rename: ...)`. A game started in the first version of Apesantisse (before Blood) is still read.
