"""From sculpt to game: skeleton, skin weights, light meshes and baked textures for the two base bodies.

python bodies.py m|f body|faces|hair|all [out]

Both bodies use the same bones by the same names, so every animation, helmet, sword and suit of armour serves both. Only the
joints sit where each body needs them. Armour was sculpted on an older mannequin: `fit` in the body's file says, bone by bone,
how to bring it from there onto this body.
"""
import sys, tempfile, hashlib
from base import *
import visage as V
from hero import HeroBody, HELM_K, HELM_O, NECK
from forge import ndimage, unpack, pack, fast_simplification, measure
from heads import O as OLD_O, SK_C, SK_R

TIPS = 'thumb index middle ring little'.split(); TMP = tempfile.gettempdir(); SEAM = .004
REGIONS = 'neck chest hips shoulder upper fore wrist palm finger thigh knee shin ankle foot'.split()
# dx and y in sheet pixels, z in metres; 'toe' has its height in metres
JOINTS = dict(
    m=dict(pelvis=(0, 872, 0), spine1=(0, 841, -.002), spine2=(0, 807, -.006), chest=(0, 770, -.012), neck=(0, 706, -.032), head=(0, 676, -.008), clav=(9.5, 722, .010), arm=(70, 728, -.012), fore=(108.8, 784.6, -.016), thigh=(33, 881, -.002), shin=(39.3, 1000, .004), foot=(48.7, 1152, -.020), toe=(54.4, .022, .112)),
    f=dict(pelvis=(0, 887, 0), spine1=(0, 858, -.002), spine2=(0, 826, -.006), chest=(0, 791, -.010), neck=(0, 739, -.027), head=(0, 707, -.008), clav=(8, 756, .008), arm=(54, 762, -.013), fore=(88.9, 816.8, -.013), thigh=(32, 896, -.002), shin=(35, 1021, .002), foot=(47.1, 1154, -.020), toe=(51.9, .020, .100)))
# how armour has to grow or shrink round each bone: across, or (sideways, up, forward) for the trunk
GIRTH = dict(m=dict(pelvis=(1.02, 1, 1.02), spine1=(1.02, 1, 1.02), spine2=(1.03, 1, 1.03), chest=(1.03, 1, 1.04), neck=(1, 1, 1), clav=(1.03, 1, 1.03), pad=1., arm=1.02, fore=1.02, hand=1., thigh=1.02, shin=1.02, foot=1.02, toe=1.02),
             f=dict(pelvis=(.97, 1, .95), spine1=(.88, 1, .88), spine2=(.82, 1, .86), chest=(.78, .92, .86), neck=(.80, .9, .82), clav=(.78, .9, .84), pad=.80, arm=.78, fore=.78, hand=.84, thigh=.90, shin=.88, foot=.86, toe=.86))


def turn(a, b):
    """shortest rotation from direction a to direction b, as a matrix"""
    a, b = norm(a), norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)


class Rig:
    """joints of one body, and the way old armour gets onto them"""
    def __init__(s, which, f):
        s.f, s.which = f, which; old = HeroBody(); s.old = {n: np.asarray(p, float) for n, _, p in old.all_bones()}; s.order = [(n, p) for n, p, _ in old.all_bones()]; J = s.J = {}; T = JOINTS[which]; o, R = f.hand_frame(); F = f.fingers()
        for n in ('pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head'): J[n] = f.P(*T[n])
        for c, g in SIDE.items():
            m = A(g, 1, 1)
            for n in ('clav', 'arm', 'fore', 'thigh', 'shin', 'foot'): J[n + c] = f.P(*T[n]) * m
            J['pad' + c] = J['arm' + c].copy(); t = T['toe']; J['toe' + c] = A(t[0] * f.s, t[1], t[2]) * m; J['hand' + c] = o * m; h = f.hs; J['grip' + c] = (o + A(.082, 0, -.0465) * h @ R) * m
            for n in TIPS:
                for i in range(3): J[f'{n}{i}{c}'] = (o + F[n][0][i] @ R) * m
        s.tips = {n + c: (o + F[n][0][3] @ R) * A(g, 1, 1) for n in TIPS for c, g in SIDE.items()}; s.fingers = [(f'{n}{i}{c}', f'{n}{i - 1}{c}' if i else 'hand' + c) for c in 'LR' for n in TIPS for i in range(3)]; s.warps()
        s.bones = [(n, p, J[n]) for n, p in s.order + s.fingers]; s.parent = {n: p for n, p, _ in s.bones}

    def warps(s):
        """old mannequin -> this body, one affine map per bone: M (3x3), t"""
        J, O_, G = s.J, s.old, GIRTH[s.which]; W = s.W = {}; f = s.f
        def put(n, M, a, b): W[n] = (M, b - M @ a)                      # keeps old point a on new point b
        up = [('pelvis', 'spine1'), ('spine1', 'spine2'), ('spine2', 'chest'), ('chest', 'neck'), ('neck', 'head')]
        for a, b in up: k = (J[b][1] - J[a][1]) / (O_[b][1] - O_[a][1]); g = G[a]; put(a, np.diag(A(g[0], k if a not in ('chest', 'neck') else g[1], g[2])), O_[a], J[a])
        nxt = dict(arm='fore', fore='hand', hand='grip', thigh='shin', shin='foot')
        for c in 'LR':
            g = G['clav']; put('clav' + c, np.diag(A(*g)), O_['arm' + c], J['arm' + c]); put('grip' + c, np.eye(3), O_['grip' + c], J['grip' + c])
            for a, b in nxt.items(): d0, d1 = O_[b + c] - O_[a + c], J[b + c] - J[a + c]; u = norm(d0); g = G[a]; M = turn(d0, d1) @ (np.eye(3) * g + np.outer(u, u) * (np.linalg.norm(d1) / np.linalg.norm(d0) - g)); put(a + c, M, O_[a + c], J[a + c])
            d0, d1 = O_['fore' + c] - O_['arm' + c], J['fore' + c] - J['arm' + c]; u = norm(d0); g = G['pad']; k = g + .85 * (np.linalg.norm(d1) / np.linalg.norm(d0) - g); put('pad' + c, turn(d0, norm(u * .55 + norm(d1) * .45)) @ (np.eye(3) * g + np.outer(u, u) * (k - g)), O_['arm' + c], J['arm' + c])     # shoulder plates sit between chest and arm, so they turn and shorten about half as much
            put('foot' + c, np.diag(A(G['foot'], J['foot' + c][1] / O_['foot' + c][1], G['foot'])), O_['foot' + c] * A(1, 0, 1), J['foot' + c] * A(1, 0, 1)); put('toe' + c, np.diag(A(G['toe'], J['foot' + c][1] / O_['foot' + c][1], G['toe'])), O_['toe' + c] * A(1, 0, 1), J['toe' + c] * A(1, 0, 1))
        h = f.head.f['skull']; big = lambda p: (p - HELM_O) * HELM_K + HELM_O - A(0, NECK, 0); c0 = big(OLD_O + SK_C); r0 = SK_R * HELM_K; c1 = A(*h[0]) + A(0, f.head.y, 0); r1 = A(*h[1]); s.hair = (np.diag(r1 / r0), c1 - r1 / r0 * c0); k = A(.93, .91, .93); W['head'] = (np.diag(k), c1 - k * c0); s.seat = [[round(float(x), 5) for x in v] for v in (c1, r1)]
        for n, p in s.order:
            if n in J: continue
            a = {'cloak': 'chest', 'skirt': 'pelvis'}.get(n[:5]); W[n] = W[a] if a else s.hair; J[n] = W[n][0] @ s.old[n] + W[n][1]

    # ---------- skin weights ----------
    def ends(s):
        """a line for each bone that moves the body"""
        J = s.J; seg_ = lambda a, b: (J[a], J[b]); D = {a: seg_(a, b) for a, b in (('pelvis', 'spine1'), ('spine1', 'spine2'), ('spine2', 'chest'), ('chest', 'neck'), ('neck', 'head'))}; D['head'] = (J['head'], J['head'] + A(0, .16, .01))
        for c in 'LR':
            for a, b in (('clav', 'arm'), ('arm', 'fore'), ('fore', 'hand'), ('hand', 'middle0'), ('thigh', 'shin'), ('shin', 'foot'), ('foot', 'toe')): D[a + c] = seg_(a + c, b + c)
            D['toe' + c] = (J['toe' + c], J['toe' + c] + A(0, -.004, .055))
            for n in TIPS: D[f'{n}0{c}'] = seg_(f'{n}0{c}', f'{n}1{c}'); D[f'{n}1{c}'] = seg_(f'{n}1{c}', f'{n}2{c}'); D[f'{n}2{c}'] = (J[f'{n}2{c}'], s.tips[n + c])
        return D


# ---------- meshes ----------
def march(fn, lo, hi, h, B=12):
    """marching cubes where the surface is, and nowhere else. The sculpt is the same on both sides, so only x > 0 is measured"""
    lo = A(0, *lo[1:]); N = np.ceil((np.asarray(hi) - lo) / (h * B)).astype(int); c = np.stack(np.meshgrid(*[np.arange(n) for n in N], indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([fn(lo + (x + .5) * B * h) for x in np.array_split(c, max(1, len(c) // 200000))]); c = c[np.abs(d) < B * h * 1.12 + .006]
    g = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing='ij'), -1).reshape(-1, 3); V_, F_, o = [], [], 0
    for part in np.array_split(c, max(1, len(c) // 120)):
        P = (part[:, None] * B + g[None]).reshape(-1, 3); D = fn(lo + P * h).reshape(len(part), B + 1, B + 1, B + 1).astype(np.float32); D[D == 0] = 1e-9
        for b, q in zip(part, D):
            if q.min() < 0 < q.max(): v, f, _, _ = measure.marching_cubes(q, 0); V_.append(v + b * B); F_.append(f + o); o += len(v)
    v, f = np.concatenate(V_), np.concatenate(F_); v, f = weld(v, f, 1e-3); v = lo + v * h; k = len(v); return weld(np.concatenate([v, v * A(-1, 1, 1)]), np.concatenate([f, f[:, ::-1] + k]), 1e-6)


def weld(v, f, e):
    _, i, inv = np.unique(np.round(v / e).astype(np.int64), axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1)[f]; return v[i], f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]


def thin(v, f, tris, want):
    """fewer triangles, the same on both sides, with more left where `want` is high (0..1)"""
    import bpy
    if len(f) > 160000: v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), 1 - 160000 / len(f), agg=3)
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], f.tolist()); me.update(); o = bpy.data.objects.new('o', me); s.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    w = want(v); g = o.vertex_groups.new(name='w'); q = np.round(np.clip(w, 0, 1) * 20).astype(int)
    for k in np.unique(q): g.add(np.where(q == k)[0].tolist(), float(k) / 20, 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f); m.vertex_group = 'w'; m.invert_vertex_group = True; m.vertex_group_factor = 1.; m.use_symmetry = True; m.symmetry_axis = 'X'; m.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V2 = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', V2); e.calc_loop_triangles(); F2 = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', F2); return V2.reshape(-1, 3).astype(float), F2.reshape(-1, 3)


def settle(fn, v, f, h, rounds=3, relax=.35):
    """vertices slide apart evenly, then back onto the sculpt"""
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); cnt = np.bincount(e[:, 0], minlength=len(v))[:, None]; u, c = np.unique(np.sort(e[: len(e) // 2], 1), axis=0, return_counts=True); rim = np.zeros(len(v), bool); rim[u[c == 1].ravel()] = True
    for i in range(rounds):
        if relax: a = np.zeros_like(v); np.add.at(a, e[:, 0], v[e[:, 1]]); n = Piece.grad(fn, v, h); d = a / np.maximum(cnt, 1) - v; d -= n * (d * n).sum(1)[:, None]; v = v + d * relax * ~rim[:, None]
        for _ in range(2): v = v - Piece.grad(fn, v, h * .5) * np.clip(fn(v), -h * 2, h * 2)[:, None]
    return v


def cut(v, f, y, above):
    """throws away one side of a level plane, with a clean edge along it"""
    s = (v[:, 1] - y) * (1 if above else -1); out, new, key = [], [], {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in key: t = s[a] / (s[a] - s[b]); key[k] = len(v) + len(new); new.append(v[a] + (v[b] - v[a]) * t)
        return key[k]
    for t in f:
        i = [k for k in range(3) if s[t[k]] >= 0]
        if len(i) == 3: out.append(t)
        elif len(i) == 1: a, b, c = t[i[0]], t[(i[0] + 1) % 3], t[(i[0] + 2) % 3]; out.append([a, mid(a, b), mid(a, c)])
        elif len(i) == 2: k = 3 - sum(i); a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; p, q = mid(a, b), mid(a, c); out += [[p, b, c], [p, c, q]]
    v = np.concatenate([v, np.array(new).reshape(-1, 3)]); u, inv = np.unique(np.array(out), return_inverse=True); return v[u], inv.reshape(-1, 3)


class Ready(Piece):
    """a piece whose mesh exists already"""
    def __init__(s, name, paint, skin, fn, v, f, h, **k): super().__init__(name, paint, skin, fn, cull=False, **k); s.v = v; s.f = f; s.n = Piece.grad(fn, v, h * .6); s.q = v
    def build(s): return s


def kept(name, make):
    """slow steps are kept between runs. Delete the files in the temp folder after changing a sculpt"""
    p = f'{TMP}/{name}.npz'
    if not os.path.exists(p): np.savez(p, **make())
    return dict(np.load(p))


class Sculpt:
    """one body with one face"""
    def __init__(s, which, face=None):
        f = s.f = (Male if which == 'm' else Female)(); s.which = which; s.nr = face or 0; f.details = (male_details if which == 'm' else female_details)(f); base = V.FACES[which][0]; f.head = V.Head(base, f.Y(f.eye_y)); s.rig = Rig(which, f); f.head = V.Head(V.FACES[which][face or 0], f.Y(f.eye_y)); s.key = hashlib.md5(b''.join(open(x, 'rb').read() for x in ('base.py', 'figure.py', 'visage.py'))).hexdigest()[:6]
        s.bp = flesh(f, SKIN_M if which == 'm' else SKIN_F); s.hp = f.head.paint()

    def paint(s, x):
        """body below, head above, one running into the other round the neck"""
        f = s.f; P = x['p']; up = P[:, 1] > f.neck_y - .034; out = [np.empty((len(P), 3)), np.zeros(len(P)), np.zeros(len(P)), np.zeros(len(P)), np.zeros(len(P))]; sub = lambda m: {q: v[m] for q, v in x.items()}
        def put(m, r, k=None):
            for o, v in zip(out, r): v = np.broadcast_to(np.asarray(v, float).T, o[m].T.shape).T; o[m] = v if k is None else (o[m].T * (1 - k) + v.T * k).T
        if (~up).any(): put(~up, s.bp(sub(~up)))
        if up.any(): q = sub(up); put(up, s.bp(q)); put(up, s.hp(q), ss(f.neck_y - .030, f.neck_y + .026, P[up, 1] + .35 * np.maximum(P[up, 2] - .03, 0)))
        return out

    # ---------- weights ----------
    def heat(s):
        """bone heat from Blender on a medium mesh of the whole figure, looked up later by place and direction"""
        import bpy
        def make():
            f = s.f; v, t = march(f.full, (0, -.01, -.3), (1.0, 1.95, .3), .005); v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), 1 - 60000 / len(t), agg=3); sw = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); D = s.rig.ends()
            bpy.ops.wm.read_factory_settings(use_empty=True); C = bpy.context; sc = C.scene; k = 10.; me = bpy.data.meshes.new('m'); me.from_pydata((sw(v) * k).tolist(), [], t.tolist()); me.update(); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); am = bpy.data.armatures.new('a'); ao = bpy.data.objects.new('a', am); sc.collection.objects.link(ao); C.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
            for n, (a, b) in D.items(): e = am.edit_bones.new(n); e.head = (sw(a) * k).tolist(); e.tail = (sw(b) * k).tolist()
            bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(True); ao.select_set(True); C.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); names = list(D); W = np.zeros((len(v), len(names)), np.float32); ix = {g.index: names.index(g.name) for g in o.vertex_groups}
            for q in me.vertices:
                for g in q.groups: W[q.index, ix[g.group]] = g.weight
            bad = W.sum(1) < .2; print('heat: no weight on', int(bad.sum()), 'of', len(v)); return dict(v=v, f=t, W=W, n=Piece.grad(f.full, v.astype(float), .003), names=np.array(names))
        H = kept(f'heat_{s.which}_{s.key}_{hashlib.md5(repr(sorted((k, tuple(np.round(p, 5))) for k, p in s.rig.J.items())).encode()).hexdigest()[:6]}', make); return H

    def weights(s):
        from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix
        H = s.heat(); v, W, t = H['v'].astype(float), H['W'].astype(float), H['f']; names = [str(n) for n in H['names']]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); M = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr(); M.data[:] = 1; deg = np.asarray(M.sum(1)); hand = np.isin(names, [n for n in names if n[:-2] in TIPS or n[:4] == 'hand']); near = W[:, hand].sum(1); W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
        for _ in range(14): B = np.asarray(M @ W) / deg; k = .5 * (1 - .85 * np.clip(near * 1.5, 0, 1))[:, None]; W = W * (1 - k) + B * k                                         # gentler folds, fingers stay crisp
        T = cKDTree(np.column_stack([v, H['n'] * .012]))
        def skin(p):
            n = Piece.grad(s.f.full, p, .003); d, i = T.query(np.column_stack([p, n * .012]), k=5); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1, keepdims=True); return names, (W[i] * w[..., None]).sum(1)
        return skin

    # ---------- how fine where ----------
    def want(s, v):
        """1 = keep every triangle you can: hands, feet and the places that bend"""
        J = s.rig.J; ax = np.abs(v[:, 0]); q = np.column_stack([ax, v[:, 1], v[:, 2]]); near = lambda n, r: np.exp(-(np.linalg.norm(q - J[n + 'L'], axis=1) / r) ** 2); h = J['handL']; d = norm(J['middle0L'] - h); w = .18 + .20 * near('fore', .07) + .18 * near('shin', .08) + .20 * near('arm', .10) + .14 * near('thigh', .10); w = np.maximum(w, .66 * ss(-.005, .035, (q - h) @ d) * (ax > .3)); w = np.maximum(w, .55 * np.exp(-((v[:, 1] - s.f.neck_y) / .014) ** 2)); return np.maximum(w, .42 * ss(.085, .055, v[:, 1]) * ss(-.02, .06, v[:, 2]))

    def body_mesh(s, tris):
        f = s.f; hem, f.hem = f.hem, 0.                                # the edge of the cloth is painted and baked, it needs no triangles
        R = kept(f'raw_{s.which}_{s.key}', lambda: dict(zip('vf', march(f.full, (0, -.01, -.3), (1.0, f.neck_y + .03, .3), .0025)))); v, t = thin(R['v'], R['f'], tris, s.want); v = settle(f.full, v, t, .003); f.hem = hem; return cut(v, t, f.neck_y + SEAM, False)

    def head_want(s, v):
        q = s.f.head.local(v); f = s.f.head.f; g = lambda c, r: np.exp(-(((q - A(*c)) / A(*r)) ** 2).sum(1)); e = f['eye']; return np.clip(.10 + .55 * g((e[0], .002, .078), (.026, .016, .03)) + .45 * g((0, f['nose']['tip'], .105), (.020, .020, .03)) + .40 * g((0, f['lips']['y'], .09), (.036, .018, .03)) + .30 * g(f['ear']['c'], (.02, .036, .026)) - .06 * ss(.05, .08, q[:, 1]) + .45 * np.exp(-((v[:, 1] - s.f.neck_y) / .014) ** 2), 0, 1)

    def head_mesh(s, tris):
        f = s.f; fn = lambda p: f.full(p); y = f.neck_y - .03; top = f.Y(f.eye_y) + .16; R = kept(f'head_{s.which}{s.nr}_{s.key}', lambda: dict(zip('vf', march(fn, (0, y, -.16), (.13, top, .14), .0016)))); v, t = R['v'], R['f']; k = (v[t][:, :, 1].min(1) > y + .004) & (np.abs(v[t][:, :, 0]).max(1) < .126); t = t[k]; u, t = np.unique(t, return_inverse=True); v, t = thin(v[u], t.reshape(-1, 3), tris, s.head_want); v = settle(fn, v, t, .002, relax=.2); return cut(v, t, f.neck_y - SEAM, True)

    def region(s, p):
        """which part of the body a triangle belongs to, so that it can be left out under armour"""
        J = s.rig.J; q = np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]]); R = np.full(len(p), REGIONS.index('chest')); along = lambda a, b: ((q - J[a + 'L']) @ (J[b + 'L'] - J[a + 'L'])) / ((J[b + 'L'] - J[a + 'L']) ** 2).sum(); o, H = s.f.hand_frame(); f = s.f
        dx, y = q[:, 0] / f.s, f.floor - q[:, 1] / f.s; r = np.column_stack([dx - f.A0[0], y - f.A0[1]]); t, w = r @ f.Ad, r @ f.An; arm = (dx > f.A0[0] - 2 + 14 * ss(f.shoulder_y[1] - 14, f.shoulder_y[1] + 40, y)) & (y < f.floor - 150) & (t > 8); set_ = lambda k, n: R.__setitem__(k, REGIONS.index(n))
        set_(q[:, 1] < J['spine1'][1], 'hips'); set_(y > f.crotch + 4, 'thigh'); set_(along('thigh', 'shin') > .62, 'knee'); set_(along('shin', 'foot') > .18, 'shin'); set_(along('shin', 'foot') > .62, 'ankle'); set_(q[:, 1] < J['footL'][1] + .015, 'foot'); set_((q[:, 1] > J['neck'][1] - .012 + .60 * np.maximum(-q[:, 2] - .06, 0)) & ~arm, 'neck')
        set_(arm, 'shoulder'); a, b = along('arm', 'fore'), along('fore', 'hand'); set_(arm & (a > .55), 'upper'); set_(arm & (b > .04), 'fore'); set_(arm & (b > .62), 'wrist'); h = (q - o) @ H.T; set_(arm & (h[:, 0] > .004), 'palm'); F = f.fingers(); fg = np.zeros(len(p), bool)
        for n, (Jf, rf) in F.items(): i = 0 if n != 'thumb' else 1; fg |= (np.min([seg(h, Jf[k], Jf[k + 1], rf * 1.35, rf * 1.35) for k in range(i, 3)], axis=0) < 0) & ((h - Jf[i]) @ norm(Jf[i + 1] - Jf[i]) > .006)
        set_(arm & fg, 'finger'); return R

    # ---------- files ----------
    def finish(s, path, parts=False, **meta):
        """names only the bones a model needs, and sorts the body's triangles by region"""
        m, b = unpack(path); names = [x['n'] for x in m['bones']]; use = np.unique(b['si'][b['sw'] > 0]) if not parts else np.arange(len(names)); m = {k: v for k, v in m.items() if k != 'buffers'}
        if not parts: lut = np.zeros(len(names), np.uint8); lut[use] = np.arange(len(use)); b['si'] = lut[b['si']] * (b['sw'] > 0); m['bones'] = [dict(n=names[i], p=-1, t=m['bones'][i]['t']) for i in use]
        else:
            t = b['idx'].reshape(-1, 3); r = s.region(b['pos'].reshape(-1, 3)[t].mean(1).astype(float)); leg = np.array([n.startswith(('thigh', 'pelvis', 'shin')) for n in names])[b['si'].reshape(-1, 4)[t[:, 0], 0]]; r[leg & np.isin(r, [REGIONS.index(k) for k in ('shoulder', 'upper', 'fore', 'wrist', 'palm', 'finger')])] = REGIONS.index('hips'); o = np.argsort(r, kind='stable'); b['idx'] = t[o].ravel(); n = np.bincount(r, minlength=len(REGIONS)); at = np.r_[0, np.cumsum(n)]; m['regions'] = {k: [int(at[i] * 3), int(n[i] * 3)] for i, k in enumerate(REGIONS)}; s.fitting(m)
        pack(path, dict(m, **meta), **b); return m

    def fitting(s, m):
        """how things made on the old mannequin get onto this body, as numbers for the game"""
        flat = lambda W: [round(float(x), 5) for x in np.column_stack([W[0], W[1]]).ravel()]; m['fit'] = [flat(s.rig.W[n]) for n, _ in s.rig.order]; m['crown'] = flat(s.rig.hair); m['old'] = [round(float(x), 5) for n, _ in s.rig.order for x in s.rig.old[n]]; m['seat'] = s.rig.seat

    def refit(s, out):
        """only the numbers of the fitting, after changing GIRTH or warps"""
        p = f'{out}/{s.which}_body.bin'; m, b = unpack(p); m = {k: v for k, v in m.items() if k != 'buffers'}; s.fitting(m); pack(p, m, **b)

    def body(s, out, tris=8900, size=2048):
        v, t = s.body_mesh(tris); hv, ht = s.head_mesh(3250); p = Ready('body', s.paint, s.weights(), s.f.full, v, t, .003); n = f'{s.which}_body'; forge(n, [p], s.rig.bones, out, size, dict(skin=SKIN_M if s.which == 'm' else SKIN_F, body=s.which), occluder=cut(hv, ht, s.f.neck_y + SEAM + .001, True)); print(s.finish(f'{out}/{n}.bin', True)['regions'])

    def face(s, out, tris=3250, size=1024):
        v, t = s.head_mesh(tris); bv, bt = s.body_mesh(8900); h = s.f.head.f; p = Ready('face', s.paint, s.weights(), s.f.full, v, t, .002); n = f'{s.which}_face{s.nr}'; forge(n, [p], s.rig.bones, out, size, dict(skin=h['skin'], hair=h['brows'], dyed=1, body=s.which), occluder=cut(bv, bt, s.f.neck_y - SEAM - .001, False)); s.finish(f'{out}/{n}.bin')

    def hair(s, out, tris=2800, size=1024):
        h = V.HAIR[s.which](s.f); y = s.f.Y(s.f.eye_y); g = Piece('hair', h.paint, 'head', h.fn, (-.13, y - .13, -.19), (.13, y + .20, .13), .0016, tris, edge=.006, cull=False); g.solo = True; n = f'{s.which}_hair'; forge(n, [g], s.rig.bones, out, size, dict(hair=h.col[0], dyed=1, body=s.which, seat=s.rig.seat)); s.finish(f'{out}/{n}.bin')


if __name__ == '__main__':
    which, what = sys.argv[1], sys.argv[2]; out = sys.argv[3] if len(sys.argv) > 3 else '../../assets/people'
    if what == 'refit': Sculpt(which).refit(out)
    if what in ('body', 'all'): Sculpt(which).body(out)
    if what in ('hair', 'all'): Sculpt(which).hair(out)
    if what[:4] in ('face', 'all'):
        for i in range(len(V.FACES[which])) if what in ('faces', 'all') else [int(what[4:])]: Sculpt(which, i).face(out)
