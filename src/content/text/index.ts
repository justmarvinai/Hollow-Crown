/** Every word the player reads. Rules in docs/WRITING.md. */
import type { Cls } from '../look';
import { NOTE } from '../moves';
import type { PlaceId } from '../../sim/field';

export type Skill = 'light' | 'heavy' | 'q' | 'e' | 'r';
type ClassText = { name: string; line: string; gauge: string; gaugeText: string };

export const TEXT = {
  title: 'Hollow Crown', loading: 'Loading', region: 'Kingsacre',
  menu: { resume: 'Back to the field', carry: (n: string) => `Continue as ${n}`, fresh: 'New character', roster: 'Characters', settings: 'Settings', controls: 'Controls', how: 'How you fight', map: 'Map', leave: 'Save and leave', back: 'Back', paused: 'Paused' },

  classes: {
    warden: { name: 'Warden', line: 'Stands where nobody else wants to.', gauge: 'Guard', gaugeText: 'Fills when you block and when you are hit.' },
    cantor: { name: 'Cantor', line: 'A good pair of lungs and something to swing. Fights to a tune.', gauge: 'Notes', gaugeText: `Your blows and dashes leave notes in the field, up to ${NOTE.max}. The right button rings them all.` },
    reaver: { name: 'Reaver', line: 'Has never owned a shield.', gauge: 'Momentum', gaugeText: 'Hits fill it, standing about empties it. When it is nearly full your dash cuts.' },
  } as Record<Cls, ClassText>,
  dash: ['Dash', 'Gets you out of nearly anything. Blows pass through you while you move.'], flask: ['Flask', 'Three drinks. Putting ten people down fills one again.'],
  keys: { q: 'Q', e: 'E', r: 'R', dash: 'Space', flask: '1', use: 'F', skills: 'K' },

  place: {
    gate: ['Old Tollgate', 'Twopence a cart. Nobody has paid since spring.'], floor: ['Threshing Floor', 'Wat works here. You can hear him from the road.'], barley: ["Marsh's Barley", 'Cut on Monday. Cut again on Tuesday.'],
    orchard: ['Penny Orchard', 'Mind the hives.'], pond: ['Goose Pond', 'The geese were here first.'], candles: ['Three Candles', 'A dry place to sit.'],
  } as Record<PlaceId, [string, string]>,
  elite: 'Wat the Thresher', dizzy: 'Dizzy', eliteDown: 'Wat is down', rest: 'Rest', rested: 'Rested. Your flasks are full.', cart: "Hob's cart",
  day: (n: number) => `Day ${n + 1}`, left: (n: number) => (n === 0 ? 'Nobody left' : n === 1 ? '1 group left' : `${n} groups left`), down: 'Group down', lost: 'They went back to work',
  cleared: ['The field is quiet', 'Catch your breath.'], again: (n: number) => [`Day ${n + 1}`, n === 1 ? 'They are back, and they brought friends.' : 'Back to work, all of them.'],
  dead: 'You went down', deadNote: (cart: boolean) => (cart ? 'You wake up by the cart.' : 'You wake up by the candles.'), up: 'Get up',

  chart: { title: 'Kingsacre, the west fields', you: 'You', rest: 'Rest and fill up', folk: 'People at work', elite: 'Wat', quiet: 'Quiet now', mark: 'Your mark', chest: 'Chest', hint: 'Click to set a mark, click it again to take it off.', close: 'Close' },
  how: { title: (c: string) => `How a ${c} fights`, go: 'Into the field' },
  roster: { title: 'Characters', nobody: 'Nobody here yet.', drop: 'Delete', sure: (n: string) => `Delete ${n}?`, yes: 'Delete', no: 'Keep', full: 'There is room for six. Delete one to make another.' },
  create: { title: 'Who are you?', cls: 'Class', name: 'Name', look: 'Looks', body: 'Body', bodies: ['Man', 'Woman'], build: 'Build', builds: ['Lean', 'Even', 'Broad'], tall: 'Height', talls: ['Short', 'Middling', 'Tall'], face: 'Face', hair: 'Hair', beard: 'Beard', none: 'None', skin: 'Skin', hue: 'Hair colour', cloth: 'Cloth', helm: 'Helmet', armour: 'Armour', surprise: 'Surprise me', done: 'That is me', turn: 'Drag to turn, scroll to come closer' },
  names: ['Agnes', 'Ansel', 'Berta', 'Clem', 'Edda', 'Gerrit', 'Hanne', 'Hew', 'Ilse', 'Joan', 'Jost', 'Lambert', 'Maud', 'Mertin', 'Nell', 'Oswin', 'Peck', 'Rolf', 'Sib', 'Tilda', 'Wendel', 'Wilmot'],
  /** which of them are a woman's. Clem, Peck and Sib go either way */
  hers: ['Agnes', 'Berta', 'Edda', 'Hanne', 'Ilse', 'Joan', 'Maud', 'Nell', 'Tilda'], anyones: ['Clem', 'Peck', 'Sib'],

  controls: [['W A S D', 'Walk'], ['Mouse', 'Aim'], ['Left click', 'Strike. Hold to keep going'], ['Right click', 'Heavy. Tap or hold'], ['Space', 'Dash'], ['Q  E  R', 'Abilities'], ['1', 'Drink'], ['F', 'Pick up, open, rest'], ['Alt', 'Hold to see the name of everything on the ground'], ['B', 'Bag'], ['C', 'Character'], ['K', 'Skills'], ['M', 'Map'], ['Z', 'Small map, near or wide'], ['Wheel', 'Camera distance'], ['Esc', 'Menu'], ['F3', 'Speed report']] as [string, string][],
  set: { picture: 'Picture', preset: 'Quality', presets: { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }, presetNote: 'Changing the quality reloads the game. Your character is saved.', autoRes: 'Lower resolution when it gets slow', zoom: 'Camera distance', feel: 'Fighting', shake: 'Camera shake', hitStop: 'Weight of blows', flash: 'Flashes', numbers: 'Damage numbers', bars: 'Health above enemies', screen: 'Display', hud: 'Size', hudWidth: 'Width on wide screens', sound: 'Sound', master: 'Everything', effects: 'Fighting', world: 'Weather, birds and drums' },
  perf: { title: 'Speed report', copy: 'Copy report', copied: 'Copied. Paste it to me.' }, failed: 'The field could not be drawn. This game needs a browser with WebGL 2. Please update your browser or graphics driver.',
};

