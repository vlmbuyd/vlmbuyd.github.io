"""
첫 화면의 방에 앉은 뒷모습과 의자를 부위별로 칠합니다. src/components/room/me.ts 가 관절마다 옮기고 돌려 움직입니다.
쓰는 법: python3 scripts/paint/me.py [미리보기.png]   public/home/night-props.webp 와 src/components/room/atlas.json 을 만듭니다.
- 자리는 방 그림(2400 x 1500)과 같은 크기이고, 조각마다 (0, 0)이 돌아가는 축입니다. 인형과 섞어 쓸 때의 크기는 room.ts 의 UNIT 이 정합니다.
- 휘는 띠(소매, 바지)는 왼쪽이 뿌리입니다. 가운데 CORE 만큼이 몸이고 바깥은 비워 둡니다.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from glaze import INK, Paint, box, hexed, mix, oval, spline, svg

ROOT = Path(__file__).resolve().parents[2]
CORE, S = 0.8, 2.0  # S 는 그림 한 칸을 몇 픽셀로 남길지
HOOD, DEEP, LIFT = hexed('#3a4274'), hexed('#262a52'), hexed('#6b74b4')
HAIR, SHINE, SKIN = hexed('#17152a'), hexed('#7f86c8'), hexed('#d9a48e')
WARM, COOL = hexed('#f0a07a'), hexed('#94a8ff')
PIECES = {}


def piece(name, x0, y0, x1, y1, band=False):
    def wrap(f):
        PIECES[name] = (x0, y0, x1, y1, band, f)
        return f
    return wrap


def path(d):
    return [tuple(q) for q in svg(d, n=18)]


def shape(p, d, c, w=4.2, **kw):
    q = path(d)
    p.fill(q, c, **kw)
    p.ink([*q, q[0]], w, taper=(0.01, 0.01), wobble=0.6)
    return q


def fold(p, d, w=3, c=INK, alpha=0.75, taper=(0.15, 0.6)):
    p.ink(path(d), w, c, taper=taper, alpha=alpha)


@piece('me-body', -110, -236, 110, 26)
def _(p):
    """후드티를 입은 등. (0, 0)은 의자에 닿은 엉덩이입니다. 어깨에서 소매로 이어지는 옆선에는 둘레선을 두지 않습니다."""
    d = 'M-62 10C-70 -40 -74 -90 -80 -138C-86 -170 -78 -190 -52 -198C-34 -203 -18 -206 0 -206C18 -206 34 -203 52 -198C78 -190 86 -170 80 -138C74 -90 70 -40 62 10C34 18 -34 18 -62 10Z'
    q = path(d)
    p.fill(q, mix(HOOD, LIFT, 0.16), to=mix(HOOD, DEEP, 0.75), up=True, tex=0.09)
    # 등의 빛. 창과 화면 쪽인 양옆이 밝고 가운데가 어둡습니다.
    for s, c in ((-1, WARM), (1, COOL)):
        p.fill(path(f'M{s * 83} -160C{s * 78} -104 {s * 72} -52 {s * 63} 8L{s * 55} 8C{s * 62} -50 {s * 68} -110 {s * 70} -160Z'), c, alpha=0.3, soft=3)
        p.ink(path(f'M{s * 46} -200C{s * 66} -196 {s * 80} -184 {s * 83} -166'), 4, c, alpha=0.75, taper=(0.4, 0.4))
        p.ink(path(f'M{s * 79} -128C{s * 74} -84 {s * 70} -40 {s * 63} 6'), 4.6, taper=(0.3, 0.02))
        p.ink(path(f'M{s * 75} -126C{s * 70} -84 {s * 66} -44 {s * 60} 0'), 2, c, alpha=0.6, taper=(0.3, 0.3))
        fold(p, f'M{s * 60} -150C{s * 56} -126 {s * 58} -108 {s * 66} -92', 3.4)
        fold(p, f'M{s * 68} -96C{s * 46} -84 {s * 30} -80 {s * 18} -82', 2.8)
        fold(p, f'M{s * 66} -66C{s * 42} -50 {s * 26} -48 {s * 12} -52', 2.6)
        fold(p, f'M{s * 62} -30C{s * 44} -18 {s * 24} -14 {s * 8} -16', 2.6)
    p.ink(path('M-54 -199C-34 -204 -18 -207 0 -207C18 -207 34 -204 54 -199'), 4.4, taper=(0.06, 0.06))
    p.rake([(-30, -120), (-34, 0)], [(-14, -118), (-14, 2)], 15, 1.7, alpha=0.4)
    p.rake([(16, -112), (18, 0)], [(34, -114), (36, 0)], 13, 1.7, alpha=0.4)
    # 등 뒤로 넘긴 모자. 목둘레에서 접혀 부드럽게 늘어집니다.
    h = 'M-50 -206C-60 -190 -58 -170 -42 -156C-28 -144 -14 -136 0 -134C14 -136 28 -144 42 -156C58 -170 60 -190 50 -206C30 -218 -30 -218 -50 -206Z'
    p.dark(path('M-54 -196C-62 -176 -50 -150 0 -124C50 -150 62 -176 54 -196Z'), 0.42, 5)
    shape(p, h, mix(HOOD, LIFT, 0.3), 4.2, to=mix(HOOD, DEEP, 0.3))
    p.fill(path('M-34 -210C-40 -196 -28 -180 0 -176C28 -180 40 -196 34 -210C18 -216 -18 -216 -34 -210Z'), DEEP, to=mix(DEEP, INK, 0.4))
    fold(p, 'M-36 -208C-42 -194 -28 -179 0 -175C28 -179 42 -194 36 -208', 3.4, taper=(0.1, 0.1))
    fold(p, 'M-46 -178C-34 -160 -18 -150 -4 -146', 2.8)
    fold(p, 'M46 -178C36 -162 22 -152 10 -148', 2.8)
    fold(p, 'M-2 -172C-4 -160 -3 -150 0 -140', 2.6)
    p.ink(path('M-53 -194C-54 -180 -46 -168 -34 -158'), 2.6, WARM, alpha=0.8, taper=(0.3, 0.5))
    p.ink(path('M53 -194C54 -180 46 -168 34 -158'), 2.6, COOL, alpha=0.8, taper=(0.3, 0.5))


@piece('me-neck', -30, -52, 30, 16)
def _(p):
    p.fill(path('M-21 -48C-20 -26 -22 -8 -28 12L28 12C22 -8 20 -26 21 -48Z'), mix(SKIN, (0.35, 0.2, 0.4), 0.42), to=mix(SKIN, (0.3, 0.16, 0.36), 0.66))
    fold(p, 'M-21 -44C-20 -26 -22 -8 -27 10', 3.4, taper=(0.05, 0.1), alpha=1)
    fold(p, 'M21 -44C20 -26 22 -8 27 10', 3.4, taper=(0.05, 0.1), alpha=1)


# 뒤통수. 목덜미에서 네 갈래로 모인 뒷머리와 정수리의 삐친 머리카락
BACK = ('M-60 4C-68 -26 -64 -62 -44 -82C-36 -90 -26 -95 -14 -98C-10 -103 -4 -105 2 -104C4 -101 5 -100 8 -99C30 -98 50 -86 60 -62C68 -42 68 -18 61 6'
        'C60 20 56 32 48 41C44 38 40 34 37 31C34 40 28 48 21 54C16 50 12 45 9 39C5 47 -1 53 -8 56C-13 51 -17 45 -19 38C-24 46 -31 51 -39 53C-42 46 -44 39 -45 32C-51 28 -57 18 -60 4Z')


@piece('me-head', -86, -116, 86, 66)
def _(p):
    """(0, 0)은 두 귀 사이입니다."""
    for s in (-1, 1):  # 머리카락 아래로 살짝 보이는 귀
        shape(p, f'M{s * 58} -6C{s * 68} -12 {s * 73} -2 {s * 69} 10C{s * 66} 18 {s * 60} 18 {s * 56} 14Z', mix(SKIN, (0.35, 0.2, 0.4), 0.3), 3)
    q = path(BACK)
    p.fill(q, HAIR, to=mix(HAIR, INK, 0.5), tex=0.16)
    p.ink([*q, q[0]], 3.6, taper=(0.01, 0.01), wobble=0.9)
    # 가르마에서 흘러내리는 결
    r = p.rng
    for i in range(46):
        a = np.linspace(-1, 1, 46)[i] + r.normal() * 0.03
        x0, y0 = 4 + a * 12, -88 + abs(a) * 10
        x1, y1 = a * 58, 16 + (1 - abs(a)) * 26 + r.uniform(-14, 8)
        cx = a * 72
        t0, t1 = r.uniform(0.05, 0.5), r.uniform(0.6, 0.98)
        c = np.array([(x0, y0), (cx * 0.8, -62), (cx, -20), (x1, y1)])
        t = np.linspace(t0, t1, 16)[:, None]
        pts = (1 - t) ** 3 * c[0] + 3 * (1 - t) ** 2 * t * c[1] + 3 * (1 - t) * t * t * c[2] + t ** 3 * c[3]
        side = WARM if a < -0.62 else COOL if a > 0.62 else SHINE
        p.ink(pts, r.uniform(1, 2.2), side if r.random() < 0.7 else SHINE, alpha=0.5 * (0.35 + abs(a) * 0.75), taper=(0.4, 0.6))
    # 화면과 창에서 넘어온 빛이 둘레에 걸립니다
    p.ink(path('M-61 -2C-66 -28 -61 -60 -43 -79C-34 -88 -24 -93 -12 -96'), 3, WARM, alpha=0.85, taper=(0.3, 0.6))
    p.ink(path('M61 2C67 -20 66 -42 57 -62C48 -82 30 -94 12 -96'), 3, COOL, alpha=0.85, taper=(0.3, 0.6))
    for d in ('M-6 -99C-12 -108 -20 -112 -28 -111', 'M6 -100C10 -109 18 -113 25 -110', 'M-40 -84C-48 -89 -55 -89 -60 -84', 'M44 -80C52 -84 58 -82 62 -76'):
        p.ink(path(d), 5, HAIR, taper=(0.02, 0.7))


@piece('me-cup', -26, -36, 26, 36)
def _(p):
    """헤드폰의 귀마개를 뒤에서 본 모습. 오른쪽 귀가 기준이고, 왼쪽은 뒤집어 씁니다."""
    shape(p, 'M-10 -26C-4 -31 6 -30 11 -22C15 -10 15 10 11 22C6 30 -4 31 -10 26C-14 10 -14 -10 -10 -26Z', hexed('#2b2a4c'), 3.6, to=hexed('#1a1836'))
    shape(p, 'M4 -24C14 -26 20 -14 20 0C20 14 14 26 4 24C9 12 9 -12 4 -24Z', hexed('#5b5f98'), 3.4, to=hexed('#3b3d70'))
    p.ink(path('M14 -13C17 -5 17 5 14 13'), 3.2, hexed('#ff7fae'), emit=1.0, taper=(0.1, 0.1))
    p.ink(path('M-6 -22C-9 -8 -9 8 -6 22'), 2, SHINE, alpha=0.5)


@piece('me-mug', -20, -20, 30, 26)
def _(p):
    shape(p, 'M-15 -16L15 -16L13 20C6 23 -6 23 -13 20Z', hexed('#d2745a'), 3.4, to=hexed('#8c4350'))
    p.ink(path('M15 -8C27 -9 27 12 13 12'), 5.4, hexed('#d2745a'), taper=(0, 0))
    p.ink(path('M16 -11C31 -11 30 15 13 15'), 2)
    p.fill(oval(0, -16, 15, 4), hexed('#4a2430'))
    p.ink(oval(0, -16, 15, 4), 2.4)


@piece('me-hand', -20, -24, 30, 24)
def _(p):
    """손. (0, 0)은 손목이고 손끝이 오른쪽(+)입니다. 벌린 손을 뒤에서 본 모습입니다."""
    c = mix(SKIN, (0.5, 0.3, 0.55), 0.22)
    shape(p, 'M-8 -8C-2 -10 4 -11 8 -13C10 -18 15 -21 17 -18C18 -15 14 -11 13 -8C18 -11 25 -13 26 -10C27 -7 20 -4 16 -2C21 -2 27 -1 26 3C25 6 18 4 15 3C19 5 23 9 21 11C18 13 13 9 10 7C5 9 -2 9 -8 8Z', c, 3)
    p.ink(path('M-4 -8C2 -10 5 -11 8 -12'), 2, WARM, alpha=0.7)


@piece('me-shoe', -26, -16, 26, 20)
def _(p):
    """뒤에서 본 운동화"""
    shape(p, 'M-15 -10C-6 -14 6 -14 15 -10C18 0 19 8 17 12L-17 12C-19 8 -18 0 -15 -10Z', hexed('#dcd2d2'), 3.6, to=hexed('#8d86a6'))
    shape(p, 'M-18 8L18 8L18 15L-18 15Z', hexed('#f1e8dd'), 2.8)
    p.ink(path('M0 -11L0 6'), 2.4)


@piece('chair-base', -112, -14, 112, 200)
def _(p):
    """가스 기둥과 다섯 갈래 바퀴 발. (0, 0)은 앉는 판의 밑입니다."""
    metal, lit = hexed('#393a62'), hexed('#8d92cc')
    shape(p, 'M-9 -8L9 -8L10 130L-10 130Z', metal, 3.6)
    p.ink([(-5, 0), (-5, 124)], 2.6, WARM, alpha=0.7)
    for x, y in ((-62, 142), (62, 142), (-94, 164), (94, 164), (0, 178)):
        q = [(-8, 118), (8, 118), (x + 6, y + 3), (x - 6, y + 3)] if x else [(-9, 120), (9, 120), (7, y), (-7, y)]
        p.fill(q, metal, to=hexed('#25254a'))
        p.edge(q, 3.4)
        p.ink([(x * 0.16, 122), (x * 0.92, y - 2)], 2, lit, alpha=0.6)
        p.fill(oval(x, y + 9, 9, 10, 24), hexed('#1b1a36'))
        p.ink(oval(x, y + 9, 9, 10, 24), 3)
        p.fill(oval(x, y + 9, 3, 3, 12), lit)


@piece('chair-seat', -92, -22, 92, 26)
def _(p):
    shape(p, 'M-76 -10C-40 -18 40 -18 76 -10C84 -4 84 8 74 14C40 22 -40 22 -74 14C-84 8 -84 -4 -76 -10Z', hexed('#34355e'), 4, to=hexed('#1e1d3c'))
    p.ink(path('M-74 -8C-40 -15 40 -15 74 -8'), 2.6, hexed('#8d92cc'), alpha=0.7)


@piece('chair-back', -84, -118, 84, 42)
def _(p):
    """등받이. 그물 사이로 옷이 비칩니다. (0, 0)은 앉는 판과 이어지는 자리입니다."""
    frame = 'M-62 -100C-40 -110 40 -110 62 -100C72 -80 72 -34 62 -10C40 0 -40 0 -62 -10C-72 -34 -72 -80 -62 -100Z'
    p.fill(path(frame), hexed('#282a50'), alpha=0.86)
    for i in range(11):
        y = -96 + i * 8.6
        p.ink(path(f'M-62 {y}C-30 {y + 5} 30 {y + 5} 62 {y}'), 1.7, hexed('#5a5f98'), alpha=0.7, taper=(0.05, 0.05))
    q = path(frame)
    p.ink([*q, q[0]], 11, hexed('#3b3d6c'), taper=(0, 0), press=0.06, wobble=0.3)
    for w, s in ((3.2, 1.05), (3, 0.92)):
        p.ink([(x * s, (y + 55) * s - 55) for x, y in [*q, q[0]]], w, taper=(0.01, 0.01), wobble=0.4)
    p.ink(path('M-64 -92C-71 -70 -71 -40 -64 -18'), 2.6, WARM, alpha=0.85, taper=(0.3, 0.3))
    p.ink(path('M-54 -105C-30 -111 30 -111 54 -105'), 2.6, hexed('#b0a4e8'), alpha=0.8, taper=(0.3, 0.3))
    p.ink(path('M64 -92C71 -70 71 -40 64 -18'), 2.6, COOL, alpha=0.8, taper=(0.3, 0.3))
    shape(p, 'M-10 -8L10 -8L13 36L-13 36Z', hexed('#2f3058'), 3.6)


@piece('soft', -60, -60, 60, 60)
def _(p):
    """물건 밑의 그늘. 눌러 써서 납작하게 폅니다."""
    yy, xx = np.mgrid[0:p.h, 0:p.w].astype(np.float32)
    d = np.hypot(xx / p.w * 2 - 1, yy / p.h * 2 - 1)
    p.a[:] = np.clip(1 - d, 0, 1) ** 1.6
    p.col[:] = (0.05, 0.03, 0.1)


@piece('steam', -20, -40, 20, 12)
def _(p):
    p.ink(path('M0 8C-12 -4 12 -14 0 -34'), 9, (0.95, 0.88, 1.0), taper=(0.5, 0.6), alpha=0.5)


@piece('note', -16, -26, 18, 14)
def _(p):
    c = hexed('#ffd9a0')
    p.fill(oval(-4, 5, 8, 6, 20), c)
    p.ink([(3, 5), (3, -20)], 3.4, c, taper=(0, 0))
    p.ink(path('M3 -20C6 -12 14 -12 13 -3'), 4, c, taper=(0.02, 0.5))


def band(name, length, half):
    return piece(name, 0, -half / CORE, length, half / CORE, True)


@band('me-sleeve', 200, 25)
def _(p):
    """소매. 위쪽(-)이 따뜻한 등불 쪽, 아래쪽(+)이 서늘한 화면 쪽입니다."""
    p.fill(box(-2, -25, 204, 50), mix(HOOD, LIFT, 0.12), to=mix(HOOD, DEEP, 0.6), tex=0.1)
    for s, c in ((-1, WARM), (1, COOL)):
        p.ink([(-4, s * 23.4), (204, s * 23.4)], 4.4, taper=(0.12, 0), wobble=0.7)
        p.ink([(14, s * 19), (170, s * 19)], 3, c, alpha=0.65, taper=(0.3, 0.2))
    for x, a in ((88, 1), (98, -1), (108, 1), (120, -1)):
        p.ink(path(f'M{x} {a * 20}C{x + 6} {a * 10} {x + 5} {a * 2} {x - 2} {a * -5}'), 3, taper=(0.1, 0.7), alpha=0.8)
    p.rake([(20, 4), (180, 4)], [(26, 17), (186, 17)], 24, 1.6, alpha=0.42)
    for x in (184, 189, 194):
        p.ink([(x, -21), (x, 21)], 1.8, alpha=0.7)
    p.ink([(180, -24), (180, 24)], 3.4, taper=(0, 0))


@band('me-shin', 130, 20)
def _(p):
    c = hexed('#3b3550')
    p.fill(box(-2, -20, 134, 40), mix(c, INK, 0.25), to=mix(c, INK, 0.5), tex=0.1)
    for s, q in ((-1, WARM), (1, COOL)):
        p.ink([(-4, s * 18.6), (134, s * 18.6)], 4, taper=(0, 0), wobble=0.6)
        p.ink([(20, s * 14.6), (120, s * 14.6)], 2.2, q, alpha=0.4, taper=(0.3, 0.3))
    p.rake([(10, -6), (120, -6)], [(14, 8), (124, 8)], 16, 1.6, alpha=0.5)


def main():
    art, x, y, row, width = [], 0, 0, 0, 1024
    pad = 6
    for i, (name, (x0, y0, x1, y1, ribbon, f)) in enumerate(sorted(PIECES.items(), key=lambda q: q[1][1] - q[1][3])):
        p = Paint(x0, y0, x1 - x0, y1 - y0, 3.0, 20 + i)
        f(p)
        p.col = p.col + p.emi
        im = p.rgba(round((x1 - x0) * S))
        h, w = im.shape[:2]
        if x + w > width:
            x, y, row = 0, y + row + pad, 0
        art.append((name, im, x, y))
        x, row = x + w + pad, max(row, h)
    height = y + row
    sheet = np.zeros((height, width, 4), np.uint8)
    atlas = {}
    for name, im, x, y in art:
        h, w = im.shape[:2]
        sheet[y:y + h, x:x + w] = im
        x0, y0, x1, y1, ribbon, _ = PIECES[name]
        in_ = 0.5 if ribbon else 0
        atlas[name] = {'uv': [round(v, 5) for v in ((x + in_) / width, y / height, (w - 2 * in_) / width, h / height)], 'on': 1,
                       **({'core': CORE} if ribbon else {'box': [x0, y0, x1, y1]})}
    sheet[..., :3][sheet[..., 3] == 0] = (30, 28, 56)
    Image.fromarray(sheet).save(ROOT / 'public/home/night-props.webp', quality=88, method=6, alpha_quality=95)
    (ROOT / 'src/components/room/atlas.json').write_text(json.dumps(atlas, indent=1) + '\n')
    if len(sys.argv) > 1:
        bg = Image.new('RGB', (width, height), (92, 84, 130))
        im = Image.fromarray(sheet)
        bg.paste(im, (0, 0), im)
        bg.save(sys.argv[1])


main()
