"""
우테코 영상(scripts/film/woowacourse)의 음악과 효과음. 장면이 바뀌는 때에 맞춰 처음부터 끝까지 이어 쓴 곡입니다.
쓰는 법: python3 scripts/sound/film.py 샘플폴더
- 장면이 시작하는 때는 src/data/woowacourse-film.json 에서 읽습니다. 장면 길이를 바꾸면 node scripts/film/render.mjs --marks 다음에 다시 만듭니다.
- 가락 하나(D E A 로 오르다 멈추는 물음)가 장면마다 옷을 갈아입습니다. 잿빛 방에서는 피아노 한 손, 질문을 삼킬 때는 말끝이 끊기고, 질문을 꺼낼 때부터 끝까지 이어집니다.
- 결과는 scripts/film/woowacourse/score.m4a 입니다. render.mjs 가 영상에 얹습니다.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

import theme
from kit import band, fall, hits, human, noise, rng, seconds, swell, tone
from theme import ROOT, SR, Track, finish, midi

FILM = json.loads((ROOT / 'src/data/woowacourse-film.json').read_text())
AT = FILM['shots']
END = FILM['length']

# ── 악보 ── 구간마다 (끝나는 때, 화음:박, 가락 음:박, 짜임). '-' 는 쉼입니다.
A = AT
SCORE = [
    ('title', A['drop'], 'D:4 G/B:4', 'D5:1.5 E5:1.5 A5:2 F#5:1 E5:2', dict(lead='bell', pad=0.5, arp=0.35)),
    ('grey', A['drop'] + 5.8, 'Bm:4 Bm:2 G:4', '-:1 D4:1.5 E4:1.5 A4:2 -:4', dict(lead='piano', pad=0)),
    ('colour', A['shadow'], 'D:3 A/C#:3 G/B:3', 'F#5:1 E5:1 D5:1 E5:2 A5:1 D5:3', dict(lead='kalimba', pad=1, bass=0.7, arp=0.7)),
    ('shadow', A['boulder'], 'Bm:4 F#/A#:4 D/A:4 E/G#:2 G:2 Em:2 A:2', 'B4:1 D5:1 F#5:1.5 E5:.5 C#5:1 E5:1 A#4:2 D5:1 E5:1 A5:2 G#5:1 B4:1 G5:1 F#5:1 E5:2 C#5:2', dict(lead='clar', pad=0.6, bass=0.9, arp=0.35, beat='tick', gain=1.05)),
    ('boulder', A['swallow'], 'D:4 G/B:4 D:4 A/C#:4 G:2 A:2', 'D5:1 -:1 E5:1 -:1 A5:1 -:1 G5:1 E5:1 D5:1 E5:1 F#5:1 A5:1 E5:1.5 F#5:.5 G5:1 E5:1 D5:2 E5:2', dict(lead='marimba', pad=0.45, bass=1, arp=0.4, beat='walk', gain=1)),
    ('swallow', A['wall'], 'Bm:4 G:4 Em:4 F#:2 Bm:4 G:4', 'D4:1 E4:1 A4:.5 -:3 D4:1 E4:1 A4:.5 -:2 D4:.7 E4:.7 A4:.4 -:4 -:3 B3:2 D4:2', dict(lead='piano', pad=0.35, bass=0.45, beat='clock')),
    ('push', A['wall'] + 8.15, 'Bm:3 Bm/A:3 G:3 G:2 A:3', 'F#4:1 -:2 F#4:1 A4:1 -:1 G4:1 B4:1 D5:1 E5:2 F#5:1 G5:1 A5:1', dict(lead='viola', pad=0.8, bass=0.8, beat='climb')),
    ('bridge', A['scale'], 'D:4 A/C#:4 G/B:2 A:2', 'D5:.7 E5:.7 A5:2.6 F#5:1 E5:3 D5:1 B4:1 E5:2', dict(lead='violin', pad=1.25, bass=1, arp=0.9, beat='full', gain=1.1)),
    ('weigh', A['scale'] + 5.4, 'Em:4 A/C#:3 F#m:2', 'B4:1.5 A4:.5 G4:2 E4:2 -:1 A4:1 C#5:1', dict(lead='clar', pad=0.45, bass=0.4, arp=0.25)),
    ('isla', A['ask'], 'G:4 D/F#:4 Em:2 A:2 D:4', '-:1 D5:1 E5:1 A5:1 G5:1 E5:1 F#5:2 B4:1 D5:1 C#5:2 D5:2 A5:2', dict(lead='kalimba', pad=0.8, bass=0.7, arp=0.6)),
    ('ask', A['ask'] + 10.7, 'G:4 D/F#:4 Em:4 A:4 A:2', '-:2 D5:1 E5:1 A5:2 -:.5 D5:.75 E5:.75 B5:2 A5:1 G5:1 E5:1 D5:1 E5:1 F#5:1 G5:1 A5:1', dict(lead='marimba', pad=0.8, bass=1, arp=0.6, beat='walk')),
    ('open', A['booth'], 'D:3', 'D6:3', dict(lead='violin', pad=1.3, bass=1, arp=1, beat='full')),
    ('booth', A['booth'] + 5.6, 'G:4 A:4 D:2', 'B4:1 D5:1 G5:1 F#5:1 E5:1.5 C#5:.5 A4:1 E5:1 F#5:2', dict(lead='kalimba', pad=0.5, bass=1, arp=0.4, beat='full', gain=0.92)),
    ('stall', A['booth'] + 10.6, 'Gm:4 D/F#:4', '-:1 D4:1.5 E4:1.5 -:4', dict(lead='piano', pad=0.45)),
    ('vow', A['land'], 'G:2 A:2 Bm:2 A/C#:2', 'D5:1 E5:1 A5:2 F#5:1 D5:1 E5:2', dict(lead='violin', pad=0.85, bass=0.8, arp=0.6, beat='tick')),
    ('path', A['land'] + 13.2, 'D:4 A/C#:4 Bm:4 G:4 D/F#:2 Em:2 A:2', 'D5:1 E5:1 A5:2 F#5:1 E5:2 C#5:1 D5:1 F#5:1 B5:1.5 A5:.5 G5:2 D5:1 E5:1 F#5:1 A5:1 G5:1 F#5:1 E5:2', dict(lead='both', pad=0.85, bass=0.9, arp=0.7, beat='walk')),
    ('mine', END, 'D:3 A/C#:3 G/B:3 D:2 G:3 A:2 D:4', 'D5:.8 E5:.7 A5:1.5 B5:1 A5:1 E5:1 G5:1 F#5:1 D5:1 F#5:2 E5:1 D5:1 B4:1 E5:1 C#5:1 D5:4', dict(lead='all', pad=1.3, bass=1, arp=0.8, beat='rise', gain=1.08)),
]
KIND = {'': (0, 4, 7), 'm': (0, 3, 7)}


def chord(name):
    top, _, low = name.partition('/')
    root = top.rstrip('m')
    p = midi(root + '3')
    notes = sorted(((p + i - 50) % 12) + 50 for i in KIND['m' if top.endswith('m') else ''])  # D3 에서 C#4 사이
    bass = midi((low or root) + '2')
    return notes, bass if bass >= 35 else bass + 12


def main():
    src = Path(sys.argv[1])
    v, h = band(src), hits(src)
    seconds(END)
    near, far, fx = Track(), Track(), Track()
    pick = lambda name: h[name][int(rng.integers(len(h[name])))]
    LEAD = dict(bell=(0.5, 12, 2.4), piano=(0.95, 0, 2.2), kalimba=(1.0, 0, 1.8), marimba=(1.15, 0, 1.3))
    start = 0.0
    for name, stop, chords, tune, how in SCORE:
        chords = [(c.split(':')[0], float(c.split(':')[1])) for c in chords.split()]
        tune = [(c.split(':')[0], float(c.split(':')[1])) for c in tune.split()]
        beats = sum(n for _, n in chords)
        # 악보의 박과 가락의 박이 어긋나면 바로 알립니다.
        assert abs(beats - sum(n for _, n in tune)) < 0.05 or name in ('swallow', 'stall', 'grey'), (name, beats, sum(n for _, n in tune))
        beat = (stop - start) / beats
        slow = 1.0 if name != 'mine' else 1.12
        when = lambda b: start + (stop - start) * (b / beats) ** slow
        gain = how.get('gain', 1.0)
        # 가락
        b = 0.0
        for note, n in tune:
            if note != '-':
                p, at, held = midi(note), when(b), when(min(beats, b + n)) - when(b)
                g = gain * (1 + human(0.05)) * (1.05 if b % 2 == 0 else 0.92)
                lead = how['lead']
                if lead in LEAD or lead in ('both', 'all'):
                    for k in ('kalimba', 'piano') if lead == 'both' else ('kalimba', 'marimba') if lead == 'all' else (lead,):
                        size, up, ring = LEAD[k]
                        near.put(at + human(), v[k].play(p + up, held * 0.6 + ring, 0.8), 0.95 * size * g, 0.08)
                if lead in ('clar', 'viola', 'violin') or lead in ('both', 'all'):
                    k = 'violin' if lead in ('both', 'all') else lead
                    size = dict(clar=0.7, viola=1.0, violin=0.85)[k] * (0.55 if lead == 'both' else 1)
                    far.put(at - 0.05, v[k].play(p, held + 0.35, 0.3, 0.1, 0.05), size * g, 0.12)
            b += n
        # 화음
        b = 0.0
        for c, n in chords:
            notes, low = chord(c)
            at, held = when(b), when(b + n) - when(b)
            pad = how.get('pad', 0) * gain
            if pad:
                for i, p in enumerate(notes):
                    far.put(at - 0.12, v['viola' if i < 2 else 'violin'].play(p + (12 if i == 2 or p < 55 else 0), held + 0.75, 0.7, 0.4, 0.05), 0.34 * pad, 0.25 - i * 0.2)
                far.put(at - 0.08, v['cello'].play(low + (12 if low < 38 else 0), held + 0.5, 0.5, 0.25, 0.05), 0.6 * pad, -0.15)
            if how.get('bass'):
                near.put(at + human(), v['bass'].play(low, 1.4, 0.6), 0.9 * how['bass'] * gain)
                if n >= 4:
                    near.put(when(b + 2.5) + human(), v['bass'].play(notes[2] - 12 if notes[2] - 12 > 36 else notes[2], 0.9, 0.5), 0.5 * how['bass'] * gain)
            if how.get('arp'):
                order = [notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[1] + 12]
                for i in range(int(n * 2)):
                    near.put(when(b + i / 2) + human(0.006), v['vibes'].play(order[i % 4], 1.6, 1.0), 0.42 * how['arp'] * gain * (1.1 if i % 4 == 0 else 0.85), -0.3)
                if how['arp'] >= 0.8:
                    for i, p in enumerate((notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[0] + 24, notes[1] + 24)):
                        far.put(at + i * beat / 5, v['harp'].play(p, 2.6, 1.8), 0.3 * gain, 0.3)
            b += n
        # 장단
        kind = how.get('beat')
        n = int(beats)
        for i in range(n * 2 if kind else 0):
            at, q = when(i / 2) + human(0.004), i / (n * 2)
            on = i % 2 == 0
            if kind in ('tick', 'clock') and on:
                near.put(at, pick('wood'), (0.075 if i % 4 else 0.12) * gain, 0.3)
            if kind in ('walk', 'full', 'rise'):
                size = {'walk': 0.8, 'full': 1, 'rise': 0.7 + 0.5 * np.sin(np.pi * min(1, q * 1.4))}[kind]
                near.put(at, h['shake'][(i % 2) * 2 + int(rng.integers(2))], (0.05 if on else 0.075) * size, 0.34)
                if i % 4 == 0:
                    near.put(at, pick('soft'), 0.3 * size, -0.05)
                if kind != 'walk' and i % 4 == 2:
                    near.put(at, pick('clap'), 0.15 * size, -0.12)
                if kind != 'walk' and i % 8 == 7:
                    near.put(at, pick('tap'), 0.16 * size, 0.2)
            if kind == 'climb':
                near.put(at, pick('soft'), 0.08 + 0.34 * q ** 1.6, -0.1)
        start = stop

    # ── 효과음 ── (장면이 시작한 뒤의 초)
    def put(shot, at, sound, gain, pan=0.0):
        fx.put(A[shot] + at, sound, gain, pan)

    whoosh = lambda n, lo=300, hi=2600: noise(n, (lo, hi), (lo * 3, hi * 3), swell)
    def twinkle(shot, at, notes=('A5', 'D6', 'F#6'), gain=0.2, pan=0.2, gap=0.07):
        for i, p in enumerate(notes):
            put(shot, at + i * gap, v['bell'].play(midi(p), 1.8, 1.4), gain, pan)

    pop = lambda f=520: tone(0.12, f, f * 1.7, 4)
    def place(n, at):
        out = np.zeros((int(n * SR), 2))
        s = noise(0.05, (900, 400), (5200, 3000), fall) * rng.uniform(0.2, 1)
        i = min(int(at * SR), len(out) - len(s))
        out[i:i + len(s)] = s
        return out

    crackle = lambda n, k: sum((place(n, rng.uniform(0, n * 0.8) ** 1.2) for _ in range(k)), np.zeros((int(n * SR), 2)))

    # 첫머리
    fx.put(0.6, whoosh(2.6, 500, 1500), 0.1, -0.2)
    twinkle('title', 2.4, ('D6', 'A6', 'D7'), 0.2)
    fx.put(A['drop'] - 0.5, whoosh(1.6), 0.12)
    # 물감 한 방울
    for i, at in enumerate((1.0, 1.25)):
        put('drop', at, pop(420 + i * 90), 0.1, -0.3)
    for i in range(16):
        put('drop', 0.9 + i * 0.13 + human(0.03), pick('wood'), 0.022, 0.1)
    put('drop', 5.15, tone(0.65, 1500, 500, 1.2), 0.05)
    put('drop', 5.8, tone(0.3, 330, 1250, 3.2, 0.7), 0.42)
    put('drop', 5.84, v['kalimba'].play(midi('D5'), 2.4, 1.6), 0.9)
    put('drop', 5.8, whoosh(2.8, 200, 900), 0.22)
    twinkle('drop', 6.1, ('D5', 'F#5', 'A5', 'D6', 'F#6', 'A6'), 0.16, 0.25, 0.13)
    put('drop', 9.4, whoosh(2.4, 600, 2200), 0.07, 0.3)
    # 그림자
    put('shadow', 0.1, whoosh(1.2), 0.1)
    put('shadow', 2.7, tone(1.6, 60, 88, 1.2), 0.5)
    put('shadow', 4.9, noise(3.6, (300, 260), (900, 700), lambda q: 0.5 + 0.5 * np.sin(q * 60)), 0.03, -0.3)
    put('shadow', 5.4, tone(3.0, 92, 46, 1.6), 0.32)
    put('shadow', 10.2, pop(560), 0.16)
    twinkle('shadow', 10.3, ('E6', 'A6'), 0.14)
    # 바위
    put('boulder', -0.05, whoosh(0.9, 180, 700), 0.2)
    put('boulder', 0.75, pick('low'), 0.6)
    for i, at in enumerate((4.1, 5.5, 6.7)):
        put('boulder', at - 0.16, whoosh(0.22, 900, 3000), 0.1, -0.1)
        put('boulder', at, pick('boom'), 0.75 - i * 0.12)
        put('boulder', at, noise(0.5, (260, 160), (4200, 900), fall), 0.4 - i * 0.05)
        put('boulder', at + 0.05, crackle(1.0, 16), 0.2, 0.15)
    for i in range(8):
        put('boulder', 8.75 + i * 0.5, pick('tap'), 0.12, -0.2 + i * 0.05)
        put('boulder', 8.75 + i * 0.5, v['marimba'].play(midi(('D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6')[i]), 0.9, 0.6), 0.36, -0.2 + i * 0.05)
    # 삼킨 질문
    put('swallow', -0.05, whoosh(0.8, 500, 1800), 0.16)
    for i in range(20):
        put('swallow', 0.8 + i * 0.44, whoosh(0.5, 900, 2400), 0.035, 0.4 - (i % 5) * 0.2)
    for at in (1.7, 5.0, 8.0):
        put('swallow', at, pop(500), 0.2, -0.1)
        put('swallow', at + 1.62, tone(0.26, 420, 110, 2.6), 0.55, -0.1)
        put('swallow', at + 1.86, tone(0.2, 170, 82, 2.6), 0.6, -0.1)
    for i in range(7):
        put('swallow', 11.2 + i * 0.24 + human(0.03), pick('wood'), 0.03, -0.2)
    put('swallow', 13.0, whoosh(1.7, 200, 900), 0.16)
    # 벽
    for i in range(4):
        put('wall', 0.55 + i * 0.36, pick('tap'), 0.05)
    for at in (2.62, 3.08):
        put('wall', at, pick('knock'), 0.5, 0.1)
    for i, at in enumerate((4.2, 5.5, 6.8)):
        put('wall', at, noise(0.9, (90, 150), (420, 700), swell), 0.16 + 0.08 * i, 0.1)
    put('wall', 7.3, tone(0.9, 150, 60, 0.6), 0.2)
    put('wall', 7.35, whoosh(0.85, 200, 800), 0.24)
    put('wall', 8.15, pick('boom'), 1.15)
    put('wall', 8.15, noise(1.3, (60, 50), (2600, 400), fall), 0.6)
    put('wall', 8.2, crackle(1.4, 26), 0.2, 0.15)
    twinkle('wall', 9.0, ('D6', 'A6', 'D7'), 0.13)
    for i in range(8):
        put('wall', 11.2 + i * 0.42, pick('tap'), 0.08, 0.1)
    # 저울
    for i in range(9):
        put('scale', 0.55 + i * 0.09, v['bell'].play(midi(('D6', 'F#6', 'A6', 'B6', 'A6', 'F#6', 'D7', 'A6', 'D6')[i]), 1.2, 0.9), 0.07, 0.35)
    put('scale', 1.2, noise(1.3, (700, 900), (1500, 2200), lambda q: swell(q) * (0.6 + 0.4 * np.sin(q * 90))), 0.03)
    put('scale', 12.4, pick('tap'), 0.26)
    put('scale', 5.7, pop(480), 0.2, 0.25)
    twinkle('scale', 12.4, ('D6', 'E6', 'F#6', 'A6', 'B6', 'D7'), 0.13, 0, 0.24)
    # 꺼낸 질문
    put('ask', 0, whoosh(0.9, 500, 1800), 0.14)
    put('ask', 1.1, pop(500), 0.18)
    for i in range(12):
        put('ask', 2.6 + i * 0.5, pick('wood'), 0.035, 0.1)
    put('ask', 2.55, v['bell'].play(midi('A6'), 0.9, 0.6), 0.16)
    for i, at in enumerate((4.4, 6.7, 9.0)):
        put('ask', at, pop(460), 0.22, -0.1)
        put('ask', at, whoosh(1.1, 700, 2600), 0.13)
        put('ask', at + 1.05, pick('tap'), 0.3, 0.2)
        twinkle('ask', at + 1.05, (('D6', 'A6'), ('E6', 'B6'), ('F#6', 'D7'))[i], 0.2)
    for i in range(6):
        put('ask', 8.0 + i * 0.35, noise(0.24, (2400, 2000), (6000, 5200), swell), 0.025, 0.2)
    for i in range(3):
        put('ask', 10.8 + i * 0.09, pick('clap'), 0.2, -0.3 + i * 0.3)
    for i in range(12):
        put('ask', 11.6 + i * 0.16, v['bell'].play(midi(('D6', 'F#6', 'A6', 'B6', 'E6', 'D7')[i % 6]), 1.2, 0.9), 0.06, -0.4 + (i % 5) * 0.2)
    # 데모데이. 사람들의 웅성거림은 말문이 막히는 순간 멀어집니다.
    crowd = Path(ROOT / 'public/about/toon/amb-crowd.m4a')
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', crowd, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    talk = np.frombuffer(raw, np.float32).reshape(-1, 2)[: int(15.3 * SR)].astype(float)
    t = np.arange(len(talk)) / SR
    talk = talk / np.abs(talk).max() * np.interp(t, [0, 1.2, 5.2, 6, 10.4, 11.5, 13.8, 15.2], [0, 1, 1, 0.16, 0.2, 0.8, 0.8, 0])[:, None]
    put('booth', 0, talk, 0.3)
    put('booth', 2.1, pop(500), 0.18, -0.2)
    put('booth', 3.4, pop(420), 0.18)
    put('booth', 5.6, tone(1.6, 105, 52, 1.4), 0.45)
    put('booth', 7.7, pop(440), 0.12, 0.2)
    twinkle('booth', 10.7, ('D6', 'A6'), 0.14)
    put('booth', 12.65, whoosh(1.0, 700, 2400), 0.12)
    twinkle('booth', 13.7, ('E6', 'A6', 'D7'), 0.2)
    put('booth', 13.9, pop(520), 0.16)
    # 내 땅. 자리마다 불이 켜지며 한 음씩 오릅니다.
    put('land', 0.9, whoosh(2.6, 500, 2000), 0.07)
    twinkle('land', 3.0, ('A6', 'D7'), 0.16)
    lit = [2.35, 3.75, 5.1, 6.45, 7.8, 9.2, 10.55, 11.9]
    for at, p in zip(lit, ('D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6')):
        put('land', at, v['kalimba'].play(midi(p), 2.0, 1.4), 0.34, -0.2)
        put('land', at + 0.04, v['bell'].play(midi(p) + 12, 1.8, 1.4), 0.12, -0.2)
    put('land', 13.2, whoosh(3.4, 200, 1100), 0.14)
    put('land', 16.2, pick('low'), 0.6, 0.2)
    put('land', 16.2, noise(0.4, (500, 300), (2400, 1200), fall), 0.1, 0.3)
    twinkle('land', 16.3, ('D6', 'F#6', 'A6', 'D7'), 0.2, 0.3)
    put('land', 16.0, whoosh(3.2, 500, 1800), 0.06, 0.2)

    rms = lambda x: float(np.sqrt((x**2).mean()))
    a, b, c = finish(near, 0.24, 5600, 9000, 1.7), finish(far, 0.4, 4800, 7000), finish(fx, 0.2, 6000, 15000, 1.6)
    a *= 0.075 / rms(a)
    b *= 0.055 / rms(b)
    c *= 0.62
    mix = a + b + c
    # 튀는 곳만 부드럽게 눌러 넘치지 않게 합니다.
    mix = np.tanh(mix * 1.5) / 1.5
    n = len(mix)
    fade = np.interp(np.arange(n) / SR, [0, 0.3, END - 2.2, END], [0, 1, 1, 0])
    mix *= fade[:, None] * 0.9 / np.abs(mix).max()
    print('peak', np.abs(mix).max().round(3), 'rms', round(rms(mix), 3), 'layers', [round(rms(x), 3) for x in (a, b, c)])
    out = ROOT / 'scripts/film/woowacourse/score.m4a'
    out.parent.mkdir(exist_ok=True)
    theme.wavfile.write('/tmp/film.wav', SR, (mix * 32000).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/film.wav', '-c:a', 'aac', '-b:a', '160k', out], check=True)
    Path('/tmp/film.wav').unlink()


main()
