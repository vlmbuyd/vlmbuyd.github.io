"""창밖의 새벽 도시. 별과 은하수가 아직 남은 하늘 아래 네온이 켜진 건물이 겹겹이 서 있습니다. room.py 가 부릅니다."""
import cv2
import numpy as np

from glaze import Paint, box, hexed, mix, noise, oval

X, Y, W, H = 750, 40, 1100, 820  # 방 그림 안의 자리. 창보다 사방으로 조금 넓어 살짝 밀어도 끝이 보이지 않습니다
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


def tower(p, x, top, w, depth, lit=0.4):
    """건물 하나. depth 는 0이면 멀고 1이면 가깝습니다."""
    r = p.rng
    haze, near = (0.66, 0.42, 0.62), (0.085, 0.075, 0.2)
    c = np.array(mix(haze, near, depth ** 0.7))
    base = Y + H
    low = mix(c, (0.98, 0.5, 0.56), 0.62 - depth * 0.42)
    step = r.random() < 0.42 and w > 34
    body = [(x, base), (x, top), (x + w, top), (x + w, base)]
    if step:
        q = w * r.uniform(0.18, 0.3)
        up = top - r.uniform(14, 40)
        body = [(x, base), (x, top), (x + q, top), (x + q, up), (x + w - q, up), (x + w - q, top), (x + w, top), (x + w, base)]
    p.fill(body, c, to=low, tex=0.05)
    if depth > 0.35:  # 새벽빛이 걸린 옆면
        p.fill(box(x + w - max(3, w * 0.13), top, max(3, w * 0.13), base - top), mix(c, (0.95, 0.5, 0.6), 0.36), to=mix(low, (1, 0.62, 0.56), 0.3), alpha=0.8)
    gx, gy = (4.2, 6.2) if depth < 0.4 else (6.6, 9.4) if depth < 0.75 else (10.5, 14)
    m = gx * 0.8
    tones = [AMBER, WHITE, PINK, CYAN, AMBER, VIOLET]
    main = tones[r.integers(len(tones))]
    cols = int((w - 2 * m) / gx)
    for j in range(int((base - top - 12) / gy)):
        y = top + 9 + j * gy
        row = r.random()
        for i in range(cols):
            on = r.random() < lit * (1.6 if row < 0.16 else 0.75 if row > 0.7 else 1)
            t = main if r.random() < 0.72 else tones[r.integers(len(tones))]
            q = box(x + m + i * gx, y, gx * 0.56, gy * 0.5)
            if on:
                p.fill(q, mix(t, WHITE, r.uniform(0, 0.4)), tex=0, alpha=r.uniform(0.45, 1) * (0.62 + 0.38 * depth), emit=0.34)
            elif depth > 0.5:
                p.unlit.append((x + m + i * gx, y, gx * 0.56, gy * 0.5, main))
                p.fill(q, np.array(c) * 0.72, tex=0, alpha=0.7)
    if depth > 0.3 and r.random() < 0.65:  # 옥상의 안테나와 붉은 등
        ax, h = x + w * r.uniform(0.2, 0.8), r.uniform(20, 58) * (0.5 + depth * 0.6)
        y0 = top if not step else body[3][1] if x + w * 0.3 < ax < x + w * 0.7 else top
        p.ink([(ax, y0), (ax, y0 - h)], 1.6 + depth, c * 0.8, taper=(0, 0.3))
        for q in (0.4, 0.7):
            p.ink([(ax - 5, y0 - h * q), (ax + 5, y0 - h * q)], 1.1, c * 0.8)
        p.fill(oval(ax, y0 - h, 2.2, 2.2, 10), (1, 0.3, 0.34), emit=1.3)
    if depth > 0.45 and r.random() < 0.5:  # 물탱크
        tx = x + w * r.uniform(0.1, 0.6)
        p.fill(box(tx, top - 15, 15, 15), c * 0.86)
        p.fill([(tx - 2, top - 15), (tx + 7.5, top - 22), (tx + 17, top - 15)], c * 0.7)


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
    seen = lambda x, y: any(a + 6 < x < b - 8 for a, b in ((858, 1134), (1156, 1492), (1514, 1790))) and 120 < y < 640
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
    p.unlit, p.signs, p.stars = [], [], []
    sky(p)
    r = p.rng

    def row(depth, y, spread, wide, lit, gap=1.0):
        x = X - 30.0
        while x < X + W:
            w = r.uniform(*wide)
            tower(p, x, Y + y + r.uniform(-spread, spread), w, depth, lit)
            x += w * gap + r.uniform(-4, 6)

    def mist(y, c, a, h=170):
        p.fill(box(X, Y + y, W, h), c, alpha=a, tex=0.04, soft=34)

    row(0.05, 452, 34, (18, 44), 0.2)
    for x, top, w in ((190, 330, 40), (610, 296, 46), (905, 340, 38)):
        tower(p, X + x, Y + top, w, 0.12, 0.3)
    mist(520, (0.98, 0.58, 0.62), 0.4)
    row(0.36, 486, 52, (30, 62), 0.4)
    for x, top, w in ((60, 352, 60), (430, 372, 54), (760, 338, 66), (1000, 380, 60)):
        tower(p, X + x, Y + top, w, 0.42, 0.44)
    neon(p, X + 452, Y + 420, 15, 78, PINK)
    neon(p, X + 783, Y + 392, 34, 34, CYAN, 'moon')
    neon(p, X + 100, Y + 440, 13, 66, AMBER)
    mist(600, (1.0, 0.45, 0.58), 0.34, 150)
    # 건물 사이를 지나는 고가 철로
    rail = [(X - 10, Y + 618), (X + 300, Y + 594), (X + 640, Y + 588), (X + 1110, Y + 606)]
    row(0.66, 556, 44, (48, 86), 0.42, 1.12)
    p.ink(rail, 13, (0.13, 0.1, 0.25), taper=(0, 0), wobble=0)
    p.ink([(a, b - 7) for a, b in rail], 2, (0.98, 0.6, 0.62), taper=(0, 0), wobble=0)
    for x in range(60, 1100, 130):
        p.fill(box(X + x, Y + 602, 10, 220), (0.1, 0.085, 0.21))
    mist(676, (0.9, 0.34, 0.6), 0.26, 120)
    for x, top, w in ((-14, 420, 96), (176, 540, 84), (330, 566, 96), (560, 548, 78), (690, 580, 110), (850, 520, 74), (966, 426, 140)):
        tower(p, X + x, Y + top, w, 0.92, 0.4)
    neon(p, X + 24, Y + 452, 26, 128, PINK)
    neon(p, X + 988, Y + 446, 46, 50, VIOLET, 'cat')
    neon(p, X + 1070, Y + 530, 24, 104, CYAN)
    neon(p, X + 206, Y + 566, 30, 60, AMBER)
    neon(p, X + 868, Y + 540, 20, 92, AMBER)
    neon(p, X + 584, Y + 572, 34, 40, CYAN)
    # 건물 사이로 늘어진 전깃줄
    for a, b, d in (((-10, 430), (430, 470), 60), ((690, 480), (1110, 420), 54), ((-10, 520), (250, 560), 30)):
        p.ink([(X + a[0], Y + a[1]), (X + (a[0] + b[0]) / 2, Y + (a[1] + b[1]) / 2 + d), (X + b[0], Y + b[1])], 1.8, (0.09, 0.07, 0.18), taper=(0, 0), wobble=0)
    p.bloom(((3, 0.5), (13, 0.42), (46, 0.36)))
    return p


if __name__ == '__main__':
    import sys
    cv2.imwrite(sys.argv[1], city(1.0).rgba(1100)[..., 2::-1])
