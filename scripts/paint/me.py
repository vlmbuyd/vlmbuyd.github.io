"""
첫 화면의 작업실에서 움직이는 조각들. 의자에 앉은 뒷모습, 의자, 고양이 밥그릇 같은 소품, 그리고 화면과 허공을 흐르는 코드 글자입니다.
뒷모습은 소개 표지의 나와 같은 사람이어야 하므로 그 인형을 그린 붓(scripts/ink)과 머리색, 뜨개 결, 마른 붓자국을 그대로 씁니다.
손, 소매, 다리, 목도리 자락은 표지의 조각(ink-people.webp)을 그대로 가져다 쓰므로 여기서는 그리지 않습니다.
쓰는 법: python3 scripts/paint/me.py [미리보기.png]
  public/home/night-props.webp, src/components/room/atlas.json, 글자 줄의 길이를 적은 src/components/room/code.json 을 만듭니다.
좌표는 표지와 같은 낙서 칸입니다. 조각마다 (0, 0)이 돌아가는 축이고, 어두운 방의 빛은 화면(painter.ts 의 wash, halo)이 입힙니다.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/ink'))
from brush import OCHRE, PAPER, Sheet, svg  # noqa: E402
from puppet import BLUE, CLAY, HAIRINK, OAT, SAGE, SHEEN, bleed, block, flow, ink, knit, shade, tuft, u  # noqa: E402

PX = 4.6  # 한 칸을 몇 픽셀로 남길지
PIECES = {}


def piece(name, box, seed=5):
    def wrap(f):
        PIECES[name] = (box, seed, f)
        return f
    return wrap


# ── 뒷모습 ───────────────────────────────────────────────────────────
# 뒤통수의 윤곽. (x, y, 다음 점까지 휘는 정도). 표지의 머리처럼 살짝 울퉁불퉁하고, 목덜미에서 네 갈래로 짧게 떨어집니다.
BACK_TIPS = [
    (28, -15, 0.1), (25.4, -9, 0.06), (22.6, -8.6, 0.1), (18.4, -2.2, 0.16), (15.4, -4.6, 0.08), (8.2, 1.6, 0.16), (4.6, -1.6, 0.08), (-4.4, 0.6, 0.16), (-7.6, -2.6, 0.08), (-15.6, -1, 0.18), (-19.4, -6.4, 0.08), (-24.6, -8.8, 0.16), (-27, -14.6, 0.04),
    (-27, -22, -0.2), (-28.8, -34, -0.2), (-23.4, -47.6, -0.2), (-12, -55.6, -0.14), (-3.6, -57, 0.1), (5.4, -60.4, -0.2), (17.4, -55, -0.2), (26.2, -44, -0.2), (28.8, -29, -0.12),
]
BACK_ENDS = [(27, -32), (26.6, -15), (18.6, -5), (8.4, -1), (-4.4, -1.6), (-15.4, -3.4), (-26, -12), (-27, -30), (-22, -46)]


@piece('back-head', (-34, -72, 34, 8), 9)
def _(s):
    """뒤통수. (0, 0)은 목덜미입니다. 가마가 정수리 조금 뒤에 있어 머리칼이 거기서 사방으로 흐릅니다."""
    o = u(tuft(BACK_TIPS))
    s.fill(o, smooth=False, color=HAIRINK)
    top = np.array((6, -50.0))
    flow(s, BACK_ENDS, 150, 3.0, None, 0.05, 1.0, crown=top)
    flow(s, BACK_ENDS, 80, 4.6, None, 0.62, 1.0, crown=top)
    flow(s, BACK_ENDS, 46, 2.2, SHEEN, 0.24, 0.62, crown=top)
    flow(s, [(24, -44), (10, -57), (-8, -55), (-22, -46)], 22, 2.6, None, 0.1, 1.0, crown=top)
    s.line(np.vstack([o, o[:1]]), 5.4, taper=(0, 0), press=0.34, wobble=0.6)
    for d in ('M24.500 -13C27 -27 21 -42 9 -49', 'M16 -7C21 -20 18 -37 8 -48', 'M6 -3C11 -17 11 -34 6 -47', 'M-6 -4C-1 -17 2 -34 4 -47', 'M-17 -7C-15 -21 -8 -38 3 -48', 'M-25 -14C-25 -29 -15 -43 2 -49'):  # 가닥을 나누는 굵은 결
        ink(s, d, 4.0, taper=(0.1, 0.75), press=0.5)
    for d in ('M5 -59C7 -66 12 -69 18 -68', 'M-14 -53C-19 -58 -24 -59 -28 -57'):  # 표지에서도 삐쳐 있는 두 가닥
        ink(s, d, 2.8, taper=(0.05, 0.8), press=0.4)


@piece('back-coat', (-34, -84, 34, 20), 11)
def _(s):
    """검은 외투를 입은 등. (0, 0)은 엉덩이이고 밑단이 그 아래로 내려옵니다. 어깨는 둥글게 흘러내립니다."""
    d = 'M-9 -80C-15 -77 -23 -74 -26.500 -66C-28.500 -58 -25.500 -44 -23.600 -30C-22.600 -20 -24 -4 -25.500 13C-12 16.500 12 16.500 25.500 13C24 -4 22.600 -20 23.600 -30C25.500 -44 28.500 -58 26.500 -66C23 -74 15 -77 9 -80Z'
    p = svg(d, u)
    s.fill(p, black=True, smooth=False)
    for x0, x1, n, w in ((-24, 24, 40, 1.4), (-24, -14, 9, 1.9), (14, 24, 8, 1.9)):  # 표지의 외투와 같은 마른 붓자국. 어깨에서 밑단으로 흐릅니다
        s.hatch(u([(x0 * 0.94, -74 + abs(x0) * 0.2), (x0, -48), (x0 * 0.92, -20), (x0, 12)]), u([(x1 * 0.94, -74 + abs(x1) * 0.2), (x1, -48), (x1 * 0.92, -20), (x1, 12)]), n, w, white=True, trim=0.95, jitter=3)
    for d in ('M0.500 -70C0 -48 0.800 -22 0 12', 'M-17 -70C-20 -60 -20.500 -50 -18.500 -40', 'M17 -70C20 -60 20.500 -50 18.500 -40'):  # 등 가운데 솔기와 소매 선
        s.line(svg(d, u), 2.2, white=True, taper=(0.2, 0.3), press=0.5)
    for d in ('M-22 -33C-15 -28 -9 -27 -4 -28.500', 'M22 -30C15 -25 10 -24 5 -25.500', 'M-21 -20C-15 -16 -11 -15.500 -7 -16.500', 'M21 -17C16 -13.500 12 -13 9 -14'):  # 허리에 잡힌 주름
        s.line(svg(d, u), 2.4, white=True, taper=(0.1, 0.7), press=0.5)


@piece('back-wrap', (-25, -17, 25, 13), 10)
def _(s):
    """목을 두 번 두른 목도리의 뒤쪽. (0, 0)은 목덜미입니다."""
    top = 'M-19 -5C-14 -12.500 14 -12.500 19 -5C21 -2 19.500 1.500 16 3C6 6 -6 6 -16 3C-19.500 1.500 -21 -2 -19 -5Z'
    low = 'M-20.500 -1C-11 4.500 11 4.500 20.500 -1C23 3 20 8 13 9.500C4 11.500 -6 11.500 -14 9C-20.500 7.500 -23 3 -20.500 -1Z'
    for d, a, b, n in ((top, [(-19, -5), (-9, -11), (9, -11), (19, -5)], [(-18, 1.5), (-7, 5), (7, 5), (18, 1.5)], 5), (low, [(-21, -0.5), (-9, 4), (9, 4), (21, -0.5)], [(-19, 7), (-7, 11), (7, 11), (18, 7.5)], 4)):
        p = svg(d, u)
        s.fill(p, smooth=False)
        s.tint(p, OCHRE, smooth=False, dry=0.05)
        knit(s, a, b, n, 2.5)
        s.line(p, 6.4, taper=(0.02, 0.03), press=0.35, wobble=0.9)
    ink(s, 'M-12 -8.500C-5 -10.500 4 -10.500 10 -9M-9 7.500C-3 9 4 9 9 8', 2.6, taper=(0.3, 0.5), press=0.5)


@piece('back-shoe', (-11, -12, 11, 6), 6)
def _(s):
    """뒤에서 본 운동화. (0, 0)은 발목입니다."""
    block(s, 'M-6 -8C-3 -10 3 -10 6 -8C8 -4 8.500 0 8 2.500L-8 2.500C-8.500 0 -8 -4 -6 -8Z', w=6)
    ink(s, 'M-8 0.200C-3 1 3 1 8 0.200M0 -9L0 -1', 3)


# ── 의자. 등받이가 낮아 목도리와 머리가 가려지지 않습니다 ──
SEAT, METAL = (168, 96, 112), (150, 152, 176)


@piece('chair-back', (-27, -40, 27, 8), 21)
def _(s):
    """(0, 0)은 앉는 판과 이어지는 자리입니다."""
    block(s, 'M-3 -10L3 -10L4 6L-4 6Z', METAL)
    p = block(s, 'M-16 -35C-7 -38 7 -38 16 -35C22 -33 24 -27 23 -19C22 -11 18 -7 12 -6C5 -5 -5 -5 -12 -6C-18 -7 -22 -11 -23 -19C-24 -27 -22 -33 -16 -35Z', SEAT, 7, shift=(0, 0))
    s.hatch(u([(-21, -22), (-7, -20), (7, -20), (21, -22)]), u([(-13, -8), (-4, -7), (4, -7), (13, -8)]), 24, 2, trim=0.7, jitter=3)
    ink(s, 'M-17 -29C-7 -32 7 -32 17 -29M-15 -13.500C-6 -11 6 -11 15 -13.500', 3, press=0.5)
    return p


@piece('chair-seat', (-31, -11, 31, 12), 22)
def _(s):
    block(s, 'M-24 -6C-12 -9 12 -9 24 -6C29.500 -3 29.500 4 25 7C12 10 -12 10 -25 7C-29.500 4 -29.500 -3 -24 -6Z', SEAT, 7, shift=(0, 0))
    s.hatch(u([(-24, 1), (-8, 3), (8, 3), (24, 1)]), u([(-23, 6), (-8, 8), (8, 8), (23, 6)]), 12, 2, trim=0.8)
    s.hatch(u([(-24, -2), (-8, -4), (8, -4), (24, -2)]), u([(-24, 0), (-8, -2), (8, -2), (24, 0)]), 4, 2, white=True, trim=0.8)


@piece('chair-base', (-33, -40, 33, 8), 23)
def _(s):
    """가스 기둥과 다섯 갈래 바퀴 발. (0, 0)은 바닥입니다."""
    block(s, 'M-2.600 -36L2.600 -36L3 -12L-3 -12Z', METAL, 5)
    for x, y in ((-26, -5), (26, -5), (-15, -1), (15, -1), (0, 1)):
        block(s, f'M{-2.5 if x <= 0 else 0} -15L{2.5 if x >= 0 else 0} -15L{x + 2} {y - 3}L{x - 2} {y - 3}Z' if x else 'M-2.500 -15L2.500 -15L2 -3L-2 -3Z', METAL, 5)
        o = u([(x + 3.2 * np.cos(a), y + 3.4 * np.sin(a)) for a in np.linspace(0, 6.3, 20)])
        s.fill(o, black=True)
        s.line(u([(x - 1, y - 1.4), (x + 0.6, y - 1.8)]), 3, white=True)


# ── 소품 ─────────────────────────────────────────────────────────────
@piece('bowl', (-15, -13, 15, 4), 31)
def _(s):
    """고양이 밥그릇"""
    block(s, 'M-11 -7L11 -7L13 1L-13 1Z', CLAY, 6)
    p = u([(11 * np.cos(a), -7 + 2.6 * np.sin(a)) for a in np.linspace(0, 6.3, 28)])
    s.fill(p, black=True)
    s.line(p, 5, taper=(0, 0))
    ink(s, 'M-3.500 -4L-3 -1.500M-1 -3.600C1 -4.400 2.400 -2 0 -1.200M4 -4L3.400 -1.500', 3)


@piece('food', (-13, -9, 13, 4), 32)
def _(s):
    """그릇에 담긴 밥. (0, 0)은 그릇의 윗면입니다."""
    r = s.rng
    for y in (0.6, -1.4, -3.2):
        for x in np.arange(-8.5 + (0.6 - y) * 1.5, 8.6 - (0.6 - y) * 1.5, 2.9):
            q = u([(x + 1.9 * np.cos(a) + r.normal() * 0.1, y + r.normal() * 0.2 + 1.5 * np.sin(a)) for a in np.linspace(0, 6.3, 14)])
            s.fill(q)
            s.tint(q, (188, 132, 84), smooth=False)
            s.line(q, 3, taper=(0, 0))


@piece('tin', (-9, -16, 9, 5), 33)
def _(s):
    """사료 통. (0, 0)은 손으로 쥐는 가운데입니다."""
    block(s, 'M-6 -9L6 -9L5.500 2.500C2 4 -2 4 -5.500 2.500Z', SAGE, 6)
    block(s, 'M-6.500 -12L6.500 -12L6.500 -8.500L-6.500 -8.500Z', OAT, 5)
    o = u([(2.6 * np.cos(a), -2.6 + 2.6 * np.sin(a)) for a in np.linspace(0, 6.3, 16)])
    s.fill(o)
    s.line(o, 3, taper=(0, 0))


@piece('can', (-20, -18, 24, 12), 34)
def _(s):
    """물뿌리개. (0, 0)은 손잡이를 쥐는 자리이고 주둥이가 오른쪽을 봅니다."""
    block(s, 'M-1 -1C7 -3 14 -10 19 -14L22 -11C17 -4 12 4 4 6Z', BLUE, 6)
    block(s, 'M-12 -6L4 -6L6 9L-14 9Z', BLUE, 6)
    ink(s, 'M-10 -6C-9 -16 2 -16 3 -6', 7, taper=(0, 0))
    shade(s, [(-11, 2), (-6, 2), (-1, 2), (4, 2)], [(-12, 8), (-6, 8), (0, 8), (5, 8)], 8)


@piece('book', (-20, -20, 22, 6), 35)
def _(s):
    """옆에서 본 펼친 책. 표지가 이쪽을 봅니다. (0, 0)은 책등 아래입니다."""
    block(s, 'M0 1C5 -2 12 -4 18 -4L20 -17C14 -17.500 7 -16 2 -13Z', PAPER, 5)
    for i in range(3):
        ink(s, f'M{4.5 + i * 0.4} {-3.6 - i * 3.2}C9 {-6 - i * 3.2} 13 {-7 - i * 3.2} 17 {-7 - i * 3}', 2)
    block(s, 'M0 1C-5 -3 -11 -4.500 -16 -4L-15 -17.500C-9 -18 -2 -16 2 -13Z', (128, 104, 168), 6)
    ink(s, 'M-11.500 -14C-8 -14 -5 -13 -2.500 -11.500', 3.6)


@piece('page', (-2, -16, 20, 4), 36)
def _(s):
    """넘어가는 책장"""
    block(s, 'M0 0C5 -3 12 -4 17 -4L18 -14C12 -14.500 5 -13 1 -11Z', PAPER, 3.6)


@piece('feather', (-6, -8, 22, 8), 37)
def _(s):
    """낚싯대 끝의 깃털. (0, 0)에 줄을 묶습니다."""
    for d, c in (('M0 0C5 -7 13 -7 19 -4C14 0 6 2 0 0Z', (232, 146, 170)), ('M0 0C5 5 12 7 18 4C13 0 6 -2 0 0Z', (150, 196, 232))):
        block(s, d, c, 4.4)
        ink(s, 'M0 0C6 -1 12 -2 16 -2' if 'C5 -7' in d else 'M0 0C6 1.500 11 3 15 3', 2)
    o = u([(1.8 * np.cos(a), 1.8 * np.sin(a)) for a in np.linspace(0, 6.3, 12)])
    s.fill(o, color=OCHRE)
    s.line(o, 3, taper=(0, 0))


@piece('mister', (-15, -36, 15, 5), 41)
def _(s):
    """가습기. 물방울 모양 통에서 김이 나옵니다. (0, 0)은 바닥입니다."""
    block(s, 'M-3 -31C-4 -25 -11 -20 -12 -11C-13 -3 -9 2 0 2C9 2 13 -3 12 -11C11 -20 4 -25 3 -31Z', (214, 218, 232), 6)
    s.tint(svg('M-12.300 -8C-6 -6 6 -6 12.300 -8C12.500 -2 8 2 0 2C-8 2 -12.500 -2 -12.300 -8Z', u), (126, 206, 232), smooth=False)
    ink(s, 'M-12.300 -8C-6 -6 6 -6 12.300 -8M-3.400 -30C-1 -28.800 1 -28.800 3.400 -30', 4)
    ink(s, 'M-6.500 -18C-8 -15.500 -8.800 -13.500 -9 -11.500', 3, press=0.5)


@piece('lava', (-14, -52, 14, 5), 42)
def _(s):
    """라바 램프. 유리 속 방울은 화면이 움직입니다. (0, 0)은 바닥입니다."""
    block(s, 'M-5 -39L5 -39L9.500 -14L-9.500 -14Z', (92, 40, 74), 5)
    block(s, 'M-5.500 -39L5.500 -39L4 -48L-4 -48Z', METAL, 5)
    block(s, 'M-9.800 -14L9.800 -14L6 -5L10 2L-10 2L-6 -5Z', METAL, 5)


@piece('clock', (-19, -15, 19, 4), 43)
def _(s):
    """숫자가 빛나는 작은 시계. (0, 0)은 바닥입니다."""
    block(s, 'M-16 -12C-6 -13 6 -13 16 -12L16.500 1L-16.500 1Z', (110, 84, 72), 5)
    s.fill(svg('M-13.500 -9.800L13.500 -9.800L13.500 -1.200L-13.500 -1.200Z', u), black=True, smooth=False)


@piece('note', (-6, -10, 8, 5), 38)
def _(s):
    """떠오르는 음표. 색은 화면이 입힙니다."""
    s.fill(u([(-1.6 + 3 * np.cos(a), 1.6 + 2.2 * np.sin(a)) for a in np.linspace(0, 6.3, 18)]))
    for d in ('M1.200 1.600L1.200 -8', 'M1.200 -8C2.200 -5 5.400 -5 5 -1.500'):
        o = s.ribbon(svg(d, u), 7, taper=(0, 0.3), wobble=0.3)
        s.fill(o, smooth=False)


# ── 흐르는 코드. 저마다 제 색을 가진 한 줄짜리 띠입니다 ────────────────
CODE = '''
import { useEffect, useRef, useState } from 'react'
import { play } from './puppet/run'
import type { Post } from '@/types'
export default function Room({ children }: Props) {
  const world = useRef<HTMLDivElement>(null)
  const [mood, setMood] = useState<Mood>('calm')
  useEffect(() => {
    const show = new Desk({ mood: setMood })
    if (!canvas.current) return
    return () => stop()
  }, [])
  return <canvas ref={actors} className={s.live} />
}
export const ease = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
type Pose = { lean: number; nod: number; hand: Pt }
for (const post of posts) {
  const tags = new Set(post.tags)
  if (tags.has('react')) picked.push(post)
  score += 12.5 * weight[post.slug]
}
async function deploy(branch = 'main') {
  await build({ minify: true, target: 'es2022' })
  const res = await fetch('/api/release', { method: 'POST' })
  if (!res.ok) throw new Error('retry in 3s')
  console.log('shipped at dawn')
}
// keep the motion quiet
while (frame < 1440) step(1 / 120)
const { data, isLoading } = useQuery({ queryKey: ['cats'] })
.town { inset: 0; will-change: transform }
.live { mask-image: linear-gradient(#000 70%, transparent) }
@media (prefers-reduced-motion: reduce) { animation: none }
git commit -m "Soften the back-view typing"
expect(screen.getByRole('button')).toBeVisible()
export type Cat = 'nap' | 'groom' | 'type' | 'jump'
'''.strip('\n').split('\n')
NUMBERS = ['0194 2210 7745 0093 1187 6620 0418', '1.618 0.577 2.718 3.141 1.414 0.693', '0xA9 0x3F 0x00 0xC4 0x71 0xE8 0x1B 0x5D', '1011 0010 1110 0001 0100 1101 0110', '37.5665 126.9780 23:58:04 00:00:01', '88 12 04 61 07 93 25 40 18 56 33 79']
TONE = {'key': '#ff6fae', 'type': '#b79bff', 'fn': '#63dcff', 'str': '#ffd08a', 'num': '#ff9f7a', 'sym': '#7f8ccc', 'txt': '#cdd4ff', 'note': '#6b74ac', 'tag': '#74a4ff'}
WORDS = re.compile(r"(?P<note>//.*)|(?P<str>'[^']*'|\"[^\"]*\")|(?P<key>\b(?:import|from|export|default|function|const|return|if|for|of|new|type|async|await|throw|while|true|null|git|commit)\b|@media)|(?P<num>0x\w+|\b\d[\d.:%]*)|(?P<fn>\b[a-z]\w*(?=\())|(?P<type>\b[A-Z]\w*)|(?P<tag></?[a-z]+|\.\w[\w-]*)|(?P<txt>\w+)|(?P<sym>\S)|\s+")


def text(line, size=17):
    """글자 한 줄. 둘레에 옅은 빛이 번집니다."""
    font = ImageFont.truetype('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Medium.ttf', size)
    step = font.getlength('m')
    w, h = round(step * len(line)) + 2, size + 11
    im = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(im)
    for m in WORDS.finditer(line):
        if m.lastgroup:
            for i, ch in enumerate(m.group()):
                d.text((1 + (m.start() + i) * step, h / 2), ch, TONE[m.lastgroup], font, 'lm')
    a = np.asarray(im).astype(np.float32)
    g = np.asarray(im.filter(ImageFilter.GaussianBlur(3.2))).astype(np.float32)
    k = np.clip(g[..., 3:] * 0.7, 0, 255) / 255
    t = a[..., 3:] / 255
    out = t + k * (1 - t)
    rgb = (a[..., :3] * t + g[..., :3] / np.maximum(g[..., 3:] / 255, 1e-3) * (g[..., 3:] > 1) * k * (1 - t)) / np.maximum(out, 1e-3)
    return np.dstack([np.clip(rgb, 0, 255), out * 255]).round().astype(np.uint8)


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
    rows = [(len(q) - len(q.lstrip()), q.strip()) for q in CODE] + [(0, q) for q in NUMBERS]
    for i, (_, q) in enumerate(rows):
        art.append((f'code-{i}', text(q), {'core': 1}))
    width, pad, x, y, row = 1200, 5, 0, 0, 0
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
    Image.fromarray(sheet).save(ROOT / 'public/home/night-props.webp', quality=76, method=6, alpha_quality=80)
    (ROOT / 'src/components/room/atlas.json').write_text(json.dumps(atlas, separators=(',', ':')).replace('},"', '},\n"') + '\n')
    (ROOT / 'src/components/room/code.json').write_text(json.dumps([[a, len(q)] for a, q in rows], separators=(',', ':')) + '\n')


main()
