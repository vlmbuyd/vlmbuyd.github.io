"""
소개 페이지에서 이야기마다 새로 칠해지는 배경 여덟 장. 밤 언덕(hill.py)과 같은 붓결입니다.
빛과 형태만 간단히 잡은 밑그림을 먼저 만들고, 그 색을 따라가며 큰 붓에서 작은 붓 순서로 수만 번 칠합니다.
왼쪽 절반에는 글이, 오른쪽 가운데에는 연필 그림이 놓이므로 그 자리는 어둡고 잔잔하게 둡니다.
쓰는 법: python3 scripts/paint/scenes.py [이름 ...] [--view 폴더]   public/about/bg-이름.webp 를 만듭니다.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

OUT = Path(__file__).resolve().parents[2] / 'public/about'
W, H = 1600, 900
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)


def c(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (4, 2, 0)], np.float32)


def noise(cell, seed, octaves=4, sx=1.0):
    r = np.random.default_rng(seed)
    out, amp, tot = np.zeros((H, W), np.float32), 1.0, 0.0
    for _ in range(octaves):
        g = r.random((int(H / cell) + 3, int(W / cell / sx) + 3)).astype(np.float32)
        out += cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC) * amp
        tot += amp
        amp *= 0.5
        cell = max(2, cell / 2)
    return out / tot


def ramp(t, *stops):
    """(자리, 색) 을 잇는 번짐"""
    xs = [s[0] for s in stops]
    cs = np.array([c(s[1]) for s in stops])
    return np.dstack([np.interp(t, xs, cs[:, i]) for i in range(3)]).astype(np.float32)


def mix(im, col, a):
    a = np.clip(a, 0, 1)[..., None]
    return im + (np.asarray(col, np.float32) - im) * a


def poly(pts, blur=0.0):
    m = np.zeros((H, W), np.float32)
    cv2.fillPoly(m, [np.round(np.array(pts) * 16).astype(np.int32)], 1.0, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m


def glow(x, y, r, p=2.0):
    return np.exp(-((np.hypot(X - x, Y - y) / r) ** p))


def paint(ref, angle, seed, detail=None, sizes=((46, 900), (24, 5200), (12, 15000), (6, 26000)), jitter=0.05):
    """밑그림 ref 의 색을 따라 붓질합니다. angle 은 자리마다 붓이 나아가는 방향이고, detail 이 큰 곳만 작은 붓으로 다시 칠합니다."""
    r = np.random.default_rng(seed)
    im = cv2.GaussianBlur(ref, (0, 0), 14)
    im = np.clip(im, 0, 255).astype(np.uint8).copy()
    g = cv2.GaussianBlur(ref, (0, 0), 2).mean(2)
    edge = np.hypot(cv2.Sobel(np.float32(g), cv2.CV_32F, 1, 0), cv2.Sobel(np.float32(g), cv2.CV_32F, 0, 1))
    edge = cv2.GaussianBlur(edge, (0, 0), 6)
    edge = np.clip(edge / (np.quantile(edge, 0.93) + 1e-6), 0, 1)
    if detail is not None:
        edge = np.clip(edge + detail, 0, 1)
    for size, n in sizes:
        src = cv2.GaussianBlur(ref, (0, 0), size * 0.3)
        for x, y in np.c_[r.uniform(0, W, n), r.uniform(0, H, n)]:
            i, j = int(y), int(x)
            if size < 20 and r.random() > 0.12 + edge[i, j]:
                continue
            a = angle[i, j] + r.normal() * 0.16
            ln = size * r.uniform(1.6, 3.4) * (1 - 0.45 * edge[i, j])
            d = np.array([np.cos(a), np.sin(a)]) * ln / 2
            bow = np.array([-d[1], d[0]]) * r.normal() * 0.16
            q = np.array([(x, y) - d, (x, y) + bow, (x, y) + d])
            col = src[i, j] * (1 + r.normal() * jitter) + r.normal(size=3) * 1.6
            w = max(1, int(size * r.uniform(0.35, 0.8)))
            t = np.linspace(0, 1, 7)[:, None]
            c3 = (1 - t) ** 2 * q[0] + 2 * (1 - t) * t * q[1] + t * t * q[2]
            cv2.polylines(im, [np.round(c3 * 16).astype(np.int32)], False, np.clip(col, 0, 255).tolist(), w, cv2.LINE_AA, 4)
            if size > 8 and w > 5:  # 붓털 자국
                off = np.array([-d[1], d[0]]) / (ln / 2) * w * r.uniform(-0.4, 0.4)
                cv2.polylines(im, [np.round((c3 + off) * 16).astype(np.int32)], False, np.clip(col * r.uniform(0.9, 1.12), 0, 255).tolist(), max(1, w // 7), cv2.LINE_AA, 4)
    return im


def stars(im, n, seed, top=0.0, bottom=0.6, bright=1.0):
    r = np.random.default_rng(seed)
    o = im.copy()
    for _ in range(n):
        x, y = r.uniform(0, W), H * (top + (bottom - top) * r.random() ** 1.4)
        k = r.random() ** 3 * bright
        cv2.circle(o, (int(x * 16), int(y * 16)), int((0.8 + k * 2) * 16), (c('#fff1cc') * (0.45 + 0.55 * k)).tolist(), -1, cv2.LINE_AA, 4)
    return o


# ── 여덟 장면 ─────────────────────────────────────────────────────────
def classroom():
    """해 질 녘 교실. 창에서 들어온 빛이 벽을 비스듬히 지납니다."""
    im = ramp(X / W + 0.12 * Y / H, (0, '#1d1518'), (0.45, '#33211d'), (0.8, '#6b3d28'), (1.1, '#8a5230'))
    im = mix(im, c('#150f12'), 0.55 * np.clip((Y - 640) / 200, 0, 1))
    beam = poly([(1650, -60), (1650, 330), (420, 960), (60, 960)], 46) * (0.45 + 0.75 * X / W)
    im = mix(im, c('#d98a45'), beam * 0.34)
    for i in range(2):  # 창
        x0 = 1180 + i * 250
        sky = ramp(Y / 520, (0, '#e9a85e'), (0.55, '#f3c57c'), (1, '#d9774a'))
        m = poly([(x0, 40), (x0 + 216, 24), (x0 + 216, 470), (x0, 452)], 1.5)
        im = im * (1 - m[..., None]) + sky * m[..., None]
        for q in ([(x0 + 102, 30), (x0 + 112, 30), (x0 + 112, 464), (x0 + 102, 462)], [(x0, 236), (x0 + 216, 230), (x0 + 216, 242), (x0, 248)]):
            im = mix(im, c('#4a2a20'), poly(q, 1))
    im = mix(im, c('#f7d79a'), glow(1420, 330, 330) * 0.35)
    im = mix(im, c('#3b2320'), poly([(1090, 0), (1186, 0), (1172, 300), (1120, 520), (1064, 540)], 5) * 0.85)  # 커튼
    im = mix(im, c('#2a1a18'), poly([(0, 742), (1600, 700), (1600, 900), (0, 900)], 3) * 0.75)
    im = mix(im, c('#c97f42'), poly([(760, 900), (1180, 716), (1600, 706), (1600, 900)], 24) * 0.28)
    return paint(im, np.where(Y > 720, 0.05, -0.42 + 0.3 * noise(300, 3)), 1)


def dorm():
    """불 꺼진 기숙사. 세탁실 창 하나만 켜져 있습니다."""
    im = ramp(Y / H, (0, '#080d1a'), (0.6, '#13233c'), (1, '#1c3450'))
    im = mix(im, c('#2f5270'), np.clip(noise(240, 5, 4, 2) - 0.52, 0, 1) * 1.5)
    im = mix(im, c('#cfd9d0'), glow(1330, 130, 150, 1.2) * 0.3)
    wall = poly([(620, 250), (1600, 190), (1600, 900), (620, 900)], 1.5)
    im = mix(im, c('#0c1424'), wall * 0.94)
    im = mix(im, c('#16243a'), wall * np.clip(noise(120, 8) - 0.4, 0, 1))
    r = np.random.default_rng(4)
    for i in range(4):
        for j in range(9):
            x, y = 672 + j * 104, 292 + i * 108 - j * 6
            on = (i, j) == (3, 7)
            m = poly([(x, y), (x + 58, y - 3), (x + 58, y + 62), (x, y + 65)], 1)
            im = mix(im, c('#f6c878') if on else c('#1d3048') * r.uniform(0.7, 1.15), m * (1 if on else 0.85))
            im = mix(im, c('#0b1322'), poly([(x + 27, y), (x + 31, y), (x + 31, y + 64), (x + 27, y + 64)], 0.6) * 0.8)
    im = mix(im, c('#f3b868'), glow(1428, 606, 250) * 0.4)
    im = mix(im, c('#0a111d'), poly([(0, 800), (700, 780), (1600, 792), (1600, 900), (0, 900)], 4) * 0.9)
    im = mix(im, c('#d9a35c'), poly([(1390, 798), (1470, 798), (1570, 900), (1270, 900)], 18) * 0.4)
    im = mix(im, c('#0b1420'), poly([(0, 560), (90, 470), (200, 520), (280, 610), (360, 700), (420, 800), (0, 810)], 12) * 0.8)
    a = np.where((wall > 0.5) & (Y < 790), np.pi / 2, -0.1 + 0.5 * noise(260, 9))
    return stars(paint(im, a, 2), 70, 6, 0, 0.22)


def sunset():
    """낮에서 노을로, 밤으로 넘어가는 하늘. 워치페이스가 하루를 도는 모습입니다."""
    t = X / W * 0.95 + 0.18 * (1 - Y / H) + 0.1 * (noise(300, 2, 4, 2.4) - 0.5)
    im = ramp(1 - t, (0, '#c9704a'), (0.16, '#d98a58'), (0.34, '#8a4a5c'), (0.55, '#41345e'), (0.78, '#1a2444'), (1.05, '#0c1428'))
    im = mix(im, c('#f0b878'), np.clip(noise(170, 7, 4, 3.2) - 0.56, 0, 1) * 3.2 * np.clip((X - 500) / 900, 0, 1))
    im = mix(im, c('#f8d793'), glow(1400, 610, 90, 3) * 0.95)
    im = mix(im, c('#f2b878'), glow(1400, 610, 340) * 0.45)
    for y0, amp, col, sd in ((640, 60, '#4c2f48', 0.3), (712, 46, '#2c2138', 1.7), (788, 30, '#15131f', 2.9)):
        ridge = y0 + amp * np.sin(X / 250 + sd) + amp * 0.4 * np.sin(X / 92 + sd * 3)
        im = mix(im, c(col), np.clip((Y - ridge) / 5, 0, 1))
    return stars(paint(im, -0.08 + 0.5 * (noise(280, 4) - 0.5), 3), 90, 3, 0, 0.5, 0.9)


def festival():
    """가을 축제의 밤. 줄에 매단 전구와 천막, 멀리 번지는 불빛입니다."""
    im = ramp(Y / H, (0, '#120f1f'), (0.5, '#2a1b2c'), (0.8, '#5a3128'), (1, '#2a1816'))
    im = mix(im, c('#3b2438'), np.clip(noise(260, 6, 4, 2) - 0.5, 0, 1) * 1.4)
    im = mix(im, c('#e08a42'), glow(1180, 720, 470) * 0.42)
    r = np.random.default_rng(9)
    for _ in range(46):  # 멀리 번진 불빛
        x, y, s = r.uniform(500, 1600), r.uniform(560, 760), r.uniform(8, 26)
        im = mix(im, c(['#ffcf7d', '#f39a56', '#e87e6a', '#ffe6b4'][r.integers(4)]), glow(x, y, s, 4) * r.uniform(0.25, 0.7))
    for x, w, h, a, b in ((600, 210, 150, '#8a3b33', '#d8b58a'), (1250, 250, 170, '#9a4a34', '#e6c79a'), (1480, 230, 150, '#40506e', '#c8c4b0'), (330, 170, 110, '#3c3450', '#8f7f86')):
        y = 800
        im = mix(im, c('#ffd08a'), poly([(x, y - h * 0.5), (x + w, y - h * 0.5), (x + w, y), (x, y)], 2) * 0.55)
        for k in range(6):
            q = [(x + w * (0.5 + (k / 6 - 0.5) * 0.35), y - h * 1.25), (x + w * (0.5 + ((k + 1) / 6 - 0.5) * 0.35), y - h * 1.25), (x - 14 + (w + 28) * (k + 1) / 6, y - h * 0.5), (x - 14 + (w + 28) * k / 6, y - h * 0.5)]
            im = mix(im, c(a if k % 2 else b) * 0.82, poly(q, 1))
    im = mix(im, c('#1b1114'), np.clip((Y - 796) / 8, 0, 1) * 0.92)
    im = mix(im, c('#c4713a'), glow(1120, 830, 380) * np.clip((Y - 790) / 30, 0, 1) * 0.35)
    out = paint(im, -0.05 + 0.5 * (noise(260, 4) - 0.5), 4)
    f = out.astype(np.float32)
    for y0, sag, ph in ((60, 130, 0), (10, 210, 0.45)):
        for s in range(3):
            xs = np.linspace(0, 1, 60)
            x0, x1 = -120 + (s + ph) * 640, -120 + (s + 1 + ph) * 640
            pts = np.c_[x0 + (x1 - x0) * xs, y0 + sag * 4 * xs * (1 - xs)]
            cv2.polylines(f, [np.round(pts * 16).astype(np.int32)], False, (30, 24, 34), 2, cv2.LINE_AA, 4)
            for k in range(4, 60, 7):
                x, y = pts[k]
                f = mix(f, c('#ffb95e'), glow(x, y + 9, 26) * 0.5)
                f = mix(f, c('#fff0c4'), glow(x, y + 9, 7, 4))
    return np.clip(f, 0, 255).astype(np.uint8)


def tree():
    """큰 나무 그늘. 잎 사이로 늦은 오후 빛이 떨어집니다."""
    im = ramp(Y / H, (0, '#0f2420'), (0.5, '#1c3c33'), (0.78, '#3c6247'), (1, '#1b3328'))
    im = mix(im, c('#e9d79a'), glow(1240, 470, 430) * 0.4)
    im = mix(im, c('#8fae78'), poly([(0, 690), (500, 640), (1100, 660), (1600, 610), (1600, 900), (0, 900)], 8) * 0.3)
    leaf = noise(120, 11) + 0.35 * noise(30, 12)
    crown = np.clip((420 - Y + 130 * np.sin(X / 210 + 1) + 220 * (X < 700) * (700 - X) / 700) / 160, 0, 1)
    im = mix(im, c('#0c1f1c'), crown * np.clip(leaf * 2.2 - 0.75, 0, 1))
    im = mix(im, c('#d9cf86'), crown * np.clip(0.52 - leaf, 0, 1) * 3 * np.clip((X - 500) / 800, 0, 1))
    trunk = poly([(1470, 200), (1560, 180), (1580, 520), (1640, 800), (1400, 806), (1470, 560)], 4)
    im = mix(im, c('#1a1c18'), trunk * 0.9)
    r = np.random.default_rng(2)
    for _ in range(40):  # 풀밭에 떨어진 빛
        x, y = r.uniform(560, 1500), r.uniform(690, 880)
        m = np.exp(-(((X - x) / r.uniform(24, 80)) ** 2 + ((Y - y) / r.uniform(4, 11)) ** 2))
        im = mix(im, c('#d6da8c'), m * 0.45)
    a = np.where(Y > 660, -1.3 + 0.5 * noise(90, 5), 0.6 + 3 * noise(110, 7))
    return paint(im, a, 5, detail=np.clip(crown * 0.3, 0, 1))


def hall():
    """불을 낮춘 세미나실. 앞쪽 화면에서 번진 빛이 둘러앉은 자리까지 닿습니다."""
    im = ramp(Y / H, (0, '#121626'), (0.45, '#262a46'), (0.76, '#45405c'), (1, '#1d1c2c'))
    im = mix(im, c('#36406a'), np.clip(noise(220, 31, 4, 2) - 0.48, 0, 1) * 1.5)
    im = mix(im, c('#c9b08a'), glow(1300, 250, 520) * 0.3)
    screen = poly([(1080, 70), (1560, 58), (1566, 380), (1086, 392)], 9)
    im = mix(im, ramp(Y / 400, (0, '#a9aec4'), (0.6, '#c8c2b0'), (1, '#9a96a8')), screen * (0.5 + 0.25 * noise(90, 35)))
    beam = poly([(300, 90), (340, 70), (1560, 58), (1566, 380)], 40)
    im = mix(im, c('#b4b2c6'), beam * 0.13 * np.clip(X / 900, 0, 1))
    im = mix(im, c('#17182a'), poly([(0, 730), (1600, 700), (1600, 900), (0, 900)], 5) * 0.85)
    im = mix(im, c('#d4b07e'), poly([(900, 900), (1100, 716), (1560, 706), (1600, 900)], 30) * 0.2)
    r = np.random.default_rng(32)
    for k in range(5):  # 둘러앉은 책상 위 작은 불빛
        x, y = 660 + k * 200 + r.uniform(-30, 30), 704 + r.uniform(-8, 8)
        im = mix(im, c('#ffc982'), glow(x, y, 54, 2) * 0.3)
        im = mix(im, c('#fff0c8'), glow(x, y, 8, 4) * 0.6)
    a = np.where(screen > 0.5, 0.05, np.where(Y > 715, 0.04, -0.28 + 0.6 * (noise(280, 33) - 0.5)))
    return paint(im, a, 8)


def starry():
    """은하수가 지나는 도시의 밤"""
    im = ramp(Y / H, (0, '#080c1c'), (0.55, '#14294a'), (0.82, '#2d5670'), (1, '#142a3a'))
    d = (Y - (820 - X * 0.52)) / 150
    n = noise(150, 6)
    im = mix(im, c('#7f9cc4'), np.exp(-(d ** 2)) * np.clip(n * 1.7 - 0.45, 0, 1) * 0.62)
    im = mix(im, c('#d9c8b4'), np.exp(-((d * 2.4) ** 2)) * np.clip(noise(70, 9) * 1.8 - 0.75, 0, 1) * 0.5)
    r = np.random.default_rng(5)
    for lay, col in ((0, '#12293c'), (1, '#0a1826')):
        x = -20
        while x < W:
            w, h = r.uniform(46, 120), r.uniform(50, 170 - lay * 50)
            y = 800 + lay * 24 - h
            im = mix(im, c(col), poly([(x, y), (x + w, y), (x + w, 900), (x, 900)], 0.8))
            for _ in range(int(w * h / 1500)):
                u, v = r.uniform(x + 8, x + w - 12), r.uniform(y + 8, 860)
                im = mix(im, c('#ffd58a'), poly([(u, v), (u + 6, v), (u + 6, v + 8), (u, v + 8)], 0.5) * r.uniform(0.3, 0.9))
            x += w
    a = np.where(Y > 760, np.pi / 2, -0.48 + 0.5 * (noise(300, 4) - 0.5))
    return stars(paint(im, a, 6, detail=np.clip((Y - 640) / 200, 0, 0.8)), 260, 8, 0, 0.72, 1.2)


def dawn():
    """동트기 직전의 강가. 밤새 켜 둔 하늘 끝이 밝아 옵니다."""
    t = np.clip(Y / 640, 0, 1.4) + 0.16 * (X / W - 0.6) + 0.07 * (noise(300, 21, 4, 2.6) - 0.5)
    im = ramp(t, (0, '#101a38'), (0.4, '#2b3966'), (0.66, '#6b5a86'), (0.85, '#c27f7c'), (1.0, '#eab27f'), (1.2, '#f4cf95'))
    im = mix(im, c('#f2b7a0'), np.clip(noise(150, 22, 4, 4) - 0.54, 0, 1) * 3 * np.clip((Y - 180) / 300, 0, 1) * np.clip((X - 300) / 900, 0.15, 1))
    im = mix(im, c('#fbdca4'), glow(1300, 640, 330) * 0.55)
    for y0, amp, col, sd in ((600, 44, '#5d527c', 0.8), (634, 30, '#3b3c62', 2.2)):
        ridge = y0 + amp * np.sin(X / 230 + sd) + amp * 0.4 * np.sin(X / 80 + sd * 2)
        im = mix(im, c(col), np.clip((Y - ridge) / 4, 0, 1))
    water = np.clip((Y - 672) / 5, 0, 1)
    im = im * (1 - water[..., None]) + ramp((Y - 672) / 228, (0, '#a77482'), (0.3, '#55517c'), (1, '#1a2445')) * water[..., None]
    r = np.random.default_rng(23)
    for _ in range(90):  # 물에 비친 빛
        y = 682 + 200 * r.random() ** 1.5
        x = 1300 + r.normal() * (60 + (y - 672) * 1.3)
        im = mix(im, c('#ffd9a0'), np.exp(-(((X - x) / r.uniform(16, 60)) ** 2 + ((Y - y) / r.uniform(1.6, 4)) ** 2)) * r.uniform(0.3, 0.75))
    im = mix(im, c('#141a33'), poly([(0, 760), (260, 742), (560, 800), (760, 900), (0, 900)], 8) * 0.9)
    return stars(paint(im, np.where(Y > 672, 0.02, -0.12 + 0.5 * (noise(280, 24) - 0.5)), 7), 80, 25, 0, 0.34, 0.9)


SCENES = {f.__name__: f for f in (classroom, dorm, sunset, festival, tree, hall, starry, dawn)}

if __name__ == '__main__':
    args = sys.argv[1:]
    view = Path(args.pop(args.index('--view') + 1)) if '--view' in args else None
    for name in [a for a in args if a in SCENES] or SCENES:
        im = SCENES[name]()
        if view:
            cv2.imwrite(str(view / f'bg-{name}.png'), cv2.resize(im, (800, 450), interpolation=cv2.INTER_AREA))
        else:
            cv2.imwrite(str(OUT / f'bg-{name}.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 62])
