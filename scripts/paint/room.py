"""
첫 화면의 밤 작업실. 헤드셋을 쓰고 코딩하는 뒷모습과, 모니터 위에 올라앉은 고양이가 있는 방입니다.
사람은 밤 언덕(hill.py)에 앉은 그 사람이라 머리, 회색 헤드셋, 노란 목도리를 그 코드로 그대로 칠합니다.
움직이는 부위는 따로 뽑아 src/components/room 이 관절을 따라 휘고 스프링으로 움직입니다. 모니터 속 화면은 코드가 직접 그립니다.

쓰는 법: python3 scripts/paint/room.py            public/home/room.webp, room-parts.webp 와 src/components/room/atlas.json 을 만듭니다.
        python3 scripts/paint/room.py bg|parts    둘 중 하나만 만듭니다.
        python3 scripts/paint/room.py bg|parts 미리보기.png   파일을 바꾸지 않고 봅니다.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

import hill
import scenes as sc
from hill import c, spline

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/home'
W, H = 2400, 1350

# scenes.py 의 붓질을 이 방 크기로 씁니다.
sc.W, sc.H = W, H
sc.Y, sc.X = np.mgrid[0:H, 0:W].astype(np.float32)
X, Y = sc.X, sc.Y
mix, poly, glow, ramp, noise = sc.mix, sc.poly, sc.glow, sc.ramp, sc.noise

# 모니터 화면의 네 귀(왼쪽 위, 오른쪽 위, 왼쪽 아래). 평행사변형이라 화면 코드가 그대로 비스듬히 눕습니다. src/components/room/screens.ts 와 같은 값입니다.
SCREENS = {
    'left': ((900, 548), (1142, 516), (900, 846)),
    'main': ((1186, 452), (1826, 452), (1186, 826)),
    'right': ((1868, 516), (2142, 546), (1868, 822)),
}


def quad(name, grow=0.0):
    a, b, d = (np.array(p, float) for p in SCREENS[name])
    e = b + d - a
    m = (a + b + d + e) / 4
    return [tuple(p + np.sign(p - m) * grow) for p in (a, b, e, d)]


def line(pts, w, blur=0.0):
    m = np.zeros((H, W), np.float32)
    q = np.asarray(spline(pts)) if len(pts) > 2 else np.asarray(pts, float)
    cv2.polylines(m, [np.round(q * 16).astype(np.int32)], False, 1.0, w, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m


def rect(x0, y0, x1, y1, blur=0.8, lean=0.0):
    return poly([(x0 + lean, y0), (x1 + lean, y0), (x1, y1), (x0, y1)], blur)


def books(im, x, x1, y, r, top=92, glow_=1.0):
    """책장 한 줄. 색연필 여덟 색을 눌러 쓴 책등입니다."""
    tones = ['#6c4a3a', '#8a5a3c', '#34506e', '#3f6a68', '#7a4350', '#b08a4c', '#4c4468', '#8c8674', '#2c3c56']
    while x < x1 - 12:
        w, h = r.uniform(13, 30), r.uniform(top * 0.66, top)
        lean = r.uniform(8, 20) if r.random() < 0.12 else 0
        k = r.uniform(0.55, 1) * glow_
        im = mix(im, c(tones[r.integers(len(tones))]) * k, rect(x, y - h, x + w, y, 0.7, lean))
        im = mix(im, c('#e8d8b4') * k, rect(x + 3, y - h * 0.8, x + w - 3, y - h * 0.74, 0.6, lean) * 0.6)
        im = mix(im, c('#0b0f1a'), rect(x + w - 2, y - h, x + w, y, 0.6, lean) * 0.7)
        x += w + 1 + lean
    return im


def along(im, base, sigma=5):
    """붓이 윤곽을 가로지르지 않고 따라가게 합니다. 모서리가 뚜렷한 자리일수록 윤곽의 방향을, 고른 자리에서는 base 를 씁니다."""
    g = cv2.GaussianBlur(np.float32(np.clip(im, 0, 255)).mean(2), (0, 0), 1.4)
    gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)
    xx, yy, xy = (cv2.GaussianBlur(v, (0, 0), sigma) for v in (gx * gx, gy * gy, gx * gy))
    way = 0.5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2
    k = np.clip((np.sqrt(xx + yy) - 6) / 14, 0, 1)
    # 붓은 앞뒤가 같으므로 두 배 각으로 섞습니다.
    return 0.5 * np.arctan2(np.sin(2 * way) * k + np.sin(2 * base) * (1 - k), np.cos(2 * way) * k + np.cos(2 * base) * (1 - k))


def background():
    r = np.random.default_rng(11)
    # 벽. 모니터 빛이 번지는 가운데는 푸르고, 스탠드가 있는 오른쪽은 따뜻합니다.
    im = ramp(X / W, (0, '#0b1120'), (0.3, '#111c33'), (0.62, '#1a2c4c'), (1, '#2a2536'))
    im = mix(im, c('#27416c'), np.clip(noise(260, 3, 4, 1.6) - 0.46, 0, 1) * 1.2)
    im = mix(im, c('#4f86c4'), glow(1506, 610, 560) * 0.62)
    im = mix(im, c('#6f5fa8'), glow(1000, 330, 420) * 0.22)
    im = mix(im, c('#c97a48'), glow(2290, 520, 430) * 0.62)
    im = mix(im, c('#090d18'), np.clip((230 - Y) / 300, 0, 1) * 0.62)

    # 창. 언덕의 하늘과 같은 밤이고, 멀리 도시 불빛이 깔립니다.
    x0, y0, x1, y1 = 176, 118, 640, 610
    t = (Y - y0) / (y1 - y0)
    sky = ramp(t, (0, '#0c1830'), (0.45, '#1c3c62'), (0.78, '#4c6f92'), (1, '#c98a62'))
    sky = mix(sky, c('#7d9cc0'), np.clip(noise(120, 21, 4, 2.4) - 0.5, 0, 1) * 1.6)
    for lay, col in ((0, '#2a4462'), (1, '#13243c')):
        x = x0
        while x < x1:
            w, h = r.uniform(24, 58), r.uniform(40, 128 - lay * 34)
            y = y1 - h + lay * 6
            sky = mix(sky, c(col), rect(x, y, x + w, y1, 0.6))
            for _ in range(int(w * h / 420)):
                u, v = r.uniform(x + 4, x + w - 7), r.uniform(y + 6, y1 - 26)
                sky = mix(sky, c('#ffd58a'), rect(u, v, u + 4, v + 6, 0.5) * r.uniform(0.35, 1))
            x += w
    m = rect(x0, y0, x1, y1, 1)
    im = mix(im, c('#0a1020'), rect(x0 - 22, y0 - 22, x1 + 22, y1 + 22, 1.4))
    im = im * (1 - m[..., None]) + sky * m[..., None]
    for q in (rect(400, 452, 412, y1), rect(x0, 440, x1, 454)):  # 위 칸은 넓게 비워 별자리를 띄웁니다
        im = mix(im, c('#0d1526'), q)
    im = mix(im, c('#6d8db4'), (rect(412, 454, 415, y1) + rect(x0, 454, x1, 457)) * 0.45)
    im = mix(im, c('#101a2e'), rect(130, 612, 690, 640, 1))
    im = mix(im, c('#5f7fa8'), rect(130, 612, 690, 616, 1) * 0.6)
    for side in (0, 1):  # 커튼
        a = [(96, 60), (226, 60), (214, 330), (170, 560), (150, 700), (92, 700)] if not side else [(612, 60), (730, 60), (736, 420), (728, 700), (662, 700), (640, 470)]
        cur = poly(a, 3)
        im = mix(im, c('#1b2440'), cur * 0.96)
        im = mix(im, c('#46609a'), cur * np.clip(np.sin(X / 10.5 + np.sin(Y / 160) * 1.4), 0, 1) ** 3 * 0.42)
    im = mix(im, c('#0a0f1c'), rect(70, 50, 752, 62, 1))
    # 창가의 선인장 둘과 책 몇 권
    for x, h, w in ((250, 74, 30), (330, 44, 26)):
        im = mix(im, c('#6b3f30'), poly([(x - 26, 566), (x + 26, 566), (x + 19, 612), (x - 19, 612)], 1))
        im = mix(im, c('#1d3f3a'), glow(x, 566 - h * 0.45, h * 0.62, 5) * (np.abs(X - x) < w))
    im = mix(im, c('#4f8a76'), line([(258, 508), (262, 540), (260, 562)], 3, 1) * 0.7)

    # 벽에 붙인 종이. 게임을 그린 연습장, 화면 스케치, 메모입니다.
    notes = [(778, 150, 128, 168, -4, '#c9c0a6'), (930, 116, 150, 112, 3, '#aeb6c4'), (944, 254, 118, 142, -2, '#d0c5a4'), (792, 342, 124, 96, 4, '#9fb0c8'), (1100, 150, 96, 128, 5, '#c6b690'), (1096, 318, 70, 70, -6, '#d8ad5a'), (1172, 300, 62, 62, 4, '#b98a96'),
             (1650, 92, 148, 196, -3, '#a9b6c8'), (1826, 120, 88, 112, 4, '#cdbf9a')]
    for i, (x, y, w, h, deg, col) in enumerate(notes):
        a = np.deg2rad(deg)
        rot = lambda u, v: (x + w / 2 + (u - 0.5) * w * np.cos(a) - (v - 0.5) * h * np.sin(a), y + h / 2 + (u - 0.5) * w * np.sin(a) + (v - 0.5) * h * np.cos(a))
        box = [rot(0, 0), rot(1, 0), rot(1, 1), rot(0, 1)]
        im = mix(im, c('#060a14'), poly([(p + 7, q + 9) for p, q in box], 5) * 0.6)
        im = mix(im, c(col) * 0.62, poly(box, 0.9))
        im = mix(im, c('#dfe9f7'), poly(box, 0.9) * glow(1506, 560, 520) * 0.3)
        ink = c('#1a2338')
        if i == 0:  # 땅을 달리는 작은 공룡 게임
            im = mix(im, ink, line([rot(0.1, 0.72), rot(0.5, 0.73), rot(0.92, 0.71)], 3) * 0.8)
            im = mix(im, ink, poly([rot(*q) for q in ((0.2, 0.7), (0.2, 0.5), (0.3, 0.46), (0.32, 0.34), (0.48, 0.34), (0.48, 0.45), (0.4, 0.47), (0.42, 0.7), (0.36, 0.7), (0.35, 0.6), (0.28, 0.6), (0.27, 0.7))], 0.8) * 0.85)
            im = mix(im, ink, line([rot(0.74, 0.7), rot(0.74, 0.55)], 6) * 0.8)
            for k in range(2):
                im = mix(im, ink, line([rot(0.12, 0.12 + k * 0.08), rot(0.6 - k * 0.2, 0.12 + k * 0.08)], 3) * 0.6)
        elif i in (1, 7):  # 화면 스케치
            for u in ((0.1, 0.14, 0.9, 0.3), (0.1, 0.4, 0.44, 0.84), (0.54, 0.4, 0.9, 0.58), (0.54, 0.68, 0.9, 0.84)):
                p = [rot(u[0], u[1]), rot(u[2], u[1]), rot(u[2], u[3]), rot(u[0], u[3]), rot(u[0], u[1])]
                for q0, q1 in zip(p, p[1:]):
                    im = mix(im, ink, line([q0, q1], 3) * 0.7)
        elif i in (2, 3, 4, 8):
            for k in range(int(h / 17) - 1):
                im = mix(im, ink, line([rot(0.12, 0.14 + k * 15 / h), rot(r.uniform(0.5, 0.9), 0.14 + k * 15 / h)], 3) * 0.55)
        im = mix(im, c('#c7ab6c'), poly([rot(0.36, -0.05), rot(0.64, -0.03), rot(0.64, 0.05), rot(0.36, 0.04)], 0.8) * 0.75)

    # 오른쪽 위 책장
    for y in (236, 432):
        im = mix(im, c('#0b1120'), rect(1960, y - 128, 2400, y, 6) * 0.42)
        im = mix(im, c('#3a2a2a'), rect(1948, y, 2400, y + 17, 0.9))
        im = mix(im, c('#a86c46'), rect(1948, y, 2400, y + 4, 0.9) * 0.55)
        im = mix(im, c('#05080f'), rect(1960, y + 17, 2400, y + 44, 9) * 0.6)
    im = books(im, 1984, 2190, 236, r, 96, 0.8)
    im = books(im, 2290, 2400, 236, r, 100, 0.9)
    im = books(im, 2084, 2400, 432, r, 104, 1.05)
    im = mix(im, c('#c7995a'), glow(2240, 190, 32, 6))  # 작은 행성
    im = mix(im, c('#6b4a34'), glow(2254, 204, 26, 4) * 0.6)
    ring = np.abs(np.hypot((X - 2240) * 0.95 + (Y - 190) * 0.3, ((Y - 190) - (X - 2240) * 0.3) * 3.4) - 52)
    im = mix(im, c('#e8cf98'), np.clip(1.6 - ring / 3.4, 0, 1) * (1 - (glow(2240, 188, 31, 8) > 0.5) * (Y < 190 + (X - 2240) * 0.3)))
    im = mix(im, c('#3d2a26'), poly([(2002, 376), (2060, 376), (2052, 432), (2010, 432)], 1))  # 늘어진 화분
    for k in range(13):
        a = r.uniform(-1.4, 1.4)
        tip = (2031 + np.sin(a) * r.uniform(40, 74), 372 - np.cos(a) * r.uniform(10, 46) + abs(a) * 58)
        im = mix(im, c('#2c5a4a') * r.uniform(0.7, 1.3), line([(2031, 378), ((2031 + tip[0]) / 2, min(372, tip[1]) - 16), tip], int(r.uniform(5, 10)), 0.6))

    # 천장에서 늘어진 전선과 꼬마전구
    for pts, w in (([(740, 40), (1040, 92), (1400, 60), (1700, 86), (1960, 30)], 3), ([(1892, 0), (1938, 150), (1930, 330), (1900, 520)], 5), ([(2190, 440), (2208, 640), (2176, 868)], 6), ([(1160, 860), (1120, 900), (1060, 872)], 5)):
        im = mix(im, c('#060a12'), line(pts, w) * 0.8)
    q = np.asarray(spline([(740, 40), (1040, 92), (1400, 60), (1700, 86), (1960, 30)]))
    for i in np.linspace(3, len(q) - 4, 15).astype(int):
        x, y = q[i]
        im = mix(im, c('#ff9e5a'), glow(x, y + 11, 40) * 0.42)
        im = mix(im, c('#ffe9b8'), glow(x, y + 11, 7, 4))

    # 책상
    im = mix(im, c('#04070e'), rect(780, 846, 2400, 900, 16) * 0.75)
    top = poly([(842, 1006), (948, 866), (2400, 866), (2400, 1006)], 1)
    wood = ramp(X / W, (0.34, '#141a2a'), (0.5, '#26364f'), (0.63, '#3b5c86'), (0.76, '#33405a'), (1, '#7a4c36'))
    wood = mix(wood, c('#86b4e4'), glow(1506, 860, 300) * np.clip((980 - Y) / 110, 0, 1) * 0.7)
    wood = mix(wood, c('#ffb06a'), glow(2290, 900, 200) * 0.75)
    im = im * (1 - top[..., None]) + wood * top[..., None]
    im = mix(im, c('#151a28'), poly([(842, 1006), (2400, 1006), (2400, 1042), (846, 1042)], 1))
    im = mix(im, c('#7ea6d4'), rect(860, 1004, 2160, 1009, 1.2) * 0.45)
    im = mix(im, c('#e0935c'), rect(2100, 1004, 2400, 1009, 1.2) * 0.6)
    under = rect(846, 1042, 2400, 1350, 2)
    im = mix(im, c('#070b15'), under * 0.94)
    im = mix(im, c('#16233c'), under * np.clip(noise(200, 41) - 0.44, 0, 1) * 1.1)
    im = mix(im, c('#10182a'), rect(2010, 1058, 2360, 1350, 1.4))  # 서랍
    for y in (1150, 1250):
        im = mix(im, c('#05080f'), rect(2010, y, 2360, y + 5, 1))
    for y in (1098, 1200, 1300):
        im = mix(im, c('#8a6a4a'), rect(2150, y, 2220, y + 7, 1.2) * 0.8)
    for pts in ([(1040, 1042), (1016, 1150), (1090, 1260), (1060, 1350)], [(1230, 1042), (1250, 1140), (1180, 1240), (1210, 1350)], [(1880, 1042), (1862, 1160), (1920, 1270), (1900, 1350)]):
        im = mix(im, c('#1d2c48'), line(pts, 7))

    # 글이 놓이는 왼쪽 아래. 낮은 책장과 쌓인 책을 어둠에 묻어 둡니다.
    im = mix(im, c('#090e1a'), poly([(0, 700), (800, 700), (842, 1010), (842, 1350), (0, 1350)], 40) * 0.72)
    im = books(im, 60, 560, 1180, np.random.default_rng(5), 110, 0.34)
    im = mix(im, c('#141d30'), rect(40, 1180, 700, 1196, 1.4) * 0.8)
    im = mix(im, c('#0a1220'), np.clip((Y - 1210) / 60, 0, 1) * (X < 850) * 0.5)

    # 모니터 셋과 스피커
    for name, (sx, sw) in {'left': (1020, 70), 'main': (1506, 150), 'right': (2004, 80)}.items():
        im = mix(im, c('#090d16'), rect(sx - 14, 800, sx + 14, 884, 1))
        im = mix(im, c('#0d1320'), rect(sx - sw / 2, 876, sx + sw / 2, 890, 1.2))
        im = mix(im, c('#05070d'), poly(quad(name, 15), 1))
        im = mix(im, c('#48607e'), (poly(quad(name, 15), 1) - poly([(x, y + 3) for x, y in quad(name, 15)], 1)).clip(0, 1) * 0.8)
        im = mix(im, c('#15294a'), poly(quad(name), 0.8))
    x = 806
    im = mix(im, c('#0c111c'), rect(x, 690, x + 74, 880, 1.2))
    im = mix(im, c('#39506e'), rect(x + 71, 692, x + 74, 880, 1) * 0.8)
    for y, q in ((744, 18), (824, 29)):
        im = mix(im, c('#25344c'), glow(x + 37, y, q, 8))
        im = mix(im, c('#0a0e17'), glow(x + 37, y, q * 0.62, 6))

    # 책상 위의 것들
    kb = poly([(1252, 976), (1278, 908), (1734, 908), (1760, 976)], 1)
    im = mix(im, c('#04060c'), poly([(1248, 988), (1274, 914), (1740, 914), (1768, 988)], 5) * 0.7)
    im = mix(im, c('#222b3c'), kb)
    for row in range(4):
        y = 915 + row * 15
        n = 17
        for k in range(n):
            u0, u1 = k / n, (k + 0.84) / n
            a = 1278 - (y - 908) * 0.38 + 7
            b = 1734 + (y - 908) * 0.38 - 7
            lit = r.uniform(0.75, 1.15)
            im = mix(im, c('#8fa6c6' if (row, k) not in ((0, 0), (2, 16)) else '#d8a050') * 0.78 * lit, poly([(a + (b - a) * u0, y), (a + (b - a) * u1, y), (a + (b - a) * u1, y + 11.5), (a + (b - a) * u0, y + 11.5)], 0.6))
    im = mix(im, c('#162036'), poly([(1792, 988), (1806, 902), (1950, 902), (1968, 988)], 1) * 0.9)  # 마우스 판
    im = mix(im, c('#c6bda6') * 0.74, poly([(976, 968), (1004, 898), (1186, 894), (1184, 966)], 1))  # 펼친 연습장
    im = mix(im, c('#0c1220'), line([(1094, 896), (1086, 966)], 3) * 0.6)
    for k in range(4):
        im = mix(im, c('#1b2740'), line([(1010 - k * 4, 912 + k * 13), (1076 - k * 4, 911 + k * 13)], 2) * 0.6)
    im = mix(im, c('#1b2740'), line([(1112, 950), (1118, 924), (1134, 920), (1138, 936), (1160, 950)], 3) * 0.75)
    im = mix(im, c('#d8a24a'), line([(1146, 976), (1212, 934)], 7))
    im = mix(im, c('#e7cda0'), line([(1138, 981), (1146, 976)], 5))
    for k, (w, col) in enumerate(((176, '#33506e'), (158, '#8a4a44'), (168, '#c19a58'))):  # 쌓아 둔 책
        y = 932 - k * 21
        im = mix(im, c('#04060c'), rect(2198, y + 14, 2198 + w + 6, y + 24, 3) * 0.6)
        im = mix(im, c(col), rect(2200 + k * 5, y - 2, 2200 + k * 5 + w, y + 19, 0.9))
        im = mix(im, c('#e8d9b6'), rect(2200 + k * 5 + w - 8, y + 2, 2200 + k * 5 + w, y + 15, 0.8) * 0.75)

    # 스탠드. 빛은 코드가 켜고 끄므로 등만 그립니다.
    im = mix(im, c('#0c0f18'), rect(2300, 862, 2392, 880, 2))
    for pts, w in (([(2346, 868), (2376, 700)], 9), ([(2376, 700), (2286, 568)], 9)):
        im = mix(im, c('#1b2130'), line(pts, w))
        im = mix(im, c('#d9935a'), line([(x - 3, y) for x, y in pts], 2) * 0.6)
    im = mix(im, c('#a34e38'), poly([(2262, 552), (2316, 560), (2326, 640), (2216, 626)], 1.2))
    im = mix(im, c('#f0a878'), poly([(2262, 552), (2282, 555), (2256, 632), (2216, 626)], 4) * 0.6)
    im = mix(im, c('#fff0c4'), np.clip(1.5 - np.hypot((X - 2271 - (Y - 633) * 6 * 0.12) / 54, (Y - 634 - (X - 2271) * 0.125) / 9), 0, 0.5) * 2)

    vign = np.clip(np.hypot((X - 1500) / 1500, (Y - 640) / 940) - 0.62, 0, 1)
    im = mix(im, c('#050810'), vign * 0.9)

    prop = np.clip(poly([(740, 60), (2400, 60), (2400, 1050), (740, 1050)], 30) * 0.42 + poly([(150, 90), (670, 90), (670, 640), (150, 640)], 12) * 0.4, 0, 1)
    ang = np.where((Y > 866) & (Y < 1010) & (X > 860), 0.02, np.where((X > 80) & (X < 740) & (Y < 700), np.pi / 2, -0.35 + 1.1 * (noise(300, 7) - 0.5)))
    out = sc.paint(im, along(im, ang), 5, detail=prop, sizes=((44, 2000), (24, 9000), (12, 30000), (6, 76000), (3, 90000)), jitter=0.045)
    # 작은 물건은 붓결을 남긴 채 밑그림을 옅게 되살려 알아볼 수 있게 합니다.
    a = (prop * 0.5)[..., None]
    return np.clip(out * (1 - a) + np.clip(im, 0, 255) * a, 0, 255).astype(np.uint8)


# ── 움직이는 부위 ─────────────────────────────────────────────────────
COOL, WARM = c('#a8d2ff'), c('#ffbe86')
hill.RIM = '#b9d4f2'  # 별빛 대신 모니터 빛이 가장자리에 걸립니다
TEE = ('#04060b', '#10182a', '#2c3f5e')
SKIN = ('#30262f', '#92705f', '#e6bf9f')


def lights(im, cool=1.0, warm=0.6, width=5.0, up=0.55):
    """모니터 빛은 위와 양옆에서, 스탠드 빛은 오른쪽에서 윤곽을 따라 걸립니다. im 은 투명도가 미리 곱해진 그림입니다."""
    a = im[..., 3].astype(np.float32) / 255
    s = width * hill.K
    d = cv2.distanceTransform((a > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    b = cv2.GaussianBlur(a, (0, 0), s * 1.6)
    gx, gy = cv2.Sobel(b, cv2.CV_32F, 1, 0), cv2.Sobel(b, cv2.CV_32F, 0, 1)
    ln = np.hypot(gx, gy) + 1e-5
    nx, ny = -gx / ln, -gy / ln
    near = np.exp(-(d / s) ** 1.3) * (a > 0)
    grain = 0.55 + 0.9 * hill.noise(im.shape[1], im.shape[0], 9 * hill.K, 3, 5)
    k1 = near * np.clip(-ny * up + np.abs(nx) * 0.62 - np.clip(nx, 0, 1) * 0.3, 0, 1) * cool * grain
    k2 = near * np.clip(nx * 0.95 - ny * 0.1, 0, 1) * warm * grain
    rgb = im[..., :3].astype(np.float32)
    for k, col in ((k1, COOL), (k2, WARM)):
        k = np.clip(k, 0, 0.92)[..., None]
        rgb = rgb + (col * a[..., None] - rgb) * k
    return np.dstack([np.clip(rgb, 0, 255), im[..., 3]]).astype(np.uint8)


def blank(w=2400, h=1200):
    hill.W, hill.H = w, h
    return hill.Canvas()


def crop(im, box):
    x0, y0, x1, y1 = (int(round(v * hill.K)) for v in box)
    return im[y0:y1, x0:x1]


def head():
    """밤 언덕의 뒤통수와 헤드셋 그대로"""
    s = blank()
    hill.hair(s)
    hill.headset(s)
    return crop(lights(s.im, 0.85, 0.5, 4.5), (966, 306, 1202, 500))


def wrap():
    s = blank()
    hill.scarf(s)
    return crop(lights(s.im, 0.6, 0.45, 6), (972, 440, 1200, 604))


def tail_strip():
    """등 뒤로 늘어진 목도리 자락을 곧게 편 띠. 왼쪽이 매듭, 오른쪽이 술입니다."""
    s = blank(560, 160)
    ln = [(40, 80), (240, 80), (440, 80)]
    q = np.asarray(spline(ln))
    nr = np.array([0, 1.0]) * np.linspace(25, 32, len(q))[:, None]
    hill.fringe(s, (438, 80), (0, 31), (1, 0), 10, 46)
    hill.cloth(s, [*(q + nr), *(q - nr)[::-1]], 26, [([(40, 74), (160, 84), (300, 74), (430, 82)], 16, 3)], 41, lambda p: 0, 1500, smooth=False)
    hill.brushed(s, ln, (25, 32), (0.78, 0.88), 3)
    return crop(s.im, (30, 32, 500, 128))


def torso():
    """앉은 등. 어깨는 둥글게 떨어지고 허리로 갈수록 좁아집니다. 팔은 따로 그려 관절에서 움직입니다."""
    s = blank(700, 860)
    x0 = 350
    half = [(46, 60), (98, 74), (146, 98), (178, 138), (190, 196), (184, 280), (172, 370), (164, 460), (166, 560), (176, 660), (184, 760), (188, 830)]
    body = [(x0 - x, y) for x, y in half] + [(x0, 836)] + [(x0 + x, y) for x, y in half[::-1]]
    m = s.mask(body)
    z = hill.folds(s, [
        ([(x0 - 60, 110), (x0 - 40, 260), (x0 - 56, 430), (x0 - 40, 640)], 34, 6), ([(x0 + 62, 110), (x0 + 44, 260), (x0 + 58, 430), (x0 + 42, 640)], 34, 6),
        ([(x0, 90), (x0 + 4, 300), (x0 - 4, 560)], 24, -4),  # 등뼈를 따라 살짝 들어간 골
        ([(x0 - 168, 200), (x0 - 120, 250), (x0 - 80, 330)], 18, 5), ([(x0 + 168, 200), (x0 + 120, 250), (x0 + 80, 330)], 18, 5),
        ([(x0 - 150, 470), (x0 - 60, 500), (x0 + 60, 498), (x0 + 150, 466)], 20, 5), ([(x0 - 150, 560), (x0 - 40, 596), (x0 + 80, 590), (x0 + 156, 552)], 18, 4)])
    col, *_ = hill.solid(m, TEE, hill.RIM, 74, z, light=(0.1, -0.72, 0.5), rim_gain=0.25, seed=11)
    s.over(col, m)
    hill.dab(s, m, col, 9000, lambda p: np.pi / 2 + (p[0] - x0) / 620, (10, 30), (1, 3.2), 0.1)
    return crop(lights(s.im, 0.95, 0.55, 8), (140, 40, 560, 850))


def sleeve():
    """어깨에서 손목까지 곧게 편 소매. 왼쪽이 어깨이고 위쪽이 몸 바깥입니다."""
    s = blank(620, 200)
    n = 40
    x = np.linspace(50, 560, n)
    w = np.interp(x, [50, 130, 300, 430, 560], [66, 68, 56, 47, 36])
    m = s.mask([*zip(x, 100 - w), *zip(x[::-1], (100 + w)[::-1])], smooth=False)
    z = hill.folds(s, [([(90, 70), (190, 96), (280, 84)], 15, 5), ([(240, 130), (300, 96), (360, 72)], 16, 7), ([(280, 140), (330, 104), (396, 90)], 14, 6), ([(390, 126), (450, 104), (520, 108)], 13, 4), ([(80, 130), (170, 128), (240, 138)], 14, 4)])
    col, *_ = hill.solid(m, TEE, hill.RIM, 52, z, light=(0.0, -0.8, 0.45), rim_gain=0.5, seed=12)
    s.over(col, m)
    hill.dab(s, m, col, 4200, lambda p: 0, (10, 30), (1, 3), 0.1)
    k = np.exp(-((np.arange(s.h)[:, None] / hill.K - (100 - np.interp(np.arange(s.w)[None] / hill.K, x, w))) / 7) ** 2)[..., None] * (s.im[..., 3:] > 0)
    s.im[..., :3] = np.clip(s.im[..., :3] + (COOL - s.im[..., :3]) * k * 0.5 * (0.4 + hill.noise(s.w, s.h, 10 * hill.K, 3, 3)[..., None]), 0, 255)
    return crop(s.im, (50, 26, 560, 174))


def digit(s, pts, ws, seed):
    hill.limb(s, pts, ws, SKIN, hill.RIM, 420, seed, 0.7)


def hand(kind):
    """위 뒤에서 내려다본 왼손. 손목이 아래, 손가락이 위쪽입니다. 오른손은 뒤집어 씁니다."""
    s = blank(220, 240)
    hill.rng = np.random.default_rng(8)
    if kind == 'mouse':  # 마우스를 감싼 손
        m = s.mask([(74, 66), (84, 40), (110, 30), (136, 40), (146, 68), (144, 116), (76, 116)])
        col, *_ = hill.solid(m, ('#1c2230', '#5b677c', '#c3cedd'), hill.RIM, 34, seed=4)
        s.over(col, m)
    palm = [(70, 206), (62, 160), (64, 120), (82, 98), (112, 92), (140, 100), (152, 128), (148, 166), (138, 206)]
    if kind == 'fist':
        palm = [(74, 206), (58, 160), (56, 112), (74, 78), (112, 66), (148, 80), (160, 116), (154, 164), (138, 206)]
    m = s.mask(palm)
    z = hill.folds(s, [([(84 + k * 18, 104 + abs(k - 1.4) * 4), (92 + k * 11, 150)], 7, 3.4) for k in range(4)])
    col, *_ = hill.solid(m, SKIN, hill.RIM, 34, z, light=(0.1, -0.75, 0.5), rim_gain=0.5, seed=6)
    if kind == 'mouse':
        for i, (x, y) in enumerate(((78, 70), (96, 54), (116, 50), (136, 64))):
            digit(s, [(84 + i * 17, 116), (x + 1, (y + 116) / 2), (x, y)], (10.5, 10, 8), 60 + i)
    if kind == 'fist':
        for i in range(4):
            digit(s, [(76 + i * 20, 96 - (i in (1, 2)) * 6), (76 + i * 20, 74 - (i in (1, 2)) * 6)], (12, 11.5), 70 + i)
    digit(s, [(76, 176), (58, 150), (56 if kind != 'fist' else 70, 122)] if kind != 'mouse' else [(76, 178), (60, 146), (66, 112)], (13, 11, 8.5), 50)
    s.over(col, m)
    hill.dab(s, m, col, 900, lambda p: np.pi / 2 + (p[0] - 110) / 90, (6, 16), (1, 2.6), 0.06)
    return crop(lights(s.im, 0.5, 0.35, 3), (40, 20, 180, 214))


def finger():
    s = blank(80, 140)
    digit(s, [(40, 112), (40, 70), (40, 30)], (11.5, 11, 8.6), 81)
    nail = s.mask([(35, 36), (36, 27), (40, 24), (44, 27), (45, 36), (40, 40)])
    s.over(np.broadcast_to(c('#e8cdb8'), (s.h, s.w, 3)), nail // 2)
    return crop(lights(s.im, 0.45, 0.25, 2.6), (22, 14, 58, 126))


def chair():
    """그물 등받이 의자"""
    s = blank(560, 480)
    m = s.mask([(120, 60), (200, 34), (280, 28), (360, 34), (440, 60), (464, 150), (468, 280), (452, 400), (420, 450), (280, 462), (140, 450), (108, 400), (92, 280), (96, 150)])
    inner = cv2.erode(m, np.ones((int(30 * hill.K),) * 2, np.uint8))
    col, *_ = hill.solid(m, ('#05070c', '#161c2a', '#3a4860'), hill.RIM, 22, seed=14, light=(0, -0.8, 0.4))
    s.over(col, m)
    yy, xx = np.mgrid[0:s.h, 0:s.w] / hill.K
    mesh = c('#0a0e18') + (c('#26324a') - c('#0a0e18')) * (np.clip(np.sin(xx * 0.7) * np.sin(yy * 0.7) * 2, 0, 1) * 0.6 + 0.35 * hill.noise(s.w, s.h, 60, 3, 8))[..., None]
    s.over(mesh, inner)
    hill.dab(s, inner, mesh, 1400, lambda p: np.pi / 2, (8, 20), (1, 2.2), 0.14)
    hill.dab(s, cv2.subtract(m, inner), col, 2200, lambda p: np.arctan2(p[1] - 240, p[0] - 280) + np.pi / 2, (8, 22), (1, 3), 0.1)
    return crop(lights(s.im, 0.7, 0.45, 4), (80, 20, 480, 470))


def fur_ball(s, m, seed, n, ln, ang, order, radius):
    grey = ('#141b28', '#5f6b7c', '#dfe8f2')
    col, *_ = hill.solid(m, grey, hill.RIM, radius, seed=seed, rim_gain=0.8, light=(0.1, -0.7, 0.5))
    s.over(np.broadcast_to(c('#12161f'), (s.h, s.w, 3)), m)
    hill.fur(s, m, col, ang, n, ln, 2.2, order, tint=hill.coal, curl=0.26, spread=0.2)


def cat_body():
    """모니터 위에 앞발을 모으고 엎드린 몸"""
    s = blank(420, 300)
    m = s.mask([(70, 250), (62, 190), (92, 140), (150, 112), (222, 108), (290, 122), (334, 162), (346, 214), (336, 252), (210, 262)])
    fur_ball(s, m, 31, 5600, 24, lambda p: np.pi / 2 + (p[0] - 205) / 240, lambda p: -p[1], 78)
    for x in (150, 214):  # 모은 앞발
        q = s.mask([(x - 26, 246), (x - 24, 222), (x, 212), (x + 24, 222), (x + 26, 246), (x, 254)])
        fur_ball(s, q, 35 + x, 520, 13, lambda p: np.pi / 2, lambda p: -p[1], 20)
        for d in (-7, 6):
            s.stroke([(x + d, 238), (x + d, 250)], 2, (c('#05070c'), c('#05070c')), taper=5)
    return crop(lights(s.im, 0.7, 0.4, 5), (44, 92, 364, 274))


def cat_head():
    """앞을 보는 얼굴. 눈은 따로 그려 움직입니다."""
    s = blank(320, 340)
    x0 = 160
    for k in (-1, 1):
        tip, a, b = (x0 + k * 88, 34), (x0 + k * 82, 196), (x0 + k * 14, 128)
        mid = np.array([x0 + k * 50, 190.0])
        e = s.mask([a, (x0 + k * 96, 112), tip, (x0 + k * 46, 84), b, (mid[0], 206)])
        fur_ball(s, e, 33, 1500, 16, lambda p, t=tip, q=mid: np.arctan2(t[1] - q[1], t[0] - q[0]), lambda p: p[1], 30)
        q = s.mask([(x0 + k * 72, 168), (x0 + k * 84, 112), (x0 + k * 82, 62), (x0 + k * 56, 98), (x0 + k * 34, 140)])
        col = np.broadcast_to(c('#8a6478'), (s.h, s.w, 3))
        s.over(col, (q * 0.92).astype(np.uint8))
        hill.dab(s, q, np.array(col, float), 260, lambda p, t=tip, q=mid: np.arctan2(t[1] - q[1], t[0] - q[0]), (8, 20), (1.2, 3), 0.16)
    m = s.mask([(x0 - 92, 204), (x0 - 84, 158), (x0 - 48, 126), (x0, 118), (x0 + 48, 126), (x0 + 84, 158), (x0 + 92, 204), (x0 + 74, 250), (x0 + 34, 278), (x0, 284), (x0 - 34, 278), (x0 - 74, 250)])
    fur_ball(s, m, 32, 5200, 17, lambda p: np.arctan2(p[1] - 196, (p[0] - x0) * 0.9), lambda p: -np.hypot(p[0] - x0, p[1] - 196), 66)
    nose = s.mask([(x0 - 7, 226), (x0 + 7, 226), (x0, 235)])
    s.over(np.broadcast_to(c('#c98774'), (s.h, s.w, 3)), nose)
    for k in (-1, 1):
        s.stroke(spline([(x0, 235), (x0 + k * 5, 243), (x0 + k * 14, 242)]), 1.8, (c('#5d6b82'), c('#5d6b82')), taper=5)
        for j in range(3):
            s.stroke(hill.bend(np.array([x0 + k * 40, 232.0 + j * 7]), (0 if k > 0 else np.pi) + k * (-0.1 + j * 0.13), 58, k * 0.2, 7), 1.5, (c('#9fb4cf'), c('#c8d8ea')))
    im = lights(s.im, 0.75, 0.4, 5)
    return crop(im, (38, 22, 282, 296))


def cat_scarf():
    s = blank(260, 120)
    band = [(40, 40), (86, 60), (130, 66), (174, 60), (220, 40)]
    q = np.asarray(spline(band))
    hill.cloth(s, [*(q + (0, -17)), *(q + (0, 19))[::-1]], 18, [], 44, lambda p: 0, 500, smooth=False)
    hill.brushed(s, band, (15, 18, 18, 18, 15), seed=7)
    return crop(s.im, (30, 14, 230, 96))


def cat_tail():
    s = blank(460, 110)
    hill.tail(s, [(40, 55), (220, 55), (400, 55)])
    return crop(s.im, (24, 5, 440, 105))


def eye():
    s = blank(80, 90)
    m = s.mask([(16, 46), (22, 22), (40, 12), (58, 22), (64, 46), (56, 68), (40, 76), (24, 68)])
    yy = np.mgrid[0:s.h, 0:s.w][0] / hill.K
    col = c('#f7f3e4') - (c('#f7f3e4') - c('#a9bfd8')) * np.clip((40 - yy) / 34, 0, 1)[..., None] * 0.6
    s.over(col, m)
    hill.dab(s, m, col, 160, lambda p: np.pi / 2, (5, 12), (1, 2.6), 0.04)
    return crop(s.im, (12, 8, 68, 80))


def mouse_():
    s = blank(120, 130)
    m = s.mask([(26, 66), (34, 30), (60, 18), (86, 30), (94, 66), (88, 104), (60, 114), (32, 104)])
    col, *_ = hill.solid(m, ('#1c2230', '#5b677c', '#c3cedd'), hill.RIM, 34, seed=4)
    s.over(col, m)
    hill.dab(s, m, col, 500, lambda p: np.pi / 2, (5, 14), (1, 2.6), 0.05)
    return crop(s.im, (20, 12, 100, 120))


def mug():
    s = blank(160, 150)
    for a in np.linspace(-1.3, 1.3, 30):
        s.stroke([(104 + 24 * np.cos(a), 76 + 25 * np.sin(a)), (104 + 24 * np.cos(a + 0.1), 76 + 25 * np.sin(a + 0.1))], 9, (c('#8a5230'), c('#c98652')), taper=9, root=1)
    m = s.mask([(34, 30), (106, 30), (104, 118), (92, 126), (48, 126), (36, 118)], smooth=False)
    col, *_ = hill.solid(m, ('#3a2018', '#a3683c', '#eeb27a'), hill.RIM, 40, seed=4, light=(0.6, -0.5, 0.5))
    s.over(col, m)
    hill.dab(s, m, col, 700, lambda p: np.pi / 2, (6, 18), (1, 3), 0.06)
    top = np.zeros((s.h, s.w), np.uint8)
    cv2.ellipse(top, tuple(int(v * hill.K) for v in (70, 31)), tuple(int(v * hill.K) for v in (36, 8)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    s.over(np.broadcast_to(c('#d9a06a'), (s.h, s.w, 3)), top)
    cv2.ellipse(top := np.zeros((s.h, s.w), np.uint8), tuple(int(v * hill.K) for v in (70, 32)), tuple(int(v * hill.K) for v in (31, 5.6)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    s.over(np.broadcast_to(c('#26140f'), (s.h, s.w, 3)), top)
    return crop(s.im, (28, 18, 138, 132))


def shade(kind):
    """그늘과 빛 알갱이. 붓결 없이 부드러운 동그라미입니다."""
    n = 128
    yy, xx = (np.mgrid[0:n, 0:n] - n / 2 + 0.5) / (n / 2)
    a = np.clip(1 - np.hypot(xx, yy), 0, 1) ** 1.4
    return np.dstack([np.full((n, n, 3), 0.0) + (np.array([14, 8, 4]) if kind == 'dark' else np.array([190, 226, 255])) * a[..., None], a * 255]).astype(np.uint8)


# 이름: (그리는 함수, 화면 배율, 기준점(잘라 낸 그림 안의 비율), 띠인지)
SIZE = 1.25  # 언덕의 사람을 이 방 크기로 키우는 배율
PARTS = {
    'head': (head, SIZE, (118 / 236, 178 / 194)),
    'wrap': (wrap, SIZE, (112 / 228, 60 / 164)),
    'torso': (torso, 1.0, (0.5, 20 / 810)),
    'chair': (chair, 1.0, (0.5, 1.0)),
    'hand': (lambda: hand('type'), 0.72, (0.5, 1.0)),
    'hand-mouse': (lambda: hand('mouse'), 0.72, (0.5, 1.0)),
    'fist': (lambda: hand('fist'), 0.72, (0.5, 1.0)),
    'finger': (finger, 0.72, (0.5, 0.86)),
    'mouse': (mouse_, 0.62, (0.5, 0.5)),
    'mug': (mug, 0.82, (42 / 110, 1.0)),
    'cat-body': (cat_body, 0.84, (0.5, 1.0)),
    'cat-head': (cat_head, 0.76, (0.5, 0.86)),
    'cat-scarf': (cat_scarf, 0.8, (0.5, 0.5)),
    'eye': (eye, 0.56, (0.5, 0.5)),
    'dark': (lambda: shade('dark'), 1, (0.5, 0.5)),
    'light': (lambda: shade('light'), 1, (0.5, 0.5)),
}
STRIPS = {'sleeve': sleeve, 'scarf': tail_strip, 'tail': cat_tail}  # 점들을 따라 휘는 띠. 폭은 코드가 정합니다


def parts(view=None):
    """부위를 한 장에 모아 담고 자리를 적습니다. 사이트에서 쓰는 크기의 1.25배로 뽑아 또렷하게 둡니다."""
    dense = 1.25
    items = []
    for name, (draw, k, pivot) in PARTS.items():
        hill.rng = np.random.default_rng(sum(map(ord, name)))
        im = draw()
        f = 1.0 if name in ('dark', 'light') else dense * k / hill.K
        im = cv2.resize(im, None, fx=f, fy=f, interpolation=cv2.INTER_AREA) if f != 1 else im
        items.append((name, im, k, pivot))
    for name, draw in STRIPS.items():
        hill.rng = np.random.default_rng(sum(map(ord, name)))
        im = draw()
        items.append((name, cv2.resize(im, None, fx=dense / hill.K, fy=dense / hill.K, interpolation=cv2.INTER_AREA), None, None))
    items.sort(key=lambda v: -v[1].shape[0])
    size, gap = 1536, 6
    sheet = np.zeros((4096, size, 4), np.uint8)
    spots, x, y, row = {}, gap, gap, 0
    for name, im, k, pivot in items:
        h, w = im.shape[:2]
        if x + w + gap > size:
            x, y, row = gap, y + row + gap, 0
        sheet[y:y + h, x:x + w] = im
        spots[name] = (x, y, w, h, pivot)
        x += w + gap
        row = max(row, h)
    tall = y + row + gap
    sheet = sheet[:tall]
    atlas = {}
    for name, (x, y, w, h, pivot) in spots.items():
        a = {'uv': [round(x / size, 5), round(y / tall, 5), round(w / size, 5), round(h / tall, 5)]}
        if pivot:
            d = 1 if name in ('dark', 'light') else dense
            a['box'] = [round(-pivot[0] * w / d, 1), round(-pivot[1] * h / d, 1), round((1 - pivot[0]) * w / d, 1), round((1 - pivot[1]) * h / d, 1)]
        atlas[name] = a
    if view:
        g = np.zeros((tall, size, 3), np.float32) + c('#33507a')
        cv2.imwrite(view, np.clip(g * (1 - sheet[..., 3:] / 255.0) + sheet[..., :3], 0, 255).astype(np.uint8))
        return
    f = sheet.astype(np.float32)
    f[..., :3] = np.where(f[..., 3:] > 0, f[..., :3] * 255 / np.maximum(f[..., 3:], 1), 0)
    cv2.imwrite(str(OUT / 'room-parts.webp'), np.clip(f, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
    (ROOT / 'src/components/room/atlas.json').write_text('{\n' + ',\n'.join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in sorted(atlas.items())) + '\n}\n')


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    view = sys.argv[2] if len(sys.argv) > 2 else None
    if what in ('bg', 'all'):
        im = background()
        if view:
            cv2.imwrite(view, im)
        else:
            OUT.mkdir(exist_ok=True)
            cv2.imwrite(str(OUT / 'room.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 74])
    if what in ('parts', 'all'):
        parts(view)
