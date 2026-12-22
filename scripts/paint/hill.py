"""
소개 페이지의 밤 언덕. 언덕에 앉아 별을 보는 뒷모습 둘을 붓질 수만 번으로 칠합니다.
사이트 곳곳에 앉아 있는 목도리 두른 작은 사람(src/components/Sitter.tsx)의 뒷모습이라 둥글고 뻗친 머리, 노란 목도리, 검은 옷이 같습니다. 곁에는 같은 목도리를 두른 작은 검은 고양이가 앉고, 잔디에는 사과가 빛나는 노트북과 야구공이 놓여 있습니다.

쓰는 법: python3 scripts/paint/hill.py            public/about/hill.webp, hill-wind.webp, hill-tail.webp, hill-tail-rest.webp 를 만듭니다.
        python3 scripts/paint/hill.py sky        하늘의 붓결 public/about/sky.webp 와 은하수 galaxy.webp 만 만듭니다.
        python3 scripts/paint/hill.py 미리보기.png  하늘까지 얹은 한 장을 봅니다.

hill-wind.webp 는 바람 지도입니다. 빨강은 머리카락, 초록은 풀, 파랑은 목도리 자락이 얼마나 흔들리는지를 담고,
src/app/about/NightHill.tsx 가 이 지도대로 그림을 살짝 밀어 바람을 만듭니다.
고양이 꼬리는 휘두를 수 있게 곧게 편 한 줄(hill-tail.webp)로 따로 뽑고, 움직이지 않는 화면에는 말아 둔 꼬리(hill-tail-rest.webp)를 얹습니다.
"""
import os
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'ink'))
from brush import spline  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / 'public/about'
W, H = 2400, 1200
K = float(os.environ.get('K', 1.5))  # 그리는 배율. 미리 볼 때는 K=0.8 로 빨리 봅니다
SH = 4
rng = np.random.default_rng(6)


def c(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (4, 2, 0)], float)


def noise(w, h, cell, octaves=4, seed=0):
    r = np.random.default_rng(seed)
    out, amp, tot = np.zeros((h, w), np.float32), 1.0, 0.0
    for _ in range(octaves):
        g = r.random((max(2, int(h / cell) + 2), max(2, int(w / cell) + 2))).astype(np.float32)
        out += cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC) * amp
        tot += amp
        amp *= 0.5
        cell = max(cell / 2, 2)
    return out / tot


class Canvas:
    def __init__(s):
        s.w, s.h = int(W * K), int(H * K)
        s.im = np.zeros((s.h, s.w, 4), np.uint8)
        s.wind = np.zeros((s.h, s.w, 3), np.uint8)

    def stroke(s, pts, w, cols, wind=None, taper=1.6, root=0.75):
        """뿌리에서 끝으로 가늘어지는 붓질 한 올. cols 는 뿌리와 끝의 색입니다."""
        p = np.round(np.asarray(pts) * K * (1 << SH)).astype(np.int32)
        n = len(p) - 1
        for i in range(n):
            t = i / n
            k = (1 - t ** taper) * (root + (1 - root) * min(1, t * 5))
            col = cols[0] + (cols[1] - cols[0]) * t
            th = max(1, int(round(w * K * k)))
            a, b = tuple(int(v) for v in p[i]), tuple(int(v) for v in p[i + 1])
            cv2.line(s.im, a, b, (*np.clip(col, 0, 255).tolist(), 255), th, cv2.LINE_AA, SH)
            if wind:
                ch, amp, base = wind
                v = [0, 0, 0]
                v[2 - ch] = int(255 * min(1, amp * (base + (1 - base) * t)))
                cv2.line(s.wind, a, b, v, th + 6, cv2.LINE_8, SH)

    def mask(s, poly, smooth=True):
        m = np.zeros((s.h, s.w), np.uint8)
        q = spline([*poly, poly[0]]) if smooth else np.asarray(poly, float)
        cv2.fillPoly(m, [np.round(np.asarray(q) * K * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        return m

    def over(s, col, m):
        a = (m.astype(np.float32) / 255)[..., None]
        s.im[...] = np.clip(np.dstack([col, np.full(m.shape, 255.0)]) * a + s.im * (1 - a), 0, 255).astype(np.uint8)
        s.wind[m > 127] = 0


def solid(m, ramp, rim, radius, folds=None, light=(0.62, -0.62, 0.48), rim_pow=2.4, rim_gain=1.0, seed=1):
    """모양을 부풀려 빛을 계산한 밑칠. ramp 는 그늘, 중간, 밝은 색이고 rim 은 가장자리에 걸리는 별빛입니다."""
    d = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5) / (radius * K)
    x = np.clip(d, 0, 1)
    z = np.sqrt(1 - (1 - x) ** 2) * radius * K
    if folds is not None:
        z = z + folds * K
    z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), 2.2 * K)
    gx, gy = cv2.Sobel(z, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(z, cv2.CV_32F, 0, 1, ksize=3) / 8
    ln = np.sqrt(gx ** 2 + gy ** 2 + 1)
    nx, ny, nz = -gx / ln, -gy / ln, 1 / ln
    l = np.clip(nx * light[0] + ny * light[1] + nz * light[2], 0, 0.5)
    l = np.clip(l * 1.05 + (noise(m.shape[1], m.shape[0], 26 * K, 3, seed) - 0.5) * 0.22, 0, 1)[..., None]
    a, b, e = (c(v) for v in ramp)
    col = np.where(l < 0.5, a + (b - a) * l * 2, b + (e - b) * (l * 2 - 1))
    r = np.clip(1 - nz, 0, 1) ** rim_pow * np.clip(nx * 0.8 - ny * 0.75, 0, 1) * rim_gain
    return col + (c(rim) - col) * np.clip(r * 2.2, 0, 1)[..., None], l[..., 0], np.clip(r * 2.2, 0, 1)


def inside(m, n):
    ys, xs = np.nonzero(m > 127)
    i = rng.integers(0, len(xs), n)
    return np.c_[xs[i], ys[i]] / K


def at(im, p):
    x, y = int(np.clip(p[0] * K, 0, im.shape[1] - 1)), int(np.clip(p[1] * K, 0, im.shape[0] - 1))
    return im[y, x]


def bend(p, ang, ln, curl, n=7):
    """시작점, 각도, 길이, 휘는 정도로 만든 한 올"""
    t = np.linspace(0, 1, n)
    a = ang + curl * t
    st = np.c_[np.cos(a), np.sin(a)] * (ln / (n - 1))
    return np.vstack([p, p + np.cumsum(st[:-1], 0)])


def dab(s, m, col, n, ang, ln, w, jitter=0.07, bow=0.15):
    """밑칠 위에 얹는 붓질. 지나가는 자리의 밑칠 색을 따라가 모양과 빛이 흐트러지지 않습니다."""
    keep = s.im.copy()
    for p in inside(m, n):
        q = bend(p, ang(p) + rng.normal(0, 0.14), rng.uniform(*ln), rng.normal(0, bow), 5)
        v = 1 + rng.normal(0, jitter)
        s.stroke(q, rng.uniform(*w), (at(col, p) * v, at(col, q[-1]) * v))
    s.im[...] = np.where(m[..., None] > 127, s.im, keep)


def fur(s, m, col, ang, n, ln, w, order, jitter=0.12, curl=0.3, spread=0.28, tint=None, wind=None, edge=1.0):
    """모양 안에 털을 심습니다. order 가 작은 것부터 그려 위 털이 아래 털을 덮게 합니다."""
    pts = inside(m, n)
    clump = noise(m.shape[1], m.shape[0], 14 * K, 2, 9)
    for p in sorted(pts, key=order):
        k = at(clump, p) - 0.5
        a = ang(p) + rng.normal(0, spread) + k * 0.7
        base = at(col, p) if tint is None else tint(p, at(col, p))
        v = 1 + rng.normal(0, jitter) + k * 0.5
        l = ln * rng.uniform(0.6, 1.25) * edge
        s.stroke(bend(p, a, l, rng.normal(0, curl)), w * rng.uniform(0.6, 1.2), (base * v * 0.86, base * v * 1.1 + 4), wind(p) if wind else None)


# ── 땅 ────────────────────────────────────────────────────────────────
def ridge(x):
    """언덕 등성이의 높이"""
    x = np.asarray(x, float)
    return 1010 - 128 * np.exp(-((x - 1230) / 620) ** 2) + 26 * np.sin(x / 260 + 0.6) + 40 * ((x - 1230) / 1200) ** 2


GLOW = 1235  # 등성이에서 별빛이 가장 밝게 닿는 자리


def grass(s, y0, y1, n, ln, dark=1.0, tips=1.0, amp=0.6):
    """등성이에서 y0 ~ y1 만큼 아래에 난 풀. 뒤에서 앞으로 심습니다."""
    d = np.sort(rng.uniform(0, 1, n) ** 1.25) * (y1 - y0) + y0
    patch = noise(400, 200, 26, 3, 5)
    lo, md, hi, tip = c('#050d10'), c('#1a4030'), c('#6f9440'), c('#eef0a0')
    for dy in d:
        x = rng.uniform(-40, W + 40)
        y = float(ridge(x)) + dy
        near = np.exp(-((x - GLOW) / 720) ** 2)
        lit = np.exp(-max(dy, 0) / 92) * (0.3 + 0.9 * near)
        k = patch[int(np.clip(dy, 0, 199)), int(np.clip(x / W * 399, 0, 399))]
        v = np.clip(lit * (0.5 + k) + (k - 0.5) * 0.35 + 0.1, 0, 1) * dark
        a = lo + (md - lo) * min(1, v * 1.6)
        b = md + (hi - md) * min(1, v * 1.5)
        b = b + (tip - b) * max(0, v - 0.52) * 1.5 * tips * rng.uniform(0.2, 1)
        l = ln * rng.uniform(0.45, 1.3) * (0.75 + dy / 420)
        lean = 0.32 + 0.3 * np.sin(x / 170) + rng.normal(0, 0.3)
        s.stroke(bend(np.array([x, y + l * 0.3]), -np.pi / 2 + lean * 0.4, l, lean * 1.1, 6), rng.uniform(1.6, 3.6) * (0.9 + dy / 420), (a, b), (1, amp, 0.05), taper=1.3)


def ground(s):
    xs = np.linspace(-20, W + 20, 200)
    m = s.mask([*zip(xs, ridge(xs) + 4), (W + 20, H + 20), (-20, H + 20)], smooth=False)
    yy = np.arange(s.h)[:, None] / K
    dy = np.clip(yy - ridge(np.arange(s.w) / K)[None], 0, 208.0)
    t = np.exp(-dy / 90)[..., None] * 0.7
    s.over(c('#050d0f') + (c('#1d4230') - c('#050d0f')) * t, m)


def flowers(s):
    """풀 사이에 드문드문 핀 작은 들꽃"""
    for _ in range(64):
        x = rng.uniform(80, W - 80)
        if 560 < x < 1660:
            continue
        y = float(ridge(x)) + rng.uniform(6, 120)
        h = rng.uniform(16, 34)
        top = np.array([x + h * 0.3, y - h])
        s.stroke([(x, y), (x + h * 0.1, y - h * 0.6), top], 1.8, (c('#17382a'), c('#557a35')), (1, 0.7, 0.05))
        col = c('#f3e2a0') if rng.random() < 0.6 else c('#dfe7f2')
        for a in np.linspace(0, 2 * np.pi, 6)[:-1]:
            s.stroke(bend(top, a, rng.uniform(4, 7), 0.2, 3), 3, (col * 0.8, col), (1, 0.75, 1))


# ── 사람 ──────────────────────────────────────────────────────────────
def limb(s, pts, ws, ramp, rim, n=700, seed=2, gain=1.0):
    """팔다리 한 짝. 굵기가 변하는 원통으로 밑칠하고, 길이를 따라 붓질합니다."""
    q = np.asarray(spline(pts))
    t = np.linspace(0, 1, len(q))
    r = np.interp(t, np.linspace(0, 1, len(ws)), ws)
    d = np.gradient(q, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None] + 1e-6
    nr = np.c_[-d[:, 1], d[:, 0]]
    m = s.mask([*(q + nr * r[:, None]), *(q - nr * r[:, None])[::-1]], smooth=False)
    for e, w in ((q[0], r[0]), (q[-1], r[-1])):
        cv2.circle(m, tuple(int(v * K) for v in e), int(w * K), 255, -1, cv2.LINE_AA)
    col, *_ = solid(m, ramp, rim, max(ws) * 1.05, rim_gain=gain, seed=seed)
    s.over(col, m)
    near = lambda p: d[int(np.argmin(((q - p) ** 2).sum(1)))]
    dab(s, m, col, n, lambda p: np.arctan2(*near(p)[::-1]), (8, 22), (1.2, 3))
    return m


def folds(s, lines):
    """옷 주름. (점들, 폭, 높이) 로 적은 등성이를 높이 지도로 바꿉니다."""
    z = np.zeros((s.h, s.w), np.float32)
    for pts, w, h in lines:
        t = np.zeros((s.h, s.w), np.float32)
        q = np.round(np.asarray(spline(pts)) * K * 16).astype(np.int32)
        n = len(q)
        for i in range(n - 1):
            cv2.line(t, tuple(int(v) for v in q[i]), tuple(int(v) for v in q[i + 1]), float(np.sin(np.pi * (i + 1) / (n + 1)) ** 0.7), max(1, int(w * K * 0.5)), cv2.LINE_AA, 4)
        z += cv2.GaussianBlur(t, (0, 0), w * K * 0.42) * h
    return z


SKIN = ('#33242e', '#8c6354', '#dcae8c')
TEE = ('#06080d', '#141a26', '#38465a')
JEAN = ('#0a1626', '#22405f', '#5b87a6')
RIM = '#ffe6a6'


OCHRE = ('#4a2f16', '#b57f38', '#efcf88')


def person(s):
    # 다리를 접고 앉은 무릎 둘
    limb(s, [(1010, 905), (915, 880), (846, 922), (930, 958), (1040, 960)], (40, 44, 40, 34, 30), JEAN, '#bfe0dc', 900, 3, 0.6)
    limb(s, [(1150, 905), (1250, 872), (1316, 918), (1230, 958), (1120, 960)], (40, 44, 40, 34, 30), JEAN, RIM, 900, 4, 0.9)
    # 검은 옷. 작은 사람처럼 종 모양으로 둥글게 떨어집니다.
    body = [(1040, 536), (982, 562), (934, 616), (900, 700), (880, 790), (870, 880), (876, 948), (980, 968), (1086, 970), (1190, 968), (1294, 948), (1300, 880), (1290, 790), (1270, 700), (1236, 616), (1188, 562), (1130, 536)]
    m = s.mask(body)
    z = folds(s, [
        ([(1006, 590), (1024, 690), (1010, 800), (1024, 940)], 32, 7), ([(1164, 590), (1150, 690), (1170, 800), (1150, 940)], 34, 7.6),
        ([(958, 640), (940, 740), (934, 850), (944, 950)], 26, 9), ([(1214, 640), (1234, 740), (1240, 850), (1230, 950)], 26, 9.6),
        ([(900, 880), (1010, 922), (1150, 920), (1276, 876)], 18, 5.4), ([(910, 936), (1050, 954), (1150, 952), (1260, 928)], 11, 4.6)])
    col, l, r = solid(m, TEE, RIM, 66, z, rim_gain=0.6, seed=11)
    s.over(col, m)
    dab(s, m, col, 7000, lambda p: np.pi / 2 + (p[0] - 1086) / 700, (10, 30), (1, 3.2), 0.09)


def cloth(s, poly, radius, lines, seed, ang, n, wind=None, smooth=True):
    """노란 목도리 천 한 겹"""
    m = s.mask(poly, smooth)
    col, *_ = solid(m, OCHRE, RIM, radius, folds(s, lines), rim_gain=0.8, seed=seed)
    s.over(col, m)
    dab(s, m, col, n, ang, (8, 24), (1.2, 3.2), 0.1)
    s.last = m
    if wind is not None:
        xx = np.arange(s.w)[None] / K
        s.wind[..., 0] = np.where(m > 0, (255 * np.clip((xx - wind[0]) / (wind[1] - wind[0]), 0, 1) ** 1.2).astype(np.uint8), s.wind[..., 0])


def knit(s, line, half, ribs, step=11.0, seed=1):
    """뜨개 결. 목도리 길이를 따라 골을 파고, 골과 골 사이에 V 자 코를 한 코씩 얹습니다. half 는 길이에 따른 반폭입니다."""
    r = np.random.default_rng(seed)
    q = np.asarray(spline(line))
    d = np.gradient(q, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None] + 1e-6
    nr = np.c_[-d[:, 1], d[:, 0]]
    w = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(half)), half)
    run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    on = cv2.erode(s.last, np.ones((3, 3), np.uint8))
    base = cv2.inpaint(s.im[..., :3].copy(), cv2.bitwise_not(on) & cv2.dilate(on, np.ones((61, 61), np.uint8)), 3, cv2.INPAINT_TELEA).astype(float)  # 천 밖으로 나간 코도 천의 색을 씁니다
    keep = s.im.copy()
    lanes = np.linspace(-1, 1, ribs + 1)
    for u in lanes[1:-1]:
        p = q + nr * (w * u)[:, None]
        for i in range(0, len(p) - 6, 5):
            v = at(base, p[i])
            s.stroke(p[i:i + 7], 2.6, (v * 0.42, v * 0.42), taper=9)
    for a, b in zip(lanes, lanes[1:]):
        mid = (a + b) / 2
        for x in np.arange(r.uniform(0, step), run[-1], step):
            i = min(len(q) - 2, int(np.searchsorted(run, x)))
            for side in (-1, 1):  # 코 하나는 양쪽에서 모이는 두 가닥
                o = q[i] + nr[i] * w[i] * (mid + side * (b - a) * 0.4)
                e = q[i] + nr[i] * w[i] * (mid + side * (b - a) * 0.06) + d[i] * step * 1.05
                c0 = (o + e) / 2 + nr[i] * side * w[i] * (b - a) * 0.1
                v = at(base, o) * (1.2 if side < 0 else 1.02) * r.uniform(0.92, 1.1)
                s.stroke(spline([o, c0, e], 2.0), min(5.6, w[i] * (b - a) * 0.4), (v * 0.72, np.minimum(v + (c('#ffeec2') - v) * r.uniform(0.18, 0.34), 255)), taper=5)
    s.im[...] = np.where(s.last[..., None] > 127, s.im, keep)


def fringe(s, p, across, out, n, ln, wind=None):
    """목도리 끝의 술. 실 몇 가닥을 묶어 매듭지은 다발입니다."""
    for u in np.linspace(-0.92, 0.92, n):
        o = np.asarray(p) + np.asarray(across) * u
        a = np.arctan2(out[1], out[0]) + rng.normal(0.06, 0.1)
        for _ in range(8):
            s.stroke(bend(o + rng.normal(0, 1.4, 2), a + rng.normal(0, 0.07), ln * rng.uniform(0.75, 1.1), rng.normal(0.35, 0.12), 6), rng.uniform(1.6, 2.8), (c('#7d5122'), c('#f3d38e') * rng.uniform(0.8, 1)), wind)
        s.stroke(bend(o, a + np.pi / 2, 5, 0, 3), 5, (c('#d7a75c'), c('#d7a75c')), wind)


def scarf_tail(s):
    """바람에 날리는 자락"""
    line = [(1150, 548), (1226, 536), (1300, 566), (1372, 556), (1436, 522)]
    q = np.asarray(spline(line))
    d = np.gradient(q, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    nr = np.c_[-d[:, 1], d[:, 0]] * np.linspace(24, 33, len(q))[:, None]
    ang = lambda p: np.arctan2(*d[int(np.argmin(((q - p) ** 2).sum(1)))][::-1])
    fringe(s, q[-1], nr[-1], d[-1], 9, 34, (2, 1, 1))
    cloth(s, [*(q + nr), *(q - nr)[::-1]], 24, [], 41, ang, 1100, (1150, 1440), smooth=False)
    knit(s, line, (24, 33), 6, 10, 3)


def scarf(s):
    """목을 두 번 두른 목도리. 아래 겹을 먼저 놓고 위 겹을 비스듬히 얹습니다."""
    ang = lambda p: 0.08 + (p[0] - 1084) / 900
    cloth(s, [(976, 540), (1010, 532), (1086, 540), (1160, 534), (1192, 530), (1196, 560), (1160, 584), (1092, 594), (1022, 588), (982, 568)], 30, [], 43, ang, 900)
    knit(s, [(972, 548), (1026, 564), (1092, 570), (1158, 562), (1202, 542)], (20, 25, 26, 25, 20), 5, 11, 4)
    top = [(964, 512), (988, 474), (1052, 454), (1124, 456), (1184, 476), (1206, 512), (1190, 546), (1130, 556), (1052, 556), (988, 546)]
    under = s.mask([(x, y + 9) for x, y in top])  # 위 겹이 아래 겹에 드리우는 그늘
    a = (cv2.GaussianBlur(under, (0, 0), 5 * K).astype(np.float32) / 255 * 0.55)[..., None] * (s.im[..., 3:] > 0)
    s.im[..., :3] = (s.im[..., :3] * (1 - a)).astype(np.uint8)
    cloth(s, top, 44, [([(980, 520), (1060, 530), (1140, 526), (1196, 508)], 13, 6)], 42, ang, 1500)
    knit(s, [(960, 506), (1022, 502), (1090, 504), (1156, 502), (1210, 508)], (34, 46, 50, 46, 34), 8, 11, 5)


def hair(s):
    """둥글고 부스스한 까만 머리. 가마에서 사방으로 흘러 뭉치 끝이 조금씩 뻗칩니다."""
    crown, mid = np.array([1064, 292.0]), np.array([1084, 374.0])
    m = s.mask([mid + np.array([np.cos(a) * 122, np.sin(a) * 112 + (12 if np.sin(a) > 0.3 else 0)]) for a in np.linspace(0, 2 * np.pi, 15)[:-1]])
    s.over(np.broadcast_to(c('#06090f'), (s.h, s.w, 3)), m)
    lo, md, hi, gold = c('#05070c'), c('#131b28'), c('#5b738c'), c('#ffdf9c')
    tufts = []
    for _ in range(400):
        a, k = rng.uniform(0, 2 * np.pi), rng.uniform(0, 1) ** 0.6
        tufts.append(mid + np.array([np.cos(a) * 110, np.sin(a) * 102]) * k)
    tufts.sort(key=lambda p: -np.hypot(*(p - crown)))
    for root in tufts:
        out = root - crown
        far = np.hypot(*out) / 130
        rim = np.clip((np.hypot(*((root - mid) / (122, 112))) - 0.62) / 0.38, 0, 1)
        side = (root[0] - mid[0]) / 118
        a0 = np.arctan2(out[1] + 34, out[0] + 6 * side) + rim * 0.55 * np.clip(side * 3, -1, 1)  # 둘레에서는 두상을 감싸며 돕니다
        ln = rng.uniform(34, 58)
        curl = rng.normal(0.5 * np.clip(side * 3, -1, 1), 0.22)
        flip = rim * rng.uniform(-0.5, 0.5)
        gloss = np.exp(-((np.hypot(*(out / (1.15, 1))) - 70) / 24) ** 2)
        lit = np.clip(0.16 + 0.6 * gloss + 0.34 * max(side, 0) - 0.14 * far, 0.05, 1)
        tone = rng.uniform(0.5, 1.25)
        for j in range(40):
            u = rng.normal(0, 1)
            p = root + np.array([-np.sin(a0), np.cos(a0)]) * u * 7 + rng.normal(0, 2, 2)
            v = np.exp(-(u - 0.4) ** 2 / 0.6)
            b = md + (hi - md) * np.clip(lit * v * tone, 0, 1) * rng.uniform(0.35, 1)
            if side > 0.55 and rim > 0.4 and u > 0 and rng.random() < 0.45:
                b = b + (gold - b) * rng.uniform(0.25, 0.9)
            s.stroke(bend(p, a0 - u * 0.16, ln * rng.uniform(0.7, 1.1), curl + flip, 8), rng.uniform(1.3, 2.8), (lo + (md - lo) * lit, b), (0, 0.25 + 0.6 * rim, 0.02))
    for a, ln, curl in ((-2.0, 58, -0.9), (-1.72, 50, 0.7), (-2.75, 50, -0.7), (-0.6, 46, 0.8), (-1.3, 40, 1.0)):  # 작은 사람에게도 있는, 가볍게 뜬 몇 올
        p = mid + np.array([np.cos(a) * 112, np.sin(a) * 104])
        for j in range(7):
            u = rng.normal(0, 1)
            s.stroke(bend(p + np.array([-np.sin(a), np.cos(a)]) * u * 3, a - u * 0.12, ln * rng.uniform(0.7, 1.1), curl, 9), rng.uniform(1.4, 2.4), (lo, hi if rng.random() < 0.6 else gold * 0.8), (0, 1, 0.05))


# ── 고양이 ────────────────────────────────────────────────────────────
def coal(p, shade):
    """검은 털. 별빛이 닿는 쪽만 푸르스름하게 살아납니다."""
    k = np.clip(shade.mean() / 190, 0, 1)
    return c('#0a0c13') + (c('#43516a') - c('#0a0c13')) * k ** 2.1


def cat(s):
    grey = ('#1a2430', '#75808c', '#e8e6dc')
    down = lambda p: np.pi / 2 + (p[0] - 1470) / 420
    # 몸
    m = s.mask([(1430, 676), (1398, 730), (1370, 806), (1356, 880), (1366, 946), (1420, 972), (1490, 976), (1560, 966), (1592, 926), (1590, 860), (1566, 786), (1534, 716), (1510, 674)])
    col, _, r = solid(m, grey, RIM, 84, seed=31, rim_gain=0.9)
    s.over(np.broadcast_to(c('#1b2029'), (s.h, s.w, 3)), m)
    fur(s, m, col, down, 8200, 30, 2.6, lambda p: -p[1], tint=coal, curl=0.3, spread=0.2)
    # 머리
    h = s.mask([(1402, 640), (1398, 590), (1420, 548), (1470, 532), (1520, 546), (1546, 588), (1544, 640), (1518, 684), (1470, 700), (1426, 684)])
    # 귀. 크고 뾰족하게 서 있습니다.
    for tip, a, b in (((1384, 428), (1394, 606), (1468, 536)), ((1556, 424), (1474, 536), (1550, 604))):
        mid = np.array([(a[0] + b[0]) / 2, 600])
        side = 1 if tip[0] > 1470 else -1
        e = s.mask([a, (a[0] + (tip[0] - a[0]) * 0.5 - side * -9, a[1] + (tip[1] - a[1]) * 0.5), tip, (b[0] + (tip[0] - b[0]) * 0.5 + side * 9, b[1] + (tip[1] - b[1]) * 0.5), b, (mid[0], 616)])
        ec, *_ = solid(e, grey, RIM, 36, seed=33, rim_gain=1.2)
        s.over(np.broadcast_to(c('#0b0d14'), (s.h, s.w, 3)), e)
        fur(s, e, ec, lambda p, t=tip, q=mid: np.arctan2(t[1] - q[1], t[0] - q[0]), 1500, 17, 2.1, lambda p: p[1], tint=coal, spread=0.14)
        edge = b if side > 0 else (b[0], b[1])
        for q in np.linspace(0.02, 1, 90):  # 귀 가장자리에 걸린 별빛
            p = np.array(tip) + (np.array(edge) - np.array(tip)) * q + np.array([5 * np.sin(np.pi * q), 0])
            s.stroke(bend(p, np.arctan2(tip[1] - mid[1], tip[0] - mid[0]) + rng.normal(0.3, 0.16), 11, 0.2, 4), 1.4, (c('#3b3f4c'), c(RIM) * rng.uniform(0.55, 0.95)))
    hc, *_ = solid(h, grey, RIM, 70, seed=32, rim_gain=0.9)
    s.over(np.broadcast_to(c('#1b2029'), (s.h, s.w, 3)), h)
    fur(s, h, hc, lambda p: np.arctan2(p[1] - 556, (p[0] - 1470) * 0.9), 4600, 20, 2.3, lambda p: -np.hypot(p[0] - 1470, p[1] - 556), tint=coal, curl=0.28, spread=0.2)
    # 가장자리 털끝에 걸린 별빛
    for e, n in ((h, 170), (m, 260)):
        d = cv2.distanceTransform((e > 127).astype(np.uint8), cv2.DIST_L2, 5) / K
        ys, xs = np.nonzero((d > 0) & (d < 7))
        for i in rng.integers(0, len(xs), n * 3):
            p = np.array([xs[i], ys[i]]) / K
            o = p - (np.array([1470, 620]) if e is h else np.array([1475, 850]))
            o = o / np.hypot(*(o * (1, 0.8)))
            if o[0] * 0.85 - o[1] * 0.55 < 0.45 or (e is m and p[1] < 700):
                continue
            a = np.arctan2(o[1], o[0]) + (0.5 if e is h else 0.95) + rng.normal(0, 0.25)
            k = rng.uniform(0.35, 1)
            s.stroke(bend(p + o * rng.uniform(0, 11), a, rng.uniform(9, 22), 0.3, 6), rng.uniform(0.7, 1.3), (c('#2b2f3b'), c('#2b2f3b') + (c(RIM) - c('#2b2f3b')) * k * 0.9))
    # 나와 같은 노란 목도리
    band = [(1398, 678), (1432, 700), (1474, 708), (1516, 700), (1548, 676)]
    q = np.asarray(spline(band))
    cloth(s, [*(q + (0, -21)), *(q + (0, 23))[::-1]], 22, [], 44, lambda p: 0, 500, smooth=False)
    knit(s, band, (18, 22, 22, 22, 18), 4, 13, 7)


TAIL = 380  # 곧게 편 꼬리의 길이. 그림에서는 CAT 배율만큼 줄어듭니다.
REST = [(1552, 944), (1640, 968), (1722, 946), (1760, 884), (1746, 826), (1704, 806)]


def tail(s, line):
    """line 을 따라 털을 심은 꼬리. 곧은 줄을 주면 휘두를 수 있는 꼬리가 됩니다."""
    path = np.asarray(spline(line))
    d = np.gradient(path, axis=0)
    n = len(path)
    items = []
    for _ in range(5200):
        t = rng.uniform(0, 1) ** 0.9
        items.append((t, min(n - 1, int(t * n)), rng.uniform(-1, 1), 27 * (0.8 + 0.5 * np.sin(np.pi * min(1, t * 1.05))) * (1 if t < 0.92 else 0.8)))
    for t, i, u, r in sorted(items, key=lambda v: v[0]):
        dr = d[i] / (np.linalg.norm(d[i]) + 1e-6)
        nr = np.array([-dr[1], dr[0]])
        col = c('#2c3342')
        lit = np.clip(0.5 - u * 0.5, 0.12, 1.1)
        v = col * (0.3 + lit) * (1 + rng.normal(0, 0.1))
        end = v * 1.1 + 5
        if lit > 0.82 and rng.random() < 0.5:
            end = end + (c(RIM) - end) * 0.42
        s.stroke(bend(path[i] + nr * u * r, np.arctan2(dr[1], dr[0]) + u * 0.5 + rng.normal(0, 0.16), rng.uniform(20, 38), 0.2, 6), rng.uniform(1.6, 3), (v * 0.8, end))


CAT = 0.68  # 고양이는 크게 칠한 뒤 이만큼 줄여 곁에 앉힙니다
SEAT = np.array([[CAT, 0, 1452 - 1470 * CAT], [0, CAT, 974 - 976 * CAT]])  # 크게 칠한 자리를 앉을 자리로


def small(big):
    m = SEAT.copy()
    m[:, 2] *= K
    return cv2.warpAffine(big.im, m, (big.w, big.h), flags=cv2.INTER_AREA)


def lay(s, im):
    a = im[..., 3:] / 255.0
    s.im[...] = np.clip(s.im * (1 - a) + im * np.concatenate([np.ones_like(a)] * 4, 2), 0, 255).astype(np.uint8)
    s.wind[im[..., 3] > 90] = 0


# ── 곁에 둔 것들 ──────────────────────────────────────────────────────
def ball(s):
    """잔디에 굴러 놓은 야구공"""
    x, y, r = 626, 950, 36
    yy, xx = np.mgrid[0:s.h, 0:s.w] / K
    m = np.zeros((s.h, s.w), np.uint8)
    cv2.circle(m, (int(x * K), int(y * K)), int(r * K), 255, -1, cv2.LINE_AA)
    nx, ny = np.clip((xx - x) / r, -1, 1), np.clip((yy - y) / r, -1, 1)
    nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
    l = np.clip(nx * 0.5 - ny * 0.6 + nz * 0.5, 0, 1)[..., None]
    col = c('#39434f') + (c('#efe6d2') - c('#39434f')) * l ** 0.9
    col = col * (1 + (noise(s.w, s.h, 9 * K, 3, 8)[..., None] - 0.5) * 0.16)
    s.over(col, m)
    dab(s, m, col, 1100, lambda p: 0.6, (3, 7), (1, 2), 0.05)
    for side in (-1, 1):  # 양쪽에서 휘어 들어온 실밥 두 줄
        t = np.linspace(-1.02, 1.02, 15)
        seam = [np.array([x, y]) + r * np.array([np.cos(0.5) * a - np.sin(0.5) * b, np.sin(0.5) * a + np.cos(0.5) * b]) for a, b in ((side * (0.3 + 0.52 * v * v), v * 0.86) for v in t)]
        seam = [p for p in seam if np.hypot(*(p - (x, y))) < r * 0.98]
        s.stroke(spline(seam), 1.5, (c('#8d8578'), c('#8d8578')), taper=9)
        for p, q in zip(seam, seam[1:]):
            d = (q - p) / np.hypot(*(q - p))
            n = np.array([-d[1], d[0]])
            for k in (-1, 1):
                s.stroke([p, p + n * k * 5 + d * 3.4], 2.2, (c('#a3322c'), c('#c94a3e')), taper=6)


def laptop(s):
    """펼쳐 둔 채 잔디에 내려놓은 검은 노트북. 표지에서 무릎에 얹던 그 노트북이라 뒤판의 사과가 빛납니다."""
    import portrait as me
    from brush import bezier
    o, ux, uy = np.array([686, 958.0]), np.array([166, 7.0]), np.array([9, -112.0])  # 왼쪽 아래 모서리, 가로, 세로
    on = lambda a, b: o + ux * a + uy * b
    base = s.mask([on(-0.02, 0.02), on(1.02, 0.02), on(1.05, -0.09), on(-0.05, -0.09)], smooth=False)
    s.over(np.broadcast_to(c('#0a0d13'), (s.h, s.w, 3)), base)
    r = 0.06
    corner = lambda x, y, a: [on(x + np.cos(v) * r, y + np.sin(v) * r * 1.45) for v in np.linspace(a, a + np.pi / 2, 7)]
    m = s.mask([on(0, 0), on(1, 0), *corner(1 - r, 1 - r * 1.45, 0), *corner(r, 1 - r * 1.45, np.pi / 2)], smooth=False)
    yy, xx = np.mgrid[0:s.h, 0:s.w] / K
    a, b = (xx - o[0]) / ux[0], (o[1] - yy) / -uy[1]
    lit = np.clip(0.16 + 0.5 * b * a + 0.12 * np.sin(a * 7 + b * 2), 0, 1)[..., None]
    apple = on(0.5, 0.5)
    halo = np.exp(-((xx - apple[0]) ** 2 + (yy - apple[1]) ** 2) / 34 ** 2)[..., None]
    col = c('#0b0e15') + (c('#39455a') - c('#0b0e15')) * lit + (c('#e9f0ff') - c('#0b0e15')) * halo * 0.2
    s.over(col, m)
    dab(s, m, col, 1500, lambda p: 0.04, (9, 26), (1, 2.6), 0.07, 0.04)
    for p, q in ((on(0.05, 0.995), on(0.95, 0.995)), (on(1, 0.93), on(1, 0.05))):  # 모서리에 걸린 별빛
        s.stroke(np.linspace(p, q, 60), 1.3, (c(RIM) * 0.75, c(RIM) * 0.35), taper=9, root=1)
    s.stroke(np.linspace(on(0, 0.005), on(1, 0.005), 8), 2.4, (c('#04060a'), c('#04060a')), taper=9)
    fruit = np.zeros((s.h, s.w), np.uint8)
    for part in (me.APPLE, me.LEAF):
        q = np.concatenate([bezier(np.array(v, float), np.linspace(0, 1, 16)) for v in part])
        cv2.fillPoly(fruit, [np.round(np.stack([apple[0] + q[:, 0] * 15, apple[1] - q[:, 1] * 15], 1) * K * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    s.over(np.broadcast_to(c('#fbf8ee'), (s.h, s.w, 3)), fruit)


def paint():
    s = Canvas()
    ground(s)
    grass(s, -6, 60, 9000, 40, tips=1.1)
    person(s)
    laptop(s)
    ball(s)
    grass(s, 58, 74, 1500, 30, tips=1.1)
    big = Canvas()
    cat(big)
    lay(s, small(big))
    hair(s)
    scarf_tail(s)
    scarf(s)
    flowers(s)
    grass(s, 66, 350, 27000, 46)
    return s


def clouds(n=900):
    """하늘에 얹는 붓결. 위아래와 양옆이 이어지는 무늬라 하늘이 길어져도 이음매가 보이지 않습니다. 색은 CSS 가 칠합니다."""
    r = np.random.default_rng(12)
    fy, fx = np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]

    def wave(sx, sy, power):
        k = np.sqrt((fx * sx) ** 2 + (fy * sy) ** 2)
        k[0, 0] = 1
        amp = k ** -power * (np.hypot(fx, fy) < 0.2)
        amp[0, 0] = 0
        v = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * amp).real
        return v / v.std()

    v = wave(0.8, 1.5, 1.75) + 0.2 * wave(0.25, 3.2, 0.9)  # 큰 구름과 옆으로 쓸고 지나간 붓털 자국
    a = np.clip(v * 34 + 10, 0, 150)
    d = np.clip(-v * 40 - 14, 0, 130)
    im = np.zeros((n, n, 4), float)
    im[..., :3] = np.where((a > d)[..., None], c('#8fc4c8'), c('#04080f'))
    im[..., 3] = np.maximum(a, d)
    return im.astype(np.uint8)


def galaxy(w=1800, h=1000):
    """비스듬히 흐르는 은하수. 부드러운 빛 무리와 어두운 먼지 띠 위에, 가운데로 갈수록 촘촘한 별 알갱이를 뿌립니다."""
    r = np.random.default_rng(31)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    a = -0.36
    u = (xx - w * 0.5) * np.cos(a) + (yy - h * 0.44) * np.sin(a)
    v = -(xx - w * 0.5) * np.sin(a) + (yy - h * 0.44) * np.cos(a) + (noise(w, h, 420, 3, 21) - 0.5) * 120
    big, mid, fine = noise(w, h, 260, 4, 22), noise(w, h, 90, 5, 23), noise(w, h, 22, 3, 24)
    haze = np.exp(-(v / 150) ** 2) * (0.55 + (big - 0.5) * 0.9)
    core = np.exp(-(v / 62) ** 2) * (0.6 + (mid - 0.5) * 1.3)
    rift = np.exp(-((v + 6 + 30 * np.sin(u / 120) + (mid - 0.5) * 60) / 17) ** 2) * np.clip(0.5 + (big - 0.45) * 3, 0, 1)
    ends = np.clip(1.2 - np.abs(u) / (w * 0.62), 0, 1) ** 0.8
    glow = np.clip((haze * 0.34 + core * 0.4) * (1 - rift * 0.72) * ends * (0.85 + (fine - 0.5) * 0.5), 0, 1)
    rose = np.clip((noise(w, h, 330, 3, 25) - 0.42) * 2.6, 0, 1)[..., None]
    col = c('#7fa9d6') + (c('#c9a8cf') - c('#7fa9d6')) * rose
    col = col + (c('#fbe9c6') - col) * np.clip(core * 1.1, 0, 1)[..., None] * 0.7
    im = np.dstack([np.clip(col, 0, 255), glow * 225]).astype(np.float32)
    dense = (np.exp(-(v / 88) ** 2) * (1 - rift * 0.7) + np.exp(-(v / 210) ** 2) * 0.22) * ends * (0.35 + mid)
    x, y = r.integers(2, w - 2, 90000), r.integers(2, h - 2, 90000)
    k = r.random(90000) < dense[y, x] * 0.42
    for px, py in zip(x[k], y[k]):
        b = r.random() ** 3
        tone = c('#fff3d8') if r.random() < 0.6 else c('#cfe0ff')
        s = 1 if b < 0.86 else 2
        alpha = 40 + 200 * b
        q = im[py:py + s, px:px + s]
        q[..., 3] = np.maximum(q[..., 3], alpha)
        q[..., :3] = q[..., :3] * 0.2 + tone * 0.8
    return np.clip(im, 0, 255).astype(np.uint8)


def sky():
    """미리보기용 하늘. 사이트에서는 CSS 와 별이 이 자리를 맡습니다."""
    w, h = int(W * K), int(H * K)
    y = np.linspace(0, 1, h)[:, None, None]
    a, b, e = c('#0b1526'), c('#14364a'), c('#3f7a78')
    g = np.where(y < 0.55, a + (b - a) * y / 0.55, b + (e - b) * (np.maximum(y - 0.55, 0) / 0.45) ** 1.5)
    n = noise(w, h, 420, 5, 2)[..., None] - 0.5
    return np.clip(g * (1 + n * 0.9), 0, 255)


if __name__ == '__main__':
    if sys.argv[1:] == ['sky']:
        from PIL import Image
        Image.fromarray(cv2.cvtColor(clouds(), cv2.COLOR_BGRA2RGBA)).save(OUT / 'sky.webp', quality=40, alpha_quality=45, method=6)
        Image.fromarray(cv2.cvtColor(galaxy(), cv2.COLOR_BGRA2RGBA)).save(OUT / 'galaxy.webp', quality=40, alpha_quality=100, method=6)
        sys.exit()
    s = paint()
    rest, straight = Canvas(), Canvas()
    tail(rest, REST)
    tail(straight, [(100, 100), (100 + TAIL / 2, 100), (100 + TAIL, 100)])
    if len(sys.argv) > 1:
        lay(s, small(rest))
        a = s.im[..., 3:] / 255.0
        out = sky() * (1 - a) + s.im[..., :3]
        g = cv2.resize(galaxy(), (s.w, s.h)).astype(float)
        g[..., 3:] *= 1 - a * 255 / 255
        out = out + (g[..., :3] - out) * g[..., 3:] / 255 * 0.8
        cv2.imwrite(sys.argv[1], cv2.resize(out.astype(np.uint8), (1800, 900), interpolation=cv2.INTER_AREA))
        cv2.imwrite(sys.argv[1].replace('.png', '-wind.png'), cv2.resize(s.wind, (1200, 600)))
    else:
        im = s.im.astype(np.float32)
        im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
        a = im[..., 3:]
        im[..., :3] = np.where(a > 0, im[..., :3] * 255 / np.maximum(a, 1), 0)
        cv2.imwrite(str(OUT / 'hill.webp'), np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
        w = cv2.GaussianBlur(cv2.resize(s.wind, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 5)
        cv2.imwrite(str(OUT / 'hill-wind.webp'), w, [cv2.IMWRITE_WEBP_QUALITY, 80])
        def cut(im, box, name, width):
            x0, y0, x1, y1 = (int(v * K) for v in box)
            im = im[y0:y1, x0:x1].astype(np.float32)
            im = cv2.resize(im, (width, round(width * im.shape[0] / im.shape[1])), interpolation=cv2.INTER_AREA)
            im[..., :3] = np.where(im[..., 3:] > 0, im[..., :3] * 255 / np.maximum(im[..., 3:], 1), 0)
            cv2.imwrite(str(OUT / name), np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])

        # 자리는 src/app/about/NightHill.tsx 의 TAIL, REST 와 같습니다
        cut(straight.im, (60, 40, 60 + TAIL + 100, 160), 'hill-tail.webp', 480)
        cut(small(rest), (1490, 830, 1680, 990), 'hill-tail-rest.webp', 380)
