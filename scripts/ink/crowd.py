"""
등굣길의 사람들. 만원 지하철에 앞이나 뒤를 보고 선 승객, 버스 앞자리의 뒷모습, 그리고 이야기 속 작은 컷에 크게 놓이는 물건을 그립니다.
쓰는 법: python3 scripts/ink/crowd.py [미리보기.png]
- 결과는 public/about/toon/crowd.webp 와 src/app/about/toon/crowd.json (자리) 입니다. 화면은 set.ts 의 bit 로 찍습니다.
- 승객은 한 가지 푸른 회색 계열로만 칠합니다. 색이 있는 사람은 나 하나여야 붐비는 가운데서도 눈이 먼저 갑니다.
- 승객의 (0, 0)은 골반 가운데이고 정수리가 -150 근처입니다. 한 칸은 6 픽셀로 그린 뒤 SCALE 만큼 줄입니다.
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

from brush import OCHRE, PAPER, Sheet
from puppet import BLUE, CLAY, K, LAV, ROOT, SAGE, bleed, block, ink, pack, rake, svg, u

BITS = {}
SKIN = (222, 224, 232)
TONES = [(98, 108, 138), (128, 138, 166), (74, 82, 112), (152, 160, 184), (112, 122, 150), (60, 68, 96)]


def bit(name, box, scale=0.62, seed=4):
    def wrap(f):
        BITS[name] = (box, scale, seed, f)
        return f
    return wrap


def poly(pts):
    return 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z'


def ring(x, y, rx, ry=None, n=40):
    ry = rx if ry is None else ry
    return poly([(x + rx * np.cos(a), y + ry * np.sin(a)) for a in np.linspace(0, 2 * np.pi, n)[:-1]])


def dot(s, x, y, rx, ry=None):
    ry = rx if ry is None else ry
    s.fill(u([(x + rx * np.cos(a), y + ry * np.sin(a)) for a in np.linspace(0, 6.2, 16)]), black=True)


BODY = 'M-34 6C-37 -22 -37 -52 -31 -72C-24 -84 -12 -88 0 -88C12 -88 24 -84 31 -72C37 -52 37 -22 34 6Z'


def flip(d, side):
    """오른쪽으로 그린 길을 왼쪽으로 뒤집습니다."""
    if side > 0:
        return d
    n = 0

    def one(m):
        nonlocal n
        n += 1
        return f'{-float(m[0]):g}' if n % 2 else m[0]
    return re.sub(r'-?\d+\.?\d*', one, d)


# 한쪽 팔을 든 몸. 옆구리에서 겨드랑이, 소매, 손목, 다시 어깨와 목까지 한 획으로 이어져 팔이 어깨에서 자라난 것처럼 보입니다.
RAISED = 'M-34 6C-37 -22 -37 -52 -31 -72C-24 -84 -12 -88 0 -88C6 -88.500 12 -89.500 16.500 -93C21 -98 22.500 -106 23.500 -116C24.500 -128 25 -138 24.500 -149L36.500 -149.500C39 -137 41 -121 41 -108C41 -95 38 -82 34 -71C31.500 -62 30.500 -54 31 -44C31.500 -26 32.500 -10 33 6Z'


def body(s, tone, folds=True, up=0):
    """up 은 손잡이를 잡으려고 든 팔(1은 오른쪽, -1은 왼쪽)"""
    block(s, flip(RAISED, up) if up else BODY, tone, 6.5, dry=0.05)
    if folds:
        for side in (-1, 1):
            if side == up:
                continue
            rake(s, [(side * 34, 2), (side * 35, -30), (side * 30, -66)], [(side * 25, 2), (side * 27, -30), (side * 25, -60)], 24, 2.0, trim=0.6, jitter=2)
    if up:
        # 팔을 들어 당겨진 옷 주름과 소매의 그늘, 소맷단
        ink(s, flip('M31 -50C26 -58 23 -68 24 -80', up), 4, taper=(0.1, 0.7))
        ink(s, flip('M30 -40C24 -46 18 -56 16 -68', up), 3, taper=(0.2, 0.7))
        rake(s, [(up * 34, -78), (up * 37.5, -100), (up * 36, -140)], [(up * 29, -80), (up * 31, -104), (up * 31, -140)], 20, 1.9, trim=0.6, jitter=1.6)
        ink(s, flip('M24.800 -142.500L38 -143', up), 3.2, taper=(0.05, 0.05))
        grip(s, up)


def grip(s, side):
    """고리를 감아쥔 손. 손가락 네 개가 고리 앞으로 넘어오고, 엄지가 아래에서 받칩니다."""
    x = side * 30.5
    ink(s, f'M{x} -171L{x} -163', 9, taper=(0, 0))
    s.line(u([(x + 10.5 * np.cos(a), -155 + 10 * np.sin(a)) for a in np.linspace(0, 6.4, 30)]), 7, taper=(0, 0))
    block(s, flip('M24.500 -149C22 -152 21.500 -158 24 -161.500C27 -164 35 -164 38 -161C40 -157.500 39 -152 36.500 -149.500Z', side), SKIN, 5.5)
    for d in (27.6, 31, 34.4):
        ink(s, f'M{side * d} -162L{side * (d + 0.2):.1f} -156', 2.6, taper=(0.05, 0.4))
    ink(s, flip('M24.500 -153.500C28 -155 32 -154.500 34.500 -153', side), 2.6, taper=(0.1, 0.4))


def phone_arm(s, tone, side=-1, thing='phone'):
    """가슴 앞에서 휴대폰을 들여다보는 팔. 어깨 쪽 둘레선은 비워 몸과 이어지게 둡니다."""
    sleeve = 'M20 -66C27 -70 34 -64 36.500 -52C38.500 -42 37 -31 31 -26.500C25 -22.500 16 -27 5 -37L1.500 -46.500L9 -54C14 -48.500 19 -44.500 22 -44C23 -50 22 -57 20 -66Z'
    p = svg(flip(sleeve, side), u)
    s.fill(p, smooth=False)
    s.tint(p, tone, smooth=False, dry=0.05)
    ink(s, flip('M33 -62C37 -52 39 -38 32 -27C25 -21.500 15 -28 5 -37L1.500 -46.500L9 -54C14 -48.500 19 -44.500 22 -44C22.500 -49 22 -54 21 -59', side), 5.5, taper=(0.12, 0.2))
    rake(s, [(side * 34, -54), (side * 35, -38), (side * 27, -28)], [(side * 28, -52), (side * 28, -40), (side * 22, -35)], 12, 1.8, trim=0.6, jitter=1.4)
    ink(s, flip('M22 -43C25 -41 27 -40 30 -40', side), 3, taper=(0.1, 0.7))
    if thing == 'phone':
        block(s, poly([(side * -7, -74), (side * 5, -72), (side * 7, -48), (side * -6, -50)]), TONES[5], 5)
    else:
        block(s, poly([(side * -14, -72), (side * -1, -68), (side * -1, -46), (side * -14, -51)]), PAPER, 5)
        block(s, poly([(side * -1, -68), (side * 13, -72), (side * 13, -51), (side * -1, -46)]), PAPER, 5)
    block(s, flip('M8.500 -52C6 -56 -1 -56.500 -2.500 -53C-4 -50 -3 -46 0 -44C3 -42.500 6 -43 8 -45Z', side), SKIN, 5)
    ink(s, flip('M-2 -51.500L3 -51M-2 -48L3 -47.800', side), 2.4, taper=(0.05, 0.3))


def face(s, eyes='down', brow=0, tired=False):
    block(s, 'M-16 -116C-17 -104 -13 -92 0 -89C13 -92 17 -104 16 -116C16 -128 10 -136 0 -136C-10 -136 -16 -128 -16 -116Z', SKIN, 6, dry=0.03)
    for x in (-6.6, 6.6):
        if eyes == 'open':
            dot(s, x, -112, 1.3, 2)
        elif eyes == 'down':
            ink(s, f'M{x - 3} -111.5C{x - 1} -109.5 {x + 1} -109.5 {x + 3} -111.5', 3.6)
        else:
            ink(s, f'M{x - 3.4} -110.5L{x + 3.4} -110.5', 3.6)
        ink(s, f'M{x - 3.4} {-118 + brow * np.sign(x)}L{x + 3.4} {-118 - brow * np.sign(x)}', 3.4)
        if tired:
            ink(s, f'M{x - 2.6} -107C{x - 1} -105.8 {x + 1} -105.8 {x + 2.6} -107', 1.8)
    ink(s, 'M0 -111C1.5 -107 2.500 -105 0 -104', 3)
    ink(s, 'M-3.500 -97.500L3.500 -97.500', 3)
    block(s, 'M-7 -91L7 -91L8 -82L-8 -82Z', SKIN, 0)
    ink(s, 'M-7 -91L-8 -83M7 -91L8 -83', 4)


def strands(s, a, b, n=16, white=False):
    rake(s, a, b, n, 1.9, trim=0.5, jitter=1.6, white=white)


@bit('rider-0', (-48, -170, 48, 8), seed=2)
def _(s):
    """넥타이를 맨 회사원"""
    body(s, TONES[2], up=1)
    face(s, 'down', tired=True)
    block(s, 'M-9 -86L0 -76L9 -86L6 -30L-6 -30Z', PAPER, 5)
    block(s, 'M-2.600 -80L2.600 -80L4 -44L0 -38L-4 -44Z', TONES[4], 4)
    ink(s, 'M-9 -87L-15 -60L-3 -28M9 -87L15 -60L3 -28L2 4', 5)
    block(s, 'M-17 -114C-19 -132 -9 -143 3 -142C15 -141 20 -130 17 -114C14 -120 12 -124 9 -127C0 -123 -8 -124 -12 -126C-15 -122 -16 -118 -17 -114Z', None, black=True)
    strands(s, [(-14, -124), (-6, -138), (6, -140)], [(-8, -126), (-1, -130), (9, -130)], 14, True)
    phone_arm(s, TONES[2], -1)


@bit('rider-1', (-48, -170, 48, 8), seed=3)
def _(s):
    """긴 머리에 헤드폰을 쓴 사람"""
    block(s, 'M-22 -70C-26 -100 -24 -140 0 -143C24 -140 26 -100 22 -70Z', None, black=True)
    body(s, TONES[1])
    face(s, 'shut')
    block(s, 'M-12 -90C-4 -84 4 -84 12 -90L16 -78C6 -70 -6 -70 -16 -78Z', TONES[3], 5)
    ink(s, 'M0 -72L0 4', 4)
    block(s, 'M-18 -108C-21 -130 -10 -143 0 -143C10 -143 21 -130 18 -108C17 -118 14 -126 4 -130C-4 -126 -14 -124 -18 -108Z', None, black=True)
    for a in (-1, 1):
        block(s, poly([(a * 17, -110), (a * 24, -104), (a * 26, -80), (a * 19, -66), (a * 16, -84)]), None, black=True)
        strands(s, [(a * 18, -104), (a * 19, -90), (a * 19, -74)], [(a * 23, -100), (a * 24, -88), (a * 22, -76)], 7, True)
    ink(s, 'M-19 -120C-20 -150 20 -150 19 -120', 11, taper=(0, 0))
    ink(s, 'M-19 -120C-20 -150 20 -150 19 -120', 6, white=True, taper=(0, 0))
    for a in (-1, 1):
        block(s, ring(a * 20, -114, 5.6, 8.6), TONES[3], 5.5)
    phone_arm(s, TONES[1], 1)


@bit('rider-2', (-48, -170, 48, 8), seed=4)
def _(s):
    """털모자를 눌러쓰고 선 채로 조는 사람"""
    body(s, TONES[4], folds=False, up=-1)
    for y in (-64, -47, -30, -12):
        a = 24 if y == -64 else 30
        ink(s, f'M{-a} {y}C-18 {y + 5} 20 {y + 5} 35 {y}', 4.4)
        rake(s, [(-a + 2, y + 3), (2, y + 7), (33, y + 3)], [(-a + 2, y + 8), (2, y + 12), (33, y + 8)], 21, 1.8, trim=0.5, jitter=1.4)
    for y in (-84, -101, -118, -134):
        ink(s, f'M-24 {y}C-29 {y + 4} -35 {y + 3} -39.500 {y - 2}', 3.6, taper=(0.1, 0.1))
    ink(s, 'M0 -80L0 6', 5)
    face(s, 'shut', brow=1)
    block(s, 'M-16 -106C-15 -92 -8 -86 0 -86C8 -86 15 -92 16 -106C10 -102 6 -101 0 -101C-6 -101 -10 -102 -16 -106Z', TONES[2], 5)
    strands(s, [(-12, -100), (0, -97), (12, -100)], [(-8, -91), (0, -87), (8, -91)], 16)
    block(s, 'M-19 -118C-20 -140 -8 -149 0 -149C8 -149 20 -140 19 -118Z', TONES[0], 6)
    block(s, 'M-20 -124L20 -124L20 -115L-20 -115Z', TONES[3], 5)
    rake(s, [(-19, -123), (0, -123), (19, -123)], [(-19, -116), (0, -116), (19, -116)], 17, 2, trim=0.2, jitter=0.5)


@bit('rider-3', (-48, -170, 48, 8), seed=5)
def _(s):
    """책을 읽는 학생"""
    body(s, TONES[3])
    face(s, 'down')
    block(s, 'M-12 -88L0 -78L12 -88L10 -80L0 -68L-10 -80Z', PAPER, 4.6)
    for a in (-1, 1):
        ink(s, ring(a * 7, -111, 6, 6), 3.4, taper=(0, 0))
    ink(s, 'M-1.500 -112L1.500 -112', 3)
    block(s, 'M-19 -96C-24 -120 -18 -142 0 -142C18 -142 24 -120 19 -96L14 -96C16 -108 15 -118 12 -124C2 -120 -8 -121 -13 -124C-15 -116 -16 -106 -14 -96Z', None, black=True)
    strands(s, [(-16, -116), (-10, -134), (4, -139)], [(-11, -122), (-4, -128), (8, -130)], 15, True)
    phone_arm(s, TONES[3], 1, 'book')


@bit('rider-4', (-48, -170, 48, 8), seed=6)
def _(s):
    """꼬불꼬불한 파마머리의 아주머니"""
    body(s, TONES[0], up=1)
    face(s, 'open')
    block(s, 'M-14 -88C-4 -80 4 -80 14 -88L18 -76C8 -66 -8 -66 -18 -76Z', TONES[3], 5)
    ink(s, 'M-8 -74C-2 -70 4 -70 10 -74', 3)
    for x in (-52, -34, -16):
        dot(s, 0, x, 1.8)
    block(s, 'M-18 -106C-26 -108 -26 -120 -20 -123C-24 -132 -14 -141 -8 -138C-4 -146 8 -146 11 -138C20 -140 25 -130 20 -123C27 -119 25 -108 18 -106C18 -114 14 -120 8 -124C0 -121 -8 -121 -12 -124C-16 -118 -17 -112 -18 -106Z', TONES[5], 6)
    for x, y in ((-17, -120), (-12, -131), (-2, -137), (9, -133), (17, -122), (-3, -128), (6, -127)):
        ink(s, f'M{x - 3} {y}C{x - 2} {y - 4} {x + 3} {y - 3} {x + 2} {y + 1}', 2.8, white=True)


def back(s, tone, hair):
    body(s, tone)
    block(s, 'M-9 -96L9 -96L11 -82L-11 -82Z', SKIN, 5)
    hair(s)


@bit('rider-5', (-48, -170, 48, 8), seed=7)
def _(s):
    """책가방을 멘 뒷모습"""
    def hair(s):
        block(s, 'M-18 -100C-22 -126 -14 -144 0 -144C14 -144 22 -126 18 -100C12 -94 -12 -94 -18 -100Z', None, black=True)
        strands(s, [(-15, -108), (-12, -128), (0, -141)], [(-6, -100), (-3, -118), (2, -136)], 18, True)
        strands(s, [(15, -108), (12, -128), (3, -141)], [(7, -100), (5, -118), (3, -134)], 12, True)
    back(s, TONES[1], hair)
    block(s, 'M-25 6C-29 -30 -28 -62 -20 -70C-8 -75 8 -75 20 -70C28 -62 29 -30 25 6Z', TONES[5], 6.5)
    block(s, 'M-17 -6L-17 -32L17 -32L17 -6Z', TONES[2], 5)
    ink(s, 'M-24 -44C-8 -40 8 -40 24 -44M-5 -74C-5 -82 5 -82 5 -74', 4.6)
    strands(s, [(-24, 0), (-25, -30), (-19, -64)], [(-19, 0), (-20, -30), (-14, -62)], 18, True)


@bit('rider-6', (-48, -170, 48, 8), seed=8)
def _(s):
    """머리를 묶은 뒷모습"""
    def hair(s):
        block(s, 'M-18 -104C-21 -128 -13 -143 0 -143C13 -143 21 -128 18 -104C10 -96 -10 -96 -18 -104Z', TONES[5], 6)
        strands(s, [(-16, -106), (-13, -126), (-2, -140)], [(-3, -108), (-2, -118), (0, -134)], 17, True)
        strands(s, [(16, -106), (13, -126), (2, -140)], [(4, -108), (3, -118), (1, -134)], 15, True)
        block(s, 'M-6 -108C-12 -96 -10 -76 -2 -62C6 -74 11 -96 6 -108Z', TONES[5], 6)
        strands(s, [(-7, -100), (-6, -84), (-2, -68)], [(5, -100), (5, -84), (0, -68)], 9, True)
        block(s, 'M-7 -112L7 -112L6 -105L-6 -105Z', PAPER, 4.6)
    back(s, TONES[4], hair)
    ink(s, 'M0 -58L0 4', 3.4)


# ── 작은 컷에 크게 놓이는 것 ──────────────────────────────────────────
@bit('metro', (-42, -30, 42, 6), 0.7, 11)
def _(s):
    block(s, 'M-38 -24C-38 -27 34 -28 37 -22C40 -16 40 -6 38 -3L-38 -3Z', PAPER, 6)
    block(s, 'M-38 -10L39 -10L38.500 -5L-38 -5Z', None, black=True)
    for x in (-30, -14, 2, 18):
        block(s, poly([(x, -21), (x + 11, -21), (x + 11, -13), (x, -13)]), (120, 140, 180), 4.4)
    for x in (-26, -12, 14, 28):
        dot(s, x, -1, 3.2)


@bit('coach', (-36, -34, 36, 6), 0.7, 12)
def _(s):
    block(s, 'M-32 -30C-30 -32 28 -32 31 -28C33 -20 33 -8 32 -4L-32 -4C-34 -12 -34 -24 -32 -30Z', PAPER, 6)
    block(s, 'M-32 -13L32.500 -13L32 -8L-32 -8Z', None, black=True)
    for x in (-27, -13, 1, 15):
        block(s, poly([(x, -27), (x + 11, -27), (x + 11, -17), (x, -17)]), (120, 140, 180), 4.4)
    for x in (-18, 18):
        dot(s, x, -2, 5)
        s.fill(u([(x + 1.8 * np.cos(a), -2 + 1.8 * np.sin(a)) for a in np.linspace(0, 6.2, 14)]))


@bit('node', (-9, -9, 9, 9), 0.8, 13)
def _(s):
    block(s, ring(0, 0, 6), None, 9)


@bit('seg', (-3, -11, 3, 11), 1.2, 14)
def _(s):
    s.fill(u([(0, -9.6), (2, -7.4), (1.8, 7.4), (0, 9.6), (-1.9, 7.2), (-2, -7.4)]), smooth=False, color=(252, 226, 170))
    s.tint(u([(0, -9.6), (2, -7.4), (1.8, 7.4), (0, 9.6)]), OCHRE, smooth=False, dry=0.4)


@bit('clock', (-74, -46, 74, 50), 0.9, 15)
def _(s):
    """머리맡의 전자시계"""
    block(s, 'M-60 40L-48 40L-46 47L-60 47ZM48 40L60 40L60 47L46 47Z'.split('Z')[0] + 'Z', None, black=True)
    block(s, 'M48 38L60 38L60 47L46 47Z', None, black=True)
    block(s, 'M-66 -38C-60 -43 58 -44 66 -38C71 -28 71 28 67 38C58 42 -58 42 -67 38C-71 28 -71 -28 -66 -38Z', BLUE, 8)
    rake(s, [(-64, 34), (-66, 0), (-62, -34)], [(-54, 36), (-56, 0), (-54, -36)], 34, 2.2, trim=0.6, jitter=2)
    block(s, 'M-52 -28L52 -28L52 26L-52 26Z', (44, 48, 70), 7)
    for x in (-24, 0, 24):
        block(s, poly([(x - 8, -46), (x + 8, -46), (x + 9, -41), (x - 9, -41)]), PAPER, 5)


@bit('page', (-150, -104, 150, 104), 0.55, 16)
def _(s):
    """펼친 무지 연습장"""
    block(s, 'M-140 -92C-90 -98 -30 -96 0 -90C30 -96 90 -98 140 -92L144 92C94 86 34 88 0 96C-34 88 -94 86 -144 92Z', PAPER, 8)
    ink(s, 'M0 -90C2 -40 -2 30 0 96', 2.6, taper=(0, 0))
    rake(s, [(-3, -86), (-1, 0), (-3, 90)], [(-15, -88), (-12, 0), (-16, 86)], 16, 1.4, trim=0.5, jitter=2)
    ink(s, 'M-146 84C-96 90 -36 92 0 100C36 92 96 90 146 84', 4)


@bit('stub', (-60, -14, 60, 14), 0.8, 17)
def _(s):
    """가까이서 본 연필. 촉이 왼쪽 끝 (-52, 0) 에 있습니다."""
    block(s, 'M-52 0L-34 -7L46 -7C50 -7 52 -4 52 0C52 4 50 7 46 7L-34 7Z', PAPER, 6)
    block(s, 'M-34 -7L40 -7L40 7L-34 7Z', OCHRE, 5)
    ink(s, 'M-34 -2.500L40 -2.500M-34 2.500L40 2.500', 3)
    block(s, 'M40 -7L46 -7C50 -7 52 -4 52 0C52 4 50 7 46 7L40 7Z', CLAY, 5)
    dot(s, -48, 0, 4, 1.7)


@bit('grip', (-40, -34, 60, 62), 0.8, 18)
def _(s):
    """연필을 쥔 손. (0, 0)이 연필을 집은 자리입니다."""
    block(s, 'M6 60C-2 44 -8 26 -12 14C-20 10 -22 2 -14 -1C-8 -3 -4 -2 0 0C-4 -8 2 -13 8 -9C14 -14 20 -11 22 -5C28 -8 34 -4 34 3C40 12 46 34 52 60Z', PAPER, 7)
    ink(s, 'M0 0C6 4 12 5 16 3M8 -9C12 -4 18 0 22 3M22 -5C26 0 30 4 32 6M-12 14C-6 13 0 11 4 8', 4.4)
    rake(s, [(34, 12), (42, 34), (48, 56)], [(26, 14), (32, 36), (36, 56)], 18, 2, trim=0.6, jitter=1.6)


@bit('grab', (-54, -96, 54, 104), 0.62, 19)
def _(s):
    """휴대폰을 쥔 손. 화면은 비워 두고 화면이 그립니다."""
    block(s, 'M-46 104C-50 70 -50 40 -44 20L44 20C52 44 50 74 46 104Z', PAPER, 7)
    block(s, 'M-38 -90C-30 -94 30 -94 38 -90C41 -60 41 40 38 72C30 76 -30 76 -38 72C-41 40 -41 -60 -38 -90Z', (44, 48, 66), 8)
    block(s, 'M-33 -80L33 -80L33 60L-33 60Z', PAPER, 4)
    for y in (4, 22, 40):
        block(s, f'M50 {y - 8}C44 {y - 11} 33 {y - 9} 31 {y - 2}C31 {y + 6} 42 {y + 9} 50 {y + 7}Z', PAPER, 6)
    block(s, 'M-50 30C-48 6 -40 -8 -31 -8C-24 -7 -26 8 -30 26C-32 36 -40 44 -48 44Z', PAPER, 6.5)


@bit('held', (-54, -96, 54, 150), 0.8, 20)
def _(s):
    """엄지를 뺀, 휴대폰을 쥔 손. 엄지는 화면이 따로 움직입니다."""
    block(s, 'M-42 150C-46 130 -50 110 -49 92C-50 80 -48 70 -40 62L44 20C52 44 50 74 46 104C45 122 46 138 48 150Z', PAPER, 0)
    ink(s, 'M-42 150C-45 134 -48 118 -49 92', 7, taper=(0, 0))
    ink(s, 'M44 20C52 44 50 74 46 104C45 122 46 138 48 150', 7, taper=(0, 0))
    block(s, 'M-38 -90C-30 -94 30 -94 38 -90C41 -60 41 40 38 72C30 76 -30 76 -38 72C-41 40 -41 -60 -38 -90Z', (44, 48, 66), 8)
    block(s, 'M-33 -80L33 -80L33 60L-33 60Z', PAPER, 4)
    for y in (4, 22, 40):
        block(s, f'M50 {y - 8}C44 {y - 11} 33 {y - 9} 31 {y - 2}C31 {y + 6} 42 {y + 9} 50 {y + 7}Z', PAPER, 6)


@bit('thumb', (-20, -70, 20, 22), 0.9, 21)
def _(s):
    """위를 가리키는 엄지. (0, 0)이 손에 붙은 자리이고, 끝은 -62 입니다. 뿌리는 둥글어서 어느 쪽으로 돌려도 손바닥(heel)과 이어집니다."""
    block(s, 'M-14 0C-14 -14 -12.500 -20 -11 -30C-9.500 -38 -11 -44 -9.500 -52C-7.500 -63 7.500 -63 9.500 -52C11 -43 9.500 -36 11 -28C12.500 -18 14 -12 14 0C14 8 8 14 0 14C-8 14 -14 8 -14 0Z', PAPER, 6.5)
    ink(s, 'M-5 -56C-4 -48 4 -48 5 -56M-6 -31C-2 -29.500 2 -29.500 6 -31', 3.4)


@bit('heel', (-60, 44, -16, 104), 0.8, 22)
def _(s):
    """엄지 뿌리를 덮는 손바닥. held 와 같은 자리에 그 위로 찍습니다."""
    block(s, 'M-53 51C-55 68 -54 88 -48 104L-34 104C-30 86 -24 68 -25 51Z', PAPER, 0)
    ink(s, 'M-53 51C-55 68 -53 88 -47.500 104', 7, taper=(0, 0))
    ink(s, 'M-25 51C-24 66 -28 80 -37 90', 6, taper=(0, 0.3))


def bloom(tone, seed):
    @bit(f'bloom-{seed}', (-13, -13, 13, 13), 1.4, 30 + seed)
    def _(s):
        """화면 속 화분의 꽃"""
        for j in range(6):
            a = j * np.pi / 3 + 0.2 + seed
            block(s, ring(np.sin(a) * 6, -np.cos(a) * 6, 4.3, n=16), tone, 2.6)
        block(s, ring(0, 0, 3.1, n=14), PAPER, 2.2)


for k, tone in enumerate((CLAY, OCHRE, LAV)):
    bloom(tone, k)


@bit('pot', (-14, -20, 14, 2), 1.4, 34)
def _(s):
    block(s, 'M-10 -14C-12 -3 -7 0 0 0C8 0 12 -3 11 -14Z', BLUE, 3)
    block(s, 'M-12 -17.500L12.500 -17L12 -13L-11.500 -13.500Z', BLUE, 3)


def button(name, tone, seed):
    @bit(name, (-16, -11, 16, 11), 1.6, seed)
    def _(s):
        """화면 속 단추"""
        block(s, 'M-10 -7.500C-4 -8.600 5 -8.300 10.500 -7.300C13.800 -4 13.500 4.500 10 7.500C4 8.600 -5 8.300 -10.500 7.300C-13.500 4 -13.500 -4 -10 -7.500Z', tone, 3)
        ink(s, 'M-4.800 0.300L-1.300 3.600L5.200 -3.600', 5)


button('btn', CLAY, 35)
button('btn-on', SAGE, 36)


@bit('smile', (-28, -28, 28, 28), 1.1, 37)
def _(s):
    """잘 눌렸을 때 뜨는 얼굴"""
    block(s, ring(0, 0, 23, 22), OCHRE, 4)
    ink(s, 'M-8 -8L-8.300 -2M8 -8L8.300 -2M-10 6C-5 14 5 14 10.500 5.500', 6)


def render(name):
    box, scale, seed, f = BITS[name]
    s = Sheet(tuple(v * K for v in box), scale, seed)
    f(s)
    return name, s.layer()


def main():
    with ProcessPoolExecutor() as pool:
        done = dict(pool.map(render, BITS))
    im, spot = pack(done, 1800)
    im = bleed(im)
    out = ROOT / 'public/about/toon/crowd.webp'
    cv2.imwrite(str(out), im, [cv2.IMWRITE_WEBP_QUALITY, 74])
    data = {n: [*spot[n], done[n].shape[1], done[n].shape[0], *BITS[n][0]] for n in BITS}
    (ROOT / 'src/app/about/toon/crowd.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print(im.shape, out.stat().st_size // 1024, 'KB')
    if len(sys.argv) > 1:
        a = im[..., 3:].astype(np.float32) / 255
        cv2.imwrite(sys.argv[1], (np.full(im.shape[:2] + (3,), (150, 140, 128), np.float32) * (1 - a) + im[..., :3] * a).astype(np.uint8))


if __name__ == '__main__':
    main()
