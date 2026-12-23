"""
창밖의 새벽 도시. 하늘을 가릴 만큼 높은 층층탑이 양옆에 협곡처럼 서 있고, 그 사이로 별과 은하수가 남은 하늘과 먼 피라미드가 보입니다.
탑마다 배관과 난간, 네온 간판, 홀로그램 광고판이 붙어 있고 하늘다리가 탑을 잇습니다. room.py 가 부릅니다.
"""
import cv2
import numpy as np

from glaze import Paint, box, hexed, mix, noise, oval

X, Y, W, H = 350, -14, 1100, 820  # 방 그림 안의 자리. 창보다 사방으로 조금 넓어 살짝 밀어도 끝이 보이지 않습니다
SKY = [(0, '#10143a'), (0.17, '#1b1b52'), (0.31, '#38297a'), (0.43, '#74418f'), (0.53, '#c9698c'), (0.61, '#f39a78'), (1, '#ffce96')]
PINK, CYAN, AMBER, WHITE, VIOLET = (1.0, 0.36, 0.62), (0.35, 0.9, 0.98), (1.0, 0.74, 0.36), (1.0, 0.93, 0.8), (0.72, 0.5, 1.0)


def sky(p):
    t = np.linspace(0, 1, p.h) * 1.12
    t = t[:, None] + p.cloud * 0.012 + p.brush[0] * 0.005
    xs = [a for a, _ in SKY]
    cs = np.array([hexed(c) for _, c in SKY])
    p.col[:] = np.stack([np.interp(t, xs, cs[:, i]) for i in range(3)], -1)
    p.a[:] = 1
    yy, xx = np.mgrid[0:p.h, 0:p.w].astype(np.float32) / p.k
    # 은하수. 왼쪽 아래에서 오른쪽 위로 비스듬히 흐르고, 가운데에 어두운 골이 있습니다.
    a, b = np.array([60, 420]), np.array([1040, 20])
    d = (b - a) / np.hypot(*(b - a))
    along = (xx - a[0]) * d[0] + (yy - a[1]) * d[1]
    off = -(xx - a[0]) * d[1] + (yy - a[1]) * d[0] + np.sin(along / 130) * 16
    n1, n2 = noise(p.w, p.h, 52 * p.k, 8, 5), noise(p.w, p.h, 26 * p.k, 9, 5)
    band = np.exp(-(off / 92) ** 2)
    core = np.exp(-((off + 6) / 38) ** 2)
    lane = np.clip(np.exp(-((off - 10 + n1 * 12) / 15) ** 2) * (0.7 + n2 * 0.4), 0, 1)
    glow = band * np.clip(0.5 + n1 * 0.32 + n2 * 0.18, 0, 2) * 0.32 + core * np.clip(0.55 + n2 * 0.4, 0, 2) * 0.36
    glow *= (1 - lane * 0.72) * np.clip(1.35 - yy / 400, 0, 1)
    tone = np.array([0.72, 0.62, 1.0]) + core[..., None] * np.array([0.35, 0.18, -0.12])
    p.col += (glow[..., None] * tone).astype(np.float32)
    r = p.rng
    for _ in range(1150):
        x, y = r.uniform(0, W), r.uniform(0, 430) ** 1.0
        o = abs(-(x - a[0]) * d[1] + (y - a[1]) * d[0])
        if r.random() > 0.2 + 0.8 * np.exp(-(o / 90) ** 2) or r.random() < (y / 430) ** 2:
            continue
        s = r.choice([0.55, 0.8, 1.2, 1.8], p=[0.6, 0.27, 0.1, 0.03])
        c = [(1, 1, 1), (1, 0.86, 0.76), (0.76, 0.84, 1)][r.integers(3)]
        if s > 1 and y < 330:
            p.stars.append((X + x, Y + y, s))
        p.fill(oval(X + x, Y + y, s, s, 8), c, alpha=r.uniform(0.5, 1), emit=0.5)
    # 새벽 구름 몇 줄
    for y, x0, x1, w, c in ((430, 120, 620, 12, '#a85c93'), (470, 560, 1080, 15, '#d97a8c'), (505, 40, 420, 10, '#e88f86'), (400, 700, 960, 7, '#7d4a92')):
        for i in range(5):
            u = r.uniform(0, 0.25), r.uniform(0.75, 1)
            yy_ = Y + y + i * w * 0.7 + r.normal() * 3
            p.ink([(X + x0 + (x1 - x0) * u[0], yy_ + 3), (X + (x0 + x1) / 2, yy_ - 4), (X + x0 + (x1 - x0) * u[1], yy_)], w * r.uniform(0.6, 1.2), hexed(c), taper=(0.5, 0.5), alpha=0.34, wobble=2)


HAZE, DARK = (0.46, 0.2, 0.5), (0.045, 0.04, 0.11)


def shade(depth):
    """멀수록 자홍 안개에 잠기고 가까울수록 짙은 남색입니다."""
    return np.array(mix(HAZE, DARK, depth ** 0.6)), np.array(mix((0.86, 0.32, 0.6), (0.2, 0.1, 0.32), depth ** 0.8))


def lit_grid(p, x, y, w, h, depth, tone, lit):
    """창문. 층마다 켜진 정도가 달라 빛의 띠가 생깁니다."""
    r = p.rng
    gx, gy = 3.2 + depth * 3.4, 4.6 + depth * 5
    c, _ = shade(depth)
    for j in range(int(h / gy)):
        row = r.random()
        if row < 0.1:  # 한 층이 통째로 켜진 띠
            p.fill(box(x + 2, y + j * gy, w - 4, gy * 0.42), mix(tone, WHITE, 0.25), tex=0, alpha=0.5 + 0.4 * depth, emit=0.5)
            continue
        if row > 0.86:
            continue
        share = lit * r.uniform(0.3, 1.7)
        for i in range(int((w - 4) / gx)):
            q = (x + 3 + i * gx, y + j * gy, gx * 0.5, gy * 0.42)
            if r.random() < share:
                t = tone if r.random() < 0.7 else (AMBER, CYAN, PINK, WHITE)[r.integers(4)]
                p.fill(box(*q), mix(t, WHITE, r.uniform(0, 0.35)), tex=0, alpha=r.uniform(0.4, 1) * (0.55 + 0.45 * depth), emit=0.4)
            elif depth > 0.55 and r.random() < 0.4:
                p.unlit.append((*q, tone))
                p.fill(box(*q), c * 1.5, tex=0, alpha=0.5)


def mega(p, x, top, w, depth, tone=None, lit=0.32, steps=4):
    """층층이 좁아지는 거대한 탑. 마디마다 튀어나온 처마와 빛나는 띠, 옆구리의 배관, 꼭대기의 안테나 무리가 있습니다."""
    r = p.rng
    tone = tone or (AMBER, CYAN, PINK, VIOLET)[r.integers(4)]
    c, low = shade(depth)
    base, cx = Y + H, x + w / 2
    y, half = top, w * r.uniform(0.16, 0.3)
    p.edges.append((x, x + w, top))
    for i in range(steps):
        h = (base - top) * (0.1 + 0.1 * i) if i < steps - 1 else base - y
        lean = r.uniform(0, 0.06) * w
        q = [(cx - half + lean, y), (cx + half - lean, y), (cx + half, y + h), (cx - half, y + h)]
        p.fill(q, c, to=mix(c, low, min(1, (y + h - top) / 520)), tex=0.06)
        p.fill([(cx + half * 0.62, y), (cx + half - lean, y), (cx + half, y + h), (cx + half * 0.66, y + h)], c * 0.55, alpha=0.8)  # 그늘진 옆면
        lit_grid(p, cx - half * 0.94, y + 8, half * 1.52, h - 10, depth, tone, lit)
        for s in (-1, 1):  # 모서리를 따라 흐르는 빛
            if r.random() < 0.6 and depth > 0.3:
                p.ink([(cx + s * (half - lean), y), (cx + s * half, y + h)], 1 + depth, mix(tone, VIOLET, 0.4), taper=(0, 0.4), wobble=0, alpha=0.7, emit=0.5)
        if depth > 0.4:  # 세로 배관과 난간
            for _ in range(int(2 + depth * 4)):
                u = r.uniform(-0.95, 0.95)
                p.ink([(cx + half * u, y + 2), (cx + half * u, y + min(h, r.uniform(40, 190)))], 1.4 + depth * 1.6, c * r.choice([0.5, 1.7]), taper=(0, 0), wobble=0)
        y += h
        if i < steps - 1:  # 튀어나온 처마
            half = min(w / 2, half * r.uniform(1.18, 1.5)) if i < steps - 2 else w / 2
            d = 3 + depth * 6
            p.fill(box(cx - half - d, y - d, 2 * half + 2 * d, d * 1.5), c * 0.6)
            p.ink([(cx - half - d, y - d), (cx + half + d, y - d)], 1.2 + depth, tone, taper=(0, 0), wobble=0, emit=0.7, alpha=0.8)
    for _ in range(int(2 + depth * 3)):  # 안테나 무리
        ax, h = cx + r.uniform(-0.8, 0.8) * w * 0.16, r.uniform(18, 74) * (0.5 + depth * 0.6)
        p.ink([(ax, top + 2), (ax, top - h)], 1.2 + depth, c * 0.8, taper=(0, 0.4), wobble=0)
        if r.random() < 0.6:
            p.fill(oval(ax, top - h, 1.8, None, 8), (1, 0.26, 0.34), tex=0, emit=1.6)


def pyramid(p, cx, top, w, depth, tone):
    """멀리 선 거대한 피라미드. 층마다 실금 같은 빛이 있습니다."""
    c, low = shade(depth)
    base = Y + H - 200
    p.fill([(cx - w * 0.09, top), (cx + w * 0.09, top), (cx + w / 2, base), (cx - w / 2, base)], c, to=low, tex=0.05)
    p.fill([(cx + w * 0.03, top), (cx + w * 0.09, top), (cx + w / 2, base), (cx + w * 0.16, base)], c * 0.7, alpha=0.6)
    for i in range(26):
        v = i / 26
        half, y = w * (0.09 + 0.41 * v), top + (base - top) * v
        for _ in range(int(3 + v * 9)):
            a = p.rng.uniform(-0.95, 0.9)
            p.ink([(cx + half * a, y), (cx + half * min(0.96, a + p.rng.uniform(0.03, 0.2)), y)], 1.5, mix(tone, WHITE, 0.4), taper=(0, 0), wobble=0, alpha=0.75, emit=0.5)
    p.fill(box(cx - 1.2, top - 210, 2.4, 212), tone, tex=0, alpha=0.35, emit=0.7, soft=1.5)  # 하늘로 쏘아 올린 빛


def bridge(p, x0, x1, y, t, depth, tone):
    """탑과 탑을 잇는 하늘다리"""
    c, _ = shade(depth)
    p.fill(box(x0, y, x1 - x0, t), c * 0.8, to=c * 0.5)
    p.ink([(x0, y), (x1, y)], 1.6, tone, taper=(0, 0), wobble=0, emit=0.9)
    n = int((x1 - x0) / 9)
    for i in range(n):
        p.fill(box(x0 + 3 + i * 9, y + t * 0.3, 5, t * 0.34), mix(tone, WHITE, 0.4), tex=0, alpha=p.rng.uniform(0.3, 1), emit=0.4)
    for i in range(int((x1 - x0) / 34) + 1):
        p.ink([(x0 + i * 34, y + t), (x0 + i * 34 + 17, y + t + 12), (x0 + i * 34 + 34, y + t)], 1.6, c * 0.7, taper=(0, 0), wobble=0)


def holo(p, x, y, w, h, c, art):
    """허공에 뜬 홀로그램 광고판. 가로줄이 지나가고 가장자리가 번집니다."""
    p.signs.append((x, y, w, h, c))
    p.fill(box(x - 4, y - 4, w + 8, h + 8), c, tex=0, alpha=0.12, soft=7, emit=0.8)
    p.fill(box(x, y, w, h), np.array(c) * 0.5, tex=0, alpha=0.34, emit=0.8)
    art(x, y, w, h, mix(c, WHITE, 0.45))
    for i in range(int(h / 4)):
        p.fill(box(x, y + i * 4, w, 1.5), DARK, tex=0, alpha=0.3)
    for a, b in (((x, y), (x + w * 0.3, y)), ((x, y), (x, y + h * 0.16)), ((x + w, y + h), (x + w * 0.7, y + h)), ((x + w, y + h), (x + w, y + h * 0.84))):
        p.ink([a, b], 2, mix(c, WHITE, 0.5), taper=(0, 0), wobble=0, emit=1.2)


def cat_ad(p):
    def art(x, y, w, h, c):
        cx, cy, s = x + w * 0.5, y + h * 0.5, w * 0.36
        q = [(-1, 0.1), (-0.98, -1.2), (-0.4, -0.66), (0.4, -0.66), (0.98, -1.2), (1, 0.1), (0.72, 0.72), (0, 0.96), (-0.72, 0.72)]
        p.fill([(cx + a * s, cy + b * s) for a, b in q], np.array(c) * 0.55, tex=0, alpha=0.75, emit=0.7)
        p.ink([(cx + a * s, cy + b * s) for a, b in [*q, q[0]]], 2.6, c, emit=1.2, wobble=0.3)
        for e in (-0.42, 0.42):
            p.fill(oval(cx + e * s, cy, s * 0.16, s * 0.24, 16), WHITE, tex=0, emit=1.4)
        for e in (-1, 1):
            for k in (0.26, 0.44):
                p.ink([(cx + e * s * 0.7, cy + s * k), (cx + e * s * 1.3, cy + s * (k * 1.5 - 0.1))], 1.4, c, emit=1)
    return art


def wave_ad(p):
    def art(x, y, w, h, c):
        for i in range(9):
            q = np.linspace(0, 1, 26)
            p.ink([(x + 5 + (w - 10) * t, y + h * (0.12 + i * 0.095) + np.sin(t * 7 + i * 0.8) * h * 0.03) for t in q], 1.8, c, emit=1, wobble=0)
    return art


def bars_ad(p):
    def art(x, y, w, h, c):
        for i in range(int(h / 9)):
            a = p.rng.uniform(0.05, 0.3)
            p.fill(box(x + w * a, y + 5 + i * 9, w * p.rng.uniform(0.2, 0.92 - a), 3.6), c, tex=0, emit=0.9, alpha=p.rng.uniform(0.5, 1))
    return art


def neon(p, x, y, w, h, c, kind='bars'):
    """읽히는 글자 없이 획만 있는 간판"""
    r = p.rng
    p.signs.append((x, y, w, h, c))
    p.fill(box(x, y, w, h), np.array(c) * 0.2, tex=0)
    p.fill(box(x, y, w, h), np.array(c) * 0.5, tex=0, alpha=0.4, emit=0.35)
    p.edge(box(x, y, w, h), 2.4, mix(c, WHITE, 0.35), emit=1.1)
    if kind == 'bars':
        n = max(2, int(h / w * 1.1))
        for i in range(n):  # 간판 글자처럼 보이는 획 묶음
            cy, s = y + (i + 0.5) * h / n, min(w, h / n) * 0.27
            for _ in range(3):
                a, b = r.uniform(-1, 1, 2), r.uniform(-1, 1, 2)
                b[int(r.integers(2))] = a[0] if r.random() < 0.5 else b[1]
                p.ink([(x + w / 2 + a[0] * s, cy + a[1] * s), (x + w / 2 + b[0] * s, cy + b[1] * s)], 2.2, mix(c, WHITE, 0.55), emit=1.2, taper=(0, 0))
    elif kind == 'cat':
        cx, cy, s = x + w / 2, y + h * 0.56, min(w, h) * 0.31
        for q in ([(-1, -0.2), (-0.9, -1.25), (-0.3, -0.78), (0.3, -0.78), (0.9, -1.25), (1, -0.2), (0.7, 0.66), (0, 0.9), (-0.7, 0.66)],):
            p.ink([(cx + a * s, cy + b * s) for a, b in [*q, q[0]]], 2.6, mix(c, WHITE, 0.45), emit=1.3)
        for e in (-0.42, 0.42):
            p.fill(oval(cx + e * s, cy, 2.3, 3.4, 12), WHITE, emit=1.3)
        p.ink([(cx - 4, cy + s * 0.36), (cx, cy + s * 0.44), (cx + 4, cy + s * 0.36)], 1.7, WHITE, emit=1.1)
    elif kind == 'moon':
        cx, cy, s = x + w / 2, y + h / 2, min(w, h) * 0.3
        p.ink(oval(cx, cy, s, s, 30, 0.7, 5.6), 3, mix(c, WHITE, 0.4), emit=1.3)
        p.ink(oval(cx + s * 0.5, cy - s * 0.08, s * 0.72, s * 0.8, 24, 1.5, 4.8), 2.4, mix(c, WHITE, 0.4), emit=1.3)


def life(p):
    """화면에서 깜박이는 것들의 자리. 꺼져 있다가 켜지는 창문, 별, 간판입니다. 모니터에 가려지지 않는 높이에서만 고릅니다."""
    seen = lambda x, y: any(a + 6 < x < b - 8 for a, b in ((556, 766), (786, 1014), (1034, 1244))) and 80 < y < 590
    pick = np.random.default_rng(3)
    rgb = lambda c: ','.join(str(round(float(v) * 255)) for v in c)
    lamps = [q for q in p.unlit if seen(q[0], q[1])]
    stars = [q for q in p.stars if seen(q[0], q[1])]
    return {
        'windows': [[round(float(v), 1) for v in q[:4]] + [rgb(q[4])] for q in (lamps[i] for i in pick.permutation(len(lamps))[:54])],
        'stars': [[round(float(v), 1) for v in q] for q in (stars[i] for i in pick.permutation(len(stars))[:26])],
        'signs': [[round(float(v), 1) for v in q[:4]] + [rgb(q[4])] for q in p.signs if seen(q[0] + 4, q[1])],
    }


def city(k):
    p = Paint(X, Y, W, H, k, 12)
    p.unlit, p.signs, p.stars, p.edges = [], [], [], []
    sky(p)
    r = p.rng
    at = lambda x, y: (X + x, Y + y)

    def mist(y, c, a, h=170):
        p.fill(box(X, Y + y, W, h), c, alpha=a, tex=0.04, soft=34)

    # 멀리: 안개에 잠긴 피라미드와 바늘 같은 탑
    mist(350, (0.9, 0.34, 0.6), 0.3, 260)
    pyramid(p, X + 548, Y + 330, 330, 0.12, PINK)
    for x, top, w in ((230, 318, 34), (306, 262, 40), (372, 350, 30), (420, 372, 34), (662, 352, 32), (716, 300, 40), (772, 246, 38), (840, 330, 40), (900, 290, 44), (180, 270, 40)):
        mega(p, X + x, Y + top, w, 0.16, lit=0.26, steps=3)
    mist(470, (0.95, 0.36, 0.62), 0.38, 160)
    # 가운데 거리의 탑과 홀로그램
    for x, top, w, t in ((282, 214, 78, CYAN), (378, 360, 62, PINK), (690, 336, 66, AMBER), (752, 188, 84, PINK), (452, 430, 60, VIOLET), (606, 420, 64, CYAN), (150, 300, 80, AMBER), (870, 270, 84, CYAN)):
        mega(p, X + x, Y + top, w, 0.46, t, 0.36)
    bridge(p, X + 350, X + 470, Y + 452, 12, 0.5, CYAN)
    bridge(p, X + 650, X + 770, Y + 430, 12, 0.5, PINK)
    holo(p, X + 452, Y + 300, 74, 96, CYAN, cat_ad(p))
    neon(p, X + 742, Y + 300, 15, 96, CYAN)
    neon(p, X + 366, Y + 300, 14, 90, PINK)
    neon(p, X + 612, Y + 452, 32, 32, VIOLET, 'moon')
    mist(560, (0.75, 0.24, 0.66), 0.34, 160)
    # 가까이: 하늘을 가리는 양옆의 거탑
    for x, top, w, d, t in ((196, 96, 128, 0.86, PINK), (786, 128, 124, 0.86, CYAN), (96, 40, 120, 0.95, CYAN), (884, 60, 140, 0.95, AMBER), (330, 486, 116, 0.88, AMBER), (640, 500, 128, 0.88, VIOLET), (486, 556, 130, 0.94, CYAN), (-20, 300, 130, 1, PINK), (1000, 260, 130, 1, VIOLET)):
        mega(p, X + x, Y + top, w, d, t, 0.3, 5)
    bridge(p, X + 318, X + 420, Y + 540, 17, 0.9, PINK)
    bridge(p, X + 690, X + 800, Y + 556, 17, 0.9, CYAN)
    holo(p, X + 212, Y + 250, 74, 112, PINK, wave_ad(p))
    holo(p, X + 806, Y + 268, 76, 96, VIOLET, bars_ad(p))
    neon(p, X + 318, Y + 330, 24, 132, PINK)
    neon(p, X + 768, Y + 380, 22, 118, AMBER)
    neon(p, X + 236, Y + 400, 22, 96, CYAN)
    neon(p, X + 868, Y + 392, 40, 44, PINK, 'cat')
    neon(p, X + 430, Y + 512, 20, 84, CYAN)
    neon(p, X + 700, Y + 524, 44, 22, PINK)
    neon(p, X + 548, Y + 540, 40, 24, AMBER)
    # 탑 사이로 늘어진 전선
    for a, b, d in (((190, 190), (360, 250), 60), ((330, 420), (520, 470), 46), ((640, 470), (820, 410), 52), ((760, 240), (900, 200), 44), ((560, 560), (760, 590), 26)):
        p.ink([at(*a), at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + d), at(*b)], 1.7, DARK, taper=(0, 0), wobble=0)
    mist(660, (0.3, 0.7, 0.9), 0.2, 160)
    p.bloom(((3, 0.55), (13, 0.46), (46, 0.42)))
    return p


if __name__ == '__main__':
    import sys
    cv2.imwrite(sys.argv[1], city(1.0).rgba(1100)[..., 2::-1])
