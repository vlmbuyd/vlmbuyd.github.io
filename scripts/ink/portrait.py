"""
소개 페이지 첫머리의 그림. 바닥글과 서재에 앉아 있는 목도리 두른 작은 사람(src/components/Sitter.tsx)을 붓으로 크게 옮겼습니다.
얼굴과 손을 자세히 그리지 않습니다. 둥근 머리, 노란 목도리, 세운 무릎, 사과가 빛나는 검은 노트북이라는 실루엣이면 충분합니다.
대신 질감을 살립니다. 머리는 가마에서 흘러내리는 마른 붓 자국으로 채우고, 빛이 앉은 자리에 종이를 남기고, 둘레에 가는 올을 띄웁니다.
고개, 목도리 자락, 팔, 고양이 꼬리는 움직이므로 겹을 나눕니다. (src/app/about/InkPortrait.tsx)
쓰는 법: python3 scripts/ink/portrait.py [미리보기.png]
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from brush import OCHRE, Sheet, bezier, spline, svg  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / 'public/about'
BOX = (0, -30, 1080, 890)
K = 6


def at(p):
    """낙서 좌표(바닥 왼쪽이 0, 0)를 그림 좌표로"""
    return np.asarray(p, float) * K + (36, 850)


def shape(s, d, width=7, black=False, color=None, shift=(5, 4), dry=0.16):
    pts = svg(d, at)
    s.fill(pts, black=black, smooth=False)
    if color:  # 색연필은 선에서 조금 어긋나게 칠합니다
        s.tint(pts, color, smooth=False, shift=shift, dry=dry)
    if width:
        s.line(pts, width, taper=(0.02, 0.03), press=0.3, wobble=1.1)
    return pts


def grainy(s, a, b, n, width=1.5, **kw):
    """검은 옷에 남는 마른 붓 자국"""
    s.hatch(at(a), at(b), n, width, white=True, **{'trim': 0.8, 'jitter': 4, **kw})


# ── 몸 ────────────────────────────────────────────────────────────────
TORSO = 'M27 -80C13 -68 5 -38 7 -2L58 -2C63 -30 62 -60 53 -78Z'
LEG = 'M30 -1C46 -14 68 -43 83 -56C91 -62 100 -58 102 -48L111 -10L94 -8C92 -20 90 -30 86 -37L58 -1Z'
FAR = 'M70 -36C80 -46 88 -56 96 -61C104 -66 112 -60 114 -51L125 -11L112 -9L100 -44Z'
SHOE = 'M93 -9L110 -11C116 -10 126 -8 128 -1L92 -1Z'
LAPTOP = 'M62 -58L101 -59L116 -69.5L79 -70Z'
LID = 'M101 -59L117 -70L129 -106C130 -110 127 -111 124 -109.500L113.500 -103C111 -101.500 110 -99 109.500 -96Z'
ARM = 'M24 -62C25 -45 34 -31 49 -30C62 -33 74 -44 84 -54L77 -64C69 -57 60 -51 53 -49C47 -52 45 -60 43 -68C36 -72 26 -70 24 -62Z'


def ground(s):
    s.line(at([(-2, 0.6), (30, 0.1), (74, 0.8), (120, 0.1), (166, 0.6)]), 6, taper=(0.1, 0.12), press=0.45, wobble=1.4)
    s.hatch(at([(20, 2.2), (40, 2.6), (60, 2.2), (80, 2.6)]), at([(34, 3.8), (58, 4.2), (90, 3.8), (118, 4.2)]), 7, 2, trim=0.4)


def body(s):
    p = svg(FAR, at)
    s.fill(p, smooth=False)
    s.line(p[:-4], 6, taper=(0.1, 0.03), press=0.3)
    s.hatch(at([(97, -46), (102, -36), (107, -24), (111, -12)]), at([(103, -50), (110, -38), (116, -26), (121, -13)]), 13, 2.2, trim=0.3)
    pts = svg(SHOE, lambda q: at(np.asarray(q) + (16, 0)))
    s.fill(pts, smooth=False)
    s.line(pts, 6, taper=(0.02, 0.02))
    shape(s, TORSO, 5, black=True)
    grainy(s, [(26, -72), (13, -56), (9, -30), (10, -6)], [(52, -70), (57, -52), (58, -28), (52, -6)], 80, 1.5, trim=1.0)
    shape(s, LEG, 7)
    s.line(svg('M58 -1L30 -1', at), 7, taper=(0, 0))
    s.hatch(at([(50, -4), (60, -14), (72, -28), (84, -37)]), at([(42, -5), (56, -20), (68, -33), (80, -43)]), 13, 2, trim=0.6)
    s.hatch(at([(88, -36), (91, -28), (93, -20), (95, -10)]), at([(94, -40), (97, -30), (99, -20), (101, -11)]), 10, 2, trim=0.55)
    for q in ([(80, -46), (86, -48), (91, -47)], [(95, -15), (101, -17), (107, -16)]):
        s.line(at(q), 4, taper=(0.3, 0.5))
    shape(s, SHOE, 7)
    s.line(at([(93, -4), (110, -4.2), (126, -4)]), 3)


APPLE = [((0, .56), (.2, .8), (.6, .84), (.86, .5)), ((.86, .5), (.4, .34), (.38, -.16), (.92, -.3)), ((.92, -.3), (.78, -.72), (.5, -1.04), (.24, -.98)), ((.24, -.98), (.12, -.92), (-.1, -.92), (-.22, -.98)),
         ((-.22, -.98), (-.62, -1.06), (-1.02, -.34), (-.94, .14)), ((-.94, .14), (-.86, .74), (-.36, .84), (0, .56))]
LEAF = [((-.04, .84), (-.12, 1.2), (.1, 1.5), (.46, 1.58)), ((.46, 1.58), (.56, 1.22), (.34, .9), (-.04, .84))]


def apple(curves, corner=(101, -59), across=(16, -6.5), up=(7.5, -37), size=(0.3, 0.142), center=(0.53, 0.53)):
    """노트북 뒤판에 비스듬히 누운 사과. 뒤판의 두 모서리 방향(across, up)을 따라 눕힙니다."""
    q = np.concatenate([bezier(np.array(c, float), np.linspace(0, 1, 16)) for c in curves])
    u, v = center[0] + q[:, 0] * size[0], center[1] + q[:, 1] * size[1]
    return np.array(corner) + u[:, None] * np.array(across) + v[:, None] * np.array(up)


def laptop(s):
    shape(s, LAPTOP, 5.5)
    s.line(at([(82, -66), (105, -67)]), 3)
    s.line(at([(77, -62.5), (101, -63.5)]), 3)
    lid = svg(LID, at)
    s.line(lid, 17, white=True, taper=(0, 0), press=0)  # 뒤의 검은 글자와 붙어 보이지 않게 종이를 남깁니다
    s.fill(lid, black=True, smooth=False)
    s.line(lid, 6, taper=(0, 0), press=0.2)
    s.hatch(at([(103, -61), (106, -74), (110, -92), (115, -103)]), at([(115, -70), (119, -82), (124, -97), (127, -108)]), 24, 1.1, trim=1.0, white=True, jitter=4)
    s.line(at([(103.4, -62), (107, -76), (111.4, -95), (115, -101.4), (124.5, -107.4)]), 2.2, white=True, taper=(0.2, 0.3), press=0.4)
    for part in (APPLE, LEAF):  # 한입 베어 문 사과. 또렷하게 보이도록 둘레의 긁힌 자국을 덮고, 빛은 화면에서 얹습니다.
        s.fill(at(apple(part)), black=True, smooth=False)
        s.line(at(apple(part)), 22, taper=(0, 0), press=0, wobble=0)
    for part in (APPLE, LEAF):
        s.fill(at(apple(part)), smooth=False)


def arm(s):
    p = svg('M81 -61C85 -66 92 -68 96 -66C98 -64 97 -62 94 -61C97 -60 96 -57 92 -56C89 -53 85 -51 82 -52Z', at)
    s.fill(p, smooth=False)
    s.line(p[:-6], 5.5, taper=(0.03, 0.1))
    pts = svg(ARM, at)
    s.fill(pts, black=True, smooth=False)
    s.line(pts[6:44], 4, white=True, taper=(0.12, 0.1), press=0.4)
    s.line(at([(80, -59.500), (75, -53), (74, -47)]) + (-10, 6), 3, white=True, taper=(0.2, 0.2))
    s.line(svg('M53 -49C48 -51 45 -59 43 -67', at), 3.4, white=True, taper=(0.1, 0.5), press=0.4)
    grainy(s, [(27, -62), (28, -48), (37, -36), (50, -33)], [(40, -64), (41, -54), (46, -46), (54, -44)], 34, 1.5)
    grainy(s, [(52, -33), (60, -36), (68, -43), (76, -50)], [(54, -46), (62, -49), (68, -54), (74, -59)], 22, 1.4)


# ── 머리 ──────────────────────────────────────────────────────────────
FACE = 'M31 -96C31 -116 42 -124 54 -121C62 -119 66 -113 65.5 -106C67 -103 69 -101 70.5 -99C69 -97 67 -96.500 65.500 -96C65 -88 59 -83 50 -83C41 -84 32 -88 31 -96Z'
HAIR = 'M66 -109C61 -108 57 -111 55 -116C53 -109 48 -104 42 -102C42 -96 40 -91 35 -86C24 -87 16 -97 17 -110C18 -126 33 -137 49 -135C62 -133 69 -122 66 -109Z'
CROWN = np.array((38, -129.0))
RIM = svg('M66 -109C69 -122 62 -133 49 -135C33 -137 18 -126 17 -110C16 -97 24 -87 35 -86')
FRINGE = svg('M66 -109C61 -108 57 -111 55 -116C53 -109 48 -104 42 -102C42 -96 40 -91 35 -86')


def strand(u, r, bend=0.0):
    """가마에서 앞머리 끝(u 0..0.5)과 뒷머리 끝(u 0.5..1)으로 흐르는 올"""
    if u < 0.5:
        end = FRINGE[int(u * 2 * (len(FRINGE) - 1))]
        out = np.array((62, -140)) + (np.array((30, -118)) - (62, -140)) * u * 2
        ctl = [CROWN, CROWN + (out - CROWN) * 0.55, end + (out - end) * (0.42 - 0.2 * u), end]
    else:
        v = (u - 0.5) * 2
        end = RIM[int((1 - v * 0.42) * (len(RIM) - 1))]
        out = np.array((30, -112)) + (np.array((12, -122)) - (30, -112)) * v
        ctl = [CROWN, CROWN + (out - CROWN) * 0.6, end + (out - end) * 0.55, end]
    c = np.array(ctl) + r.normal(size=(4, 2)) * 0.45
    c[1:3] += bend
    return at(c)


def head(s):
    r = s.rng
    pts = svg(FACE, at)
    s.fill(pts, smooth=False)
    s.line(pts[13:], 6, taper=(0.05, 0.2), press=0.3, wobble=0.8)
    pts = svg(HAIR, at)
    s.fill(pts, black=True, smooth=False)
    for _ in range(330):  # 결을 만드는 검은 획. 끝이 머리 밖으로 조금 넘칩니다.
        c = strand(r.random(), r)
        s.line(bezier(c, np.linspace(r.uniform(0.3, 0.7), 1, 40)), r.uniform(2, 6), taper=(0.2, 0.5), wobble=0.5)
    for u, mid, n, spread in ((0.69, 0.5, 30, 0.04), (0.8, 0.54, 34, 0.045), (0.6, 0.5, 14, 0.02), (0.91, 0.6, 16, 0.03), (0.07, 0.6, 16, 0.025), (0.19, 0.58, 26, 0.03), (0.32, 0.62, 18, 0.03), (0.44, 0.66, 12, 0.02)):
        for _ in range(n):  # 빛이 앉은 자리
            c = strand(np.clip(u + r.normal() * spread, 0, 0.999), r)
            m, h = mid + r.normal() * 0.06, r.uniform(0.05, 0.2)
            s.line(bezier(c, np.linspace(m - h, min(m + h, 0.97), 40)), r.uniform(0.8, 2.6), white=True, taper=(0.5, 0.5), wobble=0.4, press=0.5)
    for _ in range(90):  # 가는 결
        c = strand(r.random() * 0.999, r)
        a = r.uniform(0.15, 0.5)
        s.line(bezier(c, np.linspace(a, a + r.uniform(0.2, 0.45), 50)), r.uniform(0.6, 1.3), white=True, taper=(0.4, 0.5), wobble=0.5, press=0.5)
    for a, b, lift, w in ((0.0, 0.42, 2.6, 2), (0.12, 0.74, 1.5, 1.5), (0.34, 0.62, 3.6, 1.6), (0.5, 0.98, 2.2, 2), (0.66, 0.9, 4, 1.4)):  # 둘레로 뜬 가는 올
        q = RIM[int(a * (len(RIM) - 1)):int(b * (len(RIM) - 1)) + 1:3]
        o = q - (42, -110)
        o = o / np.hypot(o[:, 0], o[:, 1])[:, None]
        k = np.linspace(0, 1, len(q))[:, None]
        s.line(at(q + o * (np.sin(k ** 0.8 * np.pi) * lift - 0.6)), w, taper=(0.2, 0.3), wobble=1.2)
    for q in ([(24, -120), (17, -123), (13, -121)], [(19, -103), (13, -101), (11, -97)], [(40, -134), (37, -141), (32, -143)], [(47, -134), (49, -141), (54, -143)]):  # 작은 사람에게도 있는 뻗친 머리
        s.line(at(q), 4.2, taper=(0.02, 0.7))
        s.line(at(np.array(q) + (1, 0.8)), 2.2, taper=(0.02, 0.6))


# ── 목도리 ────────────────────────────────────────────────────────────
def wrap(s):
    shape(s, 'M25 -83C31 -92 51 -92 61 -84C65 -78 61 -71 52 -71C42 -70 29 -72 25 -83Z', 7, color=OCHRE)
    for d in ('M31 -84C40 -88 51 -87 59 -82', 'M30 -79C39 -82 50 -81 58 -76', 'M36 -75C42 -76 47 -76 51 -74'):
        s.line(svg(d, at), 3.4, taper=(0.3, 0.5), press=0.5)


def ribbon(s):
    shape(s, 'M46 -75L58 -76C62 -65 64 -54 63 -44L51 -43C52 -54 50 -65 46 -75Z', 6.5, color=OCHRE)
    for d in ('M51 -72C54 -64 55 -56 55 -49', 'M55.500 -72C58 -64 59.500 -56 59.500 -50'):
        s.line(svg(d, at), 2.8, taper=(0.3, 0.5), press=0.5)
    s.line(svg('M51.500 -48L62.800 -49', at), 3)
    for i in range(6):
        x = 51.5 + i * 2.2
        s.line(at([(x, -43.4), (x + 0.2 * (i - 2), -39.6)]), 3.6, taper=(0, 0.4))


# ── 고양이 ────────────────────────────────────────────────────────────
CAT = 'M140 -1C135 -9 137 -19 142 -25C139 -29 139 -34 140 -40L145 -36.500C147 -37.200 149 -37.200 151 -36.500L156 -40C157 -34 157 -29 154 -25C159 -19 161 -9 156 -1Z'


def cat(s):
    """곁에 앉은 삼색 고양이의 뒷모습"""
    pts = svg(CAT, at)
    s.fill(pts, smooth=False)
    s.tint(svg('M141 -39L145 -36.500L148 -36C148 -31 146 -27 142 -27C140 -30 140 -34 141 -39Z', at), OCHRE, dry=0.16)
    s.tint(svg('M142 -21C146 -24 152 -22 152 -16C151 -10 143 -9 140 -13Z', at), OCHRE, dry=0.16)
    s.rough(svg('M151 -36.500L156 -40C157 -35 156 -31 154 -29C151 -30 150 -33 151 -36.500Z', at), 0.05)
    s.rough(svg('M158 -14C152 -14 149 -7 152 -1L156 -1C158 -5 159 -10 158 -14Z', at), 0.05)
    s.line(pts, 6, taper=(0.02, 0.02), press=0.3, wobble=0.8)


def tail(s):
    s.line(at([(155, -2.500), (162, -1.600), (166.500, -5), (165.500, -11), (162.500, -15)]), 20, taper=(0.02, 0.08), press=0.05)


def main():
    OUT.mkdir(exist_ok=True)
    layers = {}
    for name, draws, seed in (('base', (ground, cat, body, laptop), 6), ('head', (head,), 9), ('wrap', (wrap,), 10), ('ribbon', (ribbon,), 11), ('arm', (arm,), 7), ('tail', (tail,), 8)):
        layers[name] = Sheet(BOX, 2, seed)
        for draw in draws:
            draw(layers[name])
    if len(sys.argv) > 1:
        import cv2
        im = np.full(((BOX[3] - BOX[1]) * 2, BOX[2] * 2, 3), (227, 238, 243), float)
        for name in ('tail', 'base', 'head', 'ribbon', 'wrap', 'arm'):
            l = layers[name].layer().astype(float)
            a = l[..., 3:] / 255
            im = im * (1 - a) + l[..., :3] * a
        x, y = at((57, -100)) * 2
        cv2.ellipse(im, (int(x), int(y) - 8 - BOX[1] * 2), (26, 16), 0, 10, 170, (25, 27, 28), 11, cv2.LINE_AA)
        cv2.imwrite(sys.argv[1], im.astype(np.uint8))
        return
    for name, sheet in layers.items():
        sheet.save(OUT / f'me-{name}.webp', width=1500)


if __name__ == '__main__':
    main()
