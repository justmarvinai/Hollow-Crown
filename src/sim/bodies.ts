/** The people in a fight, as the rules see them, and everything the rules tell the rest of the game. */
import type { Cls } from '../content/look';
import { FOES, HEROES, type FoeAttack, type FoeDef, type FoeKind, type Force, type HeroStats } from '../content/moves';
import type { PlaceId } from './field';
import { might, starter, type Item, type Might } from './gear';

export type Key = 'q' | 'e' | 'r' | 'flask' | 'dash' | 'heavy';
export type Input = { mx: number; mz: number; ax: number; az: number; light: boolean; heavy: boolean; press: Partial<Record<'light' | 'heavy' | 'dash' | 'q' | 'e' | 'r' | 'flask' | 'use', boolean>> };
export type Fall = { push: [number, number, number]; height: number; spin: number; id: number };
export type Ev =
  | { t: 'swing'; move: string; charge: number } | { t: 'hit'; id: number; x: number; z: number; dx: number; dz: number; force: Force; dmg: number; back: boolean; crit?: boolean; move: string; kill: boolean; order: number; side: number } | { t: 'land'; move: string; x: number; z: number; charge: number; part: number }
  | { t: 'hurt'; dmg: number; dx: number; dz: number; heavy: boolean } | { t: 'block'; dx: number; dz: number; perfect: boolean; x: number; z: number } | { t: 'dash'; x: number; z: number; dx: number; dz: number; cut: boolean } | { t: 'slam'; id: number; x: number; z: number } | { t: 'tele'; id: number; attack: string; kind: FoeKind } | { t: 'foeSwing'; id: number; attack: string; x: number; z: number; hit: boolean }
  | { t: 'notice'; id: number; first: boolean } | { t: 'charged' } | { t: 'dead' } | { t: 'rise' } | { t: 'burst'; id: number; x: number; z: number; dx: number; dz: number; big: boolean } | { t: 'denied'; key: Key } | { t: 'heal'; n: number } | { t: 'rush' } | { t: 'banner'; x: number; z: number }
  // Cantor
  | { t: 'note'; id: number; x: number; z: number; dx: number; dz: number; pitch: number } | { t: 'rest'; id: number; x: number; z: number; pitch: number } | { t: 'ring'; x: number; z: number; r: number; pitch: number; full: boolean; of: number; wide: number } | { t: 'fade'; x: number; z: number } | { t: 'bounce'; x: number; z: number; n: number } | { t: 'choir'; on: boolean }
  // Reaver
  | { t: 'spin'; on: boolean } | { t: 'pull' } | { t: 'blood'; on: boolean } | { t: 'leap'; x: number; z: number; tx: number; tz: number } | { t: 'again'; key: 'q' | 'e' | 'r' }
  // what your gear does by itself
  | { t: 'dodge'; x: number; z: number } | { t: 'toll'; x: number; z: number; r: number } | { t: 'notyet'; x: number; z: number }
  // things to find
  | { t: 'drop'; id: number; x: number; z: number; /** -1 = coins */ rare: number } | { t: 'took'; id: number; x: number; z: number; item: Item | null; coins: number } | { t: 'chest'; id: PlaceId; x: number; z: number } | { t: 'full' } | { t: 'watched' } | /** nothing to rest for: straight to what Hob left */ { t: 'shop' }
  // the field
  | { t: 'pack'; id: string; state: 'fight' | 'done' | 'home' } | { t: 'cleared'; day: number } | { t: 'day'; n: number } | { t: 'place'; id: PlaceId; first: boolean } | { t: 'camp'; id: 'cart' | 'candles' } | { t: 'elite'; id: number; on: boolean } | { t: 'dizzy'; id: number; broken: boolean } | { t: 'call'; id: number } | { t: 'come'; id: number; x: number; z: number }
  | { t: 'throw'; id: number; x: number; z: number } | { t: 'return'; x: number; z: number } | { t: 'crack'; x: number; z: number; dx: number; dz: number } | { t: 'bind'; id: number; x: number; z: number } | { t: 'bound'; id: number; x: number; z: number } | { t: 'kick'; id: number; x: number; z: number; v: number } | { t: 'smash'; id: number; x: number; z: number } | { t: 'hive'; id: number; x: number; z: number } | { t: 'sting'; x: number; z: number };

export class Body {
  x = 0; z = 0; vx = 0; vz = 0; kx = 0; kz = 0; face = 0; hp = 1; max = 1; move: string | null = null; mt = 0; seq = 0; stop = 0; r = 0.4; fall: Fall | null = null; px = 0; pz = 0; pf = 0; pt = 0;
  constructor(public id: number) {}
  begin(m: string | null) { this.move = m; this.mt = 0; this.pt = 0; this.seq++; }
  keep() { this.px = this.x; this.pz = this.z; this.pf = this.face; this.pt = this.mt; }
}
export class Hero extends Body {
  /** what this hero can do right now, gear included */ st: HeroStats; m: Might; /** Guard or Momentum, 0 to 100. Cantors use the notes lying about instead */ power = 0; dashes = 2; refill = 0; safe = 0; charge = 0; braceT = 0; flasks = 3; flaskPart = 0; heal = 0; cd = { q: 0, e: 0, r: 0 }; chain = 0; chainT = 9; aimT = 9; aim = 0; slide = 0; dir: [number, number] = [0, 1]; done = new Set<number>(); landed = 0; cast = false; dead = false; deadT = 0; rushT = 0; full = false; lastHit = 9; /** speed of the current move, and before anything speeds it up */ rate = 1; base = 1; cdFull = { q: 1, e: 1, r: 1 }; /** seconds of being quick after a kill, since the last three-person swing, until a second blow falls */ quick = 0; busyT = 0; second = 0; /** time left in which a blow counts as coming out of a dash */ sprung = 0; slipped = false; spared = false;
  choir = 0; choirT = 0; lastChord = 0; pitch = 0; blood = 0; streak = 9; spinT = 0; spinHit = 0; cut = false; goal: [number, number] = [0, 0]; from: [number, number] = [0, 0]; released = false;
  constructor(id: number, public cls: Cls) { super(id); this.st = HEROES[cls]; this.m = might(cls, starter(cls)); this.hp = this.max = this.st.hp; this.r = this.st.r; this.dashes = this.st.dash.charges; this.flasks = this.st.flask.charges; }
}
export type FoeState = 'work' | 'notice' | 'stalk' | 'press' | 'attack' | 'stagger' | 'down' | 'rise' | 'dizzy' | 'home' | 'dead';
export class Foe extends Body {
  state: FoeState = 'work'; st = 0; poise = 0; poiseT = 0; token = false; rest = 0; slot = 0; atk: FoeAttack | null = null; atkName = ''; hitDone = false; def: FoeDef; delay = 0; carried = false; gone = false; big = false; hx = 0; hz = 0; hf = 0; wob = 0; pack = ''; flee = 0; tired = 0; spins = 0; target = 0; calls = 0; count = 0; stuck = 0; veer = 0; pulled = false; /** called or tied back together: has nothing on them */ poor = false;
  constructor(id: number, public kind: FoeKind) { super(id); this.def = FOES[kind]; this.hp = this.max = this.def.hp; this.poise = this.def.poise; this.r = this.def.r; }
  get alive() { return this.state !== 'dead'; }
  get awake() { return this.alive && this.state !== 'work' && this.state !== 'home'; }
}
/** a sung note, a bright bolt or a stone, in the air */
export type Shot = { id: number; kind: 'note' | 'bright' | 'stone'; x: number; z: number; px: number; pz: number; vx: number; vz: number; t: number; life: number; mine: boolean; by: number; dmg: number; hits: Set<number>; left: number; aim: number; pitch: number };
export type Note = { id: number; x: number; z: number; t: number; pitch: number };
/** a barrel, a hive */
export type Thing = { id: number; kind: 'barrel' | 'hive'; x: number; z: number; px: number; pz: number; vx: number; vz: number; face: number; roll: number; state: 'rest' | 'gone'; hits: Set<number>; left: number; mine: boolean; hx: number; hz: number };
export type Swarm = { id: number; x: number; z: number; px: number; pz: number; t: number; next: number };
export type Remains = { x: number; z: number; t: number; kind: FoeKind; pack: string; id: number; hx: number; hz: number; hf: number };
export type Pack = { id: string; x: number; z: number; state: 'idle' | 'fight' | 'done'; away: number };
