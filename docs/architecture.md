# Architecture

One game, written in [Blood](https://github.com/anomalyco/blood), for the Mac and for the browser. Code, comments and documentation are in English. Text the players read is in French.

## Layers

Each layer is a folder of `game/` and a namespace of the same name. A layer may use the ones listed before it, never the ones after it. `game/scripts/check-layers.py` checks this, and a change that breaks it is not published.

| Layer | What it holds |
| --- | --- |
| `core` | Maths, geometry, random numbers, easing, French typography. Pure functions. |
| `content` | What the game is made of: worlds, creatures, items, prices, places, music, pictures, tuning values, colours. Data, no behaviour. |
| `events` | The words the layers use to talk to each other: `Handle`, `Event`, `Screen`. Plain data. |
| `engine` | The stage: sprites, text, tweens, timers, animation, camera, input, audio, the list of things to draw. Knows nothing about heroes or monsters. |
| `save` | The saved game: gold, wood, equipment, powers, shop rules, save format. |
| `ui` | Panels, buttons, bars, key hints, text styles, visual effects, sound effects. |
| `model` | The state of a level as plain data: heroes, monsters, boss, terrain, pickups. No rules. |
| `levels` | The layout of the ten levels, and the builder that draws them. |
| `systems` | What moves a level forward, one file per subject. `systems/level.blood` runs them in a fixed order. |
| `screens` | Title, names, story, map, shop, ending. |
| `app` | The `Game` struct, the frame loop, the event handler, changing screens. |
| `platform` | Feeds input to the game, shows its drawing list, obeys its commands. The host side is C in `game/native` (Mac) and JavaScript in `game/web`. |

## Rules

- **Data and behaviour are separate.** Structs live in `model`; `systems` read and write them. This keeps the useful half of an entity component system without its machinery: a level has two heroes, one boss and a few dozen other things.
- **Lower layers never call upwards.** They raise an `Event`; `app` decides who handles it. Timers and tweens carry events too.
- **A function takes only the parts it needs.** `level.hurt(mut stage, profile, i, …)` says that it changes the level and the stage, and only reads the profile. Nothing below `app` receives the whole `Game`.
- **The game never touches the machine.** It reads `engine.Input` and pushes `engine.Command`. That is why tests can play whole levels with no window.
- **The game is deterministic.** Same inputs, same frames. Randomness comes from the seeded generators of `core`.
- **One frame is 1/60 s.** Time is in milliseconds, distances in pixels of a 1920 × 1080 picture.
- **Save data keeps its names.** Keys and ids in a saved game (`or`, `bois`, `hache_fer`, `ciel`…) never change, or players lose their game. World ids are also part of picture file names.

## Naming

`snake_case` functions and fields, `UpperCamel` types, no abbreviations except `x`, `y`, `w`, `h`, `dt`, `hp`, `xp`. Say what a function does, not how. A comment explains why, never what.
Vocabulary: `hero`, `monster`, `boss`, `world` (one of the ten), `level`, `ground` (cloud or rock you stand on), `bridge`, `plank`, `boat`, `springboard`, `campfire`, `build_site`, `pickup`, `crate`, `chest`, `lever`, `tree`, `stump`, `crystal`, `merchant`, `stall`, `Plume` (the guide cloud, a proper noun), `banner`, `title`, `clay` (the modelled UI look), `sheet` (sprite sheet), `sprite`, `tween`, `timer`, `depth`, `tint`.

## Where to add something

- **A monster or a boss:** its sheet in `content/creatures.blood`, its world in `content/worlds.blood`. A new way of moving goes in `systems/monsters.blood` or `systems/boss_attacks.blood`.
- **A mechanism in the levels:** its plan in `model/level_plan.blood`, its state in `model/gadgets.blood`, its behaviour in a new file of `systems/` called from `systems/gadgets.blood`, and a method of `LevelBuilder` in `levels/passages.blood` to place it. Then teach it to the robot in `app/robot/`, or the tests cannot finish the level.
- **Something that happens later or on a click:** a case of `Event`. The compiler then asks `app/event_handler.blood` who handles it.
- **A screen:** a struct with `open`, `update`, `handle` and `draw` in `screens/`, a case of `Screen`, and its lines in `app/game.blood`.
