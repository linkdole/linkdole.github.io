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

def turn_all(objs, deg, at=(0, 0, 0)):
    """만들어 둔 조각들을 한꺼번에 돌린다"""
    from mathutils import Matrix, Vector
    bpy.context.view_layer.update()
    m = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(deg), 4, 'Z')
    for o in objs: o.matrix_world = m @ o.matrix_world


def since(before): return [o for o in bpy.context.scene.objects if o not in before]
def now(): return set(bpy.context.scene.objects)


def tube(pts, r, c):
    """점들을 잇는 둥근 막대"""
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for q, a in zip(sp.points, pts): q.co = (*a, 1)
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH')
    return done(bpy.context.object, c, 0)


def flat(pts, z0, z1, c, bevel=.04):
    """위에서 본 (x,y) 모양을 z0~z1 로 두껍게"""
    o = poly([(x, -y) for x, y in pts], 0, z1 - z0, c, bevel); o.rotation_euler = (pi / 2, 0, 0)
    o.location = (0, 0, z0); bpy.context.view_layer.update()
    return o


def airport():
    slab(3.0, 2.4, 'C9CFD2')
    box(.55, .72, 0, 1.7, .6, .55, WHITE); box(.55, .4, .14, 1.55, .06, .3, GLASS, .02); box(.55, .7, .53, 1.84, .74, .12, TEAL, .05)
    cyl(-1.0, .75, 0, .17, 1.35, IVORY, .03, r2=.14); cyl(-1.0, .75, 1.3, .2, .12, TEAL, .03, r2=.34); cyl(-1.0, .75, 1.41, .31, .26, GLASS, .03, r2=.37); cyl(-1.0, .75, 1.66, .42, .1, ORANGE, .04); cyl(-1.0, .75, 1.74, .02, .3, GREY, .01)
    for i in range(5): box(-1.15 + i * .58, -.98, .0, .32, .07, .015, WHITE, .005)
    b = now()  # 비행기: 코가 -y
    z = .5
    ball(0, 0, z, .3, WHITE, (1, 3.9, 1)); ball(0, -.86, z + .13, .19, GLASS, (.98, .8, .62))
    for k in (-1, 1):
        flat([(k * .1, -.32), (k * 1.32, .3), (k * 1.32, .52), (k * .1, .26)], z - .12, z - .04, ORANGE, .03)
        flat([(k * .05, .82), (k * .52, 1.06), (k * .52, 1.2), (k * .05, 1.1)], z + .08, z + .14, ORANGE, .02)
        cyl(k * .58, -.12, z - .27 - .19, .125, .4, TEAL, .04, (pi / 2, 0, 0)).location.z = z - .22
        for i in range(6): ball(k * .287, -.42 + i * .17, z + .08, .04, DARK, (.4, 1, 1))
    o = poly([(.62, z + .1), (1.0, z + .85), (1.22, z + .85), (1.14, z + .1)], -.04, .04, ORANGE, .03); o.rotation_euler = (0, 0, pi / 2)
    for x, y in ((0, -.72), (-.2, .2), (.2, .2)): cyl(x, y, .06, .09, .1, DARK, .03, (0, pi / 2, 0)); box(x, y, .1, .05, .05, .22, GREY, .01)
    turn_all(since(b), -38, (.12, -.22, 0))


def wave(w=2.8, d=2.3, y=0, c='39B3D7'):
    box(0, y, -.16, w, d, .18, c, .07)


def port():
    wave(3.0, 2.4)
    box(0, .92, -.1, 3.0, .58, .3, 'D9D2C2', .05)
    for x in (-1.3, .95): cyl(x, .72, .2, .07, .16, ORANGE, .02)
    # 방파제 등대
    cyl(1.05, .98, .18, .24, .1, GREY, .03); 
    for i, c in enumerate((WHITE, RED, WHITE, RED)): cyl(1.05, .98, .28 + i * .27, .2 - i * .018, .27, c, .01, r2=.182 - i * .018)
    cyl(1.05, .98, 1.35, .22, .05, DARK, .01); cyl(1.05, .98, 1.4, .11, .2, YELLOW, .01); cyl(1.05, .98, 1.6, .17, .16, RED, .02, r2=.02)
    box(-.75, 1.0, .2, .8, .4, .42, IVORY); box(-.75, .98, .6, .92, .52, .09, TEAL, .03); window(-.95, .79, .3, .2, .16); window(-.6, .79, .3, .2, .16)
    b = now()  # 여객선
    hull = [(-1.15, -.3), (.6, -.3), (.98, -.17), (1.3, 0), (.98, .17), (.6, .3), (-1.15, .3)]
    flat(hull, .0, .2, TEAL, .05); flat([(x * 1.03, y * 1.12) for x, y in hull], .18, .42, WHITE, .05)
    box(-.18, 0, .42, 1.5, .5, .27, IVORY, .06); box(-.25, 0, .69, 1.1, .44, .24, WHITE, .06); box(.18, 0, .92, .36, .4, .18, WHITE, .05); box(.36, 0, .97, .03, .3, .09, GLASS, .01)
    for i in range(6): 
        for k in (-1, 1): cyl(-.75 + i * .23, k * .245, .52, .065, .05, GLASS, .01, (pi / 2, 0, 0))
    for i in range(4): box(-.62 + i * .23, -.215, .75, .15, .04, .11, GLASS, .01)
    cyl(-.42, 0, .92, .13, .36, ORANGE, .03, r2=.12); cyl(-.42, 0, 1.12, .127, .08, WHITE, .01); 
    ring(.6, -.36, .3, .07, .025, RED, (pi / 2, 0, 0))
    turn_all(since(b), 0, (-.02, -.32, 0))
    for x, y, w in ((-1.0, -.9, .5), (.2, -1.0, .62), (1.1, -.75, .4)): box(x, y, .015, w, .05, .025, WHITE, .02)


def station():
    slab(3.0, 2.4, 'D8D2C6')
    box(0, .72, 0, 2.5, .62, .82, IVORY); box(0, .72, .8, 2.66, .78, .13, TEAL)
    box(0, .62, 0, .84, .7, 1.12, ORANGE); poly([(-.42, .9), (.42, .9), (.42, 1.1), (0, 1.5), (-.42, 1.1)], .25, .99, ORANGE, 0); gable(0, .27, .97, 1.1, .43, .42, TEAL, .12, .13)
    cyl(0, .26, .86, .2, .08, WHITE, .02, (pi / 2, 0, 0)); box(0, .2, 1.05, .03, .03, .13, DARK, .01); box(.045, .2, .98, .1, .03, .03, DARK, .01)
    for x in (-1.0, -.65, .65, 1.0): window(x, .4, .22, .2, .32)
    box(0, .05, 0, 2.9, .34, .12, GREY, .03)
    for y in (-.72, -.36): box(0, y, .02, 2.95, .05, .06, STONE, .01)
    for i in range(12): box(-1.32 + i * .24, -.54, 0, .09, .62, .04, WOOD, .01)
    # 기차
    b = now()
    box(-.35, 0, .16, 1.9, .52, .66, TEAL, .12); box(-.35, 0, .2, 1.92, .54, .13, ORANGE, .05)
    o = ball(.6, 0, .47, .33, TEAL, (1.9, .78, .97)); ball(.6, 0, .3, .3, ORANGE, (2.02, .87, .4))
    box(.77, 0, .56, .3, .4, .16, GLASS, .06)
    for i in range(5): box(-1.08 + i * .3, -.255, .46, .21, .04, .21, GLASS, .04)
    for y in (-.12, .12): ball(1.2, y, .36, .045, YELLOW)
    box(-.4, 0, .81, 1.2, .3, .06, GREY, .02)
    for x in (-1.05, -.7, .0, .35): cyl(x, -.2, .06, .11, .1, DARK, .02, (pi / 2, 0, 0))
    turn_all(since(b), 0, (.0, -.54, .06))


def hotel():
    slab(2.7, 2.2, 'CFE3C0')
    box(0, .2, 0, 1.7, 1.0, 1.95, 'FFE0B8', .07); box(0, .2, 1.93, 1.84, 1.14, .13, DEEP, .05)
    for z in (.72, 1.1, 1.48):
        for x in (-.57, -.19, .19, .57): window(x, -.31, z, .19, .2, IVORY)
        for y in (.0, .4): window(.86, y, z, .2, .2, IVORY, side=True)
    box(0, -.33, 0, .6, .08, .5, GLASS, .02); box(0, -.36, 0, .03, .08, .5, WHITE, .01); box(0, -.55, .54, 1.15, .52, .1, ORANGE, .04)
    for x in (-.48, .48): cyl(x, -.72, 0, .035, .55, YELLOW)
    box(0, -.62, 0, .5, .56, .03, RED, .01)
    # 지붕 위 침대
    box(-.0, .15, 2.06, 1.1, .66, .16, WOOD, .04); box(-.0, .15, 2.18, 1.06, .62, .16, WHITE, .07); box(.17, .15, 2.24, .74, .65, .15, TEAL, .06); box(-.36, .15, 2.32, .22, .42, .11, WHITE, .05); box(-.57, .15, 2.06, .08, .7, .58, WOOD, .04)
    tree(1.12, -.7, .55); bush(-1.08, -.65, .22)


def beach():
    wave(2.9, 2.3)
    flat([(-1.42, -1.12), (1.42, -1.12), (1.42, -.1), (.9, .06), (.35, -.02), (-.2, .22), (-.8, .2), (-1.42, .5)], 0, .1, 'FFE2A6', .04)
    for x, y, w in ((-.4, .75, .6), (.7, .5, .5), (.2, 1.0, .4)): box(x, y, .015, w, .05, .03, WHITE, .02)
    # 파라솔
    from mathutils import Euler
    cyl(-.35, -.42, .08, .035, 1.35, WHITE, .01)
    n = 48; R = .86; k = 9
    for part in range(8):
        v = [(0, 0, .42)]; f = []
        A = [part * pi / 4 + j * pi / 24 for j in range(7)]
        for i in range(1, k): v += [(R * sin(i / (k - 1) * 1.35) / sin(1.35) * cos(a), R * sin(i / (k - 1) * 1.35) / sin(1.35) * sin(a), .42 * (cos(i / (k - 1) * 1.35) - cos(1.35)) / (1 - cos(1.35))) for a in A]
        f += [(0, 1 + j, 2 + j) for j in range(6)] + [(1 + (i - 1) * 7 + j, 1 + i * 7 + j, 2 + i * 7 + j, 2 + (i - 1) * 7 + j) for i in range(1, k - 1) for j in range(6)]
        me = bpy.data.meshes.new('u'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('u', me); bpy.context.collection.objects.link(o)
        o.location = (-.35, -.42, 1.16); done(o, ORANGE if part % 2 else WHITE, 0); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .05
    ball(-.35, -.42, 1.6, .06, TEAL)
    # 비치볼·튜브·의자
    ball(.98, -.75, .33, .24, WHITE); 
    for a in (0, pi / 3, 2 * pi / 3): ring(.98, -.75, .33, .228, .03, (RED, TEAL, YELLOW)[int(a > .1) + int(a > 2)], (pi / 2, 0, a))
    box(-.2, -.72, .12, .95, .36, .07, TEAL, .03); box(-.72, -.72, .16, .42, .36, .07, TEAL, .03, (0, .75, 0)).location.z = .3
    ring(.75, .55, .08, .24, .1, RED); ring(.75, .55, .08, .24, .103, WHITE).scale = (.2, 1.0, 1.0)


def peak():
    slab(2.9, 2.3)
    def hill(x, y, R, H, c, top=None, tc=WHITE):
        o = cyl(x, y, 0, R, H, c, .1, r2=R * .12, n=9)
        for p in o.data.polygons: p.use_smooth = False
        if top:
            t = cyl(x, y, H * (1 - top), R * (.12 + .88 * top) + .035, H * top + .03, tc, .05, r2=R * .12 + .02, n=9)
            for p in t.data.polygons: p.use_smooth = False
    hill(-.3, .3, 1.02, 1.75, '4E9B4A', .3); hill(.72, .45, .72, 1.1, '6DB35A'); hill(-1.0, .55, .5, .75, '6DB35A')
    # 오솔길과 푯말
    for x, y in ((.05, -.95), (.12, -.75), (.02, -.58)): cyl(x, y, 0, .11, .03, 'E8DDC4', .01)
    box(.62, -.55, 0, .07, .07, .75, WOOD, .02); poly([(.36, .5), (.86, .5), (1.0, .6), (.86, .7), (.36, .7)], -.64, -.58, ORANGE, .02)
    for x, y, s in ((-1.12, -.55, .72), (-.72, -.8, .55), (1.15, -.35, .6)):
        cyl(x, y, 0, .06 * s, .3 * s, WOOD)
        for i in range(3): cyl(x, y, (.24 + i * .3) * s, (.42 - i * .09) * s, .5 * s, LEAF, .02, r2=.02)


def park():
    slab(2.9, 2.3)
    tree(-.95, .55, 1.25); tree(1.12, .7, .8)
    flat([(-1.4, -.95), (-.5, -.8), (.4, -.95), (1.4, -.75), (1.4, -.4), (.4, -.6), (-.5, -.45), (-1.4, -.6)], 0, .025, 'F1E2C0', .005)
    # 그네
    for x in (-.35, .85):
        for y in (.0, .6): tube([(x, .3, 1.2), (x, .3 + (y - .3) * 1.25, 0)], .045, ORANGE)
    tube([(-.42, .3, 1.2), (.92, .3, 1.2)], .05, ORANGE)
    for x, dy in ((.0, -.14), (.5, .12)):
        for k in (-.13, .13): tube([(x + k, .3, 1.18), (x + k, .3 + dy, .4)], .014, STONE)
        box(x, .3 + dy, .35, .34, .18, .06, TEAL, .02)
    # 벤치
    box(-.85, -.28, .24, .75, .24, .06, WOOD, .02); box(-.85, -.15, .36, .75, .05, .24, WOOD, .02)
    for x in (-1.12, -.58): box(x, -.24, 0, .06, .22, .26, DARK, .01)
    for x, y, c in ((.95, -.98, RED), (1.18, -.95, YELLOW), (.72, -1.02, PINK), (-1.2, -1.0, YELLOW), (-.98, -1.03, RED)): cyl(x, y, 0, .015, .12, LEAF, .005); ball(x, y, .16, .075, c)


def library():
    slab(2.8, 2.2)
    box(0, .2, 0, 2.1, 1.05, .14, GREY, .03); box(0, .2, .12, 2.0, .95, .95, 'EFE0C8'); box(0, .2, 1.05, 2.16, 1.12, .13, DEEP, .04)
    for x in (-.78, -.4, .4, .78): cyl(x, -.42, .1, .075, .9, WHITE, .02)
    box(0, -.45, .98, 2.0, .3, .12, WHITE, .04); box(0, -.5, 0, 1.9, .5, .1, GREY, .03)
    door(0, -.29, .42, .66, WOOD, False)
    for x in (-.58, .58): window(x, -.28, .34, .26, .42)
    for y in (0, .4): window(1.01, y, .34, .24, .42, side=True)
    # 지붕 위 펼친 책
    b = now()
    for k in (-1, 1):
        poly([(0, 0), (k * .28, .1), (k * .78, .06), (k * .78, .17), (k * .28, .24), (0, .12)], -.42, .42, WHITE, .02)
        poly([(0, -.06), (k * .28, .04), (k * .84, .0), (k * .84, .06), (k * .28, .1), (0, 0)], -.47, .47, ORANGE, .02)
        for i in range(3): box(k * .5, -.22 + i * .2, .2, .42, .045, .015, 'AEBBC0', .004, (0, k * .07, 0))
    o = since(b); from mathutils import Matrix
    bpy.context.view_layer.update()
    for q in o: q.matrix_world = Matrix.Translation((0, .15, 1.36)) @ Matrix.Rotation(math.radians(24), 4, 'X') @ q.matrix_world
    box(0, .3, 1.16, .4, .3, .2, WOOD, .04)
    bush(-1.15, -.72, .2); bush(1.15, -.72, .2)


def kids():
    slab(2.9, 2.3)
    box(-.25, .3, 0, 1.75, 1.0, .85, 'FFE27A'); gable(-.25, -.2, .8, .83, .87, .6, RED); poly([(-1.12, .8), (-.25, 1.42), (.62, .8)], -.2, .8, 'FFE27A', .02)
    cyl(-.25, -.22, .95, .17, .06, WHITE, .02, (pi / 2, 0, 0)).location.z = 1.06; ball(-.25, -.27, 1.06, .1, PINK, (1, .4, 1))
    door(-.25, -.22, .42, .6, TEAL); window(-.8, -.21, .25, .28, .3); window(.28, -.21, .25, .28, .3); window(.63, .3, .25, .4, .32, side=True)
    # 미끄럼틀
    box(1.0, .55, 0, .42, .42, .75, BLUE, .05); box(1.0, .55, .73, .5, .5, .06, WHITE, .02)
    poly([(.0, .0), (.95, .72), (.95, .82), (.0, .1), (-.18, .1), (-.18, .0)], -.17, .17, ORANGE, .03).matrix_world = __import__('mathutils').Matrix.Translation((1.0, -.62, .02)) @ __import__('mathutils').Matrix.Rotation(pi / 2, 4, 'Z')
    # 블록
    for x, y, z, c in ((-1.12, -.75, 0, RED), (-.84, -.8, 0, BLUE), (-.98, -.77, .24, GREEN)): box(x, y, z, .25, .25, .24, c, .04)
    ball(.35, -.85, .16, .16, WHITE); ring(.35, -.85, .16, .15, .03, RED, (pi / 2.6, 0, .4))


def fuel():
    slab(2.9, 2.3, 'C9CFD2')
    box(-.65, .75, 0, 1.3, .6, .85, IVORY); box(-.65, .75, .83, 1.42, .72, .1, TEAL, .03); box(-.65, .43, .12, 1.05, .06, .5, GLASS, .02)
    for x in (-.75, .85): cyl(x, -.05, 0, .06, 1.35, WHITE)
    box(.05, -.05, 1.33, 2.35, 1.35, .22, ORANGE, .07); box(.05, -.05, 1.38, 2.37, 1.37, .07, WHITE, .02)
    for x in (-.75, .85):
        box(x, -.15, 0, .55, .42, .08, GREY, .03); box(x, -.2, .08, .34, .26, .68, RED, .05); box(x, -.34, .47, .24, .03, .18, GLASS, .02)
        tube([(x + .18, -.2, .62), (x + .3, -.24, .5), (x + .29, -.26, .25), (x + .2, -.28, .34)], .025, DARK)
    # 기름 넣는 차
    b = now()
    box(0, 0, .12, 1.05, .52, .26, YELLOW, .1); box(-.05, 0, .34, .62, .46, .26, YELLOW, .1); box(-.05, 0, .39, .5, .48, .15, GLASS, .03); box(-.05, 0, .39, .64, .36, .15, GLASS, .03)
    for x in (-.32, .32):
        for y in (-.24, .24): cyl(x, y, .06, .12, .1, DARK, .03, (pi / 2, 0, 0)).location.z = .12
    for y in (-.16, .16): ball(.52, y, .27, .05, WHITE)
    turn_all(since(b), 0, (.1, -.78, 0))


def temple():
    slab(2.8, 2.3)
    box(0, .15, 0, 2.2, 1.45, .2, 'BFB8AA', .04); box(0, .15, .2, 1.6, .95, .62, IVORY)
    for x in (-.8, -.27, .27, .8): cyl(x, -.36, .2, .07, .66, 'B8432F', .02)
    for x in (-.8, .8): cyl(x, .66, .2, .07, .66, 'B8432F', .02)
    cyl(.8, .15, .2, .07, .66, 'B8432F', .02)
    for x in (-.53, 0, .53): box(x, -.335, .24, .4, .05, .5, '3E8E72', .02); box(x, -.365, .28, .32, .03, .4, 'F6E9D2', .01); box(x, -.38, .28, .025, .03, .4, '3E8E72', .004); box(x, -.38, .47, .32, .03, .025, '3E8E72', .004)
    box(0, .15, .84, 1.86, 1.2, .1, '2F7F6B', .03)
    for i in range(9): box(-.84 + i * .21, -.47, .86, .07, .08, .07, ORANGE, .01)
    # 처마 끝이 들린 기와지붕
    n, m = 24, 10; v = []; f = []; L, W, H = 1.42, 1.02, .62
    for i in range(n + 1):
        u = -1 + 2 * i / n
        for j in range(-m, m + 1):
            t = j / m; k = abs(t); half = L * (.8 + .2 * k ** .8)
            z = H * (1 - k) ** 1.45 + .2 * abs(u) ** 3 * k ** 2 + .07 * abs(u) ** 4 * (1 - k)
            v.append((u * half, t * W, z))
    q = 2 * m + 1
    f = [(i * q + j, (i + 1) * q + j, (i + 1) * q + j + 1, i * q + j + 1) for i in range(n) for j in range(q - 1)]
    me = bpy.data.meshes.new('r'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('r', me); bpy.context.collection.objects.link(o); o.location = (0, .15, .98); done(o, '4A5A63', 0)
    so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .1; so.offset = 0
    poly([(-.85, 0), (0, .5), (.85, 0)], -1.0, 1.0, 'F1DFBF', .01).matrix_world = __import__('mathutils').Matrix.Translation((0, .15, .98)) @ __import__('mathutils').Matrix.Rotation(pi / 2, 4, 'Z')
    for i in range(17):  # 기왓골
        u = -1 + i / 8; tube([(u * L * (.8 + .2 * k ** .8), .15 - k * W, .98 + .055 + H * (1 - k) ** 1.45 + .2 * abs(u) ** 3 * k ** 2 + .07 * abs(u) ** 4 * (1 - k)) for k in (j / 10 for j in range(11))], .024, '6B7D87')
    tube([(u * L * .8, .15, .98 + H + .07 + .09 * abs(u) ** 4) for u in (-1 + i / 8 for i in range(17))], .07, '3A474E')
    box(0, -.72, 0, .7, .3, .1, 'BFB8AA', .02); box(0, -.6, .1, .7, .2, .08, 'BFB8AA', .02)
    bush(-1.18, -.8, .2); bush(1.18, -.8, .2)


def movie():
    slab(2.7, 2.2, 'E9DCC3')
    box(0, .25, 0, 2.0, 1.05, 1.15, DEEP); box(0, .25, 1.13, 2.12, 1.17, .12, ORANGE, .04)
    box(0, -.32, .78, 1.7, .14, .3, WHITE, .04); 
    for i in range(9): ball(-.76 + i * .19, -.42, .83, .032, YELLOW); ball(-.76 + i * .19, -.42, 1.04, .032, YELLOW)
    box(0, -.3, 0, .7, .08, .62, GLASS, .02); box(0, -.34, 0, .03, .08, .62, WHITE, .01)
    for x, c in ((-.68, RED), (.68, TEAL)): box(x, -.29, .16, .34, .06, .5, YELLOW, .02); box(x, -.32, .2, .27, .05, .42, c, .01)
    window(1.0, .25, .4, .5, .4, side=True)
    # 팝콘 통
    n = 12
    cyl(-.38, .2, 1.25, .3, .62, WHITE, .02, r2=.42)
    for i in range(n):
        a = 2 * pi * i / n
        if i % 2 == 0:
            r0, r1, da = .306, .426, pi / n * .96
            v = [(r * cos(a + s * da), r * sin(a + s * da), z) for r, z in ((r0, 0), (r1, .62)) for s in (-1, -.5, 0, .5, 1)]
            me = bpy.data.meshes.new('s'); me.from_pydata(v, [], [(j, j + 1, j + 6, j + 5) for j in range(4)]); me.update(); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); o.location = (-.38, .2, 1.25); done(o, RED, 0)
    import random; random.seed(3)
    for i in range(34):
        a, r = random.uniform(0, 2 * pi), .38 * random.uniform(0, 1) ** .5
        ball(-.38 + r * cos(a), .2 + r * sin(a), 1.88 + .24 * (1 - (r / .4) ** 2), random.uniform(.085, .12), random.choice(['FFF3CF', 'FFE08A', 'FFF8E4']))
    # 슬레이트
    box(.5, .2, 1.27, .72, .1, .44, DARK, .03); b = now(); box(0, 0, 0, .74, .1, .13, WHITE, .02)
    for i in range(4): box(-.27 + i * .18, -.01, .0, .08, .1, .13, DARK, .005)
    from mathutils import Matrix
    o = since(b); bpy.context.view_layer.update()
    for q in o: q.matrix_world = Matrix.Translation((.5, .2, 1.8)) @ Matrix.Rotation(-.24, 4, 'Y') @ q.matrix_world
    bush(-1.15, -.7, .2)


def hair():
    shop('FFE9E2', TEAL, WHITE)
    awning(0, -.38, .82, 1.9, TEAL, WHITE, 6)
    door(-.55, -.39, .42, .7, ORANGE, False); window(.38, -.39, .22, .85, .42); window(1.0, .2, .4, .5, .4, side=True)
    # 삼색등
    cyl(-1.08, -.6, 0, .13, .1, GREY, .02); cyl(-1.08, -.6, .1, .095, .72, WHITE, .01); cyl(-1.08, -.6, .82, .13, .08, GREY, .02); ball(-1.08, -.6, .95, .1, WHITE)
    for k, c in ((0, RED), (pi, BLUE)): tube([(-1.08 + .093 * cos(k + t * 9), -.6 + .093 * sin(k + t * 9), .13 + .66 * t) for t in (i / 40 for i in range(41))], .034, c)
    # 지붕 위 가위
    from mathutils import Matrix
    b = now()
    for k in (-1, 1):
        q = now()
        poly([(-.05, -.05), (.05, -.05), (.075, .5), (0, .95), (-.03, .5)], -.05 - .05 * k, .02 - .05 * k, 'C3CDD2', .02); ring(0, -.015 - .05 * k, -.4, .2, .065, ORANGE, (pi / 2, 0, 0)); box(0, -.015 - .05 * k, -.24, .1, .07, .24, ORANGE, .03)
        bpy.context.view_layer.update()
        for o in since(q): o.matrix_world = Matrix.Rotation(k * .42, 4, 'Y') @ o.matrix_world
    cyl(0, -.02, -.05, .06, .26, YELLOW, .02, (pi / 2, 0, 0)).location.z = 0
    bpy.context.view_layer.update()
    for o in since(b): o.matrix_world = Matrix.Translation((0, .15, 1.93)) @ Matrix.Rotation(-.12, 4, 'X') @ o.matrix_world


def pool():
    slab(2.9, 2.3, 'F1E6D2')
    box(0, 0, -.02, 2.45, 1.75, .09, WHITE, .04); box(0, 0, .02, 2.2, 1.5, .07, '46C3E6', .02)
    for y in (-.28, .28):
        for i in range(13): ball(-1.0 + i * .167, y, .11, .06, RED if i % 2 else WHITE)
    for x, y, w in ((-.6, 0, .4), (.5, -.5, .34), (.35, .52, .4)): box(x, y, .085, w, .035, .015, WHITE, .01)
    # 튜브와 물안경 쓴 아이 대신 노란 오리 튜브
    ring(.45, 0, .2, .3, .15, YELLOW); ball(.45, -.32, .5, .19, YELLOW); ball(.45, -.52, .47, .08, ORANGE, (1.2, 1, .6))
    for k in (-1, 1): ball(.45 + k * .1, -.47, .57, .035, DARK)
    # 사다리와 다이빙대
    for y in (.45, .75): tube([(-1.0, y, .08), (-1.0, y, .5), (-1.08, y, .58), (-1.2, y, .5), (-1.2, y, .02)], .035, GREY)
    box(-1.22, -.35, 0, .3, .34, .62, TEAL, .04); box(-.9, -.35, .62, .95, .28, .06, ORANGE, .03)
    for k in (-.14, .14): tube([(-1.32, -.35 + k, .65), (-1.32, -.35 + k, .95), (-1.05, -.35 + k, .95), (-1.05, -.35 + k, .65)], .02, GREY)
    # 파라솔
    cyl(1.12, .8, 0, .03, .95, WHITE, .01); cyl(1.12, .8, .85, .5, .28, TEAL, .03, r2=.03, n=12)


def farm():
    slab(3.0, 2.3, 'A9713F')
    for i in range(4): box(.52, -.82 + i * .42, 0, 1.75, .24, .1, '7C4A28', .05)
    for i in range(4):
        for j in range(4):
            x, y = -.12 + j * .43, -.82 + i * .42
            if i == 0: ball(x, y, .19, .15, '8FCB4F', (1, 1, .8)); ball(x, y, .23, .1, 'C9E88C')
            elif i == 1: ball(x, y, .14, .09, 'F07A2B'); [cyl(x + dx, y, .2, .035, .22, LEAF, .01, (0, dx * 5, 0), r2=.005) for dx in (-.05, 0, .05)]
            elif i == 2: ball(x, y, .22, .16, LEAF, (1, 1, 1.1)); [ball(x + a, y - .13, .22 + c, .05, RED) for a, c in ((-.07, .04), (.07, -.02), (0, .1))]
            else: [cyl(x + a, y, .08, .03, .4, GREEN, .01, r2=.01) for a in (-.08, 0, .08)]
    box(-.92, .4, 0, .8, .95, .62, RED); gable(-.92, -.075, .875, .6, .4, .36, IVORY, .1, .1); poly([(-1.32, .58), (-.92, .94), (-.52, .58)], -.075, .875, RED, .02)
    box(-.92, -.09, 0, .42, .06, .5, WHITE, .02); box(-.92, -.12, .03, .35, .05, .43, 'B8372A', .01); box(-.92, -.15, .22, .36, .03, .05, WHITE, .005, (0, .9, 0))
    # 물뿌리개
    cyl(-.95, -.72, 0, .17, .32, TEAL, .03, r2=.15); tube([(-.8, -.72, .1), (-.55, -.72, .36)], .035, TEAL); cyl(-.52, -.72, .33, .04, .09, TEAL, .01, (0, .8, 0), r2=.09); ring(-1.1, -.72, .22, .12, .025, TEAL, (pi / 2, 0, 0))


def police():
    slab(2.7, 2.2, 'CFE3C0')
    box(0, .2, 0, 2.0, 1.1, 1.1, WHITE); box(0, .2, .0, 2.03, 1.13, .22, BLUE, .03); box(0, .2, 1.08, 2.12, 1.22, .16, BLUE, .05)
    box(0, -.4, 0, .74, .14, 1.0, 'E6EEF6', .03); box(0, -.48, 0, .5, .05, .62, GLASS, .02); box(0, -.5, 0, .03, .05, .62, WHITE, .01); box(0, -.62, .68, .95, .5, .1, BLUE, .04)
    for x in (-.7, .7): window(x, -.36, .42, .32, .36)
    window(1.0, .2, .42, .5, .36, side=True)
    # 지붕 위 방패 배지와 경광등
    sh = [(0, -.5), (.3, -.32), (.43, -.02), (.43, .34), (.2, .32), (0, .45), (-.2, .32), (-.43, .34), (-.43, -.02), (-.3, -.32)]
    poly([(x * 1.0, z + 1.72) for x, z in sh], .06, .2, YELLOW, .04); poly([(x * .8, z * .8 + 1.72) for x, z in sh], .0, .1, BLUE, .03)
    poly([(x * .22, z * .22 + 1.72) for x, z in star5(1, .5)], -.06, .04, WHITE, .02)
    for x, c in ((-.75, RED), (.75, BLUE)): cyl(x, -.1, 1.23, .15, .06, GREY, .02); cyl(x, -.1, 1.29, .12, .15, c, .05)
    bush(-1.1, -.72, .2); bush(1.1, -.72, .2)


def label(txt, x, y, z, size, c):
    """앞면에 붙는 글자"""
    cu = bpy.data.curves.new('l', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = .015; cu.offset = .006; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    o = bpy.data.objects.new('l', cu); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (pi / 2, 0, 0)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH')
    return done(bpy.context.object, c, 0, False)


def tower(x, y, h, no, c):
    """베란다가 있는 아파트 한 동"""
    w, d = 1.0, .74; f = int((h - .72) / .32)
    box(x, y, 0, w, d, h, 'FFF6E6', .04); box(x, y, h - .36, w + .03, d + .03, .36, c, .04); box(x, y, h - .02, w - .16, d - .16, .1, GREY, .03); box(x + .2, y + .08, h + .06, .3, .3, .16, WHITE, .03)
    label(no, x, y - d / 2 - .02, h - .18, .23, WHITE)
    for i in range(f):
        z = .42 + i * .32
        for k in (-.23, .23):
            box(x + k, y - d / 2 - .01, z, .36, .06, .21, GLASS, .02); box(x + k, y - d / 2 - .07, z - .03, .4, .14, .1, WHITE, .02)
        for k in (-.17, .17): window(x + w / 2 + .005, y + k, z, .15, .15, side=True)
    box(x, y - d / 2, 0, .3, .08, .3, TEAL, .02); box(x, y - d / 2 - .1, .3, .46, .26, .06, c, .02)


def apt():
    slab(2.9, 2.4, 'CFE3C0')
    tower(-.62, .5, 2.75, '101', ORANGE); tower(.72, .2, 2.1, '102', ORANGE)
    flat([(-1.4, -.72), (1.4, -.72), (1.4, -.46), (-1.4, -.46)], 0, .02, 'E8DDC4', .005)
    tree(-1.1, -.92, .5); tree(-.45, -.95, .42); bush(.1, -.95, .17); tree(1.2, -.95, .5); bush(.75, -.98, .15)


def house():
    slab(2.9, 2.4)
    # 네모난 이층 주택: 흰 벽, 나무 벽, 마당과 대문
    box(-.25, .35, 0, 1.75, 1.1, .85, WHITE, .04); box(-.55, .4, .85, 1.15, 1.0, .78, 'C98F55', .04)
    box(-.25, .35, .83, 1.9, 1.24, .1, DEEP, .03); box(-.55, .4, 1.61, 1.36, 1.2, .12, DEEP, .03)
    for i in range(7): box(-1.06 + i * .17, -.115, .95, .018, .03, .66, 'A86F3A', .004)
    window(-.55, -.13, 1.08, .62, .32); window(.06, .4, 1.08, .4, .32, side=True)
    window(.18, -.21, .2, .52, .42); door(-.72, -.21, .34, .6, ORANGE); window(.65, .35, .24, .5, .34, side=True)
    for x in (.14, .55): cyl(x, -.14, .93, .018, .24, GREY, .005)  # 테라스 난간
    box(.36, -.14, 1.15, .5, .03, .03, GREY, .005); cyl(.57, .85, .93, .018, .24, GREY, .005); box(.57, .36, 1.15, .03, 1.0, .03, GREY, .005)
    cyl(.32, .3, .93, .09, .12, ORANGE, .02); ball(.32, .3, 1.12, .13, LEAF)
    # 담장·대문·잔디 마당
    for x, w in ((-1.22, .3), (.45, 1.9)): box(x, -1.05, 0, w, .1, .34, IVORY, .02); box(x, -1.05, .33, w + .04, .15, .05, STONE, .015)
    for x in (-1.02, -.55): box(x, -1.05, 0, .12, .15, .52, STONE, .02)
    box(-.785, -1.05, .02, .33, .05, .4, TEAL, .015)
    for i in range(3): cyl(-.75, -.86 + i * .2, 0, .1, .025, 'E8DDC4', .005)
    tree(1.12, .1, 1.0); bush(1.1, -.72, .18); bush(.6, -.78, .14, 'FF9E8A')


def villa():
    slab(2.8, 2.3, 'D8D2C6')
    # 기둥 위에 올린 빨간 벽돌 빌라
    for x in (-.95, -.3, .95):
        for y in (-.25, .75): box(x, y, 0, .14, .14, .5, 'E9DCC3', .02)
    box(.32, .3, 0, 1.0, .9, .5, 'E9DCC3', .03); box(.32, -.17, 0, .34, .06, .42, GLASS, .02)
    box(0, .25, .5, 2.15, 1.25, 1.4, 'C9614A', .04); box(0, .25, 1.88, 2.25, 1.35, .1, IVORY, .03)
    for z in (.94, 1.38): box(0, .25, z, 2.17, 1.27, .05, IVORY, .01)
    for z in (.6, 1.04, 1.48):
        for x in (-.72, .72):
            box(x, -.39, z + .03, .5, .06, .25, GLASS, .02); box(x, -.46, z, .56, .18, .11, WHITE, .02)
        window(0, -.38, z + .02, .2, .2, IVORY)
        for y in (0, .5): window(1.08, y, z + .02, .22, .2, IVORY, side=True)
    box(-.6, .2, 1.98, .5, .5, .3, IVORY, .03); cyl(.45, .4, 1.98, .2, .34, '4FA3D9', .04)  # 옥탑과 물탱크
    b = now()  # 주차한 차
    box(0, 0, .1, .44, .85, .2, YELLOW, .08); box(0, .06, .27, .38, .48, .2, YELLOW, .08); box(0, .06, .3, .4, .4, .12, GLASS, .03); box(0, .06, .3, .3, .5, .12, GLASS, .03)
    for x in (-.2, .2):
        for y in (-.26, .26): cyl(x, y, 0, .1, .09, DARK, .02, (0, pi / 2, 0)).location.z = .1
    for x in (-.13, .13): ball(x, -.42, .21, .04, WHITE)
    turn_all(since(b), 0, (-.63, -.28, 0)); bush(1.15, -.8, .2); bush(.85, -.88, .14)


def oneroom():
    slab(2.3, 2.1, 'CFE3C0')
    # 좁고 높은 원룸. 한 칸만 불이 켜져 있다
    box(-.1, .2, 0, 1.25, 1.1, 2.25, 'A9D5D3', .06); box(-.1, .2, 2.23, 1.37, 1.22, .12, WHITE, .03); box(-.1, .2, 0, 1.28, 1.13, .5, WHITE, .03)
    for i in range(4):
        z = .66 + i * .4
        for x in (-.4, .2):
            on = (i, x) == (2, .2)
            box(x, -.35, z - .03, .42, .07, .3, WHITE, .02); box(x, -.375, z, .34, .07, .24, 'FFD45C' if on else GLASS, .02)
        for y in (.0, .42): window(.53, y, z - .02, .2, .22, side=True)
    for x, i in ((-.4, 0), (.2, 1), (-.4, 3)): box(x + .02, -.47, .58 + i * .4, .2, .14, .1, GREY, .02)  # 실외기
    box(-.1, -.37, 0, .4, .06, .42, ORANGE, .02); box(-.1, -.5, .46, .8, .34, .07, ORANGE, .03)
    for i in range(3): box(.72 - .001, -.62, .0 + i * .14, .3, .2, .13, (IVORY, YELLOW, IVORY)[i], .02)  # 택배 상자
    tree(-.95, -.62, .6); bush(.95, .75, .2)


def dorm():
    slab(3.0, 2.2)
    box(0, .35, 0, 2.5, .8, 1.45, 'F3C58F', .05); box(0, .35, 1.43, 2.6, .9, .1, WHITE, .03); box(0, .3, 0, .62, 1.0, 1.72, DEEP, .04); box(0, .3, 1.7, .72, 1.1, .1, WHITE, .03)
    for z in (.18, .6, 1.02):
        for x in (-1.0, -.55, .55, 1.0): window(x, -.055, z, .24, .24)
        for y in (.16, .54): window(1.26, y, z, .18, .24, side=True)
    # 침대 표시
    box(0, -.21, 1.08, .46, .05, .4, WHITE, .05); box(0, -.25, 1.18, .34, .04, .07, ORANGE, .01); box(-.16, -.25, 1.14, .035, .04, .24, ORANGE, .01); box(.16, -.25, 1.14, .035, .04, .12, ORANGE, .01); ball(-.09, -.26, 1.3, .045, ORANGE)
    box(0, -.2, 0, .4, .06, .5, GLASS, .02); box(0, -.22, 0, .03, .06, .5, WHITE, .01); box(0, -.4, .55, .8, .5, .08, ORANGE, .03)
    # 자전거 두 대
    for x, c in ((.72, RED), (1.12, TEAL)):
        for y in (-.88, -.52): ring(x, y, .15, .13, .022, DARK, (0, pi / 2, 0))
        tube([(x, -.88, .15), (x, -.8, .34), (x, -.62, .3), (x, -.52, .15)], .02, c); tube([(x, -.8, .34), (x, -.7, .15), (x, -.62, .3)], .02, c); box(x, -.61, .33, .08, .13, .035, DARK, .01); tube([(x - .1, -.83, .42), (x + .1, -.83, .42)], .018, DARK); tube([(x, -.8, .34), (x, -.83, .42)], .018, c)
    tree(-1.15, -.6, .75); bush(-.7, -.75, .19)


def rural():
    slab(2.9, 2.3, 'D9BE8C')
    # 시골집: 마루와 파란 기와, 장독대
    box(-.2, .3, 0, 2.1, 1.1, .2, STONE, .04); box(-.2, .42, .2, 1.8, .8, .68, IVORY, .03); box(-.2, -.08, .2, 1.8, .32, .07, WOOD, .02)
    for x in (-1.06, -.48, .1, .66): box(x, -.2, .2, .08, .08, .72, WOOD, .015)
    for x in (-.77, -.19, .38):
        box(x, .01, .3, .4, .05, .48, WOOD, .015); box(x, -.02, .34, .33, .04, .4, 'FFF6E6', .01)
        box(x, -.04, .34, .022, .03, .4, WOOD, .004); box(x, -.04, .53, .33, .03, .022, WOOD, .004)
    v = []; hx, hy, rx, z0, h = 1.28, .84, .62, .0, .6
    from mathutils import Matrix
    v = [(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0), (-rx, 0, h), (rx, 0, h)]
    me = bpy.data.meshes.new('h'); me.from_pydata(v, [], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)]); me.update(); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o); o.location = (-.2, .3, .9); done(o, '3E7FB8', .03, False)
    for i in range(12):
        x = -hx + .1 + i * (2 * hx - .2) / 11; t = min(1, (hx - abs(x)) / (hx - rx)); tube([(x - .2, .3 - hy, .925), (x - .2, .3 - hy * (1 - t), .925 + h * t)], .03, '5B9AD0')
    for i in range(7):
        y = -hy + .12 + i * (2 * hy - .24) / 6; t = 1 - abs(y) / hy; tube([(hx - .2, .3 + y, .925), (hx - .2 - (hx - rx) * t, .3 + y, .925 + h * t)], .03, '5B9AD0')
    tube([(-rx - .2, .3, 1.53), (rx - .2, .3, 1.53)], .055, '2C5F8E')
    for a, b2 in (((hx, -hy), (rx, 0)), ((-hx, -hy), (-rx, 0)), ((hx, hy), (rx, 0))): tube([(a[0] - .2, a[1] + .3, .93), (b2[0] - .2, b2[1] + .3, 1.53)], .045, '2C5F8E')
    # 장독대
    cyl(1.05, -.62, 0, .42, .08, STONE, .03)
    for x, y, k in ((.9, -.55, 1), (1.18, -.5, .85), (1.08, -.82, .72)): ball(x, y, .08 + .19 * k, .19 * k, '7A4526', (1, 1, 1.05)); cyl(x, y, .08 + .34 * k, .13 * k, .06, '5F341B', .02)
    for x, y, c in ((-1.2, -.85, RED), (-1.02, -.95, YELLOW), (-.84, -.88, PINK)): cyl(x, y, 0, .015, .14, LEAF, .005); ball(x, y, .18, .08, c)
    tree(1.15, .75, .95)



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


ALL = dict(night=night, home=home, family=family, school=school, academy=academy, work=work, stop=stop, food=food, cafe=cafe, mart=mart, hospital=hospital, church=church, sport=sport, etc=etc,
           airport=airport, port=port, station=station, hotel=hotel, beach=beach, peak=peak, park=park, library=library, kids=kids, fuel=fuel, temple=temple, movie=movie, hair=hair, pool=pool, farm=farm, police=police,
           apt=apt, house=house, villa=villa, oneroom=oneroom, dorm=dorm, rural=rural)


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
