"""
첫 화면의 작업실. 소개 표지의 먹그림 인형(puppet.py)과 같은 붓으로 책상, 모니터, 의자와 방의 벽을 그립니다.
쓰는 법: python3 scripts/ink/desk.py [props|room] [미리보기.png]
  props: public/home/ink-desk.webp 와 src/components/room/atlas.json (움직이거나 사람과 겹치는 물건)
  room : public/home/room.webp (뒤에 깔리는 방)
- 물건의 좌표는 인형과 같은 낙서 칸이고 바닥이 y = 0 입니다. 방 그림은 2400 x 1350 이고, 인형의 (0, 0)이 ORIGIN 에 놓입니다. 한 칸은 UNIT 픽셀입니다.
- 방에는 색을 넣지 않습니다. 먹과 옅은 그늘, 옅은 빛만 있고 벽색은 화면이 깔아서, 장면의 기분에 따라 방 전체의 빛깔이 바뀝니다.
"""
import json
import sys

import cv2
import numpy as np
from PIL import Image

import puppet as pp
from brush import INK, OCHRE, PAPER, Sheet, spline
from puppet import BLUE, BROWN, CLAY, K, LAV, OAT, ROOT, SAGE, SKY, block, ink, shade, u

UNIT, ORIGIN = 4.2, (1150, 1200)
STEEL, DARK, GLASS, WOOD = (96, 100, 112), (44, 46, 54), (30, 38, 62), (150, 108, 80)
PROPS, SHARE = {}, ['star', 'bit-0', 'bit-1', 'bit-2', 'bit-3', 'pencil', 'doc', 'bubble-ah', 'leaf']


def prop(name, box, seed=5, pivot=(0, 0)):
    def wrap(f):
        PROPS[name] = (box, pivot, seed, f)
        return f
    return wrap


def solid(s, d, color, w=5):
    """어두운 물건. 종이가 드문드문만 비칩니다."""
    return block(s, d, color, w, dry=0.03)


def poly(pts):
    return 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z'


def ring(x, y, rx, ry=None, n=40):
    ry = rx if ry is None else ry
    return poly([(x + rx * np.cos(a), y + ry * np.sin(a)) for a in np.linspace(0, 2 * np.pi, n)[:-1]])


def dots(s, x, y, r, white=False):
    s.fill(u([(x + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, 6.2, 14)]), black=not white)


def white(s, d, w=2.4, **kw):
    ink(s, d, w, white=True, **{'taper': (0.2, 0.3), **kw})


# ── 의자 ─────────────────────────────────────────────────────────────
@prop('chair-base', (-34, -40, 34, 3))
def _(s):
    """다섯 갈래 바퀴 발과 가스 기둥"""
    solid(s, 'M-3 -36L3 -36L3.6 -10L-3.6 -10Z', STEEL, 5)
    ink(s, 'M-1 -33L-1 -12', 2.6)
    for x, y in ((-27, -5.4), (27, -5.4), (-13, -3.8), (15, -3.4)):
        solid(s, poly([(-2, -12), (2, -12), (x + 2, y + 0.6), (x - 2, y - 0.8)]), DARK, 5)
    for x in (-27, -12, 15, 27):
        solid(s, ring(x, -3, 3.4), DARK, 4.6)
        dots(s, x, -3, 1)


@prop('chair-seat', (-26, -10, 30, 8), pivot=(0, 0))
def _(s):
    solid(s, 'M-22 -5C-8 -8 12 -8 24 -5C28 -3 28 3 23 4L-18 4C-24 3 -25 -3 -22 -5Z', STEEL, 6)
    shade(s, [(-18, 3), (-4, 3.4), (10, 3.4), (23, 3)], [(-18, -2), (-4, -2), (10, -2), (24, -1)], 22, 1.8)


@prop('chair-back', (-24, -74, 16, 8), pivot=(0, 0))
def _(s):
    """뒤로 살짝 누운 등받이. (0, 0)은 좌판 뒤끝의 이음쇠입니다."""
    ink(s, 'M2 2C-10 0 -13 -10 -12 -24', 15, taper=(0, 0))
    white(s, 'M0 -1C-9 -3 -11 -11 -10.500 -22', 2)
    solid(s, 'M-8 -68C-3 -71 3 -69 3 -63C2 -48 -1 -34 0 -20C0 -13 -4 -10 -9 -12C-13 -16 -13 -30 -12 -44C-11 -55 -11 -64 -8 -68Z', STEEL, 6)
    shade(s, [(-10, -16), (-11, -32), (-10, -48), (-7, -64)], [(-5, -14), (-5, -30), (-4, -48), (-2, -64)], 26, 1.9)
    ink(s, 'M-1 -64C-3 -48 -5 -32 -4 -16', 2.6)


# ── 책상과 그 위의 물건 ───────────────────────────────────────────────
TOP, BACK = -70, -84  # 책상 앞 모서리와 뒤 모서리의 높이


@prop('desk', (34, -90, 336, 3), 7)
def _(s):
    for a, b in (((66, -65), (58, 0)), ((84, -65), (92, 0))):  # 왼쪽 다리
        s.line(u([a, b]), 15, taper=(0, 0))
        s.line(u([(a[0] + 0.5, a[1]), (b[0] + 0.4, b[1] - 1)]), 7, white=True, taper=(0, 0))
        s.line(u([(a[0] + 0.5, a[1]), (b[0] + 0.4, b[1] - 1)]), 1.6, taper=(0, 0))
    ink(s, 'M62 -26L88 -26', 7, taper=(0, 0))
    # 서랍장
    solid(s, 'M208 -65L276 -65L276 -2L208 -2Z', WOOD, 6)
    for y in (-46, -25):
        ink(s, f'M208 {y}L276 {y}', 5)
    for y in (-56, -36, -14):
        ink(s, f'M236 {y}L248 {y}', 7)
    shade(s, [(211, -4), (211, -24), (211, -44), (211, -62)], [(222, -4), (221, -24), (220, -44), (219, -62)], 30, 1.9)
    s.line(u([(214, -2), (214, 1)]), 14, taper=(0, 0))
    s.line(u([(270, -2), (270, 1)]), 14, taper=(0, 0))
    # 상판
    block(s, f'M40 {TOP}L54 {BACK}L334 {BACK}L334 {TOP}Z', OAT, 5.5, dry=0.1)
    s.hatch(u([(46, -72), (120, -72.4), (220, -72), (333, -72)]), u([(56, -82), (130, -82.6), (230, -82), (333, -82)]), 22, 1.7, trim=1.0, jitter=3)
    solid(s, f'M40 {TOP}L334 {TOP}L334 -64.500L41 -64.500Z', WOOD, 5.5)
    s.hatch(u([(44, -68.6), (140, -68.8), (240, -68.6), (332, -68.6)]), u([(44, -65.8), (140, -66), (240, -65.8), (332, -65.8)]), 16, 1.6, trim=0.9, jitter=1.5)


@prop('keyboard', (42, -84, 96, -68), 8)
def _(s):
    block(s, 'M46 -73.500L54 -80.500L91 -80.500L86 -73.500Z', PAPER, 4.6)
    ink(s, 'M46 -73.500L46.400 -71.600L86 -71.600L86 -73.500M86 -71.600L91 -78.600L91 -80.500', 3.6)
    for i in range(3):
        y = -75.2 - i * 2
        ink(s, f'M{49 + i * 2.2:.1f} {y}L{85 + i * 1.8:.1f} {y}', 1.9)
    for i in range(10):
        ink(s, f'M{51 + i * 3.7:.1f} -74L{57 + i * 3.5:.1f} -80', 1.5)


@prop('mouse', (-8, -7, 8, 4))
def _(s):
    block(s, 'M-6 1C-7 -4 -2 -5.500 2 -5C6 -4 7 0 6 1.500C3 2.500 -4 2.500 -6 1Z', PAPER, 4.2)
    ink(s, 'M1 -4.800L0 -1.500', 2)


def screen(name, box, tl, tr, br, bl, foot, seed):
    @prop(name, box, seed)
    def _(s):
        c = np.array([tl, tr, br, bl], float)
        m = c.mean(0)
        if foot == 'stand':
            x = (bl[0] + br[0]) / 2
            y = (bl[1] + br[1]) / 2
            solid(s, poly([(x - 5, y - 2), (x + 5, y - 2), (x + 6, -79), (x - 6, -79)]), DARK, 5)
            solid(s, ring(x + 1, -77.5, 19, 3.8), STEEL, 5)
            shade(s, [(x - 14, -75), (x, -74.6), (x + 6, -74.6), (x + 16, -75)], [(x - 14, -78), (x, -77), (x + 6, -77), (x + 16, -78)], 12, 1.6)
        else:  # 벽에서 나온 팔
            ink(s, f'M{m[0]:.1f} {m[1]:.1f}L{m[0] + 34:.1f} {m[1] + 6:.1f}L{m[0] + 60:.1f} {m[1] - 6:.1f}', 14, taper=(0, 0))
        side = [(-4.5, 1.5)]  # 화면 뒤로 보이는 옆 두께
        edge = m + (c - m) * 1.0
        for dx, dy in side:
            s.fill(u([edge[0] + (dx, dy), edge[0], edge[3], edge[3] + (dx, -dy)]), black=True, smooth=False)
        out = np.array([edge[0] + (-2.6, -2.6), edge[1] + (2.8, -2.8), edge[2] + (2.8, 4.2), edge[3] + (-2.6, 3.8)])
        s.fill(u(out), black=True, smooth=False)
        s.line(u(np.vstack([out, out[:1]])), 6, straight=True, press=0.3, wobble=0.9)
        white(s, f'M{out[3][0] + 6:.1f} {out[3][1] - 1.4:.1f}L{out[2][0] - 8:.1f} {out[2][1] - 1.4:.1f}', 1.8)
        white(s, f'M{out[0][0] + 5:.1f} {out[0][1] + 1.1:.1f}L{out[1][0] - 30:.1f} {out[0][1] + (out[1][1] - out[0][1]) * 0.7 + 1.1:.1f}', 1.5)
        s.fill(u(c), color=GLASS, smooth=False)
        # 붓결이 도는 화면
        s.tint(u(c), (52, 70, 116), smooth=False, dry=0.32)
        s.line(u(np.vstack([c, c[:1]])), 4, straight=True, press=0.3)


SCREENS = {
    'main': [(94, -152), (180, -160), (180, -99), (94, -101)],
    'side': [(192, -146), (272, -153), (272, -96), (192, -98)],
    'top': [(202, -213), (276, -221), (276, -172), (202, -168)],
}
screen('mon-main', (84, -168, 188, -70), *SCREENS['main'], 'stand', 11)
screen('mon-side', (182, -161, 280, -70), *SCREENS['side'], 'stand', 12)
screen('mon-top', (192, -229, 312, -158), *SCREENS['top'], 'arm', 13)


@prop('lamp', (52, -214, 112, -74), 9)
def _(s):
    """책상 뒤끝에 문 스탠드"""
    solid(s, 'M82 -86L94 -86L94 -79L82 -79Z', DARK, 5)
    ink(s, 'M88 -86L84 -140L92 -190', 11, taper=(0, 0))
    white(s, 'M87.400 -90L83.600 -138M84.600 -144L91 -184', 2)
    dots(s, 84, -140, 3.4)
    dots(s, 84, -140, 1.2, True)
    ink(s, 'M92 -190L78 -199', 11, taper=(0, 0))
    block(s, 'M81 -206L69 -204C62 -200 58 -193 57 -186L84 -190C87 -196 86 -202 81 -206Z', CLAY, 6)
    shade(s, [(62, -190), (70, -191), (78, -192), (83, -193)], [(66, -197), (72, -199), (78, -200), (83, -200)], 14, 1.8)
    block(s, 'M61 -186.600C63 -181 77 -182 79 -189.400Z', OCHRE, 4.4)


@prop('speaker', (284, -132, 324, -72), 10)
def _(s):
    solid(s, 'M290 -126L318 -128L319 -78L290 -78Z', DARK, 6)
    for y, r in ((-114, 5.4), (-95, 9.6)):
        solid(s, ring(304.5, y, r), STEEL, 5)
        block(s, ring(304.5, y, r * 0.5), None, 3.6, black=True)
    shade(s, [(292, -80), (292, -95), (292, -110), (292, -124)], [(297, -80), (296, -95), (296, -110), (297, -124)], 16, 1.6, white=True)


@prop('mug', (-9, -15, 15, 3))
def _(s):
    block(s, 'M-7 -12L7 -12L6 1L-6 1Z', CLAY, 5.5)
    ink(s, 'M7 -9.500C13.500 -10 13.500 -2 6.500 -2.500', 5)
    s.fill(u([(6.2 * np.cos(a), -12 + 1.5 * np.sin(a)) for a in np.linspace(0, 6.2, 20)]), black=True)
    dots(s, -1.5, -5.6, 1.4, True)
    dots(s, 1.5, -5.6, 1.4, True)


@prop('note', (-14, -6, 14, 4))
def _(s):
    block(s, 'M-12 2L-7 -4L11 -4L8 2Z', PAPER, 4)
    ink(s, 'M-7 -2.400L8 -2.400M-8.500 -0.400L5 -0.400', 1.8)


@prop('ball', (-6, -6, 6, 6))
def _(s):
    block(s, 'M-4 -2L-2 -4.500L1 -3.600L4 -3L4.400 1L2 4L-2 3.600L-4.600 1.600Z', PAPER, 3.6)
    ink(s, 'M-2 -2L0 0L3 -1M0 0L-1 2.500M-3 0.500L0 0', 1.7)


@prop('bin', (-16, -32, 16, 3))
def _(s):
    solid(s, 'M-13 -28L13 -28L10 0L-10 0Z', STEEL, 5.5)
    for x in (-8, -3, 3, 8):
        ink(s, f'M{x} -25L{x * 0.8:.1f} -2', 2.4)
    for y in (-18, -9):
        ink(s, f'M{-12 + (y + 28) * 0.1:.1f} {y}L{12 - (y + 28) * 0.1:.1f} {y}', 2.4)


@prop('bin-back', (-16, -44, 16, -24))
def _(s):
    """휴지통 안쪽과 넘치는 종이"""
    s.fill(u([(13 * np.cos(a), -28 + 2.4 * np.sin(a)) for a in np.linspace(0, 6.2, 20)]), black=True)
    block(s, 'M-9 -27L-10 -33L-5 -36L0 -33L-1 -27Z', PAPER, 4)
    block(s, 'M-1 -27L0 -34L6 -37L10 -32L8 -27Z', PAPER, 4)
    ink(s, 'M-7 -32L-4 -30M4 -33L6 -30', 1.8)


@prop('tower', (122, -52, 166, 3), 14)
def _(s):
    """책상 밑의 본체"""
    solid(s, 'M126 -48L162 -48L162 0L126 0Z', DARK, 6)
    block(s, ring(144, -20, 12), None, 4.4, black=True)
    s.line(u([(144 + 12 * np.cos(a), -20 + 12 * np.sin(a)) for a in np.linspace(0, 6.3, 30)]), 3, white=True, taper=(0, 0))
    white(s, 'M131 -41L150 -41M131 -37L144 -37', 2)
    shade(s, [(128, -4), (128, -18), (128, -32), (128, -46)], [(132, -4), (131, -18), (131, -32), (132, -46)], 14, 1.6, white=True)


@prop('blade', (-12, -12, 12, 12))
def _(s):
    for i in range(3):
        a = i * 2.094
        r = lambda d, w: (d * np.cos(a + w), d * np.sin(a + w))
        s.fill(u([r(2, 0), r(6, -0.5), r(10, -0.35), r(9.6, 0.25), r(5, 0.3)]), color=(120, 132, 170))


@prop('post', (-8, -8, 8, 8))
def _(s):
    block(s, 'M-6 -6L6 -6.500L6.500 5L-5 6Z', OCHRE, 3.6)
    ink(s, 'M-3 -2L3 -2.500M-3 1L2 0.700', 1.8)


@prop('check', (-13, -13, 13, 13))
def _(s):
    block(s, ring(0, 0, 10), SAGE, 5)
    ink(s, 'M-5 0L-1.500 4L5.500 -4.500', 8)


@prop('cross', (-13, -13, 13, 13))
def _(s):
    block(s, ring(0, 0, 10), CLAY, 5)
    ink(s, 'M-4 -4L4 4M4 -4L-4 4', 8)


def draw(name):
    box, pivot, seed, f = PROPS[name]
    s = Sheet(tuple(v * K for v in box), 1.0, seed)
    f(s)
    return s.layer()


def props(preview=None):
    done = {n: draw(n) for n in PROPS}
    at = {n: [round(b[i] - p[i % 2], 2) for i in range(4)] for n, (b, p, *_) in PROPS.items()}
    for n in SHARE:  # 이야기에서 쓰는 작은 물건도 같은 장에 옮겨 담습니다
        done[n] = pp.render(('sprite', n))[1]
        b, p = pp.SPRITES[n][:2]
        at[n] = [round(b[i] - p[i % 2], 2) for i in range(4)]
    im, spot = pp.pack(done, 2048)
    im = pp.bleed(im)
    H, W = im.shape[:2]
    data = {}
    for n, (x, y) in spot.items():
        h, w = done[n].shape[:2]
        data[n] = {'uv': [round(v, 5) for v in (x / W, y / H, w / W, h / H)], 'box': at[n], 'on': 1}
    print('desk', im.shape)
    if preview:
        cv2.imwrite(preview, over(im, (120, 100, 90)))
        return
    cv2.imwrite(str(ROOT / 'public/home/ink-desk.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 72])
    out = ROOT / 'src/components/room/atlas.json'
    out.write_text(json.dumps(data, separators=(',', ':')).replace('},"', '},\n"') + '\n')


def save(im, path, quality=50, alpha=45):
    """투명도까지 눌러 담아야 가볍습니다."""
    Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA)).save(ROOT / path, quality=quality, alpha_quality=alpha, method=6)


def over(im, bg):
    a = im[..., 3:].astype(np.float32) / 255
    return (np.array(bg, np.float32) * (1 - a) + im[..., :3] * a).astype(np.uint8)


# ── 방 ───────────────────────────────────────────────────────────────
class Room(Sheet):
    """먹선에 그늘과 빛을 얹는 한 겹. veil 이 양수면 그늘, 음수면 빛입니다."""

    def __init__(self, size=(2400, 1350), seed=21):
        super().__init__((0, 0, *size), 1.0, seed)
        self.veil = np.zeros((self.h, self.w), np.float32)

    def wash(self, pts, v, smooth=False, add=False):
        m = np.zeros_like(self.ink)
        self._poly(m, spline([*pts, pts[0]]) if smooth else np.array(pts, float), 255)
        a = m.astype(np.float32) / 255
        self.veil = self.veil + a * v if add else self.veil * (1 - a) + a * v

    def solid(self, pts, v, w=5, smooth=False):
        """뒤에 있던 선을 가리고 그늘을 칠한 뒤 둘레를 긋습니다."""
        o = spline([*pts, pts[0]]) if smooth else np.array(pts, float)
        self._poly(self.ink, o, 0)
        self.wash(pts, v, smooth)
        if w:
            q = np.vstack([o, o[:1]])
            if smooth:
                self.line(q, w, taper=(0.02, 0.03), press=0.35, wobble=1.0)
            else:
                for a, b in zip(q, q[1:]):
                    self.line([a, b], w, taper=(0.03, 0.05), press=0.35, wobble=1.0)

    def rect(self, x0, y0, x1, y1, v, w=5, skew=0, tilt=0):
        c = np.array([(x0, y0), (x1, y0 + skew), (x1, y1 + skew), (x0, y1)], float)
        if tilt:
            m, a = c.mean(0), np.deg2rad(tilt)
            c = m + (c - m) @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        self.solid(c, v, w)
        return c

    def stroke(self, pts, w=4, **kw):
        self.line(pts, w, **{'taper': (0.1, 0.15), 'press': 0.35, 'wobble': 1.0, **kw})

    def out(self):
        soft = lambda m, g: np.clip((cv2.GaussianBlur(m, (0, 0), 2.4) - 0.5 + self.edge * 0.12) * g + 0.5, 0, 1)
        a = soft(self.ink.astype(np.float32) / 255, 3.2) * (cv2.GaussianBlur(self.ink, (0, 0), 2.4) > 8)
        a *= 1 - np.clip((self.grain - np.quantile(self.grain[::7, ::7], 0.92)) * 2.2, 0, 1) * 0.6
        brush = np.clip(1 - np.clip(self.streak(24) * 1.5, -0.4, 1) * 0.36, 0, 1.2)  # 그늘에도 마른 붓결이 돕니다
        v = cv2.GaussianBlur(self.veil, (0, 0), 1.6) * brush
        lit = (v < 0)[..., None]
        v = np.abs(v).clip(0, 0.96)
        alpha = a + (1 - a) * v
        ink_, light = np.array(INK[::-1], np.float32) * 0.6, np.array(PAPER[::-1], np.float32)
        body = np.where(lit, light, ink_)
        rgb = (ink_ * a[..., None] + body * ((1 - a) * v)[..., None]) / np.maximum(alpha, 1e-3)[..., None]
        size = (self.w // self.ss, self.h // self.ss)
        im = np.dstack([rgb * alpha[..., None], alpha * 255])
        im = cv2.resize(im, size, interpolation=cv2.INTER_AREA)
        im[..., :3] /= np.maximum(im[..., 3:] / 255, 1e-3)
        return im.clip(0, 255).round().astype(np.uint8)


def books(s, x0, x1, y, tall, rng, lean=True):
    """선반 위의 책들"""
    x = x0
    while x < x1 - 14:
        w, h = rng.uniform(15, 34), tall * rng.uniform(0.62, 1)
        if x + w > x1:
            break
        if lean and rng.random() < 0.1 and x + w + 34 < x1:
            s.solid([(x + 26, y - h), (x + 26 + w * 0.9, y - h + 8), (x + w, y), (x, y)], rng.uniform(0.3, 0.62), 4)
            x += w + 28
            continue
        s.rect(x, y - h, x + w, y, rng.choice([0.2, 0.36, 0.52, 0.7, -0.14]), 4)
        for d in (0.16, 0.8):
            if rng.random() < 0.7:
                s.stroke([(x + 4, y - h * d), (x + w - 4, y - h * d)], 2.4)
        x += w + 1


def sheet(s, x, y, w, h, tilt, rng, v=-0.2, lines=5):
    """벽에 붙인 종이"""
    c = s.rect(x, y, x + w, y + h, v, 3.8, tilt=tilt)
    for i in range(lines):
        f = (i + 1) / (lines + 1)
        a, b = c[0] + (c[3] - c[0]) * f, c[1] + (c[2] - c[1]) * f
        s.stroke([a + (b - a) * 0.14, a + (b - a) * rng.uniform(0.5, 0.86)], 2.2)
    m = (c[0] + c[1]) / 2
    s.solid(m + np.array([(-13, -9), (13, -7), (12, 6), (-13, 5)]), -0.4, 0)


def room(preview=None):
    s = Room()
    r = np.random.default_rng(8)
    base = 1118  # 벽과 바닥이 만나는 높이
    # 벽돌. 표지에서 기대앉은 벽처럼 몇 장만 드문드문 보입니다.
    for _ in range(150):
        i, j = r.integers(0, 28), r.integers(1, 19)
        x, y = i * 92 + (j % 2) * 46, j * 56
        if y > base - 60 or r.random() < 0.3:
            continue
        w = r.uniform(30, 84)
        s.stroke([(x, y), (x + w, y + r.uniform(-2, 2))], 2.6)
        if r.random() < 0.6:
            s.stroke([(x, y), (x + r.uniform(-1, 1), y + r.uniform(24, 50))], 2.4)

    # 창문. 밤하늘이 들어오고, 천칭자리는 화면이 따로 얹습니다.
    s.rect(186, 96, 660, 650, 0.3, 7)
    s.rect(212, 122, 634, 622, 0.66, 6)
    for x, y, q in ((250, 160, 5), (300, 470, 4), (560, 170, 6), (600, 330, 4), (540, 420, 5), (246, 380, 4), (440, 150, 3), (590, 250, 3), (350, 430, 3), (480, 480, 4)):
        s.wash([(x + q * np.cos(a), y + q * np.sin(a)) for a in np.linspace(0, 6.2, 10)], -0.8)
    s.wash([(548 + 34 * np.cos(a), 238 + 34 * np.sin(a)) for a in np.linspace(0, 6.2, 26)], -0.86)
    s.wash([(562 + 30 * np.cos(a), 228 + 30 * np.sin(a)) for a in np.linspace(0, 6.2, 26)], 0.66)
    x = 214
    while x < 632:  # 건너편 지붕들
        w, h = r.uniform(34, 74), r.uniform(40, 116)
        x1 = min(632, x + w)
        s.wash([(x, 620 - h), (x1, 620 - h), (x1, 620), (x, 620)], 0.94)
        for yy in np.arange(620 - h + 14, 606, 20):
            for xx in np.arange(x + 9, x1 - 12, 17):
                if r.random() < 0.3:
                    s.wash([(xx, yy), (xx + 7, yy), (xx + 7, yy + 9), (xx, yy + 9)], -0.7)
        x = x1
    s.solid([(416, 122), (430, 122), (430, 622), (416, 622)], 0.34, 5)
    s.rect(212, 520, 634, 532, 0.34, 5)
    s.rect(160, 648, 690, 676, 0.24, 6)
    # 커튼
    fold = [(150, 78), (262, 78), (250, 250), (226, 420), (232, 560), (252, 720), (150, 724), (138, 420)]
    s.solid(fold, 0.42, 6, smooth=True)
    for k in range(5):
        x = 164 + k * 19
        s.stroke([(x, 92), (x - 4, 300), (x - 8 + k, 480), (x + k * 2, 708)], 4, taper=(0.1, 0.4))
    s.stroke([(110, 74), (716, 70)], 13, taper=(0, 0))
    for x in (110, 716):
        s.solid([(x + 13 * np.cos(a), 72 + 13 * np.sin(a)) for a in np.linspace(0, 6.2, 16)], 0.8, 4)

    # 벽에 붙인 것들
    sheet(s, 716, 460, 98, 128, -5, r)
    sheet(s, 836, 440, 116, 92, 4, r, lines=3)
    sheet(s, 846, 566, 86, 112, 3, r, -0.12)
    sheet(s, 720, 628, 92, 76, -3, r, lines=3)
    s.stroke([(764, 470), (890, 452), (886, 578), (766, 640)], 2.8, taper=(0, 0))
    # 머리 위 선반
    s.rect(1010, 330, 1352, 348, 0.55, 6)
    for x in (1050, 1306):
        s.stroke([(x, 348), (x, 384), (x + 1, 352)], 7, taper=(0, 0))
    books(s, 1022, 1196, 330, 122, r)
    s.solid([(1240 + 27 * np.cos(a), 303 + 27 * np.sin(a)) for a in np.linspace(0, 6.2, 30)], -0.3, 5)  # 야구공
    s.stroke([(1222, 284), (1231, 303), (1222, 322)], 2.6)
    s.stroke([(1258, 284), (1249, 303), (1258, 322)], 2.6)
    s.solid([(1284, 288), (1334, 288), (1327, 330), (1291, 330)], 0.5, 5)
    for a in np.linspace(-1.25, 1.25, 7):
        x, y = 1309 + 62 * np.sin(a), 290 - 66 * np.cos(a)
        s.stroke([(1309, 288), ((1309 + x) / 2 - 4, (288 + y) / 2 - 10), (x, y)], 9, taper=(0.05, 0.7))
    # 포스터와 시계
    c = s.rect(1398, 118, 1554, 300, 0.42, 6, tilt=2)
    s.wash([(1476 + 46 * np.cos(a), 206 + 46 * np.sin(a)) for a in np.linspace(0, 6.2, 30)], -0.5)
    s.stroke([(1398, 236), (1440, 214), (1510, 200), (1560, 170)], 5)
    s.stroke([(1420, 270), (1530, 274)], 4)
    ring_ = lambda q, n=40: [(1694 + q * np.cos(a), 214 + q * np.sin(a)) for a in np.linspace(0, 6.283, n)[:-1]]
    s.solid(ring_(66), 0.6, 6, smooth=True)
    s.solid(ring_(52), -0.24, 4, smooth=True)
    for a in np.linspace(0, 6.283, 13)[:-1]:
        s.stroke([(1694 + 46 * np.cos(a), 214 + 46 * np.sin(a)), (1694 + 39 * np.cos(a), 214 + 39 * np.sin(a))], 3.4, taper=(0, 0))
    s.stroke([(1694, 214), (1676, 188)], 6, taper=(0, 0.2))
    s.stroke([(1694, 214), (1722, 186)], 4.4, taper=(0, 0.2))
    # 오른쪽 책장
    s.rect(2318, 60, 2440, base, 0.62, 7)
    for y in (240, 420, 600, 790, 970):
        s.rect(2330, y, 2440, y + 12, 0.4, 5)
        books(s, 2336, 2440, y, 128, r)
    s.rect(1800, 96, 1946, 196, -0.16, 5, tilt=-3)
    sheet(s, 1812, 214, 88, 100, 5, r)
    # 벽을 타고 내려오는 전선
    s.stroke([(2306, 372), (2300, 520), (2312, 660), (2300, 880)], 6, taper=(0, 0))
    s.stroke([(2230, 470), (2262, 560), (2306, 610), (2310, 880)], 5, taper=(0, 0))

    # 바닥
    s.wash([(0, base), (2400, base), (2400, 1350), (0, 1350)], 0.4)
    s.rect(-20, base - 26, 2420, base, 0.24, 5)
    for i in range(-9, 26):
        x = 1200 + (i - 8) * 150
        s.stroke([(1200 + (x - 1200) * 0.86, base + 6), (1200 + (x - 1200) * 1.3, 1350)], 2.8)
    for _ in range(26):
        x, y = r.uniform(0, 2300), r.uniform(base + 24, 1330)
        s.stroke([(x, y), (x + r.uniform(40, 130), y + 2)], 2.2)
    rug = [(1236 + 470 * np.cos(a), 1222 + 62 * np.sin(a)) for a in np.linspace(0, 6.283, 60)[:-1]]
    s.solid(rug, 0.62, 6)
    s.line([(1236 + 436 * np.cos(a), 1222 + 52 * np.sin(a)) for a in np.linspace(0, 6.283, 80)], 3, taper=(0, 0))
    for a in np.linspace(0, 6.283, 90):
        x, y = 1236 + 470 * np.cos(a), 1222 + 62 * np.sin(a)
        s.stroke([(x, y), (x + 14 * np.cos(a), y + 7 * np.sin(a) + 3)], 3)
    # 바닥에 흩어진 종이와 상자
    for x, y, w, a in ((1010, 1282, 96, 6), (1500, 1300, 110, -8), (1660, 1262, 84, 12), (1330, 1312, 80, -3), (1930, 1296, 100, 5)):
        c = np.array([(x, y), (x + w, y - 8 + a), (x + w - 26, y + 24 + a), (x - 28, y + 28)], float)
        s.solid(c, -0.24, 4)
        for f in (0.3, 0.55, 0.78):
            p, q = c[0] + (c[3] - c[0]) * f, c[1] + (c[2] - c[1]) * f
            s.stroke([p + (q - p) * 0.14, p + (q - p) * 0.8], 2)
    for pts in ([(1700, 1190), (1610, 1244), (1480, 1236), (1400, 1262), (1290, 1330), (1180, 1356)], [(1830, 1196), (1880, 1250), (2010, 1240), (2130, 1286), (2410, 1270)]):
        s.stroke(pts, 7, taper=(0, 0))
    # 책 탑
    y = 1210
    for w, h, d, v in ((210, 34, 0, 0.6), (184, 28, 14, 0.3), (196, 32, -6, 0.5), (150, 24, 22, -0.14), (168, 30, 6, 0.66)):
        s.rect(2150 + d, y - h, 2150 + d + w, y, v, 5)
        s.stroke([(2160 + d, y - h * 0.32), (2150 + d + w - 12, y - h * 0.32)], 2.6)
        y -= h
    im = s.out()
    if preview:
        cv2.imwrite(preview, over(im, (142, 98, 86)))
    else:
        save(im, 'public/home/room.webp')


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else ''
    if what != 'room':
        props(*sys.argv[2:3])
    if what != 'props':
        room(*sys.argv[2:3])
