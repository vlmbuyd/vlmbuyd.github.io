"""
첫 화면의 창밖을 칠합니다. 언덕 위 창가에서 내려다본 동네 하나를 같은 자리에 두고, 시간과 날씨만 바꿔 여섯 장으로 남깁니다.
자리가 모두 같아서 두 장을 겹쳐 넘기면 해가 지고 불이 켜지고 눈이 쌓이는 것처럼 보입니다.

쓰는 법: python3 scripts/paint/view.py [미리보기.png] [이름,이름]
  public/home/view-<이름>.webp  풍경 한 장
  public/home/view-mask.webp    움직일 자리. 빨강은 바람에 흔들리는 나무, 초록은 반짝이는 불빛, 파랑은 구름이 지나는 하늘입니다
  public/home/view-cloud.webp   하늘을 흐르는 구름. 양 끝이 이어집니다
비와 눈, 흐르는 구름은 src/components/room/scenery.ts 가 이 위에서 움직입니다.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

from glaze import Paint, box, hexed, mix, noise, oval, save, spline

OUT = Path(__file__).resolve().parents[2] / 'public/home'
X, Y, W, H = 470, 40, 1000, 980
WIDTH = 1000
ORDER = ['night', 'dawn', 'day', 'rain', 'sunset', 'snow']
"""
sky 위에서 아래로 하늘빛, far 먼 산, mid 도시, near 가까운 집의 벽, roof 지붕, tree 나무의 어두운 색과 밝은 색, line 먹선
lit 불 켜진 창의 비율, warm 창 불빛, haze 안개의 색과 세기, sun 해나 달
"""
PAL = {
    'night': dict(sky=['#1f2348', '#2f2f62', '#5a4580', '#96608e', '#c98a92'], far='#3b3566', mid=['#322f5c', '#453a6a', '#3a3560'], near=['#2b2a4c', '#352f54', '#29294a'], roof=['#232343', '#2c2748', '#1f2140'], tree=['#15192f', '#29335a'], line='#12132a', lit=0.62, warm=['#ffd890', '#ffc06c', '#ffe9b8', '#ff9f7a'], haze=('#b8708e', 0.42), sun=('moon', 1190, 214, 34)),
    'dawn': dict(sky=['#7f93bd', '#a3afd0', '#cfc4d6', '#f0d3cc', '#fbe5cb'], far='#94a0c4', mid=['#a7a9c8', '#b9b3c9', '#9da5c4'], near=['#8f94b2', '#a39eb6', '#878fae'], roof=['#6f7699', '#83799a', '#666f93'], tree=['#4a5b6d', '#7c929a'], line='#434c6e', lit=0.1, warm=['#ffe0a6', '#ffd08c', '#fff0cc', '#ffc19c'], haze=('#f6e2d6', 0.6), sun=('sun', 960, 640, 40)),
    'day': dict(sky=['#7ea6c2', '#9bbccd', '#bcd2d6', '#dbe2d9', '#f0ebda'], far='#8db3ba', mid=['#cfc6b6', '#bfc3c1', '#d8cdbb'], near=['#e6d9c1', '#d8c7ad', '#cfd2c8'], roof=['#a8705e', '#76859a', '#9c8468'], tree=['#41604f', '#8ba574'], line='#3a4a55', lit=0.0, warm=['#ffe9b0'] * 4, haze=('#e4efe8', 0.42), sun=None),
    'rain': dict(sky=['#4b5a6b', '#5b6b7b', '#6f7f8c', '#87949d', '#9aa5aa'], far='#6b7a88', mid=['#647280', '#707d89', '#5c6a79'], near=['#4c5a68', '#586472', '#445261'], roof=['#39485a', '#464f63', '#334254'], tree=['#1f3138', '#41605a'], line='#1c2733', lit=0.24, warm=['#ffd79a', '#f7c583', '#ffe6b8', '#f2b184'], haze=('#a3b0b5', 0.55), sun=None),
    'sunset': dict(sky=['#5f64a0', '#8c70a8', '#cf7f96', '#f3a07e', '#ffcf94'], far='#8b6697', mid=['#8a6088', '#a16c84', '#7b5a88'], near=['#6d4f78', '#825a78', '#5f4a76'], roof=['#523f69', '#66476b', '#4a3b67'], tree=['#33294a', '#7d5068'], line='#2e2445', lit=0.3, warm=['#ffe2a0', '#ffcd86', '#fff0c4', '#ffb088'], haze=('#ffb890', 0.5), sun=('sun', 1050, 596, 50)),
    'snow': dict(sky=['#4d5e8e', '#6476a4', '#8a97bd', '#b3b5d0', '#d6cad8'], far='#8792b8', mid=['#6f7aa4', '#7f86ac', '#66739e'], near=['#59658f', '#686f97', '#515e89'], roof=['#e6eaf5', '#dce2f1', '#eef0f7'], tree=['#3a4a70', '#e2e7f4'], line='#2c3459', lit=0.5, warm=['#ffdc9c', '#ffc77e', '#ffecc0', '#ffae86'], haze=('#d3d2e4', 0.5), sun=None),
}


def view(name):
    c = PAL[name]
    p = Paint(X, Y, W, H, 1.4, 21)
    r = np.random.default_rng(33)  # 풍경의 자리만 정합니다. 붓의 떨림과 섞이지 않아야 여섯 장의 집이 모두 같은 자리에 섭니다
    o = np.random.default_rng(7)
    line = hexed(c['line'])
    warm = [hexed(v) for v in c['warm']]
    haze, foggy = hexed(c['haze'][0]), c['haze'][1]
    snowy = name == 'snow'
    M = np.zeros((p.h, p.w, 3), np.float32)  # 나무, 불빛, 하늘
    M[..., 2] = 1

    def put(q, col, w=2.2, smooth=False, ink=0.9, tree=0.0, **kw):
        """면 하나. 하늘 자리를 지우고, 나무라면 흔들릴 자리로 남깁니다."""
        got = p.mask(q, smooth)
        p.fill(q, col, smooth, **{'tex': 0.07, 'grainy': 0.035, **kw})
        if got:
            at, m = got
            M[at] *= (1 - m)[..., None]
            M[at][..., 0] += m * tree
        if w:
            p.ink(spline([*q, q[0]]), w, line, taper=(0.02, 0.02), alpha=ink) if smooth else p.edge(q, w, line, alpha=ink)

    def glow(x, y, w, h, col, power=1.0):
        q = box(x, y, w, h)
        p.fill(q, col, tex=0.05, emit=0.26 if name in ('night', 'snow', 'rain', 'sunset') else 0.1)
        got = p.mask(q, soft=1.2)
        if got:
            M[got[0]][..., 1] = np.maximum(M[got[0]][..., 1], got[1] * power)

    def veil(y0, y1, power):
        """아래로 갈수록 짙어지는 안개. 뒤의 것을 멀리 물립니다."""
        yy = np.arange(p.h, dtype=np.float32)[:, None] / p.k + Y
        a = np.clip((yy - y0) / (y1 - y0), 0, 1) ** 1.3 * power * (1 + p.cloud * 0.12)
        a = np.clip(a, 0, 1)[..., None]
        p.col[:] = p.col * (1 - a) + np.array(haze, np.float32) * a
        p.emi[:] *= 1 - a * 0.7

    # ── 하늘. 붓을 넓게 눕혀 층층이 번지게 바릅니다 ──
    yy = np.linspace(0, 1, p.h, dtype=np.float32)[:, None] / 0.68 + p.brush[0] * 0.007 + p.cloud * 0.03
    stops = np.array([hexed(v) for v in c['sky']], np.float32)
    f = np.clip(yy, 0, 1) * (len(stops) - 1)
    i = np.clip(f.astype(int), 0, len(stops) - 2)
    t = (f - i)[..., None]
    p.col[:] = stops[i] * (1 - t) + stops[i + 1] * t
    p.col *= (1 + p.brush[0] * 0.007 + p.grain * 0.014)[..., None]
    p.a[:] = 1
    if name == 'night':
        for _ in range(120):
            x, y, s = o.uniform(X, X + W), Y + o.random() ** 1.5 * 430, o.uniform(0.6, 1.7)
            p.fill(oval(x, y, s, n=10), (0.93, 0.92, 1), alpha=o.uniform(0.35, 0.95), emit=0.5)
            if s > 1.3:
                got = p.mask(oval(x, y, s * 1.5, n=10), soft=1)
                M[got[0]][..., 1] = np.maximum(M[got[0]][..., 1], got[1] * 0.8)
    if c['sun']:
        kind, x, y, s = c['sun']
        tone = hexed('#fff3d6') if kind == 'sun' else hexed('#f6eccf')
        for k, a in ((4.6, 0.12), (2.7, 0.16), (1.7, 0.22)):
            p.fill(oval(x, y, s * k), tone if kind == 'sun' else hexed('#a99ad0'), alpha=a, soft=s * k * 0.3)
        p.fill(oval(x, y, s), tone, tex=0.03, emit=0.35, dry=0.02)
        if kind == 'moon':
            for dx, dy, q in ((-10, -8, 8), (9, 6, 6), (-3, 12, 5)):
                p.fill(oval(x + dx, y + dy, q), hexed('#d9c9b8'), alpha=0.5)
    # 낮게 깔린 구름. 해가 있는 아래쪽이 밝습니다
    if name != 'day':
        for _ in range(11):
            x, y, L, h = o.uniform(X - 160, X + W - 60), o.uniform(270, 590), o.uniform(200, 460), o.uniform(12, 30)
            under = mix(stops[min(4, int((y - Y) / H * 7.4))], {'night': hexed('#d08aa0'), 'rain': hexed('#c3ccd0'), 'snow': hexed('#e6def0')}.get(name, (1, 0.9, 0.8)), 0.42)
            for n in range(9):
                u = (n + 0.5) / 9
                p.fill(oval(x + L * u, y - h * np.sin(np.pi * u) * o.uniform(0.2, 0.7), L * 0.13, h * o.uniform(0.35, 0.62), n=20), under, alpha=0.2, soft=5)
            p.fill([(x + L * 0.08, y + h * 0.3), (x + L * 0.4, y + h * 0.12), (x + L * 0.95, y + h * 0.26), (x + L * 0.5, y + h * 0.5)], under, smooth=True, alpha=0.34, soft=2.4)
    if name == 'night':
        p.fill(oval(960, 740, 560, 190), hexed('#ff9f86'), alpha=0.34, soft=70)

    # ── 먼 산과 탑 ──
    ridge = lambda y0, amp, s: [(x, y0 + amp * (np.sin(x / 190 + s) * 0.6 + np.sin(x / 83 + s * 2) * 0.28 + np.sin(x / 37 + s) * 0.1)) for x in np.arange(X - 20, X + W + 30, 14)]
    for y0, amp, s, k in ((590, 34, 0.4, 0.5), (640, 44, 2.35, 0.2)):
        q = ridge(y0, amp, s)
        put([*q, (X + W + 30, 860), (X - 20, 860)], mix(hexed(c['far']), haze, k), 0, up=True)
        p.ink(q, 1.8, line, alpha=0.4)
        for _ in range(46):  # 능선을 따라 쓸어내린 마른 붓
            x, y = q[r.integers(len(q))]
            p.ink([(x, y + 6), (x + r.uniform(-9, 9), y + r.uniform(22, 66))], 2, mix(hexed(c['far']), (1, 1, 1) if snowy else line, 0.3), alpha=0.3, taper=(0.1, 0.6))
    tx, ty = 754, 606  # 산 위의 탑
    put([(tx - 5, ty), (tx - 3, ty - 62), (tx + 3, ty - 62), (tx + 5, ty)], mix(hexed(c['far']), line, 0.35), 1.6)
    put([(tx - 11, ty - 62), (tx - 8, ty - 76), (tx + 8, ty - 76), (tx + 11, ty - 62)], mix(hexed(c['far']), line, 0.3), 1.6)
    p.ink([(tx, ty - 76), (tx, ty - 122)], 2.4, line, alpha=0.8)
    glow(tx - 8, ty - 71, 16, 3.4, warm[0] if c['lit'] else haze)
    if c['lit'] > 0.2:
        glow(tx - 1.6, ty - 124, 3.2, 3.2, hexed('#ff7a6a'))
    veil(560, 760, foggy * 0.5)

    # ── 도시. 층이 낮은 집부터 아파트까지 겹쳐 섭니다 ──
    for row, (y0, lo, hi, w0, w1) in enumerate(((742, 46, 128, 30, 58), (790, 40, 116, 36, 74))):
        x = X - 20
        while x < X + W + 20:
            w, h = r.uniform(w0, w1), r.uniform(lo, hi)
            if r.random() < 0.12:
                h *= 1.35
            col = mix(hexed(c['mid'][r.integers(3)]), haze, 0.3 - row * 0.2)
            q = [(x, y0 - h), (x + w, y0 - h + r.uniform(-2, 2)), (x + w, y0 + 90), (x, y0 + 90)]
            put(q, col, 1.7, ink=0.6, to=mix(col, haze, 0.35))
            p.fill([(x + w * 0.74, y0 - h), (x + w, y0 - h), (x + w, y0 + 90), (x + w * 0.74, y0 + 90)], line, alpha=0.14)
            if snowy:
                p.fill(box(x - 1, y0 - h - 3, w + 2, 6), hexed('#eef1fa'))
            cap = r.random() < 0.4
            if cap:
                put(box(x + w * 0.3, y0 - h - 9, w * 0.26, 9), col, 1.5, ink=0.6)
            nx, step = max(2, int(w / 11)), r.uniform(12, 16)
            seed = r.random((14, 12))
            for j in range(int(h / step) + 2):
                for k in range(nx):
                    a, b = x + 5 + k * (w - 8) / nx, y0 - h + 9 + j * step
                    v = seed[j % 14, k % 12]
                    if v < c['lit']:
                        glow(a, b, 4.6, 5.6, warm[int(v * 97) % 4], 0.5 + 0.5 * (v * 31 % 1))
                    else:
                        p.fill(box(a, b, 4.6, 5.6), mix(col, line, 0.32), alpha=0.75)
            x += w + r.uniform(-5, 5)
        veil(700 + row * 40, 850 + row * 40, foggy * 0.42)
    p.fill(box(X - 20, 880, W + 40, 200), mix(hexed(c['near'][0]), line, 0.3))
    # 기찻길이 지나는 둑
    put([(X - 20, 806), (X + W + 20, 792), (X + W + 20, 900), (X - 20, 900)], mix(hexed(c['near'][0]), line, 0.12), 1.8)
    for x in np.arange(X, X + W, 46):
        p.ink([(x, 806 - (x - X) * 0.0135), (x, 784 - (x - X) * 0.0135)], 1.6, line, alpha=0.65)
    p.ink([(X - 20, 785), (X + W + 20, 771)], 1.3, line, alpha=0.55)

    # ── 가까운 집들. 박공지붕과 옥상, 불 켜진 창 ──
    def house(x, y, w, h, kind, k):
        wall, roof = hexed(c['near'][k % 3]), hexed(c['roof'][(k * 2 + 1) % 3])
        side = w * 0.3
        put([(x, y - h), (x + w - side, y - h), (x + w - side, y + 160), (x, y + 160)], wall, 2.6, to=mix(wall, line, 0.18), up=True)
        put([(x + w - side, y - h), (x + w, y - h - 5), (x + w, y + 160), (x + w - side, y + 160)], mix(wall, line, 0.26), 2.6)
        if kind:  # 박공
            put([(x - 9, y - h + 5), (x + side * 0.5, y - h - w * 0.29), (x + w - side * 0.4, y - h - w * 0.29 - 5), (x + w - side + 5, y - h + 5)], roof, 2.8)
            put([(x + w - side + 5, y - h + 5), (x + w - side * 0.4, y - h - w * 0.29 - 5), (x + w + 8, y - h - 1)], mix(roof, line, 0.24), 2.8)
            for n in range(1, 4):
                u = n / 4
                p.ink([(x - 9 + (side * 0.5 + 9) * u + 6, y - h + 5 - w * 0.29 * u - 1), (x + w - side + 5 + side * 0.6 * u - 6, y - h + 5 - (w * 0.29 + 5) * u)], 1.5, mix(roof, line, 0.5), alpha=0.6)
            put(box(x + w * 0.52, y - h - w * 0.29 - 15, 12, 22), mix(wall, line, 0.2), 2.2)
        else:  # 옥상과 물탱크
            put([(x - 6, y - h - 7), (x + w - side, y - h - 7), (x + w + 5, y - h - 12), (x + w + 5, y - h), (x + w - side, y - h + 5), (x - 6, y - h + 5)], roof if snowy else mix(wall, line, 0.12), 2.4)
            put([(x + 14, y - h - 30), (x + 42, y - h - 30), (x + 44, y - h - 8), (x + 12, y - h - 8)], hexed('#e9edf7') if snowy else mix(hexed('#c9a45c'), line, 0.25 if c['lit'] < 0.2 else 0.55), 2.2)
        for j in range(3):
            for n in range(max(1, int((w - side) / 44))):
                a, b = x + 13 + n * 42, y - h + 17 + j * 44
                if b > y + 130:
                    break
                on, tone = r.random() < c['lit'] * 1.05 + (0.08 if c['lit'] else 0), warm[r.integers(4)]
                q = box(a, b, 22, 24)
                if on:
                    glow(a, b, 22, 24, tone, 0.6)
                else:
                    p.fill(q, mix(wall, line, 0.45), to=mix(wall, haze, 0.45))
                p.edge(q, 1.9, line)
                p.ink([(a + 11, b), (a + 11, b + 24)], 1.5, line)
                p.ink([(a - 2, b + 26), (a + 24, b + 26)], 2.2, hexed('#eef1fa') if snowy else line)
    for n, (x, y, w, h, kind) in enumerate(((446, 838, 132, 46, 1), (596, 846, 112, 58, 0), (726, 832, 142, 42, 1), (890, 850, 104, 66, 0), (1012, 836, 136, 48, 1), (1166, 850, 118, 60, 0), (1296, 838, 150, 44, 1))):
        house(x, y, w, h, kind, n)
    veil(760, 960, foggy * 0.32)
    for n, (x, y, w, h, kind) in enumerate(((520, 928, 176, 44, 1), (716, 944, 140, 56, 0), (884, 930, 188, 42, 1), (1098, 946, 150, 60, 0), (1262, 928, 190, 48, 1))):
        house(x, y, w, h, kind, n + 3)
    # 전봇대와 늘어진 전선, 골목의 가로등
    for x, y in ((694, 800), (1084, 790), (1446, 784)):
        p.ink([(x, y), (x + 1, 1020)], 5.4, line, taper=(0, 0))
        for d in (12, 26):
            p.ink([(x - 20, y + d), (x + 20, y + d)], 3.6, line, taper=(0, 0))
    for a, b in (((450, 820), (694, 812)), ((694, 812), (1084, 802)), ((1084, 802), (1446, 796))):
        for d in (0, 14):
            for side in (-17, 17):
                p.ink(spline([(a[0] + side, a[1] + d), ((a[0] + b[0]) / 2 + side, (a[1] + b[1]) / 2 + 30 + d), (b[0] + side, b[1] + d)], 6), 1.5, line, taper=(0, 0), alpha=0.75)
    lx, ly = 872, 872
    p.ink(spline([(lx, 1020), (lx, ly + 10), (lx + 8, ly), (lx + 24, ly + 2)], 5), 4.4, line, taper=(0, 0))
    if c['lit'] > 0.05:
        p.fill([(lx + 14, ly + 6), (lx + 34, ly + 6), (lx + 84, ly + 130), (lx - 38, ly + 130)], warm[0], alpha=0.16, soft=9)
        glow(lx + 15, ly + 1, 18, 7, warm[2])

    # ── 앞의 나무. 창 양옆에서 가지를 뻗고 아래로 모입니다 ──
    dark, light = hexed(c['tree'][0]), hexed(c['tree'][1])

    def bough(x, y, s, n, seed, bare=False):
        """잎 뭉치 하나. 어두운 덩어리 위에 붓끝으로 찍은 잎이 얹힙니다."""
        q = np.random.default_rng(seed)
        for a in np.linspace(0, 6.28, 9)[:-1]:
            rx = s * q.uniform(0.46, 0.7)
            o = [(x + np.cos(a) * s * 0.5 + np.cos(b) * rx * q.uniform(0.78, 1.14), y + np.sin(a) * s * 0.34 + np.sin(b) * rx * 0.72 * q.uniform(0.78, 1.14)) for b in np.linspace(0, 6.28, 15)[:-1]]
            put(o, mix(dark, line, 0.12), 0, smooth=True, tree=0.85)
        for _ in range(n):
            a, d = q.uniform(0, 6.28), q.random() ** 0.55
            u, v = x + np.cos(a) * s * d * 1.06, y + np.sin(a) * s * d * 0.8
            up = -np.sin(a) * d * 0.5 + 0.5
            L, ang = s * q.uniform(0.07, 0.14) + 3, q.uniform(-0.9, 0.9) + (0.6 if q.random() < 0.5 else 2.4)
            w = L * 0.42
            dx, dy = np.cos(ang), np.sin(ang)
            leaf = [(u - dx * L, v - dy * L), (u - dy * w, v + dx * w), (u + dx * L, v + dy * L), (u + dy * w, v - dx * w)]
            put(leaf, mix(dark, light, np.clip(up * 0.95 + q.uniform(-0.35, 0.25), 0, 1)), 0, smooth=True, tree=0.9)
            if q.random() < 0.22:
                p.ink([leaf[0], leaf[2]], 1.2, line, alpha=0.6)

    for q in ([(452, 1030), (480, 800), (520, 620), (590, 500)], [(500, 720), (560, 660), (640, 640)], [(1490, 1030), (1466, 760), (1420, 560), (1352, 440)], [(1450, 690), (1400, 640), (1318, 620)]):
        o = p.ribbon(spline(q, 5), 15, taper=(0, 0.75), press=0.5)
        put(o, mix(dark, line, 0.5), 0, tree=0.5)
    for k, (x, y, s) in enumerate(((486, 470, 78), (566, 520, 62), (474, 610, 84), (560, 640, 58), (640, 636, 34), (470, 750, 88), (546, 780, 58), (1452, 400, 88), (1374, 440, 62), (1476, 540, 92), (1396, 566, 66), (1328, 610, 42), (1470, 690, 88), (1404, 712, 58), (1466, 830, 84))):
        bough(x, y, s, int(s * 1.7), 60 + k)
    for k, (x, y, s) in enumerate(((490, 900, 84), (590, 962, 70), (690, 1000, 56), (780, 1010, 42), (1452, 930, 90), (1352, 976, 74), (1240, 1004, 56), (1130, 1016, 40), (960, 1024, 46), (870, 1022, 36))):
        bough(x, y, s, int(s * 1.7), 90 + k)

    # ── 초점이 풀린 불빛. 밤의 도시를 멀고 포근하게 만듭니다 ──
    if name in ('night', 'rain', 'snow', 'sunset'):
        many = {'night': 74, 'rain': 22, 'snow': 26, 'sunset': 14}[name]
        tones = [hexed(v) for v in ('#ffd889', '#ffbf7a', '#ff9d8c', '#ffe7b4', '#e79ac0')]
        for _ in range(many):
            x, y, s = r.uniform(X + 60, X + W - 60), 690 + r.beta(2.2, 2) * 260, r.uniform(5, 15)
            t = tones[r.choice(5, p=[0.36, 0.24, 0.12, 0.2, 0.08])]
            a = r.uniform(0.2, 0.55) * (1 if name == 'night' else 0.7)
            q = oval(x, y, s, n=26)
            got = p.mask(q, soft=0.7)
            at, m = got
            p.col[at] = p.col[at] + (np.array(t, np.float32) - p.col[at] * 0.5) * (m * a)[..., None]
            M[at][..., 1] = np.maximum(M[at][..., 1], m * 0.7)
            p.ink(oval(x, y, s * 0.94, n=26, a0=r.uniform(0, 3), a1=r.uniform(4, 6)), 1.3, mix(t, (1, 1, 1), 0.3), alpha=a * 0.6)
    p.bloom(((4, 0.34), (16, 0.3), (46, 0.22)))
    m = cv2.GaussianBlur(np.clip(M, 0, 1), (0, 0), 1.6)
    small = (round(WIDTH * 0.6), round(WIDTH * 0.6 * H / W))
    return name, p.rgba(WIDTH), (cv2.resize(m, small, interpolation=cv2.INTER_AREA) * 255).round().astype(np.uint8)


def cloud(w=1024, h=300):
    """양 끝이 이어지는 구름 띠. 밝기가 구름의 짙기입니다."""
    n = noise(w * 2, h, 90, 5, 5)
    f = np.linspace(0, 1, w)[None]
    a = n[:, :w] * f + n[:, w:] * (1 - f)
    a = a / np.sqrt(f ** 2 + (1 - f) ** 2)
    yy = np.linspace(-1, 1, h)[:, None]
    base = np.zeros((h, w), np.float32)
    r = np.random.default_rng(8)
    for x0, y0, s in ((150, 150, 1.1), (430, 90, 0.7), (640, 190, 1.25), (890, 120, 0.8)):
        for _ in range(26):
            u, v, q = x0 + r.normal() * 62 * s, y0 - abs(r.normal()) * 20 * s, r.uniform(16, 40) * s
            for o in (-w, 0, w):
                xx = np.arange(w)[None] - u - o
                d = np.sqrt((xx / 1.5) ** 2 + ((np.arange(h)[:, None] - v)) ** 2) / q
                base = np.maximum(base, np.clip(1.15 - d, 0, 1) * np.clip((y0 + 22 * s - np.arange(h)[:, None]) / 16 + 1, 0, 1))
    v = np.clip((base * 1.5 + a * 0.16 - 0.34) * 1.7, 0, 1) * (1 - np.abs(yy) ** 6)
    v = np.where(v > 0.5, 0.5 + (v - 0.5) * 0.9, v)
    g = (np.clip(v, 0, 1) * 255).astype(np.uint8)
    return np.dstack([g, g, g, np.full_like(g, 255)])


if __name__ == '__main__':
    names = sys.argv[2].split(',') if len(sys.argv) > 2 else ORDER
    with ProcessPoolExecutor(4) as pool:
        done = list(pool.map(view, names))
    if len(sys.argv) > 1:
        from PIL import Image
        tiles = [im[..., :3] for _, im, _ in done]
        rows = [np.hstack(tiles[i:i + 3] + [np.zeros_like(tiles[0])] * (3 - len(tiles[i:i + 3]))) for i in range(0, len(tiles), 3)] if len(tiles) > 1 else tiles
        sheet = np.vstack(rows)
        Image.fromarray(sheet).resize((sheet.shape[1] // (2 if len(tiles) > 1 else 1), sheet.shape[0] // (2 if len(tiles) > 1 else 1))).save(sys.argv[1])
    else:
        for name, im, m in done:
            save(OUT / f'view-{name}.webp', im, 74)
        full = np.max([m for *_, m in done], 0)
        save(OUT / 'view-mask.webp', np.dstack([full, np.full(full.shape[:2], 255, np.uint8)]), 60)
        save(OUT / 'view-cloud.webp', cloud(), 60)
