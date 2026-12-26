"""우리 이모티콘 '귤이'를 블렌더로 그린다.  python3 scripts/gyul3d.py 출력폴더 [크기] [이름...]  → 글자까지 얹으려면 gyul_text.py"""
import math
from math import cos, pi, sin, sqrt
import bpy
from mathutils import Vector
from places3d import (BLUE, DARK, GLASS, GREEN, GREY, IVORY, LEAF, ONLY, ORANGE, OUT, PINK, RED, SIZE, TEAL, WHITE, WOOD, YELLOW, ball, box, cyl, mat, poly, ring, scene)

BODY, LIMB, INK, CHEEK, MOUTH, TONGUE, TEAR, GOLD = 'FF8A14', 'F27208', '2A1710', 'FF5A4A', '7A1F16', 'FF7D7D', '7FD4FF', 'FFC933'
SQ = .9  # 귤은 살짝 납작하다


def at(x, z, out=0):
    """몸 앞면의 한 점"""
    y = -sqrt(max(.02, 1 - x * x - (z / SQ) ** 2))
    n = Vector((x, y, z / SQ ** 2)).normalized()
    return Vector((x, y, z)) + n * out, n


def tube(pts, r, c, closed=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.order_u = 4; sp.use_endpoint_u = True; sp.use_cyclic_u = closed; sp.resolution_u = 14
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); cu.materials.append(mat(c))
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    if not closed:
        for q in (pts[0], pts[-1]): ball(*q, r, c)
    return bpy.context.object


def line(pts, r=.035, c=INK, out=.005):
    return tube([at(x, z, out)[0] for x, z in pts], r, c)


def arc(cx, cz, w, h, n=9):
    """h>0 이면 ∩, h<0 이면 ∪"""
    return [(cx + w * cos(pi - pi * i / (n - 1)), cz + h * sin(pi * i / (n - 1))) for i in range(n)]


def dot(x, z, rx, rz, c, out=0, thick=.35):
    p, n = at(x, z, out)
    o = ball(*p, 1, c, (rx, min(rx, rz) * thick, rz)); o.rotation_euler = n.to_track_quat('-Y', 'Z').to_euler()
    return o


def heart(x, y, z, s, c=RED, rot=0, tilt=0):
    pts = []
    for i in range(40):
        t = 2 * pi * i / 40
        pts.append((s * .062 * 16 * sin(t) ** 3 * .95, s * .062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))))
    o = poly(pts, -s * .22, s * .22, c, s * .16); o.location = (x, y, z); o.rotation_euler = (tilt, rot, 0)
    for p in o.data.polygons: p.use_smooth = True
    return o


def star(x, y, z, s, c=GOLD, rot=0):
    o = poly([((s if i % 2 == 0 else s * .5) * sin(pi * i / 5), (s if i % 2 == 0 else s * .5) * cos(pi * i / 5)) for i in range(10)], -s * .2, s * .2, c, s * .12)
    o.location = (x, y, z); o.rotation_euler = (0, rot, 0); return o


# 얼굴 ---------------------------------------------------------------
EX, EZ = .36, .06
def eyes(kind='open', look=(0, 0)):
    for s in (-1, 1):
        x = s * EX
        if kind == 'open':
            dot(x, EZ, .125, .165, INK)
            dot(x - .035 + look[0], EZ + .065 + look[1], .045, .05, WHITE, .04); dot(x + .045 + look[0], EZ - .06 + look[1], .022, .024, WHITE, .042)
        elif kind == 'big':
            dot(x, EZ, .175, .215, WHITE); dot(x + look[0], EZ + look[1], .085, .1, INK, .05); dot(x - .025 + look[0], EZ + .04 + look[1], .028, .03, WHITE, .085)
        elif kind == 'smile': line(arc(x, EZ - .04, .13, .13), .036)
        elif kind == 'sleep': line(arc(x, EZ + .03, .13, -.1), .036)
        elif kind == 'heart': p, _ = at(x, EZ, .05); heart(*p, .2, RED)
        elif kind == 'star': p, _ = at(x, EZ, .05); star(*p, .19, GOLD)
        elif kind == 'squeeze': line([(x + s * .12, EZ + .11), (x + s * .02, EZ + .05), (x - s * .1, EZ), (x + s * .02, EZ - .05), (x + s * .12, EZ - .11)], .036)
        elif kind == 'wet':
            dot(x, EZ, .15, .185, INK); dot(x - .045, EZ + .07, .058, .062, WHITE, .045); dot(x + .05, EZ - .06, .036, .036, WHITE, .047); dot(x - .03, EZ - .1, .05, .024, TEAR, .046)
        elif kind == 'wink':
            if s < 0: dot(x, EZ, .125, .165, INK); dot(x - .035, EZ + .065, .045, .05, WHITE, .04)
            else: line(arc(x, EZ - .04, .13, .12), .036)

def brows(kind):
    for s in (-1, 1):
        a = {'angry': (.13, -.02), 'sad': (-.03, .11), 'up': (.02, .02)}[kind]
        base = EZ + .27 + (.05 if kind == 'up' else 0)
        line([(s * (EX + .13), base + a[0]), (s * EX, base + sum(a) / 2 + .02), (s * (EX - .13), base + a[1])], .032)

def cheeks(c=CHEEK):
    for s in (-1, 1): dot(s * .61, -.14, .125, .08, c, -.012, .3)

def mouth(kind):
    z = -.17
    if kind == 'smile': line(arc(0, z, .12, -.09), .03)
    elif kind == 'cat': line(arc(-.075, z, .075, -.065), .028); line(arc(.075, z, .075, -.065), .028)
    elif kind == 'sad': line(arc(0, z - .1, .11, .08), .03)
    elif kind == 'wavy': line([(-.16, z - .05), (-.08, z + .02), (0, z - .06), (.08, z + .02), (.16, z - .05)], .03)
    elif kind == 'flat': line([(-.09, z - .04), (0, z - .04), (.09, z - .04)], .03)
    elif kind == 'o': dot(0, z - .07, .075, .1, MOUTH)
    elif kind == 'wow': dot(0, z - .13, .13, .18, MOUTH); dot(0, z - .22, .08, .06, TONGUE, .02)
    elif kind in ('laugh', 'yum', 'cry'):
        w, h = {'laugh': (.22, .24), 'yum': (.17, .17), 'cry': (.2, .2)}[kind]
        up = kind == 'cry'
        pts = [(w * cos(pi * i / 16), (h if up else -h) * sin(pi * i / 16)) for i in range(17)]
        o = poly(pts, -.05, .05, MOUTH, .03); p, n = at(0, z - (.2 if up else 0), .012); o.location = p; o.rotation_euler = (n.z * .8, 0, 0)
        dot(0, z - (.12 if not up else .16) * (h / .22), w * .5, h * .27, TONGUE, .05)
        if kind == 'yum': dot(.17, z - .1, .055, .08, TONGUE, .07)


# 몸 ---------------------------------------------------------------
def leaf(x, y, z, length, yaw, lift, c=LEAF):
    o = ball(0, 0, 0, 1, c, (length / 2, length * .27, length * .07))
    bpy.ops.object.transform_apply(scale=True)
    for v in o.data.vertices:
        k = v.co.x / (length / 2); v.co.y *= 1 - .45 * max(0, k) ** 2; v.co.z += -abs(v.co.y) * -.35 - .12 * length * k * k; v.co.x += length / 2
    o.location = (x, y, z); o.rotation_euler = (0, -lift, yaw)

def limb(a, b, c, r=.105):
    tube([a, b, c], r, LIMB); ball(*c, r * 1.42, BODY)

HANDS = dict(down=((.93, -.1, -.22), (1.16, -.2, -.42), (1.1, -.34, -.66)), up=((.9, -.1, .02), (1.22, -.16, .2), (1.28, -.2, .62)),
             wave=((.9, -.1, .02), (1.24, -.14, .16), (1.42, -.18, .56)), out=((.93, -.1, -.1), (1.2, -.2, -.1), (1.45, -.28, -.02)),
             chest=((.9, -.25, -.25), (.95, -.75, -.46), (.42, -1.08, -.4)), chin=((.9, -.3, -.3), (.95, -.75, -.42), (.5, -1.03, -.3)),
             face=((.9, -.3, -.2), (1.06, -.72, -.2), (.68, -.92, -.1)), hip=((.93, -.1, -.1), (1.3, -.2, -.22), (.98, -.4, -.5)), head=((.9, -.1, .1), (1.2, -.25, .45), (.78, -.5, .82)),
             fwd=((.9, -.3, -.2), (1.0, -.85, -.3), (.62, -1.32, -.18)))
def hand(side, pose):
    pts = [(side * x, y, z) for x, y, z in (HANDS[pose] if isinstance(pose, str) else pose)]
    limb(*pts); return Vector(pts[-1])

def body(left='down', right='down', feet=True, sit=0, c=BODY):
    o = ball(0, 0, 0, 1, c, (1, 1, SQ))
    m = mat(c).copy(); o.data.materials.clear(); o.data.materials.append(m); t = m.node_tree
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 26; n.inputs['Detail'].default_value = 1
    b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .11; b.inputs['Distance'].default_value = .04
    t.links.new(n.outputs['Fac'], b.inputs['Height']); p = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); t.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = .33; p.inputs['Subsurface Weight'].default_value = .12; p.inputs['Subsurface Radius'].default_value = (.5, .2, .06)
    cyl(0, 0, .8, .2, .1, '5E9E2E', .04, r2=.1, n=5); tube([(0, 0, .84), (.01, 0, .98), (.05, -.02, 1.1)], .055, '6B4A22')
    leaf(.04, 0, 1.0, .72, -.35, .5); leaf(0, 0, .98, .44, pi + .3, .55, '57A83A')
    if feet:
        for s in (-1, 1): ball(s * .38, -.22 - sit, -.93 + sit * .1, .2, LIMB, (1, 1.35, .72))
    return hand(-1, left) if left else None, hand(1, right) if right else None


def drops(n=2):
    for s in (-1, 1):
        for i in range(n):
            p, q = at(s * (.4 + .06 * i), -.16 - .2 * i, .05); ball(*p, .085 - .01 * i, TEAR, (1, .8, 1.35))


# 스물네 가지 -------------------------------------------------------
def hi(): body('down', 'wave'); eyes('smile'); cheeks(); mouth('laugh')
def love(): body('chest', 'chest'); eyes('smile'); cheeks(); mouth('cat'); heart(0, -1.35, -.66, .36); heart(1.2, -.3, .75, .22, PINK, .3); heart(-1.2, -.3, .9, .16, PINK, -.3)
def miss(): body('face', 'face'); eyes('wet'); brows('sad'); cheeks(); mouth('wavy'); heart(1.12, -.4, .85, .2, RED, .25)
def where():
    body('head', 'hip'); eyes('big', (.03, .03)); brows('up'); cheeks(); mouth('o')
    x, z = 1.28, .92; tube([(x - .17, -.3, z + .1), (x - .13, -.3, z + .29), (x + .1, -.3, z + .3), (x + .17, -.3, z + .1), (x, -.3, z), (x, -.3, z - .14)], .065, TEAL); ball(x, -.3, z - .32, .08, TEAL)
def coming():
    body(((.9, -.1, -.1), (1.2, .2, -.2), (1.25, .35, .12)), ((.9, -.2, -.2), (1.15, -.5, -.3), (.95, -.85, -.05)), feet=False); eyes('open'); cheeks(); mouth('laugh')
    ball(.42, -.55, -.84, .2, LIMB, (1, 1.35, .8)); ball(-.42, .35, -.88, .2, LIMB, (1, 1.3, .8))
    for i, (x, z) in enumerate(((-1.42, -.2), (-1.55, -.5), (-1.4, -.78))): tube([(x - .24, .1, z), (x, .1, z), (x + .18, .1, z)], .035, GREY)
def wait():
    _, r = body('hip', 'fwd'); eyes('open'); cheeks(); mouth('smile')
    for k in (-.09, .0, .09): ball(r.x + k, r.y - .02, r.z + .17, .055, BODY, (1, 1, 1.5))
    ring(1.28, -.3, .82, .23, .045, TEAL, (pi / 2, 0, 0)); cyl(1.28, -.27, .8, .2, .04, WHITE, .01, (pi / 2, 0, 0)); tube([(1.28, -.34, .82), (1.28, -.34, .97)], .022, INK); tube([(1.28, -.34, .82), (1.38, -.34, .82)], .022, INK)
def hungry(): body('chest', 'chest'); eyes('wet'); brows('sad'); cheeks(); mouth('yum'); drops(0); ball(*at(-.18, -.42, .06)[0], .07, TEAR, (1, .8, 1.5))
def eat():
    l, r = body(((.9, -.3, -.3), (.95, -.8, -.5), (.5, -1.12, -.56)), ((.9, -.2, -.05), (1.25, -.45, .05), (1.12, -.72, .32))); eyes('smile'); cheeks(); mouth('yum')
    o = ball(-.18, -1.32, -.62, .42, RED, (1, 1, .72)); ball(-.18, -1.32, -.45, .37, WHITE, (1, 1, .75))
    for a in range(9): ball(-.18 + .24 * cos(a * 2.4), -1.32 + .22 * sin(a * 2.4) - .1, -.24 + .03 * (a % 3), .075, WHITE)
    tube([(r.x + .02, r.y - .1, r.z - .3), (r.x, r.y - .1, r.z + .55)], .03, WOOD); ball(r.x, r.y - .1, r.z + .62, .12, GOLD, (1, .5, 1.3))
def ok():
    body(((.9, -.1, .1), (1.12, -.2, .5), (.42, -.16, 1.2)), ((.9, -.1, .1), (1.12, -.2, .5), (.42, -.16, 1.2))); eyes('smile'); cheeks(); mouth('smile')
def thx(): body('chest', 'chest'); eyes('wet'); cheeks(); mouth('smile'); [star(x, -.3, z, s, GOLD, r) for x, z, s, r in ((1.2, .82, .2, .2), (-1.22, .7, .15, -.3), (1.36, .4, .1, 0))]
def sorry(): body(((.9, -.3, -.3), (.9, -.8, -.4), (.14, -1.14, -.42)), ((.9, -.3, -.3), (.9, -.8, -.4), (.14, -1.14, -.42))); eyes('wet'); brows('sad'); cheeks(); mouth('sad'); ball(.78, -.62, .5, .1, TEAR, (1, .8, 1.5))
def fight():
    body('hip', 'up'); eyes('open'); brows('angry'); cheeks(); mouth('laugh')
    o = ring(0, 0, .44, .87, .075, WHITE); o.scale = (1.02, 1.02, 1.3)
def congrats():
    _, r = body('up', 'up'); eyes('smile'); cheeks(); mouth('laugh')
    o = cyl(-.12, -.05, .82, .34, .72, TEAL, .02, (0, -.22, 0), .02); ball(-.28, -.05, 1.58, .1, GOLD)
    for i, c in enumerate((RED, GOLD, TEAL, PINK, BLUE, GREEN, GOLD, RED, BLUE, PINK)):
        a = i * 2.4; box((-1) ** i * (1.0 + .1 * (i % 4)), -.4, -.2 + i * .14, .1, .03, .14, c, .01, (.5 * a, a, .3 * a))
def lol(): body('chest', 'down'); eyes('squeeze'); cheeks(); mouth('laugh'); ball(-.78, -.62, .12, .1, TEAR, (1.3, .8, 1)); ball(.78, -.62, .12, .1, TEAR, (1.3, .8, 1))
def sad(): body('face', 'face'); eyes('sleep'); brows('sad'); cheeks(); mouth('cry'); drops(4)
def angry():
    body('hip', 'hip', c='FF6A1E'); eyes('open'); brows('angry'); cheeks('E8301C'); mouth('sad')
    for s in (-1, 1):
        for k, q in ((0, .15), (.2, .2), (.05, .3)): ball(s * (1.12 + k), 0, .72 + q, .12 + k * .15, WHITE)
def sleep():
    body('chest', 'chest'); eyes('sleep'); cheeks(); mouth('o')
    cyl(0, .02, .42, .84, .34, BLUE, .1, r2=.72); tube([(0, .05, .72), (.35, .05, 1.2), (.95, 0, 1.1), (1.15, -.05, .7)], .2, BLUE); o = ring(0, .02, .46, .84, .12, WHITE); ball(1.17, -.1, .58, .19, WHITE)
def morning():
    body('up', 'up'); eyes('smile'); cheeks(); mouth('laugh')
    ball(-1.3, .3, 1.05, .3, GOLD)
    for i in range(8): a = i * pi / 4; tube([(-1.3 + .42 * cos(a), .3, 1.05 + .42 * sin(a)), (-1.3 + .56 * cos(a), .3, 1.05 + .56 * sin(a))], .045, GOLD)
def careful():
    _, r = body('hip', 'up'); eyes('open'); cheeks(); mouth('smile')
    cyl(0, .05, .5, .93, .42, GOLD, .1, r2=.6); ball(0, .05, .8, .62, GOLD, (1, 1, .55)); cyl(0, -.05, .48, 1.08, .07, GOLD, .03)
    tube([(r.x, r.y - .1, r.z - .2), (r.x, r.y - .1, r.z + .3)], .035, GREY); cyl(r.x, r.y - .13, r.z + .5, .28, .07, GREEN, .02, (pi / 2, 0, 0)); tube([(r.x - .12, r.y - .19, r.z + .53), (r.x - .02, r.y - .19, r.z + .42), (r.x + .13, r.y - .19, r.z + .64)], .035, WHITE)
def call():
    _, r = body('hip', ((.9, -.2, -.1), (1.3, -.35, .1), (1.02, -.6, .22))); eyes('wink'); cheeks(); mouth('laugh')
    box(r.x + .03, r.y - .1, r.z - .3, .3, .09, .62, DARK, .06, (0, .2, 0)); box(r.x + .03, r.y - .15, r.z - .24, .24, .02, .5, GLASS, .02, (0, .2, 0))
    for k in (.2, .34): tube([(r.x + .3 + k * .3, -.6, r.z + .26 - k * .4), (r.x + .36 + k * .6, -.6, r.z + .22), (r.x + .3 + k * .3, -.6, r.z + .18 + k * .9)], .035, TEAL)
def shock():
    body('face', 'face'); eyes('big'); brows('up'); mouth('wow'); cheeks()
    for a in (-.45, 0, .45): tube([(1.35 * sin(a), .1, 1.35 * cos(a) + (.12 if a == 0 else 0)), (1.6 * sin(a), .1, 1.6 * cos(a) + (.12 if a == 0 else 0))], .05, GOLD)
def athome():
    body('chest', 'chest'); eyes('smile'); cheeks(); mouth('cat')
    poly([(-.8, .62), (0, 1.3), (.8, .62), (.66, .5), (0, 1.06), (-.66, .5)], -.75, .5, RED, .06); poly([(-.6, .58), (0, 1.1), (.6, .58)], -.6, .4, IVORY, .02); box(.42, 0, .85, .18, .2, .45, IVORY, .03)
    cyl(0, -1.22, -.62, .17, .3, WHITE, .05, r2=.2); cyl(0, -1.22, -.33, .17, .02, '6B3A1E', .005); ring(.22, -1.22, -.45, .09, .03, WHITE, (pi / 2, 0, 0))
def best():
    _, r = body('hip', ((.93, -.1, -.1), (1.25, -.4, -.2), (1.12, -.8, .02))); eyes('star'); cheeks(); mouth('laugh'); ball(r.x, r.y - .02, r.z + .2, .075, BODY, (1, 1, 1.9)); star(1.24, -.3, .85, .22, GOLD, .2); star(-1.2, -.3, .9, .15, GOLD, -.2)
def money():
    p = ((.9, -.3, -.3), (1.0, -.85, -.55), (.42, -1.36, -.5)); body(p, p); eyes('wet'); cheeks(); mouth('cat')
    for i in range(3): cyl(0, -1.45, -.66 + i * .09, .27, .08, GOLD, .03)
    cyl(1.2, -.3, .8, .23, .07, GOLD, .03, (pi / 2, 0, .3)); cyl(-1.2, -.3, .95, .17, .06, GOLD, .03, (pi / 2, 0, -.3))
def invite():
    p = ((.9, -.3, -.3), (1.05, -.85, -.5), (.72, -1.3, -.6)); body(p, p); eyes('smile'); cheeks(); mouth('laugh')
    box(0, -1.42, -1.12, 1.36, .1, .84, IVORY, .05); poly([(-.65, 0), (0, -.46), (.65, 0)], -.06, .02, 'F1DFC0', .03).location = (0, -1.47, -.31); heart(0, -1.56, -.74, .18, RED)

ALL = dict(hi=hi, love=love, miss=miss, where=where, coming=coming, wait=wait, hungry=hungry, eat=eat, ok=ok, thx=thx, sorry=sorry, fight=fight,
           congrats=congrats, lol=lol, sad=sad, angry=angry, sleep=sleep, morning=morning, careful=careful, call=call, shock=shock, athome=athome, best=best, money=money)
CARDS = dict(invite=invite)  # 이모티콘이 아닌 그림


def shoot(name):
    s = bpy.context.scene; s.cycles.samples = 32
    d = Vector((0, -cos(.1), sin(.1)))
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); s.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3.5; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); cam.location = d * 12 + Vector((0, 0, .2))
    s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    for name, make in {**ALL, **CARDS}.items():
        if ONLY and name not in ONLY: continue
        scene(); make(); shoot(name)
