"""우리 집 물건 시안을 입체로 그린다. 상표·실제 제품 모양 없음. 쓰기: python3 scripts/things.py <나갈 폴더> [번호들]"""
import sys, math, bpy, bmesh
from mathutils import Vector
OUT = sys.argv[1]; ONLY = [int(x) for x in sys.argv[2:]]
C = bpy.context; D = bpy.data
for o in list(D.objects): D.objects.remove(o)
def lin(h): return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
def mat(color, rough=.32, metal=0, coat=.35, bump=0):
    m = D.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bump; p = n.new('ShaderNodeBump'); p.inputs['Strength'].default_value = .28; p.inputs['Distance'].default_value = .05
        m.node_tree.links.new(t.outputs['Fac'], p.inputs['Height']); m.node_tree.links.new(p.outputs['Normal'], b.inputs['Normal'])
    return m
def put(me, m, loc=(0, 0, 0), rot=(0, 0, 0), sub=2, bevel=0):
    o = D.objects.new('o', me); C.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = 5; q.limit_method = 'ANGLE'
    if sub: o.modifiers.new('s', 'SUBSURF').render_levels = sub
    return o
def lathe(prof, m, loc=(0, 0, 0), rot=(0, 0, 0), n=48, squash=1, sub=2):
    """(반지름, 높이) 윤곽을 돌려 만든다"""
    bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / n), squash * r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] if r > 1e-4 else [bm.verts.new((0, 0, z))])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n; f = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; f = list(dict.fromkeys(f))
            if len(f) > 2: bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = D.meshes.new('l'); bm.to_mesh(me); return put(me, m, loc, rot, sub)
def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), r=.12):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); me = D.meshes.new('b'); bm.to_mesh(me); return put(me, m, loc, rot, 0, r)
def ball(s, m, loc, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1); bmesh.ops.scale(bm, vec=s if hasattr(s, '__len__') else (s,) * 3, verts=bm.verts); me = D.meshes.new('s'); bm.to_mesh(me); return put(me, m, loc, rot, 1)
def tube(pts, r, m, radii=None, closed=False):
    c = D.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 8; c.resolution_u = 16; c.use_fill_caps = True
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = closed
    for i, p in enumerate(pts): q = s.bezier_points[i]; q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'; q.radius = radii[i] if radii else 1
    c.materials.append(m); o = D.objects.new('t', c); C.collection.objects.link(o)
    if not closed:
        for p, k in ((pts[0], (radii or [1])[0]), (pts[-1], (radii or [1])[-1])): ball(r * k, m, p)
    return o
def face(R, z, s=1, flat=None, a=17, mood=0):
    """둥근 몸(반지름 R)이나 납작한 앞면(flat = y)에 얼굴"""
    ink, white, pink, tongue = mat('#2b1f26', .15), mat('#ffffff', .2), mat('#ff8f86', .6, coat=0), mat('#e5534b', .4)
    def at(x, dz, out): 
        if flat is not None: return (x, flat - out, z + dz)
        t = x / R; return ((R + out) * math.sin(t), -(R + out) * math.cos(t), z + dz)
    e = R * math.radians(a) if flat is None else .27 * s
    for sx in (-1, 1):
        ry = math.degrees(sx * e / R) if flat is None else 0
        ball((.085 * s, .04 * s, .115 * s), ink, at(sx * e, 0, .005), (0, 0, ry)); ball((.032 * s, .02 * s, .036 * s), white, at(sx * e - .025 * s, .05 * s, .035 * s))
        q = 1.62 * e; ry = math.degrees(sx * q / R) if flat is None else 0
        ball((.1 * s, .018 * s, .06 * s), pink, at(sx * q, -.13 * s, .002), (0, 0, ry))
    if mood == 1: ball((.075 * s, .03 * s, .085 * s), tongue, at(0, -.13 * s, .0)); 
    else: tube([at(-.1 * s, -.09 * s, .012), at(0, -.155 * s, .016), at(.1 * s, -.09 * s, .012)], .02 * s, ink)
def bowl(R, h, t=.06, foot=.45): return [(0, .04), (R * foot, .04), (R * foot, 0), (R * foot + t, 0), (R * foot + t, .06), (R * .82, h * .35), (R * .97, h * .7), (R, h), (R - t * .5, h + t * .4), (R - t, h), (R * .9 - t, h * .68), (R * .74 - t, h * .38), (R * .4, .13), (0, .12)]
WOOD, WOOD2, STEEL, BLACK, GOLD, CREAM = '#c98a4b', '#a8662f', '#c9ccd2', '#3a343b', '#e2b23c', '#fff3e0'

def pot():
    red, st = mat('#e2502e'), mat(STEEL, .2, 1); lathe([(0, 0), (.85, 0), (.97, .06), (1, .2), (1, .95), (.98, 1), (.9, 1), (0, 1)], red); lathe([(1.03, .97), (1.06, 1), (1.03, 1.05), (.96, 1.03)], st)
    lathe([(1.0, 1.04), (.9, 1.16), (.6, 1.3), (.25, 1.36), (0, 1.37)], red); ball((.17, .17, .13), mat(CREAM), (0, 0, 1.5)); lathe([(.07, 1.34), (.07, 1.45)], st)
    for s in (-1, 1): tube([(s * .97, .1, .72), (s * 1.3, .1, .76), (s * 1.3, -.22, .76), (s * .95, -.22, .72)], .07, mat(CREAM))
    face(1, .5)
def pan():
    b, h = mat('#4a3f46', .35), mat(WOOD, .5, coat=.1); lathe([(0, 0), (.95, 0), (1.12, .1), (1.2, .28), (1.15, .3), (1.05, .13), (.9, .07), (0, .07)], b, (0, 0, 1.2), (78, 0, 0)); tube([(.75, -.1, 2.05), (1.15, -.08, 2.45), (1.6, -.05, 2.9)], .11, h, [.8, 1, 1.15])
    ball((.62, .09, .55), mat('#fffaf0', .3), (.02, -.12, 1.22)); ball((.5, .09, .42), mat('#fffaf0', .3), (-.32, -.11, 1.0)); ball((.3, .16, .3), mat('#ffb52e', .15), (0, -.2, 1.2)); face(1, 1.24, .75, flat=-.37)
def rice():
    lathe(bowl(.95, .95, .07), mat('#f3efe6', .2)); lathe([(.985, .72), (1.0, .78), (.99, .84)], mat('#d9691f'))
    w = mat('#fffdf6', .55, coat=0)
    ball((.86, .86, .55), w, (0, 0, .92))
    import random; random.seed(3)
    for i in range(150):
        t, u = random.random() * 6.28, random.random() ** .5 * .98; x, y = .86 * u * math.cos(t), .86 * u * math.sin(t); ball((.075, .045, .045), w, (x, y, .92 + .55 * math.sqrt(max(0, 1 - u * u))), (random.random() * 60, random.random() * 60, random.random() * 180))
    face(.86, .5, .95, a=19)
def mug():
    m = mat('#f2a33a'); lathe([(0, 0), (.62, 0), (.72, .05), (.74, .15), (.76, 1.2), (.73, 1.24), (.68, 1.2), (.66, .2), (0, .16)], m); tube([(.7, 0, 1.0), (1.12, 0, .98), (1.18, 0, .55), (.72, 0, .3)], .085, m); lathe([(0, 1.05), (.67, 1.05)], mat('#6b3a1e', .15)); face(.75, .62, .95, a=20)
def ladle():
    st = mat(STEEL, .18, 1); lathe([(0, 0), (.3, .03), (.58, .22), (.7, .52), (.68, .56), (.62, .5), (.52, .25), (.26, .09), (0, .06)], st, (-.35, 0, .1)); tube([(.3, 0, .6), (.45, 0, 1.0), (.55, 0, 1.7), (.62, 0, 2.3)], .075, mat('#d9691f'), [.7, .8, 1.1, 1.25]); tube([(.6, 0, 2.3), (.6, 0, 2.62), (.4, 0, 2.66), (.36, 0, 2.5)], .05, st); n = set(D.objects); face(.66, .43, .72, a=20)
    for o in set(D.objects) - n: o.location.x -= .35
def turner():
    g = mat('#5b8f3a'); st = mat(STEEL, .2, 1); box((1.1, .1, 1.2), g, (0, 0, .62), r=.05)
    for x in (-.3, 0, .3): box((.09, .13, .36), mat('#2f4a20', .6), (x, 0, .3), r=.04)
    tube([(0, 0, 1.2), (0, 0, 1.55), (0, 0, 1.75)], .06, st); tube([(0, 0, 1.75), (0, 0, 2.2), (0, 0, 2.6)], .12, mat(WOOD, .5, coat=.1), [.75, 1, 1.05]); face(1, .85, .8, flat=-.05)
def board():
    w, w2 = mat('#e0ab6a', .55, coat=.05), mat('#c98a4b', .55, coat=.05); box((1.5, .17, 1.9), w, (0, 0, 1), r=.08); 
    for x in (-.5, .5): box((.12, .18, 1.86), w2, (x, 0, 1), r=.03)
    lathe([(.13, -.1), (.13, .1), (.02, .1), (.02, -.1)], mat('#5a3517', .7), (0, 0, 1.7), (90, 0, 0)); tube([(0, -.1, 1.75), (.22, -.12, 2.1), (.0, 0, 2.2), (-.2, .05, 2.05), (0, .1, 1.75)], .03, mat('#e2502e')); 
    ball((.13, .11, .36), mat('#6d9c3b', .35), (.45, -.18, .36), (0, 52, 0)); ball((.06, .06, .07), mat('#4c7327', .5), (.75, -.2, .59)); face(1, 1.05, 1, flat=-.09)
def cooker():
    w, r = mat('#fdf4ea'), mat('#e2502e'); lathe([(0, 0), (.85, 0), (1.02, .1), (1.08, .4), (1.05, .8), (1.02, .84), (0, .84)], w, squash=.92); lathe([(1.03, .86), (1.02, 1.0), (.85, 1.22), (.5, 1.36), (0, 1.4)], r, squash=.92); lathe([(1.05, .82), (1.07, .85), (1.05, .88)], mat(STEEL, .2, 1), squash=.92)
    lathe([(.14, 1.36), (.14, 1.46), (.1, 1.49), (0, 1.49)], mat(BLACK)); tube([(-.75, 0, 1.12), (-.6, 0, 1.62), (.6, 0, 1.62), (.75, 0, 1.12)], .06, w); 
    for o in (( .0, .1),): ball((.06, .03, .06), mat('#5b8f3a'), (.0, -1.0, .17)) 
    face(1.0, .56, 1)
def toaster():
    m = mat('#f0785a'); box((2.0, 1.0, 1.25), m, (0, 0, .78), r=.3)
    for y in (-.2, .22): box((1.35, .15, .1), mat(BLACK, .7), (0, y, 1.4), r=.02)
    for y, z in ((-.2, 1.62), (.22, 1.7)): box((1.15, .13, .75), mat('#d99a4e', .8, coat=0), (0, y, z - .05), r=.06); box((.95, .15, .5), mat('#f6dcab', .9, coat=0), (0, y, z), r=.05)
    box((.12, .2, .14), mat(BLACK), (1.03, 0, .95), r=.05)
    for x in (-.65, .65): ball((.13, .13, .08), mat(BLACK), (x, -.2, .1))
    face(1, .8, 1.1, flat=-.5)
def flask():
    lathe([(0, 0), (.5, 0), (.56, .05), (.56, 1.4), (.5, 1.52), (.42, 1.6), (0, 1.6)], mat('#4f7d3a')); lathe([(.44, 1.58), (.45, 2.05), (.4, 2.13), (0, 2.13)], mat(CREAM)); lathe([(.565, .2), (.575, .23), (.565, .26)], mat(STEEL, .2, 1)); lathe([(.565, 1.32), (.575, 1.35), (.565, 1.38)], mat(STEEL, .2, 1)); tube([(.52, 0, 1.25), (.92, 0, 1.2), (.92, 0, .6), (.54, 0, .5)], .075, mat(CREAM)); face(.565, .85, .85, a=24)
def soy():
    g = mat('#5a2c1a', .08); lathe([(0, 0), (.5, 0), (.57, .06), (.58, 1.1), (.5, 1.4), (.24, 1.65), (.2, 1.95), (0, 1.95)], g); lathe([(.235, 1.92), (.24, 2.2), (.2, 2.25), (0, 2.25)], mat('#e2502e')); lathe([(.59, .3), (.595, .33), (.595, 1.02), (.59, 1.05)], mat('#fff0d2', .7, coat=0)); face(.6, .72, .85, a=23)
def salt():
    lathe([(0, 0), (.55, 0), (.62, .05), (.55, .5), (.48, 1.05), (0, 1.05)], mat('#fdf7ee', .2)); lathe([(.5, 1.03), (.5, 1.15), (.4, 1.38), (.18, 1.47), (0, 1.48)], mat(STEEL, .2, 1))
    for a in range(5): ball(.035, mat(BLACK, .8), (.2 * math.cos(a * 1.257 - 1.57), .2 * math.sin(a * 1.257 - 1.57), 1.455))
    face(.56, .5, .85, a=23)
def steamer():
    w, w2 = mat('#dca75f', .55, coat=.05), mat('#b97a3a', .6, coat=0)
    for z in (0, .52): lathe([(0, z), (1.0, z), (1.03, z + .04), (1.03, z + .45), (.98, z + .48), (0, z + .48)], w); lathe([(1.03, z + .36), (1.07, z + .38), (1.07, z + .46), (1.03, z + .48)], w2); lathe([(1.03, z), (1.06, z + .01), (1.06, z + .08), (1.03, z + .1)], w2)
    lathe([(1.04, 1.03), (1.02, 1.14), (.6, 1.25), (0, 1.28)], w)
    tube([(-.25, 0, 1.27), (0, 0, 1.5), (.25, 0, 1.27)], .05, w2); face(1.03, .77, .85, a=16)
def plate():
    lathe([(0, 0), (.6, 0), (1.05, .1), (1.18, .2), (1.15, .24), (1.0, .16), (.6, .07), (0, .07)], mat('#fdf7ee', .15), (0, 0, 1.2), (76, 0, 0)); 
    for r, k in ((1.08, '#d9691f'), (.72, '#f2a33a')): lathe([(r, .19 if r > 1 else .1), (r + .03, .215 if r > 1 else .115), (r + .05, .2 if r > 1 else .1)], mat(k), (0, 0, 1.2), (76, 0, 0))
    face(1, 1.2, 1.15, flat=-.1)
# ---- 옛날 물건 (희귀) ----
def kettle():
    g = mat(GOLD, .27, 1, .1, 5); k = mat('#2f2a2e'); lathe([(0, 0), (.8, 0), (.98, .1), (1.06, .4), (.98, .8), (.72, 1.08), (.5, 1.16), (0, 1.16)], g); lathe([(.54, 1.15), (.53, 1.21), (.3, 1.33), (0, 1.37)], g); ball((.11, .11, .1), k, (0, 0, 1.46))
    tube([(.9, 0, .45), (1.3, 0, .72), (1.48, 0, 1.15), (1.72, 0, 1.25)], .15, g, [1.35, 1, .75, .72]); tube([(-.82, 0, 1.0), (-.86, 0, 1.6), (0, 0, 2.0), (.8, 0, 1.6), (.76, 0, 1.02)], .05, g); tube([(-.45, 0, 1.88), (0, 0, 2.0), (.42, 0, 1.89)], .085, k); face(1.05, .5, 1.05, a=16)
def jar():
    b = mat('#7a3f22', .16); lathe([(0, 0), (.6, 0), (.68, .06), (.95, .55), (1.05, 1.0), (.95, 1.42), (.74, 1.62), (.78, 1.72), (.7, 1.75), (0, 1.75)], b); lathe([(.86, 1.72), (.88, 1.78), (.7, 1.88), (.3, 1.96), (.26, 2.06), (0, 2.08)], b)
    for z, r in ((1.3, 1.0), (.42, .885)): lathe([(r, z - .025), (r + .03, z), (r, z + .025)], mat('#5a2c16', .2))
    face(1.04, .95, 1.1, a=16)
def lunch():
    a, l = mat('#d9d6cf', .3, .9, .1, 4), mat('#ead9a8', .3, .8, .1); box((2.0, 1.15, .75), a, (0, 0, .42), r=.2); box((2.08, 1.22, .22), l, (0, 0, .88), r=.09)
    for s in (-1, 1): box((.1, .3, .34), mat(STEEL, .2, 1), (s * 1.05, 0, .74), r=.03)
    box((.36, 1.27, 1.16), mat('#e2502e', .7, coat=0), (.55, 0, .47), r=.1); tube([(.55, -.1, 1.03), (.25, -.15, 1.3), (.2, .1, 1.1), (.55, 0, 1.04), (.9, .1, 1.1), (.86, -.15, 1.3), (.55, -.1, 1.03)], .075, mat('#e2502e', .7, coat=0)); n = set(D.objects); face(1, .44, .8, flat=-.575)
    for o in set(D.objects) - n: o.location.x -= .32
def mortar():
    s, w = mat('#9b9690', .85, coat=0, bump=14), mat(WOOD, .6, coat=0); lathe([(0, 0), (.62, 0), (.68, .06), (.5, .3), (.55, .45), (.95, .95), (1.0, 1.25), (.96, 1.3), (.85, 1.25), (.6, .85), (0, .7)], s)
    tube([(.1, 0, .85), (.42, 0, 1.6), (.68, 0, 2.25)], .15, w, [1.35, .8, 1.35]); face(.86, .88, .9, a=19)
def mill():
    s, w = mat('#a39d95', .88, coat=0, bump=16), mat(WOOD, .55, coat=.1); lathe([(0, 0), (1.2, 0), (1.3, .08), (1.32, .3), (1.24, .36), (1.1, .28), (0, .28)], s); lathe([(0, .25), (.95, .25), (.98, .3), (.98, .62), (0, .62)], s); lathe([(0, .66), (.95, .66), (1.0, .72), (1.0, 1.2), (.93, 1.27), (.3, 1.22), (0, 1.2)], s); ball((.16, .16, .05), mat('#4a4541', .9), (-.35, -.2, 1.25))
    tube([(.93, 0, 1.0), (1.22, 0, 1.0), (1.24, 0, 1.25), (1.24, 0, 1.75)], .085, w, [1, 1, .9, 1.15]); face(1.0, .96, .85, a=16)
def pot2():
    c = mat('#fbf6ec', .1); lathe([(0, 0), (.6, 0), (.66, .05), (1.0, .4), (1.05, .7), (.9, 1.02), (.72, 1.12), (0, 1.12)], c); lathe([(.78, 1.12), (.8, 1.18), (.5, 1.32), (.14, 1.38), (.1, 1.45), (0, 1.45)], c); ball((.13, .13, .11), c, (0, 0, 1.52)); lathe([(.905, 1.01), (.93, 1.03), (.88, 1.06)], mat('#d9691f'))
    for t in (-62, 62): 
        t = math.radians(t); x, y = 1.04 * math.sin(t), -1.04 * math.cos(t)
        for i in range(5): u = i * 1.257; ball((.07, .07, .07), mat('#e8584f'), (x + .1 * math.cos(u) * math.cos(t), y + .1 * math.cos(u) * math.sin(t), .66 + .1 * math.sin(u)))
        ball(.06, mat('#f2b705'), (x * 1.03, y * 1.03, .66))
    face(1.04, .62, 1, a=15)
ALL = [pot, pan, rice, mug, ladle, turner, board, cooker, toaster, flask, soy, salt, steamer, plate, kettle, jar, lunch, mortar, mill, pot2]

S = C.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = 400; S.view_settings.view_transform = 'Standard'; S.render.image_settings.color_mode = 'RGBA'
W = D.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .9, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .5
def area(loc, e, size, col=(1, 1, 1)):
    l = D.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; o = D.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector((0, 0, .9)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); C.collection.objects.link(o); return o
cam = D.cameras.new('c'); cam.type = 'ORTHO'; co = D.objects.new('c', cam); C.collection.objects.link(co); S.camera = co
area((-3.5, -4.5, 6), 300, 3, (1, .96, .9)); area((4, -3.5, 2.5), 110, 4, (1, .9, .85)); area((1.5, 4.5, 4), 260, 2.5)
KEEP = set(D.objects)
for i, f in enumerate(ALL):
    if ONLY and i not in ONLY: continue
    for o in list(D.objects):
        if o not in KEEP: D.objects.remove(o)
    f(); C.view_layer.update()
    d = Vector((0.16, -1, .3)).normalized(); co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); C.view_layer.update(); R = co.matrix_world.to_3x3()
    q = [R.transposed() @ (o.matrix_world @ v.co) for o in D.objects if o not in KEEP for e in [o.evaluated_get(C.evaluated_depsgraph_get())] for me in [e.to_mesh()] for v in me.vertices]
    x0, x1, y0, y1 = min(v.x for v in q), max(v.x for v in q), min(v.y for v in q), max(v.y for v in q)
    cam.ortho_scale = max(x1 - x0, y1 - y0) * 1.06; co.location = R @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 12))
    S.render.filepath = f'{OUT}/{i:02d}.png'; bpy.ops.render.render(write_still=True)
