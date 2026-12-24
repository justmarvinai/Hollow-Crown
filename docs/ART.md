# Art direction

**Locked: High Summer, pushed toward realism.** Heavier painted skies in story scenes and boss arenas. The illuminated-manuscript style is used for the map, loading screens and chapter cards.

Starting point: [`docs/art/summer-field.webp`](art/summer-field.webp) and [`summer-battle.webp`](art/summer-battle.webp). The other frames are kept as records.

**The sentence to hold on to:** a real July in a kingdom that never existed. Materials, light and plants behave like the real thing. Shapes, heraldry and scale are allowed to be fantasy.

## From the test frame to realistic

The M0 frame is charming but toy-like. This is why, and what changes. The first job in M1 is to prove these on one character and one patch of meadow, side by side with the old frame.

| Toy-like now | Realistic target |
|---|---|
| Smooth, single-piece bodies; metal like balloons | Separate plates with thickness, straps, rivets, gaps with mail and padding behind them |
| Colour painted per vertex, one roughness | Baked texture sets per item: fine normals, wear on edges, dirt in creases, woven cloth, grained leather |
| Mannequin proportions, blank faces | 7.5 heads tall, real hands, sculpted faces, skin that lets light through, hair in strands |
| Flowers twice too big, evenly scattered, neon | Life-size heads, thick drifts and bare gaps, colours taken down a third, bent and half-open ones |
| One kind of grass blade | Four grasses, seed heads, clover, dead thatch, trampled patches |
| Trees as green clouds | Real branch structure, layered foliage, sky visible through the crown, varied greens |
| Fairy-tale castle, blue cones everywhere | A working fortress: weathered stone, repairs, scaffolding, few roofs, believable walls |
| Flat red danger shape | Light pressed into the grass: bright rim, faint fill, blades still visible |
| Plain dirt | Pebbles, cart ruts, puddle marks, straw, stones that sit *in* the ground |

**What stays stylised on purpose**: slightly larger weapons and shoulders (10 to 15%), so people read from above; clear colour grouping; effects with clean shapes.

## What the player must see, in this order

1. Danger
2. Their own character
3. Enemies that are about to act
4. Loot
5. Companions
6. The world

When a scene fails this order, fix the world first: lower its contrast, not the danger's. Realism never wins against this list.

## Reserved colours

| Colour | Means | So never use it for |
|---|---|---|
| Vermilion `#ff3a1c` on the ground | Enemy attack area | Player effects, large props |
| *Glowing* crownwort gold `#ffae12` | The crown's influence, hollowed enemies | Ordinary flowers, interface, armour trim. Those use dull gilt. |
| Royal blue `#2348a8` | The crown's servants, past and present | Random cloth |
| Amber light column | Legendary drop | Any other light column |

Poppies are red too. They stay small, never glow and thin out where fights happen.

## Armour

References in `visual_art_examples/armors/`. What they do well: **one motif per set, told three ways** (silhouette, ornament, material), so you can name a set from across the room. We use that principle with our own motifs. Not ours to use: stag, lion, fortress, dragon, shell, oak leaf, wolf, corsair, sun, raven, desert wanderer, star witch.

Every region has three sets, one per weight. All classes can wear all of them. Weight changes dash distance.

| Region | Heavy | Medium | Light |
|---|---|---|---|
| **Kingsacre** | *Tithe Guard*: ploughshare shoulders, helmet crest like a bound sheaf | *Carter*: harness straps, horse brasses, a feed-sack hood | *Gleaner*: plaited straw mantle over poppy-dyed linen |
| **Hartwood** | *Verderer*: plates ridged like bark, boar-tusk visor | *Beater*: collar leather, bells, a whistle on a cord | *Bluebell*: layered violet wool, birch-bark cuffs |
| **Low Fen** | *Ferryman*: tarred bronze lashed with rope, heron-neck crest | *Eelskin*: dark, glossy, close-fitting, bone hooks | *Reed-cutter*: long reed cape, lantern at the hip |
| **Chalk Downs** | *Tilt*: frog-mouthed jousting helm, one huge shoulder, enamel stripes | *Squire*: quilted checks, buckles everywhere | *Pavilion*: tent-striped panels, trailing pennons |
| **The Deepings** | *Proof*: scales struck like coins, hammered silver | *Forewoman*: thick apron, candle-ringed helmet | *Assayer*: smoked-glass lenses, grey silk weighted with silver |
| **Crownhold** | *Household*: white harness with rose enamel | *Gardener*: thorn-stitched gloves, pruning hooks | *Mourning Court*: black velvet and a fine gold veil |

- That is 18 sets of five pieces, plus a plain set per weight to begin with. Mixed pieces must look good together: shared joints, shared collar line, shared belt height.
- **Rarity adds craft, not glow**: Common is worn and patched. Rare gains trim. Epic gains a moving part such as a chain, plume or pennon. Legendary gains a unique piece on top. Mythical items carry a trace of the officer they came from, and only they may use crownwort light.
- Your personal cloth colour shows on linings, sashes and plumes.

## Shape

- **From above, a character is a head, shoulders and a back.** Put identity there.
- Each class and enemy must be recognisable as a solid black shape at 100 px tall.
- Hollowed people keep their work clothes. What is wrong with them is posture, pace and flowers.
- No blood and no gore. Straw, petals, splinters, dust, sparks.
- Stone is hand-cut and a bit crooked. Nothing has a perfectly straight, razor-sharp edge.

## Light

- One warm key light from the upper left of the screen, about 35° above the horizon in bright regions. Shadows fall toward the lower right and never across the player's feet at a fight's centre.
- A weak fill from the camera side, so faces and armour never go black.
- Sunlight passes through leaves, petals, grass, ears and thin cloth.
- Small things touch the ground with their own contact shadow. That is half of realism.
- Slow cloud shadows drift over open ground. Pollen, seeds and insects in the light.
- Dark regions keep a visible light source within one screen. Dark never means "can't see".

## Camera

- Field: pitch about 52°, 34° lens, slight zoom range, no rotation. Leads a little toward the cursor. Framed by height, so wide monitors see more to the sides.
- Zooming fully in lowers the angle, for looking at your character and the view.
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

1. Sculpt a detailed version with signed distance functions (`kit.py`): plates, seams, folds, damage.
2. Mesh and simplify to a game version.
3. **Bake the detailed version onto the game version** in Blender: normals, ambient shadow, edge wear.
4. Paint material layers from those bakes, so scratches land on edges and dirt lands in creases.
5. Fine repeating detail (weave, grain, brushed metal) is added in the shader up close.
6. Rig, export, compress.

M0 did steps 1, 2 and a simple version of 3. The rest is new in M1.

### Budgets per model

| | Triangles | Textures | Notes |
|---|---|---|---|
| Player, companions | 40–60k | 2 × 2048 | Separate parts per armour slot |
| Common enemy | 8–14k | 1024 | Two lighter versions for distance |
| Officer | 80–120k | 3 × 2048 | Seen up close in duels |
| Large prop | 5–15k | Shared sheets | |
| Distant landmark | 20–40k | 1024 | The test castle is 128k. Rebuild. |

### Learned the hard way

- Straw and thin tubes bake almost black. Use about 45% ambient shadow strength on them.
- Clamp roughness to 0.3 or above and limit brightness before bloom, or polished steel flares.
- Quilted cloth in skin-like colours reads as a bare chest. Give padding a strong dye.
- A front leg pokes through narrow skirts. Widen the front hem by the stride.
- Noise-based clouds look like static. Clouds are sculpted from lit puffs and baked.
- Grass must use the ground's own colour at its roots, or it looks like it is floating.

## Effects

Shapes first, particles second. A slash is one clean arc with a bright edge. Player effects are cool or white, enemy effects are red or gold. Everything an attack leaves behind is gone in 0.4 s.

Interface art: [UI.md](UI.md). Movement: [FEEL.md](FEEL.md).
