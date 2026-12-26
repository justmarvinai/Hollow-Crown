# Animation and combat feel

The most important document in the project. Players forgive a plain rock. They never forgive a sword that feels like a stick.

## The standard

1. **The game answers first and explains later.** A press changes something on screen within one frame, even if the big movement takes longer.
2. **Weight comes from contrast.** Slow gather, very fast strike, long settle. A swing at constant speed has no weight, however good the pose.
3. **Nothing pops.** Every change of movement passes through a blend, a step or a turn. No sliding feet, no snapping heads.
4. **The whole body does it.** Every attack starts in the feet and hips and arrives at the hand last. Cloth, hair and straps arrive later still.
5. **The world notices.** Grass bends, dust lifts, cloaks catch, barley parts, shields ring.
6. **The player can always leave.** Dash cancels anything except the last few frames of a committed heavy.

## Time budget from press to picture

| Step | Limit |
|---|---|
| Input read, game rule applied | same step (1/120 s) |
| First visible change (pose, facing, dust) | next drawn frame |
| Light attack contact | 90 to 140 ms |
| Heavy attack contact, uncharged | 260 to 380 ms |
| Dash at full speed | 30 ms |

Attacks turn the character to the cursor during the gather and lock direction just before contact. Light attacks slide up to 1.2 m toward a target already in front of the player, so blows connect without feeling automatic.

## Anatomy of an attack

Every attack is described as data with these phases, so rules, animation, sound and effects always agree.

| Phase | What happens | What the player feels |
|---|---|---|
| Gather | Weight shifts away from the target | Intent |
| Strike | 3 to 5 frames at 60 fps, blade trail on | Speed |
| Contact | Hit-stop, flash, knock, sound, camera | Impact |
| Follow | Body overshoots, cloth swings past | Weight |
| Settle | Next input accepted from the first third | Rhythm |

Reference, sword and shield, in milliseconds:

| Move | Gather | Strike | Hit-stop | Follow | Next input from |
|---|---|---|---|---|---|
| Chain 1, cut across | 80 | 60 | 35 | 170 | 90 after contact |
| Chain 2, back cut | 70 | 60 | 35 | 170 | 90 |
| Chain 3, shield punch | 110 | 50 | 55 | 200 | 120 |
| Chain 4, overhead | 190 | 70 | 90 | 300 | 200 |
| Heavy, tap | 280 | 70 | 90 | 330 | 240 |
| Heavy, full charge | 750 | 80 | 130 | 420 | 300 |

## Hit reactions

An enemy's reaction depends on the blow, not on a random pick.

| Force | Reaction |
|---|---|
| Light | Flinch away from the blade, upper body only, keeps its feet |
| Medium | Step back, balance lost, attack interrupted |
| Heavy | Thrown, tumbles, gets up |
| Killing | Falls in the direction of the hit, with that hit's strength. Straw, petals and splinters. No blood, ever. |

- Hit-stop applies to the two people involved, never to the whole game. Whoever is hit stands still for a moment. Whoever strikes only slows down, to a fifth of their speed: a full stop several times in a row looked like a game that stutters.
- Blocked, resisted and broken-guard hits each have their own spark, sound and recoil.
- Several enemies hit by one swing are hit one after another along the arc, a few milliseconds apart.
- **Somebody big stands firm** after they have been off balance: four and a half seconds in which nothing moves them. Hits still spark, flash and hurt. Without it four people keep an elite dizzy from the first blow to the last.
- **One volley is one hit.** A fan of arrows that lands in one body counts once, or standing close would be the best way to shoot.
- The dead stay a moment, then come apart into straw and petals that the wind takes.

## What every character can do

**Player and companions**: idle with weight shifts and small habits; walk and run in eight directions with the upper body aiming on its own; start, stop, quick turn; dash in four directions; hit from four sides; knocked down and up; block and parry; flask on the move; pick up, open, talk; downed and helped up; a reaction to rain, cold water and long grass.

**Work**: mining, felling, cutting herbs, casting and pulling in a line, eating. A stroke follows the same steps as a blow, only slower: the tool goes up, waits, falls fast, and bites. What it hits answers in the same moment: the rock jolts, the tree shakes and drops leaves, the last stroke breaks it. The instant it lands is also the instant to press again, so picture, sound and ring have to agree to the hundredth.

**Weapons**: 15 types share five body styles (one-handed with shield, two-handed, paired, long shaft, caster and crossbow). Each type has its own chain, heavy, dash attack, idle and way of being carried.

**Enemies**: two idles, a way of noticing you, a gait nobody else has, two or three attacks, all four hit reactions, two deaths, and a habit from their old job. Harvesters step in rhythm with one another even when they are chasing you.

**Animals**: they look before they go. Every attack begins with a change of the whole outline that you can read from above: a hound lowers its chest, a boar scrapes with one foot, a stag puts its head down. Feet stay where they were put, at a trot and at a gallop. They turn in a curve, never on the spot, and a boar that has started can't stop. That is what logs are for.

**Officers**: everything above plus an entrance, a change of posture per phase, and a death that gets its own camera.

## How it is made

There is no motion capture and nothing is downloaded, so quality comes from method.

1. **One skeleton** for all people: fingers in groups, twist in forearms and thighs, extra bones for cloak, skirt and straps.
2. **Key poses are written as data** in `src/content/bodies.ts`, about 5 to 10 per attack. A pose says where hips, chest, head, hands, feet and weapon are, not how each joint bends. Hips, chest, arms and weapon each have their own timing. The offset between them is what makes movement look alive.
3. **The body is solved live, every frame** (`src/anim/`): arms and legs reach for their targets, feet stay planted until they step, and a new move picks up the speed of the old one instead of cutting to it. M0 planned to bake clips in Blender. Solving live won, because a blocked swing, a slope or a turn halfway through a blow changes the pose at once.
4. **On top of the poses:**
   - steps chosen from actual speed and direction, on uneven ground
   - head and chest aim at the cursor or the threat
   - lean into turns and sudden stops
   - cloaks simulated as cloth, pushed by wind and movement
   - hit recoil added to whatever is playing
   - thrown and killed people fall as linked bodies, then blend back into the get-up move
5. **Crowds** go through the same code, so every harvester steps, leans and recoils on their own. All of one kind are drawn in one call.

## How it is judged

The dev container has no graphics card, but the game's logic runs in fixed steps. So I can render any fight frame by frame and play it back at true speed. Every new move is checked as:

- a **filmstrip** of 12 frames: does each frame read as a clear shape?
- a **full-speed clip** at the real camera distance
- a **quarter-speed clip** looking for sliding feet, pops and clipping cloth
- **a search for jumps**: `tools/jumps.mjs` plays a long random fight and lists every limb that moves too far in one frame. In M1 it found feet snapping when a lunge stopped and scythes flipping when people got up, both invisible in the filmstrips. In M2 it found the axes jumping three metres when a whirl ended facing the other way. In M4 it found long weapons flipping from front to back in one frame, and feet a metre ahead of the body after a charge.

Then you play it. Your hands have the final word.

## Settings we always offer

Camera shake, hit-stop strength, damage numbers, flash intensity, hold or tap for charging, automatic timing in duels.
