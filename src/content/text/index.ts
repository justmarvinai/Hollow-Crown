/** Every word the player reads. Rules in docs/WRITING.md. */
import type { Cls } from '../look';
import { BANNER, BLOOD, CHOIR, HEAD, JUDGE, NOTE } from '../moves';
import type { PlaceId } from '../../sim/field';

const pc = (x: number) => `${Math.round(x * 100)}%`;
export type Skill = 'light' | 'heavy' | 'q' | 'e' | 'r';
type ClassText = { name: string; line: string; gauge: string; gaugeText: string; skills: Record<Skill, [string, string]> };

export const TEXT = {
  title: 'Hollow Crown', loading: 'Loading', region: 'Kingsacre',
  menu: { resume: 'Back to the field', carry: (n: string) => `Continue as ${n}`, fresh: 'New character', roster: 'Characters', settings: 'Settings', controls: 'Controls', how: 'How you fight', map: 'Map', leave: 'Save and leave', back: 'Back', paused: 'Paused' },

  classes: {
    warden: { name: 'Warden', line: 'Sword and shield. Stands where nobody else wants to.', gauge: 'Guard', gaugeText: 'Fills when you block and when you are hit.', skills: {
      light: ['Sword and Shield', 'Four blows. The third is the shield and shoves people back.'],
      heavy: ['Loaded Blow', 'Hold it to raise the shield and load up, let go to strike. Raise it just before a blow lands and it loads at once.'],
      q: ['Shield Rush', 'Run into people and take them with you. Aim for a wall.'],
      e: ['Plant the Banner', `Costs ${BANNER.cost} Guard. Near it you take ${pc(BANNER.shield)} less and Guard fills by itself.`],
      r: ['Judgement', `Spends all your Guard, ${JUDGE.min} at least. More Guard, more damage.`] } },
    cantor: { name: 'Cantor', line: 'Staff and a good pair of lungs. Fights to a tune.', gauge: 'Notes', gaugeText: `Every sweep and every dash leaves a note in the field, up to ${NOTE.max}.`, skills: {
      light: ['Staff', 'Four sweeps. Each sends a note flying, and it hangs where it stops.'],
      heavy: ['Chord', 'Rings all your notes at once. Hold it to ring them wider. Four together knock everyone off balance and heal you.'],
      q: ['Bright Note', 'Jumps from one to the next and heals you a little each time.'],
      e: ['Refrain', 'Plays your last chord again, on the people nearest to you.'],
      r: ['Full Choir', `For ${Math.floor(CHOIR.time)} seconds every sweep rings like a chord.`] } },
    reaver: { name: 'Reaver', line: 'Two axes. Has never owned a shield.', gauge: 'Momentum', gaugeText: 'Hits fill it, standing about empties it. When it is nearly full your dash cuts.', skills: {
      light: ['Two Axes', 'Five quick blows. The last one is a leap.'],
      heavy: ['Double Chop', 'Tap it for two big blows. Hold it to spin and walk straight through them while your Momentum lasts.'],
      q: ['Reap', 'Drags everyone in, then cuts.'],
      e: ['Blood Up', `Costs ${pc(BLOOD.cost)} of your health. For ${Math.floor(BLOOD.time)} seconds you are faster and your hits heal you.`],
      r: ['Headsman', `Leap up to ${Math.floor(HEAD.reach)} metres and come down on someone. If it kills them you can go again.`] } },
  } as Record<Cls, ClassText>,
  dash: ['Dash', 'Gets you out of nearly anything. Blows pass through you while you move.'], flask: ['Flask', 'Three drinks. Putting ten people down fills one again.'],
  keys: { q: 'Q', e: 'E', r: 'R', dash: 'Space', flask: '1', use: 'F' },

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

  controls: [['W A S D', 'Walk'], ['Mouse', 'Aim'], ['Left click', 'Strike. Hold to keep going'], ['Right click', 'Heavy. Tap or hold'], ['Space', 'Dash'], ['Q  E  R', 'Abilities'], ['1', 'Drink'], ['F', 'Pick up, open, rest'], ['Alt', 'Hold to see the name of everything on the ground'], ['B', 'Bag'], ['C', 'Character'], ['M', 'Map'], ['Z', 'Small map, near or wide'], ['Wheel', 'Camera distance'], ['Esc', 'Menu'], ['F3', 'Speed report']] as [string, string][],
  set: { picture: 'Picture', preset: 'Quality', presets: { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }, presetNote: 'Changing the quality reloads the game. Your character is saved.', autoRes: 'Lower resolution when it gets slow', zoom: 'Camera distance', feel: 'Fighting', shake: 'Camera shake', hitStop: 'Weight of blows', flash: 'Flashes', numbers: 'Damage numbers', bars: 'Health above enemies', screen: 'Display', hud: 'Size', hudWidth: 'Width on wide screens', sound: 'Sound', master: 'Everything', effects: 'Fighting', world: 'Weather, birds and drums' },
  perf: { title: 'Speed report', copy: 'Copy report', copied: 'Copied. Paste it to me.' }, failed: 'The field could not be drawn. This game needs a browser with WebGL 2. Please update your browser or graphics driver.',
};

