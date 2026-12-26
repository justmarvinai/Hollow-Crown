/** Every word the player reads. Rules in docs/WRITING.md. */
import type { Cls } from '../look';
import { NOTE } from '../moves';
import type { HomeId } from '../packs';
import type { LandId, PlaceId } from '../../sim/field';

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
  keys: { q: 'Q', e: 'E', r: 'R', dash: 'Space', flask: '1', eat: '2', use: 'F', run: 'WASD', skills: 'K', trades: 'T' },

  place: {
    gate: ['Old Tollgate', 'Twopence a cart. Nobody has paid since spring.'], floor: ['Threshing Floor', 'Wat works here. You can hear him from the road.'], barley: ["Marsh's Barley", 'Cut on Monday. Cut again on Tuesday.'],
    orchard: ['Penny Orchard', 'Mind the hives.'], pond: ['Goose Pond', 'The geese were here first.'], candles: ['Three Candles', 'A dry place to sit.'],
    square: ['The Market', 'On Thursdays, if anybody comes.'], northgate: ['The North Gate', 'Shut at sundown, when Ansel remembers.'], garden: ["Grete's Garden", 'Do not touch the tall one.'], leat: ['The Leat', 'It used to turn a mill.'],
    sixpenny: ['Sixpenny', 'Everything is on its way out.'], tithe: ['The Tithe Barn', 'One sheaf in ten. It is full.'], poppies: ['The Red Piece', 'Left alone for a year.'], marl: ['The Marl Pit', 'White mud and good ore.'], mill: ["Pask's Mill", 'It runs all night. Nobody has ordered anything.'], chapel: ['The Chapel of Ease', 'For everybody who finds the church too far.'], acregate: ['Acre Gate', 'The road stops here.'],
    cellar: ['The Cellar', 'Mind the third step.'], bones: ['The Bone Room', 'Most of them have labels.'], store: ['The Store', 'The tithe from before there was a barn.'], nave: ['The Low Nave', 'Something has been digging.'], desk: ["The Reeve's Desk", 'He liked it quiet.'],
    woodgate: ['Woodgate', 'All dogs on a lead, says the board.'], hearth: ["Colliers' Hearth", 'It has to be watched day and night.'], hollow: ['Bluebell Hollow', 'Pretty, and no way out at the back.'], kennels: ['The Kennels', 'Feeding time was an hour ago.'], kingoak: ['The King Oak', 'Five rides meet here.'], pits: ['The Wolf Pits', 'The last wolf was before your grandmother.'], wallow: ['The Wallow', 'Something heavy has been lying here.'], beechhall: ['Beech Hall', 'Keep off the bucks.'], settmouth: ['The Sett', 'Badgers dug it. Then people moved in.'], standgate: ['Standgate', 'Huntsmen only.'],
    commons: ['The Commons', 'Nine people slept in here.'], larder: ['The Larder', 'Everything in it belongs to the king.'], run: ['The Long Run', 'Where they learned to shoot.'], round: ["Nan's Round", 'Knock first.'], bolthole: ['The Bolthole', 'Every sett has one.'],
  } as Record<PlaceId, [string, string]>,
  elite: 'Wat the Thresher', dizzy: 'Dizzy', eliteDown: 'Wat is down', rest: 'Rest', rested: 'Rested. Your flasks are full.', cart: "Hob's cart",
  left: (n: number) => (n === 0 ? 'Nobody left' : n === 1 ? '1 group left' : `${n} groups left`), down: 'Group down', lost: 'They went back to work',
  cleared: ['The field is quiet', 'Catch your breath.'], still: { wood: ['The wood is quiet', 'You can hear the brook again.'] } as Partial<Record<LandId, [string, string]>>, again: (n: number) => ['They are back', n === 1 ? 'And they brought friends.' : 'Back to work, all of them.'],
  dead: 'You went down', deadNote: { cart: 'You wake up by the cart.', candles: 'You wake up by the candles.', horse: 'You wake up by the fire in The Spare Horse. Somebody carried you.', wayside: 'You wake up by the road.', ada: "You wake up on Ada's bench. The beans are done.", hill: 'You wake up on the bench on Mill Hill.', stairs: 'You wake up at the bottom of the stairs.', hearth: 'You wake up by the clamp. Somebody has put a coat over you.', kingoak: 'You wake up inside the King Oak.', bunks: 'You wake up in a poacher\'s bunk.' } as Record<HomeId, string>,
  /** where you can go back to, once you have rested there */
  home: { cart: "Hob's cart", candles: 'Three Candles', horse: 'The Spare Horse', wayside: 'The wayside', ada: "Ada's bench", hill: 'Mill Hill', stairs: 'The chapel stairs', hearth: "Colliers' Hearth", kingoak: 'The King Oak', bunks: 'The bunks in the Sett' } as Record<HomeId, string>, sit: 'Sit down', goTo: (n: string) => `Go to ${n}`, goHint: 'Click a place where you have rested and you are there.', goBusy: 'Not while they are after you', goHeld: 'They stand there again. Clear it first.', up: 'Get up',

  chart: { you: 'You', rest: 'Rest and fill up', folk: 'People at work', bugs: 'Beetles', elites: { kingsacre: 'Wat', upper: 'The Beadle, the Miller', vault: 'The Old Queen', wood: 'The Berner, Old Gaffer, the Twelve-Pointer', sett: 'Nan Thrale' } as Partial<Record<LandId, string>>, elite: 'Somebody with a name', quiet: 'Quiet now', mark: 'Your mark', chest: 'Chest', new: 'Has work for you', back: 'Where to go next', way: 'Way out', board: 'The board', smith: 'Smith', trade: 'Trader', inn: 'The Spare Horse', wagon: 'The tithe wagon', trail: 'Fresh trail', hint: 'Click to set a mark, click it again to take it off.', close: 'Close' },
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

