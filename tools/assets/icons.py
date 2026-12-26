"""Pictures of everything you can own, taken from the models the hero really wears.

python icons.py [name …] [out=folder]   renders each one (all of them take about two minutes) and puts the sheet together: assets/ui/items.avif
The order is the order in src/ui/icons.ts: ten sets of five pieces, twenty-six weapons, eight charms, then the sealed sack and a handful of coins.
"""
import os, re, sys, json, gzip, struct
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); PEOPLE = os.path.join(HERE, '../../assets/people'); WORLD = os.path.join(HERE, '../../assets/world')
SETS, PIECES = ['warden', 'cantor', 'reaver', 'harrier', 'tithe', 'carter', 'gleaner', 'verderer', 'beater', 'bluebell'], ['helm', 'chest', 'hands', 'legs', 'boots']; CELL, COLS = 176, 8
DT = dict(float32=np.float32, uint32=np.uint32, uint16=np.uint16, uint8=np.uint8, int8=np.int8)
# weapons: (model, turn around the view, shift right, shift up, size). The first one lies at the back
ARMS = dict(
    sword=[('shield', -98, .16, .06, .92), ('sword', 40, -.10, .02, 1)], share=[('lid', 0, .16, .08, .92), ('share', 40, -.10, .02, 1)], leaf=[('fan', -88, .16, .08, .92), ('leaf', 40, -.10, .02, 1)],
    staff=[('staff', 40, 0, 0, 1)], crook=[('crook', 40, 0, 0, 1)], lantern=[('lantern', 40, 0, 0, 1)],
    axes=[('axe2', -38, .04, 0, 1), ('axe', 38, -.04, 0, 1)], hooks=[('hookL', -24, .20, 0, 1), ('hookR', 24, -.20, 0, 1)], mauls=[('maulL', -38, .04, 0, 1), ('maulR', 38, -.04, 0, 1)],
    mace=[('mace', 40, 0, 0, 1)], star=[('star', 40, 0, 0, 1)], hammers=[('hamL', -38, .04, 0, 1), ('hamR', 38, -.04, 0, 1)], great=[('great', 42, 0, 0, 1)], pole=[('pole', 42, 0, 0, 1)], tome=[('tome', 14, .10, .02, 1.5), ('wand', 40, -.10, .02, 1)],
    crossbow=[('crossbow', 40, 0, 0, 1)], short=[('short', 42, 0, 0, 1)], knives=[('dagL', -34, .06, 0, 1), ('dagR', 34, -.06, 0, 1)], greataxe=[('greataxe', 40, 0, 0, 1)], spear=[('spear', 42, 0, 0, 1)], bows=[('bowL', -24, .15, -.02, 1), ('bowR', 24, -.13, .02, 1)],
    longbow=[('quiver', 4, .13, -.22, .82), ('longbow', 40, 0, 0, 1)], poacher=[('quiver', 4, .13, -.22, .82), ('poacher', 40, 0, 0, 1)], muster=[('quiver', 4, .13, -.22, .82), ('muster', 40, 0, 0, 1)], huntbow=[('quiver', 4, .12, -.20, .78), ('huntbow', 40, 0, 0, 1)], javelins=[('javelins', 34, .10, 0, 1), ('javelin', 46, -.12, 0, 1)])
# how each model has to be turned first, so that it points up and shows its broad side
LONG = [(-90, 0, 0)]; SPIN = {}; # what is long gets shorter and thicker, or nobody could make it out this small: (from this height down, length, thickness)
SQUASH = dict(staff=(.55, .36, 1.35), crook=(.62, .36, 1.35), lantern=(.45, .36, 1.35), axe=(.45, .62, 1.12), axe2=(.45, .62, 1.12), maulR=(.40, .62, 1.12), maulL=(.40, .62, 1.12), sword=(9, .84, 1.35), share=(9, .84, 1.25), leaf=(9, .88, 1.25), mace=(.30, .62, 1.2), great=(9, .74, 1.45), pole=(9, .36, 1.7), spear=(1.0, .28, 1.5), greataxe=(.55, .50, 1.2), hamL=(.3, .7, 1.15), hamR=(.3, .7, 1.15), wand=(9, 1.0, 1.8), short=(9, .9, 1.25), dagL=(9, 1, 1.3), dagR=(9, 1, 1.3), star=(.62, .42, 1.12), longbow=(9, .56, 1.5), poacher=(9, .62, 1.5), muster=(9, .55, 1.5), huntbow=(9, .74, 1.4), javelin=(9, .8, 1.5), javelins=(9, .8, 1.5)); FLAT = [(0, 0, -34), (0, -90, 0)]; FACE = dict(shield=FLAT, lid=FLAT, fan=FLAT, quiver=[(0, 180, 0)])
CHARMS = ['feather', 'dolly', 'brass', 'holed', 'key', 'whistle', 'bell', 'token']
NAMES = [f'{s}.{p}' for s in SETS for p in PIECES] + list(ARMS) + CHARMS + ['sack', 'coins']
VIEW = dict(helm=(26, 6), chest=(22, 8), hands=(40, 10), legs=(24, 4), boots=(38, 24))


def read(path):
    """a packed model as plain arrays (the reverse of pack.py)"""
    b = open(path, 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); o = 4 + n; B = {}
    for k, d in m['buffers'].items():
        if 's' not in d: B[k] = np.frombuffer(b, DT[d['t']], d['n'], o + d['o']).copy(); continue
        t = DT[d.get('c', d['t'])]; w = np.dtype(t).itemsize; a = np.frombuffer(np.frombuffer(b, np.uint8, d['n'] * w, o + d['o']).reshape(w, -1).T.tobytes(), t).reshape(-1, d['s']); a = np.cumsum(a, 0, dtype=t).reshape(-1)
        if 'q' in d: lo, hi = np.array(d['q'][0]), np.array(d['q'][1]); a = lo + a.reshape(-1, 3) / 65535 * (hi - lo)
        B[k] = a
    return m, B


def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def turn(p, rx, ry, rz):
    for a, (i, j) in ((rx, (1, 2)), (ry, (2, 0)), (rz, (0, 1))): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); q = p.copy(); q[:, i] = c * p[:, i] - s * p[:, j]; q[:, j] = s * p[:, i] + c * p[:, j]; p = q
    return p


# pieces that show the hand or arm inside them borrow it from the man's body: these regions of it, and what colour a glove has in the game
INSIDE = dict(cantor_hands=['palm', 'finger', 'wrist'], reaver_hands=['palm', 'finger', 'wrist'], harrier_hands=['palm', 'finger', 'wrist'], gleaner_hands=['palm', 'finger', 'wrist'], reaver_chest=['shoulder', 'upper'])
GLOVE = dict(re.findall(r"(\w+_hands): '(#\w{6})'", open(os.path.join(HERE, '../../src/content/fit.ts')).read()))


def worn(B, fit):
    """armour brought from the mannequin it was made on to the body that wears it, the way the game does it"""
    p = np.array(B['pos'], float).reshape(-1, 3); F = np.array(fit, float).reshape(-1, 3, 4); w = B['sw'].reshape(-1, 4) / 255; w /= w.sum(1, keepdims=True); M = np.einsum('vk,vkij->vij', w, F[B['si'].reshape(-1, 4)]); return np.einsum('vij,vj->vi', M[..., :3], p) + M[..., 3]


def hem(m, p):
    """how far (mm) a point of the left hand is inside a fingerless glove. The same as hem() in crowd.ts"""
    at = lambda n: np.array(next(b['t'] for b in m['bones'] if b['n'] == n + 'L')); nm = lambda v: v / np.linalg.norm(v); E, T = [], []
    for f, k, cut in (('thumb', 1, .004), ('index', 0, .026), ('middle', 0, .026), ('ring', 0, .025), ('little', 0, .022)): o = at(f'{f}{k}'); d = nm(at(f'{f}{k + 1}') - o); t = (p - o) @ d; E.append(np.linalg.norm(p - o - np.clip(t, -.03, .09)[:, None] * d, axis=1)); T.append(cut - t)
    v = np.array(T)[np.argmin(E, 0), np.arange(len(p))]; h = at('hand'); return np.minimum(v, (p - h) @ nm(h - at('fore')) + .04) * 1000, (p - h) @ nm(at('middle0') - h) * 1000 + p[:, 2] * 260


def fist(m, B):
    """the left hand closed the way rig.ts closes it round a handle. Without the thumb's own turn: it gets a plain bend"""
    bones = {b['n']: i for i, b in enumerate(m['bones'])}; at = lambda n: np.array(m['bones'][bones[n + 'L']]['t']); nm = lambda v: v / np.linalg.norm(v); p = B['pos'].reshape(-1, 3); w = B['sw'].reshape(-1, 4) / 255; w = w / w.sum(1, keepdims=True); si = B['si'].reshape(-1, 4)
    along = nm(at('middle0') - at('hand')); side = at('index0') - at('little0'); side = nm(side - along * (side @ along)); back = np.cross(side, along); back = back * (1 if back[0] > 0 else -1); M = np.tile(np.eye(4), (len(m['bones']), 1, 1))
    def spin(ax, deg): a = np.radians(deg); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
    for f, bend, ax in [('index', (64, 56, 52), 0), ('middle', (67, 55, 50), 0), ('ring', (66, 51, 55), 0), ('little', (56, 44, 48), 0), ('thumb', (18, 34, 40), 1)]:
        ax = nm(np.cross(along, -back)) if not ax else nm(np.cross(at('thumb2') - at('thumb1'), at('middle1') - at('thumb1'))); T = np.eye(4)
        for k, d in enumerate(bend): j = f'{f}{k}'; R = np.eye(4); R[:3, :3] = spin(ax, d); R[:3, 3] = at(j) - R[:3, :3] @ at(j); T = T @ R; M[bones[j + 'L']] = T
    V = np.einsum('vk,vkij->vij', w, M[si]); return np.einsum('vij,vj->vi', V[:, :3, :3], p) + V[:, :3, 3]


def parts(name):
    """[(model path, points, faces, uv)] as seen from the front: x right, y up, z towards you"""
    g = []
    def add(model, f):
        m, B = read(f'{PEOPLE}/{model}.bin'); p, F = f(np.array(B['pos'], float).reshape(-1, 3), B['idx'].reshape(-1, 3).astype(int)); g.append((f'{PEOPLE}/{model}', p, F, B['uv'].reshape(-1, 2) / 65535))
    if '.' in name:
        s, k = name.split('.'); az, el = VIEW[k]; half = lambda p, F, right: F[(p[F][..., 0].mean(1) > 0) == right]
        if k == 'hands': add(f'{s}_{k}', lambda p, F: (p, half(p, F, True)))
        elif k == 'boots':
            add(f'{s}_{k}', lambda p, F: (p - (.055, 0, 0), half(p, F, True))); add(f'{s}_{k}', lambda p, F: (p + (.055, 0, -.0), half(p, F, False)))
        else: add(f'{s}_{k}', lambda p, F: (p, F[np.abs(p[F][..., 0]).max(1) < .43] if k == 'chest' and s != 'harrier' else F))
        if f'{s}_{k}' in INSIDE:
            m, b = read(f'{PEOPLE}/m_body.bin'); g[0] = (g[0][0], worn(read(f'{PEOPLE}/{s}_{k}.bin')[1], m['fit']), *g[0][2:]); q = fist(m, b) if k == 'hands' else b['pos'].reshape(-1, 3)
            for r in INSIDE[f'{s}_{k}']:
                a, n = m['regions'][r]; F = b['idx'][a:a + n].reshape(-1, 3).astype(int); uv = b['uv'].reshape(-1, 2) / 65535; F = half(q, F, True) if k == 'hands' else F; g += [(f'{PEOPLE}/m_body', q, F, uv)] if r != 'wrist' else []
                if k == 'hands': g.append((f'{PEOPLE}/m_body', q + b['nor'].reshape(-1, 4)[:, :3] / 127 * .0028, F, uv, (GLOVE[f'{s}_{k}'], s == 'gleaner', *hem(m, b['pos'].reshape(-1, 3)))))
        g[:] = [(a, turn(turn(p, 0, -az, 0), el, 0, 0), *r) for a, p, *r in g]
    elif name in ARMS:
        for i, (m, rz, x, y, k) in enumerate(ARMS[name]):
            def pose(p, F):
                for r in FACE.get(m, LONG): p = turn(p, *r)
                p = turn(p, 0, SPIN.get(m, 0), 0)
                if m in SQUASH: h, l, w = SQUASH[m]; p = p * (w, 1, w); p[:, 1] = np.where(p[:, 1] < h, h + (p[:, 1] - h) * l, p[:, 1]); p[:, 1] -= (p[:, 1].max() + p[:, 1].min()) / 2
                return p @ np.array([[np.cos(np.radians(rz)), np.sin(np.radians(rz)), 0], [-np.sin(np.radians(rz)), np.cos(np.radians(rz)), 0], [0, 0, 1]]) * k + (x, y, i * .4), F
            add(m, pose)
    else: add('charm_' + name, lambda p, F: (turn(turn(p, 0, -24, 0), 10, 0, 0), F))
    return g


LOOT = dict(sack=[('pouch', None), ('pouch_tie', '#d8322a')], coins=[('coins', None)])
def loot(name):
    m, B = read(f'{WORLD}/loot.bin'); g = []
    for k, tie in LOOT[name]:
        q = m['props'][k]; lo, hi = np.array(q['lo']), np.array(q['hi']); p = B[k + '.pos'].reshape(-1, 4)[:, :3] / 65535 * (hi - lo) + lo; c = B[k + '.col'].reshape(-1, 4) / 255; c = lin(c[:, :3]) * (.5 + .5 * c[:, 3:]) * (lin(np.array([int(tie[i:i + 2], 16) / 255 for i in (1, 3, 5)])) if tie else 1); g.append((None, turn(turn(p, 0, -20, 0), 24 if name == 'sack' else 58, 0, 0), B[k + '.idx'].reshape(-1, 3).astype(int), (c, B[k + '.mat'].reshape(-1, 4)[:, :3] / 255)))
    return g


def render(names, out):
    import bpy
    from mathutils import Vector
    for name in names:
        bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.render.film_transparent = True; g = parts(name) if name not in LOOT else loot(name); used = np.concatenate([p[np.unique(F)] for _, p, F, *_ in g])
        lo, hi = used.min(0), used.max(0); c = (lo + hi) / 2; span = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.06; books = {}
        for path, p, F, uv, *own in g:
            flat = path is None; col = uv
            q = (p - c) / span; me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1).tolist(), [], F.tolist()); me.update(); u = me.uv_layers.new(name='u'); u.data.foreach_set('uv', (uv[F.ravel()] if not flat else np.zeros((F.size, 2))).astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); o = bpy.data.objects.new('o', me); s.collection.objects.link(o)
            m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); L = nt.links.new
            if flat:
                for nm, v, sock in (('c', col[0], ('Base Color',)), ('m', col[1], ())):
                    q = me.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.c_[v, np.ones(len(v))].astype(np.float32).ravel()); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = nm
                    if nm == 'c': L(a.outputs[0], b.inputs['Base Color'])
                    else: sp = nt.nodes.new('ShaderNodeSeparateColor'); L(a.outputs[0], sp.inputs[0]); L(sp.outputs[0], b.inputs['Metallic']); L(sp.outputs[1], b.inputs['Roughness'])
                me.materials.append(m); continue
            T = {k: np.asarray(Image.open(f'{path}_{k}.avif').convert('RGBA'), np.float32) / 255 for k in 'cm'}
            def tex(k, a): im = bpy.data.images.new(k, a.shape[1], a.shape[0], float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.astype(np.float32).ravel()); n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; return n
            C = lin(T['c'][..., :3]); skin = np.asarray(Image.fromarray((T['m'][..., 3] * 255).astype(np.uint8)).resize(C.shape[1::-1]), np.float32)[..., None] / 255; C = C * (1 - skin) + C.mean(-1, keepdims=True) * (lin(np.float32([int(own[0][0][i:i + 2], 16) / 255 for i in (1, 3, 5)])) * 2.2 if own else np.float32([.42, .27, .20])) * skin; gr = C.mean(-1, keepdims=True); C = np.clip(gr + (C - gr) * 1.25, 0, 1); cn = tex('c', np.dstack([C, C[..., :1] * 0 + 1])); r = tex('m', T['m']); L(cn.outputs[0], b.inputs['Base Color']); sp = nt.nodes.new('ShaderNodeSeparateColor'); L(r.outputs[0], sp.inputs[0]); L(sp.outputs[1], b.inputs['Roughness']); L(sp.outputs[2], b.inputs['Metallic']); L(cn.outputs[0], b.inputs['Emission Color']); L(r.outputs[1], b.inputs['Emission Strength']); me.materials.append(m)
            if own: # cut the glove off at its hem, darken the turned edge, and lay the linen in strips
                _, wound, h, u = own[0]; q = me.color_attributes.new('hem', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.c_[h, u, h * 0, h * 0 + 1].astype(np.float32).ravel()); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'hem'; sp = nt.nodes.new('ShaderNodeSeparateColor'); L(a.outputs[0], sp.inputs[0])
                def calc(op, x, y): n = nt.nodes.new('ShaderNodeMath'); n.operation = op; L(x, n.inputs[0]); n.inputs[1].default_value = y; return n.outputs[0]
                dark = calc('ADD', calc('MULTIPLY', calc('GREATER_THAN', sp.outputs[0], 2.8), .35), .65)
                if wound: n = nt.nodes.new('ShaderNodeMath'); n.operation = 'MULTIPLY'; L(dark, n.inputs[0]); L(calc('SUBTRACT', calc('MULTIPLY', calc('LESS_THAN', calc('FRACT', calc('DIVIDE', sp.outputs[1], 12.5), 0), .84), .5), -.5), n.inputs[1]); dark = n.outputs[0]
                mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; L(cn.outputs[0], mx.inputs[0]); L(dark, mx.inputs['Scale']); L(mx.outputs[0], b.inputs['Base Color']); L(mx.outputs[0], b.inputs['Emission Color']); L(calc('GREATER_THAN', sp.outputs[0], 0), b.inputs['Alpha'])
        w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .76, 1, 1); bg.inputs[1].default_value = 1.0
        for e, col, rot in ((4.6, (1, .90, .74), (.75, -.55, -.35)), (2.2, (.45, .72, 1), (1.15, .9, 2.5))): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = .08; l.color = col; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; s.collection.objects.link(o)
        s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = -.22
        cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1; co = bpy.data.objects.new('c', cam); co.location = (0, -5, 0); co.rotation_euler = (np.pi / 2, 0, 0); s.collection.objects.link(co); s.camera = co; s.render.resolution_x = s.render.resolution_y = 480; s.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)


def finish(im):
    """a dark outline and a hard little shadow, so a picture stands on any ground"""
    n = CELL * 3; a = np.zeros((n, n, 4), np.float32); q = int(n * .86); b = np.asarray(im.convert('RGBA').resize((q, q), Image.LANCZOS), np.float32) / 255; o = (n - q) // 2; a[o - 6:o - 6 + q, o:o + q] = b; m = a[..., 3]; d = nd.distance_transform_edt(m < .5); line = np.clip(1 - (d - 5.) / 2, 0, 1); drop = nd.gaussian_filter(np.roll(line, 11, 0), 4) * .55
    dark = np.float32([.025, .05, .11]); al = np.maximum(line, drop); A = np.maximum(al, m); C = dark * (1 - m[..., None]) + a[..., :3] * m[..., None]; out = np.dstack([C, A]); im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA'); return im.resize((CELL, CELL), Image.LANCZOS)


if __name__ == '__main__':
    A = sys.argv[1:]; out = next((a[4:] for a in A if a.startswith('out=')), '/tmp/icons'); want = [a for a in A if '=' not in a]; os.makedirs(out, exist_ok=True)
    from multiprocessing import get_context
    todo = [n for n in NAMES if n in want] if want else NAMES
    if 'sheet' not in want:
        with get_context('spawn').Pool(2) as p: p.starmap(render, [(todo[i::2], out) for i in (0, 1)])
    W = Image.new('RGBA', (CELL * COLS, CELL * -(-len(NAMES) // COLS)))
    for i, n in enumerate(NAMES):
        f = f'{out}/{n}.png'
        if os.path.exists(f): W.paste(finish(Image.open(f)), (i % COLS * CELL, i // COLS * CELL))
    W.save(f'{out}/sheet.png'); dest = os.path.join(HERE, '../../assets/ui/items.avif'); W.save(dest, quality=74, speed=4); print(len(NAMES), W.size, os.path.getsize(dest) // 1024, 'KB')
