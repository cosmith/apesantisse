# Architecture

One game, written in [Blood](https://github.com/anomalyco/blood), for the Mac and for the browser. Code, comments and documentation are in English. Text the players read is in French.

## Layers

A layer only knows the layers above it in this table. `game/scripts/check-layers.sh` enforces it, and CI refuses a change that breaks it.

| Layer | Folder and namespace | What it holds | May use |
| --- | --- | --- | --- |
| Core | `game/core` | Maths, random numbers, easing, rectangles, French typography. Pure functions. | nothing |
| Content | `game/content` | What the game is made of: worlds, creatures, items, prices, pictures, music, tuning values, colours. Data, no behaviour. | core |
| Events | `game/events` | The words the layers use to talk to each other: `Event`, `Screen`. Plain data. | core, content |
| Engine | `game/engine` | The stage: objects, text, tweens, timers, animation, camera, input, sounds, the list of things to draw. Knows nothing about heroes or monsters. | core, content, events |
| Profile | `game/profile` | The saved game: gold, wood, equipment, powers, shop rules, save format. | core, content |
| UI | `game/ui` | Panels, buttons, bars, key hints, visual effects. | all of the above |
| World | `game/world` | The state of a level as plain data: heroes, monsters, boss, terrain, pickups. No rules. | all of the above |
| Level | `game/level` | The systems that move a level forward, one file per system, run in a fixed order. | all of the above |
| Screens | `game/screens` | Title, names, story, map, market, level, ending. | all of the above |
| App | `game/app` | The `Game` struct, the frame loop, the event dispatcher, changing screens. | all of the above |
| Platform | `game/platform` | Feeds input to the game, shows its drawing list, obeys its commands. The host side is C in `game/native` (Mac) and JavaScript in `game/web`. | app, engine, profile, content |

## Rules

- **Data and behaviour are separate.** Structs live in `world`; systems in `level` read and write them. This keeps the useful half of an entity component system without its machinery: a level has two heroes, one boss and a few dozen other things.
- **Lower layers never call upwards.** They emit an `Event`; `app` decides who handles it. Timers and tweens carry events too.
- **The game never touches the machine.** It reads `engine.Input` and pushes `engine.Command`. That is why tests can play whole levels with no window.
- **The game is deterministic.** Same inputs, same frames. Randomness comes from seeded generators in `core`.
- **One frame is 1/60 s.** Time is in milliseconds, distances in pixels of a 1920 × 1080 picture.
- **Save data keeps its names.** Keys and ids in a saved game (`or`, `bois`, `hache_fer`, `ciel`…) never change, or players lose their game. World ids are also part of picture file names.

## Naming

`snake_case` functions and fields, `UpperCamel` types, no abbreviations except `x`, `y`, `w`, `h`, `dt`, `hp`, `xp`. Say what a function does, not how. A comment explains why, never what.
Vocabulary: `hero`, `monster`, `boss`, `world` (one of the ten), `level`, `platform` (cloud or rock you stand on), `bridge`, `plank`, `boat`, `springboard`, `campfire`, `build_site`, `pickup`, `crate`, `chest`, `lever`, `tree`, `stump`, `crystal`, `merchant`, `stall`, `Plume` (the guide cloud, a proper noun), `banner`, `title`, `clay` (the modelled UI look), `sheet` (sprite sheet), `sprite`, `tween`, `timer`, `depth`, `tint`.
