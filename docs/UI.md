# Interface

Inspired by the kind of crafted, metal-and-gem fantasy interfaces in `visual_art_examples/ui/`. **Nothing in that folder is to be copied, traced, recoloured or shipped.**

## The look: a carved toy

*(Rebuilt in M2. You liked the examples better than the first two attempts, and you were right: ours was thin, dark and fussy.)*

Everything on screen looks cut from stone, brass and glass by somebody who enjoys it. Big flat facets, thick bevels, each facet lit on its own. Bold white lettering. Plain deep-blue panels, so the gold and the gems have something to stand on.

| They show | Worth learning | Ours |
|---|---|---|
| Low, chunky facets everywhere | Shapes read at any size, and nothing looks printed | One script, `tools/assets/facet.py`, cuts every piece the same way: same light, same bevel, same shadow |
| Navy panels in thick gold | Calm middle, rich edge | Navy panels with cut corners, brass bars, blue gems, a pair of barley ears on top |
| Statues holding the skill bar | Your class has a face even when you look at the bar | Pewter animals from Estmere's fields: a **falcon** for the Warden, a **hare with a handbell** for the Cantor, a **fox** for the Reaver |
| Faceted orbs with a flat liquid line | You can read health without reading the number | The same, with something of your class inside: a notch at the cost of Judgement, four cut notes, a flame |
| Bright cyan for the thing you point at | You never wonder what is selected | Bright blue fill, gold rim, soft glow |
| Clear flat maps with bold icons | A map is for finding things | The field as a toy board: facet meadow, little trees and roofs, unseen ground in night blue |
| One strong ornament per frame | Identity | The broken crown on the bar and the title, hooks on the elite's bar, pennons for the classes |

The rose window for skills came with M4. Still to come in the same style: portrait cards for the company (M6), the procession along the top of a duel (M7).

## The crown

The centre of the bottom bar is a **broken crown with five empty settings**. Every officer you defeat puts one gem back. By the end of the story the thing you have been looking at for twelve hours is whole, and you know what it does. Health fills a glass vessel on the left, the class resource one on the right, and the ability tiles sit between them.

Each class has its own right-hand vessel: Guard fills like blue glass, Verse lights four notes, Momentum burns higher the longer you keep going.

Tiles and the glow around a ready ability take your class colour: blue for Warden, teal for Cantor, red for Reaver. Panels stay navy for everybody.

## Rules

1. **In a fight, look at the fight.** The HUD never covers the middle 60% of the screen.
2. Text on a solid backing, or white with a thick dark outline. Never plain on grass.
3. One ornament per panel. Small things such as tooltips, slots and list rows are plain.
4. Metal here is **bright brass that never glows**. Glowing gold belongs to crownwort alone. A lit or ready thing glows in blue or in its class colour.
5. Rarity is shown by colour *and* by frame shape, so it works for colour-blind players.
6. Every number in a comparison says better or worse in plain words or with an arrow.
7. Everything reacts: hover lifts, press sinks, equip clinks in the sound of its material. Panels open in 200 ms or less and never make you wait.
8. No menu more than two steps from the game.

## Type

- Titles, buttons, names and numbers: **Grenze**, 600 to 800, white with a dark outline. It has the weight of a carved letter and a little blackletter in its bones.
- Text: **Alegreya Sans**, tabular figures.
- Both have open licences and are bundled with the game.
- Smallest text 15 px at 1080p, with a scale slider from 80% to 150%.

## Screens

| Screen | Key | Notes |
|---|---|---|
| HUD | | Crown bar, party top left, round map with the place and the day top right, elite bar top centre, place names on a ribbon. `Z` switches the small map between near and wide |
| Bag | B | Live hero on a stand with eight slots, a card, the bag. **Point at a thing and the hero wears it**, the card says what you gain and give up. Right-click puts it on. `E` acts, `L` locks, `X` marks junk, arrows move. Below the bag: how many pieces of each set you have |
| Character | C | Every number explained in a sentence, the sets, what your gear can do, helmet and cloth switches. Same layout for companions later |
| Hob's cart | F at the cart | His note, four things and sealed sacks with prices, your bag. Right-click buys or sells, one button sells all junk, the last sold things can be had back |
| On the ground | Alt | Name plates over good finds, over everything while Alt is held. They stack and never cover each other. A green arrow says better than what you wear. What you pick up is listed at the right edge for a moment |
| Skills | K | The rose window: 45 panes of coloured glass in three lights, abilities set into it as medallions. Point at a pane and the panel says what it does and what it needs; click sets it. Next to it the nine abilities, three rows of three, click puts one on its key. A yellow mark says new. Arrow keys walk from pane to pane |
| Hob's rack | F at the rack | Every weapon type your class can use, all nine abilities, and your hero on the stand holding what you picked. All of it is lent |
| Journal | J | Quests, people, places, enemies met |
| Map | M | A toy board of the region, drawn from the same data the game uses. Unseen ground is night blue and clears as you walk; one mark of your own |
| Menu | Esc | Settings, save slots, export |
| Duel | | Procession, party cards, commands beside the acting character, boss intent |
| Results | | After a duel: what dropped, who levelled, best moment |
| Title, creation, loading | | The title shows your own character looking at the castle |

**Character creation**: one page, one live model standing in a field at sunset. Class first, because it changes the pose and the clothes. Then body, face, hair, beard, colours, cloth colour, name. A button for a surprise. Under two minutes, or as long as you like.

## Screen shapes

Your monitor is 21:9, so it is a first-class target, not an afterthought.

| Shape | Behaviour |
|---|---|
| 16:10 and 16:9 | Reference layout |
| **21:9 (3440 × 1440)** | You see more field left and right. HUD corners move in to a comfortable width (adjustable). Menus stay centred with the live world visible at the sides. |
| 32:9 | Same as 21:9, view capped so enemies can still see you when you see them |
| Smaller than 1280 × 720 | Works, HUD shrinks |

Duels and story scenes are composed for 21:9 *and* 16:9: important things stay inside the 16:9 centre, scenery fills the rest.

## Pictures of things

`tools/assets/icons.py` photographs the game's own models, so an icon is always the piece you get: `python icons.py` for all of them (some minutes), `python icons.py carter.helm bell` for some. They sit in one sheet, `assets/ui/items.avif`. Run it again after any change to armour, weapons or charms. Long things are turned across the cell and shortened, or they would be a line.

## Making a piece

`tools/assets/ui.py` holds the whole kit, one function a piece: `python ui.py` makes everything in half a minute, `python ui.py bar_warden chip` only those. Ability tiles sit in one sheet per class, eight in a row, made by `python ui.py`; the order in `src/ui/art.ts` and in `ui.py` must match. The frame of the rose window is carved from the same numbers the game uses: `node tools/rosedata.mjs rose.json`, then `ROSE=rose.json python ui.py rose`. Run both after any change to `src/ui/rose.ts`. Sizes are in units of a tenth of a rem, saved at twice that, so a 160 × 60 button is 16 × 6 rem in `style.css`. Frames that stretch keep their ends: the cut widths are written in each function's first line.
