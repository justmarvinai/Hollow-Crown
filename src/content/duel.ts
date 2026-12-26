/** Turn-based duels in numbers: weapons, abilities, what gear means there, and the officers. How it plays is in sim/duel.ts, sim/reeve.ts and sim/huntmaster.ts, the words are in text/duel.ts */
import type { AbilityId } from './abilities';
import type { ArmId } from './arms';
import type { PowerId, TraitId } from './items';
import type { Cls } from './look';
import type { MateId, Trick } from './mates';

/** what a blow is made of */
export type Kind = 'slash' | 'pierce' | 'blunt' | 'fire' | 'frost' | 'light';
export const KINDS: Kind[] = ['slash', 'pierce', 'blunt', 'fire', 'frost', 'light'];
export type Skill = AbilityId | Trick;

/** the pool everybody shares; what one hundred of power is worth in health; seconds. */
export const DUEL = {
  resolve: { most: 10, first: 3 }, unit: 0.88,
  /** how heavy things are on the timeline. 100 = an ordinary turn */ weight: { strike: 100, guard: 62, flask: 74, row: 42, help: 90, hollow: 70, /** taking the mark off somebody, blowing the horn */ mark: 46, horn: 64 },
  /** share that gets through */ guard: 0.5, back: { taken: 0.75, dealt: 0.72 }, broken: 1.35, /** what somebody gets back when they are helped up, and what is left of that each time after */ up: 0.4, again: 0.7, crit: 1.5,
  /** a press counts this many seconds before (-) and after the blow. perfect and good are what it is worth */
  press: { shown: 0.66, good: 0.13, perfect: 0.06, late: 0.045, ours: [0.1, 0.2], held: 0.26, half: 0.5, parry: 0.1, sign: 0.75, /** somebody presses for you */ auto: [0.09, 0.7] },
  parry: { power: 45, push: 8 }, /** what a blow takes off the break bar for each hundred of power */ brk: { bar: 100, weak: 22, other: 5 },
  /** everybody's speed */ speed: { warden: 97, cantor: 100, reaver: 107, harrier: 105 } as Record<Cls, number>, mates: { hob: [98, 94], maud: [96, 92], perrin: [104, 101] } as Record<MateId, [number, number]>,
  /** companions compared with you: damage dealt, damage that reaches them, for each kind of job */ /** the same for you: what a class deals and takes on top of its gear */ hero: { warden: [1.1, 0.85], cantor: [1.24, 0.8], reaver: [1.12, 1], harrier: [0.84, 1.12] } as Record<Cls, [number, number]>, mate: { damage: [0.95, 0.85], tank: [0.52, 0.68], support: [0.48, 0.95] } as const,
  /** a tenth of your health in the flask's place: how many swallows there are */ flasks: 2,
} as const;

/** a weapon in a duel. power = how hard one Strike lands, weight = how long until the next turn, far = he stays where he is and shoots, long = reaches over the front row, moves = what a Strike looks like: moves of the same weapon, the last blow is the one you time */
export type ArmDuel = { kind: Kind; power: number; weight: number; far?: boolean; long?: boolean; moves: string[] };
export const ARM_DUEL: Record<ArmId, ArmDuel> = {
  shield: { kind: 'slash', power: 100, weight: 100, moves: ['chain1', 'chain2', 'chain4'] }, mace: { kind: 'blunt', power: 108, weight: 107, moves: ['mace1', 'mace3'] }, star: { kind: 'blunt', power: 110, weight: 109, moves: ['star2', 'star4'] }, hammers: { kind: 'blunt', power: 102, weight: 100, moves: ['ham1', 'ham2', 'ham4'] },
  great: { kind: 'slash', power: 122, weight: 119, moves: ['great1', 'great3'] }, staff: { kind: 'light', power: 94, weight: 98, far: true, moves: ['sing1', 'sing4'] }, pole: { kind: 'blunt', power: 98, weight: 96, long: true, moves: ['pole1', 'pole3', 'pole5'] }, tome: { kind: 'light', power: 96, weight: 99, far: true, moves: ['page1', 'page2', 'page4'] },
  crossbow: { kind: 'pierce', power: 112, weight: 113, far: true, moves: ['bolt1', 'bolt3'] }, short: { kind: 'pierce', power: 98, weight: 94, moves: ['short1', 'short2', 'short4'] }, knives: { kind: 'pierce', power: 90, weight: 85, moves: ['knife1', 'knife2', 'knife5', 'knife6'] }, axes: { kind: 'slash', power: 100, weight: 97, moves: ['axe1', 'axe2', 'axe5'] },
  greataxe: { kind: 'slash', power: 126, weight: 122, moves: ['fell1', 'fell3'] }, spear: { kind: 'pierce', power: 102, weight: 101, long: true, moves: ['spear1', 'spear2', 'spear4'] }, bows: { kind: 'pierce', power: 92, weight: 90, far: true, moves: ['shot1', 'shot2', 'shot3', 'shot5'] }, longbow: { kind: 'pierce', power: 114, weight: 114, far: true, moves: ['long1', 'long3'] },
  huntbow: { kind: 'pierce', power: 94, weight: 92, far: true, moves: ['hunt1', 'hunt2', 'hunt5'] }, javelins: { kind: 'pierce', power: 110, weight: 109, far: true, moves: ['jav1', 'jav3'] },
};

/** at: whom it is for. 'foe' = one of them, 'all' = everything that stands against you, 'us' = all of yours, 'friend' = one of yours, 'self'. power = one number for each beat you can time. n = how many of his turns (or of your own) it lasts, v = how much of it */
export type SkillDuel = { cost: number; at: 'foe' | 'all' | 'us' | 'friend' | 'self'; kind?: Kind; power?: number[]; weight?: number; push?: number; n?: number; v?: number; w?: number; /** takes all the Resolve there is, this much at least; power counts for each point */ spend?: number };
export const SKILL_DUEL: Record<Skill, SkillDuel> = {
  // ---- Warden
  rush: { cost: 2, at: 'foe', kind: 'blunt', power: [130], push: 25 }, hook: { cost: 2, at: 'foe', kind: 'pierce', power: [120], v: 2 }, lowwall: { cost: 1, at: 'us', kind: 'blunt', power: [], weight: 70, v: 0.4, w: 60 },
  banner: { cost: 2, at: 'us', n: 3, v: 0.3 }, dare: { cost: 1, at: 'self', n: 2, v: 0.35, weight: 70 }, oath: { cost: 2, at: 'self', n: 2, v: 0.5, weight: 80 },
  judgement: { cost: 3, spend: 3, at: 'all', kind: 'blunt', power: [90], weight: 130 }, gate: { cost: 3, at: 'us', v: 0.8, push: 15, weight: 110 }, last: { cost: 3, at: 'self', n: 2, v: 0.25, weight: 80 },
  // ---- Cantor
  bright: { cost: 1, at: 'all', kind: 'light', power: [80], v: 0.05 }, knell: { cost: 2, at: 'all', kind: 'frost', power: [70], push: 45 }, under: { cost: 3, at: 'foe', kind: 'light', power: [66, 66, 78], weight: 115 },
  refrain: { cost: 2, at: 'foe', v: 0.6 }, lullaby: { cost: 2, at: 'all', kind: 'frost', power: [40], push: 20 }, round: { cost: 2, at: 'self', n: 2, v: 0.6, weight: 60 },
  choir: { cost: 4, at: 'all', kind: 'light', power: [110], n: 3, v: 0.04, w: 0.5, weight: 120 }, requiem: { cost: 3, at: 'us', kind: 'light', power: [80], n: 2, v: 0.35, weight: 120 }, discord: { cost: 3, at: 'all', kind: 'light', power: [60], v: 0.5, weight: 110 },
  // ---- Reaver
  pull: { cost: 2, at: 'all', kind: 'slash', power: [105], v: 2 }, cut: { cost: 3, at: 'foe', kind: 'slash', power: [66, 66, 76], weight: 105 }, flense: { cost: 2, at: 'foe', kind: 'slash', power: [70, 70] },
  blood: { cost: 1, at: 'self', n: 3, v: 0.15, w: 0.25, weight: 60 }, feint: { cost: 1, at: 'self', weight: 55 }, trophy: { cost: 1, at: 'foe', n: 3, v: 0.2, w: 3, weight: 55 },
  headsman: { cost: 4, at: 'foe', kind: 'slash', power: [270], v: 0.5, w: 3, weight: 130 }, harvest: { cost: 3, at: 'all', kind: 'slash', power: [105], n: 3, weight: 110 }, swing: { cost: 4, at: 'all', kind: 'slash', power: [175], v: 0.15, weight: 130 },
  // ---- Harrier
  weather: { cost: 2, at: 'all', kind: 'pierce', power: [70], push: 7, n: 2, v: 26 }, nail: { cost: 2, at: 'foe', kind: 'pierce', power: [115], push: 10 }, lime: { cost: 2, at: 'all', kind: 'fire', power: [55], n: 3, v: 36, w: 0.25 },
  ground: { cost: 2, at: 'foe', kind: 'pierce', power: [65] }, wire: { cost: 1, at: 'self', kind: 'blunt', power: [], v: 65, w: 0.3, weight: 70 }, strawman: { cost: 2, at: 'us', weight: 80, kind: 'fire', power: [], v: 60 },
  yard: { cost: 3, spend: 3, at: 'foe', kind: 'pierce', power: [88], weight: 130 }, hawk: { cost: 3, at: 'foe', kind: 'slash', n: 3, v: 34, weight: 80 }, quiver: { cost: 3, at: 'self', n: 3, v: 0.5, weight: 50 },
  // ---- Hob
  chop: { cost: 3, at: 'foe', kind: 'slash', power: [145], n: 2, v: 0.25 }, holler: { cost: 2, at: 'self', n: 2, v: 0.25, weight: 70 }, crossed: { cost: 2, at: 'us', v: 0.32, weight: 65 },
  // ---- Maud
  tend: { cost: 3, at: 'friend', v: 0.38, w: 0.12 }, slap: { cost: 3, at: 'foe', kind: 'blunt', power: [90], push: 22 }, apron: { cost: 3, at: 'us', n: 2, v: 0.25 },
  // ---- Perrin
  drawn: { cost: 3, at: 'foe', kind: 'pierce', power: [165], push: 10, weight: 112 }, loop: { cost: 2, at: 'us', kind: 'blunt', power: [], v: 55, w: 26, weight: 66 }, pipe: { cost: 2, at: 'all', v: 0.3, push: 8, weight: 66 },
};
/** the moves only they have. All three always count in a duel, whichever job they have now; those of the job cost one less */
export const THREE: Record<MateId, [Trick, Trick, Trick]> = { hob: ['chop', 'holler', 'crossed'], maud: ['tend', 'slap', 'apron'], perrin: ['drawn', 'loop', 'pipe'] };

/** everything that can be on somebody for a while. own = counts down when they have had a turn, his = when he has, one = until it is used */
export const EFFECTS = {
  guard: ['own', 1], wall: ['own', 1], dare: ['one', 1], oath: ['his', 1], last: ['his', 1], blood: ['own', 1], feint: ['one', 1], sure: ['one', 1], round: ['one', 1], vow: ['his', 1], harvest: ['own', 1], quiver: ['own', 1], dodge: ['one', 1], cross: ['own', 1], tied: ['one', 0], flower: ['one', 0],
  banner: ['his', 1], apron: ['his', 1], choir: ['his', 1], gate: ['one', 1], straw: ['one', 1], wire: ['one', 1], loop: ['one', 1],
  trophy: ['his', 0], rain: ['his', 0], lime: ['his', 0], open: ['his', 0], nail: ['his', 0], hawk: ['his', 0], jar: ['one', 0], drowsy: ['one', 0], weak: ['one', 0], seat: ['one', 1],
} as const satisfies Record<string, readonly ['own' | 'his' | 'one', 0 | 1]>;
export type Effect = keyof typeof EFFECTS;

// ------------------------------------------------------------------ what gear, knacks and panes are worth
/** hit = Strike harder, art = abilities harder, less = shares of a blow kept out, crit = chance, quick = speed, start = Resolve at the start, brk = takes more off the break bar, push = a Strike sets him back, heal = what you give heals more, own = health at the start of every turn, flask = a swallow is worth more, guard = Guard keeps out more, open = the first Strike, low = below a third of his health, high = above two thirds, back = from the back row, save = once in a duel you stay up with 1, cheap = Resolve off one ability, more = one ability harder, parry = a parry strikes back harder, rise = whoever you help up gets more, all = everybody of yours takes less */
export type Gift = 'hit' | 'art' | 'less' | 'crit' | 'quick' | 'start' | 'brk' | 'push' | 'heal' | 'own' | 'flask' | 'guard' | 'open' | 'low' | 'high' | 'back' | 'save' | 'parry' | 'rise' | 'all';
export type Gifts = Partial<Record<Gift, number>> & { cheap?: Skill; more?: [Skill, number] };
export const POWER_DUEL: Record<PowerId, Gifts> = {
  ringing: { brk: 0.25 }, ram: { cheap: 'rush' }, standard: { more: ['banner', 0.35] }, verdict: { more: ['judgement', 0.25] }, sixth: { push: 5 }, encore: { cheap: 'refrain' }, skipping: { more: ['bright', 0.6] }, descant: { heal: 0.25 },
  banked: { less: 0.12 }, undertow: { more: ['pull', 0.5] }, twice: { more: ['headsman', 0.25] }, redder: { more: ['blood', 0.5] }, tenor: { push: 6 }, longer: { hit: 0.12 }, boy: { brk: 0.25 }, closing: { low: 0.3 }, manners: { guard: 0.3 }, forty: { art: 0.15 },
  rabbits: { crit: 12 }, after: { parry: 1 }, nobody: { quick: 0.08 }, timber: { low: 0.35 }, straight: { hit: 0.12 }, birds: { crit: 12 }, mile: { back: 0.2 }, pocketful: { hit: 0.12 }, posts: { push: 6 }, thumb: { crit: 14 }, april: { more: ['weather', 0.5] }, dog: { quick: 0.08 },
  bees: { all: 0.06 }, cooper: { start: 2 }, third: { quick: 0.06 }, stile: { less: 0.08 }, notyet: { save: 1 },
  room: { less: 0.1 }, bigger: { more: ['hook', 0.5] }, away: { quick: 0.08 }, lead: { hit: 0.12 }, harp: { more: ['wire', 0.6] }, heads: { more: ['headsman', 0.25] }, minutes: { cheap: 'lullaby' }, tiptoe: { open: 0.8 }, petals: { parry: 0.8 },
};
export const TRAIT_DUEL: Record<TraitId, Gifts> = {
  opener: { open: 0.5 }, finisher: { low: 0.2 }, steady: { less: 0.08 }, clear: { quick: 0.05 }, padded: { guard: 0.2 }, mending: { own: 0.03 }, busy: { start: 1 }, grip: { art: 0.1 }, rooted: { less: 0.08 }, stride: { quick: 0.05 }, spring: { parry: 0.6 }, slip: { less: 0.06 }, dregs: { flask: 0.3 }, crumbs: { start: 1 },
};
export const KNACK_DUEL: Record<string, Gifts> = {
  wide: { more: ['chop', 0.2] }, minds: { hit: 0.12 }, another: { cheap: 'chop' }, chorus: { crit: 12 }, louder: { more: ['holler', 0.3] }, grudge: { parry: 0.8 }, swallow: { own: 0.04 }, cart: { cheap: 'crossed' }, pockets: { start: 1 }, knees: { save: 1 }, debts: { low: 0.25 }, mule: { less: 0.1 },
  dose: { more: ['tend', 0.3] }, second: { cheap: 'tend' }, salts: { quick: 0.08 }, floor: { rise: 0.35 }, starch: { less: 0.1 }, lights: { more: ['slap', 0.4] }, ward: { more: ['apron', 0.3] }, bell: { cheap: 'slap' }, bottle: { flask: 0.3 }, quick: { quick: 0.06 }, linen: { own: 0.03 }, dregs: { rise: 0.2 },
  through: { more: ['drawn', 0.2] }, farther: { back: 0.15 }, telling: { brk: 0.2 }, next: { cheap: 'drawn' }, two: { more: ['loop', 0.5] }, barbs: { cheap: 'loop' }, carries: { cheap: 'pipe' }, ash: { save: 1 }, nimble: { less: 0.1 }, skins: { own: 0.03 }, hushed: { start: 1 }, locks: { crit: 12 },
};
/** a pane of an ability makes that ability this much stronger; every other pane is worth a little of everything; a keystone makes the abilities of its light cheaper by one */
export const PANE_DUEL = { up: 0.2, hit: 0.01, less: 0.005 };

// ------------------------------------------------------------------ officers
export type OfficerId = 'reeve' | 'huntmaster'; export const OFFICER_IDS: OfficerId[] = ['reeve', 'huntmaster'];
/** he is never below this level, however early you come */
export const OFFICER_LVL: Record<OfficerId, number> = { reeve: 6, huntmaster: 11 };
/** hits = seconds at which its blows land; dur = how long the picture lasts; on = whom: one of you, the front row, everybody, nobody. step = how far he walks up to them */
export type BossMove = { on: 'one' | 'row' | 'all' | 'none'; dmg: number[]; hits: number[]; dur: number; /** can't be parried and keeps most of its weight */ sign?: boolean; /** from where he stands */ still?: boolean; weight?: number };
export type ReeveMove = 'reap' | 'drop' | 'bind' | 'load' | 'thresh' | 'rope' | 'call' | 'wort' | 'twice' | 'last';
export const REEVE = {
  /** health at level 1 for one, two, three and four of you; how much longer than an ordinary turn his are */ hp: [2000, 2750, 3700, 4700], /** and how hard he hits then */ hard: [0.84, 1.1, 1.18, 1.28], /** the fewer stand in front, the harder it hits each of them. 0 = not at all, 1 = all of you together always take the same */ thin: 1, /** when he picks somebody, whoever stands at the back counts this many times */ over: 2, weight: [138, 104, 82, 66], speed: 100, quick: 1.12,
  /** the shares of health at which a phase ends */ at: [0.66, 0.33], weak: [['slash', 'fire'], ['blunt', 'pierce'], ['light', 'pierce']] as [Kind, Kind][],
  /** what the straw lets through of anything else */ straw: 0.6, /** each sheaf on the maul makes his blows this much harder; this many at most */ load: 0.1, most: 6, /** sheaves left standing by one mowing */ sheaves: [2, 2, 3, 3],
  /** what happens in which order. The last one starts over */ order: [['reap', 'drop', 'bind', 'load'], ['thresh', 'rope', 'call', 'load'], ['wort', 'twice', 'reap', 'last']] as ReeveMove[][],
  moves: {
    reap: { on: 'row', dmg: [58], hits: [0.98], dur: 1.9 }, drop: { on: 'one', dmg: [92], hits: [1.06], dur: 1.95 }, bind: { on: 'none', dmg: [], hits: [1.2], dur: 2.3, still: true, weight: 0.8 }, load: { on: 'row', dmg: [66], hits: [1.9], dur: 3.1, sign: true, weight: 1.15 },
    thresh: { on: 'row', dmg: [21, 21, 21, 21, 28], hits: [0.82, 1.24, 1.66, 2.08, 2.66], dur: 3.5 }, rope: { on: 'one', dmg: [30], hits: [0.96], dur: 1.8, still: true, weight: 0.75 }, call: { on: 'none', dmg: [], hits: [0.9], dur: 1.9, still: true, weight: 0.6 },
    wort: { on: 'all', dmg: [42], hits: [1.14], dur: 2.1, still: true }, twice: { on: 'row', dmg: [50, 62], hits: [0.86, 1.7], dur: 2.6 }, last: { on: 'one', dmg: [205], hits: [2.1], dur: 3.3, sign: true, weight: 1.2 },
  } as Record<ReeveMove, BossMove>,
  /** what a sheaf adds to the Whole Load on top of the tenth it is worth anyway */ whole: 30,
  /** harvesters in the second phase, by how many you are; their health; what one of them adds */ hands: [1, 2, 2, 3], hand: 105, /** and how often they come */ handWeight: 170,
  /** flowers until somebody goes hollow, and what they carry over to him then */ flowers: 3, carry: 2,
  scenes: { enter: 7.4, mow: 3.4, wort: 4.6, fall: 6.2 },
} as const;
export type HuntMove = 'shaft' | 'slip' | 'volley' | 'clean' | 'thrust' | 'net' | 'climb' | 'above' | 'sweep' | 'pair' | 'twenty' | 'listen' | 'second';
/** the Huntmaster picks one of you out, and most of what he does is for that one. mark = he hits whoever he has picked out */
export const HUNT = {
  hp: [2150, 2950, 3950, 5050], hard: [0.92, 1.5, 1.72, 1.95], weight: [136, 102, 81, 65], speed: 104, quick: 1.14, at: [0.68, 0.34], weak: [['pierce', 'blunt'], ['slash', 'frost'], ['light', 'pierce']] as [Kind, Kind][],
  order: [['shaft', 'slip', 'volley', 'clean'], ['thrust', 'net', 'climb', 'above', 'sweep'], ['pair', 'volley', 'shaft', 'twenty']] as HuntMove[][],
  moves: {
    shaft: { on: 'one', dmg: [82], hits: [1.02], dur: 1.75, still: true }, slip: { on: 'none', dmg: [], hits: [0.62], dur: 1.9, still: true, weight: 0.7 }, volley: { on: 'all', dmg: [47], hits: [1.6], dur: 2.3, still: true }, clean: { on: 'one', dmg: [150], hits: [1.9], dur: 2.7, still: true, sign: true, weight: 1.15 },
    thrust: { on: 'one', dmg: [44, 58], hits: [0.62, 1.3], dur: 2.1 }, net: { on: 'one', dmg: [28], hits: [0.96], dur: 1.8, still: true, weight: 0.75 }, climb: { on: 'none', dmg: [], hits: [1.0], dur: 1.9, still: true, weight: 0.7 }, above: { on: 'one', dmg: [172], hits: [1.7], dur: 2.6, still: true, sign: true, weight: 1.1 }, sweep: { on: 'row', dmg: [60], hits: [0.9], dur: 1.8 },
    pair: { on: 'one', dmg: [50, 58], hits: [1.02, 1.72], dur: 2.5, still: true }, twenty: { on: 'one', dmg: [225], hits: [2.0], dur: 3.0, still: true, sign: true, weight: 1.2 }, listen: { on: 'none', dmg: [], hits: [0.9], dur: 2.0, still: true, weight: 0.8 },
    /* no turn of his own: for whoever bends down to somebody he has brought down */ second: { on: 'one', dmg: [68], hits: [1.0], dur: 1.5, still: true },
  } as Record<HuntMove, BossMove>,
  /** meant for whoever he has picked out. The net goes to one of the others */ mark: new Set<HuntMove>(['shaft', 'clean', 'thrust', 'above', 'pair', 'twenty']),
  /** guarding is worth this share of what it usually is for the one he has picked out; Resolve for every blow they turn aside in time */ guard: 0.5, dodge: 1,
  /** what is left of the clean shot when he has to turn to somebody else */ turned: 0.5,
  /** how many he counts each time, and how often he has to be confused before he loses it */ count: 5, lose: 3,
  /** hounds by how many you are, their health, what one bite does */ hounds: [1, 2, 2, 3], hound: 92, bite: 25, houndWeight: 165,
  /** what a sword or an axe does to somebody up in a tree, what falling out of it takes off the bar */ high: 0.4, fall: 26,
  /** abilities that need him within arm's length */ short: new Set<Skill>(['rush', 'cut', 'headsman', 'chop', 'slap']),
  scenes: { enter: 7.6, foot: 3.6, count: 5.0, fall: 7.2 },
} as const;
/** what the officers leave behind */
export const PRIZE: Record<OfficerId, { xp: number; coins: number; again: { xp: number; coins: number; epic: number } }> = { reeve: { xp: 620, coins: 90, again: { xp: 140, coins: 25, epic: 0.35 } }, huntmaster: { xp: 980, coins: 130, again: { xp: 210, coins: 35, epic: 0.35 } } };
