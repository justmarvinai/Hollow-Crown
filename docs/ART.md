# Art direction

Status: three directions proven in-engine, waiting for the choice in [USER_QUESTIONS.md](../USER_QUESTIONS.md) (Q1). Everything below holds for any of them. The section "Look" gets rewritten once one is chosen.

Frames: [`docs/art/`](art/). Source: [`prototypes/style-lab/`](../prototypes/style-lab/).

| | High Summer *(recommended)* | Oil & Canvas | Illuminated |
|---|---|---|---|
| Idea | July afternoon, realistic light on stylised shapes | A Romantic landscape painting in motion | A 1410 royal manuscript come alive |
| Strength | Clearest in a crowd, works in every region | Mood, boss arenas | Unmistakable, cheap to run |
| Risk | Shows weak models and stiff animation | Soft detail, eye fatigue, heavy on laptops | Less atmosphere, dark zones need their own design |

## What the player must see, in this order

1. Danger (red ground shapes)
2. Their own character
3. Enemies that are about to act
4. Loot
5. Companions
6. The world

When a scene fails this order, fix the world first: lower its contrast, not the danger's.

## Reserved colours

| Colour | Means | So never use it for |
|---|---|---|
| Vermilion `#ff3a1c` | Enemy attack area | Player effects, large props |
| Crownwort gold `#ffae12`, glowing | The crown's influence, hollowed enemies | Ordinary flowers, UI decoration |
| Royal blue `#2348a8` | The crown's servants, past and present | Random cloth |
| Amber light column | Legendary drop | Any other light column |

Poppies are red too. They stay small, never glow and thin out where fights happen.

## Shape

- Characters are about seven heads tall, with oversized shoulders, hands and weapons, because they are seen from above.
- **From above, a character is a head, shoulders and a back.** Put identity there: hat, pauldrons, cape, plume.
- Each class and enemy must be recognisable as a solid black shape at 100 px tall.
- Hollowed people keep their work clothes. What is wrong with them is posture, pace and flowers, not gore.
- Stone is hand-cut and a bit crooked. Nothing has a perfectly straight, razor-sharp edge.

## Light

- One warm key light from the upper left of the screen, about 35° above the horizon in bright regions. Shadows fall toward the lower right and never across the player's feet at a fight's centre.
- A weak fill from the camera side, so faces and armour never go black.
- Slow cloud shadows drift over open ground.
- Dark regions keep a visible light source within one screen. Dark never means "can't see".

## Camera

- Field: pitch about 52°, 34° lens, slight zoom range, no rotation. Leads a little toward the cursor.
- Duel: low and wide, around 2 m off the ground, party at the front left, boss right of centre, landmark behind.
- Trees between camera and player fade out.

## Regions

| Region | Dominant | Support | Accent | Time |
|---|---|---|---|---|
| Kingsacre | Barley gold | Meadow green | Poppy, cornflower | Late afternoon |
| Hartwood | Leaf green | Bark umber | Bluebell violet | Morning |
| Low Fen | Reed olive | Black water | Lantern amber | Overcast dusk |
| Chalk Downs | Chalk white | Sea blue | Pavilion stripes | Noon, high wind |
| The Deepings | Slate blue | Silver | Forge orange | Lamplight |
| King's Garden, Crownhold | Rose pink | Warm limestone | Royal blue | Sunset |

## Models: how they are made

All assets are written as Python in `prototypes/style-lab/assets/` (moves to `tools/assets/` in M1) and built by a script. Nothing is bought or downloaded.

1. Sculpt with signed distance functions (`kit.py`): smooth joins, cuts, shells, worn edges.
2. Mesh, simplify, and take shading normals **from the sculpt**, not the simplified mesh. That is why low triangle counts still look smooth.
3. Paint colour, metal, roughness and glow per vertex.
4. Bake ambient shadow in Blender (Cycles, CPU).
5. Export. The whole test kit builds in about 28 seconds.

### Budgets per model

| | Triangles | Notes |
|---|---|---|
| Player, companions | 25–40k | Separate parts per armour slot |
| Common enemy | 6–10k | Lighter version beyond 25 m |
| Officer | 60–80k | Seen up close in duels |
| Large prop | 5–15k | |
| Distant landmark | 20–40k | The test castle is 128k. Too heavy; rebuild. |

### Learned the hard way

- Straw and thin tubes bake almost black. Use about 45% ambient shadow strength on them.
- Clamp roughness to 0.3 or above and limit brightness before bloom, or polished steel flares.
- Quilted cloth in skin-like colours reads as a bare chest. Give padding a strong dye.
- A front leg pokes through narrow skirts. Widen the front hem by the stride.
- Noise-based clouds look like static. Clouds are sculpted from lit puffs and baked.
- Grass must use the ground's own colour at its roots, or it looks like it is floating.

## Effects

Shapes first, particles second. A slash is one clean arc with a bright edge. Player effects are cool or white, enemy effects are red or gold. Everything an attack leaves behind is gone in 0.4 s.

## Interface art

Each look has a sample skin on the comparison page. Shared rules: solid backing behind text, one ornament per panel at most, item icons rendered from the real 3D models.
