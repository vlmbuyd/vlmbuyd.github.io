"""
첫 화면의 새벽 방을 칠합니다. 큰 창 너머로 네온이 켜진 도시와 은하수가 보이고, 모니터 다섯 대와 책장, 턴테이블, 스피커, 등불이 있는 작업실입니다.

쓰는 법: python3 scripts/paint/room.py [미리보기.png]
  public/home/night-city.webp 창밖 풍경. 마우스를 따라 방보다 조금 덜 움직여 깊이가 생깁니다
  public/home/night-room.webp 창이 뚫린 방. 왼쪽과 아래는 페이지 바탕으로 스며들게 화면(room.module.css)이 지웁니다

- 자리는 모두 2400 x 1500 그림 안의 값입니다. 화면 속 내용과 사람, 고양이는 비워 두고 코드(src/components/room)가 그 위에서 움직입니다.
- 모니터 화면의 네 모서리(SCREENS)는 src/components/room/screens.ts 와 같은 값입니다.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np

from city import W as CW, X as CX, Y as CY, city, life
from glaze import INK, Paint, box, hexed, mix, oval, save, spline

OUT = Path(__file__).resolve().parents[2] / 'public/home'
W, H = 2400, 1500
K = float(os.environ.get('K', 1.5))
SCREENS = {  # 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래
    'main': [(884, 632), (1184, 660), (1184, 838), (884, 852)],
    'side': [(1462, 660), (1762, 632), (1762, 852), (1462, 838)],
    'low': [(1226, 726), (1420, 726), (1420, 846), (1226, 846)],
    'tall': [(722, 520), (846, 540), (846, 800), (722, 812)],
    'tube': [(1806, 700), (1942, 690), (1942, 806), (1806, 802)],
}
PANES = [(858, 116, 276, 620), (1156, 116, 336, 620), (1514, 116, 276, 620)]
WOOD, OAK, WALL, PLUM = hexed('#5a3b46'), hexed('#8a5a50'), hexed('#54487a'), hexed('#3b3160')
STEEL, BLACK, CREAM = hexed('#4a4c68'), hexed('#23223a'), hexed('#e6d9c4')
BOOKS = [hexed(c) for c in ('#b5543f', '#d99a4e', '#3f6c86', '#7a4b78', '#e0cfae', '#4c7a68', '#8f3e52', '#c97b5a', '#535a94', '#a99a86', '#2f3558', '#d4b15f', '#c46a78', '#6f8fae')]

p = Paint(0, 0, W, H, K, 7)
r = p.rng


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


# ── 벽 ───────────────────────────────────────────────────────────────
p.fill(box(0, 0, W, 1140), WALL, to=mix(WALL, PLUM, 0.6), tex=0.06, grainy=0.05)
for j in range(29):  # 군데군데 드러난 벽돌
    for i in range(30):
        x, y = i * 84 + (j % 2) * 42 - 20, j * 38 + 10
        v = p.cloud[min(p.h - 1, int(y * K)), min(p.w - 1, int(max(x, 0) * K))]
        if v < 0.35 or 800 < x < 1800:
            continue
        p.fill(box(x + 2, y + 2, 79, 33), mix(WALL, (0.62, 0.42, 0.6), r.uniform(0.1, 0.42)), alpha=0.75, tex=0.12)
        p.edge(box(x, y, 83, 37), 2, alpha=0.55)
# 천장보와 늘어진 전선
p.block(box(-10, -10, W + 20, 54), hexed('#2f2546'), 4)
p.rake([(0, 6), (W, 6)], [(0, 38), (W, 38)], 90, 1.8, alpha=0.5)

# ── 창 ───────────────────────────────────────────────────────────────
p.dark(box(820, 90, 1008, 700), 0.4, 14)
p.block(box(824, 80, 1000, 690), WOOD, 4, to=mix(WOOD, INK, 0.25), up=True)
for x, y, w, h in PANES:
    p.fill(box(x - 9, y - 9, w + 18, h + 18), mix(WOOD, INK, 0.5))
    p.hole(box(x, y, w, h))
    p.edge(box(x, y, w, h), 3.4)
    p.ink([(x + w + 5, y), (x + w + 5, y + h)], 3, (1.0, 0.58, 0.62), alpha=0.75)  # 창틀 안쪽에 걸린 새벽빛
    p.ink([(x, y + h + 4), (x + w, y + h + 4)], 3, (1.0, 0.66, 0.6), alpha=0.8)
for x, y, w, h in PANES:  # 유리에 비스듬히 비친 빛
    for a, t in ((0.24, 16), (0.36, 6)):
        q = x + w * a
        p.fill([(q, y), (q + t, y), (q + t - h * 0.3, y + h), (q - h * 0.3, y + h)] if q - h * 0.3 > x else [(q, y), (q + t, y), (x, y + (q + t - x) / 0.3), (x, y + (q - x) / 0.3)], (0.8, 0.8, 1), alpha=0.05, tex=0, soft=1)
p.block(box(800, 764, 1050, 26), OAK, 3.6, to=mix(OAK, INK, 0.3))
p.ink([(806, 768), (1844, 768)], 3, (1.0, 0.68, 0.62), alpha=0.85)
# 창가에 감긴 전구 줄
wire = spline([(812, 74), (980, 124), (1150, 78), (1330, 132), (1500, 78), (1670, 126), (1840, 72)], 4)
p.ink(wire, 2.4, taper=(0, 0))
for i in range(1, 21):
    x, y = wire[int(i / 21 * (len(wire) - 1))]
    p.ink([(x, y), (x, y + 8)], 2.2)
    p.fill(oval(x, y + 14, 5, 6.6, 16), (1, 0.8, 0.46), emit=1.5)

# ── 오른쪽 책장 ──────────────────────────────────────────────────────
SX, SHELVES = 1872, [250, 420, 590, 760, 930, 1112]
p.dark(box(SX - 26, 60, 60, 1080), 0.5, 18)
p.fill(box(SX, 56, 560, 1086), hexed('#2a2142'))
for i, y in enumerate(SHELVES):
    top = ([70] + SHELVES)[i] + 14
    p.fill(box(SX + 14, top, 540, y - top), hexed('#241c3c'), to=hexed('#1a1530'))
    for a, b in ((SX + 20, 2140), (2164, 2400)):
        if (i, a) in ((1, SX + 20), (3, SX + 20), (5, SX + 20), (5, 2164)):
            continue
        books(a, b, y, y - top - 8, full=0.99)
    p.dark(box(SX + 14, top, 540, 22), 0.55, 7)
    p.block(box(SX, y, 560, 15), WOOD, 3)
    p.ink([(SX + 6, y + 3), (2400, y + 3)], 2.2, (0.95, 0.6, 0.6), alpha=0.45)
for x in (SX - 4, 2142):
    p.block(box(x, 56, 18, 1086), WOOD, 3.2, up=True)
    p.rake([(x + 3, 80), (x + 3, 1100)], [(x + 13, 110), (x + 13, 1130)], 26, 1.4, alpha=0.4)
# 책장 안의 작은 등과 음반, 화분에서 늘어진 덩굴
record(1944, 372, 44, hexed('#d8694f'))
lamp_shade(2040, 320, 60, 42)
p.ink([(2040, 362), (2040, 404)], 5)
p.block([(2018, 420), (2024, 404), (2056, 404), (2062, 420)], STEEL, 2.6)
pot(2112, 420, 40, 32, hexed('#c56c4c'))
vine([(2110, 384), (2084, 378), (2074, 430), (2082, 516)], 13)
vine([(2116, 384), (2134, 400), (2132, 470), (2122, 540)], 12)
# 책장 위 상자와 화분
vine([(1880, 60), (1866, 130), (1880, 210), (1866, 300)], 17, 17)
vine([(1900, 60), (1916, 120), (1908, 176)], 9, 16)
vine([(1846, 50), (1838, 110), (1848, 158)], 8, 15)
# 책장 가운데 칸의 음반
for i in range(28):
    x = SX + 22 + i * 9
    p.block([(x, 640), (x + 7, 640), (x + 7, 760), (x, 760)], BOOKS[r.integers(len(BOOKS))], 1.6)

# ── 왼쪽 벽 ──────────────────────────────────────────────────────────
# 앞쪽의 어두운 책장. 페이지 바탕으로 스며드는 자리입니다
for i, y in enumerate((240, 430, 620, 810, 1000)):
    p.fill(box(120, y - 172, 330, 172), hexed('#211a38'))
    books(132, 436, y, 150)
    p.block(box(110, y, 344, 16), WOOD, 3)
p.block(box(438, 56, 20, 1086), WOOD, 3.4, up=True)
p.dark(box(458, 56, 34, 1086), 0.45, 14)


def art_moon(t, w, h):
    p.fill(t(box(w * 0.1, h * 0.08, w * 0.8, h * 0.66)), hexed('#27305f'), to=hexed('#d2708a'))
    p.fill(t(oval(w * 0.5, h * 0.36, w * 0.2, w * 0.2)), hexed('#f3dcae'))
    p.fill(t([(w * 0.1, h * 0.74), (w * 0.34, h * 0.5), (w * 0.52, h * 0.66), (w * 0.72, h * 0.46), (w * 0.9, h * 0.74)]), hexed('#1c1c3c'))
    for i in range(3):
        p.ink(t([(w * 0.2, h * (0.81 + i * 0.05)), (w * (0.8 - i * 0.16), h * (0.81 + i * 0.05))]), 2.6, alpha=0.7)


def art_cat(t, w, h):
    p.fill(t(oval(w * 0.5, h * 0.44, w * 0.34, w * 0.34)), hexed('#e58a4e'))
    q = [(0.36, 0.8), (0.34, 0.6), (0.38, 0.46), (0.36, 0.3), (0.45, 0.37), (0.55, 0.37), (0.64, 0.3), (0.62, 0.46), (0.68, 0.62), (0.66, 0.8)]
    p.fill(t([(a * w, b * h) for a, b in q]), INK)
    for a in (0.45, 0.55):
        p.fill(t(oval(w * a, h * 0.44, 2.4, 3.2, 10)), CREAM)


def art_wave(t, w, h):
    for i in range(7):
        y = h * (0.2 + i * 0.09)
        p.ink(spline(t([(w * 0.12, y), (w * 0.32, y - 12 - i * 2), (w * 0.52, y + 4), (w * 0.7, y - 9), (w * 0.88, y)]), 4), 3.4, hexed('#3c5a8c'), taper=(0.1, 0.1))
    p.ink(t([(w * 0.2, h * 0.9), (w * 0.62, h * 0.9)]), 4, alpha=0.7)


def art_note(t, w, h):
    for i in range(5):
        p.ink(t([(w * 0.14, h * (0.2 + i * 0.15)), (w * r.uniform(0.5, 0.88), h * (0.2 + i * 0.15))]), 1.8, alpha=0.6)


poster(700, 330, 92, 126, hexed('#e2d3b8'), art_moon, -2)
poster(496, 372, 92, 124, hexed('#efe1c8'), art_cat, 2)
poster(606, 392, 76, 96, hexed('#d7c7e0'), art_wave, -2)
poster(596, 300, 60, 66, hexed('#e7d9a8'), art_note, 3)
poster(496, 524, 56, 62, hexed('#e9b5a6'), art_note, -4)
poster(566, 512, 58, 56, hexed('#cfdcc8'), art_note, 2)
# 벽에 건 헤드폰
p.ink([(652, 520), (668, 520)], 7)
p.ink(spline([(636, 580), (632, 548), (660, 522), (688, 548), (684, 580)], 3), 9, hexed('#2c2b48'), taper=(0, 0))
p.ink(spline([(637, 572), (636, 548), (660, 527), (684, 548)], 3), 2.2, (0.75, 0.65, 0.95), alpha=0.8)
for x in (635, 685):
    p.block([(x - 11, 566), (x + 11, 566), (x + 10, 606), (x - 10, 606)], hexed('#4a4a72'), 2.8)
    p.ink([(x - 5, 572), (x - 5, 598)], 2, (0.8, 0.7, 1), alpha=0.7)
# 벽에 단 네온 고리
p.ink(oval(540, 690, 40, 40, 50, 0.4, 6.3), 7, (1.0, 0.42, 0.66), emit=1.5, taper=(0.02, 0.02), press=0.05)
p.ink(oval(540, 690, 40, 40, 50, 0.4, 6.3), 2.2, (1.0, 0.92, 0.95), emit=1.2, taper=(0.02, 0.02), press=0.05)
cable([(500, 700), (486, 780), (500, 880)], 3)

# ── 바닥 ─────────────────────────────────────────────────────────────
FLOOR = hexed('#4b3450')
p.fill(box(0, 1136, W, 370), FLOOR, to=mix(FLOOR, INK, 0.5))
for i in range(-14, 34):  # 창 쪽으로 모이는 마룻널
    a, b = 1320 + (i * 90 - 900) * 1.0, 1320 + (i * 90 - 900) * 1.9
    p.ink([(a, 1138), (b, 1500)], 2.6, alpha=0.7)
    if i % 2:
        t = r.random()
        p.ink([(a + (b - a) * t, 1138 + 362 * t), (a + (b - a) * t + 90 + t * 80, 1138 + 362 * t)], 2.2, alpha=0.55)
p.rake([(0, 1150), (W, 1150)], [(0, 1480), (W, 1480)], 120, 1.6, alpha=0.24, trim=0.9)
p.block(box(-10, 1118, W + 20, 20), mix(WOOD, INK, 0.3), 3)
# 둥근 깔개
p.dark(oval(1330, 1352, 470, 92), 0.35, 12)
p.fill(oval(1330, 1344, 460, 88), hexed('#7a4668'), tex=0.16)
p.ink(oval(1330, 1344, 460, 88), 4)
for q, c in ((0.88, '#d89a6a'), (0.7, '#44507f'), (0.46, '#d89a6a')):
    p.ink(oval(1330, 1344, 460 * q, 88 * q), 6, hexed(c), alpha=0.85, taper=(0, 0))
for i in range(150):
    a = i / 150 * 2 * np.pi
    p.ink([(1330 + 460 * np.cos(a), 1344 + 88 * np.sin(a)), (1330 + 474 * np.cos(a), 1344 + 95 * np.sin(a))], 1.8, hexed('#7a4668'))

# ── 오른쪽 낮은 장과 턴테이블 ────────────────────────────────────────
p.dark(box(1986, 1180, 380, 40), 0.55, 14)
p.block(box(1990, 950, 372, 246), OAK, 3.4, to=mix(OAK, INK, 0.45))
p.block(box(1978, 934, 396, 20), OAK, 3.4)
p.ink([(1984, 938), (2368, 938)], 3, (1, 0.76, 0.56), alpha=0.7)
for x in (2004, 2182):
    p.fill(box(x, 968, 164, 212), hexed('#1f1833'))
    p.edge(box(x, 968, 164, 212), 2.6)
    for i in range(17):
        q, d = x + 5 + i * 9.2, r.uniform(0, 5)
        p.block([(q + d, 1018), (q + 7.4 + d, 1018), (q + 7.4, 1178), (q, 1178)], BOOKS[r.integers(len(BOOKS))], 1.6)
p.block(box(2010, 894, 226, 42), hexed('#7a5148'), 3, to=hexed('#4a333c'))
p.block([(2010, 894), (2036, 866), (2210, 866), (2236, 894)], hexed('#a07058'), 3)
p.fill(oval(2112, 881, 66, 12), hexed('#17152a'))
p.ink(oval(2112, 881, 66, 12), 2.4)
p.ink(oval(2112, 880, 46, 8), 1.3, (0.65, 0.6, 0.9), alpha=0.7)
p.fill(oval(2112, 880, 20, 4), hexed('#e07a50'))
p.ink([(2206, 862), (2200, 876), (2158, 880)], 4, (0.85, 0.82, 0.9), taper=(0, 0))
for x in (2032, 2054):
    p.fill(oval(x, 915, 6), CREAM)
p.fill(oval(2214, 915, 3.4), (1, 0.4, 0.4), emit=1.4)
speaker(2262, 806, 78, 130, ring=(1, 0.5, 0.7))
# 바닥 스피커
speaker(1870, 1010, 104, 214)

# ── 책상 ─────────────────────────────────────────────────────────────
DESK = [(856, 884), (1800, 884), (1920, 972), (736, 972)]
p.dark([(760, 990), (1900, 990), (1860, 1230), (800, 1230)], 0.55, 30)
for x in (764, 1874):  # 다리
    p.block([(x, 990), (x + 20, 990), (x + 17, 1262), (x + 3, 1262)], hexed('#2a2745'), 3)
# 서랍장
p.block(box(1636, 994, 208, 252), WOOD, 3.4, to=mix(WOOD, INK, 0.45))
for y in (1004, 1082, 1160):
    p.edge(box(1648, y, 184, 70), 2.6)
    p.ink([(1716, y + 22), (1764, y + 22)], 6, hexed('#c99a5c'))
p.rake([(1650, 1010), (1650, 1236)], [(1700, 1010), (1700, 1236)], 26, 1.5, alpha=0.4)
# 컴퓨터 본체
p.block(box(800, 1020, 128, 228), BLACK, 3.4, to=mix(BLACK, INK, 0.5))
p.fill(box(814, 1036, 100, 196), hexed('#141330'))
p.edge(box(814, 1036, 100, 196), 2.4)
for y, c in ((1086, (0.45, 0.7, 1.0)), (1176, (1.0, 0.45, 0.75))):
    p.ink(oval(864, y, 34), 4, c, emit=1.2, taper=(0, 0))
    for i in range(7):
        a = i * 0.9
        p.ink(spline([(864 + 8 * np.cos(a), y + 8 * np.sin(a)), (864 + 20 * np.cos(a + 0.5), y + 20 * np.sin(a + 0.5)), (864 + 29 * np.cos(a + 0.7), y + 29 * np.sin(a + 0.7))]), 3.4, np.array(c) * 0.6, emit=0.5)
p.fill(DESK, OAK, to=mix(OAK, (0.75, 0.48, 0.4), 0.3), tex=0.14)
p.rake([(880, 890), (770, 966)], [(1780, 890), (1890, 966)], 34, 1.6, hexed('#4a2f3a'), alpha=0.5, trim=0.7)
p.edge(DESK, 3.4)
p.block(box(734, 972, 1188, 22), WOOD, 3.4)
p.ink([(742, 976), (1916, 976)], 3.4, (1.0, 0.66, 0.62), alpha=0.8)


def glass(q, a=hexed('#2c3969'), b=hexed('#1f2549')):
    """켜진 화면. 남색 바탕에 색연필로 문지른 짙은 얼룩이 있습니다. 방의 빛을 받지 않고 스스로 빛납니다."""
    at, m = p.mask(q)
    v = np.clip((p.grain[at] * 0.75 + p.cloud[at] * 0.2 + p.brush[0][at] * 0.35 + 0.15) * 1.3, 0, 1)[..., None]
    c = np.array(a, np.float32) * (1 - v) + np.array(b, np.float32) * v
    m = m[..., None]
    p.col[at] = p.col[at] * (1 - m)
    p.emi[at] = p.emi[at] * (1 - m) + c * m


def monitor(q, foot=True, c=hexed('#24233c'), rim=(0.62, 0.75, 1.0), pad=9):
    q = np.array(q, float)
    m = q.mean(0)
    o = q + np.sign(q - m) * (pad, pad)
    o[2:, 1] += 5
    if foot:
        x, y = (o[2, 0] + o[3, 0]) / 2, (o[2, 1] + o[3, 1]) / 2
        p.dark(oval(x, 906, 80, 13), 0.5, 8)
        p.fill(oval(x, 902, 62, 11), STEEL)
        p.ink(oval(x, 902, 62, 11), 2.8)
        p.block([(x - 15, y - 2), (x + 15, y - 2), (x + 18, 899), (x - 18, 899)], hexed('#33324f'), 2.8)
    p.dark(o + (8, 12), 0.4, 9)
    p.block(o, c, 4)
    p.ink([o[0] + (4, 2.5), o[1] + (-4, 2.5)], 2.6, rim, alpha=0.8)
    glass(q)  # 결이 있는 남색 화면
    p.edge(q, 2.6)


# 벽에서 나온 팔에 단 세로 모니터
p.ink([(784, 660), (816, 660), (822, 600)], 12, hexed('#2a2944'), taper=(0, 0))
monitor(SCREENS['tall'], foot=False)
p.block([(764, 822), (806, 824), (812, 884), (758, 884)], hexed('#33324f'), 2.8)
monitor(SCREENS['low'], foot=True)
monitor(SCREENS['main'])
monitor(SCREENS['side'])
# 배불뚝이 화면
p.dark(box(1790, 690, 178, 200), 0.4, 10)
p.block([(1788, 676), (1962, 664), (1966, 846), (1790, 846)], hexed('#b9a58c'), 3.6, to=hexed('#7d6a68'))
q = SCREENS['tube']
p.block(np.array(q) + [(-7, -7), (7, -7), (7, 7), (-7, 7)], hexed('#4a3f50'), 2.6)
glass(q, hexed('#24405a'), hexed('#1a2c47'))
p.edge(q, 2.6)
p.fill(oval(1930, 832, 5), (0.5, 1, 0.7), emit=1.3)
for i in range(4):
    p.ink([(1806 + i * 9, 822), (1806 + i * 9, 838)], 2)
p.block([(1800, 846), (1954, 846), (1966, 884), (1788, 884)], hexed('#8d7a74'), 3)

# ── 책상 위 ──────────────────────────────────────────────────────────
# 자판
p.dark([(1206, 922), (1450, 922), (1462, 966), (1194, 966)], 0.4, 6)
p.block([(1210, 918), (1440, 918), (1452, 956), (1198, 956)], hexed('#d9cfc6'), 3, to=hexed('#a898a8'))
for j in range(4):
    y = 923 + j * 8
    a, b = 1209 - j * 2.6, 1441 + j * 2.6
    n = 16 - j
    for i in range(n):
        x = a + 5 + (b - a - 10) * i / n
        w = (b - a - 10) / n - 2.4
        c = hexed('#e08a5a') if (i + j * 5) % 17 == 3 else hexed('#8f9ad0') if (i * 3 + j) % 13 == 5 else hexed('#f2ebe0')
        p.fill(box(x, y, w, 5.8), c, tex=0)
p.ink([(1199, 958), (1452, 958)], 3)
p.block(oval(1494, 940, 15, 10, 24), hexed('#e6dfd6'), 2.6)
p.ink([(1494, 931), (1494, 938)], 1.8)
cable([(1494, 930), (1510, 910), (1544, 902), (1590, 888)], 2.4)
# 왼쪽 앞의 펼친 공책과 연필
p.dark([(964, 938), (1128, 938), (1138, 970), (954, 970)], 0.35, 5)
for s in (-1, 1):
    p.block([(1046, 926), (1046 + s * 72, 922), (1046 + s * 84, 962), (1046, 966)], hexed('#f0e6d2'), 2.4)
    for i in range(4):
        p.ink([(1046 + s * 14, 933 + i * 7), (1046 + s * r.uniform(42, 66), 931 + i * 7)], 1.4, alpha=0.6)
p.ink([(1102, 916), (1148, 950)], 5, hexed('#e0a04a'), taper=(0, 0.2))
# 스피커와 등
# 달 모양 등
p.block([(812, 944), (852, 944), (858, 956), (806, 956)], OAK, 2.6)
p.fill(oval(832, 920, 27), (1.0, 0.88, 0.66), to=(1.0, 0.7, 0.42), emit=0.75, tex=0.16)
for x, y, q in ((823, 912, 6), (840, 926, 7), (836, 907, 3.4), (822, 930, 3.6)):
    p.fill(oval(x, y, q, q * 0.86, 16), (0.92, 0.66, 0.44), alpha=0.7, emit=0.5)
p.ink(oval(832, 920, 27), 2.6)
# 연필꽂이와 작은 화분. 컵은 마실 때 들어 올리므로 코드가 그립니다(me.py 의 me-mug).
for i, (a, c) in enumerate(((-9, '#e0a04a'), (-3, '#7fa0d8'), (4, '#d8697a'), (10, '#efe3c8'))):
    p.ink([(1666 + a * 0.6, 912), (1666 + a * 1.7, 868 - i % 2 * 8)], 5, hexed(c), taper=(0, 0.12))
p.block([(1648, 902), (1684, 902), (1681, 946), (1651, 946)], hexed('#4d6b8f'), 2.8, to=hexed('#33406a'))
pot(1754, 948, 46, 34, hexed('#d9cdb8'))
for a in range(-150, -20, 13):
    leaf(1754 + a * 0.02, 910, a, r.uniform(32, 50), mix(hexed('#6aa57a'), hexed('#2f6a60'), r.random()))
for x, y, c in ((896, 604, '#efd27a'), (1700, 606, '#f0a8b4')):  # 화면에 붙인 쪽지
    p.block([(x, y + 16), (x + 34, y + 19), (x + 32, y + 50), (x - 2, y + 47)], hexed(c), 2.2)
    p.ink([(x + 6, y + 27), (x + 26, y + 29)], 1.6, alpha=0.7)
    p.ink([(x + 6, y + 35), (x + 20, y + 36)], 1.6, alpha=0.7)
# 창턱의 화분과 선인장
pot(1200, 764, 34, 26, hexed('#8f5a7a'))
for a in (-120, -90, -62, -140, -40):
    leaf(1200, 734, a, 32, hexed('#4f8a68'))
p.block(oval(1432, 722, 15, 22, 24), hexed('#4f8a68'), 2.4)
for i in range(5):
    p.ink([(1422 + i * 5, 704), (1422 + i * 5, 738)], 1.2, hexed('#2f5a50'))
pot(1432, 764, 32, 20, hexed('#d08a52'))

# ── 책상 아래의 전선과 바닥 물건 ─────────────────────────────────────
for q in ([(930, 1040), (980, 1110), (1080, 1090), (1140, 1190), (1240, 1236)], [(928, 1080), (1010, 1180), (1120, 1130), (1200, 1230), (1400, 1262), (1560, 1230), (1640, 1180)],
          [(1100, 994), (1110, 1070), (1050, 1150), (980, 1236), (900, 1262)], [(1500, 994), (1490, 1080), (1560, 1140), (1600, 1240), (1500, 1286)], [(1180, 994), (1200, 1060), (1300, 1050), (1420, 1080), (1470, 994)]):
    cable(q, 4.4)
p.block([(536, 1252), (650, 1240), (668, 1330), (548, 1346)], hexed('#a8744e'), 3.4, to=hexed('#6b4448'))
for i in range(12):
    q = 548 + i * 8.6
    p.block([(q, 1196 + i % 3 * 4), (q + 7, 1195 + i % 3 * 4), (q + 9, 1290), (q + 2, 1292)], BOOKS[r.integers(len(BOOKS))], 1.6)
p.block([(536, 1274), (656, 1260), (668, 1330), (548, 1346)], hexed('#a8744e'), 3.4, to=hexed('#6b4448'))
yy = 1330  # 바닥에 쌓은 책
for i in range(6):
    t = r.uniform(15, 24)
    d = r.uniform(-10, 10)
    p.block([(1950 + d, yy - t), (2084 + d, yy - t + 3), (2086 + d, yy + 3), (1950 + d, yy)], BOOKS[(i * 5) % len(BOOKS)], 2.8)
    p.ink([(1966 + d, yy - t / 2), (2000 + d, yy - t / 2 + 1)], 2.4, CREAM, alpha=0.6)
    yy -= t
# 큰 화분
pot(716, 1256, 78, 62, hexed('#b8604c'))
for a in (-158, -140, -122, -104, -90, -74, -56, -38, -22):
    s = r.uniform(74, 116)
    leaf(716 + (a + 90) * 0.12, 1192, a, s, mix(hexed('#5d9a74'), hexed('#28585a'), r.random()))

# ── 천장에서 내려온 등 ───────────────────────────────────────────────
for x, y, w in ((766, 206, 88), (1846, 268, 84)):
    p.ink([(x, 40), (x, y)], 3.4, taper=(0, 0))
    lamp_shade(x, y, w, 58)
# 창 왼쪽 위에서 늘어진 덩굴
vine([(824, 56), (838, 150), (828, 250), (842, 330)], 18, 16)
vine([(850, 56), (872, 110), (866, 170)], 9, 14)

# ── 빛 ───────────────────────────────────────────────────────────────
AMBER, ROSE, BLUE = (1.0, 0.6, 0.27), (1.0, 0.42, 0.62), (0.45, 0.62, 1.0)
LAMPS = [
    (766, 262, 430, 500, AMBER, 1.6), (1846, 322, 400, 470, AMBER, 1.5), (832, 920, 210, 150, AMBER, 1.1), (2040, 366, 250, 210, AMBER, 1.5),
    (540, 690, 230, 230, ROSE, 1.0),
    (1320, 900, 560, 210, BLUE, 0.95), (1030, 770, 330, 260, BLUE, 0.55), (1610, 770, 330, 260, BLUE, 0.55),
    (1874, 760, 210, 200, (0.4, 0.8, 0.95), 0.6), (784, 680, 190, 240, BLUE, 0.6),
    (1330, 1290, 760, 260, (1.0, 0.52, 0.55), 0.85), (864, 1130, 210, 190, (0.8, 0.5, 1.0), 0.8),
    (1325, 420, 760, 560, (0.75, 0.4, 0.72), 0.62), (1330, 100, 640, 180, AMBER, 0.5),
]


def ambient(x, y):
    low = np.clip((y - 1100) / 400, 0, 1)
    far = np.clip(np.abs(x - 1330) / 1150, 0, 1)
    v = 0.82 - 0.2 * far - 0.22 * low
    return np.stack([v * 0.8, v * 0.7, v * 1.08])


p.light(ambient, LAMPS)
p.bloom()

if __name__ == '__main__':
    room = p.rgba(W)
    town = city(K)
    if len(sys.argv) > 1:
        from PIL import Image
        base = Image.new('RGB', (W, H), (24, 24, 32))
        base.paste(Image.fromarray(town.rgba(CW)[..., :3]), (CX, CY))
        im = Image.fromarray(room)
        base.paste(im, (0, 0), im)
        base.save(sys.argv[1])
    else:
        save(OUT / 'night-room.webp', room, 84)
        save(OUT / 'night-city.webp', town.rgba(CW * 3 // 2), 84)
        (OUT.parents[1] / 'src/components/room/life.json').write_text(json.dumps(life(town), separators=(',', ':')) + '\n')
