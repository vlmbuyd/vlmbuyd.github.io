"""
목도리 두른 작은 사람의 머리와 목도리. 바닥글에 앉은 사람(src/components/Sitter.tsx)의 획을 붓으로 크게 옮겼습니다. puppet.py 가 가져다 씁니다.
얼굴을 자세히 그리지 않습니다. 둥근 머리와 노란 목도리라는 실루엣이면 충분합니다.
대신 질감을 살립니다. 머리는 가마에서 흘러내리는 마른 붓 자국으로 채우고, 빛이 앉은 자리에 종이를 남기고, 둘레에 가는 올을 띄웁니다.
"""
import numpy as np

from brush import OCHRE, bezier, svg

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


APPLE = [((0, .56), (.2, .8), (.6, .84), (.86, .5)), ((.86, .5), (.4, .34), (.38, -.16), (.92, -.3)), ((.92, -.3), (.78, -.72), (.5, -1.04), (.24, -.98)), ((.24, -.98), (.12, -.92), (-.1, -.92), (-.22, -.98)),
         ((-.22, -.98), (-.62, -1.06), (-1.02, -.34), (-.94, .14)), ((-.94, .14), (-.86, .74), (-.36, .84), (0, .56))]
LEAF = [((-.04, .84), (-.12, 1.2), (.1, 1.5), (.46, 1.58)), ((.46, 1.58), (.56, 1.22), (.34, .9), (-.04, .84))]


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
