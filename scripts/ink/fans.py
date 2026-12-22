"""
이야기 속에서 이쪽을 바라보는 사람들과 등을 보이고 앉은 사람들. 연습장 너머로 몰려든 친구들, 객석에 앉은 사람들, 축제의 인파로 함께 씁니다.
쓰는 법: python3 scripts/ink/fans.py [미리보기.png]
- 결과는 public/about/toon/fans.webp 와 src/app/about/toon/fans.json (자리) 입니다. 화면은 set.ts 의 fan 으로 찍습니다.
- 얼굴(mood-*)과 든 팔(arm-*)은 따로 그려, 같은 사람이 웃고 놀라고 손을 듭니다.
- (0, 0)은 골반 가운데이고 정수리가 -150 근처입니다. 인형(puppet)과 같은 큰 머리, 같은 붓을 씁니다.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

from brush import OCHRE, PAPER, Sheet
from crowd import dot, poly, ring
from puppet import BLUE, CLAY, K, LAV, ROOT, SAGE, bleed, block, ink, pack, rake, svg, u

BITS = {}
BROWN, RUST, SAND = (120, 66, 38), (190, 106, 72), (196, 142, 82)


def bit(name, box=(-46, -158, 46, 70), scale=0.6, seed=4):
    def wrap(f):
        BITS[name] = (box, scale, seed, f)
        return f
    return wrap


# 오른팔은 몸에 붙이지 않고 비워 둡니다. 어깨에서 돌아가는 팔(arm-*)을 늘 겹쳐 놓아, 내리고 있다가 그대로 손을 들 수 있습니다.
BODY = 'M-32 72C-34 20 -34 -36 -29 -55C-25 -68 -13 -73 0 -73C11 -73 20 -70 24 -61C27 -40 25 20 26 72Z'


def body(s, tone, stripes=False):
    block(s, BODY, tone, 6.2, dry=0.06)
    if stripes:
        for y in range(-62, 72, 13):
            a, b = (31.5, 24) if y > -45 else (29.5, 24) if y > -55 else (24, 20)
            ink(s, f'M{-a} {y}C{-a / 2} {y + 4} {b / 2} {y + 4} {b} {y}', 15, taper=(0, 0))
    ink(s, 'M-21 -44C-22 -22 -21.500 20 -21 70', 3.6, taper=(0.3, 0.05))
    rake(s, [(-31, 60), (-32.500, 0), (-28, -50)], [(-24, 60), (-25, 0), (-24, -44)], 26, 1.9, trim=0.6, jitter=2)


def neck(s):
    block(s, 'M-8.500 -92L8.500 -92L10 -70C5 -66 -5 -66 -10 -70Z', PAPER, 5)


def collar(s, tone):
    block(s, 'M-13 -75C-7 -67 7 -67 13 -75L15 -69C7 -60 -7 -60 -15 -69Z', tone, 4.6)


def skull(s):
    for a in (-1, 1):
        block(s, ring(a * 24.5, -103, 4.4, 6), PAPER, 5)
        ink(s, f'M{a * 24} -106C{a * 26.6} -105 {a * 26} -101 {a * 24} -100', 2.4)
    block(s, 'M-25 -108C-26 -92 -15 -79 0 -78C15 -79 26 -92 25 -108C25 -126 14 -137 0 -137C-14 -137 -25 -126 -25 -108Z', PAPER, 6)


def hairy(s, d, tone, lines=()):
    block(s, d, tone, 6, black=tone is None)
    for a, b, n in lines:
        rake(s, a, b, n, 2.1, trim=0.55, jitter=1.8, white=tone is None)


def front(name, seed, tone, hair, before=None, neckline=None, stripes=False):
    @bit(name, seed=seed)
    def _(s):
        if before:
            before(s)
        body(s, tone, stripes)
        neck(s)
        collar(s, neckline or tone)
        skull(s)
        hair(s)


def short(s):
    hairy(s, 'M-27 -101C-33 -128 -19 -149 2 -149C25 -148 33 -126 27 -101C25 -108 24 -114 21 -119C12 -117 2 -120 -7 -127C-11 -121 -19 -117 -23 -115C-25 -110 -26 -106 -27 -101Z', BROWN,
          [([(-24, -118), (-19, -136), (-4, -145)], [(-15, -121), (-9, -130), (0, -134)], 20), ([(24, -118), (20, -134), (4, -146)], [(14, -121), (10, -131), (2, -134)], 18)])


def bob(s):
    hairy(s, 'M-28 -84C-36 -112 -30 -149 0 -150C30 -149 36 -112 28 -84C24 -84 21 -86 20 -90C23 -102 23 -112 20 -118C8 -113 -8 -113 -20 -118C-23 -112 -23 -102 -20 -90C-21 -86 -24 -84 -28 -84Z', None,
          [([(-26, -98), (-24, -128), (-6, -146)], [(-20, -112), (-14, -126), (-2, -134)], 17), ([(24, -124), (16, -140), (4, -146)], [(14, -122), (10, -131), (3, -136)], 13)])


def curl(s):
    hairy(s, 'M-26 -99C-35 -101 -37 -113 -30 -118C-37 -128 -27 -140 -20 -138C-19 -150 -4 -153 1 -147C8 -154 22 -149 22 -140C32 -141 37 -128 30 -120C38 -113 34 -101 26 -99C26 -108 23 -115 17 -118C10 -115 4 -117 0 -120C-6 -115 -14 -115 -19 -118C-23 -113 -26 -107 -26 -99Z', RUST)
    for x, y in ((-26, -112), (-23, -128), (-11, -141), (3, -138), (15, -140), (25, -127), (27, -111), (-10, -127), (8, -127)):
        ink(s, f'M{x - 4} {y + 1}C{x - 4} {y - 5} {x + 4} {y - 5} {x + 3} {y + 1}C{x + 2} {y + 4} {x - 1} {y + 3} {x - 1} {y}', 3)


def long_back(s):
    hairy(s, 'M-31 -52C-38 -92 -32 -148 0 -149C32 -148 38 -92 31 -52C20 -46 -20 -46 -31 -52Z', SAND, [([(-31, -62), (-33, -90), (-29, -114)], [(-22, -58), (-24, -88), (-24, -108)], 15), ([(31, -62), (33, -90), (29, -114)], [(22, -58), (24, -88), (24, -108)], 15)])


def long(s):
    hairy(s, 'M-27 -92C-34 -124 -22 -150 0 -150C22 -150 34 -124 27 -92C26 -108 20 -121 3 -131C-6 -121 -24 -116 -27 -92Z', SAND,
          [([(-26, -108), (-20, -134), (-1, -147)], [(-21, -112), (-12, -127), (1, -134)], 18), ([(26, -108), (21, -134), (3, -147)], [(21, -114), (13, -128), (3, -134)], 18)])


def crop(s):
    hairy(s, 'M-26 -104C-32 -122 -26 -140 -14 -146C-10 -143 -6 -147 -2 -149C2 -145 8 -148 13 -147C27 -141 32 -121 26 -104C24 -110 22 -115 19 -119L12 -123L6 -118L0 -124L-7 -118L-13 -123L-19 -118C-22 -115 -24 -110 -26 -104Z', None,
          [([(-23, -122), (-14, -138), (0, -144)], [(-14, -124), (-7, -132), (1, -134)], 16), ([(23, -122), (17, -138), (6, -145)], [(14, -124), (11, -132), (5, -135)], 14)])


def glasses(s):
    crop(s)
    for a in (-1, 1):
        ink(s, ring(a * 9.6, -104, 7.6, 7.4), 3.6, taper=(0, 0))
    ink(s, 'M-2 -105C-1 -106.500 1 -106.500 2 -105', 3.4, taper=(0, 0))


def tails(s):
    for a in (-1, 1):
        hairy(s, poly([(a * 25, -124), (a * 34, -128), (a * 43, -118), (a * 43, -98), (a * 37, -84), (a * 33, -96), (a * 28, -108)]), None, [([(a * 38, -122), (a * 39, -106), (a * 37, -92)], [(a * 31, -120), (a * 33, -106), (a * 35, -94)], 9)])


def fringe(s):
    hairy(s, 'M-27 -102C-32 -130 -20 -149 0 -149C20 -149 32 -130 27 -102C25 -110 23 -115 20 -119C8 -114 -8 -114 -20 -119C-23 -115 -25 -110 -27 -102Z', None,
          [([(-24, -122), (-18, -138), (-2, -146)], [(-14, -121), (-10, -131), (-1, -136)], 16), ([(24, -122), (18, -138), (2, -146)], [(14, -121), (10, -131), (2, -136)], 14)])
    for a in (-1, 1):
        block(s, ring(a * 27.5, -123, 4, 4), CLAY, 4.4)


front('fan-0', 21, SAGE, short)
front('fan-1', 22, OCHRE, bob)
front('fan-2', 23, LAV, curl)
front('fan-3', 24, BLUE, long, long_back)
front('fan-4', 25, CLAY, glasses)
front('fan-5', 26, None, fringe, tails, stripes=True)


# ── 표정. 얼굴 위에 겹쳐 놓습니다 ──
FACE = (-27, -124, 27, -76)


def cheeks(s):
    for a in (-1, 1):
        for i in range(4):
            x = a * 16.5 + (i - 1.5) * 2.3
            s.fill(u([(x - 1.1, -91.4), (x - 0.3, -91.2), (x + 1.3, -95.4), (x + 0.6, -95.6)]), color=(214, 126, 108))


def brows(s, y, tilt=0.0):
    for a in (-1, 1):
        ink(s, f'M{a * 6} {y - tilt}C{a * 9} {y - 1.6} {a * 12} {y - 1.4} {a * 14} {y + tilt}', 3.2)


@bit('mood-look', FACE, 0.8, 31)
def _(s):
    cheeks(s)
    brows(s, -113)
    for a in (-1, 1):
        dot(s, a * 9.6, -103.5, 1.9, 3.1)
    ink(s, 'M-1 -98.500C0.500 -97 1.500 -97.500 2 -98.500', 2.8)
    ink(s, 'M-5 -91C-2 -88.300 2 -88.300 5 -91', 3.6)


@bit('mood-laugh', FACE, 0.8, 32)
def _(s):
    cheeks(s)
    brows(s, -115)
    for a in (-1, 1):
        ink(s, f'M{a * 9.6 - 4.6} -101.500C{a * 9.6 - 2.5} -106.500 {a * 9.6 + 2.5} -106.500 {a * 9.6 + 4.6} -101.500', 4.4)
    block(s, 'M-7.500 -94C-3 -92.600 3 -92.600 7.500 -94C7.500 -86.500 3.500 -83 0 -83C-3.500 -83 -7.500 -86.500 -7.500 -94Z', None, black=True)
    s.tint(u([(-4, -85.6), (0, -87.6), (4, -85.6), (2, -83.8), (-2, -83.8)]), CLAY, dry=0.05)


@bit('mood-wow', FACE, 0.8, 33)
def _(s):
    cheeks(s)
    brows(s, -116.5)
    for a in (-1, 1):
        dot(s, a * 9.6, -104, 2.3, 3.7)
    block(s, ring(0, -89.5, 3.2, 4), None, black=True)


@bit('mood-calm', FACE, 0.8, 34)
def _(s):
    brows(s, -112.5)
    for a in (-1, 1):
        dot(s, a * 9.6, -103, 1.8, 2.8)
    ink(s, 'M-3.600 -89.600L3.600 -89.800', 3.4)


# ── 뒷모습 ──
def behind(name, seed, tone, hair, over=None):
    @bit(name, seed=seed)
    def _(s):
        body(s, tone)
        neck(s)
        collar(s, tone)
        for a in (-1, 1):
            block(s, ring(a * 24.5, -103, 4.2, 6), PAPER, 5)
        hair(s)
        if over:
            over(s)


def cap(low):
    return f'M-25 {low}C-34 -122 -24 -150 0 -150C24 -150 34 -122 25 {low}C16 {low + 7} -16 {low + 7} -25 {low}Z'


def comb(s, low, white):
    for a in (-1, 1):
        rake(s, [(a * 24, low - 2), (a * 26, -118), (a * 10, -145)], [(a * 6, low + 3), (a * 7, -114), (a * 2, -134)], 21, 2.1, trim=0.6, jitter=2, white=white)


def b_short(s):
    block(s, cap(-89), BROWN, 6)
    comb(s, -89, False)


def b_bob(s):
    block(s, cap(-83), None, black=True)
    comb(s, -83, True)


def b_curl(s):
    d = 'M-24 -88C-36 -90 -38 -104 -31 -110C-39 -119 -33 -132 -25 -132C-25 -145 -12 -151 -5 -146C1 -154 16 -151 18 -143C29 -143 35 -130 30 -121C39 -113 36 -96 25 -92C18 -82 -16 -80 -24 -88Z'
    block(s, d, RUST, 6)
    for x, y in ((-26, -100), (-24, -118), (-14, -135), (2, -140), (16, -132), (26, -117), (24, -100), (-10, -118), (8, -120), (0, -102), (-14, -96), (13, -98)):
        ink(s, f'M{x - 4} {y + 1}C{x - 4} {y - 5} {x + 4} {y - 5} {x + 3} {y + 1}C{x + 2} {y + 4} {x - 1} {y + 3} {x - 1} {y}', 3)


def b_tail(s):
    block(s, cap(-88), SAND, 6)
    comb(s, -88, False)
    block(s, 'M-7 -118C-15 -102 -13 -72 -3 -50C8 -66 14 -98 7 -118Z', SAND, 6)
    rake(s, [(-9, -108), (-8, -84), (-3, -58)], [(8, -108), (8, -86), (0, -60)], 11, 2.1, trim=0.6, jitter=1.6)
    block(s, 'M-8 -121L8 -121L7 -114L-7 -114Z', CLAY, 4.6)


behind('back-0', 41, SAGE, b_short)
behind('back-1', 42, OCHRE, b_bob)
behind('back-2', 43, LAV, b_curl)
behind('back-3', 44, BLUE, b_tail)


# ── 오른팔. (0, 0)이 어깨 관절이고 위로 뻗어 있습니다. 어깨 쪽은 둘레선 없이 둥글게 끝나 몸의 옷과 이어집니다 ──
SLEEVE = 'M-8.500 2C-9.500 -14 -7.500 -27 -4 -38C-3 -45 -2 -51 -1.500 -57L11 -56.500C11.500 -46 11.500 -38 10 -30C8.500 -18 9 -8 8.500 2C6.500 11 -6.500 11 -8.500 2Z'


def arm(s, tone, stripes=False):
    p = svg(SLEEVE, u)
    s.fill(p, smooth=False)
    if tone:
        s.tint(p, tone, smooth=False, dry=0.05)
    if stripes:
        for y in range(-50, 6, 11):
            a, b = np.interp(y, [-57, -38, -14, 2], [-1.5, -4, -8.6, -8]), np.interp(y, [-57, -30, -8, 2], [11, 10, 8.8, 8])
            ink(s, f'M{a:.1f} {y}L{b:.1f} {y + 1}', 13, taper=(0, 0))
    ink(s, 'M-8.600 -6C-9 -18 -7 -28 -4 -38C-3 -45 -2 -51 -1.500 -57L11 -56.500C11.500 -46 11.500 -38 10 -30C8.800 -22 8.800 -14 8.700 -7', 5.6, taper=(0.14, 0.14))
    rake(s, [(-7, -8), (-6, -26), (-1, -48)], [(0, -8), (0, -26), (3, -48)], 15, 1.9, trim=0.6, jitter=1.6)
    ink(s, 'M-2.500 -50.500L11.300 -50', 3, taper=(0.05, 0.05))
    ink(s, 'M9.500 -29C6 -28 4 -29 2 -31', 2.8, taper=(0.1, 0.7))
    block(s, 'M-1 -57C-4 -61 -7 -66 -5.500 -68C-3 -69.500 0 -66 2 -64C1 -72 1.500 -80 4.500 -80C7 -80 7.200 -73 7.500 -70C8.500 -77 10.500 -80.500 12.800 -79.500C15 -78.500 13.500 -70 13 -66C15 -69.500 17.500 -71 18.700 -69.500C19.500 -66 15 -59 11 -56.500Z', PAPER, 5)


for i, tone in enumerate((SAGE, OCHRE, LAV, BLUE, CLAY, None)):
    BITS[f'arm-{i}'] = ((-16, -88, 24, 14), 0.7, 51 + i, lambda s, tone=tone: arm(s, tone, tone is None))


@bit('lit-phone', (-16, -20, 16, 20), 0.8, 57)
def _(s):
    """쳐든 휴대폰. 화면이 하얗게 켜져 있습니다."""
    block(s, 'M-12 -17C-8 -18.500 8 -18.500 12 -17C13 -6 13 8 12 17C8 18.500 -8 18.500 -12 17C-13 8 -13 -6 -12 -17Z', (44, 48, 66), 6)
    block(s, 'M-8.500 -13L8.500 -13L8.500 13L-8.500 13Z', PAPER, 3.4)


@bit('showing', (-120, -66, 120, 70), 0.62, 61)
def _(s):
    """내가 들어 보이는 연습장. 뒤표지와, 양옆을 쥔 두 손과 줄무늬 소매만 보입니다."""
    for a in (-1, 1):
        d = [(a * 66, 74), (a * 74, 30), (a * 92, 26), (a * 118, 74)]
        block(s, poly(d), None, 6.5)
        for q in (0.12, 0.42, 0.72):
            ink(s, f'M{a * (72 - 6 * q)} {30 + 44 * q}L{a * (95 + 22 * q)} {30 + 44 * q}', 17, taper=(0, 0))
    block(s, 'M-80 -48C-40 -52 40 -52 80 -48C83 -10 83 30 80 70L-80 70C-83 30 -83 -10 -80 -48Z', (226, 200, 150), 7.5, dry=0.05)
    rake(s, [(-78, 66), (-79, 10), (-77, -40)], [(-52, 66), (-54, 14), (-56, -36)], 40, 2.2, trim=0.7, jitter=3)
    rake(s, [(56, 66), (58, 20), (60, -20)], [(77, 66), (79, 12), (78, -30)], 30, 2.0, trim=0.7, jitter=3)
    for x in range(-68, 73, 15):
        block(s, ring(x, -40, 2.6, 2.6), None, black=True)
        ink(s, f'M{x} -40C{x - 5} -48 {x - 3} -59 {x + 1} -58C{x + 4} -57 {x + 3} -50 {x + 2} -46', 4.2)
    for a in (-1, 1):
        for i, y in enumerate((-6, 6, 18)):
            block(s, poly([(a * 90, y - 6), (a * 74, y - 6.4), (a * 65, y - 4.6), (a * 62, y), (a * 65, y + 4.6), (a * 74, y + 6), (a * 90, y + 6)]), PAPER, 5.6)
        block(s, poly([(a * 88, -14), (a * 96, -6), (a * 98, 12), (a * 94, 30), (a * 76, 34), (a * 74, 24), (a * 84, 14), (a * 84, -8)]), PAPER, 5.6)


def render(name):
    box, scale, seed, f = BITS[name]
    s = Sheet(tuple(v * K for v in box), scale, seed)
    f(s)
    return name, s.layer()


def main():
    with ProcessPoolExecutor() as pool:
        done = dict(pool.map(render, BITS))
    im, spot = pack(done, 2000)
    im = bleed(im)
    out = ROOT / 'public/about/toon/fans.webp'
    cv2.imwrite(str(out), im, [cv2.IMWRITE_WEBP_QUALITY, 74])
    data = {n: [*spot[n], done[n].shape[1], done[n].shape[0], *BITS[n][0]] for n in BITS}
    (ROOT / 'src/app/about/toon/fans.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print(im.shape, out.stat().st_size // 1024, 'KB')
    if len(sys.argv) > 1:
        a = im[..., 3:].astype(np.float32) / 255
        cv2.imwrite(sys.argv[1], (np.full(im.shape[:2] + (3,), (110, 170, 214), np.float32) * (1 - a) + im[..., :3] * a).astype(np.uint8))


if __name__ == '__main__':
    main()
