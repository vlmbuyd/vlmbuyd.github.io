"""
시기별 일기 책의 표지. 색종이를 손으로 찢어 붙이고 연필로 몇 군데만 그은 그림입니다.
쓰는 법: python3 scripts/paint/covers.py [이름 ...]
- 결과는 public/diary/cover-이름.webp 이고 600 x 800 입니다. 제목을 적는 이름표는 label-이름.webp 입니다. 제목과 기간은 화면이 얹습니다(src/app/diary/BookCover.tsx).
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
W, H, SS = 600, 800, 2
PENCIL = (38, 35, 31)


def noise(r, scale, octaves=4):
    """크기가 다른 얼룩을 겹친 결. 평균 0, 대략 -1에서 1"""
    out = np.zeros((H * SS, W * SS), np.float32)
    for i in range(octaves):
        s = scale / 2**i
        g = r.normal(size=(int(H * SS / s) + 3, int(W * SS / s) + 3)).astype(np.float32)
        out += cv2.resize(g, (W * SS, H * SS), interpolation=cv2.INTER_CUBIC) * 0.55**i
    return out / out.std() * 0.5


def fibers(r, n=900):
    """종이에 섞인 가는 실오라기"""
    m = np.zeros((H * SS, W * SS), np.float32)
    for _ in range(n):
        p = np.array([r.uniform(0, W * SS), r.uniform(0, H * SS)])
        a, bend = r.uniform(0, 6.3), r.normal() * 0.25
        q = [p]
        for _ in range(6):
            a += bend
            q.append(q[-1] + np.array([np.cos(a), np.sin(a)]) * r.uniform(3, 9))
        cv2.polylines(m, [np.int32(q)], False, float(r.choice([-1, 1])) * r.uniform(0.3, 1), 1, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), 0.7)


class Collage:
    def __init__(self, base, seed):
        self.r = np.random.default_rng(seed)
        self.im = np.ones((H * SS, W * SS, 3), np.float32) * np.array(base, np.float32)
        self._skin(self.im)

    def _skin(self, im):
        """종이의 결. 구김과 오톨도톨한 면이 빛을 조금씩 달리 받습니다."""
        lump = noise(self.r, 260, 3) * 5 + noise(self.r, 9, 2) * 5.5 + self.r.normal(size=im.shape[:2]).astype(np.float32) * 3.4
        im += (lump + fibers(self.r) * 9)[..., None]

    def _mask(self, pts, hole=None):
        m = np.zeros((H * SS, W * SS), np.uint8)
        cv2.fillPoly(m, [np.int32(np.array(pts, float) * SS * 16)], 255, cv2.LINE_AA, 4)
        if hole is not None:
            cv2.fillPoly(m, [np.int32(np.array(hole, float) * SS * 16)], 0, cv2.LINE_AA, 4)
        return cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((m <= 127).astype(np.uint8), cv2.DIST_L2, 5)

    def tear(self, pts, color, rough=1.0, rim=8, lift=1.0, hole=None):
        """색종이 한 조각. 색이 찍힌 겉면보다 하얀 속살이 더 넓게, 울퉁불퉁하게 남습니다."""
        r = self.r
        d = self._mask(pts, hole)
        big, mid, tiny = noise(r, 90, 2), noise(r, 26, 3), noise(r, 5, 2)
        edge = d + (big * 7 + mid * 5 + tiny * 2.6) * rough
        # 속살의 폭은 자리마다 다릅니다. 어떤 곳은 넓게 벗겨지고 어떤 곳은 거의 보이지 않습니다.
        peel = rim * SS * np.clip(0.62 + noise(r, 130, 2) * 0.95, 0.08, 1.9) + mid * 3.6 + tiny * 2.4
        body = np.clip(edge / 1.6 + 0.5, 0, 1)
        face = np.clip((edge - peel) / 2.2 + 0.5, 0, 1)
        for blur, dx, dy, k in ((3, 1.5, 3, 0.34), (13, 4, 11, 0.3)):
            sh = cv2.GaussianBlur(np.roll(body, (int(dy * SS * lift / 1.6), int(dx * SS * lift / 1.6)), (0, 1)), (0, 0), blur * SS / 2)
            self.im *= 1 - (sh * k * (1 - body))[..., None]
        pulp = np.ones_like(self.im) * np.array((243, 237, 224), np.float32)
        pulp += (noise(r, 7, 3) * 10 + fibers(r, 1500) * 16)[..., None]
        paper = np.ones_like(self.im) * np.array(color, np.float32)
        self._skin(paper)
        # 겉면이 벗겨진 턱에 얇은 그늘이 집니다
        paper *= 1 - (np.clip(1 - (edge - peel) / 7, 0, 1) * 0.1)[..., None]
        piece = pulp * (1 - face[..., None]) + paper * face[..., None]
        self.im = self.im * (1 - body[..., None]) + piece * body[..., None]
        return piece, body

    def pencil(self, pts, w=4.6, color=PENCIL, a=0.86):
        """연필로 두 번 겹쳐 그은 선. 종이의 결에 걸려 군데군데 비칩니다."""
        r = self.r
        p = np.array(pts, float)
        seg = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        t = np.linspace(0, seg[-1], max(12, int(seg[-1] / 3)))
        q = np.c_[np.interp(t, seg, p[:, 0]), np.interp(t, seg, p[:, 1])]
        m = np.zeros((H * SS, W * SS), np.float32)
        for k in (0, 1):
            wob = np.cumsum(r.normal(size=q.shape) * 0.5, axis=0)
            wob -= np.linspace(0, 1, len(q))[:, None] * wob[-1]
            z = (q + wob * 0.8 + r.normal(size=2) * (0.5 + k)) * SS
            for i in range(len(z) - 1):
                u = i / len(z)
                th = w * SS * (0.5 + 0.35 * np.sin(u * 5 + k) ** 2) * min(1, u * 9 + 0.4, (1 - u) * 7 + 0.35)
                cv2.line(m, np.int32(z[i] * 16), np.int32(z[i + 1] * 16), 1 if k == 0 else 0.75, max(1, int(th)), cv2.LINE_AA, 4)
        tooth = np.clip(0.76 + noise(r, 4.2, 2) * 0.62, 0, 1)
        m = np.clip(cv2.GaussianBlur(m, (0, 0), 0.8) * tooth * a, 0, 1)[..., None]
        self.im = self.im * (1 - m) + np.array(color, np.float32) * m

    def save(self, name):
        im = cv2.resize(self.im.clip(0, 255), (W, H), interpolation=cv2.INTER_AREA).round().astype(np.uint8)
        path = ROOT / f'public/diary/cover-{name}.webp'
        Image.fromarray(im).save(path, quality=80, method=6)
        print(name, path.stat().st_size // 1024, 'KB')


def oval(x, y, a, b=None, deg=0, n=60, frm=0.0, to=360.0):
    t = np.deg2rad(np.linspace(frm, to, n))
    p = np.c_[np.cos(t) * a, np.sin(t) * (b or a)]
    c, s = np.cos(np.deg2rad(deg)), np.sin(np.deg2rad(deg))
    return p @ np.array([[c, s], [-s, c]]) + (x, y)


def spine(c, color):
    """책등과 모서리에 덧댄 종이"""
    c.tear([(-40, -40), (74, -40), (70, 200), (76, 420), (69, 620), (75, 840), (-40, 840)], color, 0.8, 5)
    c.tear([(508, -30), (640, -30), (640, 104)], color, 0.8, 5)
    c.tear([(640, 694), (640, 830), (504, 830)], color, 0.8, 5)


def woowacourse():
    """찢은 색종이로 만든 고리 행성. 붉은 조각에서 시작해 초록 조각에 닿습니다."""
    c = Collage((178, 204, 211), 8)
    spine(c, (62, 122, 132))
    c.tear([(108, 470), (240, 424), (420, 446), (640, 398), (640, 560), (400, 590), (250, 566), (112, 596)], (150, 184, 194), 1.3, 9, 0.7)
    ring = lambda k: oval(342, 376, 206 * k, 66 * k ** 1.7, -27)
    c.tear(ring(1.0), (236, 222, 188), 0.55, 5, 0.8, hole=ring(0.83))
    c.tear(oval(342, 376, 112, 108, 12), (49, 118, 130), 0.9, 9)
    # 행성 위의 구름 띠
    c.tear([(252, 330), (330, 312), (420, 322), (428, 340), (340, 338), (258, 352)], (118, 172, 178), 0.8, 4, 0.4)
    # 앞쪽 고리만 행성 위로 한 번 더 지나갑니다.
    f, g = oval(342, 376, 206, 66, -27, 60, 4, 176), oval(342, 376, 171, 48, -27, 60, 176, 4)
    c.tear(np.vstack([f, g]), (236, 222, 188), 0.55, 5, 0.9)
    star = lambda x, y, k: [(x + np.cos(a) * k * q, y + np.sin(a) * k * q) for a, q in ((np.deg2rad(-90 + i * 36), 1 if i % 2 == 0 else 0.46) for i in range(10))]
    c.tear(star(182, 214, 40), (196, 88, 68), 0.45, 4, 0.7)
    c.tear(star(484, 520, 44), (92, 142, 98), 0.45, 4, 0.7)
    c.pencil([(170, 203), (194, 227)], 5, (250, 240, 226)); c.pencil([(194, 203), (170, 227)], 5, (250, 240, 226))
    c.pencil([(468, 520), (480, 533), (502, 505)], 5.4, (250, 240, 226))
    for x, y, k in ((436, 172, 9), (300, 180, 6), (152, 336, 7), (536, 246, 7)):
        c.pencil([(x - k, y), (x + k, y)], 3); c.pencil([(x, y - k), (x, y + k)], 3)
    c.save('woowacourse')


def jobhunt():
    """찢은 종이로 만든 나침반과 아직 끝이 없는 길"""
    c = Collage((225, 199, 158), 14)
    spine(c, (176, 101, 72))
    # 멀어지는 언덕 두 겹
    c.tear([(60, 498), (190, 452), (330, 486), (470, 430), (640, 462), (640, 840), (60, 840)], (201, 160, 112), 1.4, 10, 0.7)
    c.tear([(60, 612), (230, 560), (400, 600), (640, 548), (640, 840), (60, 840)], (180, 130, 90), 1.4, 10, 0.7)
    c.tear(oval(346, 204, 34, 30), (176, 101, 72), 0.5, 5, hole=oval(346, 204, 16, 13))
    c.tear(oval(346, 372, 146, 143, 20), (176, 101, 72), 0.9, 7, 1.2)
    c.tear(oval(346, 372, 116, 114, -10), (244, 235, 215), 0.7, 6, 0.6)
    for a in range(0, 360, 30):
        q = np.deg2rad(a)
        k0 = 86 if a % 90 == 0 else 95
        c.pencil([(346 + np.cos(q) * k0, 372 + np.sin(q) * k0), (346 + np.cos(q) * 104, 372 + np.sin(q) * 104)], 4 if a % 90 == 0 else 2.6)
    t = np.deg2rad(-52)
    u, v = np.array([np.cos(t), np.sin(t)]), np.array([-np.sin(t), np.cos(t)])
    m = np.array([346, 372])
    c.tear([m - u * 84, m + v * 23, m - v * 23], (92, 104, 118), 0.35, 4, 0.8)
    c.tear([m + u * 88, m + v * 24, m - v * 24], (200, 82, 54), 0.35, 4, 0.8)
    c.tear(oval(346, 372, 12), (64, 52, 46), 0.3, 2, 0.6)
    c.save('jobhunt')


def military():
    """찢은 색종이로 만든 방탄모와 그 위에 내려앉은 벚꽃"""
    c = Collage((200, 202, 168), 21)
    spine(c, (106, 112, 68))
    # 부대를 둘러싼 산 두 겹
    c.tear([(60, 486), (170, 424), (270, 470), (400, 398), (520, 452), (640, 412), (640, 840), (60, 840)], (174, 178, 134), 1.4, 10, 0.7)
    c.tear([(60, 606), (220, 566), (390, 604), (640, 552), (640, 840), (60, 840)], (146, 150, 104), 1.4, 10, 0.7)
    # 턱끈은 모자 밑으로 들어갑니다
    u = lambda a, b, y: oval(340, y, a, b, 0, 40, 0, 180)
    c.tear(np.vstack([u(112, 104, 436), u(94, 84, 436)[::-1]]), (112, 88, 62), 0.4, 4, 0.7)
    c.tear([(306, 520), (376, 518), (380, 546), (304, 548)], (150, 118, 82), 0.4, 4, 0.6)
    dome = np.vstack([oval(340, 420, 158, 178, 0, 50, 180, 360), [(500, 446), (420, 468), (340, 474), (258, 468), (180, 446)]])
    c.tear(dome, (106, 114, 70), 0.8, 8, 1.2)
    # 얼룩무늬 천 조각
    c.tear([(196, 400), (206, 346), (240, 298), (292, 262), (318, 276), (300, 312), (262, 330), (264, 366), (232, 384), (224, 412)], (142, 144, 94), 0.9, 3, 0.4)
    c.tear([(392, 446), (384, 404), (420, 384), (432, 350), (474, 346), (492, 400), (494, 446)], (142, 144, 94), 0.9, 3, 0.4)
    c.tear([(292, 452), (300, 420), (338, 404), (352, 372), (380, 366), (376, 400), (350, 426), (352, 452)], (76, 84, 52), 0.9, 3, 0.4)
    # 챙
    c.tear([(160, 432), (250, 454), (340, 460), (432, 454), (522, 430), (528, 456), (436, 484), (340, 492), (246, 484), (156, 458)], (86, 94, 58), 0.6, 6, 1)

    def bloom(x, y, k, deg, color=(238, 186, 190)):
        """끝이 살짝 갈라진 벚꽃잎 다섯 장"""
        for i in range(5):
            a = np.deg2rad(deg + i * 72)
            q = np.array([(0, 0.04), (0.27, 0.34), (0.33, 0.68), (0.19, 0.98), (0, 0.84), (-0.19, 0.98), (-0.33, 0.68), (-0.27, 0.34)]) * k
            c.tear(q @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) + (x, y), color, 0.35, 3, 0.6)
        c.tear(oval(x, y, k * 0.15), (200, 82, 84), 0.25, 2, 0.4)
        for i in range(5):
            a = np.deg2rad(deg + 90 + i * 72)
            c.pencil([(x + np.cos(a) * k * 0.2, y + np.sin(a) * k * 0.2), (x + np.cos(a) * k * 0.46, y + np.sin(a) * k * 0.46)], 2.2)

    bloom(436, 268, 74, 14)
    # 흩날리는 꽃잎
    for x, y, k, deg in ((168, 208, 34, 35), (300, 168, 26, -40), (540, 214, 28, 70), (146, 340, 24, -20)):
        a = np.deg2rad(deg)
        q = np.array([(0, -0.6), (0.34, -0.1), (0.24, 0.5), (0, 0.36), (-0.24, 0.5), (-0.34, -0.1)]) * k
        c.tear(q @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) + (x, y), (238, 186, 190), 0.35, 3, 0.6)
    c.save('military')


def label(name, color, seed, corners):
    """제목을 적는 이름표. 책의 색이 옅게 밴 종이를 손으로 뜯어 냈습니다. 둘레는 비워 두어 표지 위에 얹힙니다."""
    c = Collage((0, 0, 0), seed)
    piece, body = c.tear([(60 + x * 480, 320 + y * 166) for x, y in corners], color, 0.72, 11, 0)
    im = np.dstack([piece, body * 255])[300 * SS:506 * SS, 40 * SS:560 * SS]
    im = cv2.resize(im.clip(0, 255), (520, 206), interpolation=cv2.INTER_AREA).round().astype(np.uint8)
    path = ROOT / f'public/diary/label-{name}.webp'
    Image.fromarray(im, 'RGBA').save(path, quality=82, method=6)
    print('label', name, path.stat().st_size // 1024, 'KB')


def labels():
    label('military', (226, 224, 194), 5, [(0, 0.06), (0.4, 0), (1, 0.08), (0.97, 0.55), (1, 0.98), (0.5, 0.94), (0.02, 1), (0.03, 0.5)])
    label('woowacourse', (221, 229, 222), 23, [(0.02, 0), (0.55, 0.07), (0.98, 0), (1, 0.5), (0.96, 1), (0.45, 0.95), (0, 0.97), (0.03, 0.45)])
    label('jobhunt', (239, 218, 184), 37, [(0, 0.02), (0.5, 0.05), (1, 0), (0.98, 0.45), (1, 0.93), (0.6, 1), (0.03, 0.95), (0, 0.5)])


if __name__ == '__main__':
    for name in sys.argv[1:] or ('military', 'woowacourse', 'jobhunt', 'labels'):
        globals()[name]()
