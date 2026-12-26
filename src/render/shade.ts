/** Materials of the High Summer look. Every surface shares one set of uniforms, so light and wind always agree. */
import * as THREE from 'three/webgpu';
import { fbm } from '../sim/math';
import { T, sst, lin, type Node } from './tsl';

const { Fn, If, attribute, cameraPosition, cameraViewMatrix, dot, float, floor, fract, int, instanceIndex, ivec2, length, max, min, mix, normalize, normalView, normalWorld, positionLocal, positionWorld, pow, saturate, sin, cos, atan, exp, step, texture, textureLoad, time, transformNormalToView, transformDirection, uniform, uv, varying, vec2, vec3, vec4, clamp, normalLocal, frontFacing, diffuseColor, positionViewDirection } = T;

export const SUN_DIR = new THREE.Vector3(-0.74, 0.6, -0.32).normalize();
const C = (h: string) => new THREE.Color(h);

/** tileable detail noise: r soft, g fine, b very fine, a large patches */
export function noiseTexture() {
  const S = 256, d = new Uint8Array(S * S * 4), st = (q: number) => Math.min(255, Math.max(0, ((q - 0.5) * 1.35 + 0.5) * 255));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, n = (f: number, o: number) => fbm((x / S) * f, (y / S) * f, o, f); d[i] = st(n(8, 4)); d[i + 1] = st(n(32, 3)); d[i + 2] = st(n(64, 2)); d[i + 3] = st(n(4, 4)); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export type Tex = Record<'noise' | 'leaf' | 'clouds' | 'turfC' | 'turfN' | 'pathC' | 'pathN' | 'soilC' | 'soilN', THREE.Texture> & { /** the floor of a wood. It comes with the first wood */ litC?: THREE.Texture; litN?: THREE.Texture };
/** a fine even grain, a different value for every point of the screen: many points fading at different times look like one soft edge */
const grain = (): Node => fract(fract(dot(T.screenCoordinate.xy.floor(), vec2(0.06711056, 0.00583715))).mul(52.9829189));
export type Tint = { dyed: boolean; /** how much brighter than its base a dyed spot may get. Kept low on faces, where the rim of a brow is half skin */ most: Node; dyeFrom: Node; dyeTo: Node; skinFrom: Node; skinTo: Node; /** metres of extra padding, for broad and lean builds */ girth: Node; /** a bare body: hands, feet and neck keep their size */ soft?: boolean; /** a glove: the hand is cut off at a hem, and may be wound with strips of linen */ hem?: boolean; wrap: Node; /** metres the hips draw in under a coat worn without trousers */ tuck: Node; /** gilded edges in another metal: colour, how much of it, how rough, how much it shines by itself */ trim: Node; trimV: Node };
export const makeTint = (dyed: boolean, dyeFrom: string, skinFrom: string): Tint => ({ dyed, most: uniform(99), dyeFrom: uniform(C(dyeFrom)), dyeTo: uniform(C(dyeFrom)), skinFrom: uniform(C(skinFrom)), skinTo: uniform(C(skinFrom)), girth: uniform(0), tuck: uniform(0), wrap: uniform(0), trim: uniform(C('#d2a044')), trimV: uniform(new THREE.Vector3(0, 1, 0)) });
export type Uni = ReturnType<typeof makeUniforms>;
export function makeUniforms() {
  return {
    sunDir: uniform(SUN_DIR.clone()), sun: uniform(C('#ffd8a2')), wind: uniform(1), cloud: uniform(0.36), fogC: uniform(C('#b4cdea')), fogS: uniform(C('#ffe2b4')), fogD: uniform(0.0027), /** the painted sky: horizon, above it, overhead */ hor: uniform(new THREE.Vector3(0.98, 0.86, 0.68)), mid: uniform(new THREE.Vector3(0.36, 0.58, 0.88)), top: uniform(new THREE.Vector3(0.09, 0.26, 0.66)), /** how dark it is, 0 to 1: lamps and stars come out */ night: uniform(0), /** how strong lamps are: in a room always, outside after dark */ burn: uniform(0), /** what mirrored sky, clouds and water keep of their colour */ dim: uniform(new THREE.Vector3(1, 1, 1)), /** grass in a wood is a deeper green, 0 or 1 */ green: uniform(0),
    /** marks on the ground: rg bend direction, b pressed, a cut. rect = x0, z0, 1/w, 1/h */
    markRect: uniform(new THREE.Vector4(0, 0, 1, 1)), hero: uniform(new THREE.Vector3()), /** the hero's chest: crowns of trees open in front of it */ body: uniform(new THREE.Vector3(0, -99, 0)), /** how far houses and crowns have opened, 0 to 1 */ open: uniform(new THREE.Vector2(0, 0)), /** how many shades of `partly there` a point has: as many as the edge smoothing takes samples */ shades: uniform(4), dt: uniform(0.016),
    /** the lamps of a room, first the fire. Outside they are out */ glow: Array.from({ length: LAMPS }, () => ({ at: uniform(new THREE.Vector4(0, -50, 0, 1)), c: uniform(new THREE.Vector3()) })), /** the fire flickers */ flame: uniform(1),
    /** light from the painted sky on dull ground */ up: uniform(new THREE.Vector3(0.1, 0.11, 0.13)),
    /** the lamps of the scene once more, for plants: they work out their light per corner, not per pixel */
    lamp: { sun: uniform(new THREE.Vector3()), fill: uniform(new THREE.Vector3()), fillDir: uniform(new THREE.Vector3(0, 1, 0)), sky: uniform(new THREE.Vector3()), earth: uniform(new THREE.Vector3()) },
  };
}

/** lamps and fires in a room: x, y, z, how far they reach, colour, strength. The first one is the big fire; people see it too */
export type Glow = [x: number, y: number, z: number, r: number, c: string, k: number];
export const LAMPS = 7;
const LAMP = new THREE.Color();

export class Shade {
  constructor(public U: Uni, public tx: Tex, public marks: THREE.Texture) {}
  /** 1 in the sun, 0 in shadow, for a place in the world. The world sets it up together with the sun */
  shadowAt: (p: Node) => Node = () => float(1);

  // ---------- shared pieces ----------
  cloudLight(p: Node = positionWorld, vertex = false): Node { const t = texture(this.tx.noise, p.xz.mul(0.0115).add(vec2(time.mul(0.0035), time.mul(0.0012)))), n = (vertex ? t.level(0) : t).a; return mix(float(1), sst(0.42, 0.56, n).oneMinus(), this.U.cloud); }
  /** slow colour drift shared by turf and everything growing on it */
  macro(xz: Node): Node { const a = texture(this.tx.noise, xz.mul(0.013)).level(0), b = texture(this.tx.noise, xz.mul(0.047)).level(0); return vec2(a.a.mul(0.6).add(b.r.mul(0.4)), b.g); }
  turfTint(xz: Node): Node { const m = this.macro(xz); return mix(vec3(1), vec3(0.68, 0.84, 0.82), this.U.green).mul(mix(vec3(0.62, 1.02, 0.42), vec3(1.4, 1.34, 0.66), sst(0.34, 0.64, m.x))).mul(m.y.mul(0.5).add(0.76)); }
  windAt(p: Node, amp: Node | number): Node { const g = texture(this.tx.noise, p.xz.mul(0.021).add(vec2(time.mul(0.045), time.mul(0.02)))).level(0).r.sub(0.36).mul(2.4); const f = sin(time.mul(3.1).add(p.x.mul(1.9)).add(p.z.mul(2.3))).mul(0.16); return vec3(g.add(f).mul(amp), g.mul(-0.22).mul(amp), g.mul(0.35).add(f).mul(amp)).mul(this.U.wind); }
  mark(xz: Node): Node { return texture(this.marks, xz.sub(this.U.markRect.xy).mul(this.U.markRect.zw)).level(0); }
  fog(p: Node = positionWorld): [Node, Node] { const v = p.sub(cameraPosition), d = length(v); const f = exp(d.mul(this.U.fogD).mul(exp(max(p.y, 0).mul(-0.012))).negate()).oneMinus(); const s = pow(saturate(dot(normalize(v), this.U.sunDir)), 4); return [mix(this.U.fogC, this.U.fogS, s.mul(0.9).add(0.1)), saturate(f)]; }

  // ---------- sky ----------
  sky() {
    const U = this.U, d = normalize(positionLocal), h = saturate(d.y), s = saturate(dot(d, U.sunDir)); const mid: Node = U.mid, hor: Node = U.hor;
    const base = mix(mix(hor, mid, sst(0, 0.16, h)), U.top, sst(0.1, 0.62, h)).add(U.sun.mul(pow(s, 9).mul(0.45).add(pow(s, 900).mul(20))));
    const az = atan(d.x, d.z.negate()).div(2.0944), y = d.y.mul(1.55).add(0.03), t = texture(this.tx.clouds, vec2(az.add(0.12).add(time.mul(0.0006)), y)).level(0), al = t.a.mul(sst(0, 0.03, y)).mul(sst(1, 0.9, y)), hi = vec3(1.75, 1.6, 1.38).mul(U.dim), l = pow(t.r, 1.25);
    const cell = d.mul(150), id = floor(cell), rnd = fract(sin(dot(id, vec3(12.9898, 78.233, 37.719))).mul(43758.5453)), stars = step(0.985, rnd).mul(sst(0.34, 0.08, length(cell.sub(id).sub(0.5)))).mul(fract(rnd.mul(733)).mul(1.4).add(0.35)).mul(sst(0.02, 0.3, h)).mul(U.night);
    const c = mix(base.add(stars), mix(vec3(0.42, 0.55, 0.8).mul(U.dim), mix(mid, hi, 0.25), t.g.mul(0.6)).mul(l.oneMinus()).add(hi.mul(l)).add(U.sun.mul(pow(s, 5)).mul(0.5)), al.mul(0.98));
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }); m.colorNode = mix(c, mix(hor, c, 0.35), sst(0.11, 0, d.y)); return m;
  }

  // ---------- ground ----------
  /** what a square of land needs: every sort of surface costs four pictures, so nobody pays for one that isn't there */
  ground(o: { path: boolean; soil: boolean; far: boolean; /** what is a field elsewhere is the floor of a wood here */ wood?: boolean } = { path: true, soil: true, far: true }) {
    const { tx } = this, g = attribute('aG', 'vec4'), x = positionWorld.xz, a = texture(tx.noise, x.mul(0.052)), b = texture(tx.noise, x.mul(0.21)); const rot = vec2(x.x.mul(0.819).sub(x.y.mul(0.574)), x.x.mul(0.574).add(x.y.mul(0.819))), turn = sst(0.4, 0.6, a.r);
    const two = (t: THREE.Texture, s: number): Node => mix(texture(t, x.mul(s)), texture(t, rot.mul(s * 0.83).add(0.37)), turn);          // hide the repeat
    const tc = two(tx.turfC, 0.25), tn = two(tx.turfN, 0.25), wob = a.r.sub(0.5).mul(1.5).add(b.g.sub(0.5).mul(0.8)), mk = this.mark(x); let col: Node = tc.rgb.mul(this.turfTint(x)).mul(1.5), n: Node = tn, eg: Node = float(1);
    if (o.path) { // height-aware blending: grass creeps in low between stones
      const pc = two(tx.pathC, 0.25), pn = two(tx.pathN, 0.25), e = saturate(sst(0.8, 1.9, g.y.add(wob)).add(tc.a.sub(pc.a).mul(0.35)).sub(0.05)); eg = sst(0.32, 0.66, e); const path = pc.rgb.mul(o.wood ? vec3(0.8, 0.72, 0.58) : vec3(1.06, 1.05, 0.98)).mul(sst(0.2, 1.1, g.y).mul(0.22).oneMinus().add(0.1)); col = mix(path, col, eg); n = mix(pn, n, eg); }
    if (o.wood) { const sc = two(tx.litC!, 0.25), sn = two(tx.litN!, 0.25), strewn = sst(0.36, 0.82, b.r.mul(0.42).add(a.b.mul(0.28)).add(sst(0.1, 1.2, g.y).mul(0.42))).mul(0.8).mul(eg.oneMinus()), m = max(sst(0.3, 0.7, g.z.add(wob.mul(0.34)).add(sc.a.sub(tc.a).mul(0.4))).mul(mix(0.55, 1, eg)), sst(0.2, 0.75, strewn.add(sc.a.sub(0.5).mul(0.7)))), moss = sst(0.5, 0.72, b.r.mul(0.5).add(a.g.mul(0.5))); col = mix(col, mix(sc.rgb.mul(vec3(1.5, 1.42, 1.3)), sc.rgb.mul(vec3(0.95, 1.75, 0.6)), moss.mul(0.62)), m); n = mix(n, sn, m); }
    else if (o.soil) { const sc = two(tx.soilC, 0.25), sn = two(tx.soilN, 0.25), barl = sst(0.35, 0.65, g.z.add(b.g.sub(0.5).mul(0.4))); col = mix(col, sc.rgb.mul(vec3(1.5, 1.22, 0.8)), barl); n = mix(n, sn, barl); /* where it was mown, straw covers the soil */ col = mix(col, vec3(0.64, 0.405, 0.118).mul(b.g.mul(0.6).add(0.68)), sst(0.3, 0.7, mk.a).mul(barl).mul(0.62)); /* corn too far away to be drawn stalk by stalk */ col = mix(col, vec3(0.78, 0.55, 0.2).mul(b.g.mul(0.5).add(0.72)).mul(sin(x.x.mul(2.1).add(x.y.mul(0.8))).mul(0.06).add(0.96)), sst(1.15, 1.75, g.z)); }
    let k: Node = float(0.9), occ: Node = n.z; if (o.far) { // distant quilt of fields and hedgerows
      const r = rot.div(vec2(44, 31)).add(a.r.mul(0.2)), cell = floor(r), hh = fract(sin(dot(cell, vec2(127.1, 311.7))).mul(43758.5453)), f = fract(r), ed = min(min(f.x, f.x.oneMinus()).mul(44), min(f.y, f.y.oneMinus()).mul(31)), row = sin(x.x.mul(hh.mul(1.6).add(0.6)).add(x.y.mul(1.1))).mul(0.07).add(0.93);
      const crop = mix(mix(vec3(0.3, 0.42, 0.09), vec3(0.78, 0.55, 0.16), step(0.5, hh)), mix(vec3(0.6, 0.5, 0.18), vec3(0.32, 0.17, 0.42), step(0.88, hh)), step(0.72, hh)).mul(row).mul(b.g.mul(0.5).add(0.75)), quilt = mix(vec3(0.07, 0.11, 0.03), crop, sst(0.7, 2, ed.add(b.g))); col = mix(col, quilt, g.w); k = mix(k, 0.35, g.w); occ = mix(occ, 1, g.w); }
    // earth and grass are dull, so the simple kind of light is enough. `up` is what the sky dome used to add
    const press = mk.b.mul(eg), bump = vec3(n.x.sub(0.5), 0, n.y.sub(0.5)).mul(2).mul(k), full = col.mul(this.cloudLight()).mul(press.mul(0.28).oneMinus()).mul(occ.mul(0.55).add(0.45)), ao = occ.mul(0.8).add(0.2), m = new THREE.MeshLambertNodeMaterial(); m.colorNode = full; m.normalNode = transformNormalToView(normalize(normalLocal.add(bump))); m.aoNode = ao; m.emissiveNode = full.mul(ao).mul(this.U.up.add(this.lampsOn(positionWorld, vec3(0, 1, 0)))); return m;
  }

  // ---------- water ----------
  /** a quiet pond: sky on top, green underneath, rings where the breeze touches it. aDepth = metres of water */
  water() {
    const d = attribute('aDepth', 'float'), p = positionWorld, x = p.xz, n = (s: number, a: number, b: number): Node => texture(this.tx.noise, x.mul(s).add(vec2(time.mul(a), time.mul(b)))).rg.sub(0.5); const r = n(0.16, 0.012, 0.007).mul(0.55).add(n(0.47, -0.02, 0.016).mul(0.5)).add(n(1.3, 0.03, 0.041).mul(0.24)), nw = normalize(vec3(r.x.mul(0.5), 1, r.y.mul(0.5))), V = normalize(cameraPosition.sub(p)), f = pow(saturate(dot(nw, V)).oneMinus(), 3).mul(0.72).add(0.16);
    const R = V.negate().add(nw.mul(dot(nw, V).mul(2))), sky = mix(vec3(0.95, 0.84, 0.66), vec3(0.2, 0.42, 0.8), sst(0.05, 0.75, R.y)).mul(this.U.dim), cl = sst(0.44, 0.6, texture(this.tx.noise, x.mul(0.021).add(R.xz.mul(0.5)).add(vec2(time.mul(0.004), 0))).a), deep = mix(vec3(0.15, 0.25, 0.13), vec3(0.012, 0.1, 0.125), sst(0.03, 0.6, d)), half = normalize(V.add(this.U.sunDir)), fine = n(4.3, -0.05, 0.07).add(n(7.1, 0.08, 0.03)), spark = pow(saturate(dot(normalize(nw.add(vec3(fine.x, 0, fine.y).mul(0.35))), half)), 900).mul(4);
    const mk = this.mark(x), edge = sst(0.05, 0.012, d.add(r.x.mul(0.05)).add(sin(time.mul(0.8).add(p.x.mul(1.7)).add(p.z)).mul(0.008))).mul(0.2); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = mix(deep.mul(1.25).mul(this.U.dim), mix(sky, vec3(1.15, 1.08, 0.98).mul(this.U.dim), cl.mul(0.75)), f).add(this.U.sun.mul(spark)).add(this.U.dim.mul(edge.add(mk.b.mul(0.1)))).mul(this.cloudLight().mul(0.4).add(0.6)); m.opacityNode = sst(-0.05, 0.12, d).mul(sst(0, 0.4, d).mul(0.36).add(0.6)); return m;
  }

  // ---------- lamps ----------
  /** soft light from a lamp, without a shadow. n = the direction a spot faces, in the world */
  private lampOn(i: number, p: Node, n: Node): Node { const { at, c } = this.U.glow[i]!, d = at.xyz.sub(p), q = dot(d, d), f = saturate(q.div(at.w.mul(at.w)).oneMinus()), nl = saturate(dot(n, d).div(max(q.sqrt(), 0.05)).mul(0.66).add(0.34)); return c.mul(f.mul(f)).mul(nl).div(q.mul(0.22).add(1)).mul(i === 0 ? this.U.flame : 1); }
  /** all lamps together. By day, outside, nothing of this is worked out */
  private lampsOn(p: Node, n: Node): Node { return Fn(() => { const sum = vec3(0).toVar(); If(this.U.burn.greaterThan(0.004), () => { for (let i = 0; i < LAMPS; i++) sum.addAssign(this.lampOn(i, p, n)); }); return sum.mul(this.U.burn); })(); }
  /** what shines by itself: coals and lanterns always, windows after dark, and in some houses nobody is up. m = the four numbers of a surface */
  private lit0(c: Node, m: Node): Node { const p = positionWorld, home = sst(0.4, 0.5, texture(this.tx.noise, vec2(p.x.add(p.z.mul(0.6)).mul(0.043), p.y.mul(0.05))).r).mul(0.9).add(0.1), pane = step(0.165, m.y).mul(step(m.y, 0.195)).mul(step(m.x, 0.01)).mul(home), k = m.z; return c.mul(k).mul(2.2).mul(this.U.night.mul(sst(0.3, 0.7, k).mul(1.1).sub(0.35)).add(1)).add(vec3(1.0, 0.4, 0.08).mul(max(pane, sst(0.05, 0.16, k).mul(sst(0.6, 0.3, k)))).mul(c.r.add(c.b).mul(0.9).add(0.45)).mul(this.U.night)); }
/** which lamps burn, and how much of each: the more often this is asked, the smoother they come and go */
  setLamps(list: readonly Glow[], much?: readonly number[]) { this.U.glow.forEach((g, i) => { const l = list[i]; if (!l) { g.at.value.set(0, -50, 0, 1); g.c.value.set(0, 0, 0); return; } g.at.value.set(l[0], l[1], l[2], l[3]); LAMP.set(l[4]); const k = (l[5] * (much?.[i] ?? 1)) / Math.PI; g.c.value.set(LAMP.r * k, LAMP.g * k, LAMP.b * k); }); }

  // ---------- masonry, timber, cloth ----------
  /** how near something is, where the hero is at 1: what comes too close to the camera fades away */
  private near(): Node { return length(cameraPosition.sub(positionWorld)).div(length(cameraPosition.sub(this.U.body)).min(40)); }
  /** a hole between the camera and the hero, so that nobody ever stands behind something unseen */
  /** hides something gradually, 0 = there, 1 = gone. The edge smoothing gives four shades of it and the grain fills in between, so nobody sees dots */
  private thin(m: THREE.Material, hide: Node, more?: Node) { const k = this.U.shades, n = floor(float(1).sub(clamp(hide, 0, 1)).mul(k).add(grain())), on = n.greaterThan(0.5); (m as any).maskNode = more ? on.and(more) : on; (m as any).opacityNode = n.div(k).add(0.01); m.alphaToCoverage = true; }
  private window(rough: Node, open: Node, wide = 1): Node { const eye = cameraPosition, ray = this.U.body.sub(eye), len = length(ray), dir = ray.div(len), rel = positionWorld.sub(eye), along = dot(rel, dir), off = length(rel.sub(dir.mul(along))); return sst(2.5 * wide, 1.25 * wide, off.add(rough).div(max(open, 0.01))).mul(step(along, len.sub(0.4))).mul(step(0.01, open)); }
  /** cloth = hanging fabric that moves: anything high up and away from its pole. open = a building: it opens where it hides the hero */
  /** room = lit by its own lamps */
  kit(cloth = false, open = false, room = false, /** a trunk without its crown: it fades away at the top, and when the camera comes too close */ trunk = false) {
    const aC = attribute('aCol', 'vec4'), aM = attribute('aMat', 'vec4'), p = positionWorld, tri = texture(this.tx.noise, p.xy.mul(0.9).add(p.zz.mul(0.7))).rgb, fine = texture(this.tx.noise, p.xy.mul(3.1).add(p.zz.mul(2.3))).rgb, k = tri.g.mul(0.5).add(fine.g.mul(0.35)).add(0.6);
    const base = lin(aC.rgb).mul(mix(1, k, aM.x.mul(-0.5).add(1))).mul(mix(0.6, 1, aC.a)).mul(1.06); const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }); const V = normalize(cameraPosition.sub(p)), rim = pow(saturate(dot(normalWorld, V)).oneMinus(), 3).mul(saturate(normalWorld.y.mul(0.6).add(0.5)));
    if (cloth) { const l = positionLocal, k = sst(4.25, 2.5, l.y).mul(sst(0.07, 0.12, l.z)); m.positionNode = l.add(vec3(sin(time.mul(1.7).add(l.y.mul(1.3))).mul(0.05), 0, sin(time.mul(2.7).add(l.y.mul(2.3)).add(l.x.mul(2.4))).mul(0.12)).mul(k)); } m.colorNode = base.mul(this.cloudLight()); m.metalnessNode = aM.x; m.roughnessNode = clamp(aM.y.add(tri.r.sub(0.5).mul(0.3)), 0.3, 1); m.aoNode = aC.a; m.normalNode = normalize(normalView.add(tri.sub(0.46).mul(mix(0.3, 0.1, aM.x))).add(fine.sub(0.48).mul(0.3))); m.emissiveNode = (room ? lin(aC.rgb).mul(aM.z).mul(2.2).mul(mix(vec3(1), vec3(0.05, 0.09, 0.3), this.U.night.mul(sst(0.55, 0.45, aM.z)))) : this.lit0(lin(aC.rgb), aM)).add(base.mul(this.U.sun).mul(rim).mul(0.7).mul(aC.a)); if (open) { m.side = THREE.FrontSide; this.thin(m, this.window(float(0), this.U.open.x, 0.78)); (m as any).maskShadowNode = T.bool(true); } if (trunk) this.thin(m, max(this.window(float(0), this.U.open.x, 0.62), max(sst(4.9, 6.9, attribute('position', 'vec3').y), sst(0.8, 0.56, this.near())))); m.emissiveNode = (m.emissiveNode as Node).add(base.mul(this.lampsOn(p, normalWorld)).mul(aC.a)); return m;
  }

  // ---------- anything that grows ----------
  private plantMaterial(o: { color: Node; pos: Node; normal: Node; ao: Node; trans: number; mask?: Node }) {
    const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), U = this.U; m.colorNode = o.color.mul(this.cloudLight()); m.positionNode = o.pos; m.normalNode = o.normal; m.aoNode = o.ao; m.emissiveNode = o.color.mul(this.lampsOn(positionWorld, normalWorld)).mul(o.ao); if (o.mask) m.maskNode = o.mask;
    (m as any).setupLightingModel = () => new PlantLight(o.trans, U.sunDir); return m;
  }
  leaf() {
    const aC = attribute('aCol', 'vec4'), t = texture(this.tx.leaf, uv()), base = lin(aC.rgb).mul(pow(t.r, 1.4).mul(2.1)).mul(mix(0.5, 1.1, aC.a)); const sway = this.windAt(positionLocal, 0.1).mul(sst(0.6, 4, positionLocal.y)), jit = sin(time.mul(4.3).add(positionLocal.x.mul(7)).add(positionLocal.z.mul(9))).mul(0.012);
    // a window in the crown between the camera and the hero, with a ragged edge that follows the leaves
    const hole = this.window(t.r.sub(0.5).mul(1.1).add(texture(this.tx.noise, positionWorld.xz.mul(0.6).add(positionWorld.y.mul(0.37))).r.sub(0.5).mul(1.6)), this.U.open.y);
    const m = this.plantMaterial({ color: base, pos: positionLocal.add(sway).add(vec3(jit, jit, 0).mul(this.U.wind)), normal: transformNormalToView(normalLocal), ao: aC.a, trans: 0.75 }); this.thin(m, sst(0.74, 0.5, this.near()), t.a.greaterThan(0.45).and(hole.lessThan(0.5))); (m as any).maskShadowNode = t.a.greaterThan(0.45); return m;
  }
  /** sunlight in the air. iAt = where it meets the ground, iBand = half its width, length, a number of its own, strength */
  shaft() {
    const at = attribute('iAt', 'vec3'), b = attribute('iBand', 'vec4'), q = attribute('position', 'vec3'), U = this.U, D = U.sunDir, side = normalize(T.cross(D, cameraPosition.sub(at))), p = at.add(D.mul(q.y.mul(b.y))).add(side.mul(q.x.mul(b.x))), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    const slow = sin(time.mul(0.23).add(b.z.mul(40))).mul(0.5).add(0.5), k = varying(b.w.mul(slow.mul(0.75).add(0.25)).mul(U.night.oneMinus()).mul(sst(4, 9, length(cameraPosition.sub(p)))).mul(this.cloudLight(at, true))), u = varying(q.x), v = varying(q.y), e = u.abs().oneMinus(), streak = texture(this.tx.noise, vec2(u.mul(b.x).mul(0.32).add(b.z.mul(7)), v.mul(0.05).add(time.mul(0.006)))).g; const a = sst(0, 0.75, e).mul(sst(0, 0.16, v)).mul(sst(1, 0.35, v)).mul(sst(0.3, 0.7, streak).mul(0.8).add(0.2)).mul(k).mul(0.16); m.positionNode = p; m.colorNode = U.sun.mul(vec3(0.92, 1, 0.86)); m.opacityNode = a; return m;
  }
  /** Everything a leaf of grass looks like, worked out at its corners: blades are a few pixels wide, nobody sees the difference, and it costs a tenth.
   * Soft wrapped sunlight, light shining through from behind, sky, shadow and haze. */
  private lit(p: Node, n: Node, albedo: Node, ao: Node, trans: number, glow?: Node): Node {
    const L = this.U.lamp, V = normalize(cameraPosition.sub(p)), one = (dir: Node, c: Node): Node => { const nl = dot(n, dir), wrap = saturate(nl.mul(0.62).add(0.38)), back = saturate(nl.negate().mul(0.5).add(0.5)).mul(trans), glare = pow(saturate(dot(V, dir).negate()), 3).mul(trans * 1.6); return c.mul(wrap.add(back.mul(0.55)).add(glare)); };
    const sun = one(this.U.sunDir, L.sun).mul(this.shadowAt(p)).add(one(L.fillDir, L.fill)), sky = mix(L.earth, L.sky, n.y.mul(0.5).add(0.5)).mul(ao); let c: Node = albedo.mul(this.cloudLight(p, true)).mul(sun.add(sky)).mul(1 / Math.PI).add(albedo.mul(ao).mul(this.lampsOn(p, vec3(0, 1, 0)))); if (glow) c = c.add(glow); const [fc, fd] = this.fog(p); return mix(c, fc, fd);
  }
  /** instanced plants. iPos = xyz + turn, iVar = width, height, dryness, shade */
  flora(kind: 'grass' | 'flower' | 'barley' | 'wort', /** comes up after the field was cut, and stands whatever happened there */ late = false) {
    const ip = attribute('iPos', 'vec4'), iv = attribute('iVar', 'vec4'), vc = attribute('aCol', 'vec4'), cs = cos(ip.w), sn = sin(ip.w), l = positionLocal, U = this.U, mk = this.mark(ip.xz), cut: Node = late ? float(0) : mk.a, press: Node = late ? float(0) : mk.b, push: Node = late ? vec2(0) : mk.xy.sub(0.5).mul(2);
    const stub = kind === 'barley' ? mix(float(1), float(0.16), sst(0.3, 0.7, cut)) : mix(float(1), float(0.45), sst(0.3, 0.7, cut)); const hy = l.y.mul(iv.y).mul(stub), q = vec3(l.x.mul(iv.x), hy, l.z.mul(iv.x)); const w = vec3(q.x.mul(cs).add(q.z.mul(sn)), q.y, q.z.mul(cs).sub(q.x.mul(sn)));
    const sway = vc.w.mul(iv.y).mul(stub), amp = { grass: 0.17, flower: 0.13, barley: 0.2, wort: 0.1 }[kind]; const wind = this.windAt(ip, amp).mul(sway).mul(press.mul(0.8).oneMinus()); const flat = saturate(press.mul(kind === 'barley' ? 0.8 : 0.9)), lean = vec3(push.x, 0, push.y).mul(hy).mul(1.15);
    const pos = vec3(w.x, w.y.mul(flat.mul(0.72).oneMinus()), w.z).add(lean.mul(saturate(length(push).add(flat)))).add(wind).add(ip.xyz); const nl = normalLocal, n0 = vec3(nl.x.mul(cs).add(nl.z.mul(sn)), nl.y, nl.z.mul(cs).sub(nl.x.mul(sn)));
    const vv = iv, vC = vc; let color: Node, ao: Node, nrm = n0;
    if (kind === 'grass') {
      const turf = texture(this.tx.turfC, ip.xz.mul(0.25)).level(6).rgb.mul(this.turfTint(ip.xz)).mul(1.5).toVar(); const t = vC.x, dry = saturate(vC.z.add(vv.z)); const tip = mix(turf.mul(vec3(1.5, 1.42, 0.95)), vec3(0.72, 0.56, 0.24), dry.mul(0.75)); color = mix(turf.mul(0.62), tip, pow(t, 0.9)).mul(vC.y.mul(0.5).add(0.76)).mul(vv.w); ao = t.mul(0.7).add(0.3); nrm = mix(n0, vec3(0, 1, 0), 0.62);
    } else if (kind === 'barley') { const mac = this.macro(ip.xz); color = lin(vC.rgb).mul(mix(vec3(0.96, 0.94, 0.9), vec3(1.22, 1.08, 0.86), mac.x)).mul(vv.w).mul(1.09); ao = sst(0, 0.75, vC.w).mul(0.72).add(0.28); nrm = mix(n0, vec3(0, 1, 0), 0.4); /* cut short, stalk and ear end up a few pixels apart: without this they glitter */ const mown = sst(0.3, 0.7, cut); color = mix(color, vec3(0.64, 0.405, 0.118).mul(mac.x.mul(0.3).add(0.86)), mown.mul(0.55)); ao = mix(ao, ao.mul(0.4).add(0.5), mown); nrm = mix(nrm, vec3(0, 1, 0), mown.mul(0.5)); }
    else { color = lin(vC.rgb).mul(vv.w); ao = vC.w.mul(0.5).add(0.5); nrm = mix(n0, vec3(0, 1, 0), 0.3); }
    const glow = kind === 'wort' ? lin(vC.rgb).mul(sst(0.6, 1, vC.w)).mul(sin(time.mul(1.3).add(ip.x)).mul(0.12).add(0.3)).mul(U.night.mul(1.8).add(1)) : undefined; const at = pos.toVar(), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }); void U; m.positionNode = pos; m.outputNode = vec4(varying(this.lit(at, normalize(nrm), color, ao, kind === 'flower' ? 0.55 : 0.6, glow)), 1); /* not the colour: the shadow map would work that out too, and it can't read itself */ return m;
  }

  // ---------- people ----------
  /** the player's colours: cloth keeps its light and shade and takes a new colour, skin and hair shift as a whole */
  private tinted(c: Node, skin: Node, t: Tint): Node {
    const w = vec3(0.2126, 0.7152, 0.0722), lum = (x: Node) => dot(x, w); let a: Node = c.rgb; if (t.dyed) { const k = min(lum(c.rgb).div(max(lum(t.dyeFrom), 0.004)), t.most), to = t.dyeTo.mul(k); a = mix(a, mix(to, vec3(lum(to)), saturate(k.sub(1.6).mul(0.35))), c.a); } return mix(a, a.mul(t.skinTo).div(max(t.skinFrom, vec3(0.01))), skin);
  }
  /** GPU skinning from a palette texture: one row per person, three texels per bone. iFx = flash, unravel, glow, tone */
  person(t: { c: THREE.Texture; n: THREE.Texture; m: THREE.Texture }, palette: THREE.Texture, tint: Tint | null = null, turned = 0, /** first row to read: armour made on the mannequin has rows of its own */ from = 0) {
    const si = attribute('si', 'vec4'), sw = attribute('sw', 'vec4'), fx = varying(attribute('iFx', 'vec4')), row = int(instanceIndex).add(from); const r = [vec4(0).toVar(), vec4(0).toVar(), vec4(0).toVar()] as Node[];
    const skin = Fn(() => { for (const c of ['x', 'y', 'z', 'w'] as const) { const b = int(si[c].add(0.5)).mul(3), w = sw[c]; for (let i = 0; i < 3; i++) r[i].addAssign(textureLoad(palette, ivec2(b.add(i), row)).mul(w)); } const p = vec4(tint ? positionLocal.add(normalLocal.mul(tint.soft ? tint.girth.mul(attribute('gw', 'vec2').x).sub(tint.tuck.mul(attribute('gw', 'vec2').y)) : tint.girth)) : positionLocal, 1); return vec3(dot(r[0], p), dot(r[1], p), dot(r[2], p)); });
    const m = new THREE.MeshStandardNodeMaterial(); m.positionNode = skin(); const v = r.map((x) => varying(x.xyz)); const n0 = texture(t.n, uv()).xyz.mul(2).sub(1), cs = Math.cos(turned), sn = Math.sin(turned), nt = turned ? vec3(n0.x.mul(cs).add(n0.z.mul(sn)), n0.y, n0.z.mul(cs).sub(n0.x.mul(sn))) : n0, nw = normalize(vec3(dot(v[0], nt), dot(v[1], nt), dot(v[2], nt)));
    const o0 = tint ? vec4(texture(t.m, uv()).rgb, 0) : texture(t.m, uv()), a0 = tint ? this.tinted(texture(t.c, uv()), texture(t.m, uv()).a, tint) : texture(t.c, uv()).rgb;
    // how fine a piece is shows in its gilded edges: everything that is metal and golden takes the colour of its rarity
    const tc = texture(t.c, uv()).rgb, gilt = tint ? o0.b.mul(sst(0.3, 0.62, tc.r.sub(tc.b).div(max(tc.r, 0.03)))) : float(0), k1 = tint ? gilt.mul(tint.trimV.x) : float(0), o = tint ? vec4(o0.r, clamp(o0.g.mul(mix(1, tint.trimV.y, gilt)), 0.12, 1), o0.b, 0) : o0, alb = tint ? mix(a0, tint.trim.mul(clamp(dot(tc, vec3(0.2126, 0.7152, 0.0722)).div(0.34), 0.1, 1.7)), k1) : a0;
    const sweep = tint ? pow(saturate(fract(positionWorld.y.mul(0.55).add(positionWorld.x.add(positionWorld.z).mul(0.22)).sub(time.mul(0.23))).sub(0.5).abs().mul(-22).add(1)), 2) : float(0), shine = tint ? tint.trim.mul(gilt).mul(tint.trimV.z).mul(sweep.mul(2.6).add(sin(time.mul(1.7)).mul(0.08)).add(0.2)) : vec3(0);
    const V = normalize(cameraPosition.sub(positionWorld)), fres = pow(saturate(dot(nw, V)).oneMinus(), 3); const n1 = texture(this.tx.noise, uv().mul(5)).g, un = fx.y, edge = sst(un.sub(0.02), un.add(0.07), n1.mul(0.9).add(0.05));
    m.normalNode = transformDirection(nw, cameraViewMatrix); const lift = mix(1.22, 1.06, o.b); m.colorNode = mix(alb.mul(lift), vec3(0.95, 0.7, 0.25), step(0.001, un).mul(edge.oneMinus()).mul(0.8)).mul(this.cloudLight()).mul(fx.w); m.aoNode = o.r.mul(0.6).add(0.4); m.roughnessNode = clamp(o.g, 0.27, 1); m.metalnessNode = o.b.mul(0.92);
    const rim = alb.add(0.04).mul(this.U.sun).mul(fres).mul(saturate(nw.y.mul(0.55).add(0.55))).mul(fx.w.mul(2.2).sub(1.05)).mul(o.r); const sd = this.U.sunDir, thin = saturate(dot(nw, sd).negate().add(0.25)).mul(sst(0.6, 0.82, o.g)).mul(o.b.oneMinus()).mul(o.r.mul(0.5).add(0.5)); /* polished metal mirrors a painted sky and field, so steel stays bright when it faces away from the sun */ const mr = V.negate().add(nw.mul(dot(nw, V).mul(2))), mir = mix(vec3(0.46, 0.48, 0.4), mix(vec3(1.0, 0.93, 0.82), vec3(0.5, 0.68, 1.0), sst(0.08, 0.75, mr.y)), sst(-0.35, 0.12, mr.y)).mul(alb.add(0.05)).mul(o.b).mul(mix(0.52, 0.66, o.r)).mul(sst(0.75, 0.25, o.g).mul(0.66).add(0.2)).mul(this.cloudLight()).mul(fx.w); m.emissiveNode = rim.add(mir.mul(this.U.dim)).add(shine).add(alb.mul(this.lampsOn(positionWorld, nw)).mul(o.r)).add(alb.mul(this.U.sun).mul(thin).mul(0.42)).add(alb.mul(o.a).mul(fx.z.mul(2.4).add(1.1))).add(vec3(1, 0.9, 0.72).mul(fx.x).mul(fres.mul(1.5).add(0.16).add(alb.mul(1.3)))).add(vec3(1.0, 0.62, 0.12).mul(step(0.001, un)).mul(sst(0.12, 0, edge.sub(0.5).abs())).mul(1.6));
    // smooth round limbs catch their own shadow in a dotted pattern unless the test starts a little off the skin, further where the light only grazes it
    const graze = saturate(dot(nw, this.U.sunDir)).oneMinus(); m.receivedShadowPositionNode = positionWorld.add(nw.mul(graze.mul(0.034).add(0.004))).add(this.U.sunDir.mul(0.012));
    m.maskNode = n1.greaterThan(un.mul(1.02).sub(0.01));
    if (tint?.hem) { // the turned edge is a little darker, and strips of linen lie over each other like roof tiles
      const h = varying(attribute('hem', 'vec2')), s = fract(h.y.div(12.5)), w = tint.wrap.mul(sst(0.8, 0.98, s).add(sst(0.07, 0, s))); m.maskNode = (m.maskNode as Node).and(h.x.greaterThan(0)); m.colorNode = (m.colorNode as Node).mul(mix(0.55, 1, sst(0, 1.1, h.x))).mul(mix(0.8, 1, sst(2.6, 3.1, h.x))).mul(w.mul(0.55).oneMinus()); m.roughnessNode = float(0.86); }
    return m;
  }
}

/** Soft shadow edges without grain: a five by five tent over the shadow map in nine reads. The built-in one scatters its reads at random, which shows as dots on smooth skin. */
export const softEdge = (size: number) => T.Fn(({ depthTexture, shadowCoord }: any) => {
  const { floor, texture, vec2, vec3 } = T, uv: Node = shadowCoord.xy.mul(size), at: Node = floor(uv.add(0.5)).toVar(), f: Node = uv.add(0.5).sub(at).toVar(), base: Node = at.sub(0.5).toVar();
  const w = (s: Node) => vec3(s.mul(-3).add(4), 7, s.mul(3).add(1)).toVar(), o = (s: Node, k: Node) => vec3(s.mul(-2).add(3).div(k.x).sub(2), s.add(3).div(7), s.div(k.z).add(2)).toVar(), wx = w(f.x), wy = w(f.y), ox = o(f.x, wx), oy = o(f.y, wy); let sum: Node = T.float(0);
  for (const i of ['x', 'y', 'z'] as const) for (const j of ['x', 'y', 'z'] as const) sum = sum.add(texture(depthTexture, base.add(vec2(ox[i], oy[j])).div(size)).compare(shadowCoord.z).mul(wx[i].mul(wy[j]))); return sum.div(144);
});
/** Soft wrapped sunlight plus light shining through from behind. Both respect shadows. */
class PlantLight extends (THREE as any).PhongLightingModel {
  constructor(private trans: number, private sunDir: Node) { super(false); }
  direct({ lightDirection, lightColor, reflectedLight }: any) {
    const nl = dot(normalView, lightDirection), wrap = saturate(nl.mul(0.62).add(0.38)), back = saturate(nl.negate().mul(0.5).add(0.5)).mul(this.trans), glare = pow(saturate(dot(positionViewDirection, lightDirection).negate()), 3).mul(this.trans * 1.6); void this.sunDir;
    reflectedLight.directDiffuse.addAssign(lightColor.mul(diffuseColor.rgb).mul(1 / Math.PI).mul(wrap.add(back.mul(0.55)).add(glare)));
  }
}
export { frontFacing, floor };
