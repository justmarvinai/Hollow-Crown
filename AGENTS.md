# Working on Hollow Crown

Single-player browser ARPG: real-time field combat, turn-based boss duels, bright medieval world. Static site on Vercel Hobby.

**Current state: M1 to M9 are finished. Next is M10 (the Low Fen), after the user's GO.**

## Read first

| For | Read |
|---|---|
| What to build next | [ROADMAP.md](ROADMAP.md) |
| Any mechanic or number | [docs/GDD.md](docs/GDD.md) |
| Any model, colour, light, effect | [docs/ART.md](docs/ART.md) |
| Anything that moves, hits or gets hit | [docs/FEEL.md](docs/FEEL.md) |
| Any screen, panel or icon | [docs/UI.md](docs/UI.md) |
| Any code structure or dependency | [docs/TECH.md](docs/TECH.md) |
| Any text a player will see | [docs/WRITING.md](docs/WRITING.md), then [docs/STORY.md](docs/STORY.md) |
| What the user decided | [USER_QUESTIONS.md](USER_QUESTIONS.md) |

## Rules

1. **Stop at every milestone.** Say what to test, then wait for GO.
2. **No placeholders in a finished milestone.** No grey boxes, "coming soon" or dead buttons.
3. **`sim/` never imports three.js, the DOM, `render/` or `ui/`.** It must run in Node.
4. **Content is data** in `src/content/`. Player-facing text never sits inline in code.
5. **All assets are made here**, by script. Nothing downloaded or bought, fonts under open licences excepted.
6. **`visual_art_examples/` is inspiration only.** Never copy, trace, recolour, load or ship anything from it, and don't reuse its motifs. Our own are listed in ART.md. One exception, asked for by the user: the two sheets in `character_base_models/` are the model for our two bodies, as close as possible. The pictures themselves still never ship.
7. **Look at what you made.** Any visual change needs a screenshot you have actually viewed, at the real camera distance. Any new move needs a filmstrip and a true-speed clip.
8. **Red ground shapes are only ever enemy attacks.** See the reserved colours in ART.md.
9. Dependencies are pinned and need a reason in TECH.md.
10. Saves are versioned. A format change ships with a migration and a test.
11. If a design doc and the code disagree, fix one of them in the same commit.
12. **21:9 is a first-class target.** Check every screen at 3440 × 1440 and 1920 × 1080.
13. The user runs Vercel. Keep `npm run build` producing a plain static `dist/` at the root, and don't touch deployment.

## Commands

```bash
npm install && npm run dev
```

```bash
npm run build && npm test
```

`npm run build` type-checks and writes the shipped site to `dist/`. For captures, build the lab version and run a script against it (`HC` in the page gives you the game, `HC.play(seconds, inputs)` plays it at any speed):

```bash
npm run lab && C=reaver node tools/shoot.mjs tools/jumps.mjs 320 180 q=low
```

`jumps.mjs` plays every weapon type and ability of the class; `A=`, `K=`, `T=`, `SEED=` and `WATCH=` narrow it down, see its first lines. What a picture costs, played by a bot in the lab build (seconds, width, height; `AT=cross` or `AT=horse` for the town or the inn, `AT=upper` and `AT=vault` for the Upper Fields and the cellar, `AT=wood` and `AT=sett` for Hartwood, `AT=ride` for the prologue, `H=23` for the night, `CO=hob,maud` with companions, `LATE=hob,maud` lets them join while playing):

```bash
npm run lab && node tools/perf.mjs 30 3440 1440
```

Does a held weapon run through its owner, for every class, weapon and armour set:

```bash
npm run lab && node tools/shoot.mjs tools/clear.mjs 320 180 q=low
```

A film strip of a move without a browser, in about a second (work with a tool: `mine`, `fell`, `snip`, `cast`, `haul`, `eat`):

```bash
node tools/film.mjs warden star whirl,flingEnd /tmp/star.png 8 .05
```

The same for enemies and animals (`foe <kind> <model,held:bone> <moves>`, `beast <hound|boar|stag> <model> <go:speed|move:seconds>`):

```bash
CELL=300 SCALE=.5 node tools/film.mjs beast boar boar go:2,go:6 /tmp/boar.png 8 .06
```

How clothes hang and swing, for everybody and every armour set, with a count of the places where a leg comes through:

```bash
CELL=240 SCALE=.42 node tools/film.mjs dress all idle,run:0.9,walk:1 /tmp/dress.png
```

A duel in the lab: `await HC.duel({ who: ['hob'], lvl: 9, hp: .5 })` sets one up (`officer: 'huntmaster'` for the second one, `before` for the field work; `quick: false`: with his entrance; `phase`, `auto`, `rows`, `seed`, `worn`), then `HC.bout(seconds, (d) => command, press)` plays it at any speed. What it costs from his entrance to his end:

```bash
npm run lab && AT=duel node tools/perf.mjs 45 1720 720
```

`AT=stand` does the same with the Huntmaster.


The whole game with real clicks and keys, from creating a character to continuing after a reload. Nine parts, one to four minutes each when they don't draw pictures (leave out the folder), two at the same time. `CLASS=0` to `3` picks who plays, `SIZE=1720x720` the window, `STACK=1` prints where an error came from. `ride` is the prologue with its lessons; `WHOLE=1` watches it to the end instead of skipping it. All other parts begin after it (`HC.game.first = false`):

```bash
npm run lab && (PART=field node tools/tour.mjs & PART=things node tools/tour.mjs & PART=skill node tools/tour.mjs & PART=town node tools/tour.mjs & wait; PART=company node tools/tour.mjs & PART=duel node tools/tour.mjs & wait; PART=trades node tools/tour.mjs & PART=ride node tools/tour.mjs & wait; PART=hart node tools/tour.mjs)
```

Rebuilding game assets needs Python 3.13 with `bpy==5.3.1 numpy scipy pillow scikit-image fast-simplification soundfile`. Each script in `tools/assets/` writes into `assets/`; run at most two at once. The results are committed, because Blender can't run on Vercel.

| To change | Run in `tools/assets/` |
|---|---|
| Signs on the bar, crown, logo, orbs, pins | `python ui.py [piece …]` (all of it takes half a minute; `facet.py` is the carving). Frames, buttons and lines are vectors in `src/ui/cut.ts` and need no script |
| The maps | After any change to a region, two steps: photograph it with `npm run lab && IN=kingsacre OUT=<folder> node tools/shoot.mjs tools/survey.mjs 512 512 q=high` (`upper`, `vault`, `wood`, `sett`, `cross`, `horse`; `PART=0/2` and `PART=1/2` share the work, `ONLY=x,z` does one square), then `node ../mapdata.mjs map.json && python map.py map.json <folder>`. For the others `node ../mapdata.mjs upper.json upper && python map.py upper.json <folder>`, the same with `vault`, `wood`, `sett` (in the wood the tall trees are taken away for the photographs and `map.py` paints their crowns) and `cross`: `node ../mapdata.mjs cross.json cross && python map.py cross.json <folder>`, for the inn `python map.py horse <folder>` |
| Houses, stalls, the inn's room | `TOWN_CACHE=<folder> python town.py [name …]` (parts in `build.py`), then `python pack.py ../../assets/world/town.bin`. The folder keeps finished models, so one change takes seconds |
| The heads and the collar on the wall of the inn | as above, with `BEASTS=<folder>`, where the animals lie as `beasts.py` made them, before packing |
| Everything in Hartwood, the Sett and the Stand: trees (`timber.py`), what people built (`lodge.py`), tunnels (`sett.py`) | `WOOD_CACHE=<folder> python woods.py [name …]`, then once `python pack.py ../../assets/world/wood.bin`. A new model also needs a number in `WOODS` (`render/world.ts`) |
| Bluebells, ferns, bracken; leaf litter on the ground | `python woodflora.py [folder]`; `python ground.py litter <folder>` |
| Hounds, boars, stags | `python beasts.py hound\|boar\|gaffer\|stag\|twelve\|white <folder>`, then `pack.py`, then `slim.py` once |
| Beater, poacher (`stalker`), Berner, Nan, the Huntmaster, what they carry | `python hunters.py <name\|tools> <folder>`, then `pack.py`, then `slim.py` once |
| Verderer, Beater, Bluebell | `python hartwood.py <set> [part] <folder>`, then `pack.py`, then `slim.py` once |
| Sounds and music of Hartwood | `python hunting.py ../../assets/sound [names]` |
| Townspeople | `python townsfolk.py <folder> [name …\|tools\|faces]`, then `pack.py`, then `slim.py` once. Who wears what is in `src/content/cast.ts` |
| Hob, Maud and Perrin | `python mates.py <folder> [hob\|maud\|perrin\|hob_own\|maud_own]` (hats, scarf, own clothes; faces come from `townsfolk.py <folder> facem6 facef5 facef6`), then `pack.py`, then `slim.py` once. If a point of cloth hangs on the arm and tears into a spike, `python pack.py calm <file.bin>` puts it right without building again |
| Portraits of the companions | `MATES=1 HEADS=<folder>` in front of `tools/heads.mjs`, then `thumbs.py` |
| Pictures of food | `python ui.py larder` |
| The two bodies and six faces | `python bodies.py …` (shapes in `figure.py` and `visage.py`, skin in `base.py`; each script says how at the top) |
| Hair 1 to 8, beards | `python heads.py hair3 [folder]`, `python beards.py 2 [folder]`. Hair 9 and 10 come from `bodies.py` |
| Portraits in the creation page | `tools/heads.mjs`, then `thumbs.py`, after any change to faces or hair |
| People, armour, props | their own script, then `pack.py` on the folder, then `slim.py` **once** on the new textures |
| Pictures of items | `python icons.py [name …] out=<folder>`, after any change to armour, weapons or charms. The sheet is put together from what is in the folder, so keep one that has all of them |
| The twelve weapons of M4 | `python arsenal.py <name> <folder>`, then `pack.py`, then `slim.py` once |
| The Harrier's set, bows and javelins | `python harrier.py <name> <folder>`, then `pack.py`, then `slim.py` once. The measures of the bows are in `content/poses/arms/bow.ts` as well and must stay the same |
| Chest, bundles, the stand, lanterns in the country, Hob's yard (`yard.py`), arrows, wire, straw man, hawk (`tricks.py`) | `python loot.py <folder>`, copy `loot.bin` to `assets/world/`, then `pack.py` it |
| The Reeve, his straw, maul and sheaves | `python reeve.py body\|straw\|shard\|maul\|sheaf <folder>`, then `pack.py`, then `slim.py` once |
| The loaded wagon and the piece of crown on the ground | `python acre.py <folder>` (`ONLY=piece` for that alone), then **`pack.py`**, then copy `acre.bin` to `assets/world/` |
| Portraits of officers and their help in a duel | `OUT=<folder> [ONLY=huntmaster] node tools/shoot.mjs tools/foes.mjs 320 320 q=high`, then `python thumbs.py <folder> ../../assets/ui/foes.avif`. The folder needs all four |
| Portraits of everybody you have met | `OUT=<folder> PART=foes\|folk [ONLY=a,b] node tools/shoot.mjs tools/met.mjs 320 320 q=high`, then `python thumbs.py <folder> ../../assets/ui/met.avif`. The folder needs all of them |
| Stones in the crown on the bar, pictures of the crown pieces | `python ui.py stones shard shard2` |
| Music | `python music.py [folder] [names]` |
| Sound | `python sound.py [folder] [names]`; animals, town, work, water and fire `python outdoors.py [folder] [names]` |
| Rocks, trees to fell, herbs, animals, hay, dolls, campfire, tools and everything else that lies about | `python wild.py <folder> [name,name]`, copy `wild.bin` to `assets/world/`, then `pack.py` it. Leaves have a name of their own (`tree_yew_leaf`). A new model also needs a number in `WILD` (`render/world.ts`) |
| Everything in the Upper Fields and the Undercroft: Sixpenny, barn, mill, chapel (`crofts.py`), cellar (`cellar.py`), beetles and the Old Queen (`vermin.py`), the wagon with the tithe, millstone, clock (`haul.py`) | `FIELDS_CACHE=<folder> python fields.py [name …]`, then once `python pack.py ../../assets/world/fields.bin`. The folder keeps finished models |
| Sackman, scarecrow, the Beadle, the Miller and what they carry | `python crew.py sackman\|scarecrow\|beadle\|miller\|tools <folder>`, then `pack.py`, then `slim.py` once |
| The cart from the prologue, its broken wheel, Dunstan's hat, Dora | `python wild.py <folder> haycart,haywheel,oldhat,mule`, as above |
| Sounds of the Upper Fields and the Undercroft, music of the Undercroft | `python acres.py ../../assets/sound [names]` |
| Pictures of materials, dishes, tools | `python goods.py [name …] out=<folder>`, a folder that keeps all of them |

Style lab (throwaway, not game code):

```bash
cd prototypes/style-lab && npm install && npm run build
```

```bash
cd prototypes/style-lab && node shoot.cjs summer,oil,illumin field,battle 960 540 0.3 /tmp
```

The first needs the built assets, which are not in Git (see below). The second captures screenshots: looks, views, width, height, vegetation density, output folder. It needs `playwright` to be resolvable.

Rebuilding assets needs Python 3.13 with `bpy==5.3.1 numpy scipy pillow scikit-image fast-simplification`:

```bash
cd prototypes/style-lab && python assets/build.py public && python assets/clouds.py public/clouds.webp
```

## Known traps

- The dev container has no GPU. Rendering is software: correct pictures, meaningless frame rates. Never quote fps from it.
- WebGPU crashes in the container's Chromium, even for one cube. Test with WebGL2.
- `smoothstep` with reversed edges is undefined on some GPUs. Use the helper in `looks.js`.
- If surfaces look oddly smooth, check that the noise texture isn't all zeros. It happened once and still looked fine, which is the problem.
- Never give the picture the world is drawn into a three-channel `format`. Shaders then write no opacity, and water, smoke and dust vanish or turn solid, depending on the card. Set only `internalFormat` (see `post.ts`).
- Never resize the canvas after drawing. It turns black until the next picture (`Stage.resize` only makes a note).
- Never mark a buffer `DynamicDrawUsage`. The engine then sends all of it in every pass, changed or not. Use `StreamDrawUsage` with `needsUpdate` and update ranges.
- Plants read the sun's shadow map in the vertex shader. A material that casts a shadow must not have that in its `colorNode`, or the map reads itself. Use `outputNode`.
- After touching the renderer, look at all four quality levels, and run `tools/perf.mjs`: "programs built while playing" must be 0.
- The picture only updates once per browser frame. Two `HC.play` calls in one go draw once.
- Sound files are grouped by name without the trailing number. `wind0` and `wind` would be the same sound.
- Resize textures one channel at a time. Resizing all four together wipes the colour wherever the fourth channel is zero, and in our material maps it often is.
- A picture with an empty alpha channel counts as dyed cloth. Save undyed colour maps without alpha.
- Sheets of cloth are sampled slightly outside 0 to 1. A fractional power of a negative number gives NaN, which bakes as black edges. Write `np.maximum(v, 0) ** 1.6`, and read the bake log for "invalid value".
- Walls thinner than the sculpting step (about 2.4 mm) come out as rags. Make small things solid.
- `slim.py` lowers quality a little every time it runs. Never run it twice on the same file.
- The container draws about one frame a second. Anything that waits for real time needs `HC.stage.render` stubbed, the way `tour.mjs` does it.
- Anything that sets `face` in the rules at once is smoothed in `Actor` (`lag`). Don't smooth it a second time in the rules, or aiming goes soft.
- `?q=low|medium|high|ultra` only works in the lab build. The shipped game uses the settings menu.
- `npm run lab` builds the lab into `.lab/`. `vite build --mode lab` would write it over `dist/`.
- A capture that jumps somewhere (`HC.go`) isn't the way a player gets there. The Sett was almost black for everybody who walked in, and every picture of it was fine, because the lab lit it like a field. Before a new land is done, go in on foot once (`tour.mjs` with a folder for its pictures) and look.
- `HC.shot()` has its own camera. For the picture a player sees, use `HC.play` and `page.screenshot`.
- The title keeps running while something loads behind it. Anything that sets up a game must hold it (`held` in `game.ts`), or the title takes hero and camera back.
- Long glows (`shape` 10 and 11) point along their speed. With no speed at all they collapse, so give them `vy: 0.01`.
- Close-ups of the hero: stand far away and use a long lens (`HC.near([2, .7, 1.8], q, 8)`). What lies about outside the usual picture is missing in the first one; play a moment after it and take a second. Closer than about a metre the camera cuts the model open.
- Texture islands of a few texels bake black. `forge.py` gives them the shade of their neighbours (`mend`); keep it when changing the baking.
- Armour stays in the mannequin's space. To place something on the real hand or head, bring the point back through the inverse of the body's `fit` matrix, as the stud in `cantor.py` does.
- The hero's left hand has the positive x. Pictures of gloves show the left one.
- Capture independent views in parallel, at low size and density while iterating.
- To copy a frame off the game's canvas, draw it right after `HC.play` and wait for the next browser frame after that. The other way round you get the old picture several times.
- A new weapon type is data in `content/arms.ts`, poses in `content/poses/arms/`, a look in `content/items.ts`, words in `content/text/`. `arsenal`, `poses` and `trials` tests then cover it by themselves.
- A skirt first gets a place to hang (`Cloth.hang`: as steeply as the outline of both legs allows), then it swings about that place. Pushing it out of the legs alone blows it up like a balloon that turns in at the hem. `tests/cloth.test.ts` watches this.
- Whoever wears a skirt needs `actor.skirt = crowd.skirt` (how far down it reaches). Without it a short coat is pushed by the calves it doesn't even cover. What is left of the chain below the hem must not rest on the ground either, or it lifts the skirt from below. The Reeve looked like a lantern for a day because of that.
- Wind in plants and banners runs on the real clock (`time` in the shaders is `performance.now`). A picture takes a second in the container, so clips and comparisons from one frame to the next show far more flicker than a player sees. To measure it, put your own `performance.now` in and move it on by 1/60 s per picture.
- Corn that was cut keeps its whole shape in a tenth of the height. `mown` in `shade.ts` brings its colours close to the ground, or it glitters.
- A new camera in a duel gets looked at with 16:9 as well, with every line-up from one to three. `cam.aspect` below 2.35 needs a step back.
- What rests against something in the A-pose but not in the game (a cape over the arms) gets `lit(piece)`, or the shade of the arm is baked into the cloth as a dark patch.
- The hands of somebody at ease hang wider than you think: robes are 25 cm to each side. Look at every new `calm` pose with the Cantor's robe on.
- `HC.near` wants three numbers for the eye. With one, the whole picture is black.
- Moves that carry the body without a speed of its own (slides, vaults, charges) let feet jump unless `Actor` limits them by the distance really travelled. It does; keep it.
- Long weapons can't pass through the ground, so `rig.ts` swings them round the outside. Poses that point a pole straight down near the ground get that detour.
- Enemy strength grows faster than linearly (`harder` in `fight.ts`). After any change to gear, panes or levels, check with bots at several levels, holding the button as well as playing well.
- `font:` in CSS also resets the kind of figures. `style.css` puts them right for everything with one rule; canvas text can't have it.
- Pages of the own kind (`bag`, `skills`, …) use `Q`, `E` for tabs and `F` to act. Don't bind them to anything else there.
- Vitest swallows `console.log`. Write tables to a file.
- What is inside `Fn(() => …)` runs later, when the shader is built. A variable you assign to afterwards already holds the new value by then, and a node that reads itself gives a black picture and "Maximum call stack".
- A Python script that starts a pool of helpers must not load `bpy` first. The helpers hang.
- Things that share one place in a model but are never seen together (everything held in a hand) need `apart=True` in `forge`, or they shade each other black.
- Small folds in thin cloth need more triangles than a piece has. Make the shape smooth and put the folds into `relief`.
- Short CSS names such as `step`, `board`, `row` are taken. Search before you invent one.
- A new person in town is data: `FOLK` in `content/town.ts`, clothes in `content/cast.ts`, words in `content/text/town.ts`. If the camera in a conversation looks into a wall, give them a line in `CLOSE`.
- `reach()` in the rules says `spot` for the board and the box, `find` for things you fetch, `talk` for people.

- `HC.go` starts a new fight. Bring companions along (`HC.along(['hob','maud'], …)`) after it, not before.
- Somebody seen for the first time goes through `prime` in `crowd.ts`, one piece per frame, and their pictures through `pic` in `assets.ts` and the queue in `Wardrobe`. Draw them any other way and the game stops for half a second. `Crowd.flush(n)` makes every piece visible again, so call it after hiding parts, not before.
- A companion counts blows with `role.soak`, not only with their gear. Whatever shows or compares how tough they are needs both.
- After any change to enemies or gear, run bots with companions as well and look at how low *they* get. For a while nobody could ever go down and no test said so.
- Pockets and whatever else is sewn to a skirt or apron: place them with `cloth.spot(angle, height)` and give them `cloth.cling` in place of a bone. Placed on the body (`s.on`) they end up behind the cloth.
- `stitched(…)` gets places in the world. A small piece with a frame of its own needs `own=True`, or its writing and lines are silently missing.
- `poor` people carry nothing and teach nothing. Use it for everybody who is added only to make a fight bigger.
- The light follows `fight.clock` (`src/content/sky.ts`). For pictures at a certain hour set `HC.game.fight.clock` before `HC.play`; `world.mood('noon')` holds the clock's hands off, for example for maps.
- `propGeo` can't read a model that hasn't been through `pack.py`: it draws black splinters and says nothing.
- `duel.css`, `own.css` and the others share one name space. Everything for duels starts with `#duel`, `#lineup` or `#after`; short names without that have hidden text on other pages before.
- The game's mode `talk` runs the rules of the field. A duel has its own mode (`duel`); whatever returns to it must say so.
- Don't rebuild `.lab` while a tour or a capture is running. They load files from there until the end.
- `tour.mjs` switches drawing off, so portraits made on the way (`mugshot`) are empty there. In the game they are not.
- Duel scripts in `sim/reeve.ts` move the same bodies as the field. After changing the length of a move, change its `hits` in `content/duel.ts` as well, or rings and blows drift apart.
- A glow laid over buttons swallows their clicks even when it looks empty. Decoration gets `pointer-events: none`.
- A surface makes a new program when it stands alone instead of in a row, or takes no shadows. `warm` in `world.ts` knows both; anything else that differs has to be added there.
- `fold`, `calm`, `day` and other short names in long statements: read to the comma before you add one, a missing `const` only shows when the page runs. Type-check before a browser run.

- Tools belong to finished or running quests (`TOOLS` in `content/town.ts`). For a lab scene: `HC.game.fight.story.done.add('ore')` (`sickle`, `rod`, `axle`, `pan`, `stone`).
- `press.use` only counts while the hero has no move. In scripts, wait until they stand.
- Which places have something is drawn once a day. In a test or a picture put the one you need into `g.wild.up` by hand.
- Whoever has a new quest offers it before anything else. A tour that wants their service has to mark that quest as done first.
- Hand work (`HANDS` in `content/moves.ts`) runs at its own speed, never at attack speed. The throw of a fishing line was once over before the float had landed for everybody with more than 8% attack speed, and no test had ever fished with fast gear. Test the trades with a quick hero as well.
- Whatever is held with `F` has to work with the mouse button as well, and the other way round. For a day a fish could only be pulled in with the mouse although `F` had caught it.
- Written directions in quests are checked by nobody. After moving something, or writing "east of", look at the coordinates: +x is east, +z is south.
- Never make arrays, objects or closures per person and step in `sim/` or `anim/`. The browser cleans them up in the middle of a fight, and that was half of the stutter. The other half was the hero standing completely still for every hit (now they only slow down, `BITE` in `content/moves.ts`) and the resolution changing during fights (`app/pace.ts`).
- Whatever stands tall in a new land belongs in `HOUSE` in `render/world.ts`, or it hides the hero. In the cellar whole fights went on behind a pillar.
- New quests are experience. M8 brought five and everybody was level 13 where their enemies were 6; each single fight still passed its test. `tests/arc.test.ts` plays the whole region and would have said so. When it fails, look at `LEVELS` in `content/nodes.ts` before you touch single enemies.
- A bot that is put down next to a group must walk first (a few seconds of nothing), or it brings a full charge from the last fight and one blow ends the next.
- `tools/film.mjs` needs an end for moves that go on for ever: `perch:1.3`. Without it, it draws eight thousand pictures.
- Whoever comes to help in a fight needs a way in: `entry()` in `sim/brutes.ts` looks for a place they can walk from. Otherwise they stand behind a wall and the fight never ends.
- A companion who is `shy` isn't fought by anybody. Hob is, in the very first fight, so that Will Harker comes for you.
- `Band.put` has to be awaited. People made from the same companion share one crowd; call `crowd.flush(0)` before another one is shown.
- `tools/perf.mjs` needs 30 seconds and two companions before the slowest one per cent means anything.

- **Elites were off balance for 50 to 90% of a fight** with company along, and every test passed. A fight that is too easy in one way needs a number of its own (`DIZZY.firm` in `content/moves.ts`).
- Enemies used to walk straight and stood behind walls. Whoever is new in `sim/` moves with the same helpers as everybody (`route` in `path.ts`), or it starts again.
- A pile of logs that has rolled lies somewhere. If that is a path, nobody gets through. Look at where they end.
- Count a volley once per body, never once per arrow.
- Texts that a rule asks for by name, sounds and joints are checked by `said.test.ts`. A joint with a wrong name threw an error in every picture while somebody burned, and the game stood still for good. A sound whose own name ends in a digit can't be asked for by that name.
- `Bout.open()` is called from outside (`duels.ts`), once the whole officer's class is set up. In the constructor of `Bout` the fields of the class that extends it don't exist yet.
- A stance that changes together with a move makes hands jump. Keep the old hold until the hands have arrived (`holds` in `poses/huntmaster.ts`).
- Measure joints from frame to frame in a real fight, not only in single moves. Most jumps are between two moves.
- Whatever fades in front of the camera uses `thin` in `shade.ts`, not `opacity`: then the order of drawing doesn't matter.
- What hangs on a skirt needs one of the skirt's bones and little baked shade. Rims of thick cloth need corners of their own. Folds deeper than the cloth is thick bake black. `ss(a, a, x)` divides by zero. A piece made from a sheet gives its `skin` the two numbers of the sheet, not a place.
- Two bones must never share one array when a pose is written down by hand.
- A tour that presses `F` has to face the person first: the mouse turns the hero, and somebody else may be nearer to where they look.
- Quest state set by hand needs all three: `story.at.x = { g: 0, n: 0, got: [] }`. After changing deeds call `fight.settleFolk()`.
- Simulated journeys with one seed are luck. Use four.
- Tests time out when pictures are being taken beside them.
- `bake_ao` lays a plane at height 0. A floor with dips below that is baked as if the dips were buried: dark patches like the shade of leaves, and two thirds of the light gone. Floors bring a shade of their own (`g['ao']`, see `sfloor` in `sett.py`).
- Every page with cards gets looked at with three companions at 1920 × 1080: four of you and the officer are the widest it ever gets, and that ran over both edges.
- The maps and the faces in the journal load after the title. Whoever shows one earlier must wait for `fetchMap`.

## Finishing work

- Update CHANGELOG.md in plain language, tick ROADMAP.md, and add new lessons to "Known traps" or ART.md.
- Commits: short imperative subject; the body says why.
