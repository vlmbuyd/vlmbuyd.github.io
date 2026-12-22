"""
붓펜으로 그은 듯한 잉크 그림을 만드는 작은 붓. 소개 페이지의 초상화(portrait.py)가 씁니다.
선은 눌러 쓴 자리에서 굵어지고 끝에서 가늘어지며, 넓은 면과 머리카락은 마른 붓자국처럼 종이가 비쳐 보입니다.
색은 design-system/tokens.ts 의 밝은 종이(paperRaised)와 먹(ink), 그리고 색연필 두 가지(OCHRE, BLUE)만 씁니다. 난수의 씨앗이 정해져 있어 언제 만들어도 같은 그림입니다.
필요한 것: numpy, opencv-python-headless
"""
import re

import cv2
import numpy as np

PAPER = (251, 248, 241)
INK = (28, 27, 25)
OCHRE = (221, 184, 119)
BLUE = (143, 166, 236)


def spline(pts, step=3.0):
    """점들을 지나는 부드러운 곡선 (Catmull-Rom)"""
    p = np.array(pts, float)
    if len(p) == 2:
        n = max(2, int(np.hypot(*(p[1] - p[0])) / step))
        return p[0] + (p[1] - p[0]) * np.linspace(0, 1, n)[:, None]
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        n = max(2, int(np.hypot(*(c - b)) / step))
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack([*out, p[-2][None]])


def svg(d, at=lambda p: p, n=14):
    """연필 낙서(Sitter.tsx)에서 쓰는 SVG 길(M, L, Q, C, Z)을 점으로 풉니다."""
    out, cur = [], None
    for cmd, nums in re.findall(r'([MLQCZ])([^MLQCZ]*)', d):
        v = np.array([float(x) for x in re.findall(r'-?\d+\.?\d*', nums)]).reshape(-1, 2)
        if cmd == 'Z':
            out.append(out[0])
            continue
        k = {'M': 1, 'L': 1, 'Q': 2, 'C': 3}[cmd]
        for i in range(0, len(v), k):
            q = v[i:i + k]
            if cmd in 'ML':
                out += [q[0]] if cur is None else [cur + (q[0] - cur) * u for u in np.linspace(0, 1, 6)[1:]]
            else:
                c = [cur, *q] if k == 3 else [cur, cur + (q[0] - cur) * 2 / 3, q[1] + (q[0] - q[1]) * 2 / 3, q[1]]
                out += list(bezier(c, np.linspace(0, 1, n))[1:])
            cur = q[-1]
    return at(np.array(out))


def bezier(c, t):
    c = np.array(c, float)
    t = np.asarray(t)[:, None]
    return (1 - t) ** 3 * c[0] + 3 * (1 - t) ** 2 * t * c[1] + 3 * (1 - t) * t * t * c[2] + t**3 * c[3]


class Sheet:
    """그림 한 겹. box 는 그림 좌표 (x0, y0, x1, y1), scale 은 한 칸을 몇 픽셀로 그릴지입니다."""

    def __init__(self, box, scale=2.0, seed=6, ss=2):
        self.box, self.scale, self.ss = box, scale, ss
        self.k = scale * ss
        self.w = int((box[2] - box[0]) * self.k)
        self.h = int((box[3] - box[1]) * self.k)
        self.rng = np.random.default_rng(seed)
        self.ink = np.zeros((self.h, self.w), np.uint8)  # 먹
        self.cover = np.zeros((self.h, self.w), np.uint8)  # 종이든 먹이든 칠해진 곳
        self.hue = np.full((self.h, self.w, 3), PAPER, np.uint8)  # 먹 아래에 비치는 종이와 색연필
        n = self.rng.random((self.h // 2 + 1, self.w // 2 + 1)).astype(np.float32)
        fine = cv2.GaussianBlur(n, (0, 0), 0.9)
        wide = cv2.GaussianBlur(n, (0, 0), 7)
        norm = lambda a: (a - a.mean()) / a.std()
        g = norm(fine) * 0.95 + norm(wide) * 0.28
        self.grain = cv2.resize(g, (self.w, self.h), interpolation=cv2.INTER_LINEAR)
        self.edge = norm(cv2.GaussianBlur(self.rng.random((self.h, self.w)).astype(np.float32), (0, 0), 1.6))  # 획의 가장자리를 갉는 고운 결

    def px(self, p):
        return ((np.asarray(p, float) - self.box[:2]) * self.k * 16).astype(np.int32)

    def _poly(self, target, pts, v):
        cv2.fillPoly(target, [self.px(pts)], v, cv2.LINE_AA, 4)

    def ribbon(self, pts, width, taper=(0.25, 0.35), wobble=0.5, press=0.18, step=3.0):
        """폭이 변하는 획의 윤곽"""
        c = spline(pts, step) if len(pts) < 60 else np.asarray(pts, float)
        n = len(c)
        r = self.rng
        k = max(2, n // 14)
        noise = lambda: np.interp(np.linspace(0, k, n), np.arange(k + 1), r.normal(size=k + 1))
        t = np.linspace(0, 1, n)
        w = np.full(n, float(width))
        if taper[0]:
            w *= np.clip(t / taper[0], 0, 1) ** 0.6
        if taper[1]:
            w *= np.clip((1 - t) / taper[1], 0, 1) ** 0.6
        w *= 1 + noise() * press
        d = np.gradient(c, axis=0)
        d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6)[:, None]
        nrm = np.stack([-d[:, 1], d[:, 0]], 1)
        c = c + nrm * (noise() * wobble)[:, None]
        half = np.maximum(w, 0.25)[:, None] / 2
        return np.vstack([c + nrm * half, (c - nrm * half)[::-1]])

    def line(self, pts, width=4, white=False, straight=False, **kw):
        if straight:  # 모서리가 꺾인 선. 변마다 따로 긋습니다.
            for a, b in zip(pts, pts[1:]):
                self.line([a, b], width, white, **{'taper': (0, 0), **kw})
            return
        o = self.ribbon(pts, width, **kw)
        self._poly(self.cover, o, 255)
        self._poly(self.ink, o, 0 if white else 255)
        if white:
            self._poly(self.hue, o, PAPER)

    def tint(self, pts, color, smooth=True, shift=(0, 0), dry=0.0):
        """색연필로 칠한 면. shift 만큼 선에서 어긋나게 찍고, dry 만큼 종이가 비칩니다."""
        o = (spline([*pts, pts[0]]) if smooth else np.array(pts, float)) + np.array(shift, float)
        m = np.zeros_like(self.ink)
        self._poly(m, o, 255)
        a = m.astype(np.float32) / 255
        if dry:
            a *= 1 - np.clip((self.grain - np.quantile(self.grain[::7, ::7], 1 - dry)) * 2, 0, 1) * 0.75
        self.hue[...] = (self.hue + (np.array(color) - self.hue.astype(np.float32)) * a[..., None]).astype(np.uint8)

    def fill(self, pts, black=False, smooth=True, erase=False, color=None):
        o = spline([*pts, pts[0]]) if smooth else np.array(pts, float)
        self._poly(self.hue, o, tuple(int(v) for v in color or PAPER))
        self._poly(self.cover, o, 0 if erase else 255)
        self._poly(self.ink, o, 255 if black else 0)

    def rough(self, pts, dry=0.0, smooth=True, angle=None):
        """먹으로 채우되 마른 붓자국을 남긴 면. dry 가 클수록 종이가 많이 비칩니다."""
        o = spline([*pts, pts[0]]) if smooth else np.array(pts, float)
        m = np.zeros_like(self.ink)
        self._poly(m, o, 255)
        self._poly(self.cover, o, 255)
        if dry:
            g = self.grain
            if angle is not None:
                g = self.streak(angle)
            m = np.where(g > np.quantile(g[::7, ::7], 1 - dry), 0, m).astype(np.uint8)
        self.ink = np.maximum(self.ink, m)

    def streak(self, angle, length=41):
        k = np.zeros((length, length), np.float32)
        c = length // 2
        a = np.deg2rad(angle)
        cv2.line(k, (int(c - np.cos(a) * c), int(c - np.sin(a) * c)), (int(c + np.cos(a) * c), int(c + np.sin(a) * c)), 1, 1)
        return cv2.filter2D(self.grain, -1, k / k.sum())

    def hatch(self, a, b, count, width=1.6, trim=0.3, white=False, jitter=1.5, clump=0.0):
        """안내 곡선 a 와 b 사이를 가는 획으로 메웁니다."""
        r = self.rng
        a, b = np.array(a, float), np.array(b, float)
        for i in range(count):
            t = (i + 0.5 + r.uniform(-0.35, 0.35)) / count
            if clump and np.sin(t * 40 + 1.3) + r.normal() * 0.6 < clump:
                continue
            c = a + (b - a) * t + r.normal(size=a.shape) * jitter
            u0, u1 = r.random() * trim, 1 - r.random() * trim
            self.line(bezier(c, np.linspace(u0, u1, 64)), width * r.uniform(0.5, 1.3), white=white, taper=(0.3, 0.45), wobble=0.3)

    def layer(self, dry=0.06):
        """종이 위에 얹을 RGBA. 먹에는 고운 알갱이를 냅니다."""
        def rough(m):
            b = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 2.6)
            return np.clip((b - 0.5 + self.edge * 0.13) * 3.2 + 0.5, 0, 1) * (b > 0.04)

        ink = rough(self.ink)
        speck = np.clip((self.grain - np.quantile(self.grain[::7, ::7], 1 - dry)) * 2.2, 0, 1) * 0.7
        ink = ink * (1 - speck)
        a = np.maximum(rough(self.cover), ink)
        size = (int(self.w / self.ss), int(self.h / self.ss))
        ink, a = (cv2.resize(x, size, interpolation=cv2.INTER_AREA) for x in (ink, a))
        hue = cv2.resize(self.hue, size, interpolation=cv2.INTER_AREA).astype(np.float32)
        share = np.clip(ink / np.maximum(a, 1e-4), 0, 1)[..., None]
        rgb = hue * (1 - share) + np.array(INK) * share
        return np.dstack([rgb[..., ::-1], a * 255]).round().astype(np.uint8)

    def save(self, path, width=None, quality=82, dry=0.06):
        im = self.layer(dry)
        if width:
            im = cv2.resize(im, (width, round(im.shape[0] * width / im.shape[1])), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(path), im, [cv2.IMWRITE_WEBP_QUALITY, quality] if str(path).endswith('webp') else [])
        return im
