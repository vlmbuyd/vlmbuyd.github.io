"""
첫 화면의 새벽 작업실을 칠합니다. ㄷ자 책상을 모니터 열다섯 대가 벽처럼 둘러싸고, 그 틈으로 네온이 켜진 도시와 은하수가 보입니다.
방은 거의 어둠이고, 화면과 장비의 작은 불빛, 창에서 넘어온 새벽빛만 물건의 모서리를 드러냅니다.

쓰는 법: python3 scripts/paint/room.py [미리보기.png]
  public/home/night-city.webp 창밖 풍경. 마우스를 따라 방보다 조금 덜 움직여 깊이가 생깁니다
  public/home/night-room.webp 창이 뚫린 방. 양옆과 아래는 페이지 바탕으로 스며들게 화면(room.module.css)이 지웁니다

- 자리는 모두 1800 x 1600 그림 안의 값입니다. 화면 속 내용과 사람, 고양이, 떠다니는 코드는 비워 두고 src/components/room 이 그 위에서 움직입니다.
- 모니터 화면의 네 모서리(SCREENS)는 screens.json 으로 함께 내보내 코드가 그대로 읽습니다.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np

from city import W as CW, X as CX, Y as CY, city, life
from glaze import INK, Paint, box, hexed, mix, oval, save, spline

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/home'
W, H = 1800, 1600
K = float(os.environ.get('K', 1.5))
SCREENS = {  # 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래
    'main': [(592, 756), (836, 776), (836, 908), (592, 922)],  # 내가 치는 코드
    'page': [(964, 776), (1208, 756), (1208, 922), (964, 908)],  # 지금 만드는 페이지
    'big': [(764, 592), (1036, 592), (1036, 744), (764, 744)],
    'tube': [(414, 806), (540, 796), (540, 898), (416, 906)],  # 낡은 브라운관
    'graph': [(1262, 798), (1388, 810), (1384, 908), (1258, 896)],
    'left': [(516, 606), (732, 586), (736, 722), (524, 742)],
    'right': [(1068, 586), (1284, 606), (1276, 742), (1064, 722)],
    'tall-l': [(366, 612), (482, 604), (488, 768), (374, 778)],
    'tall-r': [(1318, 604), (1434, 612), (1426, 778), (1312, 768)],
    'mid-l': [(594, 426), (778, 414), (782, 540), (600, 552)],
    'mid-r': [(1022, 414), (1206, 426), (1200, 552), (1018, 540)],
    'high-l': [(370, 452), (552, 424), (566, 542), (386, 572)],
    'high-r': [(1248, 424), (1430, 452), (1414, 572), (1234, 542)],
    'top-l': [(400, 282), (556, 246), (576, 352), (422, 390)],
    'top-r': [(1244, 246), (1400, 282), (1378, 390), (1224, 352)],
}
WIN = (540, 58, 720, 700)
PANES = [(556, 76, 210, 664), (786, 76, 228, 664), (1034, 76, 210, 664)]
WOOD, OAK, WALL, PLUM = hexed('#4a323f'), hexed('#6d4a48'), hexed('#46406c'), hexed('#322b54')
STEEL, BLACK, CREAM = hexed('#4a4c68'), hexed('#1d1c30'), hexed('#e6d9c4')
CYAN, ROSE, BLUE, VIOLET, AMBER = (0.32, 0.86, 0.95), (1.0, 0.3, 0.66), (0.34, 0.46, 1.0), (0.66, 0.42, 1.0), (1.0, 0.62, 0.28)
BOOKS = [hexed(c) for c in ('#8f4a44', '#b5804a', '#3f6c86', '#6a4b78', '#cbbd9f', '#4c7a68', '#7c3e52', '#a0694f', '#535a94', '#8a7f78', '#2f3558', '#a08a55', '#96586a', '#6f8fae')]

p = Paint(0, 0, W, H, K, 7)
r = p.rng
QUAD = lambda q: lambda u, v: tuple((np.array(q[0]) * (1 - u) + np.array(q[1]) * u) * (1 - v) + (np.array(q[3]) * (1 - u) + np.array(q[2]) * u) * v)


def books(x0, x1, y, h, lean=True, full=1.0):
    """책등이 빼곡한 한 칸. y 는 선반 윗면입니다."""
    x = x0
    while x < x1 - 8:
        if r.random() > full:
            x += r.uniform(14, 50)
            continue
        if r.random() < 0.09 and x1 - x > 70:  # 눕혀 쌓은 책
            w, yy = r.uniform(52, 68), y
            for _ in range(int(r.integers(3, 6))):
                t = r.uniform(8, 13)
                if y - yy + t > h * 0.8:
                    break
                d = r.uniform(-4, 4)
                p.block(box(x + d, yy - t, w - abs(d) * 2, t), BOOKS[r.integers(len(BOOKS))], 2)
                p.ink([(x + 8, yy - t / 2), (x + 20, yy - t / 2)], 1.6, CREAM, alpha=0.6)
                yy -= t
            x += w + 3
            continue
        w, t = r.uniform(9, 21), h * r.uniform(0.66, 0.97)
        if x1 - x - w < 9:  # 끝의 한 권은 남은 자리에 꼭 맞춥니다
            w = x1 - x - 1
        c = BOOKS[r.integers(len(BOOKS))]
        s = r.uniform(4, 13) if lean and r.random() < 0.07 else 0
        q = [(x + s, y - t), (x + w + s, y - t + s * 0.2), (x + w, y), (x, y)]
        p.fill(q, c, to=mix(c, INK, 0.35), up=True, tex=0.12)
        p.edge(q, 1.9)
        d = r.random()
        band = CREAM if d < 0.6 else mix(c, (0, 0, 0), 0.4)
        if d < 0.75:
            for v in ((0.14, 0.2) if d < 0.35 else (0.12, 0.84)):
                p.ink([(x + 2 + s * (1 - v), y - t * (1 - v)), (x + w - 2 + s * (1 - v), y - t * (1 - v))], 1.6, band, alpha=0.7, taper=(0, 0))
        if w > 12 and s == 0:
            p.ink([(x + w / 2, y - t * 0.72), (x + w / 2, y - t * r.uniform(0.35, 0.5))], w * 0.2, band, alpha=0.62, taper=(0.05, 0.1), press=0.7)
        x += w + r.uniform(0, 1.4) + s


def record(x, y, rad, label):
    p.fill(oval(x, y, rad), hexed('#17152a'))
    p.ink(oval(x, y, rad), 3)
    for q in (0.84, 0.7, 0.56):
        p.ink(oval(x, y, rad * q, a0=-2.6, a1=-0.6), 1.3, (0.6, 0.55, 0.85), alpha=0.6)
        p.ink(oval(x, y, rad * q, a0=0.6, a1=2.2), 1.2, (0.5, 0.45, 0.7), alpha=0.4)
    p.fill(oval(x, y, rad * 0.34), label)
    p.ink(oval(x, y, rad * 0.34), 1.8)
    p.fill(oval(x, y, 2.6), INK)


def poster(x, y, w, h, c, art, tilt=0.0):
    a = np.deg2rad(tilt)
    turn = lambda q: [(x + w / 2 + (u - w / 2) * np.cos(a) - (v - h / 2) * np.sin(a), y + h / 2 + (u - w / 2) * np.sin(a) + (v - h / 2) * np.cos(a)) for u, v in q]
    p.dark(turn(box(6, 9, w, h)), 0.4, 6)
    p.block(turn(box(0, 0, w, h)), c, 2.6)
    art(turn, w, h)
    for u in (0.06, 0.94):
        p.fill(turn(box(w * u - 9, -5, 18, 11)), CREAM, alpha=0.75)


def leaf(x, y, a, s, c):
    a = np.deg2rad(a)
    d, n = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
    o = np.array([x, y])
    q = [o, o + d * s * 0.4 + n * s * 0.28, o + d * s, o + d * s * 0.4 - n * s * 0.28]
    p.fill(q, c, smooth=True, tex=0.1)
    p.ink(spline([*q, q[0]]), 1.5, taper=(0.02, 0.02))
    p.ink([o, o + d * s * 0.8], 1, mix(c, INK, 0.6))


def vine(pts, n, size=15):
    q = spline(pts, 4)
    p.ink(q, 2.6, hexed('#2f4a44'), taper=(0, 0.3))
    for i in range(n):
        x, y = q[int((i + r.random() * 0.8) / n * (len(q) - 1))]
        leaf(x, y, 90 + r.uniform(-70, 70), size * r.uniform(0.75, 1.3), mix(hexed('#4f8a68'), hexed('#2e5a56'), r.random()))


def pot(x, y, w, h, c):
    p.block([(x - w / 2, y - h), (x + w / 2, y - h), (x + w * 0.38, y), (x - w * 0.38, y)], c, 2.8, to=mix(c, INK, 0.4))
    p.block(box(x - w * 0.56, y - h - 6, w * 1.12, 9), c, 2.6)


def cable(pts, w=4.0, c=hexed('#1b1830')):
    p.ink(spline(pts, 5), w, c, taper=(0, 0), press=0.1)
    p.ink(spline([(x - 0.6, y - w * 0.28) for x, y in pts], 5), w * 0.22, (0.5, 0.42, 0.66), taper=(0.1, 0.1), alpha=0.3)


def speaker(x, y, w, h, c=BLACK, ring=(0.4, 0.55, 1.0)):
    p.dark(box(x + 6, y + 6, w, h), 0.4, 8)
    p.block(box(x, y, w, h), c, 3, to=mix(c, INK, 0.4))
    p.ink([(x + 5, y + 4), (x + w - 6, y + 4)], 2, (0.6, 0.55, 0.85), alpha=0.7)
    for cy, rad in ((0.26, 0.2), (0.67, 0.37)):
        cx, cy, rad = x + w / 2, y + h * cy, w * rad
        p.fill(oval(cx, cy, rad), hexed('#3a3a58'))
        p.ink(oval(cx, cy, rad), 3)
        p.fill(oval(cx, cy, rad * 0.78), hexed('#191830'))
        if rad > w * 0.3:
            p.ink(oval(cx, cy, rad * 0.86), 2, ring, emit=0.7, taper=(0, 0))
        p.fill(oval(cx, cy, rad * 0.3), hexed('#4b4b70'))
        p.ink(oval(cx, cy, rad * 0.55, a0=3.3, a1=5), 1.6, (0.7, 0.7, 1), alpha=0.6)


def lamp_shade(x, y, w, h, c=hexed('#e8883f')):
    """갓등. 갓 안쪽이 달아올라 보입니다."""
    p.fill([(x - w * 0.26, y), (x + w * 0.26, y), (x + w / 2, y + h), (x - w / 2, y + h)], mix(c, (0.8, 0.3, 0.2), 0.3), to=(1, 0.74, 0.38), emit=0.5)
    p.edge([(x - w * 0.26, y), (x + w * 0.26, y), (x + w / 2, y + h), (x - w / 2, y + h)], 2.8)
    p.fill(oval(x, y + h, w / 2, h * 0.13), (1, 0.93, 0.72), emit=1.3)



def palm(x, y, s, n, a0=-170, a1=-10, c='#3d6b58', w=1.0):
    """휘어 늘어진 긴 잎. 줄기 양쪽으로 도톰한 잎이 어긋나게 붙습니다."""
    for i in np.random.default_rng(int(x)).permutation(n):
        a = np.deg2rad(a0 + (a1 - a0) * (i + r.uniform(0.3, 0.7)) / n)
        L = s * r.uniform(0.8, 1.15)
        fall = 0.18 + abs(np.cos(a)) * 0.55
        rib = np.array(spline([(x, y), (x + np.cos(a) * L * 0.5, y + np.sin(a) * L * 0.72), (x + np.cos(a) * L, y + np.sin(a) * L * 0.8 + fall * L * 0.7)], 5))
        tone = mix(hexed(c), hexed('#16303a'), r.uniform(0, 0.7))
        m = 9
        for k in range(1, m + 1):
            q = rib[int(k / m * (len(rib) - 2))]
            d = rib[min(len(rib) - 1, int(k / m * (len(rib) - 2)) + 2)] - q
            d = d / (np.hypot(*d) + 1e-6)
            nrm = np.array([-d[1], d[0]])
            long = s * w * (0.36 * np.sin(np.pi * (0.2 + 0.72 * k / m)) + 0.05)
            for e in (-1, 1):
                v = d * 0.72 + nrm * e * 0.72
                tip = q + v * long + (0, long * 0.22)
                side = np.array([-v[1], v[0]]) * long * 0.13
                mid = q + v * long * 0.45
                p.fill([q, mid + side, tip, mid - side], mix(tone, INK, 0.25 if e > 0 else 0), smooth=True, tex=0.08)
                p.ink([q, mid + (0, -long * 0.02), tip], 1.1, mix(tone, CREAM, 0.16), alpha=0.6, taper=(0.1, 0.5))
        p.ink(rib, s * 0.016 + 1, mix(tone, CREAM, 0.1), taper=(0, 0.6))


def leds(q, nu, nv, share=0.5, tones=(CYAN, ROSE, BLUE, AMBER, (0.4, 1, 0.6)), s=1.8):
    """장비에 점점이 켜진 불"""
    at = QUAD(q)
    for j in range(nv):
        for i in range(nu):
            if r.random() < share:
                x, y = at((i + 0.5) / nu, (j + 0.5) / nv)
                p.fill(oval(x, y, s * r.uniform(0.7, 1.2), None, 8), tones[r.integers(len(tones))], tex=0, emit=r.uniform(0.7, 1.7))


def rack(q, rows, cols, c=BLACK, wires=0):
    """돌림 단추와 구멍이 빼곡한 음향 장비"""
    p.dark(np.array(q) + (8, 10), 0.5, 9)
    p.block(q, c, 3, to=mix(c, INK, 0.4))
    at = QUAD(q)
    p.ink([at(0.02, 0.02), at(0.98, 0.02)], 2, VIOLET, alpha=0.6)
    for j in range(rows):
        a, b = (j + 0.06) / rows, (j + 0.94) / rows
        p.fill([at(0.03, a), at(0.97, a), at(0.97, b), at(0.03, b)], mix(c, hexed('#5a5678'), r.uniform(0.1, 0.55)), tex=0.06)
        p.edge([at(0.03, a), at(0.97, a), at(0.97, b), at(0.03, b)], 1.5)
        for i in range(cols):
            u, v = (i + 0.6) / (cols + 0.2), (a + b) / 2
            x, y = at(u, v)
            k = r.random()
            if k < 0.5:
                p.fill(oval(x, y, 3.8, 3.6, 12), hexed('#15142a'))
                p.ink([(x, y), (x + r.uniform(-3, 3), y - 3)], 1.2, CREAM, alpha=0.8, taper=(0, 0))
            elif k < 0.75:
                p.ink([(x, y - 5), (x, y + 5)], 1.8, INK)
                p.fill(box(x - 2.4, y + r.uniform(-4, 2), 4.8, 3), CREAM, tex=0)
            else:
                p.fill(oval(x, y, 1.9, None, 8), (CYAN, ROSE, AMBER, BLUE, (0.4, 1, 0.6))[r.integers(5)], tex=0, emit=r.uniform(0.7, 1.5))
    for _ in range(wires):  # 앞으로 늘어진 색색의 선
        a, b = at(r.uniform(0.08, 0.92), r.uniform(0.1, 0.8)), at(r.uniform(0.08, 0.92), r.uniform(0.2, 0.95))
        tone = [hexed(h) for h in ('#b0465e', '#c99a4a', '#4a86a8', '#6d5bb0', '#cfc6b8')][r.integers(5)]
        p.ink(spline([a, ((a[0] + b[0]) / 2, max(a[1], b[1]) + r.uniform(14, 44)), b], 8), 2.6, tone, taper=(0, 0), press=0.1)


def glass(q, base=(0.018, 0.022, 0.06), smear=0.5):
    """켜진 화면. 검정에 가까운 바탕에 청록과 자홍의 번짐이 가로로 흐릅니다. 방의 빛을 받지 않고 스스로 빛납니다."""
    at, m = p.mask(q)
    c = np.array(base, np.float32) * (1 + p.grain[at] * 0.16)[..., None]
    h, w = m.shape
    yy = np.linspace(0, 1, h)[:, None]
    xx = np.linspace(0, 1, w)[None]
    for _ in range(9):
        y0, s, x0, wide = r.uniform(0, 1), r.uniform(0.008, 0.07), r.uniform(0, 1), r.uniform(0.15, 0.6)
        f = np.exp(-((yy - y0) / s) ** 2) * np.exp(-((xx - x0) / wide) ** 2) * (0.7 + 0.5 * p.brush[0][at])
        tone = np.array((CYAN, ROSE, BLUE, VIOLET, BLUE)[r.integers(5)], np.float32)
        c = c + np.clip(f, 0, 1.4)[..., None] * tone * r.uniform(0.08, 0.3) * smear
    m = m[..., None]
    p.col[at] = p.col[at] * (1 - m)
    p.emi[at] = p.emi[at] * (1 - m) + c.astype(np.float32) * m


def monitor(name, rim=CYAN, pad=7, c=hexed('#1b1a2e')):
    q = np.array(SCREENS[name], float)
    o = q + np.sign(q - q.mean(0)) * (pad, pad)
    o[2:, 1] += 4
    p.dark(o + (9, 14), 0.55, 11)
    p.block(o, c, 3.4)
    p.ink([o[0] + (4, 2), o[1] + (-4, 2)], 2, rim, alpha=0.75)
    glass(q)
    p.edge(q, 2)
    p.fill(oval(*(o[2] + (-9, -4.5)), 1.5, None, 8), rim, tex=0, emit=1.3)
    return o


def foot(x, y, y1, w=52):
    p.dark(oval(x, y1 + 3, w * 1.2, 10), 0.5, 7)
    p.fill(oval(x, y1, w, 8), STEEL)
    p.ink(oval(x, y1, w, 8), 2.4)
    p.block([(x - 12, y), (x + 12, y), (x + 14, y1 - 2), (x - 14, y1 - 2)], hexed('#2c2b46'), 2.6)


# ── 벽과 천장 ────────────────────────────────────────────────────────
p.fill(box(0, 0, W, 1140), WALL, to=mix(WALL, PLUM, 0.6), tex=0.07, grainy=0.05)
for j in range(29):  # 군데군데 드러난 벽돌
    for i in range(23):
        x, y = i * 84 + (j % 2) * 42 - 20, j * 38 + 10
        v = p.cloud[min(p.h - 1, int(y * K)), min(p.w - 1, int(max(x, 0) * K))]
        if v < 0.1 or 540 < x < 1220:
            continue
        p.fill(box(x + 2, y + 2, 79, 33), mix(WALL, (0.58, 0.36, 0.62), r.uniform(0.05, 0.4)), alpha=0.75, tex=0.12)
        p.edge(box(x, y, 83, 37), 1.8, alpha=0.6)

# ── 창 ───────────────────────────────────────────────────────────────
x, y, w, h = WIN
p.dark(box(x - 8, y, w + 16, h), 0.5, 14)
p.block(box(x, y, w, h), WOOD, 4, to=mix(WOOD, INK, 0.3), up=True)
for x, y, w, h in PANES:
    p.fill(box(x - 6, y - 6, w + 12, h + 12), mix(WOOD, INK, 0.55))
    p.hole(box(x, y, w, h))
    p.edge(box(x, y, w, h), 3)
    p.ink([(x + w + 4, y), (x + w + 4, y + h)], 2.4, (1.0, 0.5, 0.66), alpha=0.7)  # 창틀에 걸린 새벽빛
    if x != 786:  # 가운데 창은 가로대 없이 하늘과 도시를 온전히 보여 줍니다
        p.ink([(x, y + 356), (x + w, y + 356)], 8, mix(WOOD, INK, 0.4), taper=(0, 0), press=0.05)
        p.ink([(x, y + 352), (x + w, y + 352)], 1.6, (1.0, 0.55, 0.62), alpha=0.6)
    for a, t in ((0.3, 15), (0.44, 5)):  # 유리에 비스듬히 비친 빛
        q = x + w * a
        p.fill([(q, y), (q + t, y), (x, y + (q + t - x) / 0.3), (x, y + (q - x) / 0.3)], (0.8, 0.85, 1), alpha=0.05, tex=0, soft=1)

# ── 양옆 벽의 물건. 어둠에 거의 묻힙니다 ─────────────────────────────
for x0, x1, rows in ((96, 340, (230, 400, 570, 740)), (1476, 1760, (250, 420, 590))):
    p.dark(box(x0 - 14, rows[0] - 176, x1 - x0 + 40, rows[-1] - rows[0] + 200), 0.45, 16)
    p.fill(box(x0, rows[0] - 160, x1 - x0, rows[-1] - rows[0] + 170), hexed('#1c1732'))
    for y in rows:
        books(x0 + 10, x1 - 8, y, 128, full=0.95)
        p.block(box(x0 - 6, y, x1 - x0 + 12, 13), WOOD, 3)
        p.ink([(x0, y + 2), (x1, y + 2)], 1.8, VIOLET, alpha=0.5)
record(1550, 372, 42, hexed('#d8694f'))
poster(376, 96, 96, 128, hexed('#cdbfae'), lambda t, w, h: (p.fill(t(oval(w * 0.5, h * 0.42, w * 0.32)), hexed('#c9645e')), p.fill(t([(w * 0.34, h * 0.78), (w * 0.34, h * 0.4), (w * 0.38, h * 0.24), (w * 0.46, h * 0.33), (w * 0.56, h * 0.33), (w * 0.64, h * 0.24), (w * 0.67, h * 0.42), (w * 0.66, h * 0.78)]), INK)), -3)
poster(1330, 98, 84, 112, hexed('#b9aec4'), lambda t, w, h: [p.ink(spline(t([(w * 0.12, h * (0.2 + i * 0.09)), (w * 0.4, h * (0.13 + i * 0.09)), (w * 0.62, h * (0.22 + i * 0.09)), (w * 0.88, h * (0.17 + i * 0.09))]), 4), 3, hexed('#3c4a8c')) for i in range(6)], 3)

# ── 모니터를 매단 쇠 틀과 천장에서 늘어진 전선 ───────────────────────
PIPE = hexed('#3a3a58')
for a, b in (((506, -10), (506, 910)), ((1294, -10), (1294, 910)), ((330, 408), (786, 408)), ((1014, 408), (1470, 408)), ((340, 586), (1460, 586)), ((400, 232), (782, 232)), ((1018, 232), (1400, 232))):
    p.ink([a, b], 11, INK, taper=(0, 0), press=0.02, wobble=0.2)
    p.ink([a, b], 7.4, PIPE, taper=(0, 0), press=0.02, wobble=0.2)
    d = (-2, 0) if a[0] == b[0] else (0, -2)
    p.ink([np.add(a, d), np.add(b, d)], 1.6, VIOLET, taper=(0, 0), alpha=0.7)
for x0, x1, low in ((420, 470, 250), (470, 640, 120), (560, 760, 190), (700, 1010, 118), (1000, 1200, 170), (1110, 1330, 130), (1290, 1380, 260), (360, 520, 330), (1300, 1460, 350), (610, 690, 330), (1130, 1190, 320)):
    cable([(x0, -14), (x0 + (x1 - x0) * 0.22, low * 0.8), ((x0 + x1) / 2, low), (x0 + (x1 - x0) * 0.8, low * 0.78), (x1, -14)], r.uniform(2.6, 5))
for x0, y0, x1, y1 in ((452, -10, 470, 262), (1352, -10, 1330, 262), (640, -10, 690, 420), (1172, -10, 1120, 420), (884, 740, 900, 800), (560, 540, 610, 610), (1236, 540, 1190, 610), (440, 384, 470, 440), (1366, 384, 1340, 440), (738, 540, 800, 596), (1064, 540, 1002, 596)):
    cable([(x0, y0), (x0 + (x1 - x0) * 0.2 - 10, y0 + (y1 - y0) * 0.5), (x1, y1)], r.uniform(2.6, 4))
wire = spline([(330, 40), (520, 96), (700, 52), (900, 104), (1100, 50), (1290, 96), (1480, 36)], 4)
p.ink(wire, 2, taper=(0, 0))
for i in range(1, 19):  # 전구 줄
    x, y = wire[int(i / 19 * (len(wire) - 1))]
    p.fill(oval(x, y + 9, 3.6, 5, 14), (1, 0.74, 0.42), emit=1.2)

# ── 창가의 화분 ──────────────────────────────────────────────────────
palm(646, 756, 120, 11)
palm(1172, 752, 128, 12)
vine([(552, 40), (566, 130), (554, 230), (568, 320)], 20, 15)
vine([(1250, 40), (1238, 120), (1252, 210), (1240, 280)], 18, 15)
vine([(772, 60), (780, 110), (774, 170)], 9, 12)

# ── 위에서부터 모니터 ────────────────────────────────────────────────
for name, rim in (('top-l', VIOLET), ('top-r', ROSE), ('high-l', BLUE), ('high-r', CYAN), ('mid-l', ROSE), ('mid-r', BLUE), ('tall-l', CYAN), ('tall-r', VIOLET), ('left', BLUE), ('right', ROSE), ('big', CYAN)):
    monitor(name, rim)
for x, y in ((700, 552), (1108, 552), (640, 744), (1160, 744)):  # 화면 뒤로 내려온 선
    cable([(x, y), (x + r.uniform(-14, 14), y + 26), (x + r.uniform(-24, 24), y + 60)], 3)

# ── 바닥 ─────────────────────────────────────────────────────────────
FLOOR = hexed('#4a3044')
p.fill(box(0, 1080, W, 530), FLOOR, to=mix(FLOOR, INK, 0.45), tex=0.12)
for i in range(-16, 26):  # 창 쪽으로 모이는 마룻널
    a, b = 900 + (i * 80 - 400) * 1.0, 900 + (i * 80 - 400) * 2.1
    p.ink([(a, 1080), (b, 1600)], 2.4, alpha=0.75)
    for _ in range(2):
        t = r.random()
        p.ink([(a + (b - a) * t, 1080 + 520 * t), (a + (b - a) * t + 80 + t * 90, 1080 + 520 * t)], 2, alpha=0.6)
p.rake([(0, 1096), (W, 1096)], [(0, 1590), (W, 1590)], 170, 1.6, alpha=0.28, trim=0.9)
# 화면 빛이 젖은 듯한 마루에 세로로 길게 비칩니다. 가로로 끊어 그은 획이 모여 흔들리는 빛이 됩니다.
for x, w, c, a in ((748, 58, CYAN, 0.62), (690, 26, BLUE, 0.5), (838, 30, BLUE, 0.42), (1046, 62, ROSE, 0.55), (1116, 26, VIOLET, 0.5), (960, 28, VIOLET, 0.4), (898, 44, (0.75, 0.6, 1.0), 0.28), (1190, 16, AMBER, 0.45), (606, 14, ROSE, 0.35)):
    for i in range(54):
        v = r.random()
        y = 1136 + 400 * v
        cx = 900 + (x - 900) * (1 + v * 0.5) + r.normal() * w * 0.3
        L = w * (0.5 + v) * r.uniform(0.3, 1.1)
        p.ink([(cx - L, y), (cx, y + r.uniform(-1.5, 1.5)), (cx + L, y)], r.uniform(1.4, 5) * (0.7 + v), c, taper=(0.5, 0.5), alpha=a * (1 - v * 0.55) * r.uniform(0.3, 1), emit=0.55)

# ── 책상 ─────────────────────────────────────────────────────────────
TOP = [(300, 922), (1500, 922), (1713, 1170), (1330, 1170), (1204, 1016), (596, 1016), (470, 1170), (87, 1170)]
p.dark([(560, 1010), (1240, 1010), (1310, 1180), (490, 1180)], 0.8, 24)
p.dark([(60, 1330), (480, 1330), (500, 1392), (60, 1392)], 0.6, 16)
p.dark([(1320, 1330), (1740, 1330), (1740, 1392), (1300, 1392)], 0.6, 16)
p.fill([(596, 1016), (1204, 1016), (1204, 1120), (596, 1120)], hexed('#0f0d1e'))  # 책상 밑의 어둠
for s in (-1, 1):  # 안쪽 옆판과 앞판
    a, b, o = 900 + s * 304, 900 + s * 430, 900 + s * 813
    p.fill([(a, 1016), (b, 1170), (b, 1350), (a, 1132)], hexed('#1b1628'), to=hexed('#0e0c18'))
    p.edge([(a, 1016), (b, 1170), (b, 1350), (a, 1132)], 3)
    p.block([(b, 1170), (o, 1170), (o, 1352), (b, 1352)], hexed('#2a2238'), 3, to=hexed('#191426'))
    for u in (0.34, 0.67):  # 서랍
        x0, x1 = sorted((b + (o - b) * 0.06, b + (o - b) * 0.94))
        y0 = 1192 + (u - 0.34) * 236
        p.block(box(x0, y0, x1 - x0, 68), hexed('#2f2740'), 2.4, to=hexed('#1e182c'))
        p.ink([((x0 + x1) / 2 - 22, y0 + 20), ((x0 + x1) / 2 + 22, y0 + 20)], 4, VIOLET, alpha=0.6)
# 책상 밑의 본체와 전선
for x, c in ((650, CYAN), (1090, ROSE)):
    p.block(box(x, 1034, 62, 92), BLACK, 3)
    for y in (1058, 1100):
        p.ink(oval(x + 31, y, 16), 2.8, c, emit=1.2, taper=(0, 0))
        for i in range(6):
            a = i * 1.05
            p.ink([(x + 31 + 4 * np.cos(a), y + 4 * np.sin(a)), (x + 31 + 13 * np.cos(a + 0.6), y + 13 * np.sin(a + 0.6))], 2, np.array(c) * 0.6, emit=0.5)
for i in range(16):
    x0, x1 = r.uniform(610, 860), r.uniform(940, 1190)
    cable([(x0, 1020), (x0 + r.uniform(-20, 60), 1070 + r.uniform(0, 30)), (r.uniform(780, 1020), 1100 + r.uniform(0, 34)), (x1, 1020)], r.uniform(2.4, 4), [hexed(h) for h in ('#1b1830', '#1b1830', '#3f2c4e', '#26405a', '#5a2f44')][r.integers(5)])
p.fill(TOP, OAK, to=mix(OAK, INK, 0.35), tex=0.15)
p.rake([(330, 930), (140, 1160)], [(1470, 930), (1660, 1160)], 60, 1.6, hexed('#2f202c'), alpha=0.55, trim=0.9)
p.edge(TOP, 3.2)
for a, b in (((596, 1016), (1204, 1016)), ((470, 1170), (596, 1016)), ((1204, 1016), (1330, 1170)), ((87, 1170), (470, 1170)), ((1330, 1170), (1713, 1170))):
    a, b = np.array(a, float), np.array(b, float)
    p.block([a, b, b + (0, 13), a + (0, 13)], WOOD, 2.8)
    p.ink([a + (0, 2), b + (0, 2)], 2.6, mix(CYAN, VIOLET, 0.5), alpha=0.75)

# ── 책상 위의 장비 ───────────────────────────────────────────────────
speaker(300, 736, 78, 182, ring=ROSE)
speaker(1452, 716, 84, 200, ring=CYAN)
rack([(1540, 740), (1700, 756), (1716, 950), (1552, 930)], 7, 9, wires=9)
# 왼쪽에는 턴테이블과 음반
p.dark(box(116, 880, 190, 70), 0.5, 10)
p.block(box(112, 888, 178, 44), hexed('#4b3440'), 3, to=hexed('#2c2230'))
p.block([(112, 888), (136, 852), (272, 852), (290, 888)], hexed('#6b4a4c'), 3)
p.fill(oval(196, 870, 58, 14), hexed('#121022'))
for q in (1, 0.72, 0.5):
    p.ink(oval(196, 870, 58 * q, 14 * q), 1.8 if q == 1 else 1, INK if q == 1 else VIOLET, alpha=0.9 if q == 1 else 0.6)
p.fill(oval(196, 870, 16, 4), ROSE, emit=0.3)
p.ink([(262, 846), (258, 862), (226, 870)], 3.4, CREAM, taper=(0, 0))
p.fill(oval(274, 912, 3, None, 10), (1, 0.4, 0.4), emit=1.4)
# 브라운관
p.dark(box(396, 800, 170, 130), 0.5, 10)
p.block([(392, 786), (556, 774), (562, 936), (398, 944)], hexed('#6b6272'), 3.4, to=hexed('#3b3448'))
q = SCREENS['tube']
p.block(np.array(q) + [(-7, -7), (7, -7), (7, 7), (-7, 7)], hexed('#2a2434'), 2.6)
glass(q, (0.02, 0.05, 0.16))
p.edge(q, 2.4)
for i in range(4):
    p.ink([(414 + i * 8, 919), (414 + i * 8, 932)], 1.8)
p.fill(oval(542, 921, 4), (0.4, 1, 0.6), emit=1.4)
o = monitor('graph', AMBER)
foot(1322, 914, 944, 40)
for name, x in (('main', 712), ('page', 1090)):
    monitor(name, CYAN if name == 'main' else ROSE)
    foot(x, 926, 956)
# 가운데에 놓인 노트북 자리의 작은 장비와 자판
rack([(846, 868), (954, 868), (958, 920), (842, 920)], 2, 9)
p.dark([(806, 972), (998, 972), (1010, 1008), (794, 1008)], 0.45, 6)
p.block([(812, 964), (992, 964), (1002, 1002), (802, 1002)], hexed('#2b2a44'), 2.6)
for j in range(4):
    for i in range(17):
        a, b = 814 - j * 2.4, 990 + j * 2.4
        x, w = a + (b - a) * i / 17, (b - a) / 17 - 2
        p.fill(box(x, 968 + j * 8, w, 6), mix(hexed('#8f8cc0'), CYAN, 0.3) if (i + j * 5) % 13 else ROSE, tex=0, alpha=0.9, emit=0.12)
# 오른쪽 날개의 건반과 섞개
KEYS = [(1240, 992), (1312, 974), (1442, 1130), (1362, 1152)]
p.dark(np.array(KEYS) + (8, 10), 0.45, 8)
p.block(np.array(KEYS) + [(-8, -6), (6, -10), (12, 8), (-6, 12)], hexed('#1b1a2c'), 3)
at = QUAD(KEYS)
p.fill([at(0.0, 0.02), at(0.62, 0.02), at(0.62, 0.98), at(0, 0.98)], hexed('#e9e4e0'), tex=0.04)
for i in range(29):
    v = 0.02 + 0.96 * i / 28
    p.ink([at(0, v), at(0.62, v)], 1.5, taper=(0, 0))
    if i % 7 not in (2, 6) and i < 28:
        v += 0.96 / 28 * 0.7
        p.fill([at(0.26, v), at(0.62, v), at(0.62, v + 0.02), at(0.26, v + 0.02)], INK, tex=0)
leds([at(0.7, 0.06), at(0.96, 0.06), at(0.96, 0.9), at(0.7, 0.9)], 3, 16, 0.6)
MIX = [(1366, 962), (1510, 958), (1650, 1132), (1500, 1144)]
rack(MIX, 9, 10)
# 왼쪽 날개의 섞개와 공책
rack([(262, 962), (408, 962), (318, 1112), (142, 1112)], 7, 10)
BOOK = [(456, 976), (560, 974), (508, 1056), (392, 1062)]
p.dark(np.array(BOOK) + (6, 8), 0.4, 6)
p.block(BOOK, hexed('#d9cdbc'), 2.6)
at = QUAD(BOOK)
p.ink([at(0.5, 0), at(0.5, 1)], 2.2)
for i in range(6):
    for u in (0.07, 0.56):
        p.ink([at(u, 0.14 + i * 0.13), at(u + r.uniform(0.2, 0.36), 0.14 + i * 0.13)], 1.3, alpha=0.7)
p.ink([at(0.8, 0.3), at(1.02, 0.86)], 4.4, hexed('#e0a04a'), taper=(0, 0.2))
for x, y, c in ((598, 730, '#d8b85c'), (1168, 732, '#d98aa0'), (1010, 572, '#c7b98f'), (420, 582, '#9fb6c8')):  # 화면에 붙인 쪽지
    p.block([(x, y + 6), (x + 28, y + 8), (x + 27, y + 34), (x - 1, y + 32)], hexed(c), 2)
    for i in range(3):
        p.ink([(x + 5, y + 14 + i * 6), (x + r.uniform(14, 23), y + 15 + i * 6)], 1.2, alpha=0.7)
# 자판 옆의 작은 로봇 인형
p.dark(oval(1158, 1006, 20, 5), 0.5, 4)
for x in (1150, 1165):
    p.block(box(x - 4, 992, 8, 13), hexed('#8d90b4'), 1.8)
p.block(box(1144, 972, 27, 22), hexed('#b9bcd8'), 2.2)
p.block(box(1141, 949, 33, 22), hexed('#d2d4e8'), 2.2)
p.fill(box(1146, 954, 23, 11), INK, tex=0)
for x in (1152, 1163):
    p.fill(oval(x, 959, 2.6), CYAN, tex=0, emit=1.4)
p.ink([(1157, 949), (1157, 940)], 1.8, taper=(0, 0))
p.fill(oval(1157, 938, 2.8), ROSE, tex=0, emit=1.4)
p.ink([(1144, 978), (1138, 988)], 3, hexed('#8d90b4'), taper=(0, 0))
p.ink([(1171, 978), (1178, 986)], 3, hexed('#8d90b4'), taper=(0, 0))
# 달 모양 등과 등불
p.fill(oval(1236, 958, 19), (1.0, 0.82, 0.56), to=(1.0, 0.6, 0.34), emit=0.85, tex=0.16)
p.ink(oval(1236, 958, 19), 2.2)
pot(1428, 948, 38, 28, hexed('#7c4a5c'))
palm(1428, 922, 56, 9, w=0.16)
pot(586, 958, 26, 18, hexed('#6d6a8c'))
for a in range(-160, -10, 22):
    leaf(586, 940, a, r.uniform(16, 26), mix(hexed('#5a957a'), hexed('#2a5a5a'), r.random()))

# ── 바닥의 전선과 구석의 물건 ────────────────────────────────────────
for q in ([(700, 1130), (650, 1200), (720, 1270), (640, 1340), (540, 1390), (440, 1500)], [(1100, 1130), (1170, 1210), (1090, 1290), (1190, 1350), (1300, 1500)],
          [(760, 1130), (770, 1180), (700, 1230), (560, 1290), (520, 1420), (600, 1500)], [(1060, 1130), (1080, 1200), (1210, 1250), (1240, 1330), (1130, 1420), (1010, 1500)],
          [(820, 1140), (800, 1200), (860, 1330), (780, 1420), (820, 1510)], [(980, 1136), (1020, 1240), (1130, 1300), (1290, 1330), (1420, 1460)]):
    p.dark([(x + 5, y + 6) for x, y in q] + [(x + 12, y + 10) for x, y in q[::-1]], 0.3, 4)
    cable(q, r.uniform(4, 6.4))
yy = 1372
for i in range(6):  # 바닥에 쌓은 책
    t, d = r.uniform(12, 18), r.uniform(-8, 8)
    p.block([(1366 + d, yy - t), (1466 + d, yy - t + 3), (1468 + d, yy + 3), (1366 + d, yy)], BOOKS[(i * 5) % len(BOOKS)], 2.6)
    p.ink([(1378 + d, yy - t / 2), (1406 + d, yy - t / 2 + 1)], 2, CREAM, alpha=0.6)
    yy -= t
p.dark(oval(330, 1376, 80, 12), 0.6, 8)
for i in range(11):  # 음반 상자
    x = 272 + i * 9.4
    p.block([(x, 1246 + i % 3 * 5), (x + 8, 1245 + i % 3 * 5), (x + 10, 1336), (x + 2, 1338)], BOOKS[r.integers(len(BOOKS))], 1.6)
p.block([(262, 1300), (386, 1298), (390, 1374), (268, 1376)], hexed('#5d4450'), 3, to=hexed('#33283a'))
p.ink([(306, 1324), (348, 1323)], 5, INK, alpha=0.8)
pot(1420, yy + 1, 34, 24, hexed('#c98a5c'))  # 책 위의 선인장
p.block(spline([(1410, yy - 28), (1407, yy - 50), (1420, yy - 62), (1433, yy - 50), (1430, yy - 28)], 3), hexed('#5f9a78'), 2.4)
for x in (1413, 1420, 1427):
    p.ink([(x, yy - 52 + abs(x - 1420)), (x, yy - 32)], 1.4, hexed('#2f5a4e'), taper=(0.2, 0.2))
p.fill(oval(1420, yy - 62, 5), hexed('#e58aa6'))


def guitar(x, y, s, deg):
    """벽에 기대어 둔 통기타. (x, y)는 바닥에 닿는 자리입니다."""
    a = np.deg2rad(deg)
    turn = lambda q: [(x + s * (u * np.cos(a) - v * np.sin(a)), y + s * (u * np.sin(a) + v * np.cos(a))) for u, v in q]
    body = turn(spline([(0, 0), (-34, -6), (-43, -34), (-29, -58), (-32, -80), (-18, -98), (0, -96), (18, -98), (32, -80), (29, -58), (43, -34), (34, -6), (0, 0)], 4))
    p.dark([(u + 9, v + 7) for u, v in body], 0.5, 8)
    p.block(body, hexed('#c07a44'), 3.2, to=hexed('#7c4632'))
    p.rake(turn([(-34, -30), (-20, -90)]), turn([(34, -30), (20, -90)]), 16, 1.2, mix(hexed('#c07a44'), INK, 0.6), 0.5)
    p.ink(turn(spline([(-36, -16), (-39, -34), (-27, -58)], 3)), 2.4, AMBER, alpha=0.5)
    hole = turn(oval(0, -66, 12.5))
    p.fill(hole, INK, tex=0)
    p.ink(hole, 2.4, CREAM, alpha=0.7)
    p.block(turn(box(-14, -31, 28, 6)), hexed('#3c2430'), 1.8)
    p.block(turn([(-5, -76), (5, -76), (4, -188), (-4, -188)]), hexed('#4a2c34'), 2.4)
    p.block(turn([(-5, -188), (5, -188), (8, -214), (-8, -214)]), hexed('#6d3f3a'), 2.4)
    for i in range(8):
        p.ink(turn([(-4.4, -90 - i * 12), (4.4, -90 - i * 12)]), 1.2, CREAM, alpha=0.6)
    for u in (-2.6, 0, 2.6):
        p.ink(turn([(u, -28), (u, -200)]), 0.9, CREAM, alpha=0.75, taper=(0, 0))
    for v in (-194, -201, -208):
        for u in (-10, 10):
            p.fill(turn(oval(u, v, 2.4)), CREAM, tex=0)


guitar(446, 1392, 1.06, -9)
for x, y, s in ((664, 1322, 9), (1196, 1356, 11), (1222, 1342, 7)):  # 구겨 던진 메모
    p.dark(oval(x + 3, y + s * 0.8, s * 1.3, 4), 0.5, 4)
    q = [(x + s * k * np.cos(b), y + s * k * 0.86 * np.sin(b)) for b, k in zip(np.linspace(0, 5.6, 9), (1, 0.8, 1.1, 0.85, 1, 0.9, 1.1, 0.82, 1))]
    p.block(q, CREAM, 2)
    p.ink([(x - s * 0.5, y - s * 0.3), (x + s * 0.1, y + s * 0.1), (x + s * 0.5, y - s * 0.4)], 1.3, alpha=0.7)

# ── 앞쪽에 선 벽돌 기둥. 기대어 생각하거나 앉아서 책을 읽는 자리입니다 ──
PX, PY = 1596, 1398
p.dark(box(PX - 26, 200, 40, 1190), 0.5, 18)
p.fill(box(PX, -10, W - PX + 10, PY + 10), mix(WALL, (0.42, 0.26, 0.42), 0.5), to=mix(WALL, INK, 0.3), tex=0.1)
for j in range(35):
    for i in range(4):
        x, y = PX + i * 84 - (j % 2) * 42, j * 40 - 6
        a, b = max(PX + 2, x + 2), x + 80
        if b - a < 8 or y + 38 > PY:
            continue
        p.fill(box(a, y + 2, b - a, 35), mix(WALL, (0.72, 0.42, 0.5), r.uniform(0.1, 0.55)), alpha=0.85, tex=0.14)
        p.edge(box(a, y, b - a, 38), 2, alpha=0.7)
p.ink([(PX, -10), (PX, PY)], 4.4, taper=(0, 0))
p.ink([(PX + 3.4, -10), (PX + 3.4, PY)], 2.2, VIOLET, alpha=0.6, taper=(0, 0))
p.block([(PX - 8, PY - 34), (W + 10, PY - 34), (W + 10, PY), (PX - 8, PY)], WOOD, 3.4, to=mix(WOOD, INK, 0.4))
p.ink([(PX - 6, PY - 31), (W, PY - 31)], 2, VIOLET, alpha=0.6)
poster(1652, 930, 92, 124, hexed('#c8b9a8'), lambda t, w, h: (p.fill(t(oval(w * 0.5, h * 0.4, w * 0.26)), hexed('#d99a5c')), p.fill(t([(w * 0.1, h * 0.82), (w * 0.34, h * 0.5), (w * 0.5, h * 0.66), (w * 0.68, h * 0.44), (w * 0.9, h * 0.82)]), hexed('#3c4a6c'))), 2)
# 기둥에 단 갓등
LX, LY = 1532, 770
p.ink(spline([(PX, LY + 6), (PX - 26, LY - 26), (LX + 4, LY - 24), (LX, LY)], 4), 5, INK, taper=(0, 0))
p.ink(spline([(PX, LY + 5), (PX - 26, LY - 27), (LX + 4, LY - 25), (LX, LY)], 4), 1.8, AMBER, alpha=0.5, taper=(0, 0))
lamp_shade(LX, LY, 78, 46)

# ── 앞쪽 구석의 화분 ─────────────────────────────────────────────────
p.dark(oval(196, 1500, 110, 16), 0.6, 10)
pot(196, 1500, 108, 90, hexed('#7c4a5c'))
palm(196, 1410, 184, 12, -172, -8, c='#3f7a68')

# ── 빛 ───────────────────────────────────────────────────────────────
GLOW = {'main': (CYAN, 0.9), 'page': (ROSE, 0.75), 'big': (BLUE, 0.9), 'tube': (BLUE, 0.8), 'graph': (AMBER, 0.35), 'left': (BLUE, 0.55), 'right': (ROSE, 0.55), 'tall-l': (CYAN, 0.55), 'tall-r': (VIOLET, 0.6),
        'mid-l': (ROSE, 0.4), 'mid-r': (BLUE, 0.45), 'high-l': (BLUE, 0.45), 'high-r': (CYAN, 0.45), 'top-l': (VIOLET, 0.45), 'top-r': (ROSE, 0.4)}
LAMPS = [(*np.mean(SCREENS[k], 0), 230, 190, c, v) for k, (c, v) in GLOW.items()]
LAMPS += [
    (1532, 830, 210, 200, AMBER, 1.5), (1530, 1180, 260, 330, (1.0, 0.66, 0.4), 0.62), (1500, 1392, 260, 70, AMBER, 0.55), (196, 870, 150, 110, ROSE, 0.5), (1236, 958, 150, 110, AMBER, 1.1),
    (720, 985, 300, 130, CYAN, 0.8), (1080, 985, 300, 130, ROSE, 0.65), (900, 985, 420, 120, BLUE, 0.6),
    (900, 300, 520, 420, (0.8, 0.4, 0.8), 0.5), (900, 70, 560, 120, AMBER, 0.3),
    (900, 1350, 520, 230, (0.5, 0.42, 1.0), 0.75), (680, 1090, 150, 110, CYAN, 0.7), (1120, 1090, 150, 110, ROSE, 0.7),
    (430, 1140, 240, 230, (1.0, 0.42, 0.44), 0.6), (260, 1330, 240, 200, (0.4, 0.75, 0.9), 0.4), (1430, 1140, 280, 190, VIOLET, 0.45),
]


def ambient(x, y):
    far = np.clip(np.hypot((x - 900) / 1000, (y - 760) / 900), 0, 1)
    v = 0.5 - 0.3 * far
    return np.stack([v * 0.74, v * 0.68, v * 1.12])


p.light(ambient, LAMPS, hard=0.5)
p.bloom(((3, 0.4), (16, 0.34), (60, 0.4), (170, 0.3)))

if __name__ == '__main__':
    room = p.rgba(W)
    town = city(K)
    town.col *= np.array((0.74, 0.66, 0.86), np.float32)  # 방의 어둠에 맞춰 한 단계 눌러 둡니다
    if len(sys.argv) > 1:
        from PIL import Image
        base = Image.new('RGB', (W, H), (18, 19, 21))
        base.paste(Image.fromarray(town.rgba(CW)[..., :3]), (CX, CY))
        im = Image.fromarray(room)
        base.paste(im, (0, 0), im)
        base.save(sys.argv[1])
    else:
        save(OUT / 'night-room.webp', p.rgba(2100), 84)
        save(OUT / 'night-city.webp', town.rgba(CW * 5 // 4), 82)
        (ROOT / 'src/components/room/life.json').write_text(json.dumps(life(town), separators=(',', ':')) + '\n')
    (ROOT / 'src/components/room/screens.json').write_text(json.dumps(SCREENS, separators=(',', ':')) + '\n')
