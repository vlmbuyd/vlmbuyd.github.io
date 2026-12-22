"""
이야기 칸의 하늘과 빛. 달, 해, 별, 전구, 불 켜진 창, 휴대폰을 든 사람들처럼 화면이 띄우고 켜는 작은 그림을 붓으로 그립니다.
쓰는 법: python3 scripts/ink/bits.py [미리보기.png]
- 결과는 public/about/toon/bits.webp 와 src/app/about/toon/bits.json (자리), 그리고 하늘과 벽에 덧칠하는 붓결 public/about/toon/grain.webp 입니다.
- 이 그림들은 canvas 로 찍습니다(src/app/about/toon/set.ts 의 bit, glow, grain). 매끈한 원과 네모를 코드로 그리지 않습니다.
"""
import json
import sys

import cv2
import numpy as np

from brush import OCHRE, PAPER, Sheet, spline
from puppet import BLUE, CLAY, LAV, ROOT, SAGE, bleed, pack

INKY = (52, 54, 74)
BITS = {}


def bit(name, box, scale=6.0, seed=4):
    def wrap(f):
        BITS[name] = (box, scale, seed, f)
        return f
    return wrap


def oval(x, y, a, b=None, n=40, wob=0.0, seed=1):
    b = a if b is None else b
    r = np.random.default_rng(seed)
    t = np.linspace(0, 2 * np.pi, n)[:-1]
    k = 1 + wob * (np.sin(t * 3 + r.random() * 6) * 0.6 + np.sin(t * 7 + r.random() * 6) * 0.4)
    return np.stack([x + a * np.cos(t) * k, y + b * np.sin(t) * k], 1)


def scribble(s, pts_a, pts_b, n, w, color, **kw):
    """색연필로 그은 결"""
    r = s.rng
    a, b = np.array(pts_a, float), np.array(pts_b, float)
    for i in range(n):
        t = (i + 0.5 + r.uniform(-0.4, 0.4)) / n
        p, q = a[0] + (a[1] - a[0]) * t, b[0] + (b[1] - b[0]) * t
        o = s.ribbon([p, (p + q) / 2 + r.normal(size=2) * 0.6, q], w * r.uniform(0.6, 1.3), taper=(0.3, 0.4))
        s._poly(s.hue, o, tuple(int(v) for v in color))


CRESCENT = [(4, -17), (-7, -15.5), (-14.6, -7), (-15, 4), (-9, 13), (1, 17), (11, 14.6), (16, 8), (8, 8.6), (0.6, 4), (-2.6, -4), (-0.6, -12)]


@bit('moon', (-24, -24, 24, 24))
def _(s):
    s.fill(CRESCENT, color=PAPER)
    s.tint([(-6, 15), (6, 14), (15, 8.6), (8, 9), (0, 5), (-3, -3), (-5, 6)], (214, 198, 166), dry=0.45)
    scribble(s, [(-12, -8), (-6, 14)], [(-4, -10), (4, 9)], 13, 1.0, (226, 212, 182))
    s.fill(oval(-9, -2, 1.7, 1.3), color=(212, 196, 164))
    s.fill(oval(-5.6, 7, 2.2, 1.5), color=(212, 196, 164))
    s.line([*CRESCENT, CRESCENT[0], CRESCENT[1]], 1.5, wobble=0.35)


@bit('sun', (-44, -44, 44, 44), 4.0)
def _(s):
    o = oval(0, 0, 33, wob=0.02)
    s.fill(o, color=(236, 205, 146))
    s.tint(oval(5, 7, 27, 24), OCHRE, dry=0.5)
    scribble(s, [(-26, -16), (4, 28)], [(-6, -29), (29, 8)], 22, 1.5, (246, 224, 178))
    s.line([*o, o[0], o[1]], 1.7, wobble=0.5)


def star4(s, r, w=1.1):
    p = [(0, -r), (r * 0.17, -r * 0.2), (r * 0.8, 0), (r * 0.18, r * 0.2), (0, r), (-r * 0.2, r * 0.2), (-r * 0.8, 0), (-r * 0.17, -r * 0.18)]
    s.fill(p, smooth=False, color=PAPER)


bit('star-0', (-5, -5, 5, 5), 8.0, 1)(lambda s: s.fill(oval(0, 0, 2.6, 2.3, wob=0.16, seed=3), color=PAPER))
bit('star-1', (-8, -8, 8, 8), 8.0, 2)(lambda s: star4(s, 6))
bit('star-2', (-5, -5, 5, 5), 8.0, 3)(lambda s: s.fill(oval(0, 0, 1.7, 2.6, wob=0.2, seed=8), color=(214, 220, 246)))


@bit('bulb', (-8, -8, 8, 10), 8.0)
def _(s):
    s.fill([(-1.6, -7), (1.6, -7), (1.8, -3.4), (-1.8, -3.4)], black=True, smooth=False)
    o = [(0, -4), (3.6, -1.6), (4.4, 2.2), (2.4, 5.8), (-1.6, 6.2), (-4.2, 3), (-3.8, -1.4)]
    s.fill(o, color=(250, 226, 170))
    s.tint([(1, 6), (4, 3), (3.6, -1), (1, 1)], OCHRE, dry=0.3)
    s.line([*o, o[0]], 1.1, wobble=0.2)


@bit('bulb-off', (-8, -8, 8, 10), 8.0)
def _(s):
    s.fill([(-1.6, -7), (1.6, -7), (1.8, -3.4), (-1.8, -3.4)], black=True, smooth=False)
    o = [(0, -4), (3.6, -1.6), (4.4, 2.2), (2.4, 5.8), (-1.6, 6.2), (-4.2, 3), (-3.8, -1.4)]
    s.fill(o, color=(104, 96, 110))
    s.line([*o, o[0]], 1.1, wobble=0.2)


@bit('pane', (-3, -3, 33, 39), 6.0)
def _(s):
    """불 켜진 창"""
    s.fill([(0, 0), (30, 0.6), (29.4, 36), (0.4, 35.4)], smooth=False, color=(240, 204, 138))
    s.tint([(0, 20), (30, 16), (29.4, 36), (0.4, 35.4)], OCHRE, smooth=False, dry=0.5)
    scribble(s, [(2, 4), (2, 33)], [(27, 2), (28, 31)], 15, 1.2, (250, 226, 172))
    s.tint([(1, 1), (8, 1), (5, 18), (6, 35), (1, 35)], (206, 160, 96), smooth=False, dry=0.3)
    s.line([(14.6, 0), (15, 36)], 2.2, taper=(0, 0))
    s.line([(0, 15), (30, 14.4)], 1.7, taper=(0, 0))
    s.line([(0, 0), (30, 0.6), (29.4, 36), (0.4, 35.4), (0, 0)], 2.0, straight=True)


def folk(s, coat, face, lit):
    """고개를 숙여 휴대폰을 보는 작은 사람"""
    body = [(-5.6, 0), (-7.2, -9), (-5.8, -17), (0, -20), (5.6, -17.4), (7, -9), (5.6, 0)]
    s.fill([*body[:1], *body, body[-1]], color=coat)
    dark = tuple(int(v * 0.72) for v in coat)
    s.tint([(-5.4, -1), (-7, -9), (-5.4, -16), (-2.6, -15), (-3.6, -7), (-2.8, -1)], dark, dry=0.25)
    s.hatch([(-4.6, -1), (-5.8, -8), (-4.8, -13), (-3, -17)], [(-1.6, -1), (-2.6, -8), (-2, -13), (0, -18)], 6, 0.7, trim=0.5, jitter=0.4)
    s.line([(-5.6, 0), *body, (5.6, 0)], 1.25, wobble=0.2, taper=(0, 0))
    s.line([(-5.6, 0), (5.6, 0)], 1.2, taper=(0, 0))
    s.fill(oval(0, -25, 6.6, 6.4, wob=0.03), black=True)
    s.fill([(0.4, -28.6), (5, -27.4), (6.2, -23.6), (4.2, -19.6), (0, -19.8), (-1.8, -23.4)], color=face)
    s.hatch([(-5, -28), (-2, -31), (1, -31), (3, -30)], [(-5, -22), (-3, -25), (-1, -27), (1, -28)], 5, 0.6, white=True, trim=0.5, jitter=0.4)
    s.fill(oval(3.4, -23.2, 0.62, 0.8), black=True)
    s.line([(-3.6, -13), (0.4, -10.4), (4.6, -13)], 3.0, taper=(0, 0))
    o = s.ribbon([(-3.6, -13), (0.4, -10.4), (4.4, -13)], 2.0, taper=(0, 0))
    s._poly(s.ink, o, 0)
    s._poly(s.hue, o, coat)
    phone = [(4, -17.6), (8, -17), (7.4, -10.6), (3.4, -11.2)]
    s.fill(phone, smooth=False, color=(255, 240, 200) if lit else INKY)
    s.line([*phone, phone[0]], 0.9, straight=True)


COATS = [CLAY, SAGE, LAV, OCHRE, BLUE]
for i, c in enumerate(COATS):
    bit(f'folk-{i}', (-10, -34, 10, 3), 7.0, 20 + i)(lambda s, c=c: folk(s, c, PAPER, True))
bit('folk-off', (-10, -34, 10, 3), 7.0, 30)(lambda s: folk(s, INKY, (92, 92, 118), False))


@bit('eyes', (-12, -9, 12, 9), 8.0)
def _(s):
    for x in (-5, 5):
        s.fill(oval(x, 0, 3.8, 4.8, wob=0.05, seed=x + 9), color=PAPER)
        s.line([*oval(x, 0, 3.8, 4.8), (x + 3.8, 0)], 0.7, wobble=0.2)
        s.fill(oval(x - 1.3, 0.8, 1.7, 2.1), black=True)


@bit('eyes-shut', (-12, -9, 12, 9), 8.0)
def _(s):
    for x in (-5, 5):
        s.line([(x - 3.8, 0), (x, 1.6), (x + 3.8, 0)], 1.5, white=True)


for i, w in enumerate((26, 40, 18)):
    @bit(f'glint-{i}', (-w, -4, w, 4), 4.0, 40 + i)
    def _(s, w=w):
        s.line([(-w + 2, 0.6), (-w * 0.2, -0.8), (w - 2, 0.4)], 2.4, white=True, taper=(0.3, 0.4))
        s.line([(-w * 0.5, 2.6), (w * 0.5, 2.2)], 1.1, white=True)


@bit('puff-0', (-60, -16, 60, 16), 3.0, 50)
def _(s):
    """붓을 눕혀 문지른 구름"""
    for y, a, b, w in ((-5, -30, 26, 8), (1, -54, 50, 9), (7, -36, 56, 6)):
        s.line([(a, y), ((a + b) / 2, y - 2), (b, y + 1)], w, white=True, taper=(0.3, 0.4), press=0.4)


def say(name, w, h, seed):
    @bit(name, (-w * 0.34, -h - 5, w * 0.7, 18), 5.0, seed)
    def _(s):
        a, b = -w * 0.3, w * 0.66
        top = spline([(a - 0.6, -h * 0.72), (a + 10, -h), ((a + b) / 2, -h - 2.4), (b - 10, -h + 0.6), (b, -h * 0.72), (b + 1, -h * 0.3), (b - 9, 0), (12, 1.4)])
        low = spline([(-5, 0.8), (a + 9, 0.6), (a, -h * 0.28), (a - 0.6, -h * 0.72)])
        s.fill(np.vstack([top, [(-4, 13)], low]), smooth=False, color=PAPER)
        s.hatch([(b - 16, -2), (b - 9, -4), (b - 5, -8), (b - 3, -13)], [(b - 6, -2), (b - 3, -5), (b - 2, -10), (b - 1.4, -15)], 6, 0.8, trim=0.6, jitter=0.6)
        s.line(np.vstack([top, np.linspace(top[-1], (-4, 13), 8), np.linspace((-4, 13), low[0], 8), low]), 2.6, taper=(0, 0))


say('say', 168, 50, 60)
say('say-s', 74, 46, 61)


def haze(size=300, seed=7):
    """번지는 빛. 부드러운 원이 아니라 마른 붓을 톡톡 두드린 결입니다."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[-1:1:size * 1j, -1:1:size * 1j]
    d = np.hypot(x, y)
    n = r.random((size, size)).astype(np.float32)
    norm = lambda a: (a - a.mean()) / a.std()
    dab = norm(cv2.GaussianBlur(n, (0, 0), 1.3)) * 0.7 + norm(cv2.GaussianBlur(n, (0, 0), 5)) * 0.6
    fall = np.clip(1 - d, 0, 1) ** 1.7
    a = np.clip(fall * (1 + dab * 0.13) + dab * 0.02 * (fall > 0.03), 0, 1) * np.clip((1 - d) * 8, 0, 1)
    return a


def grain(size=560, seed=11):
    """벽과 하늘에 덧칠한 넓은 붓자국. 방향을 조금씩 바꿔 가며 겹쳐 바르고, 이어 붙여도 이음매가 없습니다."""
    r = np.random.default_rng(seed)
    ink = np.zeros((size, size), np.float32)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    for _ in range(620):
        cx, cy = r.uniform(0, size, 2)
        flow = np.sin(cx / size * 2 * np.pi) * 22 + np.cos(cy / size * 2 * np.pi) * 26
        a = np.deg2rad(flow + r.normal(0, 13))
        dx, dy = (xx - cx + size / 2) % size - size / 2, (yy - cy + size / 2) % size - size / 2
        u, v = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)
        long, wide = r.uniform(26, 62), r.uniform(6, 13)
        v = v + np.sin(u / long * 1.4) * wide * 0.3
        body = np.clip((1 - (np.abs(u) / long) ** 4) * 4, 0, 1) * np.clip((1 - (np.abs(v) / wide) ** 3) * 3, 0, 1)
        phase, dense = r.uniform(0, 6), r.uniform(0.9, 1.7)
        hair = 0.62 + 0.38 * np.sin(v * dense + phase + np.sin(v * 0.6) * 2)
        amount = body * hair * r.uniform(0.35, 0.8)
        ink = ink * (1 - amount) + r.uniform(-1, 1) * amount
    v = np.clip(ink * 1.25, -1, 1)
    tone = np.where(v > 0, 255, 14).astype(np.float32)
    return np.dstack([tone, tone, tone, np.abs(v) * 255]).astype(np.uint8)


def main():
    done = {}
    for name, (box, scale, seed, f) in BITS.items():
        s = Sheet(box, scale / 2.0 * 1.0, seed, ss=4)
        f(s)
        done[name] = s.layer(0.05)
    for name, color in (('haze', (238, 200, 132)), ('haze-pale', PAPER)):
        a = haze()
        done[name] = np.dstack([np.full((*a.shape, 3), color[::-1], np.float32), a * 255]).astype(np.uint8)
    im, spot = pack(done, 1024)
    im = bleed(im)
    data = {}
    for name, (x, y) in spot.items():
        h, w = done[name].shape[:2]
        box = BITS[name][0] if name in BITS else (-1, -1, 1, 1)
        data[name] = [x, y, w, h, *(round(float(v), 2) for v in box)]
    out = ROOT / 'public/about/toon'
    cv2.imwrite(str(out / 'bits.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 88])
    cv2.imwrite(str(out / 'grain.webp'), grain(), [cv2.IMWRITE_WEBP_QUALITY, 38])
    (ROOT / 'src/app/about/toon/bits.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print(im.shape, [(p.name, p.stat().st_size // 1024) for p in (out / 'bits.webp', out / 'grain.webp')])
    if len(sys.argv) > 1:
        b = np.full((*im.shape[:2], 3), (110, 74, 60), np.float32)
        a = im[..., 3:].astype(np.float32) / 255
        cv2.imwrite(sys.argv[1], (b * (1 - a) + im[..., :3] * a).astype(np.uint8))
        g = grain()
        a = g[..., 3:].astype(np.float32) / 255 * 0.2
        b = np.full((*g.shape[:2], 3), (110, 74, 60), np.float32)
        cv2.imwrite(sys.argv[1].replace('.png', '-grain.png'), (b * (1 - a) + g[..., :3] * a).astype(np.uint8))


main()
