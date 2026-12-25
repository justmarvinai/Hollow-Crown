/** Every word the player reads. Rules in docs/WRITING.md. */
import type { Cls } from '../look';
import { NOTE } from '../moves';
import type { PlaceId } from '../../sim/field';

export type Skill = 'light' | 'heavy' | 'q' | 'e' | 'r';
type ClassText = { name: string; line: string; gauge: string; gaugeText: string };

export const TEXT = {
  title: 'Hollow Crown', loading: 'Loading',
  menu: { resume: 'Back to the field', go: 'Continue', who: (n: string, c: string, l: number) => `${n}, ${c}, level ${l}`, play: 'Play', wide: 'Full screen', small: 'Leave full screen', fresh: 'New character', roster: 'Characters', settings: 'Settings', controls: 'Controls', how: 'How you fight', map: 'Map', leave: 'Save and leave', back: 'Back', paused: 'Paused' },

  classes: {
    warden: { name: 'Warden', line: 'Stands where nobody else wants to.', gauge: 'Guard', gaugeText: 'Fills when you block and when you are hit.' },
    cantor: { name: 'Cantor', line: 'A good pair of lungs and something to swing. Fights to a tune.', gauge: 'Notes', gaugeText: `Your blows and dashes leave notes in the field, up to ${NOTE.max}. The right button rings them all.` },
    reaver: { name: 'Reaver', line: 'Has never owned a shield.', gauge: 'Momentum', gaugeText: 'Hits fill it, standing about empties it. When it is nearly full your dash cuts.' },
    harrier: { name: 'Harrier', line: 'Would rather discuss it from over there.', gauge: 'Aim', gaugeText: 'Every hit fills it, more so from far away. The fuller it is, the harder you hit. Being hit costs you some.' },
  } as Record<Cls, ClassText>,
  dash: ['Dash', 'Gets you out of nearly anything. Blows pass through you while you move.'], flask: ['Flask', 'Three drinks. Putting ten people down fills one again.'],
  keys: { q: 'Q', e: 'E', r: 'R', dash: 'Space', flask: '1', eat: '2', use: 'F', skills: 'K', trades: 'T' },

  place: {
    gate: ['Old Tollgate', 'Twopence a cart. Nobody has paid since spring.'], floor: ['Threshing Floor', 'Wat works here. You can hear him from the road.'], barley: ["Marsh's Barley", 'Cut on Monday. Cut again on Tuesday.'],
    orchard: ['Penny Orchard', 'Mind the hives.'], pond: ['Goose Pond', 'The geese were here first.'], candles: ['Three Candles', 'A dry place to sit.'],
    square: ['The Market', 'On Thursdays, if anybody comes.'], northgate: ['The North Gate', 'Shut at sundown, when Ansel remembers.'], garden: ["Grete's Garden", 'Do not touch the tall one.'], leat: ['The Leat', 'It used to turn a mill.'],
  } as Record<PlaceId, [string, string]>,
  elite: 'Wat the Thresher', dizzy: 'Dizzy', eliteDown: 'Wat is down', rest: 'Rest', rested: 'Rested. Your flasks are full.', cart: "Hob's cart",
  left: (n: number) => (n === 0 ? 'Nobody left' : n === 1 ? '1 group left' : `${n} groups left`), down: 'Group down', lost: 'They went back to work',
  cleared: ['The field is quiet', 'Catch your breath.'], again: (n: number) => ['They are back', n === 1 ? 'And they brought friends.' : 'Back to work, all of them.'],
  dead: 'You went down', deadNote: { cart: 'You wake up by the cart.', candles: 'You wake up by the candles.', horse: 'You wake up by the fire in The Spare Horse. Somebody carried you.' }, up: 'Get up',

  chart: { you: 'You', rest: 'Rest and fill up', folk: 'People at work', elite: 'Wat', quiet: 'Quiet now', mark: 'Your mark', chest: 'Chest', new: 'Has work for you', back: 'Where to go next', way: 'Way out', board: 'The board', smith: 'Smith', trade: 'Trader', inn: 'The Spare Horse', hint: 'Click to set a mark, click it again to take it off.', close: 'Close' },
  how: { title: (c: string) => `How a ${c} fights`, go: 'Into the field' },
  roster: { title: 'Characters', nobody: 'Nobody here yet.', room: 'Room for one more', level: (n: number) => `Level ${n}`, time: (s: number) => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} min played` : `${(s / 3600).toFixed(1)} h played`), worn: 'Weapon in hand', drop: 'Delete', sure: (n: string) => `Delete ${n}?`, yes: 'Delete', no: 'Keep', full: 'There is room for six. Delete one to make another.' },
  create: { title: 'Who are you?', cls: 'Class', name: 'Name', look: 'Looks', body: 'Body', bodies: ['Man', 'Woman'], build: 'Build', builds: ['Lean', 'Even', 'Broad'], tall: 'Height', talls: ['Short', 'Middling', 'Tall'], face: 'Face', hair: 'Hair', beard: 'Beard', none: 'None', skin: 'Skin', hue: 'Hair colour', cloth: 'Cloth colour', helm: 'Helmet', armour: 'Armour', colours: 'Colours', show: ['Show', 'Hide'] as const, surprise: 'Surprise me', done: 'That is me', turn: 'Drag to turn, scroll to come closer' },
  names: ['Agnes', 'Ansel', 'Berta', 'Clem', 'Edda', 'Gerrit', 'Hanne', 'Hew', 'Ilse', 'Joan', 'Jost', 'Lambert', 'Maud', 'Mertin', 'Nell', 'Oswin', 'Peck', 'Rolf', 'Sib', 'Tilda', 'Wendel', 'Wilmot'],
  /** which of them are a woman's. Clem, Peck and Sib go either way */
  hers: ['Agnes', 'Berta', 'Edda', 'Hanne', 'Ilse', 'Joan', 'Maud', 'Nell', 'Tilda'], anyones: ['Clem', 'Peck', 'Sib'],

  controls: [['W A S D', 'Walk'], ['Mouse', 'Aim'], ['Left click', 'Strike. Hold to keep going'], ['Right click', 'Heavy. Tap or hold'], ['Space', 'Dash'], ['Q  E  R', 'Abilities'], ['1', 'Drink'], ['2', 'Eat'], ['F', 'Pick up, open, talk, rest, work, help up'], ['Tab', 'Send your company at whoever you point at. Hold it for orders. In menus: the next person'], ['Alt', 'Hold to see the name of everything on the ground'], ['B', 'Bag'], ['C', 'Character'], ['K', 'Skills'], ['J', 'Journal'], ['M', 'Map'], ['Z', 'Small map, near or wide'], ['Wheel', 'Camera distance'], ['Q  E', 'Turn pages in menus'], ['Esc', 'Menu'], ['F3', 'Speed report']] as [string, string][],
  set: {
    on: ['On', 'Off'] as const, presets: { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }, percent: (x: number) => `${Math.round(x * 100)}`, degrees: (x: number) => `${Math.round(x)}°`,
    /** pages, and on them [setting, name, what it does] */
    pages: { picture: 'Picture', feel: 'Fighting', sound: 'Sound', controls: 'Controls' },
    head: { quality: 'Quality', camera: 'Camera', impact: 'Impact', read: 'Information', layout: 'Interface', levels: 'Volume', all: 'Mouse and keyboard' },
    preset: ['Quality', 'How much grass, shade and light the field has. Changing it reloads the game. Your character is saved first.'], autoRes: ['Keep it smooth', 'Draws the field a little smaller when your computer falls behind. Text and menus stay sharp.'], tilt: ['Camera angle', 'How steeply you look down. Low shows more of the country ahead, high shows more of the fight.'], zoom: ['Camera distance', 'The wheel does the same while you play.'],
    shake: ['Camera shake', 'How far the picture jumps when something heavy lands.'], hitStop: ['Weight of blows', 'How long time stands still when you hit. At 0 it never does.'], flash: ['Flashes', 'Turn this down if bright flashes bother you.'],
    numbers: ['Damage numbers', 'Every blow shows what it did.'], bars: ['Health above enemies', 'Shown once somebody is hurt.'],
    hud: ['Interface size', 'Everything on screen while you play, larger or smaller.'], hudWidth: ['Width on wide screens', 'How far apart the corners sit on a wide monitor.'], full: ['Full screen', 'Hides the browser. Usually smoother as well. Esc brings you back.'],
    master: ['Everything', 'All sound together.'], effects: ['Fighting', 'Blows, steps, abilities.'], world: ['Weather, birds and drums', 'What you hear when nobody is hitting anybody.'], music: ['Music', 'Plays in duels.'],
  },
  perf: { title: 'Speed report', copy: 'Copy report', copied: 'Copied. Paste it to me.' }, failed: 'The field could not be drawn. This game needs a browser with WebGL 2. Please update your browser or graphics driver.',
};

