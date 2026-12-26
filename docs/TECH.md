# Technical plan

## Stack

| Part | Choice | Why |
|---|---|---|
| Language | TypeScript, strict | A game this size needs the compiler to catch mistakes |
| Build | Vite | Fast reload, static output |
| Rendering | three.js **0.187.0**, pinned, using its node shader system (TSL) | Proven in the style lab. One shader source runs on WebGL2 and WebGPU |
| Graphics backend | **WebGL2 by default**, WebGPU as an opt-in setting | See "Backend" below |
| Interface | HTML and CSS over the canvas, no framework so far | Sharp text, quick to build. The in-fight HUD writes to the DOM directly; health bars and damage numbers use one 2D canvas. Preact may join in M3, when the inventory needs it |
| Fonts | `@fontsource/grenze`, `alegreya-sans` **5.3.1** | The two typefaces from UI.md under the Open Font License, bundled so nothing loads from another site. Grenze replaced Alegreya and Grenze Gotisch in M2: the carved look needs heavier letters |
| Game logic | Our own, plain TypeScript, no engine | Has to run without graphics for tests |
| Physics | None. Circles, walls and a height map | A top-down ARPG doesn't need a physics engine, and hundreds of enemies stay cheap |
| Pathfinding | Flow fields for crowds, grid A* for companions | One field serves a whole pack |
| Sound | Web Audio; effects and music rendered from our own Python scripts | No bought or downloaded audio |
| Saves | Local storage (a character with a full bag, quests and maps is about 10 KB); IndexedDB if that ever gets tight; export to a file | No server needed |
| Assets | Python 3.13 and Blender 5.3 as a module (`bpy`) | Real modelling, baking and rigging by script |
| Tests | Vitest for logic, Playwright for the running game | |
| Hosting | Vercel Hobby, static files only | No server functions, so no function limits |

### Backend

The style lab renders correctly through WebGL2. WebGPU **could not be tested** in the development container: even a single cube crashes its software GPU. So we ship what we can check. WebGPU becomes the default only after it has run well on real hardware, including yours.

### Considered and dropped

- **Babylon.js, PlayCanvas**: capable, but our look depends on custom shaders and post effects, and three.js gives the most direct control.
- **Unity or Godot web export**: large downloads, slow start, little control over the render pipeline.
- **React Three Fiber**: adds a layer between the game loop and the renderer that we don't want.

## Layout

```
src/
  sim/        game rules, no three.js, no DOM, runs in Node. duel.ts, reeve.ts and huntmaster.ts are the turn-based fights: scripts (generators) that move the same bodies the field uses
  anim/       poses to bones: limbs, steps, cloth, falling bodies
  render/     scene, materials, post, effects
  ui/         HUD, menus, speed report
  audio/
  content/    data: moves, poses, enemies, items, text; later skills, zones
  app/        game loop, input, settings, and show.ts, which turns fight events into picture and sound (quarry.ts draws arrows and traps, hunt.ts what the Harrier's abilities look and sound like, hart.ts what lies and flies about in Hartwood)
  dev/        lab hook for captures, never in the shipped build
tools/        capture and checking scripts
tools/assets/ Python asset builders
assets/       built assets, imported by URL so each file name carries a hash of its content
tests/        rules tests
```

**The one rule that matters: `sim/` never imports from `render/`, `ui/` or three.js.** The simulation runs at a fixed **120 steps a second** with seeded random numbers, so controls stay sharp on a 180 Hz monitor. Enemy decisions run at 10 to 20 a second, spread across frames. Rendering interpolates between steps. That makes combat testable, repeatable and independent of frame rate. It also lets us render any fight frame by frame for review.

- Content is data. A new sword, enemy or quest should not need new code.
- The simulation emits events (`hit`, `died`, `dropped`). Render, sound and UI listen.
- Saves carry a version number, and every change to the format ships with a migration and a test.

## Performance budget

| Machine | Preset | Goal |
|---|---|---|
| Yours: gaming PC, 3440 × 1440, up to 180 Hz | Ultra | 100 fps or more, never under 60 |
| Good desktop, 1440p | High | 90 fps |
| Mid-range laptop, 1080p | Medium | 60 fps |

3440 × 1440 is 2.4 times the pixels of 1080p, so cost per pixel matters most. These are goals. Nothing has been measured yet.

| | Limit |
|---|---|
| Frame at 100 fps | 10 ms: 2 ms logic, 7 ms GPU, the rest spare |
| Draw calls | 600. M1 with 16 enemies: about 110 |
| Triangles in view | 8 million on Ultra, 5 million on Medium, shadows included. M1 with 16 enemies: 7.7 and 5.2 million. Raised from 4 and 1.5 because grass is most of it and very cheap per triangle. **Your first speed report decides if that holds** |
| Enemies active | 80 on screen, 200 simulated |
| First load to title | 20 MB. **M9: 20.4 MB before compression**, about 18.5 after it, because the maps of the other regions and the faces of everybody you have met now come after the title (`fetchRest` in `ui/art.ts`). Then 3.6 MB of sound and 15 MB of enemies, Hob and Maud that load behind the title, and 2.5 MB for trades and the livelier country. Armour and weapons you don't wear are fetched when you pick them up |
| Each region | 18 MB, loaded in the background. **Harrow Cross: 19.4 MB**, a little over; its people share the heroes' bodies, so the next town costs less. The inn adds 14 MB. The Upper Fields and the Undercroft share one file of 6.2 MB, Hartwood, the Sett and the Stand one of 3.0; with their people, animals, maps and music it is about 11 |
| Whole game | **300 MB**, up from 150. M8 had 118, M9 has 154: a region adds about 35, half of it armour that is only fetched when you find it. The old number was a guess from before the first region. What matters is what one player downloads: about 20 before the title, 60 to 80 in a first evening. Every file keeps its name until it changes, so a second visit costs next to nothing. 100 GB a month on Hobby are still some 1,200 first evenings. Watch the number again in M12 |

- Crowds are drawn in one call per enemy type, with animation stored in textures.
- Grass and flowers are instanced and thin out with distance and preset.
- Any window shape from 16:10 to 32:9. The view is framed by height; wider screens see more to the sides.
- Four presets plus automatic resolution. Shaders compile behind the loading screen, never mid-fight: `Show.warm()` draws every kind of thing once before the first fight.

**Speed can't be measured in the development container**: it has no graphics card. From M1 the game has an on-screen performance panel (`F3`) with a "copy report" button. Those reports are the only real numbers we will have, so please send them.

## Vercel Hobby limits that shape the build

- 100 GB of transfer a month. At 150 MB for the whole game, that is roughly 650 complete downloads. Files are content-hashed and cached forever, so returning players cost almost nothing.
- 100 MB of source files when uploading through Vercel's command line. We deploy from Git instead.
- 100 deployments a day.
- **Non-commercial, personal use only.** Confirmed: the game is non-commercial.

Sources: [Limits](https://vercel.com/docs/limits), [Hobby plan](https://vercel.com/docs/plans/hobby), [Fair use](https://vercel.com/docs/limits/fair-use-guidelines). Checked December 2026 through search results, as the site itself is blocked from the container.

Blender can't run on Vercel, so **built assets are committed** to the repository.

You run Vercel yourself. The project's side of the deal: `npm run build` at the repository root writes a plain static site to `dist/`, with no special settings and no environment variables. `visual_art_examples/` is never part of the build.

## The look: what it takes

| Technique | Why | Presets |
|---|---|---|
| Baked texture sets (colour, normal, roughness and metal) | Most of the richness, almost free at runtime | All. **In M1** |
| Shadow map that follows the player | Things sit on the ground | All, sharper on Ultra. **In M1.** One map is enough at the field camera; the wide views of the prologue got by with it |
| Ambient occlusion | Depth in grass, folds and stonework | High and Ultra. **In M1** |
| Light through leaves, petals and cloth | Sunlight feels like sunlight | All. **In M1** |
| Multisampling, 4 samples | Smooth edges on grass and blades | Medium and up. **In M1.** Chosen over temporal anti-aliasing, which smears fast swords |
| Reflections of the sky in metal | Armour looks like metal | All. **In M1.** Water comes with the first river |
| Sun shafts | Hartwood | All. **In M9.** Up to 420 upright bands of light in one draw call, dimmed under clouds, at night and close to the camera. No height fog so far: the green distance did what it was meant for |
| Bounced light in screen space | Softer, richer shade | Ultra, if it earns its cost |

Anything not marked is unproven on WebGL2 and gets tested when a region needs it. What fails or costs too much is dropped, not faked.

**Bodies and armour.** Both base bodies share one skeleton of 108 bones, 30 of them in the fingers, and are bound in an A-pose. The man has 14,634 triangles with head and hair, the woman 14,660; the target was 8,000 to 15,000. The T-pose is only a test of the joints: laid over the T-pose on the sheets, more than 90% of the outline matches.

- A body file lists its **regions** (neck, chest, palm, shin …). What lies under armour is not drawn, so it can't poke through and costs nothing (`src/content/fit.ts`).
- All armour is made on one mannequin. Each body carries a small matrix per bone (**fit**) that brings a piece from the mannequin to that body while it is drawn. New armour is built once and fits both.
- Hair and beards know the skull they were made on (**seat**) and are moved to the other one.
- `Crowd.add` also decides at loading what follows the forearm and what follows the hand, and `Crowd.hem` turns the body's own hand into a fingerless glove.

**The hero in the bag** is the same model in the same scene, 420 m above the field, with a backdrop of its own (`src/app/room.ts`). The camera is shifted with `setViewOffset` so that the hero stands in the page's empty box at any window shape. The field is not drawn while the page is open.

Ambient occlusion works out surface directions from depth alone. Nothing has to write them, which saves half the memory traffic of the main picture.

## Regions

- `src/sim/field.ts` holds one description per region (`LANDS`): ground, walls, gates, places, light. `visit(id)` makes one of them current, and everything that asks for the height or a wall gets that region's answer.
- **The maps** come from the game: `tools/survey.mjs` photographs a region from straight above without people, `tools/assets/map.py` paints over the photographs and adds paths, walls and water from the same data the rules use. A change to a region needs both again.
- `Fight.travel` moves the hero, `Stage.visit` changes the scene, `Game.pass` darkens the picture in between and fetches what is missing.
- **Fetching ahead** (`Villagers.ahead`): twelve seconds after you start playing, the town's files go into the browser's store one by one, behind everything else. The inn follows when you enter the town. So a gate opens at once, even though none of it counts towards the first download.
- Every model in town sits in one packed file (`town.bin`). Townspeople are a hero's body, face and hair with clothes of their own (`src/content/cast.ts`), so a new person costs one garment.
- **Talking** needs no code per person: `src/sim/talk.ts` walks through the lines in `content/text/town.ts` and hands back deeds such as `['next', 'wax']` or `['open', 'smith']`, which `Fight.deed` carries out.
- Something out of focus (`post.ts`) costs one extra pass, and only while somebody talks to you.

## Kingsacre in three lands (M8)

- **Three lands, one region.** `lands/kingsacre.ts` (the West Fields), `lands/upper.ts`, `lands/vault.ts`. Each brings its ground, walls, plants, gates, nodes, nooks and the range of levels. `Fight.left` keeps what you did in the ones you aren't in, for the rest of the day.
- **Deeds** (`story.deeds`) are things that are done once and for all: the tollgate's pole is up, the barn has burnt, the mill is open, the book is read. Walls (`shuts` in the land), pictures, quests, the duel and what people say all look at the same list, so nothing can disagree.
- **New enemies**: `sim/brutes.ts` (sacks, poles, beetles, the Beadle, the Miller, the Old Queen, and the habits of named ones), `app/brute.ts` and `app/bugs.ts` for how it looks. The wagon, whoever is still running and who roams are in `sim/happen.ts`.
- **The prologue** has two halves. The ride (`app/road.ts`) is a list of nine shots with cameras, people and lines, and knows nothing of the rules. The morning (`sim/morning.ts`) is three groups and the lessons, and runs in Node like everything else. A character with the deed `cart` has been through it.
- **Things that hide the hero open up**: roofs, walls and pillars get a round hole where he stands (`HOUSE` in `render/world.ts`). Whatever stands tall in a new land has to be on that list.
- **The files**: `assets/world/fields.bin` (houses, barn, mill, cellar, sacks, millstone) is fetched twelve seconds into the game, or when you reach the gate.

## Hartwood (M9)

- **Three lands**: `sim/lands/wood.ts` (one large wood), `sett.ts` (the dungeon), `stand.ts` (the duel). `Land.trees` is a list of trunks and `Land.open(x, z)` says how far a place is from the next one: plants, light, map and enemies all ask it. What stands there is one packed file, `assets/world/wood.bin`.
- **A forest from above** (`render/trees.ts`): one draw call per sort of tree for trunks, one for low branches, one for crowns that only the sun sees. Whatever is between you and the camera thins out (`thin` in `shade.ts`): the share of a pixel's samples that are kept goes down, so it is soft with multisampling and grainy without.
- **Four legs**: `anim/beast.ts` answers everything an `Actor` answers, so the rest of the game doesn't ask who has how many. One skeleton and gait code for hound, boar, stag; poses in `content/poses/beasts.ts`. `anim/lash.ts` is the whip.
- **Rules**: `sim/beasts.ts` (everybody who lives there and how they fight), `sim/wood.ts` (snares, logs, blooms, fire, glare), `sim/hunt.ts` (trail and horn). Picture and sound of the same things: `app/hart.ts`, `app/hound.ts` (Button), `ui/herald.ts` (what is announced).
- **Enemies find their way.** They feel along a wall first, and when that has got them nowhere for a while they ask `sim/path.ts`, as companions do.
- **The Huntmaster**: rules in `sim/huntmaster.ts`, poses in `content/poses/huntmaster.ts`, picture in `app/standbout.ts`. `app/bout.ts` is what both officers share, `app/acrebout.ts` the Reeve. A `Show` can string a bow (`strings`), raise somebody into a high seat (`lift`) and hand things over (`arms`).
- **Save version 11** knows trophies, linings, whom you have met and how often. Whoever had beaten the Reeve before gets the deed `west`, and with it the gate.
- **Music**: a tune is a list of layers (`Tune` in `audio.ts`), so every officer can have one. The hunting song has three, like the jig.

## Trades and things in the open

- **Rules**: `sim/craft.ts` is what you own (levels, food, dish, what was found and used, saved with the character), `sim/wild.ts` what stands in the field today: nodes, nooks, strokes, the line, the bell, the goose. Numbers in `content/trades.ts` and `content/wild.ts`, words in `content/text/trades.ts` and `content/text/wild.ts`.
- **Where things stand** is a list per region in `sim/lands/` (`NODES`, `NOOKS`). A test walks round all of them and says if one can't be reached.
- **Which nodes have something today** comes from the day and the character's seed, so it is the same after a reload.
- **Picture**: `app/country.ts` draws nodes, nooks, tools, fires and the line. `app/beasts.ts` moves the animals; they are picture only and the rules know nothing of them (except the goose with the purse). All models are in one packed file, `assets/world/wild.bin`, which loads quietly behind the title and doesn't count towards the first download.
- **Screens**: `ui/handy.ts` (strokes, line, clocks), `ui/trades.ts`, `ui/kitchen.ts`, `ui/papers.ts`, all in `ui/trades.css`.
- **A new region** needs its own two lists, and new materials if it has any: an entry in `MATS`, a picture in `goods.py`, a model in `wild.py`.

## Company

- **Rules**: `sim/company.ts` knows who has joined, what they wear and what they have learned, and is saved with the character. `sim/mate.ts` is somebody in the field: whom to go for, when to get out of the way, their own moves. `sim/path.ts` finds the way round walls on a grid, and only when the straight line is blocked. Numbers in `content/mates.ts`, words in `content/text/mates.ts`.
- **Picture**: `app/mates.ts` draws them with the heroes' bodies, moves and weapons and gives them their voices and rings. The same models stand in the orchard and at the inn before they join.
- **Pages**: `app/room.ts` puts whoever you look at on the stand. Bag, character, forge, cart and box take a person as their subject instead of the hero.
- **Joining without a stop.** Pictures are unpacked beside the game (`pic` in `assets.ts`), sent to the graphics card a few at a time (`Wardrobe`), and whoever appears for the first time is drawn once unseen, one piece per frame (`Crowd.prime`). In the container the longest frame went from 690 ms to about 50.
- With both of them in a fight: 153 draw calls instead of 131, and about 3 ms more code per picture in the container.
- A new companion is data: an entry in `MATES`, twelve knacks, clothes in `mates.py`, words, a place to stand in `content/town.ts`. Their own moves need code in `mate.ts`.

## Duels

- **Rules**: `sim/duel.ts` holds turns, Resolve, rows, presses and what is on whom; `sim/arts.ts` what every ability does here; `sim/reeve.ts` his fixed order of moves and the three phases. Moves are scripts (generators) that move the same bodies as in the field, so nothing had to be animated twice. Numbers in `content/duel.ts`, words in `content/text/duel.ts`. Everything runs in Node, and bots play whole duels in the tests (`tests/duels.ts`: careless, fair, sharp).
- **Picture**: `app/bout.ts` with one class per officer watches a duel and turns it into camera, light, effects and sound. `render/officer.ts` holds what belongs to him alone.
- **The way there and back**: `app/duels.ts`. The arena is a region like any other with `duel: true`, but there is no gate to it and nobody saves there: closing the page in the middle of a duel puts you back at the gate.
- **Screens**: `ui/duel.ts` (with `ui/numbers.ts` for what flies up), `ui/lineup.ts`, `ui/after.ts`, all in `ui/duel.css`.
- **Presses** are judged in the rules' own time against the picture that was drawn last, which is the one you reacted to. *Automatic* presses in the rules as well.
- **Music** (`tools/assets/music.py`): one jig in three layers of the same length that run at the same time. Each phase fades in one more, and while you choose, the sound closes a little.
- **Another officer** needs an entry in `OFFICER`, `LAIRS`, `PRIZE`, a file like `sim/reeve.ts`, an arena in `sim/lands/`, a body and poses, a class of his own beside `standbout.ts`, and a song. Whatever two of them need belongs in `bout.ts`.
- Costs in the container: 150 draw calls, 4.8 million triangles, less code per picture than a fight in the field. `AT=duel` in `perf.mjs` plays one from his entrance to his end.

## Speed

Rebuilt before M5, after your note about black flashes and an uneven picture.

- **The canvas is resized only right before a picture is drawn** (`Stage.render`). Resizing wipes it, and doing that after drawing was the black flash.
- **Rhythm before numbers** (`src/app/pace.ts`). The game measures the monitor's refresh rate, the graphics card (`src/render/timer.ts`) and its own code, and draws on every refresh, every second or every third, always the same. If sixty isn't possible that way, the world is drawn at 87, 77, 67 or 59% and scaled up sharply (FSR 1). It gets worse after about a second and better only after several calm seconds without a fight. All of it is plain arithmetic and tested on made-up computers (`tests/pace.test.ts`).
- **Plants** are lit at their corners instead of per pixel, including the sun's shadow, and come in three levels of detail made by `flora.py`. Barley throws its shadow with a simpler stand-in on a layer only the sun sees.
- **Memory traffic.** Each square of plants is sent once when it comes into view. Marks in the grass and skeletons send only what changed (`src/render/upload.ts`). About 0.2 MB per picture, down from 2.4.
- **Order.** People and walls first, plants next, ground after that, sky last, so hidden pixels cost nothing. Land is cut into squares that only pay for the surfaces they have.
- **The slow pictures decide, and never in a fight.** Since M7.1 the rhythm looks at the slowest pictures of the last few seconds, because one in twenty that comes late is what people see as stutter. It goes down when it has to and goes up again only when nobody is fighting, since every change costs one long picture.
- **Nothing is thrown away per person and step.** Lists, points and small helpers in `sim/` and `anim/` are kept and used again. What the browser has to clean up in the middle of a fight is a stutter, however fast everything else is. About 1 MB per picture is left, nearly all of it from the engine.
- **Loose things outside the picture aren't drawn** (`Loose.trim`), with a few metres to spare for their shadows. It happens right before drawing, when the camera has its final place.
- **Nothing is set up during play.** `Show.warm` draws one of everything behind the loading screen, including the scaled-down path.

`npm run lab && node tools/perf.mjs 4` prints code per picture, draw calls, triangles, megabytes sent and programs built while playing. The last number must be 0. Triangles went from 6 to 12.5 million per picture to about 3.5. `AT=cross` measures the town (3.6 million, 148 draw calls), `AT=horse` the inn.

## Testing

| | What | When |
|---|---|---|
| Logic | Damage, loot odds, skills, duel rules, save migration | Every commit |
| The whole region | `tests/arc.test.ts`: every class plays all groups in order, puts on what it finds and gains levels. Shows whether the way through is too easy, which single fights can't | Every change to experience, levels, gear or groups. `tests/hartarc.test.ts` does it for Hartwood |
| Every word, sound and joint | `tests/said.test.ts`: everything the game asks for by name exists. A wrong joint once stopped the picture for good | Every commit |
| Simulated fights | Bots play each class against each pack; results must stay inside set ranges | Every balance change |
| Browser smoke test | `tools/tour.mjs`: real clicks and keys through creation, a fight, the map, picking up, bag, every button of the bar at the top on its middle and its edges, cart, save files, every menu, a reload and back into the field. Nine parts, `PART=ride`, `PART=field`, `PART=things`, `PART=skill` (rose window, abilities, rack), `PART=town` (gate, quests, board, forge, inn, box), `PART=company` (both join, orders, helping up, their pages, the inn) `PART=trades` (three tools from quests, mining, herbs, a fish, forge, pan, food, a paper) and `PART=duel` (sent there, rows, pause, lose, again, win, treasure, home, told at the inn) and `PART=hart` (all of Hartwood: Perrin, wire, logs, kennels, high seat, the hunt, the Sett, the horn, the duel, home, told at the inn, the journal), one to four minutes each; `CLASS=0` to `3` picks who plays it | Every push |
| Screenshots | Fixed views per region, compared by eye | Every visual change |
| Jumps | `tools/jumps.mjs` plays a wild half minute per class with every weapon type and ability, and lists every hand, foot or blade that moves too far in one frame. `WATCH=footR@riposte@.3` prints the frames of one suspect | Every new move |
| Weapons inside bodies | `tools/clear.mjs` measures for every class, weapon and set of armour how deep a held weapon goes into its owner, standing, walking and ready. Above 5 cm is a fault | Every new weapon, pose or armour |
| Animation | Fights rendered frame by frame, reviewed as filmstrips and true-speed clips ([FEEL.md](FEEL.md)) | Every new move |
| Screen shapes | 1920 × 1080, 3440 × 1440 and 2560 × 1600 | Every interface change |
| Feel and speed | You, on real hardware | Every milestone |

## Biggest risks

| Risk | Plan |
|---|---|
| Animation looks stiff. It is the hardest thing to make by script. | First thing built in M1, before any content. Method and standards in [FEEL.md](FEEL.md). |
| The look falls between two chairs | Stylised shapes first, rich materials second. Proven on one character and one meadow before the rest. |
| Too slow on ordinary laptops | Performance panel in M1; content waits until the first area runs well on your machine |
| Turn-based duels feel like a different game | Same characters, gear, abilities and timing sense; field work links them; first full duel in M7, before a whole region depends on it |
| Content sprawl | Kingsacre is finished completely before region two starts, and sets the bar |
| three.js changes under us | Version pinned; upgrades are their own commit |
