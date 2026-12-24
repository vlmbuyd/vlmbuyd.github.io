"""
군대 일기의 그림 이야기(src/app/diary/story/military.ts)에 깔리는 음악. 소개 페이지의 왈츠와 다른 곡입니다.
느린 걸음 빠르기의 마단조로, 하모니카가 부르고 낮은 북이 발걸음처럼 받칩니다. 씩씩하기보다 담담하게 둡니다.
쓰는 법: python3 scripts/sound/march.py 샘플폴더
- theme.py 처럼 두 겹으로 나눕니다. 하모니카, 피아노, 북이 한 겹, 첼로와 비올라가 다른 한 겹입니다. 장면마다 뒤 겹의 크기만 바꿉니다.
- 결과는 public/about/toon/march-piano.m4a, march-strings.m4a 입니다. 끝에 알려 주는 loop 를 src/app/about/toon/music.ts 의 SONGS 에 적습니다.
"""
import sys
from pathlib import Path

import numpy as np

import theme
from kit import band, hits, human, rng, seconds
from theme import Track, finish, loop, midi, save

BEAT = 60 / 70
TUNE = """
E5:1.5 D5:.5 B4:2 | G4:1 A4:1 B4:2 | A4:1.5 G4:.5 E4:1 G4:1 | A4:4
E5:1.5 D5:.5 B4:2 | D5:1 E5:1 G5:2 | E5:1 D5:1 B4:1 A4:1 | G4:3 -:1
-:4 | B4:1 D5:1 E5:2 | -:4 | A4:1 B4:1 G4:2
G5:1.5 E5:.5 D5:2 | E5:1 D5:1 B4:2 | A4:1 B4:1 D5:1 A4:1 | G4:3 -:1
"""
CHORDS = 'Em Em C D | Em G Am G | C G C D | Em Bm Am G'
LOW = """
E3:4 | D3:4 | C3:3 E3:1 | D3:3 F#3:1
G3:3 F#3:1 | D3:2 G3:2 | C3:4 | B2:2 D3:2
E3:2 G3:2 | B3:3 A3:1 | G3:2 E3:2 | D3:3 F#3:1
G3:2 B3:2 | F#3:3 D3:1 | C3:2 D3:2 | G3:2 B2:2
"""
TONES = {'Em': 'E2 B2 G3', 'G': 'G2 D3 B3', 'C': 'C3 G3 E4', 'D': 'D3 A3 F#4', 'Am': 'A2 E3 C4', 'Bm': 'B2 F#3 D4'}
bars = lambda t: [b.split() for b in t.replace('\n', '|').split('|') if b.strip()]


def main():
    src = Path(sys.argv[1])
    v, h = band(src), hits(src)
    tune, low, chords = bars(TUNE), bars(LOW), CHORDS.replace('|', ' ').split()
    assert len(tune) == len(low) == len(chords) == 16
    for b in tune + low:
        assert sum(float(x.split(':')[1]) for x in b) == 4, b
    seconds(16 * 4 * BEAT)
    front, back = Track(), Track()
    when = lambda b: b * BEAT + 0.02 * np.sin(b * 0.7)
    for bar in range(16):
        part = bar // 4
        at = bar * 4.0
        name = chords[bar]
        root, mid, top = (midi(n) for n in TONES[name].split())
        # 발걸음. 왼발은 조금 무겁고 오른발은 가볍습니다.
        for q, g in ((0, 0.34), (1, 0.15), (2, 0.27), (3, 0.15)):
            front.put(when(at + q) + human(0.012), h['soft'][int(rng.integers(len(h['soft'])))], g * (0.75 if part == 0 else 1), -0.08 if q % 2 else 0.08)
        if part in (1, 3):
            for q in (0.5, 1.5, 2.5, 3.5):
                front.put(when(at + q) + human(0.01), h['shake'][int(rng.integers(4))], 0.016, 0.3)
        # 피아노는 넓게 펼쳐 천천히 짚습니다.
        front.put(when(at) + human(), v['piano'].play(root, 3.6, 1.6), 0.5, -0.1)
        for q, n in ((1, mid), (2, top), (3, mid + 12 if mid < 52 else mid)):
            front.put(when(at + q) + human(0.012), v['piano'].play(n, 2.4, 1.2), 0.32 * (1 + human(0.1)), -0.1)
        b = at
        for x in tune[bar]:
            note, n = x.split(':')
            n = float(n)
            if note != '-':
                p, held = midi(note), n * BEAT
                front.put(when(b) - 0.03, v['harmonica'].play(p, held + 0.12, 0.2, 0.07, 0.03), 0.62 * (1 + human(0.05)), 0.12)
                if part == 3:
                    back.put(when(b) - 0.06, v['viola'].play(p - 12, held + 0.4, 0.4, 0.15, 0.05), 0.5, 0.2)
            b += n
        # 셋째 줄은 하모니카가 쉬는 자리를 피아노가 채웁니다.
        if bar in (8, 10):
            for i, n in enumerate(('E5', 'G5', 'D5', 'B4') if bar == 8 else ('E5', 'D5', 'C5', 'G4')):
                front.put(when(at + i) + human(), v['piano'].play(midi(n), 2.2, 1.2), 0.62, 0.1)
        b = at
        for x in low[bar]:
            note, n = x.split(':')
            back.put(when(b) - 0.07, v['cello'].play(midi(note), float(n) * BEAT + 0.45, 0.45, 0.2, 0.05), 0.85 * (1 + human(0.04)), -0.18)
            b += float(n)
        for i, n in enumerate((mid + 12, top)):
            back.put(when(at) - 0.12, v['viola'].play(n if n < 74 else n - 12, 4 * BEAT + 0.8, 0.8, 0.6, 0.05), 0.24, 0.28 - i * 0.2)
    a, b = finish(front, 0.3, 4600, 6200, 2.0), finish(back, 0.44, 4400, 5600)
    rms = lambda x: float(np.sqrt((x**2).mean()))
    a *= 0.08 / rms(a)
    b *= 0.05 / rms(b)
    print('loop', theme.LOOP, 'peaks', *(np.abs(x).max().round(3) for x in (a, b, a + b)))
    save('march-piano', loop(a), '80k', None)
    save('march-strings', loop(b), '72k', None)


main()
