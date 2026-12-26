"""Ground materials. Real 3D litter is scattered on a wrapping tile and photographed from above,
so colour, relief and shade all belong to the same grass, pebbles and straw.

Run: python ground.py <tile> <out dir> [size]     tiles: turf, path, soil, litter
Writes <tile>_c.avif (albedo, A = height) and <tile>_n.avif (normal xy, ambient light, roughness).
"""
import sys, os
import numpy as np
import bpy
from PIL import Image
from kit import A, fbm, hexc, norm

TILE = 4.0  # metres
lin = lambda c: np.where(np.asarray(c) <= .04045, np.asarray(c) / 12.92, ((np.asarray(c) + .055) / 1.055) ** 2.4)


class Heap:
    """merged mesh with per-vertex colour and roughness, x/y on the ground, z up"""
    def __init__(s): s.v, s.f, s.c, s.r, s.o = [], [], [], [], 0

    def add(s, v, f, c, r=.9):
        """v (K,M,3) for K copies, f (F,3) shared topology, c (K,M,3) or (K,1,3)"""
        K, M = v.shape[:2]
        # wrap: anything that leaves the tile comes back in on the other side
        ctr = v.mean(1)[:, :2]; copies = [(0, 0)]
        for dx in (-TILE, 0, TILE):
            for dy in (-TILE, 0, TILE):
                if dx or dy: copies.append((dx, dy))
        ext = np.abs(v[:, :, :2] - ctr[:, None]).max((1, 2))
        for dx, dy in copies:
            q = ctr + A(dx, dy)
            k = ((q > -ext[:, None]) & (q < TILE + ext[:, None])).all(1)
            if not k.any(): continue
            w = v[k] + A(dx, dy, 0); n = len(w)
            s.v.append(w.reshape(-1, 3)); s.f.append((f[None] + s.o + np.arange(n)[:, None, None] * M).reshape(-1, 3))
            s.c.append(np.broadcast_to(c[k] if len(c) == K else c, (n, M, 3)).reshape(-1, 3))
            s.r.append(np.full(n * M, r)); s.o += n * M

    def mesh(s):
        v, f = np.concatenate(s.v), np.concatenate(s.f); c, r = np.clip(np.concatenate(s.c), 0, 1), np.concatenate(s.r)
        me = bpy.data.meshes.new('heap'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel())
        me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel())
        me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, len(f) * 3, 3, dtype=np.int32))
        me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
        a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([lin(c), r]).astype(np.float32).ravel())
        return me


def periodic(n, freq, seed, octaves=4, beta=1.9):
    """tileable noise in 0..1 through a filtered spectrum"""
    rng = np.random.default_rng(seed); w = np.fft.fft2(rng.standard_normal((n, n)))
    k = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]) * n
    g = np.where(k < freq, 0, (np.maximum(k, 1e-6) / freq) ** -beta) * (k < freq * 2 ** octaves)
    h = np.fft.ifft2(w * g).real; h = (h - h.mean()) / h.std()
    return np.clip(h * .2 + .5, 0, 1)


def samp(tex, p):
    n = len(tex); i = np.floor(p / TILE * n).astype(int) % n; return tex[i[..., 0], i[..., 1]]


def terrain(h, col, n=700, rough=.95):
    H = Heap(); g = np.linspace(-.2, TILE + .2, n); x, y = np.meshgrid(g, g, indexing='ij'); p = np.stack([x, y], -1)
    i = np.arange(n * n).reshape(n, n); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    H.v.append(np.column_stack([x.ravel(), y.ravel(), h(p).ravel()])); H.f.append(np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]))
    H.c.append(col(p).reshape(-1, 3)); H.r.append(np.full(n * n, rough)); H.o = n * n; return H


def blades(rng, pos, z, L, W, lean, col_a, col_b, seg=4, droop=.9, flat=0.):
    """curved leaf strips; lean 0 upright .. 1 lying"""
    K = len(pos); a = rng.uniform(0, 2 * np.pi, K); t = np.linspace(0, 1, seg + 1); V = np.zeros((K, (seg + 1) * 2, 3)); C = np.zeros_like(V)
    d = np.stack([np.cos(a), np.sin(a), 0 * a], 1); side = np.stack([-np.sin(a), np.cos(a), 0 * a], 1); twist = rng.uniform(-.7, .7, K)
    side = norm(side + A(0, 0, 1) * twist[:, None]); ang0 = lean * np.pi / 2 * .96; p = np.column_stack([pos, z]); step = L / seg
    for j, tt in enumerate(t):
        w = W * (1 - tt ** 2.2) * (.55 + .9 * min(tt * 3, 1) * .5) + 1e-4
        V[:, j * 2] = p - side * w[:, None]; V[:, j * 2 + 1] = p + side * w[:, None]
        k = col_a + (col_b - col_a) * tt ** .8; C[:, j * 2] = k; C[:, j * 2 + 1] = k * 1.06
        th = np.minimum(ang0 + droop * tt * (1 - flat), np.pi * .56)
        p = p + d * (np.sin(th) * step)[:, None] + A(0, 0, 1) * (np.cos(th) * step)[:, None]; p[:, 2] = np.maximum(p[:, 2], z + .002)
    f = []
    for j in range(seg): b = j * 2; f += [[b, b + 1, b + 3], [b, b + 3, b + 2]]
    return V, np.array(f), C


def pebbles(rng, pos, z, r, sink, cols):
    """stones, squashed, worn, sunk into the ground; small ones get few faces"""
    big = r > .011
    if big.any() and not big.all():
        return [x for k in (big, ~big) for x in pebbles(rng, pos[k], z[k], r[k], sink[k], cols)]
    import skimage.measure as M
    g = np.linspace(-1.3, 1.3, 12 if big.all() else 5); X = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1); vs, fs, _, _ = M.marching_cubes(np.linalg.norm(X, axis=-1), 1., spacing=(g[1] - g[0],) * 3); vs = norm(vs - 1.3)
    K = len(pos); sq = np.stack([rng.uniform(.75, 1.3, K), rng.uniform(.75, 1.3, K), rng.uniform(.42, .75, K)], 1); a = rng.uniform(0, 6.28, K); V = np.zeros((K, len(vs), 3))
    q = (vs[None] + rng.uniform(0, 40, (K, 1, 3))).reshape(-1, 3); bump = ((fbm(q * 1.3, 2) - .5) * 1.1).reshape(K, -1); fac = np.minimum(1, .82 + bump * .5)
    v = vs[None] * (fac[..., None]) * sq[:, None] * r[:, None, None]; c, s = np.cos(a)[:, None], np.sin(a)[:, None]
    V[..., 0] = v[..., 0] * c - v[..., 1] * s + pos[:, :1]; V[..., 1] = v[..., 0] * s + v[..., 1] * c + pos[:, 1:]; V[..., 2] = v[..., 2] + (z + r * sq[:, 2] * (1 - 2 * sink))[:, None]
    C = cols[rng.integers(0, len(cols), K)][:, None] * (rng.uniform(.75, 1.2, (K, 1, 1)) * (.8 + .4 * fbm(q * 4, 3).reshape(K, -1, 1)))
    return [(V, fs, C)]


def round_leaves(rng, pos, z, r, cols, n=9, tilt=.5, notch=.0, dome=.25):
    K = len(pos); t = np.linspace(0, 2 * np.pi, n, endpoint=False); a = rng.uniform(0, 6.28, K)
    rad = 1 - notch * np.exp(-((t - np.pi) / .5) ** 2); ring = np.stack([np.cos(t) * rad, np.sin(t) * rad, 0 * t - dome], 1); vs = np.concatenate([[[0, 0, 0]], ring]); f = np.array([[0, i + 1, (i + 1) % n + 1] for i in range(n)])
    N = norm(np.column_stack([rng.normal(0, tilt, (K, 2)), np.ones(K)])); X = norm(np.column_stack([np.cos(a), np.sin(a), 0 * a]) - N * (N[:, :1] * np.cos(a)[:, None] + N[:, 1:2] * np.sin(a)[:, None])); Y = np.cross(N, X)
    V = (vs[None, :, :1] * X[:, None] + vs[None, :, 1:2] * Y[:, None] + vs[None, :, 2:] * N[:, None]) * r[:, None, None] + np.column_stack([pos, z])[:, None]
    C = np.repeat(cols[rng.integers(0, len(cols), K)][:, None] * rng.uniform(.8, 1.2, (K, 1, 1)), n + 1, 1); C[:, 0] *= 1.25
    return V, f, C


# ---------- tiles ----------
def turf():
    rng = np.random.default_rng(11); hm = periodic(1024, 3, 1); patch = periodic(1024, 2, 2, 3); wet = periodic(1024, 5, 3)
    h = lambda p: samp(hm, p) * .03; soil = lambda p: hexc('4a3a26') * (.6 + .7 * samp(wet, p))[..., None]
    H = terrain(h, soil); U = lambda k: rng.uniform(0, TILE, (k, 2))
    def sow(k, L, W, lean, a, b, keep=lambda q: 1., droop=.9, flat=0.):
        p = U(k); p = p[rng.random(k) < keep(samp(patch, p))]; n = len(p); j = rng.uniform(.72, 1.22, (n, 1)); hue = rng.normal(0, .035, (n, 1)) * A(1.2, .3, -.4)
        H.add(*blades(rng, p, h(p), rng.uniform(*L, n), rng.uniform(*W, n), rng.uniform(*lean, n), hexc(a) * j + hue, hexc(b) * j + hue, droop=droop, flat=flat), .7)
    sow(26000, (.05, .13), (.0012, .0022), (.75, 1.), '8a7a4c', 'b9a56c', flat=.8)                       # dead thatch
    sow(60000, (.05, .12), (.0016, .003), (.2, .85), '37491f', '6f8a34')                                   # fine fescue
    sow(26000, (.07, .16), (.0025, .0042), (.25, .8), '3b5220', '7d9a3e', lambda q: np.clip(q * 2.2 - .4, 0, 1))   # broad meadow grass
    sow(9000, (.06, .12), (.002, .0034), (.4, .9), '7c7a3a', 'b7a860', lambda q: np.clip(1.5 - q * 2.2, 0, 1))      # yellowed
    c = U(900); c = c[samp(patch, c) < .46]; n = len(c); trio = np.repeat(c, 3, 0); a = np.tile([0, 2.094, 4.189], n) + np.repeat(rng.uniform(0, 6, n), 3); r = np.repeat(rng.uniform(.006, .012, n), 3)
    p = trio + np.stack([np.cos(a), np.sin(a)], 1) * r[:, None] * .95
    H.add(*round_leaves(rng, p, h(p) + np.repeat(rng.uniform(.035, .06, n), 3), r, np.array([hexc('4f7a35'), hexc('5f8a3f'), hexc('46702f')]), tilt=.22), .6)   # clover
    for x in U(26):                                                                                           # plantain rosettes
        k = rng.integers(6, 10); an = np.linspace(0, 6.28, k, endpoint=False) + rng.uniform(0, 1); q = np.repeat(x[None], k, 0); V, f, C = blades(rng, q, h(q) + .02, rng.uniform(.06, .11, k), rng.uniform(.011, .017, k), rng.uniform(.75, .95, k), hexc('48652c') * np.ones((k, 1)), hexc('6d8a45') * np.ones((k, 1)), droop=.35); H.add(V, f, C, .55)
    return H, .13


def path():
    rng = np.random.default_rng(12); a, b, c, fine = periodic(1024, 2, 5, 3), periodic(1024, 7, 6), periodic(1024, 3, 7, 5, 1.5), periodic(1024, 70, 8, 3, .8)
    h = lambda p: samp(a, p) * .035 + samp(b, p) * .02 + samp(fine, p) * .008
    def soil(p):
        k = np.clip(samp(c, p) * 1.3 - .15, 0, 1)[..., None]; return (hexc('86725a') * (1 - k) + hexc('ab9778') * k) * (.74 + .5 * samp(fine, p))[..., None]
    H = terrain(h, soil, 1100); U = lambda k: rng.uniform(0, TILE, (k, 2)); stone = np.array([hexc(x) for x in ('a39a8a', '8b8377', 'b8ad98', '776e63', '9c8a70', 'c4bba8')])
    r = np.concatenate([.002 * (1 - rng.random(42000)) ** (-.44), rng.uniform(.012, .034, 420)]); r = np.minimum(r, .045); p = U(len(r))
    k = (r > .012) | (samp(b, p) > .36); p, r = p[k], r[k]; [H.add(*x, .8) for x in pebbles(rng, p, h(p), r, rng.uniform(.35, .75, len(r)), stone)]
    p = U(2600); n = len(p); j = rng.uniform(.8, 1.15, (n, 1)); H.add(*blades(rng, p, h(p) + .002, rng.uniform(.02, .11, n), rng.uniform(.0011, .002, n), np.ones(n), hexc('b99c5c') * j, hexc('d8bf80') * j, seg=3, droop=0, flat=1), .75)  # dropped straw
    p = U(1500); p = p[samp(c, p) > .62]; n = len(p); H.add(*blades(rng, p, h(p), rng.uniform(.03, .07, n), rng.uniform(.0014, .0024, n), rng.uniform(.3, .9, n), hexc('4b5a28') * np.ones((n, 1)), hexc('859548') * np.ones((n, 1))), .7)
    return H, .085


def soil():
    rng = np.random.default_rng(13); a, b, fine = periodic(1024, 3, 9, 3), periodic(1024, 12, 10), periodic(1024, 30, 11, 4, 1.4); x0 = lambda p: np.abs(((p[..., 0] / TILE * 20) % 1) - .5) * 2
    h = lambda p: samp(a, p) * .03 + samp(b, p) * .035 + samp(fine, p) * .01 + (1 - x0(p)) * .02
    H = terrain(h, lambda p: (hexc('5d472f') * .55 + hexc('7d6343') * (.5 * samp(b, p) + .4 * samp(a, p))[..., None]) * (.7 + .5 * samp(fine, p))[..., None], 1100)
    U = lambda k: rng.uniform(0, TILE, (k, 2)); r = .005 * (1 - rng.random(5200)) ** (-.38); r = np.minimum(r, .035); p = U(len(r)); clod = np.array([hexc(c) for c in ('6b5338', '7c6244', '5a452e', '8d7353')]); [H.add(*x, .97) for x in pebbles(rng, p, h(p), r, rng.uniform(.3, .6, len(r)), clod)]
    for L, W, k, c0, c1 in ((( .05, .24), (.0014, .0028), 15000, 'a98a4c', 'd3b56e'), ((.03, .1), (.002, .004), 5000, '8b7142', 'b99a5b')):
        p = U(k); n = len(p); j = rng.uniform(.75, 1.15, (n, 1)); H.add(*blades(rng, p, h(p) + rng.uniform(.002, .02, n), rng.uniform(*L, n), rng.uniform(*W, n), rng.uniform(.93, 1.02, n), hexc(c0) * j, hexc(c1) * j, seg=3, droop=.1, flat=1), .75)
    p = U(5200); p = p[x0(p) < .3]; n = len(p); H.add(*blades(rng, p, h(p), rng.uniform(.05, .11, n), rng.uniform(.0018, .0026, n), rng.uniform(0, .25, n), hexc('9c7c40') * np.ones((n, 1)), hexc('cbab62') * np.ones((n, 1)), droop=.1), .75)   # stubble
    return H, .14


def litter():
    """the floor of a beech and oak wood: last year's leaves, twigs, mast, cushions of moss"""
    rng = np.random.default_rng(14); a, b, c, fine = periodic(1024, 2, 15, 3), periodic(1024, 6, 16), periodic(1024, 3, 17, 5, 1.5), periodic(1024, 50, 18, 3, .9); h = lambda p: samp(a, p) * .03 + samp(b, p) * .02 + samp(fine, p) * .006
    H = terrain(h, lambda p: (hexc('4a3626') * (1 - samp(c, p)[..., None]) + hexc('6d5238') * samp(c, p)[..., None]) * (.6 + .6 * samp(fine, p))[..., None], 900); U = lambda k: rng.uniform(0, TILE, (k, 2)); cols = np.array([hexc(x) for x in ('8a5a34', 'a8713f', '7a4b2e', 'b98a50', '6b4630', 'c79c62', '94683c')])
    for k, r, lift in ((2700, (.030, .050), .004), (2700, (.028, .046), .013), (1500, (.026, .042), .022)):                  # leaves, three layers of them
        p = U(k); n = len(p); t = np.linspace(0, 2 * np.pi, 10, endpoint=False); rad = (.62 + .38 * np.abs(np.cos(t))) * (1 + .06 * np.cos(t * 5)); R = rng.uniform(*r, n); an = rng.uniform(0, 6.28, n); nn = norm(np.column_stack([rng.normal(0, .34, (n, 2)), np.ones(n)])); X = np.column_stack([np.cos(an), np.sin(an), 0 * an]); X = norm(X - nn * (X * nn).sum(1)[:, None]); Y = np.cross(nn, X); curl = rng.uniform(-.35, .5, n)
        ring = np.stack([np.cos(t) * rad, np.sin(t) * rad * .62], 1); vs = np.concatenate([[[0, 0]], ring]); V = (vs[None, :, :1] * X[:, None] + vs[None, :, 1:] * Y[:, None] + (curl[:, None] * (vs[None, :, 1] ** 2 * 1.6 + .25 * vs[None, :, 0] ** 2))[..., None] * nn[:, None]) * R[:, None, None] + np.column_stack([p, h(p) + lift])[:, None]; f = np.array([[0, i + 1, (i + 1) % 10 + 1] for i in range(10)])
        C = np.repeat(cols[rng.integers(0, len(cols), n)][:, None] * rng.uniform(.72, 1.2, (n, 1, 1)), 11, 1); C[:, 0] *= .72; H.add(V, f, C, .82)
    k = 420; p = U(k); H.add(*blades(rng, p, h(p) + .022, rng.uniform(.05, .20, k), rng.uniform(.0016, .0035, k), np.ones(k), hexc('4d3a2a') * np.ones((k, 1)), hexc('6e573f') * np.ones((k, 1)), seg=4, droop=0, flat=1), .9)             # twigs
    m = U(52000); m = m[samp(b, m) > .56]; n = len(m); j = rng.uniform(.7, 1.25, (n, 1)); H.add(*blades(rng, m, h(m) + .014 + .03 * np.clip(samp(b, m) - .56, 0, 1), rng.uniform(.014, .030, n), rng.uniform(.002, .0036, n), rng.uniform(.0, .6, n), hexc('3c5a1c') * j, hexc('8fa83c') * j, seg=2, droop=.5), .9)   # moss
    q = U(2400); q = q[samp(a, q) > .5]; n = len(q); H.add(*blades(rng, q, h(q) + .01, rng.uniform(.04, .09, n), rng.uniform(.0014, .0026, n), rng.uniform(.2, .8, n), hexc('4d6a2a') * np.ones((n, 1)), hexc('87a044') * np.ones((n, 1))), .7); return H, .11


# ---------- photograph ----------
def shoot(kind, size, spp, hmax):
    s = bpy.context.scene; m = bpy.data.materials['m']; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; out = N('ShaderNodeOutputMaterial'); e = N('ShaderNodeEmission'); L = nt.links.new; L(e.outputs[0], out.inputs[0])
    att = N('ShaderNodeVertexColor'); att.layer_name = 'col'; geo = N('ShaderNodeNewGeometry')
    if kind == 'col': L(att.outputs[0], e.inputs[0])
    elif kind == 'rgh': L(att.outputs[1], e.inputs[0])
    elif kind == 'nrm':
        # leaves are single sheets: always use the side that faces the camera
        a = N('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5,) * 3; a.inputs[2].default_value = (.5,) * 3; L(geo.outputs['Normal'], a.inputs[0]); L(a.outputs[0], e.inputs[0])
    elif kind == 'hgt':
        x = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], x.inputs[0]); d = N('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = hmax; L(x.outputs[2], d.inputs[0]); L(d.outputs[0], e.inputs[0])
    else:
        nt.nodes.remove(e); d = N('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.35, .35, .35, 1); L(d.outputs[0], out.inputs[0])
    s.cycles.samples = spp; s.cycles.max_bounces = 3 if kind == 'sky' else 0; s.cycles.use_denoising = kind == 'sky'
    f = f'/tmp/_g_{os.getpid()}_{kind}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); os.remove(f)
    return a.reshape(size, size, 4)[::-1, :, :3]


if __name__ == '__main__':
    name, outd = sys.argv[1], sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THREADS', 4))
    s.render.resolution_x = s.render.resolution_y = size; s.render.resolution_percentage = 100; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; s.view_settings.view_transform = 'Raw'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    H, hmax = globals()[name](); me = H.mesh(); o = bpy.data.objects.new('o', me); s.collection.objects.link(o); m = bpy.data.materials.new('m'); m.use_nodes = True; me.materials.append(m); print(name, len(me.polygons), 'faces')
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = TILE; co = bpy.data.objects.new('c', cam); co.location = (TILE / 2, TILE / 2, 2); s.collection.objects.link(co); s.camera = co
    col = shoot('col', size, 12, hmax); nrm = shoot('nrm', size, 12, hmax) * 2 - 1; hgt = shoot('hgt', size, 8, hmax)[..., 0]; rgh = shoot('rgh', size, 4, hmax)[..., 0]; sky = shoot('sky', size, 32, hmax)[..., 0]
    nrm[nrm[..., 2] < 0] *= -1; nrm = nrm / (np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-6); sky = np.clip(sky / np.percentile(sky, 97), 0, 1)
    srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055); q = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)
    os.makedirs(outd, exist_ok=True)
    Image.fromarray(q(np.dstack([srgb(col), hgt])), 'RGBA').save(f'{outd}/{name}_c.avif', quality=72, subsampling='4:4:4', speed=6)
    Image.fromarray(q(np.dstack([nrm[..., 0] * .5 + .5, nrm[..., 1] * .5 + .5, sky, rgh])), 'RGBA').save(f'{outd}/{name}_n.avif', quality=72, subsampling='4:4:4', speed=6)
    Image.fromarray(q(np.hstack([srgb(col), np.dstack([sky] * 3), nrm * .5 + .5]))).save(f'{outd}/{name}_preview.png')
