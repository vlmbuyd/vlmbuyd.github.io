"""
첫 화면에서 사람 뒤에 그려지는 배경. 침대, 창문, 등, 책장, 크리스마스 트리, 영화 화면처럼 상황마다 나타나는 것들을 어두운 종이에 밝은 연필로 그립니다.
사람과 고양이가 주인공이므로 선은 얇고 색은 옅게 문지르기만 합니다.
그림마다 어느 획이 먼저 그어졌는지(order)를 함께 남겨, 화면(src/components/room/scenery.ts)이 그 차례대로 그렸다가 지웁니다.

쓰는 법: python3 scripts/paint/scenery.py [미리보기.png]
  public/home/scenery.webp          연필 그림
  public/home/scenery-order.webp    획의 차례. 어두울수록 먼저입니다
  src/components/room/scenery.json  그림이 놓이는 자리와 전구의 자리
좌표는 인형과 같은 낙서 칸입니다. (0, 0)은 침대 위에 앉은 자리이고 위쪽이 음수입니다.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/ink'))
from brush import Sheet, bezier, spline  # noqa: E402

PX = 3.7
SS = 2
hexed = lambda v: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5))
CHALK = hexed('#cfc8b8')
BLUE, SKY, SAGE, OCHRE, ROSE, LAV, CLAY, OAT = map(hexed, ('#8FA6EC', '#9CC3E4', '#A2BC9C', '#DDB877', '#D9A0A4', '#B7A8DB', '#CF977A', '#E2D8C3'))
MOSS, WOOD = (118, 150, 118), (176, 138, 104)
SHADE = (52, 48, 46)  # 풍경 앞에 놓이는 것의 밑색. 뒤가 비치지 않게 합니다
SPOTS = {}
PIECES = {}


class Draft:
    """그림 한 점. 선과 색을 따로 모았다가, 선 밑에 색을 깔아 한 장으로 합칩니다."""

    def __init__(self, box, seed):
        self.box, self.k = box, PX * SS
        self.w, self.h = round((box[2] - box[0]) * self.k), round((box[3] - box[1]) * self.k)
        self.rng = np.random.default_rng(seed)
        self.pen = Sheet((0, 0, 60, 60), 1, seed, 1)
        blank = lambda n: np.zeros((self.h, self.w, n), np.float32) if n > 1 else np.zeros((self.h, self.w), np.float32)
        self.lines, self.lc, self.lt = blank(1), blank(3), np.ones((self.h, self.w), np.float32)
        self.wash_, self.wc, self.wt = blank(1), blank(3), np.ones((self.h, self.w), np.float32)
        n = self.rng.random((self.h // 2 + 1, self.w // 2 + 1)).astype(np.float32)
        norm = lambda a: (a - a.mean()) / a.std()
        up = lambda a: cv2.resize(norm(a), (self.w, self.h), interpolation=cv2.INTER_LINEAR)
        self.grain = up(cv2.GaussianBlur(n, (0, 0), 0.8))
        self.rub = up(cv2.warpAffine(cv2.GaussianBlur(n, (0, 0), 9, sigmaY=0.9), cv2.getRotationMatrix2D((self.w / 4, self.h / 4), 34, 1.6), (n.shape[1], n.shape[0]), borderMode=cv2.BORDER_REFLECT))  # 비스듬히 문지른 색연필 자국
        self.t = 0.0

    def px(self, p, s=16):
        return ((np.asarray(p, float) - self.box[:2]) * self.k * s).round().astype(np.int32)

    def line(self, pts, w=0.95, color=CHALK, alpha=0.86, len_=1.0, smooth=True, taper=(0.06, 0.12), wobble=0.22, twice=0.0):
        """연필 선 하나. 긋는 순서대로 시간이 흐릅니다."""
        c = spline(pts, 1.2) if smooth and len(pts) > 2 else np.vstack([np.linspace(a, b, max(2, int(np.hypot(*(np.subtract(b, a))) / 1.5)), endpoint=False) for a, b in zip(np.array(pts, float), np.array(pts, float)[1:])] + [np.array(pts[-1:], float)])
        if len(c) < 60:
            c = np.stack([np.interp(np.linspace(0, len(c) - 1, 64), np.arange(len(c)), c[:, i]) for i in (0, 1)], 1)
        o = self.pen.ribbon(c, w, taper=taper, wobble=wobble, press=0.24)
        m = np.zeros((self.h, self.w), np.uint8)
        cv2.fillPoly(m, [self.px(o)], 255, cv2.LINE_AA, 4)
        m = m.astype(np.float32) / 255 * np.clip(1.0 - (self.grain - 0.62) * 0.75, 0.12, 1) * alpha
        L = float(np.hypot(*np.diff(c, axis=0).T).sum()) * len_
        t = np.full((self.h, self.w), 9, np.float32)
        q = self.px(c, 1)
        for i in range(0, len(q) - 1, 3):
            j = min(len(q) - 1, i + 3)
            cv2.line(t, tuple(map(int, q[i])), tuple(map(int, q[j])), self.t + L * i / len(q), int(w * self.k) + 6)
        on = m > self.lines * 0.6
        self.lt = np.where(m > 0.02, np.where(self.lines > 0.1, np.minimum(self.lt, t), t), self.lt)
        self.lc = np.where((on & (m > 0.02))[..., None], np.array(color, np.float32), self.lc)
        self.lines = np.maximum(self.lines, m)
        self.t += L
        if twice:  # 같은 자리를 한 번 더 그은 선
            self.line([(x + self.rng.normal() * twice, y + self.rng.normal() * twice) for x, y in pts], w * 0.7, color, alpha * 0.6, 0.3, smooth, taper, wobble)
        return c

    def shut(self, pts, *a, **kw):
        return self.line([*pts, pts[0]], *a, **kw)

    def wash(self, pts, color, alpha=0.3, smooth=False, late=0.0, fall=None):
        """색연필로 문지른 면. 선보다 조금 늦게 비스듬히 쓸고 지나가며 칠해집니다."""
        o = spline([*pts, pts[0]], 1.5) if smooth else np.array(pts, float)
        m = np.zeros((self.h, self.w), np.uint8)
        cv2.fillPoly(m, [self.px(o)], 255, cv2.LINE_AA, 4)
        m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.6)
        m *= np.clip(0.76 + self.rub * 0.2 + self.grain * 0.12, 0.1, 1.15) * alpha
        if fall:  # 아래로 갈수록 사라지는 면
            y = (np.arange(self.h) / self.k + self.box[1])[:, None]
            m *= np.clip((fall[1] - y) / (fall[1] - fall[0]), 0, 1) ** 1.2
        x0, y0 = o.min(0)
        x1, y1 = o.max(0)
        xx, yy = np.meshgrid(np.arange(self.w) / self.k + self.box[0], np.arange(self.h) / self.k + self.box[1])
        u = np.clip(((xx - x0) + (yy - y0) * 0.6) / max(1, (x1 - x0) + (y1 - y0) * 0.6), 0, 1) + self.rub * 0.03
        T = ((x1 - x0) + (y1 - y0)) * 1.1
        t = self.t + late + u.astype(np.float32) * T
        a = self.wash_
        out = m + a * (1 - m)
        self.wc = np.where((m > 0.004)[..., None], (np.array(color, np.float32) * m[..., None] + self.wc * (a * (1 - m))[..., None]) / np.maximum(out, 1e-4)[..., None], self.wc)
        self.wt = np.where(m > a * 0.8 + 0.004, t, self.wt)
        self.wash_ = np.minimum(out, 0.96)
        self.t += T * 0.3

    def hush(self, y0, y1):
        """y0 아래로 옅어지다 y1 에서 사라집니다."""
        y = (np.arange(self.h) / self.k + self.box[1])[:, None]
        a = np.clip((y1 - y) / (y1 - y0), 0, 1)
        self.lines *= a
        self.wash_ *= a

    def done(self):
        a = self.lines + self.wash_ * (1 - self.lines)
        rgb = (self.lc * self.lines[..., None] + self.wc * (self.wash_ * (1 - self.lines))[..., None]) / np.maximum(a, 1e-4)[..., None]
        t = np.where(self.lines > 0.12, self.lt, self.wt)
        used = a > 0.02
        t = np.clip(t / max(1e-3, np.quantile(t[used], 0.999)), 0, 1)
        t[~used] = 1
        # 투명한 자리에도 둘레의 색과 차례를 번지게 해 가장자리에 검은 띠가 생기지 않게 합니다
        near = cv2.dilate(rgb * used[..., None], np.ones((9, 9)))
        rgb = np.where(used[..., None], rgb, near)
        t = np.where(used, t, cv2.erode(t, np.ones((9, 9))))
        size = (self.w // SS, self.h // SS)
        f = lambda x: cv2.resize(x, size, interpolation=cv2.INTER_AREA)
        return np.dstack([np.clip(f(rgb.astype(np.float32)), 0, 255), f(a) * 255]).round().astype(np.uint8), (f(t) * 235).round().astype(np.uint8)


def piece(name, box, seed=3):
    def wrap(f):
        PIECES[name] = (box, seed, f)
        return f
    return wrap


box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
ring = lambda x, y, a, b=None, a0=0.0, a1=6.45, n=30: [(x + a * np.cos(t), y + (b or a) * np.sin(t)) for t in np.linspace(a0, a1, n)]


def leaf(d, x, y, deg, s, c, fat=0.28, alpha=0.5, base=False):
    a = np.deg2rad(deg)
    u, n = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
    o = np.array([x, y])
    q = [o, o + u * s * 0.45 + n * s * fat, o + u * s, o + u * s * 0.45 - n * s * fat]
    if base:
        d.wash(q, SHADE, 1.1, smooth=True)
    d.wash(q, c, alpha, smooth=True)
    d.shut(q, 0.7, taper=(0, 0))
    d.line([o, o + u * s * 0.78], 0.45, alpha=0.6)


def pot(d, x, y, w, h, c, base=False):
    q = [(x - w / 2, y - h), (x + w / 2, y - h), (x + w * 0.36, y), (x - w * 0.36, y)]
    if base:
        d.wash(q, SHADE, 1.2)
        d.wash(box(x - w * 0.58, y - h - 3, x + w * 0.58, y - h), SHADE, 1.2)
    d.wash(q, c, 0.5)
    d.shut(q, 0.95, smooth=False)
    r = box(x - w * 0.58, y - h - 3, x + w * 0.58, y - h)
    d.wash(r, c, 0.6)
    d.shut(r, 0.9, smooth=False)


@piece('pillow', (-82, -80, 30, 10), 4)
def _(d):
    """등 뒤에 비스듬히 세운 베개. 기대면 화면(scenery.ts)이 눌리고 부푼 모양으로 휘므로 둘레에 여백을 둡니다."""
    tilt = lambda q: [(x * 1.0 - 15.5 - y * 0.12, y * 1.16) for x, y in q]
    pillow = tilt([(-25, 0), (-27, -14), (-31, -30), (-34, -47), (-24, -45), (-8, -48), (10, -45), (20, -49), (18, -32), (15, -16), (18, 0), (4, 1), (-12, 0.4)])
    d.wash(pillow, LAV, 0.34, smooth=True)
    d.shut(pillow, 1.2, twice=0.5)
    for q in ([(-31, -44), (-24, -37), (-16, -34)], [(18, -46), (12, -38), (5, -35)], [(-23, -3), (-17, -10), (-9, -12)], [(14, -4), (10, -11)], [(-10, -24), (0, -21), (6, -24)]):
        d.line(tilt(q), 0.7, alpha=0.6)


@piece('creases', (-82, -80, 30, 10), 6)
def _(d):
    """베개가 눌리면 등이 닿은 쪽에서 퍼져 나가는 주름. 깊이 눌릴수록 차례대로 더 그어집니다."""
    for q in ([(-8, -34), (-20, -35), (-32, -40)], [(-8, -26), (-22, -24), (-37, -27)], [(-12, -46), (-22, -47), (-29, -52)], [(-10, -17), (-22, -14), (-33, -15)], [(-14, -30), (-26, -30), (-44, -34)], [(-14, -10), (-26, -7), (-40, -8)]):
        d.line(q, 0.85, alpha=0.72, taper=(0.05, 0.7))


@piece('bed', (-70, -8, 240, 44), 4)
def _(d):
    """침대. 요의 윗선과 흘러내리는 이불 주름 몇 줄뿐입니다."""
    top = [(-64, 6), (-50, 1.8), (-30, 1.2), (0, 0.6), (40, 1.4), (90, 0.4), (140, 1.6), (190, 0.8), (222, 2), (232, 7)]
    d.wash([*spline(top, 4), (236, 40), (-66, 40)], BLUE, 0.3, fall=(2, 38))
    d.line(top, 1.35, twice=0.35)
    d.line([(-64, 6), (-66, 14), (-65, 30)], 0.9, alpha=0.6)
    d.line([(232, 7), (235, 18), (234, 32)], 0.9, alpha=0.6)
    for q in ([(-54, 6), (-42, 9), (-33, 18), (-31, 32)], [(-24, 6), (-10, 9), (0, 18), (3, 32)], [(26, 5), (40, 9), (48, 20), (50, 34)], [(78, 6), (66, 11), (60, 22), (59, 33)], [(104, 5), (120, 9), (129, 20), (131, 35)], [(170, 6), (156, 11), (150, 21), (149, 32)], [(196, 5), (208, 10), (213, 20), (214, 30)]):
        d.line(q, 0.85, alpha=0.66, taper=(0.1, 0.6))
    for x, y in ((14, 14), (90, 16), (140, 13), (186, 16), (-32, 15), (222, 15), (74, 27), (170, 26), (108, 26), (30, 25)):  # 이불의 작은 꽃무늬
        for a in (0, 1.57):
            d.line([(x - 1.7 * np.cos(a + 0.5), y - 1.7 * np.sin(a + 0.5)), (x + 1.7 * np.cos(a + 0.5), y + 1.7 * np.sin(a + 0.5))], 0.75, OAT, 0.6, taper=(0, 0))
    d.hush(8, 40)


@piece('window', (40, -224, 236, -44), 5)
def _(d):
    """창문. 속은 비워 두고 풍경은 화면이 넣습니다."""
    for s, x in ((1, 44), (-1, 230)):  # 커튼 밑단
        d.line([(x, -50), (x + s * 5, -48.6), (x + s * 10, -50.4), (x + s * 16, -49)], 0.9)
    for q, w in ((box(60, -208, 214, -60), 1.5), (box(64.5, -203.5, 209.5, -62), 0.9)):
        d.shut(q, w, smooth=False, twice=0.3)
    d.wash([*box(60, -208, 214, -60), (60, -208), (64.5, -203.5), (64.5, -62), (209.5, -62), (209.5, -203.5), (64.5, -203.5)], WOOD, 0.42)
    d.wash(box(134.6, -203, 139.4, -62), SHADE, 1.2)
    d.wash(box(134.6, -203, 139.4, -62), WOOD, 0.46)
    d.line([(134.6, -203), (134.6, -62)], 1)
    d.line([(139.4, -203), (139.4, -62)], 1)
    d.line([(142.6, -134), (142.6, -126)], 1.5)
    d.wash(box(52, -60, 222, -54), WOOD, 0.55)
    d.shut(box(52, -60, 222, -54), 1.2, smooth=False, twice=0.25)
    for a, b in ((62, 96), (118, 150), (176, 206)):
        d.line([(a, -57.4), (b, -56.6)], 0.5, alpha=0.5)
    # 커튼
    d.line([(43, -215), (233, -216)], 1.6)
    for s, x in ((1, 47), (-1, 227)):
        out = [(x, -214), (x - s * 1.5, -150), (x - s * 0.5, -104), (x - s * 3, -50)]
        inn = [(x + s * 17, -214), (x + s * 14, -160), (x + s * 5, -112), (x + s * 9, -80), (x + s * 13, -50)]
        d.wash([*spline(out, 3), *spline(inn, 3)[::-1]], OAT, 0.3)
        d.line(out, 1.05)
        d.line(inn, 1.05)
        for f in (0.3, 0.55, 0.78):
            d.line([(a[0] * (1 - f) + b[0] * f, a[1]) for a, b in zip(out, [inn[0], inn[1], inn[2], inn[4]])], 0.65, alpha=0.6)
        d.line([(x - s * 1.5, -106), (x + s * 2, -103), (x + s * 6, -107)], 1.7, OCHRE)
        for i in range(4):
            d.shut(ring(x + s * (2 + i * 4.3), -216, 1.5, n=9)[:-1], 0.6)


@piece('pots', (166, -106, 222, -56), 6)
def _(d):
    """창턱의 화분 둘"""
    flowers = [(192, -90), (201, -97), (210, -90), (197, -82), (207, -81)]
    for x, y in flowers:
        d.line([(201, -73), ((201 + x) / 2, (-73 + y) / 2 + 2), (x, y)], 0.8, SAGE)
    for i in range(9):
        a = -90 + (i - 4) * 27
        leaf(d, 201 + np.cos(np.deg2rad(a)) * 4, -75, a, 9.5 + (i % 3) * 2, MOSS, alpha=0.7, base=True)
    for k, (x, y) in enumerate(flowers):
        for i in range(5):
            t = k + i * 1.257
            p = ring(x + np.cos(t) * 2.7, y + np.sin(t) * 2.4, 2.1, 1.9, n=9)[:-1]
            d.wash(p, CLAY if k % 2 else (232, 146, 92), 0.85, smooth=True)
            d.shut(p, 0.55, alpha=0.8)
        d.wash(ring(x, y, 1.3, n=9), OCHRE, 0.95)
    pot(d, 201, -60, 18, 12, CLAY, True)
    for a in np.linspace(-165, -15, 7):
        leaf(d, 178, -70, a, 8.5, SAGE, 0.3, 0.65, True)
    pot(d, 178, -60, 12, 8, OAT, True)


@piece('lamp', (180, -186, 236, 0), 7)
def _(d):
    """키 큰 등"""
    d.line([(207, -139), (207, 3)], 1.7, taper=(0, 0))
    d.line([(209.4, -139), (209.2, 3)], 0.8, alpha=0.7, taper=(0, 0))
    shade = [(196, -178), (219, -178), (230, -138), (185, -138)]
    d.wash(shade, OCHRE, 0.75)
    d.shut(shade, 1.4, smooth=False, twice=0.35)
    for i in range(1, 6):
        u = i / 6
        d.line([(196 + 23 * u, -177), (185 + 45 * u, -139)], 0.55, alpha=0.5)
    d.line([(214, -138), (214.6, -122)], 0.7)
    d.wash(ring(214.6, -120, 1.8, n=12), OCHRE, 0.9)
    SPOTS['lamp'] = [207, -142]


@piece('shelf', (88, -200, 184, -104), 8)
def _(d):
    """벽에 건 책장 두 칸"""
    r = d.rng
    for y, x0, x1 in ((-152, 92, 180), (-110, 100, 180)):
        d.wash(box(x0, y, x1, y + 3.6), WOOD, 0.6)
        d.shut(box(x0, y, x1, y + 3.6), 1.15, smooth=False)
    tones = [CLAY, BLUE, OCHRE, SAGE, LAV, ROSE, OAT, SKY]

    def books(x, y, n, lean=False):
        for i in range(n):
            w, h = r.uniform(3.8, 6.4), r.uniform(19, 29)
            s = 6 if lean and i == n - 1 else 0
            q = [(x + s, y - h), (x + w + s, y - h + s * 0.2), (x + w, y), (x, y)]
            d.wash(q, tones[(i * 3 + n) % 8], 0.62)
            d.shut(q, 0.85, smooth=False)
            d.line([(x + 1.2 + s * 0.8, y - h * 0.78), (x + w - 1.2 + s * 0.8, y - h * 0.78)], 0.6, alpha=0.7)
            x += w + 0.5
        return x

    books(95, -152, 7, True)
    pot(d, 146, -152, 11, 9, CLAY)
    for a, q in ((0, [(144, -164), (136, -166), (133, -156), (134, -144), (131, -132)]), (1, [(148, -164), (156, -168), (160, -158), (158, -146)])):
        d.line(q, 0.8, SAGE)
        c = spline(q, 3)
        for i, (x, y) in enumerate(c[2::3]):
            leaf(d, x, y, 40 + (i % 2) * 110, 6, MOSS, 0.34, 0.6)
    q = box(164, -174, 177, -153)
    d.wash(q, OAT, 0.35)
    d.shut(q, 1.1, smooth=False)
    d.shut(box(166.4, -171.4, 174.6, -155.6), 0.6, smooth=False)
    d.wash([(166.4, -155.6), (169, -164), (171.5, -160), (174.6, -165), (174.6, -155.6)], SAGE, 0.7)
    books(104, -110, 4)
    q = [(130, -110), (129, -119), (132, -128), (131, -137), (135.5, -132), (140, -132), (144, -137), (143.5, -128), (146.5, -119), (146, -110)]
    d.wash(q, LAV, 0.5)
    d.shut(q, 1, smooth=False)  # 고양이 장식
    d.line([(135.5, -126), (136.5, -125)], 0.9)
    d.line([(140, -126), (141, -125)], 0.9)
    books(153, -110, 5)


@piece('tree', (122, -206, 242, 0), 9)
def _(d):
    """크리스마스 트리. 불빛은 화면이 깜박입니다."""
    r = d.rng
    cx = 184
    d.wash(box(cx - 4.5, -20, cx + 4.5, 6), WOOD, 0.7)
    for x in (-4.5, 4.5):
        d.line([(cx + x, -21), (cx + x, 6)], 1)
    tiers = [(-22, 47, -84), (-60, 38, -120), (-98, 28, -152), (-134, 18, -184)]
    for y, w, top in tiers:
        edge = [(cx, top)]
        n = 5
        left = [(cx - w * (i + 1) / n * (1 if i < n - 1 else 1.02), top + (y - top) * ((i + 1) / n) ** 0.92 + (2.5 if i % 2 else -1.5)) for i in range(n)]
        low = [(cx - w * 0.72, y - 3), (cx - w * 0.42, y + 3.4), (cx - w * 0.16, y - 2), (cx + w * 0.12, y + 3.6), (cx + w * 0.42, y - 2), (cx + w * 0.72, y + 3)]
        right = [(2 * cx - x, yy + 1) for x, yy in left[::-1]]
        q = [*edge, *left, *low, *right]
        d.wash(q, (96, 134, 104), 0.62)
        d.wash([(x * 0.94 + cx * 0.06 + w * 0.05, yy) for x, yy in q], MOSS, 0.2)
    for y, w, top in tiers:
        for i in range(int(w * 1.25)):  # 바늘잎
            u, v = r.uniform(-1, 1), r.uniform(0.12, 1.03) ** 0.8
            x, yy = cx + u * w * v, top + (y - top) * v
            s = r.uniform(5, 9)
            a = np.pi / 2 - u * 0.95 + r.normal() * 0.15
            d.line([(x, yy - s * 0.4), (x + np.cos(a) * s * 0.6, yy + np.sin(a) * s * 0.2), (x + np.cos(a) * s, yy + np.sin(a) * s * 0.6)], 0.85, (176, 200, 172) if r.random() < 0.6 else CHALK, 0.62, 0.35)
    for a, b, y0, sag in ((-14, 17, -146, 6), (-27, 26, -112, 8), (-36, 37, -74, 9), (-44, 45, -34, 9)):  # 감아 내린 줄
        d.line([(cx + a, y0), (cx + (a + b) / 2, y0 + sag + 3), (cx + b, y0 - 5)], 1.2, OCHRE, 0.85)
    star = [(cx + (9.5 if i % 2 == 0 else 4.2) * np.sin(i * np.pi / 5), -190 - (9.5 if i % 2 == 0 else 4.2) * np.cos(i * np.pi / 5)) for i in range(10)]
    d.wash(star, OCHRE, 0.95)
    d.shut(star, 1.1, smooth=False)
    for x, w, h, c, b in ((128, 24, 13, ROSE, OAT), (213, 20, 17, SKY, OCHRE)):  # 선물
        q = box(x, -h - 1, x + w, 7)
        d.wash(q, c, 0.72)
        d.shut(q, 1.1, smooth=False)
        m = x + w / 2
        d.line([(m, -h - 1), (m, 7)], 2.2, b, 0.9, taper=(0, 0))
        for s in (-1, 1):
            d.shut([(m, -h - 1), (m + s * 6, -h - 7), (m + s * 7, -h - 2)], 0.9)
    SPOTS['tree'] = [[round(cx + x, 1), y] for x, y in ((-12, -143), (3, -138.5), (14, -148), (-24, -107), (-9, -103), (8, -104), (23, -114), (-33, -69), (-17, -64), (2, -63), (20, -68), (34, -77), (-41, -29), (-24, -24), (-3, -22), (18, -25), (39, -36))]
    SPOTS['star'] = [cx, -190]


def ball(i, x, y, c, s, string):
    """트리의 방울. 고양이가 툭 치면 흔들리도록 하나씩 따로 그립니다. 실의 끝이 매달린 자리입니다."""
    SPOTS.setdefault('balls', []).append([x, y, string + s])

    @piece(f'ball{i}', (x - 6, y - s - string - 1, x + 6, y + 6), 50 + i)
    def _(d):
        d.line([(x, y - s - string), (x + 0.3, y - s - string / 2), (x, y - s)], 0.6, alpha=0.8, taper=(0, 0))
        d.line([(x - 1.1, y - s - 0.4), (x + 1.1, y - s - 0.4)], 1.7, OCHRE, 0.95, taper=(0, 0))
        d.wash(ring(x, y, s), SHADE, 0.9)
        d.wash(ring(x, y, s), c, 0.92)
        d.shut(ring(x, y, s, n=16)[:-1], 0.85)
        d.line([(x - s * 0.4, y - s * 0.4), (x - s * 0.1, y - s * 0.6)], 0.8, (255, 255, 255))


# 앞의 둘은 고양이의 앞발이 닿는 자리에 있습니다(home.ts 의 tap)
for i, (x, y, c, s, string) in enumerate(((177.5, -38, SKY, 4, 6), (165, -19, LAV, 3.6, 4.5), (175, -128, ROSE, 3.2, 2.5), (195, -120, SKY, 2.9, 2.5), (165, -92, CLAY, 3.6, 2.5), (190, -90, OCHRE, 3.3, 2.5), (207, -84, LAV, 3.2, 2.5), (154, -50, OCHRE, 3.5, 2.5), (183, -58, ROSE, 3.6, 2.5), (201, -54, CLAY, 3.4, 2.5), (219, -44, OCHRE, 3.5, 2.5), (199, -20, SKY, 3.5, 2.5))):
    ball(i, x, y, c, s, string)


@piece('bulbs', (-34, -226, 238, -172), 10)
def _(d):
    """머리 위에 걸친 전구 줄"""
    wire = [(-30, -222), (0, -204), (36, -197), (74, -205), (104, -220), (134, -203), (168, -196), (204, -205), (234, -223)]
    q = d.line(wire, 0.95, alpha=0.8)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
    SPOTS['bulbs'] = []
    for i, at in enumerate(np.arange(10, s[-1] - 4, 17.5)):
        x, y = q[np.searchsorted(s, at)]
        d.line([(x, y), (x, y + 2.6)], 1.7, taper=(0, 0))
        o = [(x - 1.6, y + 2.6), (x + 1.6, y + 2.6), (x + 3.4, y + 6.8), (x, y + 11), (x - 3.4, y + 6.8)]
        d.wash(o, OCHRE, 0.8, smooth=True)
        d.shut(o, 0.8)
        SPOTS['bulbs'].append([round(float(x), 1), round(float(y + 7), 1)])


@piece('posters', (92, -198, 186, -112), 11)
def _(d):
    """벽에 붙인 포스터 두 장"""
    a = [(97, -186), (133, -188), (135, -136), (99, -134)]
    d.wash(a, BLUE, 0.34)
    d.shut(a, 1.2, smooth=False, twice=0.3)
    d.wash(ring(120, -172, 7), OCHRE, 0.9)
    d.shut(ring(120, -172, 7, n=18)[:-1], 0.8)
    hill = [(99, -146), (108, -157), (115, -150), (124, -160), (134, -148)]
    d.wash([*hill, (135, -136), (99, -134)], SAGE, 0.6)
    d.line(hill, 1)
    for x, y in ((104, -178), (110, -168), (129, -182)):
        d.line([(x - 1.4, y), (x + 1.4, y)], 0.7)
        d.line([(x, y - 1.4), (x, y + 1.4)], 0.7)
    b = [(146, -180), (180, -177), (177, -129), (143, -132)]
    d.wash(b, CLAY, 0.36)
    d.shut(b, 1.2, smooth=False, twice=0.3)
    d.wash(ring(161.5, -157, 11.5), (30, 28, 34), 0.7)  # 레코드판
    for r in (11.5, 8.6, 6):
        d.shut(ring(161.5, -157, r, n=22)[:-1], 0.8 if r > 11 else 0.5, alpha=0.8)
    d.wash(ring(161.5, -157, 3.6), OCHRE, 0.95)
    d.line([(150, -139), (171, -137)], 1.2)
    d.line([(153, -134.6), (166, -133.6)], 0.8)
    for x, y in ((100, -186), (131, -187), (149, -179), (177, -176.5)):  # 붙임 테이프
        d.wash(box(x - 3.4, y - 2, x + 3.4, y + 2), OAT, 0.75)


@piece('plant', (164, -106, 250, 0), 12)
def _(d):
    """잎이 넓은 화분"""
    for x, y, deg, s in ((196, -68, -128, 26), (222, -72, -58, 24), (209, -80, -92, 21), (190, -48, -168, 22), (228, -52, -12, 20)):
        d.line([(209, -22), ((209 + x) / 2, (-22 + y) / 2 - 4), (x, y)], 1)
        a = np.deg2rad(deg)
        u, n = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
        o = np.array([x, y])
        q = [o - u * s * 0.1, o + n * s * 0.34 - u * s * 0.06, o + u * s * 0.35 + n * s * 0.44, o + u * s * 0.5 + n * s * 0.2, o + u * s * 0.72 + n * s * 0.27, o + u * s, o + u * s * 0.72 - n * s * 0.27, o + u * s * 0.5 - n * s * 0.2, o + u * s * 0.35 - n * s * 0.44, o - n * s * 0.34 - u * s * 0.06]
        d.wash(q, MOSS, 0.6, smooth=True)
        d.shut(q, 1)
        d.line([o, o + u * s * 0.86], 0.6, alpha=0.7)
    pot(d, 209, 7, 27, 24, OAT)
    d.line([(199, -9), (204, -5), (209, -9), (214, -5), (219, -9)], 1, CLAY)


@piece('moon', (96, -226, 238, -106), 13)
def _(d):
    """잠들 때 걸리는 달과 별"""
    x, y, r = 176, -164, 25
    out = ring(x, y, r, a0=-0.95, a1=2.75 + 0.6, n=26)
    inn = ring(x + 11, y - 8.5, r * 0.8, a0=2.72, a1=-0.52, n=18)
    q = [*[(x + r * np.cos(t), y + r * np.sin(t)) for t in np.linspace(0.62, 4.42, 28)], *[(x + 13 + r * 0.86 * np.cos(t), y - 11 + r * 0.86 * np.sin(t)) for t in np.linspace(3.72, 1.32, 20)]]
    d.wash(q, OCHRE, 0.85)
    d.shut(q, 1.3, smooth=False, twice=0.3)
    for a, b in (((155, -160), (158, -152)), ((163, -146), (168, -143))):
        d.line([a, b], 0.8, alpha=0.6)
    for x, y, s, up in ((120, -184, 5, 1), (138, -150, 4, 0), (222, -176, 5.4, 1), (208, -134, 3.8, 0), (146, -206, 3.4, 0), (112, -140, 3.4, 0), (200, -210, 4, 1)):
        if up:
            d.line([(x, -224), (x, y - s)], 0.45, alpha=0.5)
        q = [(x + (s if i % 2 == 0 else s * 0.42) * np.sin(i * np.pi / 4), y - (s if i % 2 == 0 else s * 0.42) * np.cos(i * np.pi / 4)) for i in range(8)]
        d.wash(q, OAT, 0.85)
        d.shut(q, 0.7, smooth=False)
    c = [(182, -122), (186, -131), (196, -130), (201, -137), (212, -134), (216, -126), (226, -124), (228, -117), (204, -115), (186, -116)]
    d.wash(c, LAV, 0.5, smooth=True)
    d.shut(c, 1)
    SPOTS['stars'] = [[120, -184], [138, -150], [222, -176], [208, -134], [146, -206], [112, -140], [200, -210]]


@piece('screen', (84, -226, 226, -104), 14)
def _(d):
    """벽에 늘어뜨린 영화 화면. 속은 비워 둡니다."""
    d.line([(88, -206), (222, -207)], 2.4)
    for x in (104, 206):
        d.line([(x, -224), (x, -207)], 0.6, alpha=0.7)
    q = [(92, -205), (218, -206), (217, -118), (93, -117)]
    d.wash(q, OAT, 0.2)
    d.shut(q, 1.2, smooth=False, twice=0.3)
    d.line([(91, -115), (219, -116)], 2.2)
    d.line([(155, -115), (155, -110)], 0.7)
    d.shut(ring(155, -108.4, 1.8, n=10)[:-1], 0.7)


@piece('clouds', (84, -228, 240, -96), 21)
def _(d):
    """실에 매단 종이 구름과 해"""
    def cloud(x, y, s, c, string=True):
        q = [(x - 17 * s, y + 5 * s), (x - 16 * s, y - 2 * s), (x - 9 * s, y - 4 * s), (x - 5 * s, y - 11 * s), (x + 4 * s, y - 11 * s), (x + 8 * s, y - 5 * s), (x + 15 * s, y - 4 * s), (x + 17 * s, y + 3 * s), (x + 11 * s, y + 7 * s), (x - 4 * s, y + 6.4 * s)]
        if string:
            d.line([(x, -226), (x + 0.4, y - 11 * s)], 0.5, alpha=0.55)
        d.wash(q, c, 0.4, smooth=True)
        d.shut(q, 1.15, twice=0.3)
        d.line([(x - 8 * s, y + 1.5 * s), (x - 3 * s, y + 2.6 * s), (x + 3 * s, y + 1.4 * s)], 0.6, alpha=0.5)
    d.line([(196, -226), (196.4, -196)], 0.5, alpha=0.55)
    d.wash(ring(196, -183, 12), OCHRE, 0.8)
    d.shut(ring(196, -183, 12, n=22)[:-1], 1.1, twice=0.3)
    for i in range(10):
        a = i * np.pi / 5 + 0.2
        d.line([(196 + 15 * np.cos(a), -183 + 15 * np.sin(a)), (196 + 19.5 * np.cos(a), -183 + 19.5 * np.sin(a))], 0.9)
    cloud(132, -186, 1.15, OAT)
    cloud(216, -138, 0.95, LAV)
    cloud(156, -124, 0.72, BLUE)


@piece('beam', (-44, -222, 236, 4), 22)
def _(d):
    """작은 스탠드와 벽에 비친 둥근 불빛. 그림자놀이의 무대입니다."""
    d.wash(ring(172, -150, 55, 57, n=40), (226, 204, 160), 0.62, smooth=True)
    d.wash([(-19, -21), (134, -190), (146, -99)], (226, 204, 160), 0.09)
    for a0, a1 in ((-2.2, -0.4), (0.1, 1.7), (2.2, 3.7)):
        d.line(ring(172, -150, 55, 57, a0, a1), 0.8, alpha=0.5)
    d.line([(-34, 1), (-20, 1)], 2)
    d.line([(-27, 0), (-31, -9), (-26, -17)], 1.2)
    shade = [(-29, -16), (-23, -23), (-14, -23.5), (-20, -12.5)]
    d.wash(shade, OCHRE, 0.85)
    d.shut(shade, 1.1, smooth=False)


@piece('sketches', (92, -224, 236, -168), 23)
def _(d):
    """벽 위쪽에 붙인 낙서 몇 장"""
    for i, (x, y, w, h, c) in enumerate(((100, -212, 25, 32, OAT), (134, -216, 31, 24, BLUE), (174, -211, 23, 30, LAV), (206, -215, 26, 25, OAT))):
        k = (1.2, -1, 0.8, -1.4)[i]
        q = [(x, y + k), (x + w, y - k), (x + w + k * 0.6, y + h - k), (x + k * 0.6, y + h + k)]
        d.wash(q, c, 0.32)
        d.shut(q, 1, smooth=False, twice=0.25)
        d.wash(box(x + w / 2 - 4, y - 2.4, x + w / 2 + 4, y + 1.6), CLAY, 0.6)
    d.line([(106, -186), (111, -196), (115, -190), (120, -200)], 0.8)
    d.shut(ring(113, -204, 2.6, n=12)[:-1], 0.7)
    d.line([(139, -201), (145, -206), (152, -204), (158, -199), (162, -203), (161, -196), (150, -196), (139, -201)], 0.8)
    for x, y in ((181, -196), (189, -200), (185, -188)):
        d.shut(ring(x, y, 2.4, n=12)[:-1], 0.7)
    d.line([(211, -196), (217, -206), (222, -198), (226, -203)], 0.8)


@piece('washing', (84, -224, 240, -126), 24)
def _(d):
    """햇볕에 널어 둔 양말과 티셔츠"""
    rope = [(86, -204), (124, -196), (164, -193), (204, -197), (238, -206)]
    d.line(rope, 1.1)
    y = lambda x: float(np.interp(x, [q[0] for q in rope], [q[1] for q in rope]))
    def peg(x):
        d.wash(box(x - 1.3, y(x) - 4, x + 1.3, y(x) + 4), WOOD, 0.9)
        d.shut(box(x - 1.3, y(x) - 4, x + 1.3, y(x) + 4), 0.6, smooth=False)
    x, o = 164, y(164)
    tee = [(x - 11, o + 1), (x - 5, o + 4), (x + 5, o + 4), (x + 11, o + 1), (x + 24, o + 12), (x + 18, o + 20), (x + 13, o + 16), (x + 13.6, o + 46), (x - 13, o + 46.6), (x - 13, o + 16), (x - 18, o + 20), (x - 24, o + 12)]
    d.wash(tee, SAGE, 0.5)
    d.shut(tee, 1.15, smooth=False, twice=0.3)
    for i in range(3):
        d.line([(x - 12, o + 24 + i * 6), (x + 12.6, o + 23.6 + i * 6)], 0.8, OAT, 0.8)
    for sx, c, f in ((108, CLAY, 1), (124, CLAY, 1), (206, LAV, -1), (222, OCHRE, -1)):
        o = y(sx)
        sock = [(sx - 4.6, o + 1), (sx + 4.6, o + 1), (sx + 4.6, o + 18), (sx + 4 + 8 * (f > 0), o + 25), (sx + 2 + 7 * (f > 0), o + 30), (sx - 2 - 7 * (f < 0), o + 30), (sx - 4 - 8 * (f < 0), o + 25), (sx - 4.6, o + 18)]
        d.wash(sock, c, 0.5)
        d.shut(sock, 1)
        d.line([(sx - 4.4, o + 6), (sx + 4.4, o + 6)], 0.8, OAT)
        peg(sx)
    for sx in (154, 174):
        peg(sx)


@piece('kitchen', (92, -224, 238, -92), 25)
def _(d):
    """한밤의 작은 부엌. 벽시계와 선반, 걸어 둔 국자와 냄비"""
    d.wash(ring(121, -184, 17), OAT, 0.35)
    d.shut(ring(121, -184, 17, n=26)[:-1], 1.3, twice=0.35)
    for i in range(12):
        a = i * np.pi / 6
        d.line([(121 + 13.4 * np.sin(a), -184 - 13.4 * np.cos(a)), (121 + 15 * np.sin(a), -184 - 15 * np.cos(a))], 0.7)
    d.line([(121, -184), (124.4, -192)], 1.4)
    d.line([(121, -184), (110.6, -184.6)], 1)
    d.wash(box(152, -164, 234, -160), WOOD, 0.75)
    d.shut(box(152, -164, 234, -160), 1.1, smooth=False)
    pot = [(160, -186), (188, -186), (186, -165), (162, -165)]
    d.wash(pot, OCHRE, 0.6)
    d.shut(pot, 1.15, smooth=False)
    d.line([(157, -186.6), (191, -186.6)], 1.5)
    d.line([(170, -188), (171, -191.6), (177, -191.6), (178, -188)], 1)
    d.line([(160, -180), (155, -181), (155, -176), (161, -175)], 0.9)
    d.line([(160, -146), (230, -146.6)], 1)
    for x in (172, 192, 216):
        d.line([(x, -146), (x, -142)], 0.8)
    d.line([(172, -142), (172, -121)], 1.1)
    d.wash([(166, -121), (178, -121), (176, -114), (168, -114)], OAT, 0.6)
    d.shut([(166, -121), (178, -121), (176, -114), (168, -114)], 1)
    d.line([(192, -142), (192, -124)], 1.1)
    d.shut([(188, -124), (196, -124), (196, -111), (188, -111)], 1, smooth=False)
    for x in (190.6, 193.4):
        d.line([(x, -122), (x, -113)], 0.6)
    d.line([(216, -142), (216, -134)], 1.1)
    d.wash(ring(216, -122, 12), CLAY, 0.4)
    d.shut(ring(216, -122, 12, n=22)[:-1], 1.1)
    d.shut(ring(216, -122, 9, n=18)[:-1], 0.6, alpha=0.6)


def cup(name, x, h, c, seed):
    """부엌 선반의 컵. 고양이가 떨어뜨릴 수 있게 하나씩 따로 그립니다."""
    @piece(name, (x - 8, -168 - h, x + 8, -162), seed)
    def _(d):
        d.wash(box(x - 4.6, -165 - h, x + 4.6, -165), c, 0.55)
        d.shut(box(x - 4.6, -165 - h, x + 4.6, -165), 1, smooth=False)
        d.line([(x - 5, -165 - h), (x + 5, -165 - h)], 1.8, taper=(0, 0))


cup('cup1', 199, 17, CLAY, 31)
cup('cup2', 211, 13, SAGE, 32)
cup('cup3', 223, 20, BLUE, 33)


@piece('snaps', (84, -224, 240, -140), 26)
def _(d):
    """줄에 집어 둔 사진들. 가운데 한 자리는 새 사진 몫으로 비워 둡니다."""
    rope = [(86, -212), (124, -204), (162, -201), (202, -205), (238, -214)]
    d.line(rope, 1)
    y = lambda x: float(np.interp(x, [q[0] for q in rope], [q[1] for q in rope]))
    for x, k, c in ((106, -1.6, BLUE), (133, 1.2, OCHRE), (194, -1, SAGE), (222, 1.8, LAV)):
        o = y(x) + 1
        q = [(x - 10.5 + k, o), (x + 10.5 + k, o + k * 0.5), (x + 10.5 - k, o + 26), (x - 10.5 - k, o + 25.4)]
        d.wash(q, OAT, 0.7)
        d.shut(q, 1, smooth=False)
        r = box(x - 8, o + 3, x + 8, o + 18)
        d.wash(r, c, 0.75)
        d.shut(r, 0.6, smooth=False)
        if x == 106:
            d.line([(99, o + 14), (104, o + 8), (107, o + 12), (110, o + 7), (113.6, o + 14)], 0.7)
        elif x == 133:
            d.shut(ring(133, o + 10, 3.4, n=14)[:-1], 0.7)
        elif x == 194:
            d.line([(194, o + 17), (194, o + 9)], 0.7)
            d.shut(ring(194, o + 8, 3.6, 3, n=12)[:-1], 0.7)
        else:
            d.line([(215, o + 13), (219, o + 11), (223, o + 13), (229, o + 11)], 0.7)
        d.wash(box(x - 1.4, o - 5, x + 1.4, o + 3), WOOD, 0.95)
        d.shut(box(x - 1.4, o - 5, x + 1.4, o + 3), 0.6, smooth=False)


@piece('hearth', (120, -190, 240, 4), 27)
def _(d):
    """벽난로. 불꽃은 화면이 피웁니다."""
    out = [(134, -100), (232, -100), (232, 3), (134, 3)]
    d.wash(out, CLAY, 0.34)
    d.line([(134, 3), (134, -100)], 1.3)
    d.line([(232, -100), (232, 3)], 1.3)
    d.wash(box(126, -109, 240, -100), WOOD, 0.8)
    d.shut(box(126, -109, 239, -100), 1.3, smooth=False, twice=0.3)
    arch = [(152, 3), (152, -56), (158, -70), (172, -77), (194, -77), (208, -70), (214, -56), (214, 3)]
    d.wash(arch, (34, 26, 26), 0.95)
    d.line(arch, 1.3, twice=0.3)
    for i, yy in enumerate((-86, -72, -58, -44, -30, -16)):
        for x0, x1 in ((135, 150), (216, 231)):
            d.line([(x0, yy), (x1, yy + 0.4)], 0.6, alpha=0.6)
            xm = (x0 + x1) / 2 + (3 if i % 2 else -3)
            d.line([(xm, yy), (xm, yy + 13)], 0.6, alpha=0.6)
    for a, b in (((166, -2), (202, -10)), ((164, -10), (200, -1))):  # 장작
        d.line([a, b], 6.4, WOOD, 0.95, taper=(0, 0))
        d.line([(a[0], a[1] - 2.8), (b[0], b[1] - 2.8)], 0.7, alpha=0.7)
    pot_ = [(144, -109), (146, -121), (155, -121), (157, -109)]
    d.wash(pot_, SAGE, 0.6)
    d.shut(pot_, 1, smooth=False)
    for x, y, g in ((147, -132, -104), (152, -137, -88), (156, -130, -66)):
        leaf(d, 150.5, -121, g, 14, MOSS)
    d.shut(box(176, -138, 206, -110), 1.1, smooth=False)
    d.wash(box(176, -138, 206, -110), OAT, 0.4)
    d.line([(181, -116), (187, -126), (192, -119), (197, -128), (202, -116)], 0.8)
    for x, h in ((217, 12), (226, 8)):
        d.wash(box(x - 2.6, -109 - h, x + 2.6, -109), OAT, 0.8)
        d.shut(box(x - 2.6, -109 - h, x + 2.6, -109), 0.9, smooth=False)
        d.line([(x, -109 - h), (x, -112 - h)], 0.6)
    SPOTS['candles'] = [[217, -126], [226, -122]]
    SPOTS['fire'] = [183, -14]


def main():
    made = {}
    for name, (b, seed, f) in PIECES.items():
        d = Draft(b, seed)
        f(d)
        made[name] = (b, *d.done())
    width, pad, x, y, row = 2040, 6, 0, 0, 0
    spot = []
    for name, (b, im, t) in sorted(made.items(), key=lambda q: -q[1][1].shape[0]):
        h, w = t.shape
        if x + w > width:
            x, y, row = 0, y + row + pad, 0
        spot.append((name, b, im, t, x, y))
        x, row = x + w + pad, max(row, h)
    height = y + row
    art, order = np.zeros((height, width, 4), np.uint8), np.full((height, width), 255, np.uint8)
    atlas = {}
    for name, b, im, t, x, y in spot:
        h, w = t.shape
        art[y:y + h, x:x + w], order[y:y + h, x:x + w] = im, t
        atlas[name] = {'uv': [round(v, 5) for v in (x / width, y / height, w / width, h / height)], 'box': b}
    from PIL import Image
    if len(sys.argv) > 1:
        bg = Image.new('RGB', (width, height), (18, 17, 16))
        bg.paste(Image.fromarray(art), (0, 0), Image.fromarray(art))
        bg.save(sys.argv[1])
        return print(width, height)
    Image.fromarray(art).save(ROOT / 'public/home/scenery.webp', quality=58, method=6, alpha_quality=62)
    Image.fromarray(order).save(ROOT / 'public/home/scenery-order.webp', quality=72, method=6)
    (ROOT / 'src/components/room/scenery.json').write_text(json.dumps({'pieces': atlas, 'spots': SPOTS}, separators=(',', ':')).replace('},"', '},\n"') + '\n')


main()
