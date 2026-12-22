"""
첫 화면의 새벽 방(room.py)을 칠하는 붓. 먼저 제 색으로 칠하고 먹선을 두른 다음, 등불과 화면과 창에서 오는 빛을 한꺼번에 입힙니다.
빛을 나중에 입히므로 물건을 옮겨도 그늘과 번짐이 저절로 맞습니다. 색은 0에서 1 사이의 RGB 입니다.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'ink'))
from brush import Sheet, spline, svg  # noqa: E402

INK = (0.075, 0.06, 0.13)


def hexed(h):
    return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))


def mix(a, b, t):
    return tuple(np.array(a) * (1 - t) + np.array(b) * t)


def box(x, y, w, h):
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


def oval(x, y, rx, ry=None, n=48, a0=0.0, a1=2 * np.pi):
    ry = rx if ry is None else ry
    return [(x + rx * np.cos(a), y + ry * np.sin(a)) for a in np.linspace(a0, a1, n)]


def noise(w, h, cell, seed, octaves=3):
    r = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    for o in range(octaves):
        c = max(1.5, cell / 2 ** o)
        g = r.normal(size=(int(h / c) + 3, int(w / c) + 3)).astype(np.float32)
        out += cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC) * 0.55 ** o
    return out / out.std()


class Paint:
    """(x0, y0)에서 시작하는 w x h 자리에 칠하는 종이. k 는 그릴 때의 배율입니다."""

    def __init__(s, x0, y0, w, h, k=1.5, seed=4):
        s.x0, s.y0, s.k = x0, y0, k
        s.w, s.h = round(w * k), round(h * k)
        s.col = np.zeros((s.h, s.w, 3), np.float32)
        s.a = np.zeros((s.h, s.w), np.float32)
        s.emi = np.zeros((s.h, s.w, 3), np.float32)
        s.rng = np.random.default_rng(seed)
        s.grain = noise(s.w, s.h, 2.2 * k, seed + 1, 2)
        s.cloud = noise(s.w, s.h, 90 * k, seed + 2, 4)
        r = np.random.default_rng(seed + 3).normal(size=(s.h, s.w)).astype(np.float32)
        s.brush = []
        for sx, sy in ((26, 1.5), (1.5, 26)):  # 가로결, 세로결
            b = cv2.GaussianBlur(r, (0, 0), sx * k, sigmaY=sy * k)
            s.brush.append(b / b.std())

    def mask(s, pts, smooth=False, soft=0.0):
        p = np.asarray(spline([*pts, pts[0]]) if smooth else pts, float)
        q = (p - (s.x0, s.y0)) * s.k
        pad = 3 + soft * s.k * 3
        x0, y0 = np.maximum(np.floor(q.min(0) - pad), 0).astype(int)
        x1, y1 = np.minimum(np.ceil(q.max(0) + pad), (s.w, s.h)).astype(int)
        if x1 <= x0 or y1 <= y0:
            return None
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        cv2.fillPoly(m, [((q - (x0, y0)) * 16).round().astype(np.int32)], 255, cv2.LINE_AA, 4)
        m = m.astype(np.float32) / 255
        if soft:
            m = cv2.GaussianBlur(m, (0, 0), soft * s.k)
        return np.s_[y0:y1, x0:x1], m

    def fill(s, pts, c, smooth=False, to=None, way='v', tex=0.09, grainy=0.05, dry=0.0, alpha=1.0, emit=0.0, soft=0.0, up=False):
        """면 하나. to 를 주면 위(왼쪽)에서 아래(오른쪽)로 색이 바뀌고, emit 만큼 스스로 빛납니다."""
        got = s.mask(pts, smooth, soft)
        if not got:
            return pts
        at, m = got
        h, w = m.shape
        c = np.array(c, np.float32)
        if to is not None:
            t = np.linspace(0, 1, h, dtype=np.float32)[:, None] if way == 'v' else np.linspace(0, 1, w, dtype=np.float32)[None]
            c = c + (np.array(to, np.float32) - c) * np.broadcast_to(t, (h, w))[..., None]
        c = c * (1 + s.brush[int(up)][at] * tex + s.grain[at] * grainy)[..., None]
        if dry:
            m = m * (s.grain[at] + s.brush[int(up)][at] * 0.8 < np.quantile(s.grain[::9, ::9], 1 - dry) * 1.3)
        m = (m * alpha)[..., None]
        s.col[at] = s.col[at] * (1 - m) + c * m
        s.emi[at] = s.emi[at] * (1 - m) + c * m * emit
        s.a[at] = np.maximum(s.a[at], m[..., 0]) if alpha < 1 or soft else s.a[at] * (1 - m[..., 0]) + m[..., 0]
        return pts

    def hole(s, pts):
        at, m = s.mask(pts)
        s.a[at] *= 1 - m
        s.emi[at] *= (1 - m)[..., None]

    def dark(s, pts, v, soft=8.0, smooth=False):
        """물건이 떨어뜨리는 그늘"""
        got = s.mask(pts, smooth, soft)
        if got:
            at, m = got
            s.col[at] *= (1 - m * v)[..., None]
            s.emi[at] *= (1 - m * v)[..., None]

    ribbon = Sheet.ribbon

    def ink(s, pts, w=3.0, c=INK, taper=(0.06, 0.1), press=0.28, wobble=0.7, emit=0.0, alpha=1.0, close=False):
        if close:
            pts = [*pts, pts[0]]
        o = s.ribbon(pts, w, taper=taper, press=press, wobble=wobble)
        got = s.mask(o)
        if got:
            at, m = got
            m = np.clip(m * (1.15 - 0.28 * (s.grain[at] > 1.25)), 0, 1) * alpha
            m = m[..., None]
            s.col[at] = s.col[at] * (1 - m) + np.array(c, np.float32) * m
            s.emi[at] = s.emi[at] * (1 - m) + np.array(c, np.float32) * m * emit
            s.a[at] = np.maximum(s.a[at], m[..., 0])

    def edge(s, pts, w=3.0, c=INK, **kw):
        """꺾인 모서리를 따라 변마다 한 획씩"""
        for a, b in zip(pts, [*pts[1:], pts[0]]):
            s.ink([a, b], w, c, **{'taper': (0.02, 0.02), **kw})

    def block(s, pts, c, w=3.0, smooth=False, **kw):
        s.fill(pts, c, smooth, **kw)
        s.ink(spline([*pts, pts[0]]), w, taper=(0.01, 0.01)) if smooth else s.edge(pts, w)
        return pts

    def rake(s, a, b, n, w=1.6, c=INK, alpha=0.8, trim=0.5):
        """a 와 b 사이를 잇는 결을 n 개 긋습니다."""
        a, b = np.array(a, float), np.array(b, float)
        for i in range(n):
            t = (i + s.rng.uniform(0.1, 0.9)) / n
            p, q = a[0] + (a[1] - a[0]) * t, b[0] + (b[1] - b[0]) * t
            u, v = s.rng.random() * trim, 1 - s.rng.random() * trim
            s.ink([p + (q - p) * u, p + (q - p) * v], w * s.rng.uniform(0.6, 1.3), c, taper=(0.3, 0.5), alpha=alpha)

    def light(s, ambient, lamps, steps=5, hard=0.4):
        """빛 입히기. lamps 는 (x, y, 가로 반지름, 세로 반지름, 색, 세기)입니다. 빛의 층은 붓질처럼 끊어져 보입니다."""
        yy, xx = np.mgrid[0:s.h, 0:s.w].astype(np.float32)
        xx, yy = xx / s.k + s.x0, yy / s.k + s.y0
        L = np.array(ambient(xx, yy), np.float32)
        L = np.moveaxis(L, 0, -1) if L.shape[0] == 3 else L
        for x, y, rx, ry, c, p in lamps:
            d = np.sqrt(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2)
            f = np.clip(1 - d, 0, 1) ** 1.7
            L = L + f[..., None] * np.array(c, np.float32) * p
        v = L.max(-1) + 1e-4
        n = v * steps + s.brush[0] * 0.13 + s.grain * 0.09 + s.cloud * 0.1
        q = (np.floor(n) + np.clip((n % 1 - 0.38) / 0.24, 0, 1)) / steps
        L *= (1 + (np.clip(q / v, 0.4, 1.7) - 1) * hard)[..., None]
        s.col *= L

    def bloom(s, spread=((5, 0.35), (22, 0.3), (70, 0.26))):
        out = s.col + s.emi
        for r, p in spread:
            small = cv2.resize(s.emi, (s.w // 4, s.h // 4), interpolation=cv2.INTER_AREA)
            out += cv2.resize(cv2.GaussianBlur(small, (0, 0), r * s.k / 4), (s.w, s.h)) * p
        s.col = out

    def rgba(s, width, curve=1.0):
        c = np.clip(s.col, 0, None)
        c = np.where(c > 0.8, 0.8 + 0.2 * np.tanh((c - 0.8) / 0.35), c) ** curve
        im = np.dstack([c, s.a])
        im = cv2.resize(im, (width, round(width * s.h / s.w)), interpolation=cv2.INTER_AREA)
        r = np.random.default_rng(1).normal(size=im.shape[:2])[..., None] * 0.006
        im[..., :3] = np.clip(im[..., :3] + r, 0, 1)
        return (np.clip(im, 0, 1) * 255).round().astype(np.uint8)


def save(path, im, quality=82):
    from PIL import Image
    Image.fromarray(im if im[..., 3].min() < 250 else im[..., :3]).save(path, quality=quality, method=6, **({'alpha_quality': 80} if im[..., 3].min() < 250 else {}))
