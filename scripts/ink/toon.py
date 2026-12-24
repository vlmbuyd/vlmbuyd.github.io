"""
소개 페이지와 시기별 일기 책의 이야기에 까는 무대. 표지와 같은 먹붓으로 장마다 한 곳씩 그립니다.
쓰는 법: python3 scripts/ink/toon.py [이름 ...] [--preview 폴더]
- 결과는 public/about/toon/set-이름.webp 이고, 색 없이 먹과 옅은 그늘, 옅은 빛만 있습니다. 벽색과 하늘색은 화면이 깔아서 장면의 기분에 따라 바뀝니다.
- 그림은 1664 x 1222 이고 낙서 칸 (-60, -430)부터 640 x 470 칸을 담습니다. 바닥(y = 0)은 1118 입니다(src/app/about/toon/set.ts).
"""
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

from brush import INK, PAPER, Sheet, spline
from puppet import ROOT

SIZE = (1664, 1222)
BASE = 1118
SETS = {}
FINE = 0.6  # 배경의 선은 인물의 선보다 가늘어야 뒤로 물러납니다


def save(im, path, quality=50, alpha=45):
    """투명도까지 눌러 담아야 가볍습니다."""
    Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA)).save(ROOT / path, quality=quality, alpha_quality=alpha, method=6)


def over(im, bg):
    a = im[..., 3:].astype(np.float32) / 255
    return (np.array(bg, np.float32) * (1 - a) + im[..., :3] * a).astype(np.uint8)


class Room(Sheet):
    """먹선에 그늘과 빛을 얹는 한 겹. veil 이 양수면 그늘, 음수면 빛입니다."""

    def __init__(self, size=(2400, 1350), seed=21):
        super().__init__((0, 0, *size), 1.0, seed)
        self.veil = np.zeros((self.h, self.w), np.float32)

    def wash(self, pts, v, smooth=False, add=False):
        m = np.zeros_like(self.ink)
        self._poly(m, spline([*pts, pts[0]]) if smooth else np.array(pts, float), 255)
        a = m.astype(np.float32) / 255
        self.veil = self.veil + a * v if add else self.veil * (1 - a) + a * v

    def solid(self, pts, v, w=5, smooth=False):
        """뒤에 있던 선을 가리고 그늘을 칠한 뒤 둘레를 긋습니다."""
        o = spline([*pts, pts[0]]) if smooth else np.array(pts, float)
        self._poly(self.ink, o, 0)
        self.wash(pts, v, smooth)
        if w:
            q = np.vstack([o, o[:1]])
            if smooth:
                self.line(q, w, taper=(0.02, 0.03), press=0.35, wobble=1.0)
            else:
                for a, b in zip(q, q[1:]):
                    self.line([a, b], w, taper=(0.03, 0.05), press=0.35, wobble=1.0)

    def rect(self, x0, y0, x1, y1, v, w=5, skew=0, tilt=0):
        c = np.array([(x0, y0), (x1, y0 + skew), (x1, y1 + skew), (x0, y1)], float)
        if tilt:
            m, a = c.mean(0), np.deg2rad(tilt)
            c = m + (c - m) @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        self.solid(c, v, w)
        return c

    def stroke(self, pts, w=4, **kw):
        self.line(pts, w, **{'taper': (0.1, 0.15), 'press': 0.35, 'wobble': 1.0, **kw})

    def out(self):
        soft = lambda m, g: np.clip((cv2.GaussianBlur(m, (0, 0), 2.4) - 0.5 + self.edge * 0.12) * g + 0.5, 0, 1)
        a = soft(self.ink.astype(np.float32) / 255, 3.2) * (cv2.GaussianBlur(self.ink, (0, 0), 2.4) > 8)
        a *= 1 - np.clip((self.grain - np.quantile(self.grain[::7, ::7], 0.92)) * 2.2, 0, 1) * 0.6
        brush = np.clip(1 - np.clip(self.streak(24) * 1.5, -0.4, 1) * 0.36, 0, 1.2)  # 그늘에도 마른 붓결이 돕니다
        v = cv2.GaussianBlur(self.veil, (0, 0), 1.6) * brush
        lit = (v < 0)[..., None]
        v = np.abs(v).clip(0, 0.96)
        alpha = a + (1 - a) * v
        ink_, light = np.array(INK[::-1], np.float32) * 0.6, np.array(PAPER[::-1], np.float32)
        body = np.where(lit, light, ink_)
        rgb = (ink_ * a[..., None] + body * ((1 - a) * v)[..., None]) / np.maximum(alpha, 1e-3)[..., None]
        size = (self.w // self.ss, self.h // self.ss)
        im = np.dstack([rgb * alpha[..., None], alpha * 255])
        im = cv2.resize(im, size, interpolation=cv2.INTER_AREA)
        im[..., :3] /= np.maximum(im[..., 3:] / 255, 1e-3)
        return im.clip(0, 255).round().astype(np.uint8)


def books(s, x0, x1, y, tall, rng, lean=True):
    """선반 위의 책들"""
    x = x0
    while x < x1 - 14:
        w, h = rng.uniform(15, 34), tall * rng.uniform(0.62, 1)
        if x + w > x1:
            break
        if lean and rng.random() < 0.1 and x + w + 34 < x1:
            s.solid([(x + 26, y - h), (x + 26 + w * 0.9, y - h + 8), (x + w, y), (x, y)], rng.uniform(0.3, 0.62), 4)
            x += w + 28
            continue
        s.rect(x, y - h, x + w, y, rng.choice([0.2, 0.36, 0.52, 0.7, -0.14]), 4)
        for d in (0.16, 0.8):
            if rng.random() < 0.7:
                s.stroke([(x + 4, y - h * d), (x + w - 4, y - h * d)], 2.4)
        x += w + 1


def sheet(s, x, y, w, h, tilt, rng, v=-0.2, lines=5):
    """벽에 붙인 종이"""
    c = s.rect(x, y, x + w, y + h, v, 3.8, tilt=tilt)
    for i in range(lines):
        f = (i + 1) / (lines + 1)
        a, b = c[0] + (c[3] - c[0]) * f, c[1] + (c[2] - c[1]) * f
        s.stroke([a + (b - a) * 0.14, a + (b - a) * rng.uniform(0.5, 0.86)], 2.2)
    m = (c[0] + c[1]) / 2
    s.solid(m + np.array([(-13, -9), (13, -7), (12, 6), (-13, 5)]), -0.4, 0)


class Wall(Room):
    def line(self, pts, width=4, *a, **kw):
        super().line(pts, width * FINE, *a, **kw)

    def streak(self, *a, **kw):
        return super().streak(*a, **kw) * 0.42  # 벽과 하늘은 고르게 칠합니다




def scene(f):
    SETS[f.__name__] = f
    return f


def oval(x, y, a, b=None, n=36, start=0.0, end=2 * np.pi):
    b = a if b is None else b
    return [(x + a * np.cos(t), y + b * np.sin(t)) for t in np.linspace(start, end, n)]


def planks(s, r, dark=0.34, n=14, x0=832):
    s.wash([(0, BASE - 60), (SIZE[0], BASE - 60), (SIZE[0], SIZE[1]), (0, SIZE[1])], dark)
    s.rect(-20, BASE - 82, SIZE[0] + 20, BASE - 60, 0.2, 5)
    for i in range(-n // 2, n // 2 + 1):
        x = x0 + i * 170
        s.stroke([(x0 + (x - x0) * 0.86, BASE - 56), (x0 + (x - x0) * 1.32, SIZE[1])], 2.6)
    for _ in range(18):
        x, y = r.uniform(0, 1560), r.uniform(BASE - 36, SIZE[1] - 14)
        s.stroke([(x, y), (x + r.uniform(40, 120), y + 2)], 2)


def bricks(s, r, n=60, top=60, low=BASE - 120):
    for _ in range(n):
        i, j = r.integers(0, 19), r.integers(1, 19)
        x, y = i * 92 + (j % 2) * 46, j * 56
        if not top < y < low:
            continue
        w = r.uniform(30, 80)
        s.stroke([(x, y), (x + w, y + r.uniform(-2, 2))], 2.4)
        if r.random() < 0.6:
            s.stroke([(x, y), (x + r.uniform(-1, 1), y + r.uniform(24, 46))], 2.2)


def stars(s, r, n, box, v=-0.85):
    for _ in range(n):
        x, y, q = r.uniform(box[0], box[2]), r.uniform(box[1], box[3]), r.uniform(1.6, 5)
        s.wash(oval(x, y, q, n=9), v)


def bush(s, r, x, y, w, h, v, leaves=26, line=4):
    """몽글몽글한 나뭇잎 덩이"""
    n = max(7, int(w / 26))
    pts = [(x + w / 2 * np.cos(a) * r.uniform(0.86, 1.1), y - h / 2 + h / 2 * np.sin(a) * r.uniform(0.84, 1.12)) for a in np.linspace(0, 2 * np.pi, n * 2)[:-1]]
    s.solid(pts, v, line, smooth=True)
    for _ in range(leaves):
        a, q = r.uniform(0, 6.28), r.uniform(0.1, 0.86)
        lx, ly = x + w / 2 * q * np.cos(a), y - h / 2 + h / 2 * q * np.sin(a)
        s.stroke([(lx - 9, ly + 4), (lx, ly - 5), (lx + 10, ly + 3)], 3, taper=(0.3, 0.4))


@scene
def classroom(s, r):
    """오후 햇살이 드는 빈 교실"""
    bricks(s, r, 26)
    # 칠판
    s.rect(120, 210, 760, 560, 0.3, 7)
    s.rect(142, 232, 738, 538, 0.62, 5)
    s.rect(110, 556, 770, 576, 0.2, 5)
    for x in (220, 260, 640):
        s.rect(x, 545, x + 30, 556, -0.7, 3)
    for y, w in ((290, 260), (332, 190), (374, 300)):
        s.wash([(180, y), (180 + w, y - 3), (180 + w, y + 5), (180, y + 7)], -0.42)
    s.wash(oval(610, 350, 54), -0.4)
    s.wash(oval(610, 350, 46), 0.62)
    s.wash([(584, 334), (592, 334), (592, 344), (584, 344)], -0.5)
    s.wash([(624, 334), (632, 334), (632, 344), (624, 344)], -0.5)
    s.wash([(586, 366), (634, 366), (626, 376), (594, 376)], -0.45)
    # 시계와 태극 무늬 대신 급훈 액자
    s.rect(380, 96, 520, 176, 0.24, 5)
    s.stroke([(410, 138), (490, 136)], 5)
    s.solid(oval(860, 170, 52), 0.5, 6, smooth=True)
    s.solid(oval(860, 170, 40), -0.3, 3.6, smooth=True)
    s.stroke([(860, 170), (860, 142)], 5, taper=(0, 0.2))
    s.stroke([(860, 170), (884, 180)], 4, taper=(0, 0.2))
    # 큰 창
    s.rect(980, 120, 1640, 700, 0.3, 7)
    s.rect(1004, 144, 1616, 676, -0.5, 6)
    bush(s, r, 1130, 690, 250, 190, 0.2, 20)
    bush(s, r, 1500, 690, 260, 240, 0.26, 24)
    s.rect(1300, 144, 1318, 676, 0.3, 5)
    s.rect(1004, 380, 1616, 394, 0.3, 5)
    s.rect(956, 696, 1660, 722, 0.2, 6)
    s.solid([(1080, 640), (1140, 640), (1130, 696), (1090, 696)], 0.5, 5)
    for a in np.linspace(-1, 1, 5):
        s.stroke([(1110, 640), (1110 + 20 * a, 606), (1110 + 54 * a, 580 + 14 * abs(a))], 8, taper=(0.05, 0.6))
    planks(s, r, 0.3)
    # 벽 쪽으로 밀어 둔 책상과 걸상
    for x in (150, 400, 700, 1330):
        s.rect(x, 860, x + 176, 882, 0.36, 5)
        s.rect(x + 12, 882, x + 164, 916, 0.5, 4)
        for q in (14, 158):
            s.stroke([(x + q, 916), (x + q - 2, 1066)], 7, taper=(0, 0))
        s.stroke([(x + 14, 1020), (x + 158, 1020)], 4, taper=(0, 0))
    sheet(s, 730, 640, 70, 90, 4, r, lines=4)
    sheet(s, 830, 620, 80, 104, -4, r, lines=5)
    # 바닥에 드는 햇살
    for a in (0, 1):
        x = 700 + a * 330
        s.wash([(x, BASE - 56), (x + 260, BASE - 56), (x + 120, SIZE[1]), (x - 190, SIZE[1])], -0.3)


@scene
def dorm(s, r):
    """불이 하나씩 꺼지는 기숙사. 창의 불빛은 화면이 켜고 끕니다."""
    stars(s, r, 60, (0, 0, 1664, 420))
    s.wash(oval(250, 190, 54), -0.8)
    s.wash(oval(274, 176, 48), 0.0)
    for x, y, w in ((120, 330, 300), (1180, 120, 380), (620, 90, 220)):
        s.stroke([(x, y), (x + w * 0.4, y - 12), (x + w, y)], 5, taper=(0.4, 0.5))
        s.stroke([(x + 40, y + 16), (x + w * 0.8, y + 14)], 3.4, taper=(0.4, 0.5))
    # 건물: 다섯 층, 여덟 칸
    s.rect(420, 250, 1500, BASE - 40, 0.62, 8)
    s.rect(396, 226, 1524, 262, 0.5, 7)
    s.rect(1290, 150, 1420, 226, 0.6, 6)
    s.stroke([(1355, 150), (1355, 80)], 5, taper=(0, 0))
    for j in range(5):
        for i in range(8):
            x, y = 470 + i * 128, 300 + j * 148
            s.rect(x, y, x + 78, y + 92, 0.84, 4.4)
            s.stroke([(x + 39, y), (x + 39, y + 92)], 3.4, taper=(0, 0))
            s.stroke([(x - 8, y + 96), (x + 88, y + 96)], 5, taper=(0, 0))
    for _ in range(40):
        x, y = r.uniform(430, 1440), r.uniform(280, 1040)
        s.stroke([(x, y), (x + r.uniform(16, 40), y)], 2.2)
    bush(s, r, 230, BASE, 330, 420, 0.72, 40, 5)
    s.stroke([(230, BASE), (228, 900)], 24, taper=(0, 0.3))
    bush(s, r, 1610, BASE + 10, 260, 260, 0.74, 26, 5)
    s.wash([(0, BASE - 30), (1664, BASE - 30), (1664, 1222), (0, 1222)], 0.62)
    s.stroke([(0, BASE - 30), (500, BASE - 34), (1100, BASE - 28), (1664, BASE - 32)], 6, taper=(0, 0))
    for _ in range(60):
        x, y = r.uniform(0, 1650), r.uniform(BASE, 1210)
        s.stroke([(x, y), (x + 4, y - r.uniform(10, 22))], 2.6, taper=(0, 0.6))


@scene
def laundry(s, r):
    """새벽의 세탁실"""
    for y in range(60, 1000, 74):
        for x in range(-40, 1700, 74):
            if r.random() < 0.34:
                s.stroke([(x, y), (x + 70, y)], 2)
            if r.random() < 0.34:
                s.stroke([(x, y), (x, y + 70)], 2)
    s.wash([(0, 690), (1664, 690), (1664, BASE - 60), (0, BASE - 60)], 0.16)
    # 높은 창
    s.rect(120, 130, 480, 350, 0.3, 7)
    s.rect(142, 152, 458, 328, 0.74, 5)
    s.wash(oval(380, 220, 26), -0.85)
    s.wash(oval(392, 212, 23), 0.74)
    stars(s, r, 9, (156, 166, 330, 310))
    s.rect(292, 152, 304, 328, 0.3, 4)
    # 선반
    s.rect(610, 390, 1010, 408, 0.5, 6)
    for x, w, h, v in ((640, 54, 92, 0.3), (712, 46, 70, -0.2), (776, 60, 108, 0.56), (856, 50, 84, 0.2), (924, 56, 60, -0.26)):
        s.rect(x, 390 - h, x + w, 390, v, 4.6)
        s.rect(x + w * 0.3, 390 - h - 14, x + w * 0.7, 390 - h, 0.6, 4)
        s.stroke([(x + 8, 390 - h * 0.4), (x + w - 8, 390 - h * 0.4)], 3)
    # 빨랫줄
    s.stroke([(560, 160), (820, 214), (1100, 150)], 3.4, taper=(0, 0))
    for x, y in ((650, 180), (760, 204), (900, 200)):
        s.solid([(x, y), (x + 74, y + 2), (x + 70, y + 92), (x + 4, y + 90)], r.choice([-0.24, 0.3, 0.12]), 4.4)
        s.rect(x + 12, y - 12, x + 20, y + 10, 0.7, 2.6)
    # 줄지어 선 꺼진 세탁기
    for x in (-60, 1420):
        s.rect(x, 700, x + 300, BASE - 40, 0.5, 7)
        s.stroke([(x, 776), (x + 300, 776)], 4, taper=(0, 0))
        s.solid(oval(x + 150, 920, 92), 0.3, 6, smooth=True)
        s.solid(oval(x + 150, 920, 70), 0.84, 5, smooth=True)
        s.wash(oval(x + 122, 892, 20, 12), -0.3)
        s.solid(oval(x + 250, 738, 15), 0.2, 4, smooth=True)
    planks(s, r, 0.4)
    s.stroke([(1240, 1100), (1230, 1160), (1290, 1180)], 5, taper=(0, 0))


@scene
def myroom(s, r):
    """며칠 밤을 새운 방. 창밖의 해와 달은 화면이 띄웁니다."""
    bricks(s, r, 40)
    # 창틀. 안쪽은 비워 하늘이 비칩니다.
    s.rect(560, 90, 1330, 640, 0.34, 7)
    m = [(590, 120), (1300, 120), (1300, 610), (590, 610)]
    s._poly(s.ink, np.array(m, float), 0)
    s.wash(m, 0)
    for a, b in zip(m, m[1:] + m[:1]):
        s.stroke([a, b], 6, taper=(0, 0))
    bush(s, r, 760, 640, 230, 110, 0.6, 16)
    x = 900
    while x < 1296:
        w, h = r.uniform(40, 78), r.uniform(50, 130)
        x1 = min(1298, x + w)
        s.solid([(x, 606 - h), (x1, 606 - h), (x1, 608), (x, 608)], 0.66, 3.4)
        x = x1
    s.rect(938, 120, 954, 610, 0.34, 5)
    s.rect(590, 360, 1300, 374, 0.34, 5)
    s.rect(536, 636, 1356, 664, 0.24, 6)
    for x, k in ((520, 1), (1330, -1)):  # 커튼
        s.solid([(x, 70), (x + 90, 70), (x + 80 * (0.6 if k > 0 else 1), 330), (x + 60, 560), (x + 84, 740), (x - 6, 744), (x + 6, 400)], 0.42, 6, smooth=True)
        for q in (22, 44, 64):
            s.stroke([(x + q, 90), (x + q - 6, 360), (x + q, 720)], 3.6)
    s.stroke([(470, 66), (1450, 62)], 12, taper=(0, 0))
    # 스케치 벽
    for x, y, w, h, a in ((90, 200, 118, 150, -4), (234, 180, 100, 104, 5), (120, 380, 130, 100, 3), (280, 316, 110, 140, -5), (90, 512, 100, 124, 6), (226, 490, 128, 110, -2), (390, 230, 90, 110, 3)):
        c = s.rect(x, y, x + w, y + h, -0.24, 3.8, tilt=a)
        m = c.mean(0)
        k = r.integers(0, 3)
        if k == 0:
            s.stroke(oval(*m, w * 0.28), 3, taper=(0, 0))
            s.stroke([m, m + (0, -w * 0.18)], 3)
        elif k == 1:
            for q in range(3):
                s.stroke([m + (-w * 0.3, -14 + q * 15), m + (w * r.uniform(0, 0.3), -14 + q * 15)], 2.4)
        else:
            s.stroke([m + (-26, 16), m + (-6, -16), m + (10, 6), m + (28, -20)], 3)
        s.solid((c[0] + c[1]) / 2 + np.array([(-13, -9), (13, -7), (12, 6), (-13, 5)]), -0.4, 0)
    s.rect(1440, 330, 1700, 348, 0.5, 6)
    books(s, 1450, 1664, 330, 116, r)
    s.rect(1440, 560, 1700, 578, 0.5, 6)
    books(s, 1456, 1664, 560, 124, r)
    planks(s, r, 0.42)
    for x, y, w, a in ((80, 1130, 96, 6), (340, 1160, 110, -8), (1240, 1140, 84, 12), (1420, 1170, 100, -3)):
        c = np.array([(x, y), (x + w, y - 8 + a), (x + w - 26, y + 24 + a), (x - 28, y + 28)], float)
        s.solid(c, -0.24, 4)
        for f in (0.35, 0.65):
            p, q = c[0] + (c[3] - c[0]) * f, c[1] + (c[2] - c[1]) * f
            s.stroke([p + (q - p) * 0.14, p + (q - p) * 0.8], 2)


def tent(s, r, x, w, h, v):
    y = BASE - 20
    s.rect(x + w * 0.08, y - h * 0.5, x + w * 0.92, y, v * 0.7, 5)
    n = 6
    for i in range(n):
        a, b = i / n, (i + 1) / n
        s.solid([(x + w * (0.5 + (a - 0.5) * 0.16), y - h), (x + w * (0.5 + (b - 0.5) * 0.16), y - h), (x + w * b, y - h * 0.5), (x + w * a, y - h * 0.5)], v if i % 2 else -0.3, 4.4)
        s.solid(oval(x + w * (a + b) / 2, y - h * 0.5, w / n / 2, h * 0.06, 14, 0, np.pi), v if i % 2 else -0.3, 4)
    s.stroke([(x + w / 2, y - h), (x + w / 2, y - h - 46)], 5, taper=(0, 0))
    s.solid([(x + w / 2, y - h - 46), (x + w / 2 + 40, y - h - 34), (x + w / 2, y - h - 20)], 0.6, 4)
    s.rect(x + w * 0.02, y - h * 0.2, x + w * 0.98, y - h * 0.14, 0.4, 4.6)


@scene
def festival(s, r):
    """해가 진 축제. 줄전구의 불빛은 화면이 켭니다."""
    stars(s, r, 34, (0, 0, 1664, 330), -0.7)
    x = -20
    while x < 1680:
        w, h = r.uniform(110, 230), r.uniform(150, 330)
        s.solid([(x, 1000 - h), (x + w, 1000 - h), (x + w, 1080), (x, 1080)], 0.3, 4)
        for yy in np.arange(1000 - h + 24, 960, 44):
            for xx in np.arange(x + 18, x + w - 26, 40):
                s.wash([(xx, yy), (xx + 18, yy), (xx + 18, yy + 22), (xx, yy + 22)], r.choice([0.5, 0.5, -0.5]))
        x += w
    for q in (200, 820, 1390):
        bush(s, r, q, 1080, 200, 170, 0.5, 16)
    tent(s, r, 30, 330, 420, 0.56)
    tent(s, r, 1280, 380, 470, 0.6)
    tent(s, r, 560, 230, 270, 0.44)
    tent(s, r, 900, 220, 250, 0.5)
    s.wash([(0, BASE - 22), (1664, BASE - 22), (1664, 1222), (0, 1222)], 0.44)
    s.stroke([(0, BASE - 22), (800, BASE - 26), (1664, BASE - 20)], 5, taper=(0, 0))
    for _ in range(30):
        x, y = r.uniform(0, 1600), r.uniform(BASE + 6, 1210)
        s.stroke([(x, y), (x + r.uniform(14, 60), y)], 2.6)


@scene
def campus(s, r):
    """큰 나무 아래"""
    for x, y, w in ((160, 200, 320), (700, 130, 260)):
        s.wash([(x + w / 2 + (p - x - w / 2), q) for p, q in oval(x + w / 2, y, w / 2, 30)], -0.24, True)
        s.stroke([(x, y + 26), (x + w * 0.5, y + 32), (x + w, y + 24)], 3, taper=(0.3, 0.4))
    s.rect(90, 520, 660, 930, 0.2, 5)
    s.rect(70, 500, 680, 526, 0.3, 5)
    for j in range(3):
        for i in range(6):
            s.rect(124 + i * 88, 560 + j * 112, 178 + i * 88, 630 + j * 112, 0.4, 3.4)
    for x, w, h in ((40, 260, 150), (420, 330, 190), (760, 280, 160), (1010, 300, 200)):
        bush(s, r, x + w / 2, 980, w, h, 0.36, 22)
    s.wash([(0, 930), (1664, 930), (1664, 1222), (0, 1222)], 0.14)
    s.stroke([(0, 936), (420, 926), (900, 940), (1664, 928)], 5, taper=(0, 0))
    # 나무
    s.solid([(1330, 1100), (1376, 900), (1370, 640), (1330, 420), (1420, 420), (1444, 560), (1500, 400), (1580, 400), (1500, 640), (1496, 900), (1560, 1100)], 0.6, 7)
    for q in range(7):
        s.stroke([(1390 + q * 14, 1080), (1396 + q * 12, 860), (1400 + q * 10, 640)], 3.4)
    for x, y, w, h, v in ((1050, 330, 420, 280, 0.5), (1600, 420, 420, 330, 0.56), (1340, 260, 560, 320, 0.42), (1130, 170, 380, 230, 0.36), (1530, 170, 420, 260, 0.46)):
        bush(s, r, x, y + h * 0.4, w, h, v, 44, 5)
    for _ in range(150):
        x, y = r.uniform(0, 1660), r.uniform(960, 1214)
        s.stroke([(x, y), (x + r.uniform(-4, 6), y - r.uniform(9, 24))], 2.6, taper=(0, 0.6))
    s.wash(oval(1290, 1140, 380, 40), 0.24, True)


@scene
def hall(s, r):
    """발표하는 자리"""
    for x in range(40, 1660, 130):
        s.stroke([(x, 130), (x + r.uniform(-2, 2), 1030)], 2.4)
    # 스크린
    s.rect(330, 150, 1210, 660, 0.3, 7)
    s.rect(352, 172, 1188, 638, -0.42, 5)
    for x in (430, 1110):
        s.stroke([(x, 150), (x, 60)], 5, taper=(0, 0))
    # 조명
    s.stroke([(0, 58), (1664, 52)], 11, taper=(0, 0))
    for x, k in ((200, 1), (780, 0), (1370, -1)):
        s.solid([(x - 26, 62), (x + 26, 62), (x + 40 + 22 * k, 132), (x - 40 + 22 * k, 132)], 0.7, 5)
        s.solid(oval(x + 22 * k, 132, 40, 10), -0.6, 4, smooth=True)
    # 막
    for x, k in ((-40, 1), (1500, -1)):
        s.solid([(x, 40), (x + 210, 40), (x + 190 if k > 0 else x + 210, 500), (x + 214, BASE - 60), (x - 4, BASE - 60), (x if k > 0 else x + 20, 500)], 0.6, 7)
        for q in range(6):
            s.stroke([(x + 22 + q * 32, 60), (x + 18 + q * 32, 520), (x + 24 + q * 32, BASE - 74)], 5)
    planks(s, r, 0.4)
    s.wash(oval(832, BASE + 20, 620, 56), -0.16, True)


@scene
def night(s, r):
    """늦은 밤의 연습실 같은 옥탑. 창 너머로 도시가 보입니다. 별과 달은 화면이 띄웁니다."""
    x = -30
    while x < 1690:
        w, h = r.uniform(90, 190), r.uniform(170, 430)
        s.solid([(x, 1020 - h), (x + w, 1020 - h), (x + w, 1090), (x, 1090)], r.uniform(0.5, 0.72), 4.4)
        if r.random() < 0.4:
            s.rect(x + w * 0.3, 1020 - h - 40, x + w * 0.6, 1020 - h, 0.6, 4)
            s.stroke([(x + w * 0.45, 980 - h), (x + w * 0.45, 930 - h)], 4, taper=(0, 0))
        for yy in np.arange(1020 - h + 20, 1010, 36):
            for xx in np.arange(x + 16, x + w - 22, 30):
                if r.random() < 0.42:
                    s.wash([(xx, yy), (xx + 13, yy), (xx + 13, yy + 17), (xx, yy + 17)], -0.62)
        x += w
    # 난간과 바닥
    s.wash([(0, 1040), (1664, 1040), (1664, 1222), (0, 1222)], 0.0)
    s.solid([(-20, 1040), (1690, 1040), (1690, 1240), (-20, 1240)], 0.56, 6)
    for x in range(20, 1700, 74):
        s.stroke([(x, 900), (x, 1040)], 7, taper=(0, 0))
    s.rect(-20, 884, 1690, 902, 0.5, 6)
    for _ in range(26):
        x, y = r.uniform(0, 1600), r.uniform(1064, 1210)
        s.stroke([(x, y), (x + r.uniform(30, 100), y + 1)], 2.4)
    # 화분과 줄전구 기둥
    s.stroke([(90, 1060), (90, 330)], 10, taper=(0, 0))
    s.stroke([(1580, 1060), (1580, 300)], 10, taper=(0, 0))
    s.solid([(1420, 990), (1500, 990), (1488, 1070), (1432, 1070)], 0.4, 5)
    bush(s, r, 1460, 1000, 130, 120, 0.5, 14)


@scene
def table(s, r):
    """해가 기우는 창가 자리. 탁자와 의자, 두 사람은 화면이 놓습니다."""
    bricks(s, r, 26)
    # 창. 바깥에는 나무와 건너편 지붕이 보입니다.
    s.rect(330, 90, 1120, 640, 0.34, 7)
    s.rect(356, 116, 1094, 614, -0.5, 5)
    s.solid([(360, 470), (360, 420), (520, 340), (690, 424), (690, 470)], 0.02, 4)
    s.solid([(400, 612), (400, 440), (650, 440), (650, 612)], -0.2, 4)
    for x in (440, 540):
        s.rect(x, 480, x + 50, 546, 0.3, 3.6)
    bush(s, r, 800, 520, 300, 250, 0.14, 26)
    bush(s, r, 1010, 560, 210, 200, 0.26, 18)
    s.rect(716, 116, 734, 614, 0.3, 4)
    s.rect(356, 330, 1094, 344, 0.3, 4)
    s.rect(300, 634, 1150, 666, 0.24, 6)
    # 창턱의 화분
    s.solid([(944, 566), (1016, 566), (1006, 636), (954, 636)], 0.5, 5)
    for a in range(7):
        dx = (a - 3) * 19
        s.stroke([(980, 568), (980 + dx * 0.5, 524), (980 + dx * 1.3, 500 + abs(a - 3) * 13)], 6, taper=(0, 0.5))
    # 오른쪽 선반과 액자
    for y, row in ((300, ((1226, 52, 60, 0.44), (1300, 44, 78, -0.24), (1364, 60, 46, 0.2), (1450, 40, 84, 0.56))), (520, ((1236, 66, 72, -0.22), (1330, 40, 96, 0.4), (1376, 34, 84, 0.14), (1416, 38, 100, 0.54), (1486, 60, 50, -0.3)))):
        s.rect(1190, y, 1590, y + 18, 0.5, 6)
        for x, w, h, v in row:
            s.rect(x, y - h, x + w, y, v, 4.6)
            s.stroke([(x + 8, y - h * 0.62), (x + w - 8, y - h * 0.62)], 3)
    s.rect(110, 210, 262, 410, 0.4, 6)
    s.rect(128, 228, 244, 392, -0.4, 4)
    s.solid(oval(186, 300, 30), 0.12, 4, smooth=True)
    s.stroke([(140, 366), (176, 336), (206, 352), (234, 330)], 5)
    # 허리께의 띠벽
    s.wash([(0, 760), (1664, 756), (1664, BASE - 60), (0, BASE - 60)], 0.2)
    s.stroke([(0, 760), (820, 752), (1664, 758)], 5, taper=(0, 0))
    for x in range(60, 1664, 118):
        s.stroke([(x, 764), (x + 1, BASE - 62)], 2.6)
    planks(s, r, 0.42)
    # 창에서 든 빛이 바닥에 놓입니다.
    s.wash([(420, BASE - 24), (820, BASE - 24), (980, 1200), (520, 1200)], 0.1, False)


def hole(s, x0, y0, x1, y1, w=6):
    """창. 안쪽을 비워 바깥 풍경은 화면이 흘려보냅니다."""
    m = [(x0 + 14, y0), (x1 - 14, y0), (x1, y0 + 14), (x1, y1 - 14), (x1 - 14, y1), (x0 + 14, y1), (x0, y1 - 14), (x0, y0 + 14)]
    s._poly(s.ink, np.array(m, float), 0)
    s.wash(m, 0)
    for a, b in zip(m, m[1:] + m[:1]):
        s.stroke([a, b], w, taper=(0, 0))


@scene
def subway(s, r):
    """만원 지하철. 창밖의 굴과 승강장은 화면이 흘려보냅니다."""
    s.wash([(0, 0), (1664, 0), (1664, 1222), (0, 1222)], -0.12)
    # 천장과 광고판, 노선도
    s.rect(-20, -20, 1700, 84, -0.3, 6)
    for x in range(-40, 1700, 210):
        s.rect(x, 22, x + 150, 48, -0.7, 3.6)
    s.rect(-20, 84, 1700, 232, 0.1, 6)
    for x, w, v in ((30, 230, -0.3), (290, 210, 0.22), (1130, 250, -0.24), (1410, 220, 0.2)):
        s.rect(x, 106, x + w, 212, v, 4.4)
        for i in range(3):
            s.stroke([(x + 20, 134 + i * 24), (x + w * r.uniform(0.4, 0.86), 134 + i * 24)], 3.6)
    s.rect(560, 112, 1090, 206, -0.55, 4.6)
    pts = [(590, 168), (690, 168), (740, 140), (860, 140), (910, 178), (1060, 178)]
    for a, b in zip(pts, pts[1:]):
        s.stroke([a, b], 7, taper=(0, 0))
    for x, y in ((600, 168), (650, 168), (716, 154), (780, 140), (830, 140), (886, 160), (950, 178), (1000, 178), (1046, 178)):
        s.solid(oval(x, y, 8), -0.8, 3.6, smooth=True)
    # 벽과 문
    s.rect(-20, 232, 1700, 1300, 0.06, 6)
    hole(s, 40, 284, 520, 660)
    hole(s, 1130, 284, 1620, 660)
    s.stroke([(280, 284), (280, 660)], 5, taper=(0, 0))
    s.stroke([(1376, 284), (1376, 660)], 5, taper=(0, 0))
    s.rect(580, 252, 1070, 1300, 0.14, 7)
    s.stroke([(825, 252), (825, 1222)], 7, taper=(0, 0))
    hole(s, 624, 300, 788, 690, 5)
    hole(s, 862, 300, 1026, 690, 5)
    # 손잡이 봉과 기둥
    for y in (246,):
        s.stroke([(-20, y), (1700, y - 2)], 15, taper=(0, 0))
    for x in (548, 1100):
        s.rect(x - 7, 232, x + 7, 1240, -0.5, 4.4)


@scene
def bus(s, r):
    """버스 안. 창밖의 풍경은 화면이 흘려보냅니다."""
    s.wash([(0, 0), (1664, 0), (1664, 1222), (0, 1222)], 0.12)
    s.rect(-20, -20, 1700, 96, 0.26, 6)
    for x in range(20, 1700, 280):
        s.rect(x, 26, x + 190, 54, -0.5, 4)
    s.stroke([(-20, 128), (1700, 126)], 13, taper=(0, 0))
    hole(s, -40, 164, 590, 652, 7)
    hole(s, 630, 164, 1240, 652, 7)
    hole(s, 1280, 164, 1720, 652, 7)
    for x in (-20, 640, 1290):  # 묶어 둔 커튼
        s.solid([(x, 160), (x + 74, 160), (x + 62, 330), (x + 34, 430), (x + 60, 520), (x + 66, 640), (x + 6, 644), (x + 2, 400)], 0.34, 5, smooth=True)
        for q in (18, 36, 52):
            s.stroke([(x + q, 176), (x + q - 4, 420), (x + q, 630)], 3)
    s.rect(-20, 676, 1700, 704, 0.3, 5)
    s.stroke([(-20, 820), (1700, 818)], 3.4, taper=(0, 0))
    s.solid([(-20, 1096), (1700, 1090), (1700, 1240), (-20, 1240)], 0.4, 6)
    for i in range(11):
        s.stroke([(i * 170 - 40, 1130), (i * 170 + 40, 1222)], 2.6)
    # 의자 셋. 가운데가 내 자리입니다.
    for x in (120, 560, 1000, 1440):
        s.solid([(x + 40, 984), (x + 270, 984), (x + 262, 1096), (x + 56, 1096)], 0.62, 5)
        s.solid([(x + 6, 520), (x + 58, 508), (x + 84, 560), (x + 96, 930), (x + 60, 990), (x + 18, 984), (x - 4, 700)], 0.42, 6.5, smooth=True)
        s.solid([(x + 2, 512), (x + 60, 500), (x + 74, 590), (x + 6, 600)], -0.2, 5, smooth=True)
        s.solid([(x + 40, 926), (x + 262, 922), (x + 288, 950), (x + 276, 988), (x + 40, 992)], 0.34, 6, smooth=True)
        for q in range(5):
            s.stroke([(x + 24 + q * 12, 640), (x + 34 + q * 11, 900)], 2.6)
        for q in range(8):
            s.stroke([(x + 80 + q * 24, 940), (x + 88 + q * 24, 976)], 2.4)
    s.rect(1262, 96, 1276, 1100, -0.4, 4)


@scene
def road(s, r):
    """버스 창밖. 왼쪽 끝과 오른쪽 끝이 이어지는 긴 띠입니다. 위는 먼 도시, 아래는 가까운 길가입니다."""
    x = 0
    while x < 1664:  # 먼 건물
        w, h = r.uniform(70, 150), r.uniform(120, 400)
        x1 = 1664 if x + w > 1590 else x + w
        s.solid([(x, 560 - h), (x1, 560 - h), (x1, 600), (x, 600)], r.uniform(0.3, 0.46), 4)
        for j in range(int(h // 40)):
            for i in range(int((x1 - x) // 30)):
                if r.random() < 0.55:
                    px, py = x + 12 + i * 30, 560 - h + 14 + j * 40
                    s.wash([(px, py), (px + 12, py), (px + 12, py + 17), (px, py + 17)], -0.62 if r.random() < 0.6 else 0.6)
        x = x1
    s.wash([(0, 600), (1664, 600), (1664, 616), (0, 616)], 0)
    x = 60
    while x < 1560:  # 가까운 가로수와 가로등
        k = r.random()
        if k < 0.62:
            w, h = r.uniform(130, 220), r.uniform(150, 240)
            s.solid([(x - 8, 1200), (x - 5, 1080), (x + 5, 1080), (x + 8, 1200)], 0.72, 4)
            bush(s, r, x, 1110, w, h, 0.5, 22)
        else:
            s.solid([(x - 5, 1200), (x - 3, 830), (x + 3, 830), (x + 5, 1200)], 0.7, 4)
            s.stroke([(x, 834), (x + 30, 812), (x + 62, 822)], 7, taper=(0, 0))
            s.solid(oval(x + 66, 830, 17, 10), -0.8, 4, smooth=True)
        x += r.uniform(180, 280)
    s.solid([(-10, 1184), (1674, 1184), (1674, 1240), (-10, 1240)], 0.6, 5)


# ── 시기별 일기 책의 이야기(src/app/diary/story)에서 쓰는 곳 ──
def hills(s, r, y, high, v, n=7, line=4):
    """겹겹이 물러난 산등성이"""
    pts = [(x, y - high * (0.35 + 0.65 * r.random())) for x in np.linspace(-80, 1744, n)]
    c = spline(pts)
    s.solid(np.vstack([c, [(1760, 1240), (-90, 1240)]]), v, 0)
    s.stroke(c, line, taper=(0, 0))


def pine(s, r, x, y, h, v):
    """붓으로 툭툭 그은 소나무"""
    s.stroke([(x, y), (x + r.uniform(-3, 3), y - h)], 7, taper=(0, 0.6))
    for i in range(4):
        q = y - h * (0.18 + i * 0.2)
        w = h * (0.3 - i * 0.055)
        s.solid([(x - w, q), (x - w * 0.5, q - h * 0.12), (x, q - h * 0.34), (x + w * 0.5, q - h * 0.12), (x + w, q + 3), (x + w * 0.4, q + 8), (x - w * 0.4, q + 7)], v, 3.6, smooth=True)


def ground(s, r, y, v, n=90, tuft=(9, 22)):
    s.wash([(0, y), (1664, y), (1664, 1222), (0, 1222)], v)
    s.stroke([(0, y + 4), (500, y - 4), (1100, y + 5), (1664, y - 2)], 5, taper=(0, 0))
    for _ in range(n):
        x, q = r.uniform(0, 1660), r.uniform(y + 20, 1214)
        s.stroke([(x, q), (x + r.uniform(-4, 6), q - r.uniform(*tuft))], 2.4, taper=(0, 0.6))


@scene
def diner(s, r):
    """부대 근처 식당. 상과 사람은 화면이 놓습니다."""
    bricks(s, r, 22)
    # 미닫이 유리문과 바깥의 산
    s.rect(90, 150, 700, BASE - 60, 0.32, 7)
    for x in (116, 408):
        s.rect(x, 178, x + 266, 760, -0.42, 5)
        s.solid(np.vstack([spline([(x + 4, 640), (x + 90, 540), (x + 170, 600), (x + 262, 520)]), [(x + 262, 756), (x + 4, 756)]]), 0.14, 3)
        s.rect(x, 784, x + 266, BASE - 84, 0.16, 5)
    s.rect(130, 188, 366, 214, -0.2, 3)
    # 발
    s.rect(70, 96, 720, 122, 0.5, 6)
    for i in range(7):
        x = 92 + i * 88
        s.solid([(x, 122), (x + 84, 122), (x + 80, 232 + 10 * (i % 2)), (x + 4, 236)], 0.44 if i % 2 else 0.24, 4.4)
    # 벽에 붙인 차림표
    for i, x in enumerate((810, 910, 1010, 1110, 1210)):
        s.rect(x, 170, x + 72, 400, -0.36, 4.4, tilt=r.uniform(-1.6, 1.6))
        for q in range(4):
            y = 208 + q * 40
            s.stroke([(x + 24, y), (x + 50, y + r.uniform(-3, 3))], 5)
            s.stroke([(x + 36, y - 12), (x + 35, y + 14)], 4)
        s.solid([(x + 24, 162), (x + 50, 163), (x + 49, 178), (x + 25, 177)], -0.6, 0)
    # 달력과 시계
    s.solid(oval(1440, 230, 58), 0.42, 6, smooth=True)
    s.solid(oval(1440, 230, 45), -0.36, 3.6, smooth=True)
    s.stroke([(1440, 230), (1440, 196)], 5, taper=(0, 0.2))
    s.stroke([(1440, 230), (1466, 240)], 4, taper=(0, 0.2))
    s.rect(1370, 400, 1530, 600, -0.36, 5)
    s.rect(1370, 400, 1530, 440, 0.5, 4)
    for j in range(4):
        for i in range(5):
            s.wash(oval(1394 + i * 28, 468 + j * 32, 4.5, n=8), 0.5)
    # 띠벽과 바닥
    s.wash([(760, 760), (1664, 756), (1664, BASE - 60), (760, BASE - 60)], 0.18)
    s.stroke([(710, 760), (1200, 754), (1664, 758)], 5, taper=(0, 0))
    for x in range(800, 1664, 108):
        s.stroke([(x, 764), (x + 1, BASE - 62)], 2.6)
    planks(s, r, 0.36)


@scene
def cherry(s, r):
    """훈련장으로 가는 벚꽃 길. 꽃은 옅은 빛으로 두어 화면의 분홍이 비칩니다."""
    hills(s, r, 700, 190, 0.12, 8, 3)
    hills(s, r, 800, 130, 0.2, 9, 3.4)
    s.wash([(0, 860), (1664, 860), (1664, 1222), (0, 1222)], 0.0)
    ground(s, r, 880, 0.16, 120)
    # 멀어지는 길가의 울타리
    for x in range(-10, 1700, 120):
        s.stroke([(x, 900), (x + 1, 816)], 6, taper=(0, 0))
    for y in (836, 866):
        s.stroke([(-10, y), (800, y - 4), (1700, y + 2)], 3.4, taper=(0, 0))
    # 나무 넷. 가지가 길 위로 드리웁니다.
    for x, k, d in ((130, 1.05, 1), (600, 0.8, -1), (1080, 0.86, 1), (1530, 1.1, -1)):
        y = 960
        s.solid([(x - 34 * k, y), (x - 20 * k, y - 220 * k), (x - 30 * k + d * 20, y - 420 * k), (x + 14 * k + d * 26, y - 440 * k), (x + 22 * k, y - 220 * k), (x + 40 * k, y)], 0.7, 6)
        for q in range(4):
            s.stroke([(x + (q * 13 - 20) * k, y - 20), (x + (q * 10 - 14) * k, y - 250 * k)], 3)
        for a, l in ((-1, 210), (1, 230), (0.2, 190)):
            s.stroke([(x + d * 8, y - 400 * k), (x + a * l * 0.5 * k, y - 520 * k), (x + a * l * k, y - 600 * k)], 13 * k, taper=(0, 0.6))
        for i in range(19):  # 고르게 흩어 겹쳐 한 덩이의 꽃구름이 되게 합니다
            j = (i * 7) % 19
            q = ((j + 0.5) / 19) ** 0.5
            a = j * 2.4
            px, py = x + np.cos(a) * 250 * k * q, y - (600 + np.sin(a) * 150 * q) * k
            w, h = r.uniform(200, 290) * k, r.uniform(130, 190) * k
            n = 13
            s.solid([(px + w / 2 * np.cos(a) * r.uniform(0.86, 1.12), py + h / 2 * np.sin(a) * r.uniform(0.84, 1.14)) for a in np.linspace(0, 2 * np.pi, n)[:-1]], -r.uniform(0.3, 0.55), 2.6, smooth=True)
            for _ in range(9):
                fx, fy = px + r.uniform(-0.4, 0.4) * w, py + r.uniform(-0.36, 0.36) * h
                s.stroke([(fx - 6, fy + 3), (fx, fy - 4), (fx + 7, fy + 2)], 2.2, taper=(0.3, 0.4))
    # 길
    s.wash([(0, BASE - 92), (1664, BASE - 92), (1664, 1222), (0, 1222)], -0.12)
    s.stroke([(0, BASE - 90), (700, BASE - 96), (1664, BASE - 88)], 4.4, taper=(0, 0))
    for _ in range(90):
        x, y = r.uniform(0, 1660), r.uniform(BASE - 80, 1214)
        s.wash(oval(x, y, r.uniform(4, 9), r.uniform(2, 4.5), 9), -0.5)
    for _ in range(26):
        x, y = r.uniform(0, 1600), r.uniform(BASE - 60, 1210)
        s.stroke([(x, y), (x + r.uniform(20, 70), y)], 2.2)


@scene
def ridge(s, r):
    """밤새 걷는 산길. 별과 새벽빛은 화면이 칠합니다."""
    hills(s, r, 620, 230, 0.3, 7, 3)
    hills(s, r, 760, 210, 0.44, 8, 3.4)
    for x in np.arange(20, 1660, 74):
        pine(s, r, x + r.uniform(-20, 20), 900 + r.uniform(-14, 14), r.uniform(120, 230), 0.62)
    s.wash([(0, 880), (1664, 880), (1664, 1222), (0, 1222)], 0.0)
    ground(s, r, 890, 0.6, 70)
    for x, h in ((70, 470), (1580, 520), (1460, 330)):
        pine(s, r, x, 1010, h, 0.76)
    # 자갈길
    s.wash([(0, BASE - 70), (1664, BASE - 70), (1664, 1222), (0, 1222)], 0.4)
    s.stroke([(0, BASE - 70), (620, BASE - 78), (1664, BASE - 66)], 4.6, taper=(0, 0))
    for _ in range(54):
        x, y, q = r.uniform(0, 1660), r.uniform(BASE - 50, 1212), r.uniform(5, 15)
        s.solid(oval(x, y, q, q * 0.55, 9), r.uniform(0.3, 0.6), 2.4, smooth=True)


@scene
def guardroom(s, r):
    """CCTV 근무를 서는 방. 화면 속 풍경은 화면이 틀어 줍니다."""
    bricks(s, r, 34)
    s.rect(300, 120, 1364, 706, 0.6, 7)
    for j in range(2):
        for i in range(3):
            x, y = 330 + i * 340, 148 + j * 274
            s.rect(x, y, x + 316, y + 254, 0.8, 5)
            m = [(x + 16, y + 14), (x + 300, y + 14), (x + 300, y + 226), (x + 16, y + 226)]
            s._poly(s.ink, np.array(m, float), 0)
            s.wash(m, 0)
            for a, b in zip(m, m[1:] + m[:1]):
                s.stroke([a, b], 4, taper=(0, 0))
            s.wash(oval(x + 286, y + 240, 5, n=8), -0.7)
    for x in (380, 1280):  # 전선
        s.stroke([(x, 706), (x + 12, 790), (x - 4, 880)], 5, taper=(0, 0))
    # 근무표와 열쇠
    sheet(s, 90, 210, 140, 190, -2, r, lines=7)
    sheet(s, 1440, 190, 150, 120, 3, r, lines=4)
    s.rect(1440, 380, 1600, 520, 0.4, 5)
    for i in range(4):
        x = 1462 + i * 34
        s.stroke([(x, 404), (x, 440)], 3)
        s.solid(oval(x, 456, 9, 13), -0.4, 3, smooth=True)
    s.wash([(0, 800), (1664, 796), (1664, BASE - 60), (0, BASE - 60)], 0.2)
    s.stroke([(0, 800), (820, 794), (1664, 798)], 5, taper=(0, 0))
    planks(s, r, 0.46)


@scene
def platform(s, r):
    """기차역 승강장. 기차와 사람은 화면이 놓습니다."""
    x = -20
    while x < 1680:  # 건너편 동네
        w, h = r.uniform(90, 180), r.uniform(90, 250)
        s.solid([(x, 800 - h), (x + w, 800 - h), (x + w, 860), (x, 860)], 0.2, 3.4)
        for yy in np.arange(800 - h + 20, 780, 40):
            for xx in np.arange(x + 14, x + w - 22, 34):
                s.wash([(xx, yy), (xx + 14, yy), (xx + 14, yy + 18), (xx, yy + 18)], 0.4)
        x += w
    for q in (120, 700, 1240):
        bush(s, r, q, 880, 260, 150, 0.32, 18)
    # 지붕
    s.solid([(-20, 60), (1690, 40), (1690, 120), (-20, 140)], 0.56, 7)
    s.stroke([(-20, 168), (1690, 146)], 5, taper=(0, 0))
    for x in range(40, 1700, 150):
        s.stroke([(x, 62), (x + 8, 160)], 3.4, taper=(0, 0))
    for x in (250, 1330):
        s.solid([(x - 15, 150), (x + 15, 150), (x + 15, BASE - 60), (x - 15, BASE - 60)], 0.46, 5)
        s.stroke([(x - 90, 152), (x - 14, 250)], 8, taper=(0, 0))
        s.stroke([(x + 90, 150), (x + 14, 250)], 8, taper=(0, 0))
    # 역 이름판과 시계
    for x in (600, 960):
        s.stroke([(x, 150), (x, 228)], 5, taper=(0, 0))
    s.rect(540, 226, 1030, 336, -0.42, 6)
    s.wash([(546, 306), (1026, 306), (1026, 332), (546, 332)], 0.5)
    s.stroke([(1180, 146), (1180, 206)], 5, taper=(0, 0))
    s.solid(oval(1180, 256, 52), 0.5, 6, smooth=True)
    s.solid(oval(1180, 256, 40), -0.5, 3.6, smooth=True)
    s.stroke([(1180, 256), (1180, 228)], 5, taper=(0, 0.2))
    s.stroke([(1180, 256), (1160, 270)], 4, taper=(0, 0.2))
    # 승강장 바닥
    s.wash([(0, BASE - 66), (1664, BASE - 66), (1664, 1222), (0, 1222)], 0.26)
    s.rect(-20, BASE - 84, 1690, BASE - 64, 0.1, 5)
    s.wash([(0, BASE - 42), (1664, BASE - 42), (1664, BASE - 22), (0, BASE - 22)], -0.3)
    for x in range(0, 1700, 44):
        s.stroke([(x, BASE - 42), (x, BASE - 22)], 2.4, taper=(0, 0))
    for i in range(12):
        x = 832 + (i - 5.5) * 170
        s.stroke([(832 + (x - 832) * 0.9, BASE - 18), (832 + (x - 832) * 1.2, SIZE[1])], 2.4)


@scene
def yard(s, r):
    """산 바로 아래의 작은 부대. 눈과 노을은 화면이 칠합니다."""
    hills(s, r, 560, 260, 0.2, 7, 3.4)
    hills(s, r, 720, 170, 0.34, 9, 3.4)
    for x in np.arange(10, 1660, 92):
        pine(s, r, x + r.uniform(-20, 20), 800, r.uniform(110, 190), 0.5)
    # 생활관
    s.rect(330, 560, 1360, 960, 0.24, 7)
    s.solid([(296, 566), (360, 500), (1330, 500), (1396, 566)], 0.58, 6)
    for i in range(7):
        x = 372 + i * 140
        if i == 3:
            s.rect(x - 6, 720, x + 102, 960, 0.62, 5)
            s.stroke([(x + 48, 722), (x + 48, 958)], 4, taper=(0, 0))
            s.rect(x - 26, 696, x + 122, 718, 0.4, 5)
            continue
        s.rect(x, 640, x + 92, 760, 0.66, 5)
        s.stroke([(x + 46, 640), (x + 46, 760)], 4, taper=(0, 0))
        s.stroke([(x, 700), (x + 92, 700)], 3.4, taper=(0, 0))
        s.rect(x - 8, 760, x + 100, 772, 0.2, 4)
    # 깃대와 가로등
    s.stroke([(200, 960), (200, 250)], 8, taper=(0, 0))
    s.solid(oval(200, 246, 9), -0.5, 3.4, smooth=True)
    s.stroke([(1500, 980), (1500, 470)], 8, taper=(0, 0))
    s.stroke([(1500, 474), (1470, 440), (1432, 446)], 7, taper=(0, 0))
    s.solid(oval(1424, 456, 24, 12), -0.7, 4, smooth=True)
    s.wash([(0, 950), (1664, 950), (1664, 1222), (0, 1222)], 0.0)
    s.wash([(0, 954), (1664, 954), (1664, 1222), (0, 1222)], 0.18)
    s.stroke([(0, 954), (640, 948), (1664, 956)], 5, taper=(0, 0))
    for _ in range(30):
        x, y = r.uniform(0, 1600), r.uniform(980, 1210)
        s.stroke([(x, y), (x + r.uniform(20, 80), y + 1)], 2.2)


@scene
def gym(s, r):
    """아침 빛이 드는 동네 헬스장. 러닝머신과 사람은 화면이 놓습니다."""
    # 큰 창과 건너편 지붕
    for x in (300, 700, 1100):
        s.rect(x, 130, x + 372, 700, 0.3, 7)
        s.rect(x + 22, 152, x + 350, 680, -0.5, 5)
        c = spline([(x + 24, 600 - r.uniform(0, 40)), (x + 120, 560), (x + 230, 590), (x + 348, 540 + r.uniform(0, 40))])
        s.solid(np.vstack([c, [(x + 348, 678), (x + 24, 678)]]), 0.1, 3)
        for i in range(2):
            a = x + 60 + i * 130 + r.uniform(-10, 20)
            s.solid([(a, 676), (a, 610), (a + 46, 566), (a + 92, 610), (a + 92, 676)], 0.26, 4)
            s.rect(a + 32, 622, a + 58, 650, 0.02, 3)
        s.stroke([(x + 186, 154), (x + 186, 678)], 6, taper=(0, 0))
        s.stroke([(x + 24, 330), (x + 348, 328)], 5, taper=(0, 0))
    s.rect(270, 700, 1500, 724, 0.44, 5)
    # 시계와 벽에 붙은 시간표
    s.solid(oval(180, 250, 62), 0.5, 6, smooth=True)
    s.solid(oval(180, 250, 48), -0.6, 4, smooth=True)
    s.stroke([(180, 250), (180, 216)], 5)
    s.stroke([(180, 250), (150, 262)], 5)
    sheet(s, 120, 380, 110, 140, -3, r, -0.4, 6)
    sheet(s, 1530, 300, 100, 130, 4, r, -0.4, 5)
    # 아령 선반
    for x in (96, 560):
        s.stroke([(x, 742), (x - 12, 958)], 12, taper=(0, 0))
    for k, y in enumerate((800, 900)):
        s.rect(80, y, 580, y + 20, 0.6, 5)
        for i in range(5):
            x, a = 130 + i * 96, 22 + i * 3.4 - k * 2
            s.rect(x - 24, y - a - 6, x + 24, y - a + 6, 0.2, 3)
            for d in (-26, 26):
                s.solid(oval(x + d, y - a, 13, a), 0.74 - 0.12 * ((i + k) % 3), 4, smooth=True)
    # 짐볼과 화분
    s.solid(oval(1370, 868, 92, 90), 0.3, 6, smooth=True)
    for q in (0.5, 0.0, -0.5):
        s.stroke(spline([(1370 + 92 * q, 782), (1370 + 150 * q, 868), (1370 + 92 * q, 954)]), 2.6)
    s.solid([(1500, 850), (1596, 850), (1582, 956), (1514, 956)], 0.4, 5)
    bush(s, r, 1548, 770, 82, 110, 0.5)
    planks(s, r, 0.3)


def make(name, folder=None):
    s = Wall(SIZE, seed=30 + list(SETS).index(name))
    SETS[name](s, np.random.default_rng(11 + list(SETS).index(name)))
    im = s.out()
    (ROOT / 'public/about/toon').mkdir(parents=True, exist_ok=True)
    save(im, f'public/about/toon/set-{name}.webp', 46, 40)
    if folder:
        cv2.imwrite(f'{folder}/{name}.png', cv2.resize(over(im, (150, 118, 96)), (832, 611), interpolation=cv2.INTER_AREA))
    return name, (ROOT / f'public/about/toon/set-{name}.webp').stat().st_size // 1024


if __name__ == '__main__':
    args = sys.argv[1:]
    folder = args.pop(args.index('--preview') + 1) if '--preview' in args else None
    names = [a for a in args if not a.startswith('--')] or list(SETS)
    with ProcessPoolExecutor(4) as pool:
        for done in pool.map(make, names, [folder] * len(names)):
            print(*done, 'KB')
