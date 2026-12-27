"""장소 그림(입체 건물)을 블렌더로 렌더링한다.  pip install bpy; python3 scripts/places3d.py 출력폴더 [크기] [이름...]"""
import bpy, math, sys
from math import pi, sin, cos

OUT, SIZE, ONLY = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 320, sys.argv[3:]
IVORY, WHITE, ORANGE, TEAL, DEEP = 'F6E9D2', 'FFFFFF', 'F0701A', '1F9A9A', '0E5A60'
GREEN, LEAF, YELLOW, RED, GLASS, STONE = '7CC24A', '3F8F2E', 'FFC02E', 'E2442F', '8FDDF2', '8B8F94'
GREY, DARK, BLUE, WOOD, PINK = 'D5DADD', '2B3B40', '3D7FD6', 'B9783F', 'FF9E8A'
mats = {}


def mat(hexc, rough=.38):
    if hexc not in mats:
        m = bpy.data.materials.new(hexc); m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        lin = lambda c: ((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92
        b.inputs['Base Color'].default_value = [*(lin(int(hexc[i:i + 2], 16)) for i in (0, 2, 4)), 1]
        b.inputs['Roughness'].default_value = .12 if hexc == GLASS else rough
        b.inputs['Coat Weight'].default_value = .25
        mats[hexc] = m
    return mats[hexc]


def done(o, c, bevel=.05, smooth=True):
    o.data.materials.clear(); o.data.materials.append(mat(c))
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 4; m.limit_method = 'ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel: o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o


def box(x, y, z, w, d, h, c, bevel=.05, rot=(0, 0, 0)):
    """z 는 바닥"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=rot)
    o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False)
    return done(o, c, min(bevel, w / 2.1, d / 2.1, h / 2.1))


def cyl(x, y, z, r, h, c, bevel=.04, rot=(0, 0, 0), r2=None, n=48):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z + h / 2), rotation=rot)
    return done(bpy.context.object, c, min(bevel, h / 2.1))


def ball(x, y, z, r, c, s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=(x, y, z))
    o = bpy.context.object; o.scale = s
    return done(o, c, 0)


def ring(x, y, z, R, r, c, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=48, minor_segments=16, location=(x, y, z), rotation=rot)
    return done(bpy.context.object, c, 0)


def poly(pts, y0, y1, c, bevel=.05):
    """앞에서 본 (x,z) 모양을 y0~y1 로 두껍게"""
    n = len(pts)
    v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return done(o, c, bevel, False)


def gable(cx, y0, y1, z, half, rise, c, over=.16, t=.16):
    """두 장으로 덮은 맞배지붕 (앞면이 세모)"""
    k = rise / half; e = half + over
    poly([(cx - e, z - over * k), (cx, z + rise), (cx + e, z - over * k), (cx + e, z - over * k + t), (cx, z + rise + t * 1.25), (cx - e, z - over * k + t)], y0 - over, y1 + over, c, .05)


def slab(w=2.7, d=2.2, c=GREEN):
    box(0, 0, -.16, w, d, .16, c, .08)


def window(x, y, z, w=.34, h=.4, frame=WHITE, side=False):
    if side:
        box(x, y, z, .07, w + .12, h + .12, frame, .03); box(x + .025, y, z + .06, .07, w, h, GLASS, .02)
    else:
        box(x, y, z, w + .12, .07, h + .12, frame, .03); box(x, y - .025, z + .06, w, .07, h, GLASS, .02)


def door(x, y, w=.42, h=.72, c=TEAL, knob=True):
    box(x, y, 0, w + .14, .08, h + .08, WHITE, .03); box(x, y - .03, 0, w, .08, h, c, .03)
    if knob: ball(x + w * .3, y - .1, h * .5, .035, YELLOW)


def awning(cx, y, z, w, c1, c2, n=6, d=.5):
    s = w / n
    for i in range(n):
        x = cx - w / 2 + s * (i + .5)
        box(x, y - d / 2, z, s, d, .1, c1 if i % 2 == 0 else c2, .03, (math.radians(24), 0, 0))
        cyl(x, y - d + .045, z - .165, s / 2, .09, c1 if i % 2 == 0 else c2, .02, (pi / 2, 0, 0))


def tree(x, y, s=1):
    cyl(x, y, 0, .07 * s, .4 * s, WOOD)
    ball(x, y, .68 * s, .42 * s, LEAF, (1, 1, .95)); ball(x + .06 * s, y + .04 * s, 1.0 * s, .28 * s, LEAF)


def bush(x, y, s=.24, c=LEAF):
    ball(x, y, s * .62, s, c, (1, 1, .85))


def home():
    slab(2.8, 2.3)
    box(-.2, .05, 0, 1.6, 1.4, 1.05, IVORY)
    poly([(-1, 1), (-.2, 1.72), (.6, 1)], -.65, .75, IVORY, .02)
    box(.3, .3, 1.2, .26, .26, .75, 'E9D5B4', .03); box(.3, .3, 1.9, .34, .34, .1, ORANGE, .03)
    gable(-.2, -.65, .75, 1.03, .8, .72, ORANGE)
    door(-.45, -.67); window(.2, -.66, .4)
    cyl(-.2, -.7, 1.2, .15, .06, WHITE, .02, (pi / 2, 0, 0)); cyl(-.2, -.73, 1.2, .1, .06, GLASS, .01, (pi / 2, 0, 0))
    window(.61, .05, .4, .46, .4, side=True)
    box(-.45, -.88, 0, .6, .34, .1, GREY, .03)
    tree(1.0, -.55, .92); bush(-1.1, -.6); bush(-1.12, -.25, .18)


def family():
    slab(2.8, 2.3)
    import random; random.seed(4)
    box(0, .1, 0, 1.75, 1.25, .8, 'A9A59E')
    for i in range(46):  # 돌담 집
        s = random.uniform(.1, .17)
        if i < 28: x, y = random.uniform(-.85, .85), -.53
        else: x, y = .88, random.uniform(-.45, .65)
        ball(x, y, random.uniform(.1, .7), s, random.choice([STONE, '6F757B', '9DA2A6']), (1, .45, .8) if i < 28 else (.45, 1, .8))
    # 처마가 낮고 둥근 새(띠) 지붕
    ball(0, .1, .8, 1.0, 'E8B84B', (1.2, .95, .5)); cyl(0, .1, .66, 1.16, .16, 'D9A53C', .06, r2=1.18).scale = (1, .8, 1)
    for k in range(-3, 4):  # 바둑판으로 맨 줄
        x = k * .3; w = math.sqrt(max(0, 1 - (x / 1.2) ** 2))
        ring(x, .1, .8, 1, .024, 'A8761F', (0, pi / 2, 0)).scale = (.5 * w * 1.01, .95 * w * 1.01, 1)
    for k in range(-2, 3):
        y = k * .3; w = math.sqrt(max(0, 1 - (y / .95) ** 2))
        ring(0, .1 + y, .8, 1, .024, 'A8761F', (pi / 2, 0, 0)).scale = (1.2 * w * 1.01, .5 * w * 1.01, 1)
    box(-.25, -.62, 0, .62, .14, .62, WOOD, .03); box(-.25, -.68, .04, .48, .1, .52, IVORY, .02); box(-.25, -.72, .04, .04, .06, .52, WOOD, .01); box(-.25, -.72, .28, .48, .06, .04, WOOD, .01)
    for x, z, r in ((1.05, .1, .2), (.72, .08, .17), (1.2, .08, .15), (.95, .3, .14)): ball(x, -.85, z, r, STONE, (1, .8, .85))
    tree(-1.08, -.55, .72)


def school():
    slab(3.0, 2.2)
    box(0, .2, 0, 2.5, 1.0, 1.0, 'FFD9A0'); box(0, .2, .98, 2.66, 1.16, .16, TEAL)
    box(0, .02, 0, .86, 1.1, 1.55, IVORY); gable(0, -.53, .57, 1.53, .43, .42, TEAL, .12, .13); poly([(-.43, 1.5), (0, 1.92), (.43, 1.5)], -.53, .57, IVORY, .02)
    cyl(0, -.57, 1.17, .27, .1, WHITE, .03, (pi / 2, 0, 0)); cyl(0, -.62, 1.17, .22, .08, ORANGE, .02, (pi / 2, 0, 0)); cyl(0, -.66, 1.17, .19, .06, WHITE, .01, (pi / 2, 0, 0))
    box(0, -.71, 1.19, .035, .03, .14, DARK, .01); box(.05, -.71, 1.19, .11, .03, .035, DARK, .01)
    door(0, -.55, .46, .66, ORANGE, False); box(0, -.6, 0, .03, .1, .66, WHITE, .01)
    for x in (-.98, -.63, .63, .98): window(x, -.31, .3, .22, .4)
    for y in (0, .42): window(1.26, y, .3, .24, .4, side=True)
    cyl(0, .02, 2.05, .02, .62, GREY); box(.19, .02, 2.44, .34, .04, .22, RED, .02)
    box(0, -.75, 0, .7, .36, .1, GREY, .03); bush(-1.2, -.7); bush(1.2, -.72); bush(.9, -.8, .17)


def academy():
    slab(2.6, 2.1, 'E9DCC3')
    box(0, .15, 0, 1.7, 1.1, .34, BLUE, .08); box(.03, .1, .06, 1.66, 1.1, .22, WHITE, .02)
    box(.05, .1, .34, 1.5, 1.05, .3, ORANGE, .08); box(.08, .05, .4, 1.46, 1.05, .19, WHITE, .02)
    box(-.05, .15, .64, 1.6, 1.0, .32, TEAL, .08); box(-.02, .1, .7, 1.56, 1.0, .2, WHITE, .02)
    poly([(-.75, 1.02), (0, 1.12), (.75, 1.02), (.75, 1.1), (.4, 1.24), (0, 1.18), (-.4, 1.24), (-.75, 1.1)], -.3, .55, WHITE, .02)
    poly([(-.8, .98), (0, 1.05), (.8, .98), (.8, 1.05), (0, 1.12), (-.8, 1.05)], -.36, .6, RED, .02)
    for s in (-1, 1):
        for k in range(3): box(s * .42, .3 - k * .22, 1.225, .5, .05, .02, 'B9C4C8', .005, (0, s * .12 * -1, 0))
    r = (0, math.radians(-14), math.radians(20))
    from mathutils import Euler, Vector
    ax = Euler(r).to_matrix() @ Vector((0, 0, 1)); p = Vector((.98, -.62, .28))
    for a, h, c, r1, r2 in ((-.22, .3, 'F3D3A2', .035, .16), (.42, 1.0, YELLOW, .16, .16), (.98, .13, GREY, .17, .17), (1.12, .2, PINK, .16, .15)):
        q = p + ax * a; o = cyl(q.x, q.y, q.z - h / 2, r1, h, c, .03, r, r2, 6 if c == YELLOW else 32)
    q = p + ax * -.36; ball(q.x, q.y, q.z, .05, DARK)


def work():
    slab(2.6, 2.2, 'CFE3C0')
    box(-.25, .15, 0, 1.15, 1.1, 2.3, TEAL, .07); box(-.25, .15, 2.28, 1.27, 1.22, .12, WHITE); box(-.35, .25, 2.38, .4, .4, .22, GREY)
    box(.72, .1, 0, .78, .95, 1.25, ORANGE, .07); box(.72, .1, 1.23, .88, 1.05, .1, WHITE)
    for i in range(4):
        for x in (-.6, -.25, .1): window(x, -.42, .62 + i * .4, .19, .2)
        if i > 1:
            for y in (-.15, .2, .5): window(.33, y, .62 + i * .4, .17, .2, side=True)
    for i in range(2):
        for x in (.55, .87): window(x, -.39, .3 + i * .45, .16, .22)
        for y in (-.1, .3): window(1.12, y, .3 + i * .45, .2, .22, side=True)
    door(-.25, -.43, .5, .42, GLASS, False); box(-.25, -.62, .5, .8, .42, .08, WHITE, .03)
    bush(-1.02, -.65); bush(.7, -.75, .2); tree(1.08, -.72, .5)


def stop():
    slab(2.9, 2.2, 'C9CFD2')
    box(-.45, .62, 0, 1.6, .06, 1.25, GLASS, .02); box(-1.2, .3, 0, .07, .7, 1.25, WHITE, .02); box(.32, .62, 0, .09, .09, 1.3, WHITE, .02); box(-1.2, -.05, 0, .09, .09, 1.3, WHITE, .02); box(.32, -.05, 0, .09, .09, 1.3, WHITE, .02)
    box(-.45, .28, 1.28, 1.85, 1.0, .13, ORANGE, .05); box(-.45, .42, .32, 1.2, .3, .08, WOOD, .03)
    for x in (-.9, 0): box(x, .42, 0, .08, .24, .33, DARK, .02)
    cyl(.92, .5, 0, .04, 1.75, GREY); cyl(.92, .44, 1.5, .33, .1, WHITE, .03, (pi / 2, 0, 0)); cyl(.92, .39, 1.5, .28, .1, TEAL, .03, (pi / 2, 0, 0))
    box(.92, .33, 1.72, .3, .05, .2, WHITE, .04); box(.92, .31, 1.6, .24, .05, .08, GLASS, .01)
    for x in (.83, 1.01): ball(x, .3, 1.56, .032, YELLOW)
    # 앞을 지나는 버스
    box(.1, -.68, .16, 1.75, .56, .72, TEAL, .13); box(.1, -.68, .2, 1.77, .58, .16, IVORY, .05)
    for i in range(4): box(-.52 + i * .36, -.955, .5, .28, .04, .27, GLASS, .04)
    box(.965, -.68, .46, .05, .44, .32, GLASS, .04)
    for x in (-.4, .62): cyl(x, -.93, .07, .16, .12, DARK, .03, (pi / 2, 0, 0)); cyl(x, -.99, .12, .07, .06, GREY, .02, (pi / 2, 0, 0))
    for y in (-.86, -.5): ball(.98, y, .3, .05, YELLOW)


def shop(body, a1, a2):
    slab(2.7, 2.2, 'E9DCC3')
    box(0, .2, 0, 2.0, 1.15, 1.15, body); box(0, .2, 1.13, 2.12, 1.27, .14, a1)


def bowl(x, y, z, s):
    cyl(x, y, z, .22 * s, .1 * s, RED, .02); o = cyl(x, y, z + .08 * s, .28 * s, .4 * s, RED, .03, r2=.58 * s); ring(x, y, z + .48 * s, .57 * s, .035 * s, WHITE)
    cyl(x, y, z + .4 * s, .54 * s, .06 * s, 'FFCE6B', .01)
    for i in range(5): ring(x + .12 * cos(i * 1.3) * s, y + .12 * sin(i * 1.3) * s, z + .48 * s, (.16 + .05 * (i % 3)) * s, .035 * s, 'FFE3A0')
    ball(x + .27 * s, y - .16 * s, z + .5 * s, .15 * s, WHITE, (1, 1, .5)); ball(x + .27 * s, y - .16 * s, z + .55 * s, .075 * s, 'FF9A1F', (1, 1, .6))
    for k in (0, .09): cyl(x - .2 * s, y + (.05 + k) * s, z + .42 * s, .025 * s, .95 * s, WOOD, .01, (.2, -.75, 0))
    for a in range(5): ball(x - (.2 + .05 * a) * s, y - .2 * s + .05 * a * s, z + .5 * s, .05 * s, GREEN)


def food():
    shop('FFE7C2', ORANGE, WHITE); bowl(0, .1, 1.27, 1.12)
    awning(0, -.38, .82, 1.9, ORANGE, WHITE, 6)
    door(-.55, -.39, .42, .7, WOOD, False); window(.38, -.39, .22, .85, .42); window(1.0, .2, .4, .5, .4, side=True)
    cyl(1.0, -.78, 0, .05, .34, GREY); cyl(1.0, -.78, .33, .22, .05, WHITE, .02); cyl(.68, -.88, 0, .11, .22, RED, .03)
    bush(-1.15, -.6, .2)


def cafe():
    slab(2.7, 2.2, 'E9DCC3')
    cyl(-.1, .15, 0, .78, 1.3, WHITE, .08, r2=.92); cyl(-.1, .15, .86, .9, .26, TEAL, .02, r2=.925)
    ring(-.1, .15, 1.32, .88, .075, WHITE); cyl(-.1, .15, 1.3, .85, .05, '7A4526', .01)
    cream = [(-.1, .15), *[(-.1 + .3 * cos(i * pi / 3), .15 + .3 * sin(i * pi / 3)) for i in range(6)]]
    for x, y in cream: ball(x, y, 1.36, .24, 'FFF1D6', (1, 1, .5))
    ball(-.1, .15, 1.5, .22, 'FFF1D6'); ball(-.1, .15, 1.68, .13, 'FFF1D6'); ball(-.1, .15, 1.82, .1, RED)
    ring(.93, .15, .72, .34, .1, WHITE, (pi / 2, 0, 0))
    box(-.1, -.62, 0, .56, .3, .76, WOOD, .04); box(-.1, -.72, .05, .42, .14, .64, GLASS, .03); awning(-.1, -.68, .74, .9, ORANGE, WHITE, 4, .34)
    cyl(.95, -.75, 0, .04, .42, GREY); cyl(.95, -.75, .41, .26, .05, WOOD, .02); cyl(.95, -.75, .46, .07, .1, TEAL, .02, r2=.09)
    bush(-1.05, -.55); bush(-1.1, .1, .17)


def mart():
    shop('E4F3DC', GREEN, WHITE)
    awning(0, -.38, .82, 2.0, GREEN, WHITE, 8)
    box(0, -.41, .06, 1.75, .06, .66, GLASS, .03); box(0, -.45, 0, .05, .06, .74, WHITE, .01); box(0, -.43, .7, 1.85, .08, .08, WHITE, .02)
    window(1.0, .2, .4, .5, .4, side=True)
    # 지붕 위 채소·과일 상자: 빨간 사과와 초록 양배추
    box(0, .15, 1.27, 1.1, .7, .3, WOOD, .04); box(0, -.2, 1.36, 1.14, .05, .07, 'D99A5B', .02)
    for i in range(4):
        for j in range(2):
            c = RED if i < 2 else GREEN
            ball(-.38 + i * .255, -.02 + j * .34, 1.66, .17, c)
            if i < 2: cyl(-.38 + i * .255, -.02 + j * .34, 1.81, .02, .07, WOOD, .01)
    ball(-.25, .14, 1.88, .17, RED); cyl(-.25, .14, 2.03, .02, .07, WOOD, .01); ball(.25, .14, 1.9, .2, GREEN); ball(.0, .14, 1.88, .15, YELLOW)
    for x, c in ((-.95, RED), (-.68, YELLOW)):
        box(x, -.85, 0, .24, .24, .18, WOOD, .03)
        for a in (-.05, .06): ball(x + a, -.86, .22, .08, c)
    bush(1.15, -.7, .2)


def hospital():
    slab(2.8, 2.2, 'CFE3C0')
    box(0, .15, 0, 2.2, 1.1, 1.05, WHITE); box(0, .15, 1.03, 2.3, 1.2, .1, GLASS)
    box(0, .1, 0, .95, 1.2, 1.75, 'EAF6F6'); box(0, .1, 1.73, 1.05, 1.3, .12, TEAL)
    box(0, -.54, 1.16, .16, .1, .48, LEAF, .03); box(0, -.545, 1.32, .48, .1, .16, LEAF, .03)
    door(0, -.51, .55, .56, GLASS, False); box(0, -.55, 0, .03, .1, .56, WHITE, .01); box(0, -.72, .68, .95, .5, .1, TEAL, .04)
    for x in (-.4, .4): cyl(x, -.9, 0, .035, .7, WHITE)
    for x in (-.78, .78):
        for z in (.14, .58): window(x, -.41, z, .34, .24)
    for y in (-.05, .4):
        for z in (.14, .58): window(1.11, y, z, .26, .24, side=True)
    bush(-1.1, -.7, .2); bush(1.1, -.7, .2)


def church():
    slab(2.6, 2.4)
    box(.2, .3, 0, 1.3, 1.5, .95, WHITE); poly([(-.45, .9), (.2, 1.55), (.85, .9)], -.45, 1.05, WHITE, .02); gable(.2, -.45, 1.05, .93, .65, .65, DEEP)
    box(-.45, -.35, 0, .62, .62, 1.6, IVORY); cyl(-.45, -.35, 1.58, .56, .85, DEEP, .03, (0, 0, pi / 4), 0.02, 4)
    box(-.45, -.35, 2.36, .07, .07, .46, YELLOW, .02); box(-.45, -.35, 2.58, .28, .07, .07, YELLOW, .02)
    door(-.45, -.67, .3, .56, WOOD, False); window(-.45, -.665, .98, .2, .3)
    window(.38, -.46, .4, .26, .4); 
    for y in (-.1, .35, .8): window(.855, y, .3, .22, .42, side=True)
    tree(1.05, -.75, .62); bush(-1.0, -.7, .2)


def sport():
    slab(2.9, 2.2, 'E07A3A'); box(0, 0, 0, 2.55, 1.85, .05, GREEN, .02)
    for i in range(3): box(-.85 + i * .85, 0, .03, .42, 1.8, .03, '92D45F', .005)
    for w, d, x, y in ((2.35, .04, 0, -.82), (2.35, .04, 0, .82), (.04, 1.64, -1.17, 0), (.04, 1.64, 1.17, 0)): box(x, y, .05, w, d, .025, WHITE, .005)
    ring(0, 0, .07, .36, .02, WHITE)
    for p in ((-.75, .62), (.35, .62)): cyl(p[0], p[1], .05, .05, .95, WHITE)
    box(-.2, .62, .96, 1.2, .1, .1, WHITE, .04)
    for i in range(7): box(-.72 + i * .173, .78, .05, .012, .012, .92, GREY, .003, (-.12, 0, 0))
    for i in range(5): box(-.2, .84 - i * .03, .16 + i * .18, 1.05, .012, .012, GREY, .003)
    r, c = .56, (.42, -.32, .62)
    ball(*c, r, WHITE)
    g = (1 + 5 ** .5) / 2
    from mathutils import Vector, Quaternion
    q = Quaternion((.3, 1, .2), .5)
    for a in (-1, 1):
        for b in (-1, 1):
            for v in ((0, a, b * g), (a, b * g, 0), (a * g, 0, b)):
                n = q @ Vector(v).normalized(); p = Vector(c) + n * (r - .012)
                e = n.to_track_quat('Z', 'Y').to_euler()
                cyl(p.x, p.y, p.z - .02, .19, .04, DARK, .015, e, .165, 5)


def etc():
    cyl(0, 0, -.16, 1.0, .16, GREEN, .07); cyl(0, 0, 0, .42, .05, 'E8DDC4', .02)
    prof = [(0, 0), (.1, .06)]
    R, H = .78, 1.75
    a0 = math.asin(R / H)
    for i in range(33):
        t = -pi / 2 + (pi / 2 - a0) + i / 32 * (pi - (pi / 2 - a0)); prof.append((R * cos(t), H + R * sin(t)))
    prof[-1] = (0, H + R)
    n = 72; v = []; f = []
    for i in range(n):
        a = 2 * pi * i / n; v += [(p * cos(a), p * sin(a) * .8, z + .05) for p, z in prof]
    k = len(prof)
    for i in range(n):
        for j in range(k - 1): f.append((i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + j + 1, i * k + j + 1))
    me = bpy.data.meshes.new('pin'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('pin', me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.001); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    done(o, ORANGE, 0); o.rotation_euler = (0, 0, math.radians(32))
    d = math.radians(32); fx, fy = sin(d), -cos(d)
    cyl(fx * .5, fy * .5, H + .05 - .2, .43, .4, WHITE, .06, (pi / 2, 0, d))


def night():
    # 하룻밤 잔 곳: 달 아래 텐트
    slab(2.6, 2.1)
    k = 1.25
    gable(-.1, -.62, .72, .02, .92, k, ORANGE, .04, .1)
    poly([(-.98, .02), (-.1, k), (.78, .02)], -.56, .66, IVORY, .02)
    poly([(-.52, .02), (-.1, .98), (.32, .02)], -.6, -.5, DEEP, .02)
    poly([(-.62, .02), (-.1, 1.02), (-.36, .02)], -.68, -.6, WHITE, .02); poly([(.42, .02), (-.1, 1.02), (.16, .02)], -.68, -.6, WHITE, .02)
    box(-.1, -.86, 0, .62, .42, .07, TEAL, .03); ball(-.1, -.72, .12, .15, WHITE, (1.3, .7, .6))
    cyl(.98, -.62, 0, .13, .05, DARK, .02); cyl(.98, -.62, .05, .1, .2, YELLOW, .03); cyl(.98, -.62, .25, .13, .06, DARK, .02)
    tree(1.0, .45, .85); bush(-1.1, -.55, .2)
    R, pts = .5, []
    for i in range(25): a = math.radians(52 + 256 * i / 24); pts.append((R * cos(a), R * sin(a)))
    x0, z0 = pts[-1]; x1, z1 = pts[0]
    for i in range(1, 20):
        a = math.radians(-70 - (-140) * i / 20 + 180); r = math.hypot(z1 - z0, 0) / 2 / math.sin(math.radians(70)); pts.append((x0 + r * math.cos(math.radians(70)) + r * cos(math.radians(250 - 140 * i / 20)), r * sin(math.radians(250 - 140 * i / 20))))
    poly([(x - .75, z + 1.95) for x, z in pts], .1, .3, YELLOW, .05)
    for x, z, r in ((-.28, 2.1, .13), (.05, 1.75, .08)):
        poly([(x + (r if i % 2 == 0 else r * .5) * cos(pi / 2 + i * pi / 5), z + (r if i % 2 == 0 else r * .5) * sin(pi / 2 + i * pi / 5)) for i in range(10)], .1, .2, YELLOW, .02)


ALL = dict(night=night, home=home, family=family, school=school, academy=academy, work=work, stop=stop, food=food, cafe=cafe, mart=mart, hospital=hospital, church=church, sport=sport, etc=etc)


# ── 차 뒤로 날리는 꼬리 (앞에서 본 작은 그림) ──
def star5(R, r, n=5, a0=pi / 2): return [((R if i % 2 == 0 else r) * cos(a0 + i * pi / n), (R if i % 2 == 0 else r) * sin(a0 + i * pi / n)) for i in range(2 * n)]
def t_heart():
    pts = [(.062 * 16 * sin(t) ** 3, .062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in (2 * pi * i / 64 for i in range(64))]
    poly(pts, -.22, .22, 'F2456B', .16)
def t_paw():
    ball(0, 0, -.28, .55, '2B3B40', (1, .45, .82))
    for x, z, k in ((-.62, .22, .9), (-.24, .62, 1), (.24, .62, 1), (.62, .22, .9)): ball(x, 0, z, .24 * k, '2B3B40', (.85, .5, 1.15))
    ball(0, -.2, -.3, .36, PINK, (1, .3, .8))
    for x, z in ((-.62, .22), (-.24, .62), (.24, .62), (.62, .22)): ball(x, -.1, z, .13, PINK, (.9, .35, 1.1))
def t_star(): poly(star5(1, .5), -.2, .2, YELLOW, .14)
def t_blossom():
    for i in range(5):
        a = pi / 2 + i * 2 * pi / 5; o = ball(.52 * cos(a), 0, .52 * sin(a), .44, 'FFB3CB', (1, .3, .78)); o.rotation_euler = (0, -a, 0)
    ball(0, -.12, 0, .2, YELLOW, (1, .6, 1))
def t_snow():
    ball(0, 0, 0, .16, 'DDF4FF')
    for i in range(3): box(0, 0, -1, .17, .17, 2, 'DDF4FF', .06).rotation_euler = (0, i * pi / 3, 0)
    bpy.context.view_layer.update()
    for i in range(6):
        a = i * pi / 3 + pi / 2
        for d in (-.75, .75): 
            cx, cz = .62 * cos(a) + .17 * cos(a + d), .62 * sin(a) + .17 * sin(a + d); box(cx, 0, cz - .2, .13, .15, .4, 'DDF4FF', .05).rotation_euler = (0, pi / 2 - (a + d), 0)
def t_note():
    for x in (-.5, .42): o = ball(x, 0, -.62 + (x + .5) * .12, .3, '8E6BF0', (1.15, .7, .85)); o.rotation_euler = (0, -.35, 0)
    box(-.24, 0, -.6, .13, .16, 1.35, '8E6BF0', .04); box(.68, 0, -.48, .13, .16, 1.4, '8E6BF0', .04)
    poly([(-.3, .5), (.745, .67), (.745, .98), (-.3, .81)], -.1, .1, '8E6BF0', .04)
def t_clover():
    for i in range(4):
        a = pi / 4 + i * pi / 2; pts = [(.034 * 16 * sin(t) ** 3, .034 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) + .56) for t in (2 * pi * k / 40 for k in range(40))]
        b = a - pi / 2; poly([(x * cos(b) - z * sin(b), x * sin(b) + z * cos(b)) for x, z in pts], -.14, .14, '3FA34D', .09)
    ball(0, .02, 0, .16, '3FA34D'); box(.18, .06, -1.25, .12, .12, 1.1, '2F7F3C', .04).rotation_euler = (0, -.2, 0)
def t_bubble():
    ball(0, 0, 0, .85, '9FDCF5'); ball(-.32, -.68, .36, .2, WHITE, (1.1, .4, .8)); ball(.95, 0, .72, .3, 'C9B6F5'); ball(.86, -.24, .82, .08, WHITE); ball(-.85, 0, -.75, .22, 'FFC5DA')
def t_gold():
    import random; random.seed(7)
    for x, z, r, k in ((0, 0, .72, 1), (.55, -.2, .46, 2), (-.52, -.24, .48, 3), (.12, .42, .42, 4)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, 0, z)); o = bpy.context.object
        for v in o.data.vertices: v.co *= random.uniform(.86, 1.12)
        done(o, 'FFB800', .05, False)
    m = mats['FFB800'].node_tree.nodes; b = next(n for n in m if n.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = .55; b.inputs['Roughness'].default_value = .22
    b.inputs['Emission Color'].default_value = (1, .45, .02, 1); b.inputs['Emission Strength'].default_value = .28
    poly([(x * .26 + .62, z * .26 + .62) for x, z in star5(1, .3, 4)], -.75, -.68, WHITE, 0)
def t_diamond():
    c = '6FD6FF'
    cyl(0, 0, -.95, .02, 1.05, c, 0, r2=.95, n=8); cyl(0, 0, .1, .95, .42, 'B8EEFF', 0, r2=.55, n=8)
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.rotation_euler = (0, 0, .39)
            for p in o.data.polygons: p.use_smooth = False
    poly([(x * .27 - .42, z * .27 + .38) for x, z in star5(1, .28, 4)], -1.1, -1.04, WHITE, 0)
TRAILS = dict(heart=t_heart, paw=t_paw, star=t_star, blossom=t_blossom, snow=t_snow, note=t_note, clover=t_clover, bubble=t_bubble, gold=t_gold, diamond=t_diamond)


def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); mats.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 40; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = SIZE; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.86, .93, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62

    def area(loc, e, size, c):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = c
        o = bpy.data.objects.new('l', l); o.location = loc; bpy.context.collection.objects.link(o)
        from mathutils import Vector
        o.rotation_euler = (Vector((0, 0, .7)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-3.6, -4.6, 6.5), 430, 2.6, (1, .95, .87)); area((5, -3, 3), 95, 4, (.9, .96, 1)); area((0, 5, 5), 120, 3, (1, 1, 1))


def shoot(name, turn=32, up=27):
    from mathutils import Vector
    from bpy_extras.object_utils import world_to_camera_view
    s = bpy.context.scene; bpy.context.view_layer.update()
    az, el = math.radians(turn), math.radians(up)
    d = Vector((sin(az) * cos(el), -cos(az) * cos(el), sin(el)))
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); s.camera = cam
    cam.data.type = 'ORTHO'; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); cam.location = d * 12; cam.data.ortho_scale = 10; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in s.objects:
        if o.type == 'MESH':
            e = o.evaluated_get(dg); P += [world_to_camera_view(s, cam, e.matrix_world @ v.co) for v in e.data.vertices]
    x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P)
    m = cam.matrix_world.to_3x3(); cam.location += m @ Vector((((x0 + x1) / 2 - .5) * 10, ((y0 + y1) / 2 - .5) * 10, 0))
    cam.data.ortho_scale = max(x1 - x0, y1 - y0) * 10 * 1.03
    s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    for name, make in ALL.items():
        if ONLY and name not in ONLY: continue
        scene(); make(); shoot(name)
    for name, make in TRAILS.items():
        if 'trails' not in ONLY and name not in ONLY: continue
        scene(); make(); shoot(name, 14, 12)
