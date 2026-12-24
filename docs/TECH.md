# Technical plan

## Stack

| Part | Choice | Why |
|---|---|---|
| Language | TypeScript, strict | A game this size needs the compiler to catch mistakes |
| Build | Vite | Fast reload, static output |
| Rendering | three.js **0.187.0**, pinned, using its node shader system (TSL) | Proven in the style lab. One shader source runs on WebGL2 and WebGPU |
| Graphics backend | **WebGL2 by default**, WebGPU as an opt-in setting | See "Backend" below |
| Interface | HTML and CSS over the canvas, Preact for menus | Sharp text, quick to build. The in-fight HUD writes to the DOM directly |
| Game logic | Our own, plain TypeScript, no engine | Has to run without graphics for tests |
| Physics | None. Circles, walls and a height map | A top-down ARPG doesn't need a physics engine, and hundreds of enemies stay cheap |
| Pathfinding | Flow fields for crowds, grid A* for companions | One field serves a whole pack |
| Sound | Web Audio; effects and music rendered from our own Python scripts | No bought or downloaded audio |
| Saves | IndexedDB, with export to a file | No server needed |
| Assets | Python 3.13 and Blender 5.3 as a module (`bpy`) | Real modelling, baking and rigging by script |
| Tests | Vitest for logic, Playwright for the running game | |
| Hosting | Vercel Hobby, static files only | No server functions, so no function limits |

### Backend

The style lab renders correctly through WebGL2. WebGPU **could not be tested** in the development container: even a single cube crashes its software GPU. So we ship what we can check. WebGPU becomes the default only after it has run well on real hardware, including yours.

### Considered and dropped

- **Babylon.js, PlayCanvas**: capable, but our look depends on custom shaders and post effects, and three.js gives the most direct control.
- **Unity or Godot web export**: large downloads, slow start, little control over the render pipeline.
- **React Three Fiber**: adds a layer between the game loop and the renderer that we don't want.

## Layout (from M1)

```
src/
  sim/        game rules, no three.js, no DOM, runs in Node
  render/     scene, materials, post, animation, effects, camera
  duel/       turn-based rules (pure) and presentation
  ui/         HUD and menus
  audio/
  content/    data: items, skills, enemies, zones, quests, text
  app/        boot, loading, saves, settings, input
tools/assets/ Python asset builders
public/       built assets, content-hashed
tests/        logic and browser tests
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
| Draw calls | 600 |
| Triangles in view | 4 million on Ultra, 1.5 million on Medium |
| Enemies active | 80 on screen, 200 simulated |
| First load to title | 20 MB |
| Each region | 18 MB, loaded in the background |
| Whole game | 150 MB |

- Crowds are drawn in one call per enemy type, with animation stored in textures.
- Grass and flowers are instanced and thin out with distance and preset.
- Any window shape from 16:10 to 32:9. The view is framed by height; wider screens see more to the sides.
- Four presets plus automatic resolution. Shaders compile behind the loading screen, never mid-fight.

**Speed can't be measured in the development container**: it has no graphics card. From M1 the game has an on-screen performance panel (`F3`) with a "copy report" button. Those reports are the only real numbers we will have, so please send them.

## Vercel Hobby limits that shape the build

- 100 GB of transfer a month. At 150 MB for the whole game, that is roughly 650 complete downloads. Files are content-hashed and cached forever, so returning players cost almost nothing.
- 100 MB of source files when uploading through Vercel's command line. We deploy from Git instead.
- 100 deployments a day.
- **Non-commercial, personal use only.** Confirmed: the game is non-commercial.

Sources: [Limits](https://vercel.com/docs/limits), [Hobby plan](https://vercel.com/docs/plans/hobby), [Fair use](https://vercel.com/docs/limits/fair-use-guidelines). Checked December 2026 through search results, as the site itself is blocked from the container.

Blender can't run on Vercel, so **built assets are committed** to the repository.

You run Vercel yourself. The project's side of the deal: `npm run build` at the repository root writes a plain static site to `dist/`, with no special settings and no environment variables. `visual_art_examples/` is never part of the build.

## The realistic look: what it takes

| Technique | Why | Presets |
|---|---|---|
| Baked texture sets (colour, normal, roughness and metal) | Most of the realism, almost free at runtime | All |
| Several shadow maps by distance, plus short screen-space contact shadows | Things sit on the ground | All, fewer on Medium |
| Ambient occlusion | Depth in grass, folds and stonework | All |
| Light through leaves, petals, skin and cloth | Sunlight feels like sunlight | All |
| Temporal anti-aliasing with sharpening | Thin grass and mail stop shimmering; allows upscaling | High and Ultra |
| Reflections of the sky and scene in metal and water | Armour looks like metal | High and Ultra |
| Sun shafts and height fog | Mornings in Hartwood, dusk in the Fen | High and Ultra |
| Bounced light in screen space | Softer, richer shade | Ultra, if it earns its cost |

M0 proved shadows, ambient occlusion, light through plants, bloom and grading on WebGL2. **The rest is unproven on WebGL2** and gets tested at the start of M1. Anything that fails or costs too much is dropped, not faked.

## Testing

| | What | When |
|---|---|---|
| Logic | Damage, loot odds, skills, duel rules, save migration | Every commit |
| Simulated fights | Bots play each class against each pack; results must stay inside set ranges | Every balance change |
| Browser smoke test | Boot, make a character, fight, save, reload | Every push |
| Screenshots | Fixed views per region, compared by eye | Every visual change |
| Animation | Fights rendered frame by frame, reviewed as filmstrips and true-speed clips ([FEEL.md](FEEL.md)) | Every new move |
| Screen shapes | 1920 × 1080, 3440 × 1440 and 2560 × 1600 | Every interface change |
| Feel and speed | You, on real hardware | Every milestone |

## Biggest risks

| Risk | Plan |
|---|---|
| Animation looks stiff. It is the hardest thing to make by script. | First thing built in M1, before any content. Method and standards in [FEEL.md](FEEL.md). |
| Realism falls into the uncanny middle | Proven on one character and one meadow first, next to the M0 frame. If a face doesn't hold up, helmets, hoods and distance do the work. |
| Too slow on ordinary laptops | Performance panel in M1; content waits until the first area runs well on your machine |
| Turn-based duels feel like a different game | Same characters, gear, abilities and timing sense; field work links them; first full duel in M7, before a whole region depends on it |
| Content sprawl | Kingsacre is finished completely before region two starts, and sets the bar |
| three.js changes under us | Version pinned; upgrades are their own commit |
