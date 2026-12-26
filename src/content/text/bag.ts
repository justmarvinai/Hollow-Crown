/** Words of the bag, the character page, Hob's cart and everything about picking things up. Rules in docs/WRITING.md. */
import { CRIT, POINT, type Kind, type Slot, type StatId } from '../items';
import type { Cls } from '../look';

const pence = (n: number) => (n === 1 ? '1 penny' : `${n.toLocaleString('en-GB')} pence`), pc = (x: number) => `${Math.round(x * 100)}%`;
export const BAG_TEXT = {
  pence,
  // ---------- in the field
  open: 'Open the chest', hob: 'See what Hob left', restHob: 'Rest and see what Hob left', things: (n: number) => `Pick up ${n} things`,
  full: 'Your bag is full', watched: 'Not while people are after you', coins: (n: number) => `${pence(n)}`,

  // ---------- pages
  tabs: { bag: 'Bag', char: 'Character', skills: 'Skills', stall: "Hob's cart", rack: "Hob's rack" }, close: 'Close',
  core: { health: 'Health', harm: 'Damage', grit: 'Toughness', crit: 'Critical', rate: 'Speed', dash: 'Dash' }, numbers: 'All numbers', who: (c: string, l: number) => `${c}. Level ${l}.`,
  filter: { all: 'All', weapon: 'Weapons', armour: 'Armour', charm: 'Charms' }, sort: { new: 'Newest', rare: 'Rarest', kind: 'By kind', gain: 'Better first' }, order: 'Order',
  empty: 'Nothing here yet. People drop things when they go down, and there are chests near most places.', none: 'Nothing of that kind.',
  pieces: 'Pieces of each set',
  slot: { weapon: 'Weapon', helm: 'Head', chest: 'Body', hands: 'Hands', legs: 'Legs', boots: 'Feet', charm1: 'Belt, left', charm2: 'Belt, right' } as Record<Slot, string>,
  bare: { helm: 'Nothing on your head', charm: 'Room for a charm' }, turn: 'Drag to turn',

  // ---------- one thing
  level: (n: number) => `Level ${n}`, clicks: ['Left', 'Right'], damage: 'Damage', armour: 'Armour', worn: 'You are wearing this', instead: (n: string) => `Instead of ${n}`, extra: 'If you put it on', other: (c: string[]) => `Only a ${c.join(' or a ')} can use this`,
  more: { harm: ['Damage', 'You hit harder', 'You hit less hard'], grit: ['Toughness', 'You last longer', 'You last less long'] } as Record<'harm' | 'grit', [string, string, string]>, same: 'Makes no difference',
  setOf: (name: string, have: number) => `${name}, ${have === 1 ? '1 piece' : `${have} pieces`} worn`, two: (what: string) => `Two pieces: ${what}`, price: (n: number) => `Sells for ${pence(n)}`, price2: (n: number) => `Costs ${pence(n)}`,
  lose: 'You give up', pace: ['Slow, hits hard', 'Quick, hits softer'], cm: 'cm of dash', hp: 'health',
weightNote: { heavy: 'Heavy. Shortens your dash a little', medium: 'Medium', light: 'Light. Lengthens your dash a little' }, use: 'Point at a thing to see what it does and what it looks like.',
  act: { wear: 'Put on', off: 'Take off', lock: 'Lock', unlock: 'Unlock', junk: 'Junk', keep: 'Not junk', sell: 'Sell', buy: 'Buy' }, locked: 'Locked. It can neither be sold nor marked as junk.',
  click: 'Right-click puts a thing on.', clickStall: 'Right-click buys or sells.', wearing: 'Worn', stays: 'You can swap this for something else, not take it off.',

  // ---------- all of it together
  sum: 'All of it together', about: { harm: 'What a plain blow does, critical hits and speed counted in.', grit: 'How much it takes to put you down.' }, health: 'Health', soak: (x: number) => `You take ${pc(1 - x)} less from every blow.`, moveSpeed: 'Walking speed', rows: {
    main: (c: Cls, n: number) => [{ warden: 'Defense', cantor: 'Intelligence', reaver: 'Strength', harrier: 'Strength' }[c], `${n}`, n ? `${(n * POINT.main * 100).toFixed(n * POINT.main * 100 < 10 ? 1 : 0)}% more damage. Every class has its own.` : 'Makes you hit harder. Every class has its own.'],
    vit: (n: number) => ['Vitality', `${n}`, n ? `${n * POINT.vit} more health.` : 'Gives you more health.'],
    crit: (a: number, b: number) => ['Critical hits', pc(a), `One blow in ${Math.max(1, Math.round(1 / a))} does ${pc(b)} more damage.`],
    back: (x: number) => ['From behind', `+${pc(x)}`, 'More damage to anyone facing away from you.'],
    rate: (x: number) => ['Attack speed', pc(x), 'Weapon and gear together.'],
    cool: (x: number) => ['Cooldowns', `-${pc(x)}`, 'Abilities are ready again sooner.'],
    dash: (m: number, s: number) => ['Dash', `${m.toFixed(1)} m`, `One comes back every ${s.toFixed(2)} seconds. Heavy armour shortens it, light armour lengthens it.`],
    move: (x: number) => ['Walking speed', `+${pc(x)}`, 'Faster everywhere, also in a fight.'],
    flask: (x: number) => ['Flasks', `+${pc(x)}`, 'More health from every drink.'],
    kill: (n: number) => ['After a kill', `+${n}`, 'Health you get back.'],
    find: (x: number) => ['Better finds', `+${pc(x)}`, 'Rare things turn up more often.'],
    fire: (x: number) => ['Fire', `-${pc(x)}`, 'Burning hurts less and is over sooner.'], light: (x: number) => ['Glare', `-${pc(x * 2)}`, 'You see clearly again sooner.'],
  } as { fire: (x: number) => [string, string, string]; light: (x: number) => [string, string, string]; main: (c: Cls, n: number) => [string, string, string]; vit: (n: number) => [string, string, string]; crit: (a: number, b: number) => [string, string, string]; back: (x: number) => [string, string, string]; rate: (x: number) => [string, string, string]; cool: (x: number) => [string, string, string]; dash: (m: number, s: number) => [string, string, string]; move: (x: number) => [string, string, string]; flask: (x: number) => [string, string, string]; kill: (n: number) => [string, string, string]; find: (x: number) => [string, string, string] },
  sets: 'Sets', setNote: 'Two pieces of the same set give you something extra.', noSets: 'You are wearing one of everything.', rules: 'What your gear can do', noRules: 'Epic and legendary pieces do things of their own. They are listed here once you wear one.',
  looks: 'Looks', helm: 'Show the helmet', dye: 'My cloth colour on everything', critBase: CRIT.base,

  // ---------- the cart. Hob has left a note
  stall: 'For sale', sack: 'Sealed sack', sackShort: 'One thing, unopened', noneSold: 'What you sell lies here for a while.', sackLine: 'One thing. He says he has not looked.', sold: 'Gone', theNote: 'A note, pinned to the box', box: 'Just sold', boxNote: 'You can have these back for the same money.', junk: (n: number, p: number) => (n ? `Sell junk (${n}) for ${pence(p)}` : 'No junk to sell'), poor: 'Not enough money', tomorrow: 'New things tomorrow.',
  notes: ['Gone to look at a mule. Prices are on the things. Money goes in the tin, and I know how much is in it.', 'Back soon. The mule was lame. I buy anything that is not nailed down.', 'If a man asks for me, I moved to the coast.', 'The sacks are sealed because I like surprises too. No returns on sacks.', 'Someone has been paying in buttons. I know it was you, Joan.', 'Still not back. Eat the cheese, it will not last.'],
  /** once he is walking next to you */ notesWith: ['Out walking with whoever is reading this. Money goes in the tin all the same.', 'These are my prices. If I gave myself something off, where would it end?', 'Hob, here is your fourpence. Now stop telling people about it. Ansel.', 'The cheese is gone. I was there when it happened.', 'If a man asks for me, I am still at the coast.'],
  file: { save: 'Save to a file', load: 'Load from a file', done: (n: string) => `${n} is back`, bad: 'That file has no character in it', full: 'There is no room for another character' },
};
export const armourKinds: Kind[] = ['helm', 'chest', 'hands', 'legs', 'boots'];
/** stats read as part of a sentence need no plus twice */
export const LOWER = new Set<StatId>(['ward', 'crit', 'critd', 'back', 'cool', 'move', 'rate', 'flask', 'kill', 'find', 'dash']);
