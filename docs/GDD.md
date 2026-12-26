# Hollow Crown: game design

Status: current plan, updated with your answers. They are recorded in [USER_QUESTIONS.md](../USER_QUESTIONS.md). How things move and hit is in [FEEL.md](FEEL.md); the interface is in [UI.md](UI.md).

## The game in one paragraph

A single-player, top-down action RPG in the browser. You cross a rich, sunlit kingdom where the harvest has never been better and the people bringing it in have stopped being people. Out in the world you fight fast, in real time, against crowds. The five officers who broke the realm are fought in turn-based duels with your whole party. You start alone, underpaid and holding someone else's cart. You end up deciding what the kingdom's good weather is worth.

## Pillars

Use these to settle arguments. If a feature serves none of them, cut it.

1. **Fast hands, clear eyes.** Input answers within one frame. Every enemy attack that matters is shown before it lands. If the player dies, they know why.
2. **Bright land, wrong people.** The world is beautiful, and the beauty is the clue. Fear comes from daylight and routine, not from darkness and skulls.
3. **Two fights, one build.** Gear, skills and companions matter in both the field and the boss duel. Nothing you earn is useful in only one of them.
4. **You are not alone.** Companions have jobs, opinions and gear. Losing one in a fight should hurt your plan, not only your numbers.
5. **Something new in your hands every ten minutes.** A weapon with a different rhythm, a skill change, a new person, a new place.

**Tone of violence**: no blood, anywhere. The hollowed burst into straw and gold petals. Living opponents drop, yield or run.

## Tactics first

Fights should be a real challenge you can solve. Three rules decide every balance question:

1. **The wrong plan loses, even played well. The right plan wins with ordinary reflexes.** Speed helps, thinking decides.
2. **Every pack asks a question.** Who first? From where? With what? If holding left click answers it, the pack is broken.
3. **Losing teaches something.** After a death the player can name what killed them and what to change.

Targets on Normal, checked with simulated fights and your notes:

| | Target |
|---|---|
| Ordinary pack | Costs a fifth to a third of your health if played carelessly |
| Elite, first meeting | Won on the first or second try |
| Officer, first meeting, field work done | Two to four tries |
| Officer, no field work | Clearly harder; a badge of honour |
| Dying in the open world | About once every 30 to 45 minutes |

**What tactics are made of**: hitting from behind or the side (+25%), breaking guards with heavies, interrupting casters, splitting packs with doorways and walls, slamming enemies into things, choosing the damage type, companion orders, and **the place itself**. Every region has at least two things to use: dry barley burns, beehives fall, carts roll, mine props give way.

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

| | **Warden** (tank) | **Cantor** (support) | **Reaver** (damage, up close) | **Harrier** (damage, from afar) |
|---|---|---|---|---|
| Main stat | Defense: also scales the Warden's damage | Intelligence: scales healing and spells | Strength | Strength: a war bow takes arms |
| Resource | **Guard.** Fills when you block, get hit or stand near allies. | **Verse.** Each chain hit adds a note; heavy attacks play them out. | **Momentum.** Builds with hits, drains when you stop. | **Aim.** Hits fill it, twice as much from eight metres as from two. Being hit costs some. |
| How it feels | You step *into* danger. A blocked blow becomes your next hit. | You fight on the beat. Four notes then a heavy makes a chord that heals friends and hurts foes. | You never stop. At full Momentum, dashes cut. | You keep your distance and pick your moment. A shot let go just as it is ready is a clean one. |
| Alone | Slow and very hard to kill | Not helpless: offensive chords hit hard | Quick kills, thin armour | Traps, a decoy and good shoes instead of armour |
| Weapons | Sword & shield, mace, morning star, twin hammers, greatsword | Staff, combat staff, wand & tome, mace, crossbow, shortsword | Shortsword, twin daggers, twin axes, great axe, greatsword, spear | Longbow, hunting bow, javelins, crossbow, twin crossbows |

Reavers only carry things with an edge, Harriers only things that fly. Until M5.1 the Reaver also had the twin crossbows, and the first tester found out why that doesn't work: half their abilities jump into people the weapon keeps away.

### Weapon types

A weapon type is a layer of its own (`src/content/arms.ts`): chain, heavy, pace, stance. The class adds its own rule on top, so the same mace plays differently for a Warden and a Cantor.

| Type | Who | Left click | Right click: tap / hold | What it is good at |
|---|---|---|---|---|
| Sword and shield | Warden | Four blows, the third is the shield | Loaded Blow: loads behind the best block (88%, 80 degrees to each side) | Standing in front |
| Mace | Warden, Cantor | Three, the last into the ground | Toll: a full one shakes everybody nearby off their feet | Breaking balance |
| Morning star | Warden | Four wide swings, the last far ahead | Throw the ball / whirl it while walking | Keeping a crowd away |
| Twin hammers | Warden | Left, right, both, leap | Anvil: jump and land with both | One hard target |
| Greatsword | Warden, Reaver | Three huge swings; small blows don't stop you | Cleave | Clearing small people |
| Staff | Cantor | Four sweeps, each sends a note | Chord: rings the notes, wider when held | Notes at a distance |
| Combat staff | Cantor | Five quick blows | Vault and kick / spin it, stones bounce off | Staying close and moving |
| Wand and tome | Cantor | Four signs, the fourth bursts, walk while writing | Loose Pages: notes become pages that find people | Many targets |
| Crossbow | Cantor, Harrier | Two bolts, then three | Heavy Bolt: goes through everybody | One person, from afar |
| Shortsword | Cantor, Reaver | Two cuts, thrust, lunge | Riposte: raise it in the last quarter second to turn a blow aside | Reading a duel |
| Twin daggers | Reaver | Six cuts, more from behind | Slip By / a storm of cuts | Backs |
| Twin axes | Reaver | Five, ends in a leap | Double Chop / spin through a crowd | Momentum |
| Great axe | Reaver | Three, each faster to start | Split: opens the ground in a line | Finishing |
| Spear | Reaver | Two thrusts, sweep, lunge | Lunge / charge behind the point | Reach |
| Twin crossbows | Harrier | Five shots on the move | Burst that throws you back / spray while Aim lasts | Shooting on the run |
| Longbow | Harrier | Two arrows, then a hard one through people; more damage from the fourth metre on, up to half as much again | Full Draw | One arrow, far away |
| Hunting bow | Harrier | Four quick arrows, then three at once, walking all the while | Handful: up to seven arrows on the string | Crowds |
| Javelins | Harrier | Two throws and one that knocks a group down | Long Throw: everybody where it lands goes over | Room to breathe |

**What the class adds**
- **Warden**: every heavy that loads also blocks, better or worse by weapon. Raised within 0.18 s of the blow the block is perfect.
- **Cantor**: notes *fly* (staff), *stay* where a blow hit (mace, combat staff, shortsword) or *land* with the shot (tome, crossbow). Every heavy also rings all notes. A chord of four throws everyone off balance and heals.
- **Reaver**: every hit builds Momentum, slow weapons more per hit. It makes you faster and stronger and falls after 1.6 s without a hit.
- **Harrier**: Aim makes every shot up to 30% stronger and adds up to 20% critical chance. It costs 25 to be hit, and Aim fades after 6 s without a hit of your own. Every weapon that loads can be let go **clean**: within a quarter of a second after it is ready it costs nothing and gives 12 Aim, later it costs 35. A clean shot is always critical, 30% stronger and goes through everybody.

### Abilities

Nine per class. Three are on your keys, one each for Q, E and R, next to the left-click chain and right-click heavy. The first three are there from the start, the others open at levels 3, 5, 8, 12, 15 and 19. All of them work with every weapon of the class.

| | Q | E | R |
|---|---|---|---|
| Warden | **Shield Rush**: carries people along, into walls | **Plant the Banner**: you take less near it, Guard fills | **Judgement**: spends all Guard on one blow |
| | **Hook and Chain** (3): drags one over, or you to them if they are too big | **Come On, Then** (5): everybody nearby goes for you, softer | **The Gate Comes Down** (8): a gate nobody walks through |
| | **Low Wall** (12): walk forward behind your weapon | **Sworn** (15): half of every blow is owed for later, hurting people pays it off | **Last One Standing** (19): you can't go down for a while |
| Cantor | **Bright Note**: jumps from one to the next | **Refrain**: plays the last chord again | **Full Choir**: every swing rings like a chord |
| | **Knell** (3): a ring that interrupts and slows | **Lullaby** (5): they nod off, the first blow hits hard | **Requiem** (8): heals, burns, and gets you up once |
| | **Held Note** (12): a beam | **Round** (15): chords and Qs are sung twice | **Discord** (19): they fight each other |
| Reaver | **Reap**: drags everyone in, then cuts | **Blood Up**: health for speed and healing hits | **Headsman**: leap; a kill gives it back |
| | **Three Cuts** (3): three dashes that cut | **Feint** (5): the next blow misses, then everything is critical | **Red Harvest** (8): Momentum stays full, kills extend it |
| | **Flense** (12): a thrown blade that comes back | **Trophy** (15): mark one; their death readies everything | **The Long Swing** (19): one loaded swing, stronger for everybody it hits |
| Harrier | **Bad Weather**: arrows come down where you point and slow people | **Give Ground**: leap back, three arrows on the way, nothing touches you | **Clothyard**: spends all Aim on one arrow through everybody |
| | **Nailed Down** (3): an arrow through the coat holds somebody for 2.5 s | **Rabbit Wire** (5): the first four people to cross it fall and take 25% more | **The Hawk** (8): comes down on whoever you shoot, ten seconds long |
| | **Quicklime** (12): a cloud that burns; nobody in it can see to swing | **Straw Man** (15): they go for him instead of you, then he bursts | **Empty the Quiver** (19): six seconds of shooting a third faster |

The banner, chords, Refrain, Sworn, Requiem and Round also work for companions.

### The rose window

45 panes per class in three lights of fifteen: Gatehouse, Banner, Hammer; Verse, Hush, Breath; Fox, Harvest, Hunter; Feather, Eye, Thorn. Five rings: a ring opens with enough points in its light. A few panes come in pairs of which you choose one. Each light ends in a last pane for three points that changes how you play, and you can have one of the three. No "+2% damage" panes; small stats come from gear. All panes come out again for pence, at Peck Lorimer's table in The Spare Horse. The shape is computed in `src/ui/rose.ts`, the panes are data in `src/content/nodes.ts`.

## Real-time combat

- **Left click**: 3 to 6 hit chain, click or hold. Each weapon has its own timing, reach and finisher.
- **Right click**: heavy. Tap for the quick version, hold to charge. Breaks guards and staggers.
- **Warden, right click held**: you block while the blow loads. A shield stops 88% of a hit from the front, other weapons 70 to 75%, nothing from behind. The morning star doesn't block; while it whirls, less gets through from every side. Raise it within 0.18 s of the hit and the block is perfect: no damage, double Guard, and the heavy is loaded at once.
- **Space**: dash toward movement. Two charges, 1.8 s each; the Reaver has three. Cancels attack recovery and passes through enemies, with a short window of invulnerability.
- **Q / E / R**: abilities on resource and cooldown. **1**: healing flask, 42% of health over a second, three charges, ten kills refill one. **2**: utility item.
- **Input buffer** of 150 ms, so presses during a swing are never lost. A button that is held down counts as soon as the current move allows it.
- **Hit feedback, always all of it**: hit-stop (35 to 130 ms by weight, exact values in [FEEL.md](FEEL.md)), flash, directional knockback, spark or splinter effect, camera kick, layered sound. Camera shake has a slider.

**Fairness rules**
- Red ground shapes mean "leave". Every heavy enemy attack has a readable wind-up of at least 0.45 s.
- At most four melee enemies press an attack at once; others circle, throw or flank. A crowd feels huge without being a coin flip.
- Off-screen enemies never start a heavy attack.
- No one-hit kills from full health on Normal.

**Enemy roles**: every pack is built from roles: *press* (rush), *hold* (shield, slow), *reach* (spears), *harass* (ranged), *swell* (buffs or raises others). A pack is a small problem to solve, not a pile.

**Who does what in Kingsacre (M2)**

| Enemy | Role | The question it asks |
|---|---|---|
| Harvester | press | They come from the sides. Where is your back? |
| Levy | reach | They stand shoulder to shoulder. Break the line or go round? |
| Birdscarer | harass | Slings stones from behind and runs when you come. A perfect block sends the stone back. |
| Binder | swell | Ties the dead back together. Kill it first, or finish the others so hard that nothing is left to bind. |
| Wat the Thresher | elite | Whirls his flail at you, then stands dizzy. Wait or be hit. |

**Things to use**: walls to throw people into, cider barrels that roll where you hit them, straw hives full of bees that care about nobody.

**Elites** are fought in the open world. Each has a name, one or two modifiers and one signature move. Every zone has three fixed elites plus roaming ones.

## Boss duels (turn-based)

Reaching an officer cuts to a separate arena built from that zone, at eye level instead of top-down. The rules are in `src/sim/duel.ts`, the numbers in `src/content/duel.ts`. The same people, gear, abilities and moves as in the field; only who acts when is different.

- **Party**: you plus up to three companions, all commanded by you. The first boss works alone, with one and with two; his health, how often he acts and how much lies about grow with your number.
- **Procession** across the top shows who acts next. Everybody has a speed, everything you do has a weight: Guard brings your next turn sooner, a heavy ability later. Pointing at a command shows where it would put you. Some moves push the other side back.
- **Resolve**: one pool for everybody, 10 at most, 3 at the start. *Strike* adds 1, *Guard* adds 1, a parry adds 1, abilities cost 1 to 4.
- **Commands**, with the mouse or the key next to each: Strike `1`, three abilities `Q` `E` `R`, Guard `2`, Flask `3` (two swallows for everybody together), Step Back or Step Up `4`, and what the moment offers: cut the sheaves `5`, help somebody up or out of a rope `F`. Click a harvester, or press `Tab`, and blows go for them instead of him. Your three abilities are the ones on your keys in the field; companions bring the three moves only they have, cheaper by one when they belong to their job.
- **Timed presses**: left click as your blow lands, up to 20 % more. Space as theirs lands halves it, right click in a tighter window parries: nothing gets through and you strike back. One press for each blow; too early counts as pressed. Good timing gives an edge, it never replaces a plan: **signature moves** can't be parried, and good timing only takes a quarter off them. The setting *Automatic* presses for you, evenly and a little below a good hand.
- **Break bar**: two weaknesses in each phase among slash, pierce, blunt, fire, frost and light. A blow of the right kind takes about four times as much from it. Break it and he loses his next turn, takes 35 % more until he is back up, and drops what he carries.
- **Rows**: in the back row blows do a quarter less to you and yours do a quarter less to him, unless your weapon reaches: spears, bows, staffs, books. A row attack hits the front row. If nobody stands there, it finds the back row. The fewer stand in front, the harder it hits each of them: all of you together always take the same. When he picks one person, whoever stands at the back counts twice.
- **Named**: some moves are meant for one person, and the picture says who. Somebody may stand in for them.
- **Intent**: his next move, whom it is for and roughly how much it does always stand next to him. His moves follow a fixed order in each phase. That is meant to be learned.
- **Phases**: three each. A phase changes the arena, not just the numbers. A blow can't carry him past the start of a phase.
- **Going down**: whoever is down sits there until somebody helps them up (costs a turn, gives back 40 % the first time and a third less each time after). You lose when nobody is standing. You can go on while your own hero is down.
- **The window, the pieces, the knacks**: every pane of an ability you learned makes that ability a fifth stronger in a duel, a keystone makes the abilities of its light one Resolve cheaper. Every legendary power, trait and knack has a duel meaning, and its card says which.
- **Before it starts** a page shows who comes along, in which row, and what he is weak to. Everybody's gear and abilities can be changed from there. Whoever shoots or heals begins at the back. You may turn back until it starts, and walk away at any time after.
- **Length**: 6 to 10 minutes. Lose, and the page says how much he had left, which move did it and what helps against it. Then you choose: *Again* at once, without entrance or loading; *Change something*; or *Leave*. Losing costs nothing.
- **His level** is yours, but never below 6.
- **How hard he should be** (bots, points spent, levels 7 to 12): alone, a first try is usually lost and a good hand wins; with company a careless player wins about half the time, a decent one two of three or better, a good one always. Check it with all four classes after any change to gear, panes or his numbers.
- **What it pays**: the first time 620 experience, 90 pence, a legendary for your class, an epic and a rare charm. After that, once a day, 140 experience, 25 pence and a rare, or in about one of three cases an epic.

### The Reeve and the Long Acre

He stands in the last uncut field at the north end of the Upper Fields, late in the afternoon. A load of sheaves is tied to his maul. Every sheaf makes his blows a tenth harder.

| Phase | Weak to | What it is about |
|---|---|---|
| **1. The Harvest** | slash, fire | He wears armour of bound straw: anything but slash and fire does 40 % less. Breaking him tears it off for good. He mows and leaves sheaves standing. In his third turn he ties every sheaf that still stands to the maul, in his fourth the *Whole Load* comes down on the front row. Cut the sheaves, or be somewhere else |
| **2. All Hands** | blunt, pierce | He cuts the whole field down in one go. The harvesters who stood in it bring him sheaves until you stop them. He ties one of you up; Guard, and the rope slips off. He threshes: five blows in time, five presses |
| **3. The Last Sheaf** | light, pierce | Dusk. The piece of crown in his chest lies open and crownwort breaks out of the ground. It wants you to do the same thing again: repeat your last command and a flower opens on you, at three you go hollow for a turn and carry a sheaf to him. In the end he names one of you the last sheaf. That blow kills whoever takes it unprepared |

What you did outside changes this, see *Field work* under Kingsacre: a burnt barn means no straw armour, an open mill means nobody comes when he calls, his ledger shows three moves instead of one.

**Afterwards** you find a piece of crown, grown into his chest. In The Spare Horse people want to hear how it went: telling it is fighting it again, as often as you like, and paid once a day.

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

Eight can be recruited, three can come along; the others sit in The Spare Horse and you swap them there. In duels you command everyone. Each has two roles you can put them in, three weapon types of their own, all eight gear slots, twelve knacks and personal scenes. Who they are is in [STORY.md](STORY.md). Numbers are in `src/content/mates.ts`, how they think is in `src/sim/mate.ts`.

- They never steal the show: a damage companion does about a fifth of the work when both of you wear what your level offers, a tank or healer a tenth or less. They draw fire, heal, control or open guards. The tests hold them to it: nobody wins the Old Tollgate by standing still.
- **They get hurt.** A fighter or nurse takes about one and a half times what you would take from the same blow, a tank four fifths, and they get out of the way of a heavy blow between a third and two thirds of the time. In a large group their health drops to about half, and somebody goes down in every third to eighth fight. In small groups nobody does.
- **Company makes more people come.** A small group has one more member for each companion you bring, a group of five or more has two more. The second one carries nothing and teaches nothing (`poor`), so company never pays in loot or levels. Everybody has a tenth more health, and Wat has a third more and calls one more reaper. A careless player who loses at the tollgate alone wins it with company; a careful one notices the noise more than the numbers.
- They share your level, so swapping is never punished. There is one bag for all of you, and now and then something in the field suits them. *Better finds* counts for the company once: the best of you, not the sum.
- **Gear counts on them**: every stat, every set bonus, and those traits that make sense without a flask, a dash or an ability of yours (`THEIRS` in `content/mates.ts`). Dash distance and refill help them get out of the way more often. The card of a piece says so when its trait does nothing for them.
- **Clothes**: they keep their own on until you switch that off, and the hat always. What you gave them counts either way.
- Enemies pick whoever is closest, with a pull towards tanks and away from healers. The limit of four attackers at once counts for each of you separately: four on you, three on a tank, two on anybody else.
- They walk round walls, get out of the way of blows they notice, don't stand in your boots, leave people alone who are only working, and come running if you left them behind.

**Orders.** A tap on `Tab` while you point at an enemy sends everybody there, and brings out their big move at once if it is ready. A tap at nothing calls them back. Holding `Tab` slows the world down: click an enemy or a place, for all or for one of them, or press `Q`, `E`, `R` for the three stances.

| Stance | What they do |
|---|---|
| With me | Fight what fights you, up to about ten metres away |
| Hold | Keep the place you gave them |
| Go wild | Go for everything in sight, also people who are only working |

**Going down.** Nobody dies. A companion without health sits on the ground until you help them up (`F`, about a second, a hard knock interrupts you), another companion does, or the fight is over.

**Joining.** Hob stands in Penny Orchard and picks the same apple all day so that the hollowed leave him alone. Clear the orchard and he comes along. Maud stands below Three Candles and shouts at her patients. Bring her three name tags and she comes along. Both quests work for characters from before M6 too.

| | Hob Tanner | Maud Pell |
|---|---|---|
| Weapons | Twin Axes, Twin Hammers, Greataxe | Mace and Bell, Staff, Bladed Pole |
| Main stat | Might | Song |
| First role | **Fighter**, damage. *Both at Once*: in with both axes; whoever is hit takes a quarter more from everybody for three seconds | **Nurse**, support. *Four Bars*: sings to whoever is worst off, a fifth of their health |
| Second role | **Loudmouth**, tank. *Oi!*: everybody in earshot goes for him. *Crossed*: catches a blow on both axes | **Matron**, tank. *Behind Me*: whoever stands close behind her takes 30% less. *Clip on the Ear*: they lie down and sleep |
| Arrives as | Fighter, but Loudmouth for a Reaver or a Harrier | Nurse, but Matron for a Cantor |

**Knacks.** Twelve each: four for either role and four they always have. One when they join, one more every second level of yours. A knack needs the one before it. They can be taken back for nothing outside a fight, and so can the role.

| | Fighter / Nurse | Loudmouth / Matron | Always |
|---|---|---|---|
| Hob | the chop hits a wide ring; more against whoever is attacking you; a kill makes the chop ready; the last blow of your chain calls the chop | the shout carries further and makes them weaker; four fifths of a blow go back; a caught blow heals him; he runs to you when you are in trouble | picks up coins, a few more each; gets up by himself once a fight; his first blow on everybody is much harder; takes less when he is nearly down |
| Maud | a stronger song; a second patient; a song also makes you quicker; keeps you from going down once a fight | every blow she takes heals somebody; the clip reaches further and they sleep longer; standing behind her heals; three around her make the clip ready | your flask helps everybody; helps up faster and with more health; slow healing near her when it is quiet; stronger flasks for you |

**Personal scenes.** After three groups together they have something to talk about at the inn. Hob owes Berta five shillings and a ham; you pay, or he washes up. Maud has to write a cause of death on a form and doesn't want to. Both choices leave something behind: better finds, meals at half price, stronger flasks, or a charm.

## World

Six regions around one town, joined by roads and gates. Each is wide enough to wander in, with rivers, hedges, walls and cliffs quietly doing the guiding. You can see the next region before you can enter it, and Crownhold castle is visible from every bright zone.

| Region | Levels | Light and look | Found there |
|---|---|---|---|
| **Kingsacre** | 1–8 | July afternoon; barley, poppies, dry-stone walls, windmills | Hollowed harvesters, levies, scarecrows, crop beetles |
| **Hartwood** | 7–13 | Morning sun through old oaks; bluebells, deer rides | Beaters, hounds, stags gone wrong, poachers |
| **The Low Fen** | 13–19 | *Dark zone.* Mist, lanterns, black water, reeds | Eel-men, bog candles, ferry dead, leeches |
| **The Chalk Downs** | 19–25 | High wind, white cliffs, thyme and harebells; a tournament that never ended | Lancers, squires, pavilion guards, giant hares |
| **The Deepings** | 25–30 | *Dark zone.* Silver mine: lamplight, crystal, flooded halls | Coin-golems, blind miners, mint-hounds |
| **The King's Garden** and **Crownhold** | 30–36 | Sunset; roses run wild, hedge mazes, fountains, then the castle | Gardeners, statues, household guard |

**Each region has**: a main road and at least three side areas, one side dungeon with an elite, three fixed elites, field work, 12 to 20 secrets, two repeating world events and one moment built purely to make you stop and look.

**After the ending**, your choice changes the kingdom's *weather and colours*, not its map. If the crown is destroyed, the same places get rain, weeds, duller fields and fewer flowers, and Harrow Cross has new conversations. This uses the settings every region already has, so it costs little.

**Harrow Cross** is the town. It begins half empty, and people you help move in. The inn is called The Spare Horse.

### Kingsacre, the whole region (M8)

The road from Harrow Cross runs north through three stretches. Each is its own land in `src/sim/lands/`, joined by gates. Going back is always possible.

| Land | Levels | What it is |
|---|---|---|
| **The West Fields** | 1–5 | Everything built up to M7: six places, Wat on the Threshing Floor, Hob's cart |
| **The Upper Fields** | 4–8 | Behind the Old Tollgate. A windmill on a hill, a tithe barn, a village nobody works in any more, a chapel. The road ends at the Long Acre, and that is where the Reeve is now |
| **The Undercroft** | 6–8 | The cellar under the chapel, where the tithe was stored. The side dungeon |

**The first ten minutes.** A new character starts on the grain cart, asleep on the sacks. Dunstan leads the mule, Hob talks, somebody is mowing by the road. The way here takes 41 seconds in nine shots (`src/app/road.ts`), held `Space` skips it, and nobody sees it twice. Then three small groups come at the cart, and Hob helps with two of them:

- Each control shows up once, at the moment you need it, and goes away as soon as you have used it: walk, strike, dodge, heavy blow, ability, flask, pick up, bag.
- The very first blow that is about to hit you nearly stops for up to two and a half seconds, so that there is time to find `Space`.
- Whoever goes down gets up again beside the cart, and one fewer comes. Nobody gets stuck here.
- Hob leaves to look for Dunstan. That is why he isn't there when you come back, and why he stands in Penny Orchard later.
- A coat is left behind, the first thing to put on. Level 2 comes with the last group.

The rules are in `src/sim/morning.ts`, the numbers and places in `src/content/morning.ts`. Characters from before M8 count as having been through it.

**The Upper Fields.** Seven places:

| Place | What is there | The question |
|---|---|---|
| **The Tithe Barn** | The Beadle and his levies in front of the doors | Him or his men first? |
| **Pask's Mill** | The Miller on top of the hill, six people locked in behind him | Where does the millstone roll? |
| **Sixpenny** | A row of cottages. Sackmen carry everything out, Ada Stint shells beans in her doorway | Round the sack, or through it? |
| **The Red Piece** | A fallow field full of poppies. Seven scarecrows, three of them only that, and never the same three | Which one is standing too still? |
| **The Chapel of Ease** | A graveyard, a sexton, the stairs down | Who is tying them back up? |
| **The Marl Pit** | Good ore, a pond, a nest of beetles. One way down, its walls are too steep | One big blow or many small ones? |
| **Acre Gate** | The last group before the Reeve | Everything at once |

**Who is new**

| Enemy | Role | The question it asks |
|---|---|---|
| Sackman | hold | Carries a sack in front of him: a quarter of the damage gets through from there. Go round him, or hit it with heavy blows until it bursts. The flour hides everybody in it for a moment |
| Scarecrow | ambush | Hangs on its pole until you are close. Hit it first and it takes double |
| Crop beetle | swarm | Six or more, quick, and hardly any health. A heavy blow turns them on their backs |

**Elites.** Wat makes three with these two:

- **The Beadle** has a long staff and a whistle. While two of his levies stand he takes 60 % less. His signature is *The Line*: they come at you in a row with their spears down, with one gap in it.
- **The Miller** carries a millstone. His signature is letting go of it: it rolls, comes back from walls, and if it finds him on the way he is down for four seconds.
- **The Old Queen** lives in the Undercroft. She charges, and if there is a pillar behind you she gets stuck in it. She digs herself in and comes up where you stand.
- **Roaming** ones have a name and one or two of four habits: *quick*, *stubborn* (doesn't flinch), *with bees*, *loud* (calls two more at half health). Every day one walks about in each of the two fields, always in another place. They leave a rare thing or better.

**Field work.** The three things that change the duel, all optional:

| What you do | Where | What the Reeve does without it |
|---|---|---|
| Burn the tithe barn | Beat the Beadle, then put a light to the straw in the doors | Starts without his armour |
| Open the mill | Beat the Miller, then lift the bar off the doors | Calls for all hands, and nobody comes. That turn is lost |
| Find his ledger | At the end of the Undercroft, behind the Old Queen | You see his next three moves |

They stand in the journal under *Before the Reeve*, and the page before the duel shows them. **Leaving them out pays**: for each one you didn't do he leaves another epic piece, and if the barn is still there when he falls the town eats from it: meals at The Spare Horse cost half, for good.

**Two events that come back**

- **The tithe wagon**: once a day six people pull a loaded wagon up the road to the barn, with levies beside it. Stop it on the way and the load is yours. If it gets there it's gone until tomorrow. Once the barn has burnt down they pull it on to Acre Gate, straight to the Reeve.
- **Somebody still running**: a person who isn't hollow hides behind something while hollowed stand round it. Get rid of those and they tell you something, give you what they have and go to town, where you meet them again. There are four of them, on different days, and nobody hides twice.

**To stop and look at**: a bench on Mill Hill. Sit down with `F` and the camera comes down to you and goes round slowly for as long as you like: first the mill and the castle behind you, then everything below. Any key gets you up (`src/app/bench.ts`).

**Things to find there**: six more papers, six more dolls, three drawings and four hiding places, some of them in the Undercroft. Together with the West Fields that is 47.

**Going back.** Every fire, bench or bed you have rested at is a sign on the large map. Click it and you are there, as long as nobody is after you. The Three Candles belong to the people who stand there: after a night they are back, and you have to deal with them again before you can rest or go there.

**Levels.** Enemies keep up with you inside the range of their land: 1 to 5 in the West Fields, 4 to 8 further up, 6 to 8 in the Undercroft. A group you haven't met yet goes up when you do. Beyond the top of the range you simply are stronger. At the same level people further up also take more and hit harder (`stern` in the lands: a third in the Upper Fields, half as much again below the chapel).

**How long and how hard.** Experience is laid out so that somebody who does most of what is here meets the Reeve at level 8 or 9 (`LEVELS` in `src/content/nodes.ts`). `tests/arc.test.ts` plays all twenty groups in order with every class, wearing what it finds, and watches three things: the level at the end, that nobody is more than one level above the people up here, and that holding the button isn't enough everywhere. The Beadle beats everybody who only holds the button.

### Hartwood (M9)

The king's hunting forest, west of Harrow Cross. The bar at the west gate goes up when the Reeve is beaten. Where Kingsacre is wide open, Hartwood is made of rooms: sunny glades and straight deer rides cut into a wood you can't push through. Morning light all day long, more or less: the sun stands low between the trunks, and the hollows hold mist.

| Land | Levels | What it is |
|---|---|---|
| **Hartwood** (`wood`) | 9–12 | One large land, about 170 × 130 m. Ten places, straight rides that cross at the King Oak, a brook through the middle with three fords |
| **The Sett** (`sett`) | 11–13 | An old badger sett that poachers have been digging out for forty years. Roots for a ceiling, holes with daylight in them, snares everywhere. The side dungeon |
| **The King's Stand** (`stand`) | duel | A round lawn with a stone seat, where kings waited for deer to be driven past them |

**Places**

| Place | What is there | The question |
|---|---|---|
| **Woodgate** | The way in: a gate in the pale, the king's board with everything that is forbidden | |
| **Collier's Hearth** | Ilse and Bram Kole, two charcoal burners who can't leave their clamp and take turns sleeping. A fire to rest at, two quests, Button | |
| **Bluebell Hollow** | A bowl full of bluebells. Perrin Lusk up a tree, three hounds underneath | Who do they go for when they can't reach Perrin? |
| **The Kennels** | The keeper's lodge, hound runs, the Berner | Him, or what he lets go? |
| **The King Oak** | Nine paces round and hollow. All rides meet here, so everything else does too | From which side? |
| **The Wolf Pits** | Poachers, stakes, snares. The best place to use their own snares against them | Where can I step? |
| **The Wallow** | Mud, broken trees, Old Gaffer | Which tree is he going to hit? |
| **The Beech Hall** | Smooth grey trunks like pillars, light in long bars. In the early morning somebody white stands in it | Look at it for a moment |
| **Settmouth** | Where the west ride stops: Nan's smoking racks, and the hole down into the Sett | |
| **Standgate** | The last group, then the King's Stand | Everything at once |

**Who is new**

| Enemy | Role | The question it asks |
|---|---|---|
| **Hound** | Circles in threes, jumps at whoever looks the other way | Can you keep all of them in front of you? |
| **Boar** | Runs in a straight line until something stops it. A tree does, and then it stands there dizzy | Where are you standing when it starts? |
| **Stag gone wrong** | Crownwort in the antlers. Sweeps wide, leaps over people, kicks whoever stands behind it | Beside it is safe, but which side? |
| **Beater** | Wooden clappers. As long as he makes noise the animals are faster and braver. When none are left he drives one out of the bushes | Him first, but how do you get there? |
| **Poacher** | Longbow, and a snare on the ground for whoever comes close | Do you see the wire? |

**Elites**

| Who | Where | What is different |
|---|---|---|
| **The Berner**, Konrad Haken | The Kennels | A long whip, a net, and couples of hounds he lets go one after another |
| **Old Gaffer** | The Wallow | A boar as large as a cart. Charges three times in a row. Only the thick trees stop him |
| **The Twelve-Pointer** | The Beech Hall | A stag so full of crownwort that it shines. Its bellow makes the flowers burst out of the ground where you stand |
| **Nan Thrale** | The Sett | The best trapper in the wood. Goes out of sight and comes back somewhere else. Her own snares hold her as well as anybody |

**Elites stand firm.** Nobody can be kept off balance from beginning to end: once somebody big has been dizzy, they stand like a tree for four and a half seconds. With company along this used to be most of a fight, and nobody had noticed because every single test still passed. It counts for the elites of Kingsacre too, who fight back more than they did.

**They come round walls.** Enemies used to walk straight at you and stood behind a house until you came out. Now they take the way round.

**Snares** hold whoever steps in: you for a second (dash cuts you loose), them for three. **Log piles** wait on the slopes by the rides; hit the peg and six logs roll over everybody below. Both work for either side.

**Being hunted.** Once a day, a minute or two after you have come in, a horn sounds twice. From then on hounds follow your trail, a bar on the screen shows how close they are, and they don't give up. Cross the brook and they lose you. Reach the King Oak or stand and fight, and it ends in three waves with a whipper-in at the end who carries something good.

**Hunting.** Every morning there is one fresh trail. Prints, a rubbed trunk, a warm bed in the ferns: each sign shows the way to the next, four of them, and at the end stands the animal, a quarter larger than the others and with a name. It gives a hide and venison, and the first of each kind a trophy. Five trails, six animals. Once Button lives at the Hearth she marks where today's trail begins.

- **Hides line armour**, at Nell Tabb's. Two hides and a few pence for one piece: boar hide against fire, deerskin against light. 5% for each piece, so 25% if all five have the same one. This is where resistances begin, because things in Hartwood burn (pitch arrows, Nan's ash) and shine (crownwort).
- **Burning** hurts for three seconds, and a dash puts it out. **Glare** makes your blows a fifth weaker for four. Frost comes with the mountains.
- **Venison** goes into three new dishes.
- **Trophies** hang in The Spare Horse, one for every kind you have brought back, and Old Gaffer's head over the fire. The hound leaves a collar. Nobody wanted a dog's head on the wall.

**Field work**, what you do here changes the Huntmaster:

| What | Where | In the duel |
|---|---|---|
| **Open the kennels** | The Berner has the key | He calls, and no hounds come |
| **Take back the second horn** | Nan Thrale stole it, it hangs in the Sett | You can sound it once: he stops, listens for a turn, and has nobody picked out until he looks round again |
| **Cut down the high seats** | Three of them along the rides, with an axe | The one at the Stand is down as well: he can't climb it and shoot from up there |

**Two events that come back**: the horn, and the trail. **One moment to stop and look**: the White Hart in the Beech Hall between five and seven in the morning. It can't be fought. It looks at you, and goes.

**Eighteen secrets**, thirteen in the wood and five in the Sett, and things to gather: ash, oak, yew and blackthorn, iron and silver in the banks of the brook, ceps instead of saffron, trout in the brook.

**After the Huntmaster** the rides are safe for people who carry something. Those you met in hiding come to town and say so, Bram stands behind a stall on the market, and everybody who is left in the wood keeps up with your level.

**The Huntmaster** (duel), Evert Voss. Longbow, boar spear, two hounds, and a rule he has always kept: he gives the quarry a count of twenty.

- **The quarry.** At the start of a round he looks at one of you, and an eye hangs over that person. Nearly everything he does goes for that person, and guarding is worth only half for them. *Look Here* is a new command for everybody: it costs the turn and he looks at you. Whoever carries the mark gets one Resolve for every blow they turn aside in time. The net goes to one of the others, and whoever bends down to help somebody up gets an arrow for it.
- **Phase one, on the stand**: bow and hounds. **Phase two, on foot**: spear, net, and up into the high seat, from where he takes his time. Swords and axes do two fifths up there. Arrows, songs that reach everybody, the hook and whatever knocks people over bring him down, and the fall takes a piece out of his Guard. With the seats cut down he stays on the ground and looks for one. **Phase three, the count**: he counts aloud, five at a time, and at twenty comes the shot that hardly anybody survives. Three things make him lose count: the mark passing on, a blow turned aside in time, and the horn. After the third he gets as far as nineteen and starts again, off balance.

**Perrin Lusk** joins as soon as the hounds under their tree are gone. Damage or Support, with longbow, hunting bow or knives.

| | Perrin Lusk |
|---|---|
| First role | **Archer**, damage. *Long Draw*: one arrow with the string at the ear. Whatever they were about to do, they stop |
| Second role | **Poacher**, support. *Wire*: a snare on the ground for whoever comes too close. *Two Fingers*: a whistle, and animals lie down while people turn round to look |
| Knacks | Archer: the arrow goes through everybody; more for every metre it flies; whoever it hits takes more; a kill makes it ready again. Poacher: two snares; snares hurt; the whistle carries further; ash in every face when Perrin is nearly down. Always: gets out of the way more often; one more hide from every animal; people at work notice you later; more coins in chests |

**Nine quests**: *One as Well* leads to the Huntmaster, *Since Yesterday Morning* to Perrin, then *Konrad's Key*, *Three High Seats* and *The Other Horn* for the field work, two for Ilse, one for Berta (Old Gaffer) and one for Grete (ceps). Hartwood has jobs of its own on the board.

**Who you have met** has a page in the journal (*Met*). Whoever you have seen shows a picture, who they were and what they do in a fight. After five of them, or at once for elites, it says what helps against them. After twenty-five, or three elites, you do 5% more damage to their kind. Officers only show how often you have beaten them. People from the towns are on it too.

### Harrow Cross, as built in M5

South of Kingsacre, through a gate at the end of the road. Nobody fights there: weapons stay down, dashing works. Whoever was chasing you in Kingsacre goes back to work when you leave, and what is dead stays dead until the field starts over. People and quests are data in `src/content/town.ts`, every word in `src/content/text/town.ts`, the rules in `src/sim/story.ts` and `src/sim/talk.ts`.

| Who | What they do for you | What they ask first |
|---|---|---|
| **Tilman Crewe**, clerk | The main road through the story. Pays the board | *Eleven Shillings*: the waybill from Penny Orchard. *A Count of Heads*: put down five groups |
| **Harm Akers**, smith | The forge | *Lent in May*: his hammer, which Wat still has |
| **Nell Tabb**, tailor | Hair, beard and cloth for 12 pence | *Twopence Short*: a bale kept at the Old Tollgate. She moves into the empty shop |
| **Grete Moss**, herbs | Flasks heal 15% more for good | *Bees and Bogbean*: honeycombs, then bogbean |
| **Alys Marsh** | Her husband's brother's weapon | *The Red Band*: her husband's hat. What you tell her decides whether she waits at the gate or takes a house |
| **Jost Weir**, maps | Marks every chest in Kingsacre on your map | *Seven Geese*: see all six places |
| **Rolf Piper**, music | A charm, or silence | *The Middle Part*: his lute. Give it to him, or burn it with Berta and eat free |
| **Gerrit Pole** | Six things a day, one of them good | |
| **Berta Dunn**, The Spare Horse | Meals, a bed | |
| **Peck Lorimer**, glazier | Takes your rose window apart | |
| **Ansel Rook**, gate | Advice that is actually true | |

Clem, Sib, Edda and Tam only mutter as you pass.

- **Talking**: two or three lines, then you play. Services come first in the list, questions after them. A gold `!` over somebody's head means there is something to do, a `?` that they are waiting for you.
- **Quests** say where to go. The play screen lists up to five at once, numbered, and the same numbers stand on both maps. The journal has all of them. What you are sent for stands in pale gold light and is picked up with `F`.
- **The board** has three small jobs every day: eight harvesters, three chests, a certain group, an elite. 15 to 34 pence, a fifth more each time the field has started over.
- **The forge** has five jobs. *Temper* and *set stones* are described under Trades. *Change a stat*: pick one, choose between two new ones or keep the old; after that only this one can be changed again, dearer each time. *Take apart*: 1, 2, 4, 9 or 22 scrap by rarity, plus half of what went into it. *Swap*: four of one grade for one of the next. Moving legendary powers comes in M14.
- **Meals** last until dawn, one at a time: soup for Vitality, beef for critical damage, tart for better finds. 8 to 12 pence.
- **A bed** costs 4 pence. You wake at seven and the field starts over.
- **Your box** in the inn holds 48 things and belongs to all your characters.

**What one round through Kingsacre is worth**, rounds one to five, everybody down and every chest open: 200 to 470 pence on the ground, plus 220 to 410 if you sell all you found, or about 60 scrap if you take it apart. One pass at the forge costs 5 to 200 pence, a new stat about twice that. You can't have everything at once, and that's the point. Two passes on everything plus a meal win a careless player about one fight in ten more.

### What answers you in the open

Asked for after the M6 playtest: the field should feel lived in, and walking off the road should pay. Everything here is data in `src/content/wild.ts` and stands in `src/sim/lands/`, the rules are in `src/sim/wild.ts`.

| Every day again | What it does |
|---|---|
| Haycocks | Go through one: coins, a hen, a herb, sometimes somebody who was asleep in it |
| Apple trees | Push one or hit it, three or four apples fall, each gives back some health |
| Stone basins with clean water | Fill one flask |
| Candles in boxes on posts, five along the road | Light one and it does you good for four minutes: faster feet, shorter cooldowns, and so on. All five in one day leave a thing behind |
| The harvest bell | Three waves come running, pay after the last |
| Wishing well in town | A penny for slightly better finds until the evening |
| Two campfires | Cook there |
| A goose with a purse round its neck | On most days. Catch it or lose it |
| Crates, pots, sacks | Break them. Every other one has something in it |
| The inn's cat and a dog at the cart | Say hello |

| Once | |
|---|---|
| Twelve straw dolls | Small, off the paths. The 4th, 8th and 12th bring something good, the last one a legendary piece |
| Eight papers | Letters and lists of people who lived here. They open at once and stay in the journal |
| Four drawings | A corner of the painted map with a red cross. No arrow: find the place and dig |
| Four hiding places | Behind brambles (sickle), a boulder (pickaxe) and a trunk (axe), and a chest under water (rod) |

- The page of the map counts dolls, papers, drawings and hiding places. It says how many, never where.
- **Animals** are there to be seen: sheep that make room, hens, hares, crows that fly up, geese. None of them can be hurt.
- Not while enemies are after you: whatever takes time waits until it is quiet.

### Day and night

A day takes 26 real minutes: twenty light ones from six to half past eight, six dark ones. The clock is `src/content/time.ts`, the colours of the sky `src/content/sky.ts`. Nobody counts the days, neither on screen nor in a menu; a small sun or moon runs round the rim of the small map instead.

- **Night changes the picture and nothing else.** You see as far, enemies hit as hard, everybody in town stays up for you. A warm light goes with you, lanterns, fires and windows come on, fireflies and crickets are out.
- **Dawn** brings new goods to the traders, new jobs to the board, full chests, and ends your meal. It brings nobody back.
- **The field starts over** when everybody in it is down, or when you sleep at the inn. Then they are all back. They keep up with your level, from the lowest to the highest that field has. After the last one falls the sky hurries through to seven in the morning in six seconds, so you see why.

## Items

**Slots**: weapon, helmet, chestplate, gauntlets, leggings, boots, two accessories. Two-handed, dual and sword-and-shield sets all use the single weapon slot. Armour fits everyone; only weapons are tied to class.

| Rarity | Colour | Random stats | Extra |
|---|---|---|---|
| Common | Bone | 0–1 | |
| Uncommon | Green | 2 | |
| Rare | Blue | 3 | |
| Epic | Purple | 4 | One slot-specific trait |
| Legendary | Amber | 4 | A power that changes a skill or rule (44 so far) |
| Mythical | Crimson and gold | 5 | Boss-only. A power plus its own look and effect (two per officer, 14 total) |

- **Main stats** are Defense, Intelligence and Strength, plus Vitality for everyone. Drops lean toward your party (about 70%), so most loot is useful to *someone* you travel with.
- **Characteristics**: weight (heavy, medium, light) changes armour and dash distance, and two pieces of one set give a small bonus. Resistances against fire and light come from hides sewn into armour (see Hartwood). Frost waits for the mountains.
- **You wear what you find.** Eighteen regional armour sets with their own theme, listed in [ART.md](ART.md), freely mixed. Rarity shows in the metal of a piece (see ART.md). Weapons are always their real model. You can swap armour and weapons but not take them off; a helmet can be hidden, charms can stay empty.
- **Sources**: enemies, elites, chests, secrets, traders, quests, officers. Beams of light mark Epic and up, with a different sound for each tier.
- **Smith**: temper, set stones, change one stat, take apart, swap (see Harrow Cross and Trades). Moving a legendary power to another item comes in M14.
- **Protection against bad luck**: long dry spells quietly raise the chance of an Epic or better.

### What M3 has of it

All numbers live in `src/content/items.ts`, the arithmetic in `src/sim/gear.ts`, what falls where in `src/sim/loot.ts`.

| Set | Weight | Two pieces give |
|---|---|---|
| Windhover (Warden's first) | heavy | 12% faster dash recharge |
| Tithe Guard | heavy | 10% armour |
| Fox (Reaver's first) | medium | 5% critical chance |
| Carter | medium | 15% flask healing |
| Bells (Cantor's first) | light | 6% shorter cooldowns |
| Peacock (Harrier's first) | light | 15% critical damage |
| Gleaner | light | 15% better finds |
| Verderer (Hartwood) | heavy | 14 Vitality |
| Beater (Hartwood) | medium | 5% attack speed |
| Bluebell (Hartwood) | light | 6% walking speed |

What drops depends on where you are: the sets of a region fall in that region, those the classes start with fall everywhere.

- **Weight**: a heavy piece has 1.3 times the armour and shortens the dash by 2%, a light one has 0.7 times and lengthens it by 2%. Five pieces make 10%.
- **Armour**: you take 300 / (300 + armour) of a blow. Starting gear stops about 13%.
- **Main stat**: a point is half a percent of damage for the class it belongs to and nothing for the others. **Vitality**: a point is two health. Critical hits start at 5% and do half again as much.
- **Nine weapon looks**, three per class. They differ in pace: even, slow and hard (0.94 speed, 1.09 damage), quick and softer (1.07, 0.94). M4 added one look for each of the twelve new types, the Harrier brought five more; every type drops equally often.
- **Eight charms** hang on the belt, two at a time, each good for one thing.
- **Odds** for something on the ground, before luck: common 44, uncommon 30, rare 17.5, epic 6.5, legendary 2. Chests count 1.7 times as lucky, Wat 2.6 times. After 9 things without an epic the odds climb with each one more; for legendaries after 26. Wat always leaves a rare piece or better, and at least an epic one the first time.
- **Fourteen traits**, one on every epic piece, tied to its slot. **Thirty-four legendary powers** in M3 to M8, **forty-four** with Hartwood: at least one on every weapon type, the rest on armour and charms.
- **Six chests**, one per place, full again at dawn. Not while somebody is fighting you.
- **Level of a find** = the level of whoever dropped it.
- **One round through Kingsacre** leaves about 13 things: four from people, half of them Wat's, and nine from the six chests. An ordinary enemy leaves gear one time in fifteen. The first testers got three times that and stopped looking at it. The bag holds 42.
- **Pence** come from people, chests and selling. One coin, no change to count.
- **Hob's cart** buys everything and sells four things a day at five times what he pays, plus sealed sacks. Gerrit in Harrow Cross has six others. What you sold can be had back for the same money until you leave the game. He is away and has left a note; you meet him in M6.
- **Damage and toughness** on every item card are the real thing: average damage of a plain blow with speed and critical hits counted in, and how much it takes to put you down. The green arrow means that the two together go up.

## Trades

Four trades, each with a tool that somebody in the story gives you. All of it ends in two places: Harm's forge makes gear better for good, a pan makes you better for a while. Numbers in `src/content/trades.ts`, what stands in the field in `src/sim/wild.ts`, what you own in `src/sim/craft.ts`.

| Trade | Tool from | Brings | Good for |
|---|---|---|---|
| **Mining** | Harm Akers, *Five Lumps* | Bog iron, copper, silver, star iron; now and then a gem | Tempering; gems raise rarity |
| **Felling** | Hob Tanner, *It Has to Be Ash* | Ash, oak, yew, blackthorn | Tempering weapons |
| **Herbs** | Grete Moss, *A Blue Rag* | Sorrel, wild garlic, borage, saffron | Cooking |
| **Fishing** | Ansel Rook, *Rain in June* | Gudgeon, perch, tench, pike, eels after dark, and the Miller | Cooking |

*A Green One* (Peck) opens stone setting, *Butter First* (Berta) opens cooking.

- **Working**: `F` starts, the strokes go on by themselves, walking or dashing stops it. Half a rock stays half a rock. **Press again just as the tool lands** and that stroke counts twice; do it every time and there is one more piece in it. So it is short, it has a rhythm, and holding a button is never the best way.
- **Levels 1 to 10** in each trade. Grades open at 1, 3, 6 and 9. Every level adds 4.5% to the chance of one more.
- **About six in ten places have something** on any one day, picked anew at dawn. Those you have the tool for are on the map. A worked rock, stump or bed stays empty until the next morning, so going round matters more than standing still.
- **Fishing** is its own small game: cast, wait, ignore the nibbles, press when the float goes under. Then hold to pull and let go when it runs, so that the mark stays in the green. Four fish a day in one place. Sizes are measured and your best of each kind is kept. The Miller is one old carp in the two deep places, for somebody who is good at it.

### Tempering

Any piece, up to **+20**, at Harm's. A step makes armour or damage and all its stats 2% better, every fifth step 4%, so +20 is 48% on the piece. It never fails and nothing ever breaks: that would only punish people for playing.

- Steps 1 to 5 take bog iron, 6 to 10 copper, 11 to 15 silver, 16 to 20 star iron. Weapons need ash, oak, yew or blackthorn as well. Scrap and pence come on top.
- Before Harm has his own iron he goes to +5, with twice the scrap.
- **Found something better?** Everything can be moved across to the new piece for 30% of the coins. So tempering early is never a mistake.
- From +10 the metal has a cold glint, at +20 it is easy to see.
- One weapon to +10 is one or two days of work, a whole set to +20 is something for the entire game.

### Setting stones

Lifts a piece to the next rarity and keeps everything it has: two peridots make it uncommon, two sapphires rare, two amethysts epic, one amber legendary. Each step adds what the new rarity has more of. On the way to epic **you choose** one of two traits, on the way to legendary one of two powers. So a piece you like can come with you to the end. Stones come from veins, 45% of the chests, elites (always the first time, then 60%), buried things, and four to one from Harm.

### Cooking

At Berta's fire or on any campfire. Nine dishes, from fried gudgeon (three minutes, Vitality) to the Miller's supper (twenty minutes, four stats at once). Rarer ones do more and last longer. Take the pan off in the bright part and you get two portions.

- `2` eats the one you have put on that key, also in a fight if you can spare the second it takes. Eating gives back 15% health.
- One dish works at a time. A meal at the inn and a candle count on top of it. The clocks stand above the bar.
- What it gives grows with your level, so an old recipe stays worth cooking.

### What it does to the balance

Measured with bots at level 9, everybody else at the same level: +20 on everything makes a fight in the field about a quarter to a third shorter. Against the Reeve somebody who never presses in time still loses half of their duels or more at +20 with three of the four classes, and somebody who does wins sooner rather than more often. Gear helps, and it doesn't play for you.

## Progression

- Level cap 40; the story ends around 36. Every level gives a skill point, 2 of your main stat and 3 Vitality. It also heals you, fills your flasks and throws people within 4.5 m off balance.
- Experience to the next level: 130 × level − 80. People below your level teach less.
- When a field fills up again its people keep up with your level, up to a ceiling: 5 in the West Fields, 8 in the Upper Fields and the Undercroft.
- **Health and blows of enemies** bend upwards with their level (`HARDER` in `src/sim/fight.ts`), because gear, levels and panes multiply each other. Measured with bots: somebody of your own level in ordinary gear is as hard at 30 as at 1, and a full window makes you clearly stronger without making it easy.
- Zones have fixed level ranges, so coming back strong feels strong. Enemies never level with you; only Crown Tiers scale.
- Companions share your level.
- **After the story**: *Crown Tiers* reopen every region with new modifiers, harder officers and Mythical chances, plus **The Long Table**, a boss rush in the Crownhold great hall. An optional one-life mode opens too.

**Length**: about 12 hours for a first, relaxed playthrough with every conversation and plenty of looking around. Rough split: each region about an hour and a half; duels, town and companions the other three hours. Everything there is to find: 25 hours or more.

## Difficulty

Story, Normal, Hard and Crown, changeable at any time in town. Dying in the field sends you to the last waystone with everything you own; enemies recover. Duels restart at once. Normal is tuned as a proper challenge, not as the easy setting.

## Controls

| Input | Action | Input | Action |
|---|---|---|---|
| WASD | Move | B | Inventory |
| Mouse | Aim | C | Character |
| Left click | Chain attack | K | Skills |
| Right click | Heavy attack | J | Journal |
| Q / E / R | Abilities | M | Map |
| Space | Dash | Tab (hold) | Companion orders |
| F | Pick up, open, rest, help up | Alt (hold) | Show the names of everything on the ground |
| 1 / 2 | Flask, food | Esc | Menu |
| T | Trades | | |
| Wheel | Zoom | Z | Minimap size |

In menus, `Q` and `E` turn pages and `F` does the main thing.

## Interface

See [UI.md](UI.md). In short: a broken crown at the bottom centre holds health, resource and abilities, and fills up again as you defeat the officers. Party top left, map and objective top right, nothing else permanent.

## Out of scope

Multiplayer, trading between players, real money, user accounts, phones and tablets, controllers (for now), languages other than English (for now).
