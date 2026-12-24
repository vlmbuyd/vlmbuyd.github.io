"""
소개 페이지에서 움직이는 먹그림 인형의 부위들. 표지의 나와 고양이, 이야기 여덟 장의 사람과 물건이 모두 여기서 나옵니다.
팔, 다리, 몸통, 꼬리처럼 휘는 것은 곧게 편 띠(ribbon)로, 머리와 손과 물건처럼 모양이 굳은 것은 조각(sprite)으로 그려 두 장에 모읍니다.
띠를 관절을 따라 휘고 조각을 얹어 사람으로 세우는 일은 화면(src/app/about/puppet)이 합니다.
쓰는 법: python3 scripts/ink/puppet.py [미리보기 폴더]
  public/about/ink-people.webp, ink-things.webp 와 src/app/about/puppet/atlas.json 을 만듭니다.
좌표는 바닥글의 작은 사람(Sitter)과 같은 낙서 칸입니다. 한 칸은 표지 그림에서 6, 여기서는 RES 픽셀입니다.
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import portrait as me  # noqa: E402
from brush import OCHRE, PAPER, Sheet, bezier, spline, svg  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
K = 6
MAUVE, CLAY, SAGE, LAV, BLUE, SKY, NAVY, BROWN, OAT = (206, 170, 196), (207, 151, 122), (162, 188, 156), (183, 168, 219), (143, 166, 236), (156, 195, 228), (52, 62, 92), (142, 98, 72), (226, 216, 195)
u = lambda p: np.asarray(p, float) * K


def path(d, at=u):
    """M 이 여러 번 나오는 길을 획마다 나눕니다. 가로선 H 는 L 로 풉니다."""
    d = re.sub(r'(-?[\d.]+) (-?[\d.]+)H(-?[\d.]+)', r'\1 \2L\3 \2', d)
    return [svg('M' + part, at) for part in d.split('M')[1:]]


def ink(s, d, w=6, at=u, **kw):
    for p in path(d, at):
        s.line(p, w, **{'taper': (0.08, 0.12), 'press': 0.3, 'wobble': 0.9, **kw})


def block(s, d, color=None, w=6.5, black=False, at=u, dry=0.13, shift=(3, 3)):
    if d.endswith('Z'):  # 첫 점까지 또박또박 돌아와야 모서리가 삐치지 않습니다
        d = d[:-1] + 'L' + ' '.join(re.findall(r'-?[\d.]+', d)[:2]) + 'Z'
    p = svg(d, at)
    s.fill(p, black=black, smooth=False)
    if color:
        s.tint(p, color, smooth=False, shift=shift, dry=dry)
    if w:
        s.line(p, w, taper=(0.02, 0.03), press=0.3, wobble=0.9)
    return p


def shade(s, a, b, n, w=1.9, **kw):
    s.hatch(u(a), u(b), n, w, **{'trim': 0.6, 'jitter': 2.5, **kw})


# ── 휘는 띠. 가로가 길이, 세로가 폭입니다. 가운데 CORE 만큼이 몸이고 바깥은 거친 가장자리가 놓일 자리입니다. ──
CORE = 0.8
RIBBONS = {}
SPRITES = {}


def ribbon(name, length, half, sheet='people', seed=3):
    def wrap(f):
        RIBBONS[name] = (length, half, sheet, seed, f)
        return f
    return wrap


def sprite(name, box, pivot, sheet='things', seed=5, at=None):
    def wrap(f):
        SPRITES[name] = (box, pivot, sheet, seed, f)
        return f
    return wrap


def bar(s, L, H, black=False, color=None):
    p = u([(-6, -H), (L + 6, -H), (L + 6, H), (-6, H)])
    s.fill(p, black=black, smooth=False)
    if color:
        s.tint(p, color, smooth=False, dry=0.13)


def long(s, L, H, n, w, white=False, lo=-1.0, hi=1.0, a=0.0, b=1.0, **kw):
    """띠의 길이 방향으로 흐르는 결. a..b 구간, lo..hi 폭 사이에 긋습니다."""
    xs = np.linspace(a, b, 4) * L
    s.hatch(u([(x, lo * H) for x in xs]), u([(x, hi * H) for x in xs]), n, w, white=white, **{'trim': 0.9, 'jitter': 3, **kw})


@ribbon('edge', 70, 8)
def _(s, L, H):
    bar(s, L, H, black=True)


@ribbon('line', 90, 2.6)
def _(s, L, H):
    bar(s, L, H, black=True)


@ribbon('cord', 90, 2.6)
def _(s, L, H):
    bar(s, L, H, color=OCHRE)
    long(s, L, H, 5, 1.6, trim=1.0)


@ribbon('paper', 30, 8)
def _(s, L, H):
    bar(s, L, H)


@ribbon('leg', 98, 10)
def _(s, L, H):
    bar(s, L, H)
    long(s, L, H, 13, 2.1, lo=0.25, hi=0.95, a=0.05, b=0.52, trim=0.6)
    long(s, L, H, 10, 2.0, lo=-0.85, hi=-0.1, a=0.6, b=0.95, trim=0.55)
    long(s, L, H, 3, 1.8, lo=0.4, hi=0.8, a=0.7, b=0.95, trim=0.5)


@ribbon('slacks', 98, 10)
def _(s, L, H):
    bar(s, L, H, color=(120, 122, 132))
    long(s, L, H, 26, 1.9, lo=-0.9, hi=0.95, trim=1.0)
    s.line(u([(0, 0.05 * H), (L * 0.5, 0), (L, 0.02 * H)]), 2.4, taper=(0, 0))


@ribbon('skin', 98, 10)
def _(s, L, H):
    """반바지 아래로 나온 맨다리와 양말"""
    bar(s, L, H)
    s.tint(u([(-6, -H), (L * 0.5, -H), (L * 0.5, H), (-6, H)]), NAVY, smooth=False, dry=0.12)
    long(s, L, H, 12, 1.8, a=0.0, b=0.46, trim=0.9)
    s.line(u([(L * 0.5, -H), (L * 0.505, 0), (L * 0.5, H)]), 5, taper=(0, 0))
    for x in (0.86, 0.9):
        s.line(u([(L * x, -H), (L * x, H)]), 4.5, taper=(0, 0))


@ribbon('sleeve', 62, 7)
def _(s, L, H):
    bar(s, L, H, black=True)
    long(s, L, H, 34, 1.5, white=True, trim=0.9)
    long(s, L, H, 8, 2.2, white=True, lo=-0.2, hi=0.6, a=0.1, b=0.5, trim=0.5)


@ribbon('sleeve-cloth', 62, 7)
def _(s, L, H):
    bar(s, L, H)
    long(s, L, H, 12, 1.9, lo=0.1, hi=0.95, trim=0.8)
    s.line(u([(L * 0.94, -H), (L * 0.94, H)]), 3.4, taper=(0, 0))


@ribbon('sleeve-stripe', 62, 7)
def _(s, L, H):
    bar(s, L, H)
    for i in range(9):
        s.line(u([(3 + i * 7, -H - 1), (4 + i * 7, 0), (3 + i * 7, H + 1)]), 17, taper=(0, 0), wobble=1.2)


@ribbon('sleeve-uniform', 62, 7)
def _(s, L, H):
    bar(s, L, H, color=NAVY)
    long(s, L, H, 18, 1.5, white=True, trim=1.0)
    s.fill(u([(L * 0.95, -H - 1), (L + 6, -H - 1), (L + 6, H + 1), (L * 0.95, H + 1)]), smooth=False)


@ribbon('coat', 80, 27)
def _(s, L, H):
    bar(s, L, H, black=True)
    long(s, L, H, 92, 1.6, white=True, trim=1.0, jitter=4)
    long(s, L, H, 16, 2.2, white=True, lo=-0.95, hi=-0.55, a=0.05, b=0.7, trim=0.6)


@ribbon('cloth', 80, 27)
def _(s, L, H):
    bar(s, L, H)
    long(s, L, H, 26, 2.0, lo=-0.95, hi=-0.35, a=0.02, b=0.8, trim=0.6)
    long(s, L, H, 12, 1.8, lo=0.1, hi=0.8, a=0.0, b=0.4, trim=0.5)


@ribbon('stripe', 80, 27)
def _(s, L, H):
    bar(s, L, H)
    for i in range(9):
        x = 5 + i * 9
        s.line(u([(x, -H - 1), (x + 1.4, 0), (x, H + 1)]), 24, taper=(0, 0), wobble=1.6, press=0.12)


@ribbon('uniform', 80, 27)
def _(s, L, H):
    """교복 윗옷. 셔츠 깃과 넥타이, 단추와 가슴 주머니가 앞(+)쪽에 옵니다."""
    bar(s, L, H, color=NAVY)
    long(s, L, H, 60, 1.5, white=True, trim=1.0, jitter=4)
    shirt = u([(L * 0.5, H * 0.62), (L * 1.04, H * 0.05), (L * 1.04, H * 1.05)])
    s.fill(shirt, smooth=False)
    s.line(shirt[:2], 6, taper=(0, 0))
    s.line(shirt[[0, 2]], 6, taper=(0, 0))
    tie = u([(L * 1.02, H * 0.5), (L * 0.9, H * 0.42), (L * 0.6, H * 0.52), (L * 0.55, H * 0.64), (L * 0.6, H * 0.74), (L * 0.9, H * 0.7), (L * 1.02, H * 0.66)])
    s.fill(tie, smooth=False)
    s.tint(tie, CLAY, smooth=False, dry=0.1)
    s.line(tie, 4.5, taper=(0, 0))
    for x in (0.4, 0.26, 0.12):
        o = u([(L * x + 1.5 * np.cos(a), H * 0.6 + 1.5 * np.sin(a)) for a in np.linspace(0, 6.3, 14)])
        s.fill(o, color=OCHRE)
        s.line(o, 3, taper=(0, 0))
    s.line(u([(L * 0.62, -H * 0.05), (L * 0.63, H * 0.26)]), 6, white=True, taper=(0, 0))


HANYANG = (38, 84, 140)


def outline(d):
    """600 칸짜리 마크의 길(M, L, C, S, Q, T, H, V)을 반지름 7 인 자수 크기의 점으로 풉니다."""
    out, cur, ctrl = [], np.zeros(2), None
    for cmd, nums in re.findall(r'([MLCSQTHV])([^MLCSQTHV]*)', d):
        v = [float(x) for x in re.findall(r'-?\d+\.?\d*', nums)]
        size = {'M': 2, 'L': 2, 'T': 2, 'H': 1, 'V': 1, 'Q': 4, 'S': 4, 'C': 6}[cmd]
        for i in range(0, len(v), size):
            q = v[i:i + size]
            q = [np.array([q[0], cur[1]])] if cmd == 'H' else [np.array([cur[0], q[0]])] if cmd == 'V' else [np.array(q[k:k + 2]) for k in range(0, size, 2)]
            if cmd in 'SC':
                a = q[0] if cmd == 'C' else (2 * cur - ctrl if ctrl is not None else cur)
                b = q[-2]
                out += list(bezier([cur, a, b, q[-1]], np.linspace(0, 1, 10))[1:])
                ctrl = b
            elif cmd in 'QT':
                a = q[0] if cmd == 'Q' else (2 * cur - ctrl if ctrl is not None else cur)
                out += list(bezier([cur, cur + (a - cur) * 2 / 3, q[-1] + (a - q[-1]) * 2 / 3, q[-1]], np.linspace(0, 1, 8))[1:])
                ctrl = a
            else:
                out.append(q[-1])
                ctrl = None
            cur = q[-1]
    return (np.array(out) - (318, 362)) / 42


DEEP, LIGHT = (168, 121, 58), (243, 218, 166)


def crayon(s, pts, w, color, **kw):
    """먹 아래에 비치는 색연필 선"""
    s._poly(s.hue, s.ribbon(u(pts), w, **{'taper': (0.1, 0.3), 'press': 0.25, 'wobble': 0.4, **kw}), color)


def knit(s, a, b, lanes, step):
    """뜨개 결. 안내선 a 와 b 사이를 lanes 골로 나누고, 골마다 V 자 코를 한 코씩 색연필로 얹습니다."""
    A, B = (np.asarray(spline(np.asarray(v, float), 0.4)) for v in (a, b))
    n = 200
    A, B = (np.stack([np.interp(np.linspace(0, len(v) - 1, n), np.arange(len(v)), v[:, i]) for i in (0, 1)], 1) for v in (A, B))
    r = s.rng
    L = np.linalg.norm(np.diff((A + B) / 2, axis=0), axis=1).sum()
    m = max(2, int(L / step))
    for k in range(lanes):
        lo, hi = k / lanes, (k + 1) / lanes
        if k:
            crayon(s, (A + (B - A) * lo)[::6], 2.6, DEEP, taper=(0.02, 0.02))
        for i in range(m):
            x = (i + r.uniform(0.3, 0.6)) / m
            f, g = int(min(x, 0.99) * (n - 1)), int(min(x + 0.95 / m, 0.99) * (n - 1))
            at = lambda q, v: A[q] + (B[q] - A[q]) * v
            for side in (lo + 0.08 / lanes, hi - 0.08 / lanes):
                mid = (lo + hi) / 2
                p, e = at(f, side), at(g, mid + (side - mid) * 0.12)
                crayon(s, [p, (p + e) / 2 + (at(f, side) - at(f, mid)) * 0.12, e], 3.0 if side < mid else 2.5, LIGHT if side < mid else DEEP)


@ribbon('sleeve-varsity', 62, 7)
def _(s, L, H):
    """과잠의 크림색 가죽 소매. 끝에 시보리 두 줄이 있습니다."""
    bar(s, L, H, color=(244, 236, 217))
    long(s, L, H, 13, 1.7, lo=0.1, hi=0.95, a=0.1, b=0.8, trim=0.8)
    s._poly(s.hue, u([(L * 0.86, -H - 1), (L + 7, -H - 1), (L + 7, H + 1), (L * 0.86, H + 1)]), HANYANG)
    for x in (0.9, 0.955):
        s._poly(s.hue, u([(L * x, -H - 1), (L * x + 1.1, -H - 1), (L * x + 1.1, H + 1), (L * x, H + 1)]), PAPER)
    s.line(u([(L * 0.86, -H), (L * 0.863, 0), (L * 0.86, H)]), 3.4, taper=(0, 0))


@ribbon('varsity', 80, 27)
def _(s, L, H):
    """과잠 몸판. 밑단은 줄무늬 시보리이고 앞(+)쪽에 똑딱단추가 줄지어 있습니다."""
    bar(s, L, H, color=HANYANG)
    long(s, L, H, 58, 1.5, white=True, a=0.12, trim=1.0, jitter=4)
    long(s, L, H, 14, 2.0, lo=-0.95, hi=-0.5, a=0.14, b=0.8, trim=0.6)
    for x, w, tone in ((0.015, 1.5, PAPER), (0.06, 1.5, PAPER)):
        s._poly(s.hue, u([(L * x, -H - 1), (L * x + w, -H - 1), (L * x + w, H + 1), (L * x, H + 1)]), tone)
    s.line(u([(L * 0.115, -H), (L * 0.118, 0), (L * 0.115, H)]), 4, taper=(0, 0))
    s.line(u([(L * 0.12, H * 0.72), (L * 0.6, H * 0.7), (L, H * 0.66)]), 3.6, taper=(0, 0))
    for x in np.linspace(0.18, 0.9, 6):
        o = u([(L * x + 1.35 * np.cos(a), H * 0.83 + 1.35 * np.sin(a)) for a in np.linspace(0, 6.3, 14)])
        s.fill(o)
        s.line(o, 2.6, taper=(0, 0))


# ── 장면마다 갈아입는 옷. 흰 바탕에 결만 그려 두고 색은 화면이 물들입니다(person.ts 의 tint). ──
def rake(s, a, b, n, w, **kw):
    """안내선 a 와 b 사이를 가로지르는 결. 점이 몇 개든 네 점으로 고쳐 넘깁니다."""
    four = lambda v: np.stack([np.interp(np.linspace(0, len(v) - 1, 4), np.arange(len(v)), np.asarray(v, float)[:, i]) for i in (0, 1)], 1)
    s.hatch(u(four(a)), u(four(b)), n, w, **kw)


def cuff(s, L, H, x=0.9):
    s.line(u([(L * x, -H), (L * (x + 0.006), 0), (L * x, H)]), 3.4, taper=(0, 0))
    rake(s, [(L * (x + 0.02), -0.9 * H), (L * (x + 0.02), 0.9 * H)], [(L * 1.02, -0.9 * H), (L * 1.02, 0.9 * H)], 9, 1.7, trim=0.2, jitter=0.6)


@ribbon('hood', 80, 27)
def _(s, L, H):
    """후드티. 앞(+)쪽에 캥거루 주머니와 끈이 있습니다."""
    bar(s, L, H)
    long(s, L, H, 24, 1.8, lo=-0.95, hi=-0.45, a=0.1, b=0.85, trim=0.7)
    long(s, L, H, 8, 1.6, lo=-0.3, hi=0.5, a=0.5, b=0.95, trim=0.5)
    s.line(u([(L * 0.1, -H), (L * 0.104, 0), (L * 0.1, H)]), 3.6, taper=(0, 0))
    rake(s, [(-1, -0.95 * H), (-1, 0.95 * H)], [(L * 0.085, -0.95 * H), (L * 0.085, 0.95 * H)], 26, 1.6, trim=0.2, jitter=0.8)
    s.line(u([(L * 0.12, H * 0.02), (L * 0.36, H * 0.12), (L * 0.42, H * 0.5), (L * 0.42, H * 1.02)]), 4.2, taper=(0.02, 0))
    s.line(u([(L * 0.16, H * 0.1), (L * 0.33, H * 0.18), (L * 0.385, H * 0.5), (L * 0.39, H * 0.9)]), 1.8, taper=(0.1, 0.1))
    for y, n in ((0.52, 0.62), (0.74, 0.68)):
        s.line(u([(L, H * y), (L * 0.84, H * (y + 0.03)), (L * n, H * (y + 0.01))]), 4.4, taper=(0, 0.05))
        s.line(u([(L * n, H * y), (L * (n - 0.05), H * (y + 0.01))]), 8, taper=(0, 0))


@ribbon('sleeve-hood', 62, 7)
def _(s, L, H):
    bar(s, L, H)
    long(s, L, H, 11, 1.8, lo=0.15, hi=0.95, b=0.86, trim=0.75)
    cuff(s, L, H, 0.88)


@ribbon('check', 80, 27)
def _(s, L, H):
    """체크 셔츠. 앞(+)쪽에 단추줄과 가슴 주머니가 있습니다."""
    bar(s, L, H)
    for i in range(7):
        x = 6 + i * 11.6
        s._poly(s.ink, s.ribbon(u([(x, -H - 1), (x + 0.8, 0), (x, H + 1)]), 17, taper=(0, 0), press=0.1), 82)
        s.line(u([(x + 5.8, -H - 1), (x + 6.4, 0), (x + 5.8, H + 1)]), 2, taper=(0, 0))
    for y in np.linspace(-0.86, 0.5, 5):
        s._poly(s.ink, s.ribbon(u([(-6, H * y), (L * 0.5, H * (y + 0.02)), (L + 6, H * y)]), 17, taper=(0, 0), press=0.1), 82)
        s.line(u([(-6, H * (y + 0.17)), (L * 0.5, H * (y + 0.19)), (L + 6, H * (y + 0.17))]), 2, taper=(0, 0))
    s.line(u([(-6, H * 0.66), (L + 6, H * 0.64)]), 3.8, taper=(0, 0))
    for x in np.linspace(0.12, 0.92, 6):
        o = u([(L * x + 1.2 * np.cos(a), H * 0.8 + 1.2 * np.sin(a)) for a in np.linspace(0, 6.3, 14)])
        s.fill(o)
        s.line(o, 2.4, taper=(0, 0))
    s.line(u([(L * 0.76, H * 0.02), (L * 0.6, H * 0.02), (L * 0.57, H * 0.24), (L * 0.6, H * 0.46), (L * 0.76, H * 0.46), (L * 0.76, H * 0.02)]), 3, taper=(0, 0))


@ribbon('sleeve-check', 62, 7)
def _(s, L, H):
    bar(s, L, H)
    for i in range(6):
        x = 4 + i * 11
        s._poly(s.ink, s.ribbon(u([(x, -H - 1), (x + 0.6, 0), (x, H + 1)]), 15, taper=(0, 0), press=0.1), 82)
    for y in (-0.5, 0.35):
        s._poly(s.ink, s.ribbon(u([(-6, H * y), (L + 6, H * y)]), 13, taper=(0, 0), press=0.1), 82)
    cuff(s, L, H, 0.93)


@ribbon('padding', 80, 27)
def _(s, L, H):
    """누빔이 두툼한 겨울 외투"""
    bar(s, L, H)
    for i in range(7):
        x = L * (0.04 + i * 0.145)
        s.line(u([(x, -H - 1), (x + 1.8, -H * 0.4), (x + 1.4, H * 0.3), (x, H * 0.7)]), 4.2, taper=(0, 0.05), wobble=1.4)
        rake(s, [(x + 2, -H * 0.9), (x + 2.6, -H * 0.2), (x + 2, H * 0.6)], [(x + 5.4, -H * 0.88), (x + 5, -H * 0.2), (x + 4.4, H * 0.6)], 15, 1.6, trim=0.5, jitter=1.4)
    s.line(u([(-6, H * 0.7), (L + 6, H * 0.68)]), 4.6, taper=(0, 0))
    s.line(u([(-6, H * 0.8), (L + 6, H * 0.78)]), 2, taper=(0, 0))


@ribbon('sleeve-padding', 62, 7)
def _(s, L, H):
    bar(s, L, H)
    for i in range(6):
        x = L * (0.08 + i * 0.15)
        s.line(u([(x, -H - 1), (x + 1.6, 0), (x, H + 1)]), 3.4, taper=(0, 0))
        rake(s, [(x + 1.6, -H * 0.7), (x + 2, H * 0.9)], [(x + 4.4, -H * 0.6), (x + 4.6, H * 0.9)], 5, 1.5, trim=0.4, jitter=0.8)


@ribbon('denim', 80, 27)
def _(s, L, H):
    """청재킷. 세로 박음질과 가슴 덮개, 앞(+)쪽 단추줄이 있습니다."""
    bar(s, L, H)
    long(s, L, H, 46, 1.3, trim=1.0, jitter=3)
    for a in (0.09, 0.62):
        s.line(u([(L * a, -H), (L * a + 0.4, 0), (L * a, H)]), 3.4, taper=(0, 0))
        s.line(u([(L * a + 1.6, -H), (L * a + 2, 0), (L * a + 1.6, H)]), 1.5, taper=(0, 0))
    for y, e in ((-0.1, 0.62), (0.42, 0.62)):
        s.line(u([(L * 0.09, H * (y + 0.06)), (L * e, H * y)]), 2.6, taper=(0, 0))
    s.line(u([(L * 0.62, -H * 0.06), (L * 0.54, H * 0.17), (L * 0.62, H * 0.4)]), 3, taper=(0, 0))
    s.line(u([(-6, H * 0.7), (L + 6, H * 0.68)]), 3.6, taper=(0, 0))
    for x in np.linspace(0.05, 0.92, 6):
        s.line(u([(L * x, H * 0.84), (L * x + 1.6, H * 0.84)]), 11, taper=(0, 0))


@ribbon('sleeve-denim', 62, 7)
def _(s, L, H):
    bar(s, L, H)
    long(s, L, H, 14, 1.3, trim=0.9)
    s.line(u([(-3, 0.5 * H), (L * 0.9, 0.42 * H)]), 2, taper=(0, 0))
    cuff(s, L, H, 0.9)


@sprite('hoodie-back', (10, -98, 54, -58), (43, -80), 'people', 31)
def _(s):
    """등 뒤로 넘겨 둔 후드. 목덜미에서 등을 타고 흘러내려 납작하게 눕습니다. 목보다 먼저 그려, 앞에서는 목이 그대로 보입니다."""
    d = 'M50 -79C45 -82.500 40.500 -86 36 -85C31 -83.500 27 -77.500 24.500 -70C23 -65 25 -61.500 29.500 -61.500C36 -62 44 -67 50.500 -71.500Z'
    p = svg(d, u)
    s.fill(p, smooth=False)
    s.line(p, 6, taper=(0.02, 0.03), press=0.35, wobble=0.9)
    # 모자 안쪽 그늘과 접힌 주름
    rake(s, [(47, -78), (41, -81), (36, -83)], [(44, -74), (37, -75), (32, -78)], 15, 2.1, trim=0.5, jitter=1.2)
    ink(s, 'M36 -84C31.500 -80 31 -75.500 35 -73.500C39 -72 44 -73 48.500 -75', 3.8, taper=(0.1, 0.3), press=0.45)
    ink(s, 'M29 -77C27 -72 27 -68.500 30 -66M32 -68C35.500 -67 39 -67.500 42.500 -69', 2.8, taper=(0.3, 0.5), press=0.5)


@sprite('hoodie', (24, -88, 64, -56), (43, -80), 'people', 33)
def _(s):
    """후드티의 넥라인. 목 아래에 낮게 둘러앉고, 앞에서 겹치는 자리에 끈 구멍이 있습니다."""
    d = 'M31.500 -81C34 -76.500 43 -74 55 -79C58 -78.500 59 -75.500 57 -73C48 -67.500 34 -68.500 28.500 -75C27.500 -78 29 -81.500 31.500 -81Z'
    p = svg(d, u)
    s.fill(p, smooth=False)
    s.line(p, 5.8, taper=(0.02, 0.03), press=0.35, wobble=0.8)
    ink(s, 'M31 -77C37 -72.500 47 -71.500 56 -75.500M49 -77.500C50 -75 50 -72.500 49 -70.500', 2.6, taper=(0.2, 0.4), press=0.5)
    for x, y in ((46, -72.6), (52.500, -74.2)):
        s.line(u([(x, y - 0.6), (x + 0.2, y + 0.6)]), 8, taper=(0, 0))


@sprite('collar', (24, -92, 68, -60), (43, -80), 'people', 32)
def _(s):
    """셔츠 깃. 목을 얇게 두른 띠에서 두 갈래 깃이 옷 위로 접혀 내려옵니다. 목은 가리지 않습니다."""
    far = 'M50.500 -80L58 -79.500C60 -76 60.500 -72.500 60 -69L53.500 -74Z'
    near = 'M33.500 -83.500C38 -79.500 45 -78 52 -80C54 -76 54.500 -71.500 53.500 -65.500C50 -68 47 -70 44 -71C39 -71.500 34.500 -73 31.500 -76C31 -79 31.800 -82 33.500 -83.500Z'
    for d in (far, near):
        block(s, d, w=4.8)
    ink(s, 'M34 -80C39 -76.500 45.500 -75.500 51 -77', 2.2, taper=(0.3, 0.5), press=0.5)
    rake(s, [(33, -77), (38, -74.5), (44, -73)], [(34, -74.5), (39, -72.6), (44, -71.6)], 8, 1.5, trim=0.5, jitter=1)


@sprite('crew', (24, -90, 64, -60), (43, -80), 'people', 35)
def _(s):
    """맨투맨과 티셔츠의 둥근 목둘레"""
    d = 'M33.500 -82.500C37 -78.500 45 -76.500 53.500 -79.500C55.500 -79 56 -76.500 54.500 -75C46 -71.500 36 -73 31.500 -78C31 -80.500 32 -83 33.500 -82.500Z'
    p = svg(d, u)
    s.fill(p, smooth=False)
    s.line(p, 4.8, taper=(0.02, 0.03), press=0.35, wobble=0.6)
    rake(s, [(34, -79.5), (43, -76.6), (53, -77.8)], [(33.5, -77.5), (43, -74.4), (53.5, -76)], 12, 1.5, trim=0.3, jitter=0.5)


@sprite('tie', (46, -84, 64, -56), (43, -80), 'people', 34)
def _(s):
    """교복 넥타이의 매듭. 깃 아래에 놓여 두 갈래 사이로만 보입니다."""
    block(s, 'M52 -79L58 -78.500L58.500 -71L55.500 -68.500L52.500 -71.500Z', CLAY, 4.4)
    ink(s, 'M53.500 -76L56.500 -71.500', 2, taper=(0.2, 0.4))


@sprite('lion', (-7.5, -7.5, 7.5, 7.5), (0, 0), 'people', 4)
def _(s):
    """과잠 소매의 한양대학교 사자 자수. 사이트의 이력에서 쓰는 마크(OrgMarks.tsx)를 그대로 읽어 옮깁니다."""
    page = (ROOT / 'src/components/OrgMarks.tsx').read_text()
    page = page[page.index('export function HanyangMark'):]
    page = page[:page.index('</svg>')]
    for attrs in re.findall(r'<path([^>]*)/>', page):
        tone = (244, 236, 217) if 'var(--bg)' in attrs else HANYANG
        for part in re.sub(r'\s+', ' ', re.search(r' d="([^"]+)"', attrs)[1]).split('Z'):
            if part.strip():
                q = outline(part) * K
                s._poly(s.hue, q, tone)
                s._poly(s.cover, q, 255)


@ribbon('scarf', 36, 7)
def _(s, L, H):
    bar(s, L, H, color=OCHRE)
    knit(s, [(-2, -H * 0.95), (L / 2, -H * 0.95), (L + 2, -H * 0.95)], [(-2, H * 0.95), (L / 2, H * 0.95), (L + 2, H * 0.95)], 5, 2.5)
    long(s, L, H, 9, 1.4, lo=0.45, hi=0.95, a=0.02, b=0.9, trim=1.0)
    for x in (0.72, 0.8):  # 끝단에 짜 넣은 두 줄
        s._poly(s.hue, s.ribbon(u([(L * x, -H), (L * x + 0.3, 0), (L * x, H)]), 9, taper=(0, 0)), PAPER)


@ribbon('fur', 44, 12, seed=12)
def _(s, L, H):
    """검은 고양이의 털. 드문드문 빛나는 결만 둡니다."""
    bar(s, L, H, black=True)
    long(s, L, H, 20, 1.2, white=True, lo=-0.8, hi=0.1, a=0.04, b=0.96, trim=1.4, jitter=4)


# ── 머리. 원래 머리(portrait.py)와 같은 자리에 그리고, 목이 붙는 (45, -84)를 축으로 삼습니다. ──
HEAD_BOX, NECK = (6, -147, 74, -80), (45, -84)
ME_BOX = (3, -151, 75, -77)
RAW = lambda q: np.asarray(q, float) * K


# 얼굴 옆선. 이마에서 콧등으로 살짝 들어갔다가 코끝, 입술, 턱으로 이어집니다. 턱 뒤로는 목 속으로 흘러들어 얼굴과 목이 한 살로 이어집니다.
FACE = 'M31 -96C31 -116 42 -126 54 -124C62 -122 65.500 -115 65 -108C64.600 -105.500 65.200 -104 66.200 -102.500C67.600 -100.600 69.400 -99.600 69.600 -98.600C69.700 -97.400 67.600 -97 66.200 -96.600C66.900 -95.400 66.900 -94.600 65.900 -93.800C66.500 -92.800 66.300 -91.800 65.400 -91.200C65.200 -88 62.500 -84.600 57.500 -83.600C54.500 -83.100 52 -83 50.200 -82.200L49.600 -79.400L40.200 -79.400L38.400 -84.600C35 -87.600 32 -91 31 -96Z'
JAW = 'M65.400 -91.200C65.200 -88 62.500 -84.600 57.500 -83.600C53.500 -82.900 49.500 -83.400 46.500 -84.800'
NAPE = 'M31 -96C32 -91 35 -87.600 38.200 -84.800'
HAIRINK, SHEEN = (43, 45, 60), (138, 148, 182)
CROWN = np.array((39, -133.0))


def tuft(tips, sway=0.26):
    """머리칼 끝(tip)과 그 사이 골(valley)을 번갈아 받아, 끝이 휘며 뾰족해지는 윤곽을 만듭니다."""
    out = []
    pts = [np.asarray(p[:2], float) for p in tips]
    for i, p in enumerate(pts):
        q = pts[(i + 1) % len(pts)]
        d = q - p
        n = np.array([-d[1], d[0]])
        k = tips[i][2] if len(tips[i]) > 2 else sway
        out += list(bezier([p, p + d * 0.34 + n * k, p + d * 0.72 + n * k * 0.9, q], np.linspace(0, 1, 9))[:-1])
    return np.array(out)


def flow(s, ends, n, w, color, a=0.0, b=1.0, spread=1.0, crown=CROWN, bulge=0.2, seed=None):
    """가마에서 끝점들까지 흐르는 머리칼. ends 를 잇는 선 위의 아무 데나 닿습니다."""
    r = s.rng
    ends = np.array(ends, float)
    for _ in range(n):
        v = r.random() * (len(ends) - 1)
        i = int(v)
        e = ends[i] + (ends[i + 1] - ends[i]) * (v - i) + r.normal(size=2) * 0.3 * spread
        c = crown + r.normal(size=2) * 1.6 * spread
        d = e - c
        nrm = np.array([d[1], -d[0]]) * (1 if e[0] > c[0] else -1)
        g = [c, c + d * 0.3 + nrm * bulge, c + d * 0.72 + nrm * bulge * 0.9, e]
        lo = r.uniform(a, max(a, b - 0.3))
        q = bezier(g, np.linspace(lo, min(b, lo + r.uniform(0.22, 0.5)) * 0.98, 36))
        o = s.ribbon(u(q), w * r.uniform(0.6, 1.4), taper=(0.35, 0.5), wobble=0.5, press=0.4)
        if color is None:
            s._poly(s.ink, o, 255)
        else:
            s._poly(s.ink, o, 0)
            s._poly(s.hue, o, color)


def smooth(p, n=9):
    """점들을 지나는 매끄러운 선 (Catmull-Rom)"""
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    v = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = [0.5 * (2 * b + (c - a) * v + (2 * a - 5 * b + 4 * c - d) * v ** 2 + (3 * b - a - 3 * c + d) * v ** 3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])]
    return np.vstack([*out, p[-1:]])


def oval_pts(x, y, a, b, n=48):
    t = np.linspace(0, 2 * np.pi, n)
    return np.stack([x + a * np.cos(t), y + b * np.sin(t)], 1)


def ear(s, x, y, k=1.0):
    p = u([(x - 3.2 * k, y - 4.6 * k), (x + 0.6 * k, y - 6 * k), (x + 3.4 * k, y - 3 * k), (x + 2.4 * k, y + 1.6 * k), (x - 0.4 * k, y + 5.2 * k), (x - 2.8 * k, y + 2.6 * k)])
    s.fill(p)
    s.line(np.vstack([spline(p), p[:1]]), 5, taper=(0, 0))
    s.line(u([(x - 1.4 * k, y - 2.8 * k), (x + 1.2 * k, y - 3 * k), (x + 0.8 * k, y), (x - 0.8 * k, y + 1.6 * k)]), 3, taper=(0.1, 0.3))


def profile(s, blush=True):
    p = svg(FACE, u)
    s.fill(p, smooth=False)
    if blush:  # 볼에 비스듬히 그은 색연필
        for k in range(5):
            x = 49.6 + k * 1.6
            crayon(s, [(x, -91.4), (x + 1.3, -94.2)], 3.4, (232, 178, 160), taper=(0.2, 0.3))
    # 테두리는 이마에서 입술까지, 턱은 목에 닿으며 옅어지고, 턱과 목 사이를 가로지르는 줄은 긋지 않습니다.
    lips = int(np.argmin(np.hypot(*(p - u((65.4, -91.2))).T)))
    s.line(p[11:lips + 1], 5.6, taper=(0.05, 0.0), press=0.3, wobble=0.5)
    ink(s, JAW, 5.6, taper=(0, 0.55), wobble=0.4)
    ink(s, NAPE, 5.2, taper=(0, 0.1), wobble=0.4)


# 내 머리. 점은 (x, y, 다음 점까지 휘는 정도) 이고 앞머리, 귀 뒤와 네 갈래로 짧게 떨어지는 뒷머리, 뒤통수에서 이마까지 차례로 한 바퀴 돕니다.
# 윤곽은 살짝 울퉁불퉁하게 두고 뾰족하게 세우지 않습니다. 삐져나온 올은 정수리에 두 가닥만 둡니다.
ME_TIPS = [
    (68.8, -107, 0.12), (65.8, -112), (63.6, -105, 0.1), (60.6, -110.4), (56.6, -105, 0.1), (54.4, -109.6), (50, -101.4, 0.1), (48.4, -106), (45.8, -93.6, 0.06), (44.8, -104.6),
    (38.4, -105), (38.2, -93, 0.1), (35.6, -86, 0.2), (32.4, -89), (27.4, -83.6, 0.2), (26.4, -87.6), (19.4, -85.6, 0.22), (19.8, -90.6), (13.8, -91, 0.2), (15.6, -98, -0.22),
    (12.8, -108, -0.2), (14.4, -120, -0.2), (21.6, -131, -0.2), (32.4, -138.2, -0.12), (39, -138.8, 0.1), (47.4, -143.2, -0.2), (57.6, -137.4, -0.2), (65.4, -128.4, -0.18), (69, -116.6, -0.1),
]
ME_ENDS = [(68.4, -109.5), (63.6, -107), (56.6, -106.6), (50, -103), (45.8, -96), (38.2, -95), (35.4, -88.5), (27.4, -86), (19.8, -88), (14.6, -92.4), (14.8, -99), (14.4, -110), (16, -120)]


def haircut(s, name='me'):
    profile(s)
    o = u(tuft(ME_TIPS))
    s.fill(o, smooth=False, color=HAIRINK)
    flow(s, ME_ENDS, 120, 3.0, None, 0.05, 1.0)
    flow(s, ME_ENDS, 60, 4.6, None, 0.62, 1.0)  # 끝으로 갈수록 짙어집니다
    flow(s, ME_ENDS, 34, 2.2, SHEEN, 0.3, 0.66)
    s.line(np.vstack([o, o[:1]]), 5.4, taper=(0, 0), press=0.34, wobble=0.6)
    ear(s, 42, -99.4, 0.96)
    for d in ('M67 -112C65 -120 58 -129 46 -134', 'M61 -110C59 -118 53 -126 43 -133', 'M54 -108C53 -117 48 -126 41 -133', 'M37 -94C34 -106 33 -120 37 -132', 'M27 -88C21 -100 22 -119 34 -132', 'M18 -91C14 -106 18 -124 32 -134'):
        ink(s, d, 4.2, taper=(0.1, 0.7), press=0.5)  # 가닥을 나누는 굵은 결
    for d in ('M40 -138C42 -145 47 -148 53 -147', 'M27 -134C22 -139 17 -140 13 -138'):
        ink(s, d, 2.8, taper=(0.05, 0.8), press=0.4)


@sprite('head', ME_BOX, NECK, 'people', 9)
def _(s):
    """나. 눈, 눈썹, 입, 안경, 헤드폰은 화면이 얼굴 위에 따로 그려 표정이 바뀝니다."""
    haircut(s)


@sprite('wrap', (20, -96, 69, -64), (43, -80), 'people', 10)
def _(s):
    """목을 두 번 두른 목도리. 턱 밑을 감싼 겹 아래로 앞자락이 한 번 더 늘어집니다."""
    back = 'M25 -84C29 -94 53 -94 62 -86C65 -82 63 -78 58 -77C48 -74 34 -75 27 -79C24 -81 24 -82 25 -84Z'
    front = 'M24 -81C32 -76 50 -75 63 -82C67 -77 64 -70 55 -68C44 -65 30 -68 24.500 -74C22.500 -76 22.500 -79 24 -81Z'
    for d, a, b, lanes in ((back, [(23, -84), (33, -91.5), (47, -92), (64, -85)], [(24, -79), (34, -75), (50, -74), (64, -78)], 5), (front, [(22, -80), (34, -75.5), (50, -75), (65, -81)], [(23, -73), (34, -67), (50, -65.500), (64, -71)], 4)):
        p = svg(d, u)
        s.fill(p, smooth=False)
        s.tint(p, OCHRE, smooth=False, shift=(0, 0), dry=0.05)
        knit(s, a, b, lanes, 2.5)
        s.line(p, 6.5, taper=(0.02, 0.03), press=0.35, wobble=0.9)
    # 접힌 골과 그늘
    s.hatch(u([(26, -80), (36, -75.6), (48, -75), (60, -79.5)]), u([(27, -78), (37, -73.8), (48, -73.2), (60, -77.5)]), 6, 1.7, trim=0.7, jitter=1.5)
    s.hatch(u([(25, -72.5), (34, -68), (46, -67), (57, -69.5)]), u([(26, -74.500), (35, -70), (46, -69), (58, -72)]), 7, 1.5, trim=0.7, jitter=1.5)
    ink(s, 'M40 -88C46 -89 52 -88 56 -85M30 -85C33 -87 36 -88 38 -88M34 -72C39 -70.500 44 -70 49 -70.500', 2.6, taper=(0.3, 0.5), press=0.5)


@sprite('knot', (-9, -9, 10, 9), (0, 0), 'people', 15)
def _(s):
    """목도리를 한 번 묶은 매듭. 겹을 가로질러 감은 띠입니다."""
    d = 'M-4 -6.800C-1 -8.200 3.600 -7.600 5.600 -4.600C7.600 -1.200 7 3.200 4.600 5.800C2.200 8 -2.400 8 -4.800 5.600C-7.200 2.800 -6.800 -4.800 -4 -6.800Z'
    p = svg(d, u)
    s.fill(p, smooth=False)
    s.tint(p, OCHRE, smooth=False, shift=(0, 0), dry=0.04)
    knit(s, [(-3, -7.6), (-7.4, 0), (-4, 7.4)], [(4, -7.6), (8, -0.6), (3.6, 7.4)], 4, 2.4)
    s.line(p, 6, taper=(0.02, 0.03), press=0.35, wobble=0.8)
    ink(s, 'M-1.500 -6.500C-3.500 -2 -3 2.500 -1 6.500M2.500 5.500C4 2.500 4.200 0.500 3.600 -1.500', 2.4, taper=(0.3, 0.7), press=0.5)


@sprite('wing', (-2, -13, 15, 12), (0, 0), 'people', 15)
def _(s):
    """나비의 오른쪽 날개. 위아래 두 장에 잎맥과 점무늬가 있습니다. 왼쪽은 뒤집어 찍습니다."""
    for d, tone in (('M0.500 0.500C4 1 9.500 2.500 10.500 6C11.200 9.500 7.500 11 4.800 9C2.400 7 1 4 0.500 0.500Z', (222, 178, 104)),
                    ('M0.300 0.500C1.500 -5 6 -11.500 11 -11.800C14.200 -11.800 14 -6.500 12 -3C9.800 0.600 4.500 1.600 0.300 0.500Z', (130, 156, 232))):
        p = svg(d, u)
        s.fill(p, smooth=False)
        s.tint(p, tone, smooth=False, shift=(0, 0), dry=0.05)
        s.line(p, 5.5, taper=(0.02, 0.03), press=0.35, wobble=0.6)
    for d in ('M1.500 -1C4.500 -4 7.500 -7 10 -8.500', 'M2 -0.300C5 -1.800 8 -3 10.500 -4', 'M2 2C4 4 6 6 7.500 7.200'):
        ink(s, d, 2.6, taper=(0.1, 0.7))
    for x, y, r in ((11, -9.600, 1), (11.900, -6.400, 0.8), (8.600, 7.800, 0.9)):
        o = u([(x + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, 6.3, 16)])
        s.fill(o)


@sprite('fringe', (-2, -9, 12, 9), (0, 0), 'people', 14)
def _(s):
    """목도리 끝의 술. 매듭지은 실 다발 다섯입니다."""
    r = s.rng
    for i, y in enumerate(np.linspace(-5.2, 5.2, 5)):
        for _ in range(4):
            e = (r.uniform(6.5, 9.4), y * 1.12 + r.uniform(-1.1, 1.1))
            q = u([(-0.6, y + r.uniform(-0.6, 0.6)), (3.4, y + r.uniform(-0.7, 0.7)), e])
            s.line(q, 7.5, taper=(0, 0.35), press=0.2, wobble=0.6)
            s._poly(s.hue, s.ribbon(q, 12, taper=(0, 0)), OCHRE)
            s._poly(s.ink, s.ribbon(q, 4.6, taper=(0, 0.3), press=0.2), 0)


def other(name, hair, color, extra=None, dark=False, seed=20, n=60):
    """주변 사람들. 얼굴선은 나와 같고, 머리 모양과 색만 다릅니다. 머리색 위에 같은 붓결을 얹습니다."""
    @sprite(name, HEAD_BOX, NECK, 'people', seed)
    def _(s):
        tone = HAIRINK if dark else color
        light = SHEEN if dark else tuple(int(v + (252 - v) * 0.5) for v in color)
        if extra:
            block(s, extra, tone)
        profile(s)
        p = svg(hair, u)
        s.fill(p, smooth=False, color=tone)
        ends = p[2:int(len(p) * 0.72):6] / K
        flow(s, ends, n, 2.2, None, 0.1, 1.0)
        flow(s, ends, n // 3, 3.6, None, 0.66, 1.0)
        flow(s, ends, n // 3, 2.2, light, 0.26, 0.62)
        s.line(p, 5, taper=(0.02, 0.03), press=0.4, wobble=0.7)


other('head-long', 'M66 -108C60 -112 56 -114 53 -118C50 -108 42 -104 38 -101C41 -92 40 -86 38 -81C24 -80 14 -84 15 -104C17 -127 34 -136 50 -134C63 -131 68 -121 66 -108Z', CLAY)
other('head-short', 'M66 -110C60 -108 53 -112 49 -116C47 -110 43 -106 40 -104C41 -99 38 -96 34 -93C24 -94 17 -102 18 -112C19 -127 34 -137 49 -135C61 -133 69 -122 66 -110Z', BROWN, seed=21)
other('head-bob', 'M66 -107C60 -110 56 -112 54 -116C50 -109 45 -105 41 -103C43 -95 43 -88 39 -82C28 -80 15 -84 15 -106C16 -127 33 -138 49 -136C62 -134 69 -122 66 -107Z', None, dark=True, seed=22)
other('head-bun', 'M66 -109C61 -110 57 -113 55 -118C51 -110 45 -106 40 -103C40 -96 37 -92 33 -89C23 -92 16 -100 17 -112C18 -127 34 -137 49 -135C62 -133 69 -122 66 -109Z', BROWN, 'M9 -132C9 -146 30 -147 31 -133C31 -120 10 -120 9 -132Z', seed=23)
other('head-curl', 'M66 -109C63 -106 58 -108 56 -112C53 -106 48 -108 47 -104C44 -100 41 -104 40 -99C42 -93 36 -88 32 -90C26 -86 20 -90 20 -95C13 -97 12 -104 16 -108C11 -114 14 -121 20 -122C20 -130 28 -134 34 -131C38 -139 48 -139 52 -133C60 -135 67 -129 65 -122C71 -119 71 -112 66 -109Z', CLAY, seed=24)


# ── 손과 신발 ─────────────────────────────────────────────────────────
@sprite('hand-type', (-4, -12, 19, 10), (0, 0), 'people')
def _(s):
    """엎은 손의 손등. 손가락(finger)은 따로 붙어 저마다 움직이므로 손가락이 이어지는 앞쪽은 테두리를 비웁니다."""
    p = svg('M-1.500 -4.800C2 -7.200 6.500 -9.200 11 -8.800C13.600 -8.400 14.400 -6 13.400 -3.800C12.400 -1 10.800 1.600 8.800 3C5.500 4.800 1.800 5 -1.500 4.600Z', u)
    s.fill(p, smooth=False)
    ink(s, 'M-1.500 -4.800C2 -7.200 6.500 -9.200 11 -8.800', 5)
    ink(s, 'M8.800 3C5.500 4.800 1.800 5 -1.500 4.600', 5)


@sprite('hand-far', (-4, -12, 20, 12), (0, 0), 'people')
def _(s):
    """먼 손의 손등. 손가락이 앞으로 더 나와 있으므로(person.ts 의 FAR) 윤곽이 첫 손가락과 새끼손가락까지 끊기지 않게 이어집니다."""
    p = svg('M-1.500 -4.800C1.500 -6.400 5 -7.900 8.600 -7.600C10.800 -7.400 12.600 -6.400 13.800 -5C13.700 -1.800 12.500 2.600 10.200 6.300C6.500 6.600 2 5.700 -1.500 4.600Z', u)
    s.fill(p, smooth=False)
    ink(s, 'M-1.500 -4.800C1.500 -6.400 5 -7.900 8.600 -7.600C10.800 -7.400 12.600 -6.400 14 -5', 5)
    ink(s, 'M10.600 6.300C6.500 6.600 2 5.700 -1.500 4.600', 5)


@sprite('finger', (-4, -6, 13, 9), (0, 0), 'people')
def _(s):
    """자판 위로 둥글게 굽힌 손가락 하나. (0, 0)이 손등에 붙는 마디입니다."""
    p = svg('M-2 -2.300C1.600 -3.400 5.200 -3 7.200 -0.800C8.600 0.900 9.200 2.900 8.900 4.700C8.300 6.300 6.300 6.100 5.900 4.600C5.500 3 4.600 2.200 2.900 2C1.200 2 -0.600 2.200 -2 2.100Z', u)
    s.fill(p, smooth=False)
    ink(s, 'M-1.400 -2.500C1.600 -3.400 5.200 -3 7.200 -0.800C8.600 0.900 9.200 2.900 8.900 4.700C8.300 6.300 6.300 6.100 5.900 4.600C5.500 3 4.600 2.200 2.900 2C1.800 2 0.800 2.100 0 2.150', 4)


@sprite('hand-open', (-3, -14, 24, 10), (0, 0), 'people')
def _(s):
    block(s, 'M-1 -5C2 -6 4 -9 6 -12C9 -13 10 -10 9 -6C13 -8 20 -8 21 -5C22 -3 19 -2 17 -2C21 -1 21 2 18 3C16 6 7 7 -1 5Z', w=6)


@sprite('hand-fist', (-3, -10, 19, 10), (0, 0), 'people')
def _(s):
    block(s, 'M-1 -5C3 -8 12 -9 15 -5C18 0 15 7 8 7C4 7 2 6 -1 5Z', w=6)
    ink(s, 'M8 -6C12 -5 13 -3 12 -1M9 0C12 0 13 2 11 3', 3.4)


@sprite('shoe', (-12, -6, 32, 11), (0, 0), 'people')
def _(s):
    block(s, 'M-9 -1L9 -3C16 -2 27 0 28 8L-10 8Z', w=7)
    ink(s, 'M-8 5L10 4.8L26 5', 3)


@sprite('ground', (-6, -4, 176, 8), (0, 0), 'people', 6)
def _(s):
    s.line(u([(-2, 0.6), (30, 0.1), (74, 0.8), (120, 0.1), (172, 0.6)]), 6, taper=(0.1, 0.12), press=0.45, wobble=1.4)
    s.hatch(u([(20, 2.2), (40, 2.6), (60, 2.2), (80, 2.6)]), u([(34, 3.8), (58, 4.2), (90, 3.8), (118, 4.2)]), 7, 2, trim=0.4)


# ── 노트북. 네모난 판 두 장을 화면에서 비스듬히 눕힙니다. 왼쪽 아래(0, 0)가 경첩입니다. ──
@sprite('keys', (-2.5, -26.5, 42.5, 2.5), (0, 0), 'people')
def _(s):
    """본체 윗면. 오른쪽(x = 0)이 경첩, 왼쪽이 손목을 두는 쪽이고 자판 다섯 줄과 트랙패드가 보입니다."""
    block(s, 'M0 0L40 0L40 -24L0 -24Z', w=5.5)
    for r, x in enumerate((3.2, 7, 10.8, 14.6, 18.4)):
        cuts = [2.2 + i * 1.98 for i in range(11)] if r < 4 else [2.2, 4.2, 6.2, 15.6, 17.8, 19.9, 22]
        for a, b in zip(cuts, cuts[1:]):
            s.fill(u([(x, -a - 0.12), (x + 3.15, -a - 0.12), (x + 3.15, -b + 0.5), (x, -b + 0.5)]), black=True, smooth=False)
    ink(s, 'M25.500 -7L36.500 -7L36.500 -17L25.500 -17Z', 2.4)


@sprite('lid', (-3, -47, 27, 3), (0, 0), 'people')
def _(s):
    p = svg('M0 0L24 0L24 -39C24 -43 23 -44 20 -44L4 -44C1 -44 0 -43 0 -39Z', u)
    s.fill(p, black=True, smooth=False)
    s.line(p, 6, taper=(0, 0), press=0.2)
    s.hatch(u([(2, -2), (2, -14), (2, -28), (2, -41)]), u([(22, -2), (22, -14), (22, -28), (22, -41)]), 24, 1.1, trim=1.0, white=True, jitter=4)
    s.line(u([(1.6, -3), (1.6, -38), (4, -42), (19, -42.4)]), 2.4, white=True, taper=(0.2, 0.3), press=0.4)
    for grow in (True, False):  # 한입 베어 문 사과. 둘레의 긁힌 자국을 덮은 뒤 오려 냅니다.
        for part in (me.APPLE, me.LEAF):
            q = np.concatenate([bezier(np.array(c, float), np.linspace(0, 1, 16)) for c in part])
            q = u(np.stack([12.4 + q[:, 0] * 5.5, -21 - q[:, 1] * 4.75], 1))
            if grow:
                s.fill(q, black=True, smooth=False)
                s.line(q, 20, taper=(0, 0), press=0, wobble=0)
            else:
                s.fill(q, smooth=False)


# ── 가방, 컵 ──────────────────────────────────────────────────────────
@sprite('bag', (-24, -50, 24, 4), (0, -46), 'people')
def _(s):
    block(s, 'M-18 0C-22 -14 -21 -34 -15 -42C-8 -48 8 -48 15 -42C21 -34 22 -14 18 0Z', CLAY, 7)
    block(s, 'M-16 -30C-8 -26 8 -26 16 -30C18 -40 12 -45 0 -45.500C-12 -45 -18 -40 -16 -30Z', CLAY, 5.5)
    block(s, 'M-11 -4C-12 -12 -11 -18 -9 -20L9 -20C11 -18 12 -12 11 -4Z', CLAY, 5)
    block(s, 'M-3 -31L3 -31L3 -23L-3 -23Z', OAT, 4)
    shade(s, [(-16, -3), (-18, -12), (-18, -22), (-16, -28)], [(-9, -22), (-10, -24), (-10, -26), (-9, -28)], 12)
    shade(s, [(12, -3), (13, -10), (14, -18), (14, -26)], [(18, -3), (19, -10), (19, -18), (17, -26)], 9)


@sprite('bag-hole', (-20, -52, 20, -30), (0, -46), 'people')
def _(s):
    block(s, 'M-16 -38C-16 -50 16 -50 16 -38C16 -33 -16 -33 -16 -38Z', black=True, w=5)


@sprite('cup', (-8, -13, 14, 3), (0, 0), 'people')
def _(s):
    block(s, 'M-6 -11L6 -11L5 1L-5 1Z', OAT, 5.5)
    ink(s, 'M6 -8.500C12 -9 12 -2 5.500 -2.500', 5)
    ink(s, 'M-6 -11C-3 -9 3 -9 6 -11', 3)


# ── 고양이 머리. 큰 귀와 볼 털이 난 검은 머리의 뒤통수와 얼굴 ──────────
def cat_head(s, face):
    half = [(0, -15.6), (2.6, -15.5), (3.6, -21), (6.4, -28), (9.4, -33), (12.2, -28), (13, -21), (11.4, -13.4), (12.3, -10), (12.4, -6.6), (12, -4), (13.4, -2.8), (11.8, -2.4), (12.6, -0.9), (10.6, -0.6), (8, 2.4), (4.4, 4.1), (0, 4.5)]
    soft = lambda side, a, b: spline(u([(side * x, y) for x, y in half[a:b + 1]]))
    parts = [soft(1, 0, 1), soft(1, 1, 4), soft(1, 4, 7), soft(1, 7, 10), u([half[10], half[11], half[12], half[13], half[14]]), soft(1, 14, 17)]
    right = np.vstack(parts)
    p = np.vstack([right, (right * (-1, 1))[::-1]])
    s.fill(p, black=True, smooth=False)
    s.line(p, 4, taper=(0.02, 0.02), press=0.3, wobble=0.6)
    for m in (-1, 1):
        if face:
            ear = u([(m * x, y) for x, y in ((9.4, -30), (11.4, -25.5), (11.6, -20), (10, -14.6), (6.6, -15.4), (5.8, -20), (7.2, -25.5))])
            s.fill(ear)
            s.tint(ear, MAUVE, dry=0.1, shift=(0, 0))
            for k in range(4):  # 귓속 털
                s.line(u([(m * (6.6 + k * 0.9), -14.6), (m * (7.4 + k * 0.8), -18.5 - k * 0.7)]), 2.6, taper=(0, 0.8))
        else:
            s.hatch(u([(m * 9.2, -30), (m * 11.4, -25), (m * 11.6, -20), (m * 10.6, -16)]), u([(m * 8, -28), (m * 7.4, -24), (m * 6, -20), (m * 5, -16)]), 6, 1.1, white=True, trim=0.8, jitter=3)
    if face:
        s.hatch(u([(-8.5, -12.6), (-3, -14.6), (3, -14.6), (8.5, -12.6)]), u([(-9, -11.2), (-3, -13.2), (3, -13.2), (9, -11.2)]), 4, 1.0, white=True, trim=1.2, jitter=2)
    else:  # 뒤통수에서 목으로 흘러내리는 결
        for x in np.linspace(-8, 8, 13):
            s.hatch(u([(x * 0.5, -13), (x * 0.8, -9), (x, -5), (x * 0.94, -1)]), u([(x * 0.55, -13), (x * 0.86, -9), (x * 1.06, -5), (x, -1)]), 1, 1.0, white=True, trim=1.4, jitter=2)


# 눈, 코, 수염은 고개를 따라 돌아야 하므로 화면(cat.ts)이 그립니다.
sprite('cat-back', (-17, -37, 17, 7), (0, 0), 'people', 6)(lambda s: cat_head(s, False))
sprite('cat-head', (-17, -37, 17, 7), (0, 0), 'people', 6)(lambda s: cat_head(s, True))


# ── 이야기의 물건들. 여기 좌표는 520 x 420 그림을 그대로 쓰므로 한 칸이 2.4배 작습니다. ──────
Q = 1 / 2.2
q = lambda p: np.asarray(p, float) * K * Q


def prop(name, box, pivot, seed=5):
    b = tuple(v * Q for v in box)
    return sprite(name, b, (pivot[0] * Q, pivot[1] * Q), 'things', seed)


def circle(x, y, r, n=40):
    return ' '.join(f"{'M' if i == 0 else 'L'}{x + r * np.cos(a):.2f} {y + r * np.sin(a):.2f}" for i, a in enumerate(np.linspace(0, 2 * np.pi, n)))


def pb(s, d, color=None, w=6, **kw):
    return block(s, d, color, w, at=q, **kw)


def pi(s, d, w=5, **kw):
    ink(s, d, w, at=q, **kw)


def ph(s, a, b, n, w=1.8, **kw):
    s.hatch(q(a), q(b), n, w, **{'trim': 0.6, 'jitter': 2, **kw})


@prop('monster', (228, 14, 316, 104), (271, 98))
def _(s):
    pb(s, 'M247 46L238 22L262 40Z', LAV, 5)
    pb(s, 'M286 40L306 20L296 48Z', LAV, 5)
    pb(s, 'M240 58C234 88 246 98 271 98C298 98 310 88 303 58C299 34 246 32 240 58Z', LAV)
    ph(s, [(244, 86), (256, 92), (270, 94), (286, 92)], [(244, 68), (252, 78), (268, 84), (290, 82)], 12)
    for x in (259, 284):
        s.fill(q([(x + 4 * np.cos(a), 61 + 6 * np.sin(a)) for a in np.linspace(0, 6.2, 14)]), black=True)
    s.fill(svg('M258 74C266 80 280 80 288 74C286 88 262 90 258 74Z', q), black=True, smooth=False)
    s.fill(q([(263, 76), (268, 77.5), (266, 82)]), smooth=False)
    s.fill(q([(276, 77.8), (282, 77), (280, 82)]), smooth=False)


for i, tone in enumerate((None, BLUE, CLAY, SAGE, OCHRE)):
    prop(f'tile-{i}', (-26, -22, 26, 22), (0, 0), 30 + i)(lambda s, tone=tone: pb(s, 'M-19 -14L18 -15L19 14L-18 15Z', tone))


@prop('flag', (-6, -44, 34, 6), (0, 0))
def _(s):
    pb(s, 'M1 -38L28 -30L2 -20Z', CLAY, 5)
    pi(s, 'M0 0L1 -40', 6)


@prop('dice', (-22, -22, 22, 22), (0, 0))
def _(s):
    pb(s, 'M-15 -14L15 -15L16 14L-14 16Z')
    for x, y in ((-6, -6), (0, 0), (7, 7)):
        s.fill(q([(x + 2.6 * np.cos(a), y + 2.6 * np.sin(a)) for a in np.linspace(0, 6.2, 12)]), black=True)


@prop('pad', (-52, -14, 52, 8), (0, 0))
def _(s):
    pb(s, 'M-46 2L-34 -9L46 -9L40 2Z')
    pi(s, 'M-24 -3C-18 -8 -12 0 -6 -5M2 -4L14 -4M20 -5L30 -5', 3)
    pi(s, 'M-46 2L-46 5L40 5L40 2', 4)


@prop('pencil', (-6, -48, 10, 6), (0, 0))
def _(s):
    pb(s, 'M0 0L-3 -8L-2 -42L5 -42L4 -8Z', OCHRE, 4.6)
    pi(s, 'M-3 -8L4 -8', 3)
    s.fill(q([(0, 0), (-1.4, -3.6), (1.8, -3.6)]), black=True, smooth=False)


@prop('washer', (306, 202, 492, 416), (398, 402))
def _(s):
    pb(s, 'M318 214C360 211 440 211 478 215C481 270 481 340 478 400L320 401C316 340 316 270 318 214Z', None, 7)
    ph(s, [(324, 392), (322, 350), (322, 300), (323, 260)], [(342, 394), (338, 350), (336, 300), (340, 262)], 16)
    ph(s, [(462, 392), (464, 350), (466, 300), (464, 262)], [(474, 392), (475, 350), (475, 300), (474, 262)], 11)
    pi(s, 'M319 250C370 247 430 248 479 251', 5)
    pi(s, 'M334 226H376M334 237H362', 4)
    pb(s, circle(441, 232, 8), OCHRE, 5)
    pb(s, circle(464, 232, 4), CLAY, 4)
    pb(s, circle(398, 326, 60), OAT, 7)
    pb(s, circle(398, 326, 48), NAVY, 6)


@prop('laundry', (346, 274, 450, 378), (398, 326))
def _(s):
    pb(s, 'M362 338C366 318 384 320 392 332C402 346 382 362 370 354Z', CLAY, 5)
    pb(s, 'M398 300C410 288 432 296 432 312C430 326 408 326 402 314Z', OCHRE, 5)
    pb(s, 'M404 346C414 334 434 336 434 344C428 360 410 364 404 356Z', None, 5)
    pb(s, 'M366 306C368 294 384 288 390 296C392 306 378 314 370 312Z', SKY, 5)


@prop('glass', (344, 272, 452, 380), (398, 326))
def _(s):
    s.line(svg('M362 322C362 304 374 292 392 288', q), 7, white=True, taper=(0.2, 0.3))
    s.line(svg('M366 340C365 336 364 334 364 332', q), 6, white=True, taper=(0.2, 0.3))


@prop('lamp', (360, -8, 432, 140), (396, 0))
def _(s):
    pi(s, 'M396 -6L396 84', 5, taper=(0, 0))
    pb(s, 'M384 82L408 82L426 112L366 112Z', CLAY)
    pb(s, 'M386 113C386 126 406 126 406 113Z', OCHRE, 5)


@prop('stool', (-44, -8, 44, 66), (0, 0))
def _(s):
    pi(s, 'M-26 4L-34 60M26 4L34 60M-30 36L30 36', 8, taper=(0, 0))
    pb(s, 'M-38 -4L38 -4L37 7L-37 7Z', BROWN)


@prop('basket', (-44, -46, 44, 8), (0, 0))
def _(s):
    pb(s, 'M-28 -26C-24 -42 -8 -42 -2 -32C8 -44 26 -40 28 -26Z', None, 5)
    pb(s, 'M-37 -27L37 -27L30 3L-30 3Z', BLUE)
    for x in (-18, -4, 10, 22):
        pi(s, f'M{x} -20L{x * 0.86:.1f} -4', 4.4)


@prop('book', (-40, -34, 40, 10), (0, 0))
def _(s):
    pb(s, 'M0 0C-10 -8 -24 -8 -34 -4L-34 -26C-24 -30 -10 -28 0 -20C10 -28 24 -30 34 -26L34 -4C24 -8 10 -8 0 0Z')
    pi(s, 'M0 -20L0 0', 4)
    pi(s, 'M-28 -20C-22 -22 -14 -21 -7 -17M-28 -13C-22 -15 -14 -14 -7 -10M28 -20C22 -22 14 -21 7 -17M28 -13C22 -15 14 -14 7 -10', 2.6)


@prop('strap', (300, -2, 396, 416), (348, 200))
def _(s):
    pb(s, 'M286 104C290 66 296 36 304 4L392 4C400 36 406 66 410 104Z', CLAY)
    pb(s, 'M286 304C290 344 296 374 304 408L392 408C400 374 406 344 410 304Z', CLAY)
    ph(s, [(296, 30), (292, 50), (290, 70), (288, 90)], [(316, 20), (314, 44), (312, 66), (312, 88)], 10)
    ph(s, [(296, 330), (300, 350), (303, 370), (308, 394)], [(316, 330), (320, 350), (323, 370), (328, 394)], 10)


SPRITES['strap'] = ((276 * Q, -6 * Q, 420 * Q, 416 * Q), *SPRITES['strap'][1:])


@prop('watch', (200, 58, 504, 350), (348, 204))
def _(s):
    pb(s, 'M484 188L500 190L500 218L484 220Z', OAT)
    pb(s, circle(348, 204, 137), None, 8)
    s.fill(svg(circle(348, 204, 129), q), black=True, smooth=False)
    s.fill(svg(circle(348, 204, 119), q), erase=True, smooth=False)


@prop('dino', (246, 168, 374, 266), (322, 258))
def _(s):
    pb(s, 'M284 256C292 236 304 226 318 220L320 190C320 176 352 174 366 184L366 200L344 204L345 211L357 213L343 218C345 236 340 250 330 257L304 257C298 254 290 256 284 256Z', None, 5.5, black=True)
    s.fill(q([(332 + 2.6 * np.cos(a), 189 + 2.6 * np.sin(a)) for a in np.linspace(0, 6.2, 12)]))


@prop('cactus', (392, 226, 436, 280), (411, 274))
def _(s):
    s.line(q([(411, 274), (411, 236)]), 17, taper=(0, 0.05))
    s.line(svg('M411 262C400 262 400 256 400 248', q), 11, taper=(0, 0.05))
    s.line(svg('M411 256C424 256 424 250 424 242', q), 11, taper=(0, 0.05))


prop('sun', (-24, -24, 24, 24), (0, 0))(lambda s: pb(s, circle(0, 0, 18), OCHRE, 5))


@prop('moon', (-24, -24, 24, 24), (0, 0))
def _(s):
    pb(s, 'M4 -17C-10 -16 -18 -4 -14 7C-10 18 4 21 14 13C2 13 -5 4 -4 -4C-3 -11 0 -15 4 -17Z', PAPER, 5)


@prop('phone', (186, 4, 364, 292), (273, 284))
def _(s):
    pb(s, 'M196 34C196 24 204 18 214 18L322 14C332 14 340 20 341 30L350 262C350 272 344 280 334 280L222 284C212 284 205 278 204 268Z', None, 8)
    pi(s, 'M250 29L286 28', 6)
    pb(s, 'M212 46L332 42L335 134L215 138Z', SAGE, 5)
    s.tint(svg('M213 104C240 92 262 118 286 100C304 88 320 96 334 86L335 134L215 138Z', q), SKY, smooth=False)
    pi(s, 'M232 134C240 104 262 112 280 92C292 80 312 74 324 48', 4.4)
    pi(s, 'M220 156H266M221 200H254', 6)
    pi(s, 'M220 172H296M221 184H280M221 216H304M222 228H290M222 252H268', 3.4)
    pb(s, 'M308 152L332 151L333 174L309 175Z', OCHRE, 4.4)
    pb(s, 'M312 200L336 199L337 222L313 223Z', CLAY, 4.4)


@prop('pin', (252, 56, 298, 108), (272, 102))
def _(s):
    pb(s, 'M272 102C256 82 260 62 275 62C290 62 294 82 272 102Z', CLAY, 5)
    s.fill(q([(275 + 4.4 * np.cos(a), 76 + 4.4 * np.sin(a)) for a in np.linspace(0, 6.2, 12)]))


@prop('picket', (-36, -128, 36, 6), (0, 0))
def _(s):
    s.fill(q([(-3, 0), (3, 0), (3, -72), (-3, -72)]), smooth=False)
    pi(s, 'M0 2L0 -70', 9, taper=(0, 0))
    pb(s, 'M-29 -122L29 -124L30 -66L-28 -65Z', None, 6)
    r = np.random.default_rng(3)
    cell = lambda x, y, k=6, b=True: s.fill(q([(x, y), (x + k, y), (x + k, y + k), (x, y + k)]), black=b, smooth=False)
    for i in range(7):
        for j in range(7):
            if (i < 3 and j < 3) or (i > 3 and j < 3) or (i < 3 and j > 3):
                continue
            if r.random() < 0.55:
                cell(-20.5 + i * 6, -116 + j * 6)
    for x, y in ((-20.5, -116), (3.5, -116), (-20.5, -92)):
        cell(x, y, 17)
        cell(x + 3.4, y + 3.4, 10.2, False)
        cell(x + 5.6, y + 5.6, 5.8)


prop('mini-phone', (-9, -14, 9, 14), (0, 0))(lambda s: (pb(s, 'M-6 -11L6 -11L6 11L-6 11Z', None, 5), s.tint(q([(-4, -8), (4, -8), (4, 6), (-4, 6)]), SAGE, smooth=False)))


@prop('board', (186, 6, 376, 164), (286, 152))
def _(s):
    pb(s, 'M196 40C194 26 204 18 218 18L338 14C352 14 360 22 361 36L364 106C364 120 356 128 342 128L300 130L286 152L274 131L216 132C204 132 198 124 198 112Z', None, 7)


for name, tone in (('node', None), ('node-clay', CLAY), ('node-ochre', OCHRE), ('node-sage', SAGE)):
    prop(name, (-13, -13, 13, 13), (0, 0))(lambda s, tone=tone: pb(s, circle(0, 0, 8), tone, 5))
for name, tone in (('leaf', SAGE), ('leaf-dry', OCHRE)):
    prop(name, (-22, -14, 22, 14), (0, 0))(lambda s, tone=tone: (pb(s, 'M-16 1C-6 -13 9 -10 16 2C4 13 -8 11 -16 1Z', tone, 4.4), pi(s, 'M-16 1L12 2', 3)))
for name, tone in (('bubble-ask', CLAY), ('bubble-ah', OCHRE)):
    @prop(name, (-22, -46, 22, 6), (0, 0))
    def _(s, ask=name == 'bubble-ask', tone=tone):
        pb(s, 'M-16 -26C-16 -42 16 -42 16 -26C16 -14 6 -12 2 -12L-3 -2L-6 -13C-12 -14 -16 -18 -16 -26Z', None, 5)
        pi(s, 'M-4 -29C-4 -36 6 -35 5 -29C4 -25 0 -26 0 -22' if ask else 'M0 -36L0 -24', 5)
        s.fill(q([(2.0 * np.cos(a), -18 + 2.0 * np.sin(a)) for a in np.linspace(0, 6.2, 10)]), black=True)


for name in ('think-plank', 'think-key'):
    @prop(name, (-34, -58, 34, 6), (0, 0))
    def _(s, plank=name == 'think-plank'):
        """지켜보다가 알아차린 것. 물음표가 아니라 정말 필요한 것이 떠오릅니다."""
        pb(s, 'M-22 -14C-32 -16 -32 -30 -24 -33C-26 -46 -10 -52 -3 -46C4 -55 20 -51 20 -41C32 -40 32 -23 23 -21C20 -11 4 -9 -1 -13C-6 -8 -18 -8 -22 -14Z', None, 5)
        pb(s, circle(-7, -5, 3), None, 3.6)
        pb(s, circle(-11, 2, 1.7), None, 3)
        if plank:
            pb(s, 'M-19 -34L17 -36L18 -26L-18 -24Z', BROWN, 4)
            pi(s, 'M-12 -29C-4 -30 4 -32 11 -30.500', 2.4)
        else:
            pb(s, KEY(-8, -30, 0.82), OCHRE, 3.6)
            pb(s, circle(-11.500, -30, 2), None, 2.4)


@prop('baseball', (-12, -12, 12, 12), (0, 0))
def _(s):
    pb(s, circle(0, 0, 8.6), None, 3.6)
    pi(s, 'M-5 -6C-1.500 -3 -1.500 3 -5 6', 1.8)
    pi(s, 'M5 -6C1.500 -3 1.500 3 5 6', 1.8)


@prop('basketball', (-18, -18, 18, 18), (0, 0))
def _(s):
    pb(s, circle(0, 0, 13.4), CLAY, 4)
    pi(s, 'M-13 0L13 0M0 -13L0 13', 2.2)
    pi(s, 'M-9 -9C-3 -4 -3 4 -9 9M9 -9C3 -4 3 4 9 9', 2.2)


@prop('hoop', (-22, -258, 34, 6), (0, 0))
def _(s):
    """골대. 림과 그물은 공이 지나가도록 화면이 따로 그립니다."""
    pi(s, 'M22 2C22.500 -70 21.500 -150 22 -214', 8, taper=(0, 0))
    pi(s, 'M4 1L34 2', 6)
    pi(s, 'M22 -206L-6 -214M22 -192L-4 -198', 4)
    pb(s, 'M-12 -250L-4 -251L-3 -186L-11 -185Z', BROWN, 4.4)


KEY = lambda x, y, k: ' '.join(f"{'M' if i == 0 else 'L'}{x + a * k} {y + b * k}" for i, (a, b) in enumerate(
    [(4.2 + 0, -2)] + [(-4 + 8.4 * np.cos(t), 8.4 * np.sin(t)) for t in np.linspace(-0.25, -6.03, 22)] + [(4.2, 2), (13, 2), (13, 7), (16.5, 7), (16.5, 2), (19, 2), (19, 6), (22.5, 6), (22.5, -2)])) + 'Z'


@prop('key', (-16, -12, 26, 12), (0, 0))
def _(s):
    pb(s, KEY(0, 0, 1), OCHRE, 4.4)
    pb(s, circle(-4, 0, 3), None, 3)


ARCH = 'M-23 0L-23 -52C-23 -72 23 -72 23 -52L23 0Z'


@prop('doorway', (-32, -78, 32, 5), (0, 0))
def _(s):
    """문틀과 문 안쪽의 불빛"""
    pb(s, 'M-28 0L-28 -53C-28 -80 28 -80 28 -53L28 0Z', BROWN, 5)
    pb(s, ARCH, OCHRE, 4)


@prop('door', (-3, -72, 50, 4), (0, 0))
def _(s):
    """왼쪽 돌쩌귀를 축으로 열리는 문"""
    pb(s, 'M0 0L0 -52C0 -72 46 -72 46 -52L46 0Z', CLAY, 5)
    pi(s, 'M15 -4L15 -64M31 -4L31 -64', 2.6)
    s.fill(svg(circle(38, -30, 3.6), q), black=True)
    pi(s, 'M38 -30L38 -21', 4.4)


@prop('star', (-15, -15, 15, 15), (0, 0))
def _(s):
    pb(s, 'M0 -12C1 -4 4 -1 12 0C4 1 1 4 0 12C-1 4 -4 1 -12 0C-4 -1 -1 -4 0 -12Z', OCHRE, 3.4)


for i, tone in enumerate((CLAY, BLUE, OCHRE, SAGE)):
    prop(f'bit-{i}', (-10, -7, 10, 7), (0, 0))(lambda s, tone=tone: pb(s, 'M-6 -3L6 -4L7 3L-5 4Z', tone, 3))


@prop('plank', (-64, -12, 64, 14), (0, 0))
def _(s):
    pb(s, 'M-56 -5L56 -6L57 6L-55 7Z', BROWN)
    pi(s, 'M-46 0C-20 -2 10 3 44 0', 3)


@prop('doc', (-18, -24, 18, 24), (0, 0))
def _(s):
    pb(s, 'M-13 -18L7 -18L13 -11L13 18L-13 18Z', None, 5)
    pi(s, 'M-7 -8H4M-7 -1H7M-7 6H7M-7 12H2', 3)


@prop('lens', (-24, -76, 24, 10), (0, 0))
def _(s):
    """돋보기. 손잡이 가운데를 쥐는 자리(0, 0)로 둡니다."""
    glass = svg(circle(0, -50, 18), q)
    s.fill(glass, smooth=False)
    s.tint(glass, SKY, smooth=False, dry=0.1, shift=(0, 0))
    s.line(q([(-9, -52), (-5, -60), (2, -63)]), 5, white=True, taper=(0.2, 0.3))
    s.line(q([(0, -32), (0, -20)]), 9, taper=(0, 0))
    pb(s, 'M-4 -22L4 -22L4.500 6L-4.500 6Z', BROWN, 5)
    s.line(glass, 9, taper=(0, 0))


# 넷을 맞추면 웃는 얼굴이 되는 조각그림. 한 조각은 84 x 84 이고, 이가 물리는 자리만 서로 다릅니다.
def jig(a, b, bump, at=0.5):
    """a 에서 b 로 가는 한 변. bump 가 1이면 볼록, -1이면 오목, 0이면 곧습니다."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if not bump:
        return [a, b]
    d = (b - a) / 84
    n = np.array([d[1], -d[0]]) * bump
    o = a + d * 84 * at + n * 9
    return [a, a + d * (84 * at - 6)] + [o + d * 11 * np.sin(w) + n * 11 * np.cos(w) for w in np.linspace(-2.6, 2.6, 22)] + [a + d * (84 * at + 6), b]


def piece(i, tone, sides, art):
    @prop(f'piece-{i}', (-66, -66, 66, 66), (0, 0), 40 + i)
    def _(s):
        c = [(-42, -42), (42, -42), (42, 42), (-42, 42)]
        p = q(np.concatenate([jig(c[j], c[(j + 1) % 4], *sides[j]) for j in range(4)]))
        s.fill(p, smooth=False)
        s.tint(p, tone, smooth=False, dry=0.12, shift=(0, 0))
        s.line(np.vstack([p, p[:1]]), 6, taper=(0, 0), press=0.2, wobble=0.6)
        art(s)


eye = lambda x: lambda s: s.fill(q([(x + 6 * np.cos(a), 12 + 9 * np.sin(a)) for a in np.linspace(0, 6.2, 20)]), black=True)
grin = lambda ox: lambda s: s.line(q([(x - ox, 8 + 22 * (1 - (x / 34) ** 2) - 42) for x in (np.linspace(-34, -1, 14) if ox < 0 else np.linspace(1, 34, 14))]), 11, taper=(0.02, 0.02))
piece(0, BLUE, [(0,), (1, 0.4), (-1, 0.62), (0,)], eye(12))
piece(1, OCHRE, [(0,), (0,), (1, 0.38), (-1, 0.6)], eye(-12))
piece(2, SAGE, [(1, 0.38), (-1, 0.72), (0,), (0,)], grin(-42))
piece(3, CLAY, [(-1, 0.62), (0,), (0,), (1, 0.28)], grin(42))


# ── 두 장에 모으기 ────────────────────────────────────────────────────
SCALE = {'people': 1.16, 'things': 1.0}  # 그림 좌표 한 칸을 몇 픽셀로 둘지


def halo(n=150):
    """사과 둘레에 얹는 부드러운 빛"""
    y, x = np.mgrid[-1:1:n * 1j, -1:1:n * 1j]
    a = np.clip(1 - np.hypot(x, y), 0, 1) ** 2.2 * 255
    return np.dstack([np.full((n, n), v, float) for v in PAPER[::-1]] + [a]).astype(np.uint8)


SPRITES['glow'] = ((-10, -10, 10, 10), (0, 0), 'people', 0, None)


def render(job):
    kind, name = job
    if name == 'glow':
        return name, halo()
    if kind == 'ribbon':
        L, H, sheet, seed, f = RIBBONS[name]
        s = Sheet((0, -H / CORE * K, L * K, H / CORE * K), SCALE[sheet], seed)
        f(s, L, H)
        return name, s.layer()
    box, pivot, sheet, seed, f = SPRITES[name]
    s = Sheet(tuple(v * K for v in box), SCALE[sheet], seed)
    f(s)
    return name, s.layer()


def pack(images, width):
    """키가 큰 것부터 줄을 채웁니다."""
    x = y = row = 0
    spot = {}
    for name in sorted(images, key=lambda n: -images[n].shape[0]):
        h, w = images[name].shape[:2]
        if x + w + 4 > width:
            x, y, row = 0, y + row + 4, 0
        spot[name] = (x, y)
        x, row = x + w + 4, max(row, h)
    height = y + row
    out = np.zeros((height, width, 4), np.uint8)
    for name, (a, b) in spot.items():
        h, w = images[name].shape[:2]
        out[b:b + h, a:a + w] = images[name]
    return out, spot


def bleed(im):
    """줄여 그릴 때 투명한 자리의 검은색이 번지지 않게 둘레 색을 밀어 둡니다."""
    a = im[..., 3:].astype(np.float32) / 255
    rgb = im[..., :3].astype(np.float32)
    soft, w = cv2.GaussianBlur(rgb * a, (0, 0), 3), cv2.GaussianBlur(a, (0, 0), 3)
    fill = soft / np.maximum(w, 1e-3)[..., None]
    return np.dstack([np.where(a > 0.02, rgb, fill), im[..., 3:]]).clip(0, 255).astype(np.uint8)


def main():
    jobs = [('ribbon', n) for n in RIBBONS] + [('sprite', n) for n in SPRITES]
    with ProcessPoolExecutor() as pool:
        done = dict(pool.map(render, jobs))
    data = {}
    for sheet, width in (('people', 2048), ('things', 1536)):
        names = [n for n in done if (RIBBONS.get(n) or SPRITES[n])[2] == sheet]
        im, spot = pack({n: done[n] for n in names}, width)
        im = bleed(im)
        H, W = im.shape[:2]
        for n in names:
            on = {'on': 1} if sheet == 'things' else {}
            (x, y), (h, w) = spot[n], done[n].shape[:2]
            uv = [round(v, 5) for v in (x / W, y / H, w / W, h / H)]
            if n in RIBBONS:
                data[n] = {'uv': [round((x + 1) / W, 5), uv[1], round((w - 2) / W, 5), uv[3]], 'core': CORE, **on}
            else:
                box, pivot = SPRITES[n][:2]
                data[n] = {'uv': uv, 'box': [round(box[0] - pivot[0], 2), round(box[1] - pivot[1], 2), round(box[2] - pivot[0], 2), round(box[3] - pivot[1], 2)], **on}
        print(sheet, im.shape)
        if len(sys.argv) > 1:
            b = np.full((H, W, 3), (120, 130, 110), np.float32)
            a = im[..., 3:].astype(np.float32) / 255
            cv2.imwrite(f'{sys.argv[1]}/{sheet}.png', (b * (1 - a) + im[..., :3] * a).astype(np.uint8))
        else:
            cv2.imwrite(str(ROOT / f'public/about/ink-{sheet}.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 60])
            data[f'#{sheet}'] = [W, H]
    if len(sys.argv) <= 1:
        out = ROOT / 'src/app/about/puppet/atlas.json'
        out.parent.mkdir(exist_ok=True)
        out.write_text(json.dumps(data, separators=(',', ':')).replace('},"', '},\n"') + '\n')


if __name__ == '__main__':
    main()
