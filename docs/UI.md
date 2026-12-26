# Interface

Close to the interfaces in `visual_art_examples/ui/`, as you asked, in everything that makes a style: the deep blue, the thin gold, the light, the tilt, the empty space, the kind of parts and where they sit. Built from nothing by our own scripts, with our own motifs. The pictures in that folder are never traced, cut up or shipped.

## The look

*(Third version, made before M5. The second one had the right colours, but thick frames and no air. The examples are mostly empty dark blue with very fine gold.)*

| The examples | Ours |
|---|---|
| Deep teal-blue behind every full page, a building one can only guess, small drifting lights | A castle of towers in mist, a rose window in thin lines that turns once in four minutes, drifting lights (`veil.ts`) |
| Two thin bevelled gold lines with cut corners. Stones only at corners and ends | The same, drawn as vectors with one light from the upper left (`cut.ts`), so they are sharp on every monitor |
| What is selected is bright blue with a gem pointer beside it | The same everywhere: rows, tabs, tiles, list entries |
| Panels left and right lean towards you, the hero stands between them | Bag, character, skills, Hob, creation |
| Tabs in the middle at the top between two small key caps | `Q` and `E` turn the pages in every menu that has tabs |
| An item card with a plate on top, a big picture, one big number, an inset with the rest | The same. It opens over the panel on the far side, never over the hero or the thing you point at |
| Big "continue" card and a row of signs with ribbons on the title screen | The same, with a picture of your own hero on the card |
| Faceted orbs, stone animals, octagon skills, key letters on cloth tags | The same without the animals. Falcon, hare and fox sat beside the stones until M5; a tester found them in the way |
| A name, a number and one thin line for the big enemy | The same, with steel hooks and a red stone |

One blue for all classes. Your class shows in the right-hand stone and in the pennon.

## Ours alone

The **broken crown** sits on the bar above your level, and on the title. Barley ears, the rose window, falcon, hare and fox. The right-hand stone shows your class: Guard fills it, Verse lights four notes, Momentum burns higher the longer you keep going, Aim opens like the eye of a feather. Four small gold marks show how much Aim the ability on `R` needs; the middle turns gold when there is enough. While a shot loads, four pointers close in, and they are gold for as long as letting go costs nothing.

## Motion

- A page comes in 300 ms with its parts a few hundredths apart, and leaves in 170 ms.
- The pointer glides from row to row. Tabs light up from the middle. The contents of a panel change without the panel moving.
- Buttons grow by 3% and light up. Arrows step outwards. Cards on the title lift their sign.
- Only position, size, turn and transparency are ever animated. Everything else would make the browser lay the page out again and cost frames. A test watches this.
- While a full page covers the field, the field isn't drawn at all. Behind the pause menu it is drawn a few times a second, because it stands still.

## Rules

1. **In a fight, look at the fight.** The HUD never covers the middle 60% of the screen.
2. Text on a solid backing, or white with a thick dark outline. Never plain on grass.
3. One ornament per panel. Small things such as tooltips, slots and list rows are plain.
4. Metal here is **bright gold that never glows**. Glowing gold belongs to crownwort alone. A lit or ready thing glows blue.
5. Rarity is shown by colour *and* by the small sign under the picture, so it works for colour-blind players.
6. Every number in a comparison says better or worse in plain words or with an arrow.
7. Everything reacts: hover lights up, press sinks, equip clinks in the sound of its material. Nothing ever makes you wait: a page can be used while it is still coming in.
8. No menu more than two steps from the game.

## Type

- Menus: **Alegreya Sans**, 700 and 800, white. Titles in capitals.
- Everything on screen while you play, and banners: **Grenze**, 600 to 800, white with a dark edge. It has the weight of a carved letter.
- Figures all stand on the line and have the same width (`lining-nums tabular-nums`). Second voice: warm gold for notes, light blue for labels.
- Both have open licences and are bundled with the game.
- Smallest text 15 px at 1080p, with a scale slider from 80% to 150%.

## Screens

| Screen | Key | Notes |
|---|---|---|
| HUD | | Bar with two stones, level and experience above it, party top left, round map with the place top right and the sun or the moon on its rim, elite bar top centre, names of places in gold below it. `Z` switches the small map between near and wide |
| Bag | B | The bag on the left, the live hero with eight slots, who you are on the right. **Point at a thing and the hero wears it**, the card says what you gain and give up. Right-click or `F` puts it on, `L` locks, `X` marks junk, arrows move |
| Character | C | Every number explained in a sentence, the sets, what your gear can do, helmet and cloth switches. The same page for Hob and Maud under their tabs, with their job and their own moves in place of the class |
| Hob's cart | F at the cart | Your bag, the hero, and on the right his note, four things and sealed sacks with prices. Right-click buys or sells, one button sells all junk, the last sold things can be had back |
| On the ground | Alt | Name plates over good finds, over everything while Alt is held. They stack and never cover each other. A green arrow says better than what you wear. What you pick up is listed at the right edge for a moment |
| Skills | K | The rose window: 45 panes of coloured glass in three lights, abilities set into it as medallions. Point at a pane and the panel says what it does and what it needs; click sets it. Next to it the nine abilities, three rows of three, click puts one on its key. A yellow mark says new. Arrow keys walk from pane to pane |
| Company | | A card each top left: portrait, health, and below it a thin line that fills until their big move is ready. The portrait goes grey when they sit on the ground, and it also hangs over them in the field. Bag, character, skills, cart, forge and box show everybody who is with you below the top bar; a click or `Tab` goes from one to the next |
| Orders | Tab | A tap needs no picture, only a ring at whoever you mean. Held, the world slows down and a panel above the bar offers everybody or one of them (`1`, `2`, `3`) and the three stances (`Q`, `E`, `R`). A click in the field sends them. Whoever was sent at somebody has their portrait over that enemy's head |
| Knacks | K, their tab | Three columns of four on the left, one for each job and one that always counts. The column of the job they don't have is dimmed. On the right the two jobs to choose from and the moves that come with them. A click learns or forgets |
| Hob's rack | F at the rack | Every weapon type your class can use, all nine abilities, and your hero on the stand holding what you picked. All of it is lent |
| Conversation | F at a person | The camera goes in beside you, the person stands left of the middle and everything behind them is out of focus. Name on a plate, one line at a time in large letters, answers below it with a sign for what each opens. `F`, Space or a click goes on, number keys pick, `Esc` leaves at any time |
| Signs over heads | | A gold gem with `!`: has something for you. With `?`: waiting for what you went to get. Name and trade only when you're near. Muttering comes and goes by itself, one person at a time |
| Quest tracker | | Top left, up to five quests: a gold stone with a number, the name, one line that says what to do. The same number stands on both maps. A soft dark fade behind each so that you can read it over daisies |
| Journal | J | Three tabs on the left: *To do* with how far each quest is, *Done* with a green tick and how it ended, *Papers* with everything you picked up to read. What to do and what it pays on the right. `F` puts one on the list or takes it off, five at most. Once the Reeve is known, *Before the Reeve* stands between them: three things you can do first, and what each changes. The fourth, *Met*, is a wall of small portraits: everybody who fought you, everything on four legs and the people from the towns, a dark shape where you haven't met them. On the right who they were, what they do, how often you have beaten them, a bar to twenty-five, and what helps once you know. *Before the Huntmaster* stands under the same tab as the Reeve's |
| The board | F at the board | Three notices next to each other, how far you are, a button that pays |
| Meals | through Berta | Three plates with pictures, what each does, what it costs |
| Harm's forge | through Harm | Same layout as the bag. Five signs for five jobs (`1` to `5`): temper, set stones, change a stat, take apart, swap. Twenty small diamonds show how far a piece is, before and after stand next to each other, below that what it costs and what you have. Red means not enough. If something else in your bag is further along, one line offers to move it across. Two offered stats stay until you choose |
| Trades | T | Four trades with level and progress on the left, everything of the chosen one in the middle with what it is good for, food on the right with what each does and for how long, which one is on `2`, and what works at the moment with its clock. What you haven't found yet is a dark shape |
| The pan | F at a campfire, through Berta | All nine dishes with how many you could make, the chosen one large on the right. A bar fills while it fries, the bright part is when to take it off |
| A paper | F | One sheet in the middle of the screen, `F` puts it away. Drawings are a corner of the painted map in brown ink |
| Work | F at a rock, tree or herb | Below the hero one small diamond per stroke. A ring closes on the next one, press when it is closed. Bright gold means that stroke counted twice |
| Fishing | F at the water | One word says what is going on. In the fight a bar with a green middle for the pull, below it a small fish that comes closer |
| Food and what works | | Left of the health stone the dish on `2` with how many are left, next to it small diamonds with a clock for a dish, a meal, a candle, the wish |
| What you gathered | | Small plates at the lower right, picture and number, *New* the first time |
| Nell's shop | through Nell | The creation page's parts, on the live hero, with the price on the button. Only what you changed is paid |
| Gerrit's stall | through Gerrit | Like Hob's cart, without sacks |
| Your box | F at the box | Bag on the left, box on the right, right-click moves a thing across |
| Map | M | The region as a painter would do it: made over photographs of the real place from above, so what you see is where it is. One tab for each region. Where nobody has been there is only a blue sheet with height lines, and the paint ends in a torn edge that moves as you walk; a town is open from the start. Quests, gates, traders and one mark of your own. Every place where you have rested has a white ring when you point at it, and a click takes you there |
| Menu | Esc | A column at the left, the field stays visible |
| Settings | | Four pages: picture, fighting, sound, controls. The camera can lean from 60° down to 38°, 52° is where it starts. A sentence at the right explains the row you are on |
| Characters | | Everyone you play with a picture, taken when you close the bag. Save to a file, load, delete |
| Before a duel | F at an officer's gate | He stands with his back to you and works. In front of him a card for each of you: portrait, job, three abilities, front or back row, *Change*, *Leave here*. His card says what he is weak to. `1`, `2`, `3` switch rows, Space goes in |
| Duel | | Top centre the procession, whoever is next leads it. Top left a card each with health, row and what is on them, top right of the middle his health with marks where a phase ends, his break bar, his two weaknesses and a plate with his next move: whom, how hard, what else. The commands fan out beside whoever acts, each with its own coloured stone and key. Point at one and the procession moves to where it would put you, and a line says what it does. Resolve lies along the bottom |
| Timing | | A ring closes on whoever is about to be hit: white and round for your own blow, red for his, square and red for one that can't be parried. The words *Perfect*, *Good*, *Parried*, *Held*, *Early* say how it went |
| Defeat | | His portrait, what he had left, the move that did it and what helps against it, one row of numbers. *Again* is the big button |
| Victory | | Time, damage and who did what on the left, the things in the middle, levels on the right, the piece of crown on its own |
| The Huntmaster's mark | | An eye on a diamond in the colour of old horn, over the head of whoever he has picked out and on their card. His plate says whom he means. *Look Here* (`5`) and *Blow the Horn* (`6`) appear among the commands only when they are of use. While he counts, twenty small notches fill at the top, and three signs beside them go out one after another as he loses count. In front of a hound stands a plate of its own |
| Being hunted | | A card says that the hounds have found your trail, then a bar at the top: a boot on one end, a hound that comes along it, and the metres between you. A line says what helps the first time |
| A trail | F at a sign | One line for each sign: what it is, how old, and which way it went. No arrow. Once Button lives at the Hearth, the map shows where today's trail begins |
| Nell's needlework | through Nell | Bag on the left, on the right the piece with its lining, two buttons (against fire, against light), what it costs and what you have |
| The crown on the bar | | Six settings. For every officer who fell a stone is in it for good |
| The ride | | Nothing but the picture, two lines of what is said at the bottom over a soft dark fade, and *Hold Space* in the corner once you touch a key. The place and the hour appear once |
| Lessons | | In the first fight only. A key in gold and a few words above the bar, one at a time, gone as soon as you have done it |
| Title, creation, loading | | The title shows your own character looking at the castle |

**Character creation**: one live model standing in a field at sunset. On the left name and class, because the class changes the pose and the clothes. On the right one page each for body, face, hair, beard and colours. The camera comes closer by itself for the face. A button for a surprise. Under two minutes, or as long as you like.

## Screen shapes

Your monitor is 21:9, so it is a first-class target, not an afterthought.

| Shape | Behaviour |
|---|---|
| 16:10 and 16:9 | Reference layout |
| **21:9 (3440 × 1440)** | You see more field left and right. HUD corners move in to a comfortable width (adjustable). Menus stay centred with the live world visible at the sides. |
| 32:9 | Same as 21:9, view capped so enemies can still see you when you see them |
| Smaller than 1280 × 720 | Works, HUD shrinks |

**What a thing means in a duel** stands under its ordinary text in light blue (*In a duel*), on legendary powers, traits, knacks, panes and abilities. The lines appear once you know that duels exist, that is, once Crewe has sent you to the Reeve.

Duels and story scenes are composed for 21:9 *and* 16:9: important things stay inside the 16:9 centre, scenery fills the rest.

## Pictures of things

`tools/assets/icons.py` photographs the game's own models, so an icon is always the piece you get: `python icons.py` for all of them (some minutes), `python icons.py carter.helm bell` for some. They sit in one sheet, `assets/ui/items.avif`. Run it again after any change to armour, weapons or charms. Long things are turned across the cell and shortened, or they would be a line.

## Making a piece

- **Frames, buttons, pointers, lines** are vectors in `src/ui/cut.ts`: short functions that return a drawing, laid under names like `--c-panel` when the game starts. `kit.ts` has the parts pages are put together from (buttons, tabs, sliders, switches, lists), `style.css` says how they look, `hud.css` and `own.css` do the same for play and for the bag. 1 rem is ten pixels at 1080p.
- **Pages of the town** live in `src/ui/`: `speak.ts`, `journal.ts`, `forge.ts`, `dye.ts`, `town.ts` (board, meals), `people.ts` (everything over heads), all dressed by `town.css`. **Pages of the trades** are `trades.ts`, `kitchen.ts`, `papers.ts` and `handy.ts` (strokes, line, clocks), dressed by `trades.css`.
- **Pictures that have to look carved** come from `tools/assets/ui.py`: ability signs, crown, pennons, logo, orbs, map pins, cursors. `python ui.py` makes everything in half a minute, `python ui.py logo crownlet` only those. Ability signs sit in one sheet per class, eight in a row; the order in `src/ui/art.ts` and in `ui.py` must match.
- The rose window for skills is drawn by `skills.ts` from the numbers in `rose.ts`.
