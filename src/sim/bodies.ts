/** The people in a fight, as the rules see them, and everything the rules tell the rest of the game. */
import type { Cls } from '../content/look';
import { firstKeys, type AbilityId } from '../content/abilities';
import { ARMS, type Arm, type ArmId } from '../content/arms';
import { FOES, HEROES, type Habit, type FoeAttack, type FoeDef, type FoeKind, type Force, type Hit, type HeroStats } from '../content/moves';
import type { HomeId } from '../content/packs';
import type { Doing, FindId, FolkId, QuestId } from '../content/town';
import type { LandId, PlaceId } from './land';
import type { MateId, Stance, Trick } from '../content/mates';
import type { Step } from './story';
import type { OfficerId } from '../content/duel';
import type { Keys } from './growth';
import type { DishId, FishId, MatId, TradeId } from '../content/trades';
import type { NookKind } from '../content/wild';
import type { ThingKind } from './land';
import type { Can, LineStep } from './wild';
import { armOf, might, starter, type Item, type Might } from './gear';

export type Key = 'q' | 'e' | 'r' | 'flask' | 'dash' | 'heavy' | 'eat';
export type Input = { mx: number; mz: number; ax: number; az: number; light: boolean; heavy: boolean; press: Partial<Record<'light' | 'heavy' | 'dash' | 'q' | 'e' | 'r' | 'flask' | 'use' | 'eat', boolean>>; /** ability keys that are still down */ held?: Partial<Record<'q' | 'e' | 'r' | 'use', boolean>> };
export type Fall = { push: [number, number, number]; height: number; spin: number; id: number };
export type Ev =
  | { t: 'swing'; move: string; charge: number } | { t: 'hit'; id: number; x: number; z: number; dx: number; dz: number; force: Force; dmg: number; back: boolean; crit?: boolean; move: string; kill: boolean; order: number; side: number; /** one of your companions did it */ by?: number } | { t: 'land'; move: string; x: number; z: number; charge: number; part: number }
  | { t: 'hurt'; dmg: number; dx: number; dz: number; heavy: boolean } | { t: 'block'; dx: number; dz: number; perfect: boolean; x: number; z: number } | { t: 'dash'; x: number; z: number; dx: number; dz: number; cut: boolean } | { t: 'slam'; id: number; x: number; z: number } | { t: 'tele'; id: number; attack: string; kind: FoeKind } | { t: 'foeSwing'; id: number; attack: string; x: number; z: number; hit: boolean }
  | { t: 'notice'; id: number; first: boolean } | { t: 'charged' } | { t: 'dead' } | { t: 'rise' } | { t: 'burst'; id: number; x: number; z: number; dx: number; dz: number; big: boolean } | { t: 'denied'; key: Key } | { t: 'heal'; n: number } | { t: 'rush' } | { t: 'banner'; x: number; z: number }
  // Cantor
  | { t: 'note'; id: number; x: number; z: number; dx: number; dz: number; pitch: number } | { t: 'rest'; id: number; x: number; z: number; pitch: number } | { t: 'ring'; x: number; z: number; r: number; pitch: number; full: boolean; of: number; wide: number } | { t: 'fade'; x: number; z: number } | { t: 'bounce'; x: number; z: number; n: number } | { t: 'choir'; on: boolean }
  // any weapon: something flew, something burst, a held heavy keeps going, a whole load shook the ground, somebody stepped round somebody
  | { t: 'shot'; id: number; kind: ShotKind; x: number; z: number; dx: number; dz: number; hand: 'L' | 'R' } | { t: 'stuck'; kind: ShotKind; x: number; z: number; dx: number; dz: number; foe: boolean } | { t: 'blast'; what: BlastKind; x: number; z: number; r: number } | { t: 'loop'; move: string; on: boolean } | { t: 'shock'; x: number; z: number; r: number } | { t: 'slip'; x: number; z: number; tx: number; tz: number } | { t: 'aside'; x: number; z: number; dx: number; dz: number }
  // abilities
  | { t: 'cast'; what: AbilityId; x: number; z: number; r: number } | { t: 'over'; what: AbilityId } | { t: 'hooked'; id: number; x: number; z: number; big: boolean } | { t: 'gate'; on: boolean; x: number; z: number; a: number } | { t: 'wave'; x: number; z: number; r: number; time: number } | { t: 'cutdash'; x: number; z: number; tx: number; tz: number; n: number } | { t: 'marked'; id: number } | { t: 'missed'; x: number; z: number } | { t: 'asleep'; id: number } | { t: 'mad'; id: number } | { t: 'back'; x: number; z: number } | { t: 'crackline'; x: number; z: number; a: number; len: number } | { t: 'spark'; x: number; z: number } | { t: 'overheal' }
  // getting better at it
  | { t: 'loan'; on: boolean } | { t: 'rack' } | { t: 'xp'; n: number } | { t: 'level'; lvl: number; n: number }
  // Reaver
  | { t: 'pull' } | { t: 'blood'; on: boolean } | { t: 'leap'; x: number; z: number; tx: number; tz: number } | { t: 'again'; key: 'q' | 'e' | 'r' }
  // Harrier: a clean shot, one more arrow on the string, a leap, a wire, somebody in it, a cloud of lime, an arrow through a coat, the hawk on its way down, the straw man getting hit
  | { t: 'clean'; beat: boolean } | { t: 'nock'; n: number } | { t: 'back2'; x: number; z: number; dx: number; dz: number } | { t: 'wire'; id: number; on: boolean; x: number; z: number; a: number; half: number } | { t: 'trip'; id: number; x: number; z: number } | { t: 'cloud'; id: number; x: number; z: number; r: number; time: number } | { t: 'pinned'; id: number; x: number; z: number; secs: number } | { t: 'stoop'; id: number; x: number; z: number; a: number; n: number } | { t: 'poke'; x: number; z: number }
  // what your gear does by itself
  | { t: 'dodge'; x: number; z: number } | { t: 'toll'; x: number; z: number; r: number } | { t: 'notyet'; x: number; z: number } | { t: 'petals'; x: number; z: number; r: number }
  // things to find
  | { t: 'morning'; s: 'wave' | 'won' | 'leaves' | 'gone' | 'edge' | 'over' | 'again'; n: number } | { t: 'drop'; id: number; x: number; z: number; /** -1 = coins */ rare: number } | { t: 'took'; id: number; x: number; z: number; item: Item | null; coins: number } | { t: 'chest'; id: PlaceId; x: number; z: number } | { t: 'full' } | { t: 'watched' } | /** nothing to rest for: straight to what Hob left */ { t: 'shop' }
  // other regions and the people in them. way = you are walking out through here, arrive = you are there
  | { t: 'way'; to: LandId; at: string } | { /** somebody is about to jump down from a tree, so high up, and has */ t: 'hopping'; x: number; z: number; up: number } | { t: 'hopped'; x: number; z: number } | { t: 'arrive'; id: LandId } | { t: 'talk'; who: FolkId } | { t: 'use'; what: 'board' | 'stash' } | { t: 'find'; quest: QuestId; what: FindId; x: number; z: number } | { t: 'quest'; step: Step } | { t: 'paid'; quest: QuestId | 'board'; coins: number; xp: number; item: Item | null } | { t: 'open'; what: string } | { t: 'bed' } | { /** you stand where an officer can be found, or somebody wants to hear about it */ t: 'lair'; id: OfficerId; told: boolean } | { /** an officer is down */ t: 'beat'; id: OfficerId; told: boolean }
  // the trades, and everything that answers when you touch it. timed = pressed at the right moment, cannot = no tool for it, or not good enough yet
  | { t: 'stroke'; k: 'mine' | 'wood' | 'herb'; id: string; x: number; z: number; clean: boolean; last: boolean; late: boolean } | { t: 'timed'; x: number; z: number } | { t: 'gather'; mat: MatId; n: number; x: number; z: number; first: boolean } | { t: 'trade'; trade: TradeId; lvl: number } | { t: 'cannot'; why: Can; id: string } | { t: 'line'; s: LineStep; x: number; z: number; fish?: FishId | 'chest'; mm?: number; best?: boolean }
  | { /** the next piece of the trail has been read. n of how many */ t: 'sign'; k: string; n: number; of: number; kind: 'boar' | 'stag' | 'hound'; name: string; x: number; z: number } | { t: 'trophy'; kind: 'boar' | 'stag' | 'hound'; first: boolean; x: number; z: number } | { /** somebody is after you */ t: 'horn'; s: 'horn' | 'run' | 'bay' | 'wave' | 'won' | 'lost'; x: number; z: number }
  | { /** what = what came of it */ t: 'nook'; k: NookKind; id: string; x: number; z: number; what: string } | { t: 'apple'; x: number; z: number; eaten: boolean } | { t: 'litter'; kind: 'crate' | 'pot' | 'sack'; x: number; z: number } | { /** n = which wave, 0 = all of them are down */ t: 'tolled'; n: number; of: number; x: number; z: number } | { t: 'goose'; s: 'run' | 'got' | 'away'; x: number; z: number } | { t: 'ate'; dish: DishId } | { t: 'worn' }
  // whoever came along
  | { t: 'mateMove'; id: number; move: string; x: number; z: number } | { t: 'mateLand'; id: number; move: string; x: number; z: number; face: number } | { /** an arrow of theirs is on its way: shot = which one */ t: 'mateShot'; id: number; shot: number; kind: ShotKind; move: string; x: number; z: number; dx: number; dz: number } | { t: 'mateHop'; id: number; x: number; z: number; dx: number; dz: number } | { t: 'mateCast'; id: number; what: Trick | 'bell' | 'floor' | 'ash'; x: number; z: number; r: number; to?: number; tx?: number; tz?: number } | { t: 'mateHurt'; id: number; x: number; z: number; dx: number; dz: number; heavy: boolean; held: boolean; dmg: number }
  | { t: 'mateDown'; id: number; who: MateId; x: number; z: number } | { t: 'mateUp'; id: number; who: MateId; by: 'hero' | 'mate' | 'self'; x: number; z: number } | { t: 'joined'; who: MateId } | { t: 'known'; kind: FoeKind; what: 'helps' | 'well' } | { t: 'company'; who: MateId; on: boolean } | { t: 'order'; who: MateId[]; k: 'foe' | 'place' | Stance; id: number; x: number; z: number } | { t: 'say'; who: MateId; k: string }
  // the Upper Fields and what is under them: a sack bursts, a stone rolls, a row comes running, something digs, a door opens
  | { t: 'puff'; x: number; z: number; r: number } | { t: 'soak'; id: number; x: number; z: number; what: 'sack' | 'men' } | { t: 'mill'; id: number; s: 'go' | 'wall' | 'hit' | 'turn' | 'stop' | 'up'; x: number; z: number; v: number } | { t: 'row'; ids: number[]; go: boolean; x: number; z: number; a: number } | { t: 'charge'; id: number; s: 'go' | 'pillar' | 'wall' | 'end'; x: number; z: number } | { t: 'dig'; id: number; s: 'in' | 'up' | 'out'; x: number; z: number } | { t: 'onback'; id: number }
  // the wood: snares, logs, crownwort, fire and light; a clapper, a bellow, somebody who is gone and back
  | { t: 'snare'; s: 'set' | 'shut'; id: number; x: number; z: number; /** 0 = you, -1 = nobody */ who?: number } | { t: 'caught'; id: number; x: number; z: number } | { t: 'netted'; id: number; x: number; z: number } | { t: 'logs'; id: number; s: 'go' | 'stop'; x: number; z: number; a: number } | { t: 'bloom'; id: number; s: 'grow' | 'burst'; x: number; z: number; r: number; wait: number } | { t: 'burn'; on: boolean } | { t: 'glare'; on: boolean } | { t: 'clap'; id: number; x: number; z: number } | { t: 'bellow'; id: number; x: number; z: number } | { t: 'hide'; id: number; s: 'in' | 'out'; x: number; z: number } | { t: 'free' }
  | { t: 'deed'; id: string; x: number; z: number } | { t: 'wagon'; s: 'go' | 'halt' | 'won' | 'taken' | 'in'; x: number; z: number } | { t: 'runner'; who: FolkId; s: 'free' | 'go'; x: number; z: number } | { t: 'jump'; id: number } | { t: 'home'; id: HomeId }
  // the field
  | { t: 'pack'; id: string; state: 'fight' | 'done' | 'home' } | { t: 'cleared'; day: number } | { t: 'day'; n: number } | { t: 'dawn' } | { t: 'place'; id: PlaceId; first: boolean } | { t: 'camp'; id: HomeId } | { t: 'elite'; id: number; on: boolean } | { t: 'dizzy'; id: number; broken: boolean } | { t: 'call'; id: number } | { t: 'come'; id: number; x: number; z: number }
  | { t: 'throw'; id: number; x: number; z: number } | { t: 'return'; x: number; z: number } | { t: 'crack'; x: number; z: number; dx: number; dz: number } | { t: 'bind'; id: number; x: number; z: number } | { t: 'bound'; id: number; x: number; z: number } | { t: 'kick'; id: number; x: number; z: number; v: number } | { t: 'smash'; id: number; x: number; z: number } | { t: 'hive'; id: number; x: number; z: number } | { t: 'sting'; x: number; z: number };

export class Body {
  x = 0; z = 0; vx = 0; vz = 0; kx = 0; kz = 0; face = 0; hp = 1; max = 1; move: string | null = null; mt = 0; seq = 0; stop = 0; r = 0.4; fall: Fall | null = null; px = 0; pz = 0; pf = 0; pt = 0;
  constructor(public id: number) {}
  begin(m: string | null) { this.move = m; this.mt = 0; this.pt = 0; this.seq++; }
  keep() { this.px = this.x; this.pz = this.z; this.pf = this.face; this.pt = this.mt; }
}
export class Hero extends Body {
  /** what this hero can do right now, gear included */ st: HeroStats; m: Might; /** the weapon type in hand */ arm: Arm; armId: ArmId; /** which ability is on which key */ keys: Keys; /** Guard, Momentum or Aim, 0 to 100. Cantors use the notes lying about instead */ power = 0; /** how high it can go */ limit = 100; dashes = 2; refill = 0; safe = 0; charge = 0; braceT = 0; flasks = 3; flaskPart = 0; heal = 0; cd = { q: 0, e: 0, r: 0 }; chain = 0; chainT = 9; aimT = 9; aim = 0; slide = 0; dir: [number, number] = [0, 1]; done = new Set<number>(); landed = 0; fired = 0; cast = false; /** this move has already left or played its notes */ rung = false; dead = false; deadT = 0; full = false; lastHit = 9; /** speed of the current move, and before anything speeds it up */ rate = 1; base = 1; cdFull = { q: 1, e: 1, r: 1 }; /** seconds of being quick after a kill, since the last three-person swing, until a second blow falls */ quick = 0; busyT = 0; second = 0; /** time left in which a blow counts as coming out of a dash */ sprung = 0; slipped = false; spared = false;
  /** a held heavy: how long it has been going, until it strikes again, was the button let go before it began */ loopT = 0; loopHit = 0; released = false; /** time in an ability that runs by its own clock */ ownT = 0; ownHit = 0;
  choir = 0; choirT = 0; lastChord = 0; pitch = 0; blood = 0; streak = 9; cut = false; goal: [number, number] = [0, 0]; from: [number, number] = [0, 0]; /** who the goal belongs to */ goalId = 0;
  /** abilities that last: seconds left */ oath = 0; owed = 0; last = 0; lastSum = 0; round = 0; vow = 0; feint = 0; sure = 0; harvest = 0; harvestSum = 0; dare = 0; cuts = 0; cutT = 0; mark = 0; markT = 0; markHp = 0;
  /** Harrier: seconds since the string was fully drawn, whether this shot is a clean one, arrows on the string, whether what is hitting right now can't help being critical, arrows since the last special one; seconds left of the hawk, until it comes down again and how often it has; of the emptied quiver; of the second leap */ fullT = 0; clean = false; nocked = 0; sharp = false; count8 = 0; hawk = 0; hawkT = 0; hawkN = 0; quiver = 0; stepT = 0;
  /** panes: blows stopped lately, a second skin on top of your health, the one you keep hitting, time since something may happen again */ iron = 0; ironT = 0; skin = 0; /** health won back that has not hurt anybody yet */ balm = 0; /** this blow has more in it than usual */ mighty = false; /** the next heavy is loaded before it starts */ primed = false; sameId = 0; same = 0; still = 0; /** seconds until each of these may happen again */ rest: Record<string, number> = {}; /** seconds since the last dash ended */ land = 9; /** leaning on something solid */ wall = false; /** quicker for a while: somebody held something under your nose */ brisk = 0; /** seconds left of being on fire, of seeing nothing but white, of standing in a snare */ burn = 0; glare = 0; snared = 0;
  constructor(id: number, public cls: Cls) { super(id); this.st = HEROES[cls]; const w = starter(cls); this.m = might(cls, w); this.armId = armOf(w); this.arm = ARMS[this.armId]; this.keys = firstKeys(cls); this.hp = this.max = this.st.hp; this.r = this.st.r; this.dashes = this.st.dash.charges; this.flasks = this.st.flask.charges; }
  has(p: string) { return this.m.panes.has(p); }
  /** nothing that lasted lasts any longer */
  calm() { this.choir = this.blood = this.oath = this.owed = this.last = this.round = this.vow = this.feint = this.sure = this.harvest = this.dare = this.cuts = this.cutT = this.mark = this.skin = this.hawk = this.quiver = this.stepT = 0; }
}
/** a straw man with somebody's coat on. mt = how long it has stood */
export class Decoy extends Body { /** 1 just after a blow, then less and less */ shaken = 0; constructor(id: number, public time: number) { super(id); this.r = 0.34; } }
/** somebody who lives in town. They stand where story.ts says and look at you when you come close */
export class Villager { /** how far above the ground they sit */ up = 0; /** on the way down from there: seconds since they let go, and from where */ hop: { t: number; x: number; z: number; up: number } | null = null; pup = 0; /** seconds they have been looking whether it is safe down there */ due = 0; px = 0; pz = 0; pf = 0; /** 0 = busy, 1 = looking at you */ heed = 0; ph = 0; bark = 4; /** which line comes next */ said = 0; constructor(public who: FolkId, public x: number, public z: number, public home: number, public face: number, public doing: Doing, public passing: boolean) { this.keep(); } keep() { this.px = this.x; this.pz = this.z; this.pf = this.face; this.ph = this.heed; this.pup = this.up; } }
export type FoeState = 'march' | 'fetch' | 'work' | 'notice' | 'stalk' | 'press' | 'attack' | 'stagger' | 'down' | 'rise' | 'dizzy' | 'sleep' | 'home' | 'dead';
export class Foe extends Body {
  state: FoeState = 'work'; st = 0; poise = 0; poiseT = 0; token = false; rest = 0; slot = 0; atk: FoeAttack | null = null; atkName = ''; hitDone = false; def: FoeDef; delay = 0; carried = false; gone = false; big = false; hx = 0; hz = 0; hf = 0; wob = 0; pack = ''; flee = 0; tired = 0; spins = 0; target = 0; calls = 0; count = 0; stuck = 0; veer = 0; pulled = false; /** called or tied back together: has nothing on them */ poor = false; lvl = 1; /** made of straw and only here to be hit */ straw = false; /** what is left of the sack in front, 0 = none */ sack = 0; /** a pole with clothes on it, and nobody in them */ mock = false; /** goes by a name of their own: which one, and what they are like */ named = ''; habits: Habit[] = []; /** walks to and fro between these while nobody bothers them */ beat: [number, number][] = []; step = 0; /** running in a row: from where, to where, and how far they have got */ march: March | null = null; /** under the ground */ under = false; /** the Miller has nothing in his hands */ bare = false; /** pulls the wagon, or walks beside it */ wagon = false; /** whom this one charge has already hit */ bites = new Set<number>();
  /** seconds left of being slow, and how slow; of taking more, and how much more; held in place; out of their mind; provoked */ slow = 0; slowBy = 0; open = 0; openBy = 0; held = 0; mad = 0; dared = 0; /** drawn along on a chain */ tow = 0; /** thrown, and may knock others over */ flung = 0;
  /** which companion they are after (0 = you), when they think about it again, who hurt them last, who shouted at them, how much weaker their blows are */ prey = 0; eye = 0; sore = 0; soreT = 0; grudge = 0; grudgeT = 0; weak = 0; weakBy = 0; /** seconds left of taking a straw man for you, and since a wire */ fooled = 0; tripped = 0; /** arrows sticking in them while the Harrier empties the quiver */ quills = 0; /** hit once in their sleep and still asleep */ snore = false;
  /** in the middle of a jump: how high, 0 to 1; from where, to where */ air = 0; ox = 0; oz = 0; lx = 0; lz = 0; /** seconds left of being driven on by a clapper, and until the next snare */ spur = 0; trapT = 1.5; /** seconds left of standing firm, for the big ones */ firm = 0;
  /** something has stood between them and whoever they are after for so many seconds; the corners on the way round it, and when they look again */ hid = 0; way: [number, number][] = []; wayT = 0;
  constructor(id: number, public kind: FoeKind) { super(id); this.def = FOES[kind]; this.hp = this.max = this.def.hp; this.poise = this.def.poise; this.r = this.def.r; }
  get alive() { return this.state !== 'dead'; }
  get awake() { return this.alive && !this.straw && !this.mock && this.state !== 'work' && this.state !== 'home'; }
}
/** one of a row with their spears down: where they start, which way, seconds until they go */
export type March = { x: number; z: number; a: number; wait: number; gone: number; hits: Set<number> };
/** the millstone, on its own */
export type Stone = { id: number; x: number; z: number; px: number; pz: number; vx: number; vz: number; roll: number; t: number; left: number; by: number; mine: boolean; hits: Set<number>; still: boolean };
/** the wagon with the tithe on its way up the road */
export type Wagon = { x: number; z: number; px: number; pz: number; face: number; pf: number; roll: number; at: number; state: 'go' | 'halt' | 'won' | 'taken' | 'in'; t: number };
/** what can be in the air */
export type ShotKind = 'note' | 'bright' | 'stone' | 'bolt' | 'arrow' | 'javelin' | 'rune' | 'page' | 'blade' | 'hook' | /** what the others shoot */ 'shaft' | 'pitch' | 'net';
export type BlastKind = 'rune' | 'page' | 'boil' | 'chaff' | 'topple' | 'straw' | 'javelin';
/** in the air. hit = what it does, move = the move it came from, leaves = a Cantor's note falls out of it, burst = metres around where it ends, back = on its way home, flown = metres so far, sure = can't help being critical, pin = seconds it nails somebody down for */
export type Shot = { id: number; kind: ShotKind; x: number; z: number; px: number; pz: number; vx: number; vz: number; t: number; life: number; mine: boolean; by: number; dmg: number; hits: Set<number>; left: number; aim: number; pitch: number; hit?: Hit; move?: string; pierce?: boolean; leaves?: boolean; burst?: number; home?: boolean; back?: boolean; hang?: number; wide?: number; flown: number; sure?: boolean; pin?: number; /** metres above the height at which arrows usually fly, and how fast that grows */ up?: number; rise?: number };
/** a wall that stands for a while: middle, direction it faces, half width, half depth */
export type Wall = { x: number; z: number; a: number; w: number; d: number; t: number; max: number };
/** something widening from a point: strikes everyone once as it passes */
export type Wave = { x: number; z: number; r: number; t: number; time: number; wait: number; hits: Set<number> };
/** arrows coming down, a cloud of lime, a wire between two pegs */
export type Rain = { id: number; x: number; z: number; t: number; wait: number; r: number; time: number; next: number };
export type Cloud = { id: number; x: number; z: number; t: number; r: number; time: number; next: number };
export type Wire = { id: number; x: number; z: number; a: number; half: number; t: number; time: number; trips: number; hits: Set<number> };
export type Sleepy = { x: number; z: number; t: number; r: number };
export type Note = { id: number; x: number; z: number; t: number; pitch: number };
/** a barrel, a hive */
export type Thing = { id: number; kind: ThingKind; x: number; z: number; px: number; pz: number; vx: number; vz: number; face: number; roll: number; state: 'rest' | 'gone'; hits: Set<number>; left: number; mine: boolean; hx: number; hz: number };
export type Swarm = { id: number; x: number; z: number; px: number; pz: number; t: number; next: number; /** they belong to somebody, and only go for you and yours */ foe?: number };
export type Remains = { x: number; z: number; t: number; kind: FoeKind; pack: string; id: number; hx: number; hz: number; hf: number; lvl: number };
export type Pack = { id: string; x: number; z: number; state: 'idle' | 'fight' | 'done'; away: number; /** comes and goes by itself: the wagon, somebody with a name */ extra?: boolean };
