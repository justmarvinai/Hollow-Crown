# Hollow Crown: game design

Status: draft, waiting for answers in [USER_QUESTIONS.md](../USER_QUESTIONS.md). A mark like *(Q7)* means that answer can change the line.

## The game in one paragraph

A single-player, top-down action RPG in the browser. You cross a rich, sunlit kingdom where the harvest has never been better and the people bringing it in have stopped being people. Out in the world you fight fast, in real time, against crowds. The five officers who broke the realm are fought in turn-based duels with your whole party. You start alone, underpaid and holding someone else's cart. You end up deciding what the kingdom's good weather is worth.

## Pillars

Use these to settle arguments. If a feature serves none of them, cut it.

1. **Fast hands, clear eyes.** Input answers within one frame. Every enemy attack that matters is shown before it lands. If the player dies, they know why.
2. **Bright land, wrong people.** The world is beautiful, and the beauty is the clue. Fear comes from daylight and routine, not from darkness and skulls.
3. **Two fights, one build.** Gear, skills and companions matter in both the field and the boss duel. Nothing you earn is useful in only one of them.
4. **You are not alone.** Companions have jobs, opinions and gear. Losing one in a fight should hurt your plan, not only your numbers.
5. **Something new in your hands every ten minutes.** A weapon with a different rhythm, a skill change, a new person, a new place.

## The core loop

Explore a zone → fight packs and elites → loot and level → do **field work** against the zone's officer → fight the officer in a duel → bring people and news back to town → the town changes → next zone.

### Field work: what ties the two combat styles together

Each zone has three optional objectives that weaken its officer before the duel. For the Reeve of Kingsacre:

| In the field | In the duel |
|---|---|
| Burn the tithe barn | He starts without his armour of straw |
| Free the threshers at the mill | He can no longer call harvesters |
| Find his ledger | You see his next three moves instead of one |

You can walk straight to the officer and skip all of it. That is the hard way, and it pays better loot. Difficulty is set by how you play, not by a menu alone.

## Classes

A class decides your resource, your Q/E/R and your skill tree. Your **weapon** decides your left-click chain and right-click heavy. So finding a new weapon type changes how you play, not just a number.

| | **Warden** (tank) | **Cantor** (support) | **Reaver** (damage) |
|---|---|---|---|
| Main stat | Defense: also scales the Warden's damage | Intelligence: scales healing and spells | Strength |
| Resource | **Guard.** Fills when you block, get hit or stand near allies. | **Verse.** Each chain hit adds a note; heavy attacks play them out. | **Momentum.** Builds with hits, drains when you stop. |
| How it feels | You step *into* danger. A blocked blow becomes your next hit. | You fight on the beat. Four notes then a heavy makes a chord that heals friends and hurts foes. | You never stop. At full Momentum, dashes cut. |
| Alone | Slow and very hard to kill | Not helpless: offensive chords hit hard | Quick kills, thin armour |
| Weapons | Sword & shield, mace, morning star, twin hammers, greatsword | Staff, combat staff, wand & tome, mace, crossbow, shortsword | Shortsword, twin daggers, twin axes, great axe, greatsword, spear, dual crossbows |

*(Q8 names, Q9 abilities)*

**Starting abilities**

| | Q | E | R |
|---|---|---|---|
| Warden | **Shield Rush**: charge that carries enemies into walls | **Plant the Banner**: allies near it take less damage, enemies near it turn on you | **Judgement**: spend all Guard on a ground-breaking blow |
| Cantor | **Bright Note**: a bouncing bolt that heals allies it touches | **Refrain**: repeats your last chord for free | **Full Choir**: 6 seconds in which every hit is a chord |
| Reaver | **Reap**: spinning cut that pulls enemies in | **Blood Up**: spend health for speed and leech | **Headsman**: leap; kills reset it |

Each slot unlocks two alternatives by level 20, and each ability has upgrade choices that change how it behaves. So there are nine abilities per class and three equipped.

**Skill trees**: about 45 nodes per class in three branches. No "+2% damage" filler nodes; small stats come from gear. Respec at the tavern for gold *(Q12)*.

## Real-time combat

- **Left click**: 3 to 5 hit chain, click or hold. Each weapon has its own timing, reach and finisher.
- **Right click**: heavy. Tap for the quick version, hold to charge. Breaks guards and staggers.
- **Space**: dash toward movement. Two charges, about 1.2 s each. Cancels attack recovery and passes through enemies, with a short window of invulnerability.
- **Q / E / R**: abilities on resource and cooldown. **1**: healing flask, refilled by kills. **2**: utility item.
- **Input buffer** of 150 ms, so presses during a swing are never lost.
- **Hit feedback, always all of it**: hit-stop (30 to 90 ms by weight), flash, directional knockback, spark or splinter effect, camera kick, layered sound. Camera shake has a slider.

**Fairness rules**
- Red ground shapes mean "leave". Every heavy enemy attack has a readable wind-up of at least 0.45 s.
- At most four melee enemies press an attack at once; others circle, throw or flank. A crowd feels huge without being a coin flip.
- Off-screen enemies never start a heavy attack.
- No one-hit kills from full health on Normal.

**Enemy roles**: every pack is built from roles: *press* (rush), *hold* (shield, slow), *reach* (spears), *harass* (ranged), *swell* (buffs or raises others). A pack is a small problem to solve, not a pile.

**Elites** are fought in the open world. Each has a name, one or two modifiers and one signature move. Every zone has three fixed elites plus roaming ones.

## Boss duels (turn-based)

Reaching an officer cuts to a separate arena built from that zone, at eye level instead of top-down.

- **Party**: you plus up to three companions. The first boss assumes you and one companion.
- **Timeline** across the top shows who acts next. Speed matters. Some moves push a target back.
- **Resolve**: a shared pool. *Strike* adds 1, *Guard* adds 1 and halves the next hit, abilities cost 1 to 4.
- **Timed presses** *(Q10)*: press left click as your blow lands for a bonus. Press Space as theirs lands to dodge, or right click to parry with a tighter window for a counter. An automatic setting is available.
- **Break bar**: each officer has two weaknesses among slash, pierce, blunt, fire, frost and light. Break it and they lose their next turn and take extra damage.
- **Phases**: three each. A phase changes the arena, not just the numbers.
- **Intent**: you always see what the boss is about to do, unless hiding it is that boss's trick.
- **Length**: 6 to 10 minutes. Lose, and you retry at once with a different line-up or loadout.

| Officer | Zone | What makes the duel different |
|---|---|---|
| The Reeve | Kingsacre | Gathers sheaves each round. Cut them down or his maul gets heavier. |
| The Huntmaster | Hartwood | Names one of you as the quarry. That person is hunted until you swap the mark. |
| The Toll-Dame | Low Fen | Takes a toll every round: Resolve, a buff, or gold. You choose what to pay. |
| The Marshal | Chalk Downs | Jousting lanes. Pick lance height and lane; he does too. |
| The Mint-Master | The Deepings | Strikes copies of your party. Every coin has two faces and so does every attack. |
| King Osbert | Crownhold | Uses what the other five taught you, in one fight. |
| The Crown | Crownhold | The ending. Not described here; see [STORY.md](STORY.md). |

## Companions

Eight can be recruited, three can come along; switch at the tavern in Harrow Cross *(Q11)*. Each has two roles you can put them in, their own weapon types, all eight gear slots, a small skill tree of 12 nodes and a personal quest. Details are in [STORY.md](STORY.md).

- In the field they act on their own and follow three stances: *with me*, *hold*, *go wild*. Hold **Tab** to give a target or place.
- They never steal the show: they deal about a third of what a player build does, and they draw fire, heal, control or break guards.
- Downed companions can be helped up with **F**. They are never lost for good.
- They earn full experience on the bench, so swapping is never punished.

## World

Six regions around one town, joined by roads and gates. Each is wide enough to wander in, with rivers, hedges, walls and cliffs quietly doing the guiding. You can see the next region before you can enter it, and Crownhold castle is visible from every bright zone.

| Region | Levels | Light and look | Found there |
|---|---|---|---|
| **Kingsacre** | 1–7 | July afternoon; barley, poppies, dry-stone walls, windmills | Hollowed harvesters, levies, scarecrows, crop beetles |
| **Hartwood** | 7–13 | Morning sun through old oaks; bluebells, deer rides | Beaters, hounds, stags gone wrong, poachers |
| **The Low Fen** | 13–19 | *Dark zone.* Mist, lanterns, black water, reeds | Eel-men, bog candles, ferry dead, leeches |
| **The Chalk Downs** | 19–25 | High wind, white cliffs, thyme and harebells; a tournament that never ended | Lancers, squires, pavilion guards, giant hares |
| **The Deepings** | 25–30 | *Dark zone.* Silver mine: lamplight, crystal, flooded halls | Coin-golems, blind miners, mint-hounds |
| **The King's Garden** and **Crownhold** | 30–36 | Sunset; roses run wild, hedge mazes, fountains, then the castle | Gardeners, statues, household guard |

**Each region has**: a main road and at least three side areas, one side dungeon with an elite, three fixed elites, field work, 12 to 20 secrets, two repeating world events and one moment built purely to make you stop and look.

**Harrow Cross** is the town. It begins half empty. People you help move in: smith, tailor, herbalist, map seller, a very bad bard. The inn is called The Spare Horse.

## Items

**Slots**: weapon, helmet, chestplate, gauntlets, leggings, boots, two accessories. Two-handed, dual and sword-and-shield sets all use the single weapon slot. Armour fits everyone; only weapons are tied to class.

| Rarity | Colour | Random stats | Extra |
|---|---|---|---|
| Common | Bone | 0–1 | |
| Uncommon | Green | 2 | |
| Rare | Blue | 3 | |
| Epic | Purple | 4 | One slot-specific trait |
| Legendary | Amber | 4 | A power that changes a skill or rule (about 40 exist) |
| Mythical | Crimson and gold | 5 | Boss-only. A power plus its own look and effect (two per officer, 14 total) |

- **Main stats** are Defense, Intelligence and Strength, plus Vitality for everyone. Drops lean toward your party (about 70%), so most loot is useful to *someone* you travel with.
- **Characteristics**: weight changes dash distance, material changes resistances, and origin ("Hartwood-made") counts toward small two-piece bonuses.
- **You wear what you find.** Every armour slot has separate models per material tier, coloured by the item. Epic and up add trim, glow or moving parts. Weapons are always their real model.
- **Sources**: enemies, elites, chests, secrets, traders, quests, officers. Beams of light mark Epic and up, with a different sound for each tier.
- **Smith**: upgrade, reroll one stat, salvage, move a legendary power to another item *(M8)*.
- **Protection against bad luck**: long dry spells quietly raise the chance of an Epic or better.

## Progression

- Level cap 40; the story ends around 36. Every level gives a skill point. Levels 5, 10, 15 and 20 also open an ability choice.
- Zones have fixed level ranges, so coming back strong feels strong *(Q13)*.
- Companions share your level.
- **After the story**: *Crown Tiers* reopen every region with new modifiers, harder officers and Mythical chances, plus **The Long Table**, a boss rush in the Crownhold great hall *(Q15)*.

## Difficulty

Story, Normal, Hard and Crown, changeable at any time in town. Dying in the field sends you to the last waystone with everything you own; enemies recover *(Q14)*.

## Controls

| Input | Action | Input | Action |
|---|---|---|---|
| WASD | Move | B | Inventory |
| Mouse | Aim | C | Character |
| Left click | Chain attack | K | Skills |
| Right click | Heavy attack | J | Journal |
| Q / E / R | Abilities | M | Map |
| Space | Dash | Tab (hold) | Companion orders |
| F | Interact, help up | Alt (hold) | Show item names |
| 1 / 2 | Flask, item | Esc | Menu |
| Wheel | Zoom | | All rebindable |

## Interface

Health and resource sit either side of a small ability bar at the bottom centre. Party frames top left, objective and map top right. Nothing else is permanent. Damage numbers can be turned off. Item comparisons say plainly what gets better or worse.

## Out of scope

Multiplayer, trading between players, real money, user accounts *(Q18)*, phones as a main target *(Q2)*.
