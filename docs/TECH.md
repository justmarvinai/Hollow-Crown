# Technical plan

## Stack

| Part | Choice | Why |
|---|---|---|
| Language | TypeScript, strict | A game this size needs the compiler to catch mistakes |
| Build | Vite | Fast reload, static output, no setup on Vercel |
| Rendering | three.js **0.187.0**, pinned, using its node shader system (TSL) | Proven in the style lab. One shader source runs on WebGL2 and WebGPU |
| Graphics backend | **WebGL2 by default**, WebGPU as an opt-in setting | See "Backend" below |
| Interface | HTML and CSS over the canvas, Preact for menus | Sharp text, quick to build. The in-fight HUD writes to the DOM directly |
| Game logic | Our own, plain TypeScript, no engine | Has to run without graphics for tests |
| Physics | None. Circles, walls and a height map | A top-down ARPG doesn't need a physics engine, and hundreds of enemies stay cheap |
| Pathfinding | Flow fields for crowds, grid A* for companions | One field serves a whole pack |
| Sound | Web Audio; effects and music rendered from our own Python scripts | No bought or downloaded audio |
| Saves | IndexedDB, with export to a file | No server needed *(Q18)* |
| Assets | Python 3.13 and Blender 5.3 as a module (`bpy`) | Real modelling, baking and rigging by script |
| Tests | Vitest for logic, Playwright for the running game | |
| Hosting | Vercel Hobby, static files only | No server functions, so no function limits |

### Backend

The style lab renders correctly through WebGL2. WebGPU **could not be tested** in the development container: even a single cube crashes its software GPU. So we ship what we can check. WebGPU becomes the default only after it has run on real hardware, including yours.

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

**The one rule that matters: `sim/` never imports from `render/`, `ui/` or three.js.** The simulation runs at a fixed 60 steps a second with seeded random numbers. Rendering interpolates between steps. That makes combat testable, repeatable and independent of frame rate.

- Content is data. A new sword, enemy or quest should not need new code.
- The simulation emits events (`hit`, `died`, `dropped`). Render, sound and UI listen.
- Saves carry a version number, and every change to the format ships with a migration and a test.

## Performance budget

Target: 60 fps at 1080p on a mid-range laptop GPU, High preset *(Q2)*.

| | Limit |
|---|---|
| Frame | 16.6 ms: 4 ms logic, 10 ms GPU, the rest spare |
| Draw calls | 500 |
| Triangles in view | 2.5 million |
| Enemies active | 80 on screen, 200 simulated |
| First load to title | 12 MB |
| Each region | 10 MB, loaded in the background |
| Whole game | 60 MB |

- Crowds are drawn in one call per enemy type, with animation stored in textures.
- Grass and flowers are instanced and thin out with distance and preset.
- Four presets plus automatic resolution. Shaders compile behind the loading screen, never mid-fight.

**Speed can't be measured in the development container**: it has no graphics card. From M1 the game has an on-screen performance panel (`F3`) with a "copy report" button. Those reports are the only real numbers we will have, so please send them.

## Vercel Hobby limits that shape the build

- 100 GB of transfer a month. At 60 MB for the whole game, that is roughly 1,600 complete downloads. Files are content-hashed and cached forever, so returning players cost almost nothing.
- 100 MB of source files when uploading through Vercel's command line. We deploy from Git instead.
- 100 deployments a day.
- **Non-commercial, personal use only** *(Q3)*.

Sources: [Limits](https://vercel.com/docs/limits), [Hobby plan](https://vercel.com/docs/plans/hobby), [Fair use](https://vercel.com/docs/limits/fair-use-guidelines). Checked December 2026 through search results, as the site itself is blocked from the container.

Blender can't run on Vercel, so **built assets are committed** to the repository.

## Testing

| | What | When |
|---|---|---|
| Logic | Damage, loot odds, skills, duel rules, save migration | Every commit |
| Simulated fights | Bots play each class against each pack; results must stay inside set ranges | Every balance change |
| Browser smoke test | Boot, make a character, fight, save, reload | Every push |
| Screenshots | Fixed views per region, compared by eye | Every visual change |
| Feel and speed | You, on real hardware | Every milestone |

## Biggest risks

| Risk | Plan |
|---|---|
| Animation looks stiff. It is the hardest thing to make by script. | First thing built in M1, before any content. Layered motion: authored key poses, springs on cloth and hair, foot placement, aim twist. |
| Too slow on ordinary laptops | Performance panel in M1; content waits until the first area holds 60 fps on your machine |
| Turn-based duels feel like a different game | Same characters, gear, abilities and timing sense; field work links them; first full duel in M4, before four more get built |
| Content sprawl | Kingsacre is finished completely before region two starts, and sets the bar |
| three.js changes under us | Version pinned; upgrades are their own commit |
