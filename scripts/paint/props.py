"""
첫 화면의 침실에서 내가 손에 쥐는 물건들. 기타, 펼친 책, 팝콘, 고양이 낚싯대, 그리고 떠오르는 음표와 작은 코드 조각입니다.
소개 표지의 인형을 그린 붓(scripts/ink)과 선 굵기를 그대로 써서 사람과 한 그림으로 보입니다. 머그잔과 노트북, 손은 표지의 조각을 그대로 가져다 씁니다.
쓰는 법: python3 scripts/paint/props.py [미리보기.png]
  public/home/room-props.webp 와 src/components/room/atlas.json 을 만듭니다.
좌표는 표지와 같은 낙서 칸입니다. 조각마다 (0, 0)이 돌아가는 축이고, 방의 빛은 화면(painter.ts 의 lit)이 입힙니다.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/ink'))
from brush import OCHRE, PAPER, Sheet, svg  # noqa: E402
from puppet import CLAY, OAT, SAGE, bleed, block, ink, u  # noqa: E402

PX = 4.6  # 한 칸을 몇 픽셀로 남길지
PIECES = {}


def piece(name, box, seed=5):
    def wrap(f):
        PIECES[name] = (box, seed, f)
        return f
    return wrap


SPRUCE, ROSE = (222, 164, 98), (116, 72, 52)


@piece('guitar', (-29, -21, 82, 21), 12)
def _(s):
    """통기타의 앞면. (0, 0)은 울림구멍이고 목이 오른쪽으로 뻗습니다."""
    body = 'M-26 0C-26 -11 -20 -18 -11 -17.500C-5 -17 -3 -13 2 -12.600C7 -12.400 9 -14 13 -13.500C20 -12.500 23 -7 23 0C23 7 20 12.500 13 13.500C9 14 7 12.400 2 12.600C-3 13 -5 17 -11 17.500C-20 18 -26 11 -26 0Z'
    block(s, body, SPRUCE, 7, shift=(0, 0), dry=0.05)
    s.hatch(u([(-24, -7), (-8, -8), (8, -6), (21, -5)]), u([(-24, 9), (-8, 14), (8, 11), (20, 9)]), 22, 1.5, trim=0.7, jitter=2)
    ink(s, 'M-23.500 -1C-23 -10 -18 -15.500 -11 -15.200', 2.4, press=0.5)
    block(s, 'M4 5C8 6 11 9 9 11C6 12 0 11 -2 9C-1 6 1 5 4 5Z', ROSE, 3)
    o = lambda r: u([(4 + r * np.cos(a), r * np.sin(a)) for a in np.linspace(0, 6.3, 36)])
    s.fill(o(6.2), color=ROSE)
    s.line(o(6.2), 4, taper=(0, 0))
    s.fill(o(4.8), black=True)
    block(s, 'M-17 -6L-13.500 -6L-13.500 6L-17 6Z', ROSE, 4)
    block(s, 'M10 -2.500L62 -2L62 2L10 2.500Z', ROSE, 5)
    for x in (18, 25, 31.5, 37.5, 43, 48, 52.6, 57):
        ink(s, f'M{x} -2L{x} 2', 1.9, taper=(0, 0))
    block(s, 'M62 -2.600L77 -4.400L78 0L77 4.400L62 2.600Z', ROSE, 5)
    for x in (66, 70, 74):
        for y in (-1, 1):
            q = u([(x + 1.3 * np.cos(a), y * 6 + 1.2 * np.sin(a)) for a in np.linspace(0, 6.3, 12)])
            ink(s, f'M{x} {y * 3.4}L{x} {y * 5.4}', 2.4, taper=(0, 0))
            s.fill(q, color=OAT)
            s.line(q, 2.6, taper=(0, 0))
    for y in (-1.3, -0.45, 0.45, 1.3):
        s.line(u([(-15, y * 1.5), (62, y)]), 0.9, white=True, taper=(0, 0), press=0.05, wobble=0.1)


@piece('popcorn', (-14, -20, 14, 5), 14)
def _(s):
    """팝콘 그릇. (0, 0)은 바닥입니다."""
    r = s.rng
    for x, y in ((-7.5, -11), (-3.5, -12.5), (1, -13.5), (5.5, -12), (8, -10.500), (-5.500, -14.5), (-1, -16), (4, -15.5), (0, -11), (-9, -9.500)):
        a0 = r.uniform(0, 6)
        q = u([(x + (2.6 + 0.6 * np.sin(3 * a + a0)) * np.cos(a), y + (2.3 + 0.5 * np.sin(3 * a + a0)) * np.sin(a)) for a in np.linspace(0, 6.3, 22)])
        s.fill(q)
        s.tint(q, (250, 232, 188), smooth=False)
        s.line(q, 3, taper=(0, 0))
    block(s, 'M-11 -9.500C-5 -7.500 5 -7.500 11 -9.500C10.500 -4 8 1 4 2C1 2.600 -1 2.600 -4 2C-8 1 -10.500 -4 -11 -9.500Z', CLAY, 6)
    ink(s, 'M-9.600 -5C-4 -3 4 -3 9.600 -5', 2.6)


@piece('kernel', (-4, -4, 4, 4), 15)
def _(s):
    """손끝의 팝콘 한 알"""
    q = u([((2.4 + 0.6 * np.sin(3 * a)) * np.cos(a), (2.2 + 0.5 * np.sin(3 * a)) * np.sin(a)) for a in np.linspace(0, 6.3, 22)])
    s.fill(q)
    s.tint(q, (250, 232, 188), smooth=False)
    s.line(q, 3, taper=(0, 0))


PLUM = (128, 104, 168)


@piece('jacket', (0, -34, 26, 0), 35)
def _(s):
    """책 표지. 가로(0..26)가 책등에서 펼치는 쪽, 세로(-34..0)가 책의 키입니다. home.ts 가 비스듬히 눕히고 둘레선을 긋습니다."""
    block(s, 'M-2 2L28 2L28 -36L-2 -36Z', PLUM, 0, dry=0.05)
    s.hatch(u([(2, -33), (9, -33.5), (17, -33), (25, -33.5)]), u([(1, -1), (8, -1.5), (16, -1), (24, -1.5)]), 15, 1.5, trim=0.7, jitter=2)
    ink(s, 'M4.200 0L4 -34', 2.6, taper=(0, 0))
    q = u([(9, -28), (22, -28), (22, -19), (9, -19)])
    s.fill(q, color=OAT)
    s.line(u([(9, -28), (22, -28), (22, -19), (9, -19), (9, -28)]), 2.6, taper=(0, 0))
    ink(s, 'M11.500 -25L19.500 -25.300M11.500 -22L16.500 -22.200', 2.6)


@piece('leaf', (0, -34, 26, 0), 36)
def _(s):
    """책장 한 장. 표지와 같은 칸을 쓰고 글줄이 있습니다."""
    block(s, 'M-2 2L28 2L28 -36L-2 -36Z', PAPER, 0)
    for i in range(8):
        y = -30 + i * 3.5
        ink(s, f'M4.500 {y}C10 {y - 0.4} 16 {y + 0.3} {(21.5, 22, 20, 22, 14, 21.5, 22, 17)[i]} {y}', 2.2, press=0.5)


@piece('hand-hold', (-4, -13, 27, 11), 38)
def _(s):
    """책 표지를 바깥에서 받친 손. 손가락 넷을 가지런히 폈습니다."""
    block(s, 'M-1.500 -4.800C2 -6.800 5.500 -8.600 9.500 -9C13 -9.600 16 -10 18.600 -10C21.600 -9.800 21.600 -6.400 18.800 -6C21 -6.400 23.600 -5.400 23.400 -3.400C23.200 -1.800 21.800 -1.600 20.400 -1.700C22.400 -1.400 23.200 0.200 22.400 1.500C21.600 2.700 20 2.400 18.600 2.200C20 2.900 20.200 4.700 18.900 5.500C17.400 6.300 14.500 5.700 12 5.500C7 5.900 2.500 5.700 -1.500 4.600Z', None, 5)
    ink(s, 'M18.800 -6C16.500 -5.700 14.500 -5.400 12.600 -4.800M20.400 -1.700C17.500 -1.900 15 -1.700 12.800 -1.300M18.600 2.200C16.300 1.800 14.300 1.800 12.400 2.100', 3)


@piece('hand-pinch', (-4, -13, 23, 9), 39)
def _(s):
    """책장 끝을 엄지와 검지로 집은 손. 집은 자리가 (18, -4)입니다."""
    block(s, 'M7 -6C10 -4 14 -2.600 17.600 -2.400C19.400 -2.600 19.300 -4.600 17.600 -4.900C14 -5.600 11 -7 9 -8.600Z', None, 4.4)
    block(s, 'M-1.500 -4.800C1.500 -7 5 -9.800 9 -10C13 -10 16.800 -7.600 18.900 -4.800C19.700 -3.300 18.200 -2 16.800 -2.900C14.600 -4.600 12.600 -5.600 10.800 -5.600C13.400 -4.900 14.600 -3 13.600 -1.400C14.300 0.400 13.200 2 11.600 2.200C11.400 4.200 9.600 5.200 7.600 4.900C4.500 5.400 1.500 5.200 -1.500 4.600Z', None, 5)
    ink(s, 'M13.600 -1.400C12.500 -0.700 11 -0.700 9.800 -1.200M11.600 2.200C10.600 2.500 9.400 2.300 8.500 1.800', 2.8)


@piece('hand-cup', (-5, -11, 20, 11), 41)
def _(s):
    """기타 목을 뒤에서 받친 손바닥. 손가락 넷은 home.ts 가 목 앞에 따로 그립니다."""
    block(s, 'M-1.500 -4.800C2 -6.500 5 -8.400 9 -8.600C13 -8.800 16.500 -7.600 17 -3.500C17.300 0.500 17 5 14 7.600C10 8.800 3.500 6.800 -1.500 4.600Z', None, 5)


@piece('hand-wand', (-4, -17, 23, 11), 43)
def _(s):
    """가는 막대를 감아쥔 손. 막대는 손 뒤에 놓여, 엄지와 검지 사이로 나와 새끼손가락 아래로 조금 빠집니다(person.ts 의 hold)."""
    block(s, 'M4.500 -7C6.500 -10 9.500 -13.200 12 -14.200C14.400 -14.600 15 -12.300 13.300 -10.700C11.800 -9.200 10.600 -7.600 9.600 -5.600Z', None, 4.4)
    block(s, 'M-1.500 -4.800C2 -6.800 6 -8.600 10 -8.900C13.500 -9.300 17.300 -8.900 18.900 -7C20 -5.300 19.300 -3.600 18 -3C19.400 -1.900 19 0.300 17.200 1C18 2.400 17 4.300 15 4.600C15.200 6.500 13.300 7.900 11.100 7.500C7 7.300 2.500 5.900 -1.500 4.600Z', None, 5)
    ink(s, 'M18 -3C16 -3.700 13.800 -4 11.800 -3.700M17.200 1C15.200 0.300 13 -0.100 11 0.300M15 4.600C13.200 3.900 11.300 3.600 9.600 3.900', 3)


@piece('hand-pick', (-4, -13, 27, 9), 42)
def _(s):
    """피크를 쥔 손"""
    block(s, 'M15.500 -5.500L22.500 -4.200C23.500 -3 20.500 1 18.500 1.600C16.800 1 15 -3.500 15.500 -5.500Z', OCHRE, 3.6)
    block(s, 'M-1.500 -4.800C1.500 -7 5 -9.800 9 -10C13 -10 16.800 -7.600 18.900 -4.800C19.700 -3.300 18.200 -2 16.800 -2.900C14.600 -4.600 12.600 -5.600 10.800 -5.600C13.400 -4.900 14.600 -3 13.600 -1.400C14.300 0.400 13.200 2 11.600 2.200C11.400 4.200 9.600 5.200 7.600 4.900C4.500 5.400 1.500 5.200 -1.500 4.600Z', None, 5)
    ink(s, 'M13.600 -1.400C12.500 -0.700 11 -0.700 9.800 -1.200M11.600 2.200C10.600 2.500 9.400 2.300 8.500 1.800', 2.8)


@piece('thumb', (-5, -9, 6, 6), 40)
def _(s):
    """책장을 누른 먼 손의 엄지"""
    p = svg('M-2.800 4.500C-3.600 1 -3 -5 -0.400 -7C2.200 -7.800 3.400 -4.600 3.200 -1C3.100 1.500 3 3 3 4.500Z', u)
    s.fill(p, smooth=False)
    ink(s, 'M-2.800 4.500C-3.600 1 -3 -5 -0.400 -7C2.200 -7.800 3.400 -4.600 3.200 -1C3.100 1.500 3 3 3 4.500', 4.4)


@piece('feather', (-6, -8, 22, 8), 37)
def _(s):
    """낚싯대 끝의 깃털. (0, 0)에 줄을 묶습니다."""
    for d, c in (('M0 0C5 -7 13 -7 19 -4C14 0 6 2 0 0Z', (232, 146, 170)), ('M0 0C5 5 12 7 18 4C13 0 6 -2 0 0Z', (150, 196, 232))):
        block(s, d, c, 4.4)
        ink(s, 'M0 0C6 -1 12 -2 16 -2' if 'C5 -7' in d else 'M0 0C6 1.500 11 3 15 3', 2)
    o = u([(1.8 * np.cos(a), 1.8 * np.sin(a)) for a in np.linspace(0, 6.3, 12)])
    s.fill(o, color=OCHRE)
    s.line(o, 3, taper=(0, 0))


@piece('note', (-6, -10, 8, 5), 38)
def _(s):
    """떠오르는 음표. 색은 화면이 입힙니다."""
    s.fill(u([(-1.6 + 3 * np.cos(a), 1.6 + 2.2 * np.sin(a)) for a in np.linspace(0, 6.3, 18)]))
    for d in ('M1.200 1.600L1.200 -8', 'M1.200 -8C2.200 -5 5.400 -5 5 -1.500'):
        o = s.ribbon(svg(d, u), 7, taper=(0, 0.3), wobble=0.3)
        s.fill(o, smooth=False)


# ── 코드를 치는 동안 노트북에서 떠오르는 조각. 색은 화면이 입힙니다 ──
for name, d, w in (
    ('bit-brace', 'M-2.500 -5C-5 -5 -3.500 -1 -6 0C-3.500 1 -5 5 -2.500 5|M2.500 -5C5 -5 3.500 -1 6 0C3.500 1 5 5 2.500 5', 7),
    ('bit-tag', 'M-4 -4L-8 0L-4 4|M4 -4L8 0L4 4|M1.500 -5L-1.500 5', 8.5),
    ('bit-paren', 'M-2 -5C-5 -2 -5 2 -2 5|M2 -5C5 -2 5 2 2 5', 6),
    ('bit-arrow', 'M-6 -1.500L-0.500 -1.500|M-6 1.500L-0.500 1.500|M1.500 -4L6 0L1.500 4', 7),
    ('bit-semi', 'M0 -2.500L0.200 -2|M0.300 2C0.300 3.500 -0.200 4.500 -1.200 5.200', 3),
):
    def draw(s, d=d):
        for q in d.split('|'):
            s.fill(s.ribbon(svg(q, u), 8, taper=(0.05, 0.1), wobble=0.5, press=0.25), smooth=False)
    PIECES[name] = ((-w - 1, -7, w + 1, 7), 60, draw)


circle = lambda x, y, a, b=None, n=30, a0=0, a1=6.3: u([(x + a * np.cos(t), y + (b or a) * np.sin(t)) for t in np.linspace(a0, a1, n)])
BLUSH, FROST, FOREST = (226, 142, 150), (150, 178, 222), (120, 154, 128)


@piece('bowl', (-24, -8, 24, 22), 51)
def _(s):
    """라면 그릇. (0, 0)은 그릇 입의 가운데입니다."""
    block(s, 'M-21 0C-20 9 -13 16.500 -7 18L7 18C13 16.500 20 9 21 0C14 3.500 -14 3.500 -21 0Z', (196, 92, 78), 6)
    ink(s, 'M-19 5.500C-10 9 10 9 19 5.500', 3.4)
    for x in (-13, -4.5, 4.5, 13):
        ink(s, f'M{x - 2.4} 11.400L{x} 9.200L{x + 2.4} 11.400', 2.6)
    block(s, 'M-7 17.500L7 17.500L6 20.500L-6 20.500Z', (196, 92, 78), 4)
    q = circle(0, 0, 21, 4.6)
    s.fill(q, color=(222, 164, 98))
    s.line(q, 5, taper=(0, 0))
    for i, y in enumerate((-1.6, 0.2, 2)):
        ink(s, f'M{-15 + i * 2} {y}C{-8 + i} {y - 2.400} {-3} {y + 2.200} {3} {y - 0.500}C{8} {y - 2} {12} {y + 1} {15 - i} {y - 0.500}', 1.9, press=0.4)
    for x, y in ((-9, -1), (8, 1.4), (12, -1)):
        s.fill(circle(x, y, 1.5, 0.9, 10), color=FOREST)


@piece('naru', (-8, -7, 8, 7), 52)
def _(s):
    """어묵 한 조각"""
    q = u([((5.6 + 0.7 * np.cos(a * 9)) * np.cos(a), (4.8 + 0.6 * np.cos(a * 9)) * np.sin(a)) for a in np.linspace(0, 6.3, 70)])
    s.fill(q, smooth=False)
    s.line(q, 4, taper=(0, 0))
    s.tint(circle(0.4, 0, 2.6, 2.2, 20), BLUSH, smooth=False)
    ink(s, 'M0 0C1.600 -0.800 1.800 1.400 0 1.400C-2.400 1.200 -2.200 -2 0.600 -2.200C2.800 -2.200 3.400 0 3 1.400', 2)


def frame(s, x0, y0, x1, y1, w):
    for a, b, c, d in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)):
        ink(s, f'M{a} {b}L{c} {d}', w, taper=(0, 0))


@piece('camera', (-17, -16, 19, 12), 53)
def _(s):
    """즉석 카메라. 렌즈가 오른쪽을 보고, 왼쪽 위가 눈을 대는 창입니다."""
    block(s, 'M-6 -8L-5 -13L4 -13L5 -8Z', (62, 58, 68), 4.6)
    block(s, 'M-15.500 -7L-12 -7L-12 -2L-15.500 -2Z', (62, 58, 68), 3.6)
    block(s, 'M-12 -8L9 -8L9 9L-12 9Z', OAT, 0)
    block(s, 'M-12 1L9 1L9 9L-12 9Z', (112, 148, 168), 0)
    frame(s, -12, -8, 9, 9, 5.4)
    ink(s, 'M-12 1L9 1', 3.2, taper=(0, 0))
    block(s, 'M9 -5.500L15 -6.500L15 5L9 4Z', (62, 58, 68), 5)
    s.fill(circle(4.6, -3.6, 1.7, n=14), color=(208, 84, 74))
    ink(s, 'M-9 5.500L5 5.500', 3.2, taper=(0, 0))


@piece('photo', (-11, -13, 11, 14), 54)
def _(s):
    """막 나온 즉석 사진의 틀. 안쪽은 어둡습니다."""
    block(s, 'M-9 -11L9 -11L9 12L-9 12Z', None, 0)
    block(s, 'M-7 -9L7 -9L7 5.500L-7 5.500Z', (92, 88, 96), 0)
    frame(s, -9, -11, 9, 12, 4.4)
    frame(s, -7, -9, 7, 5.5, 2.2)


@piece('shot', (-7.5, -9.500, 7.5, 6), 55)
def _(s):
    """사진 속에 떠오르는 고양이"""
    block(s, 'M-7 -9L7 -9L7 5.500L-7 5.500Z', (240, 206, 150), 0)
    s.fill(u([(-4.6, 5.5), (-4.8, 0), (-5, -7), (-2.2, -3.6), (2.2, -3.6), (5, -7), (4.8, 0), (4.6, 5.5)]), black=True)
    for x in (-2, 2):
        s.fill(circle(x, -0.6, 1.25, n=14))
        s.fill(circle(x + 0.2, -0.4, 0.55, n=10), black=True)
    s.tint(u([(-4.4, 3.6), (4.4, 3.6), (4.2, 5.4), (-4.2, 5.4)]), OCHRE, smooth=False)


@piece('ball', (-10, -10, 10, 10), 56)
def _(s):
    """털실 뭉치"""
    q = circle(0, 0, 8)
    s.fill(q, color=(206, 112, 96))
    s.line(q, 5.4, taper=(0, 0))
    for k in (-4.5, -1.5, 1.5, 4.5):
        ink(s, f'M{-6.4 + abs(k) * 0.3} {k - 1}C-2 {k - 3.4} 3 {k - 2.6} {6.4 - abs(k) * 0.3} {k + 1}', 2.4, press=0.4)
    ink(s, 'M-3 -6.800C-6 -2 -5 3 -1.500 7M2 -7.400C-1 -3 0 3 3.500 6.600', 2.4)


@piece('hat', (-13, -15, 13, 6), 57)
def _(s):
    """고양이 털모자. (0, 0)이 정수리에 닿는 자리입니다."""
    block(s, 'M-9 0C-9 -7 -5 -10 0 -10C5 -10 9 -7 9 0Z', (206, 112, 96), 5.4)
    for x in (-5, -1.7, 1.7, 5):
        ink(s, f'M{x} -1C{x * 1.05} -5 {x * 0.8} -7 {x * 0.6} -9', 2.2, press=0.4)
    block(s, 'M-10 -1.500C-4 0 4 0 10 -1.500L10 2.500C4 4.200 -4 4.200 -10 2.500Z', OAT, 5)
    for x in range(-7, 8, 3):
        ink(s, f'M{x} -0.200L{x} 3', 2, taper=(0, 0))
    q = u([((3.2 + 0.5 * np.cos(a * 8)) * np.cos(a), -11.4 + (3 + 0.5 * np.cos(a * 8)) * np.sin(a)) for a in np.linspace(0, 6.3, 50)])
    s.fill(q, color=OAT, smooth=False)
    s.line(q, 3.6, taper=(0, 0))


@piece('soap', (-8, -14, 8, 10), 58)
def _(s):
    """비눗물 통"""
    block(s, 'M-5.500 -7L5.500 -7L6 8L-6 8Z', FROST, 5.4)
    block(s, 'M-5.800 -10L5.800 -10L5.800 -6.500L-5.800 -6.500Z', (232, 146, 170), 4.4)
    q = circle(0, -10.4, 5.4, 1.7, 20)
    s.fill(q, color=(92, 88, 96))
    s.line(q, 3, taper=(0, 0))
    q = circle(0, 1, 3, n=16)
    s.fill(q)
    s.line(q, 2.2, taper=(0, 0))


@piece('starlet', (-9, -9, 9, 9), 59)
def _(s):
    q = u([((7.4 if i % 2 == 0 else 3.5) * np.sin(i * np.pi / 5), -(7.4 if i % 2 == 0 else 3.5) * np.cos(i * np.pi / 5)) for i in range(11)])
    s.fill(q, color=(250, 208, 116), smooth=False)
    s.line(q, 4.4, taper=(0, 0))
    ink(s, 'M-2.400 -1.500L-0.600 -4.400', 2)


@piece('crayon', (-3, -26, 5, 3), 60)
def _(s):
    """색연필. (0, 0)이 심 끝입니다."""
    block(s, 'M-1.900 -5L1.900 -5L1.900 -23L-1.900 -23Z', (112, 148, 208), 4)
    block(s, 'M-1.900 -5L0 0L1.900 -5Z', OAT, 3.4)
    s.fill(u([(-0.8, -2), (0, 0.4), (0.8, -2)]), black=True, smooth=False)


@piece('sketch', (-3, -26, 38, 3), 61)
def _(s):
    """스케치북의 펼친 면. 화면에서 비스듬히 눕힙니다."""
    block(s, 'M0 0L34 0L34 -23L0 -23Z', None, 5.4)
    for x in range(2, 34, 4):
        ink(s, f'M{x} -21.500C{x - 0.6} -25 {x + 2} -25 {x + 1.4} -21.500', 2.2, taper=(0, 0))


def main():
    art = []
    for name, (b, seed, f) in PIECES.items():
        s = Sheet(tuple(v * 6 for v in b), PX / 6, seed)
        f(s)
        im = bleed(s.layer())
        art.append((name, im[..., [2, 1, 0, 3]], {'box': [round(v, 2) for v in b]}))
    x = np.linspace(-1, 1, 96)
    d = np.clip(1 - np.hypot(x[None], x[:, None]), 0, 1) ** 1.6 * 255
    art.append(('soft', np.dstack([np.full_like(d, v) for v in (250, 248, 252)] + [d]).astype(np.uint8), {'box': [-10, -10, 10, 10]}))  # 번지는 빛과 그늘
    # 붓으로 문지른 듯 성긴 김 한 뭉치
    rng, cloud = np.random.default_rng(12), np.zeros((120, 120), np.float32)
    for n, k in ((4, 0.55), (8, 0.3), (17, 0.18), (40, 0.1)):
        cloud += k * np.asarray(Image.fromarray(rng.random((n, n)).astype(np.float32)).resize((120, 120), Image.BICUBIC))
    x = np.linspace(-1, 1, 120)
    d = np.clip(1.02 - np.hypot(x[None], x[:, None]), 0, 1)
    d = np.clip((cloud - 0.34) * 2.1, 0, 1) * np.clip(d * 1.9, 0, 1) ** 1.5 * 200
    art.append(('puff', np.dstack([np.full_like(d, v) for v in (250, 250, 252)] + [d]).astype(np.uint8), {'box': [-10, -10, 10, 10]}))
    width, pad, x, y, row = 640, 5, 0, 0, 0
    spot = []
    for name, im, meta in sorted(art, key=lambda q: (-q[1].shape[0], -q[1].shape[1])):
        h, w = im.shape[:2]
        if x + w > width:
            x, y, row = 0, y + row + pad, 0
        spot.append((name, im, meta, x, y))
        x, row = x + w + pad, max(row, h)
    height = y + row
    sheet = np.zeros((height, width, 4), np.uint8)
    atlas = {}
    for name, im, meta, x, y in spot:
        h, w = im.shape[:2]
        sheet[y:y + h, x:x + w] = im
        atlas[name] = {'uv': [round(v, 5) for v in (x / width, y / height, w / width, h / height)], 'on': 1, **meta}
    if len(sys.argv) > 1:
        bg = Image.new('RGB', (width, height), (52, 46, 78))
        im = Image.fromarray(sheet)
        bg.paste(im, (0, 0), im)
        bg.save(sys.argv[1])
        return print(width, height)
    Image.fromarray(sheet).save(ROOT / 'public/home/room-props.webp', quality=76, method=6, alpha_quality=80)
    (ROOT / 'src/components/room/atlas.json').write_text(json.dumps(atlas, separators=(',', ':')).replace('},"', '},\n"') + '\n')


main()
