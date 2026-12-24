"""
소개 페이지 이야기에 깔리는 음악. 직접 쓴 짧은 왈츠를 피아노와 현, 두 겹으로 나눠 만듭니다.
산책하는 정도의 빠르기로, 콘트라베이스와 작은 기타처럼 뜯는 소리가 쿵작작을 받치고 셰이커와 마림바가 거듭니다. 애틋하기보다 평범한 하루처럼 들리게 둡니다.
쓰는 법: python3 scripts/sound/theme.py 샘플폴더 [--wav 폴더]
- 샘플폴더에는 VCSL 과 VSCO-2-CE 저장소(모두 CC0)를 받아 둡니다. 피아노는 Upright Piano, Knight, 뜯는 소리는 Strumstick 과 Solo Contrabass(Pizz), 마림바와 글로켄슈필과 Shaker, Small, 현은 Cello Section 과 Violin Section, 하프는 KSHarp 를 씁니다.
- 결과는 public/about/toon/theme-piano.m4a, theme-strings.m4a, note.m4a 입니다. 앞의 것에는 현을 뺀 나머지가 모두 들어 있습니다. 두 겹은 길이가 같아 함께 틀고, 장면에 따라 현의 크기만 바꿉니다(src/app/about/toon/music.ts).
- 되감는 자리가 튀지 않게 앞뒤로 PAD 만큼 서로의 소리를 덧댔습니다. LOOP 가 바뀌면 music.ts 의 숫자도 바꿉니다.
필요한 것: numpy, scipy, ffmpeg
"""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.ndimage import map_coordinates
from scipy.signal import butter, fftconvolve, sosfilt

ROOT = Path(__file__).resolve().parents[2]
SR = 44100
BEAT = 60 / 112
PAD = 0.25
rng = np.random.default_rng(3)
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', name)
    return STEP[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)


# ── 악보 (3/4, 사장조, 서른두 마디) ──
# 한 마디씩 '음:박' 으로 적습니다.
TUNE = """
D5:2 B4:1 | A4:2 D5:1 | G5:1.5 F#5:.5 E5:1 | E5:1 D5:2 | D5:1 E5:1 G5:1 | E5:1 C5:1 A4:1 | G4:1 A4:1 D5:1 | A4:3
D5:2 B4:1 | A4:2 D5:1 | G5:1.5 F#5:.5 E5:1 | E5:1 D5:1 E5:1 | G5:2 B5:1 | A5:1 G5:1 E5:1 | D5:1 C5:1 A4:1 | G4:3
B4:1 E5:1 G5:1 | F#5:2 D5:1 | E5:1 G5:1 C6:1 | B5:2 G5:1 | A5:1 G5:1 E5:1 | D5:2 G5:1 | E5:1 F#5:.5 G5:.5 E5:1 | D5:3
D5:2 B4:1 | A4:2 D5:1 | G5:1.5 F#5:.5 E5:1 | E5:1 D5:2 | Eb5:1 D5:1 C5:1 | B4:1 D5:1 G5:1 | C5:1 B4:1 A4:1 | G4:3
"""
CHORDS = """
G2 D3 B3 | F#2 D3 A3 | E2 B2 G3 | C3 G3 E4 | B2 D3 G3 | A2 E3 C4 | D3 A3 G3 | D3 A3 F#3
G2 D3 B3 | F#2 D3 A3 | E2 B2 G3 | C3 G3 E4 | B2 G3 D4 | C3 G3 E4 | D3 A3 C4 | G2 D3 B3
E2 B2 G3 | B2 F#3 D4 | C3 G3 E4 | B2 G3 D4 | A2 E3 C4 | B2 G3 D4 | C3 G3 E4 | D3 A3 F#4
G2 D3 B3 | F#2 D3 A3 | E2 B2 G3 | C3 G3 E4 | C3 G3 Eb4 | D3 G3 B3 | D3 A3 C4 | G2 D3 B3
"""
CELLO = """
B3:3 | A3:3 | G3:3 | E3:2 G3:1 | G3:3 | C4:2 B3:1 | A3:3 | F#3:3
B3:2 G3:1 | F#3:2 A3:1 | B3:3 | C4:2 B3:1 | D4:3 | C4:3 | A3:2 F#3:1 | B3:3
G3:1 B3:1 E4:1 | D4:3 | E4:3 | D4:2 B3:1 | C4:1 D4:1 E4:1 | D4:3 | E4:2 C4:1 | D4:2 C4:1
B3:3 | A3:2 D4:1 | G3:1 B3:1 E4:1 | E4:3 | Eb4:3 | D4:3 | C4:2 A3:1 | B3:3
"""
PADS = """
D4 G4 | D4 F#4 | B3 G4 | C4 G4 | D4 G4 | C4 E4 | D4 G4 | D4 F#4
D4 G4 | D4 F#4 | B3 G4 | E4 G4 | D4 G4 | E4 G4 | C4 F#4 | D4 G4
E4 G4 | D4 F#4 | E4 G4 | D4 G4 | E4 G4 | D4 G4 | E4 G4 | D4 F#4
D4 G4 | D4 F#4 | B3 G4 | E4 G4 | Eb4 G4 | D4 G4 | C4 F#4 | D4 G4
"""
bars = lambda text: [b.split() for b in text.replace('\n', '|').split('|') if b.strip()]
BARS = len(bars(TUNE))


def beat_at():
    """박마다의 시각. 여덟 마디 끝에서 숨을 고르듯 조금 느려집니다."""
    t, out = 0.0, []
    for i in range(BARS * 3 + 1):
        out.append(t)
        bar, b = divmod(i, 3)
        slow = 1 + 0.05 * np.sin(np.pi * ((bar % 4) + b / 3) / 4) * -0.5
        if bar % 8 == 7:
            slow += 0.025 + 0.025 * b
        t += BEAT * slow
    return np.array(out)


BEATS = beat_at()
LOOP = round(BEATS[-1] * SR) / SR
when = lambda b: float(np.interp(b, np.arange(len(BEATS)), BEATS))


# ── 악기 ──
def read(path):
    rate, v = wavfile.read(path)
    v = v.astype(np.float32) / np.iinfo(v.dtype).max if v.dtype.kind == 'i' else v.astype(np.float32)
    v = v if v.ndim == 2 else np.stack([v, v], 1)
    loud = np.abs(v).max(1)
    on = int(np.argmax(loud > loud.max() * 0.03))
    return rate, v[max(0, on - int(rate * 0.004)):]


def pitch(rate, v, near):
    """실제로 울리는 높이(MIDI). 이름에 적힌 음에서 어긋난 만큼을 잽니다. 피아노와 활로 켜는 현은 이름이 한 옥타브 낮게 적혀 있습니다."""
    x = v[int(rate * 0.2):int(rate * 0.2) + 32768].mean(1)
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 19))
    f = 440 * 2 ** ((near - 69) / 12)
    k = np.linspace(-0.6, 0.6, 121)
    score = np.zeros(len(k))
    for h in (1, 2, 3, 4):
        at = f * h * 2 ** (k / 12) * (1 << 19) / rate
        score += np.interp(at, np.arange(len(spec)), spec) / (spec[int(at[0]):int(at[-1]) + 1].max() + 1e-9)
    return near + float(k[np.argmax(score)])


class Voice:
    def __init__(self, files, shift=0, even=0.05):
        self.notes = {}
        for f in files:
            m = re.search(r'_([A-G]#?)(-?\d)(?:_|\.)', f.name)
            rate, v = read(f)
            p = pitch(rate, v, midi(m[1] + m[2]) + shift)
            loud = np.sqrt((v[int(rate * 0.04):int(rate * 0.7)] ** 2).mean())
            self.notes[p] = (rate, v * even / (loud + 1e-9))  # 건반마다 다른 크기를 고르게

    def play(self, note, length, fade=0.35, attack=0.0, skip=0.0):
        p = min(self.notes, key=lambda q: abs(q - note))
        rate, v = self.notes[p]
        speed = 2 ** ((note - p) / 12) * rate / SR
        n = int(length * SR)
        pos = skip * rate + np.arange(n) * speed
        n = min(n, int(np.searchsorted(pos, len(v) - 2)))
        out = np.stack([map_coordinates(v[:, c], [pos[:n]], order=3, prefilter=False) for c in (0, 1)], 1)
        env = np.ones(n)
        k = min(n, int(fade * SR))
        env[n - k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
        if attack:
            k = min(n, int(attack * SR))
            env[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
        return out * env[:, None]


class Track:
    def __init__(self):
        self.buf = np.zeros((int((LOOP + 9) * SR), 2))

    def put(self, at, sound, gain=1.0, pan=0.0):
        i = max(0, int(at * SR))
        s = sound[: len(self.buf) - i] * gain * np.array([1 - max(0, pan), 1 + min(0, pan)])
        self.buf[i:i + len(s)] += s


def room(seconds, dark, seed):
    """작은 연주실의 울림"""
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    v = r.normal(size=(n, 2)) * (np.exp(-t * 6.9 / seconds) * np.clip(t / 0.012, 0, 1))[:, None]
    v = sosfilt(butter(2, [160, dark], 'band', fs=SR, output='sos'), v, axis=0)
    return v / np.sqrt((v**2).sum(0))


def finish(track, wet, dark, cut, size=2.6):
    v = track.buf
    v = sosfilt(butter(1, cut, 'low', fs=SR, output='sos'), v, axis=0)
    ir = room(size, dark, 5)
    rev = np.stack([fftconvolve(v[:, c], ir[:, c]) for c in (0, 1)], 1)[: len(v)]
    v = v + rev * wet
    n = int(round(LOOP * SR))
    out = v[:n].copy()
    out[: len(v) - n] += v[n:]  # 끝의 여운이 처음으로 이어집니다
    return out


def loop(v):
    k = int(PAD * SR)
    return np.concatenate([v[-k:], v, v[:k]])


def save(name, v, rate, wavs):
    path = (wavs or Path('/tmp')) / f'{name}.wav'
    wavfile.write(path, SR, (np.clip(v, -1, 1) * 32000).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', ROOT / f'public/about/toon/{name}.m4a'], check=True)
    if not wavs:
        path.unlink()


def main():
    src = Path(sys.argv[1])
    wavs = Path(sys.argv[sys.argv.index('--wav') + 1]) if '--wav' in sys.argv else None
    knight = src / 'VCSL/Chordophones/Zithers/Upright Piano, Knight/Sustains'
    soft = Voice([f for f in knight.glob('Player_vl1*') if '7' not in f.name], 12)
    strings = src / 'VSCO-2-CE/Strings'
    cello = Voice(list((strings / 'Cello Section/susvib').glob('*_v1_1.wav')), 12)
    violin = Voice(list((strings / 'Violin Section/susVib').glob('*_v1.wav')), 12)
    harp = Voice(list((strings / 'Harp').glob('*_mf.wav')))
    struck = src / 'VCSL/Idiophones/Struck Idiophones'
    stick = Voice(list((src / 'VCSL/Chordophones/Composite Chordophones/Strumstick/Finger').glob('*Str*_vl2_*.wav')), 12)
    bass = Voice(list((strings / 'Solo Contrabass/Pizz').glob('*_v1_rr1.wav')), 12)
    marimba = Voice(list((struck / 'Marimba').glob('*_soft_01.wav')), 12)
    bell = Voice(list((struck / 'Glockenspiel').glob('glock_soft_*.wav')), 12)
    shakes = [[read(f) for f in sorted((struck / 'Shaker, Small').glob(f'Mid_ShakerLowFaster_{d}_*.wav'))] for d in ('Down', 'Up')]
    if '--tune' in sys.argv:
        for n, v in (('piano', soft), ('cello', cello), ('violin', violin), ('harp', harp), ('stick', stick), ('bass', bass), ('marimba', marimba), ('bell', bell)):
            print(n, [round(p, 2) for p in sorted(v.notes)])

    piano, bow = Track(), Track()
    human = lambda s=0.009: rng.normal() * s
    fold = lambda n, low, high: n + 12 * max(0, -((n - low) // 12)) if n < low else n - 12 * max(0, -((high - n) // 12)) if n > high else n

    def shake(at, side, gain):
        rate, v = shakes[side][int(rng.integers(2))]
        n = min(int(len(v) * SR / rate), int(0.22 * SR))
        s = np.stack([np.interp(np.arange(n) * rate / SR, np.arange(len(v)), v[:, c]) for c in (0, 1)], 1) / np.abs(v).max()
        s *= np.linspace(1, 0, n)[:, None] ** 0.7
        piano.put(at, s, gain, 0.34)

    for bar, (tune, chord, low, pad) in enumerate(zip(bars(TUNE), bars(CHORDS), bars(CELLO), bars(PADS))):
        part = bar // 8
        last = bar % 8 == 7
        swell = 0.9 + 0.14 * np.sin(np.pi * ((bar % 8) + 0.5) / 8)
        root, mid, top = (midi(c) for c in chord)
        # 노래. 피아노가 짧게 끊어 부르고, 셋째 줄에서는 마림바가 이어받습니다.
        b = bar * 3.0
        for x in tune:
            name, n = x.split(':')
            n = float(n)
            note = midi(name)
            strong = 1.0 if b % 3 == 0 else 0.82
            held = when(b + n) - when(b)
            g = swell * strong * (1 + human(0.05))
            piano.put(when(b) + human() + 0.008, soft.play(note, held * 0.9 + 0.35, 0.5), (0.4 if part == 2 else 0.86) * g, 0.1)
            if part == 2 or (part == 3 and n < 2):
                piano.put(when(b) + human(), marimba.play(note, 1.1, 0.6), (0.95 if part == 2 else 0.36) * g, -0.2)
            b += n
        # 쿵. 가끔 셋째 박에서 다음 마디로 걸어갑니다.
        piano.put(when(bar * 3) + human(), bass.play(fold(root, 35, 47), 1.3, 0.5), 0.92 * swell, 0)
        if bar % 4 == 3 and not last:
            piano.put(when(bar * 3 + 2) + human(), bass.play(fold(mid, 36, 48), 0.8, 0.4), 0.55 * swell, 0)
        # 작작. 뜯는 줄 두 가닥이 살짝 어긋나 울립니다.
        for q, g in ((1, 0.6), (2, 0.5)) if not last else ((1, 0.5),):
            for i, note in enumerate((fold(mid, 55, 66), fold(top, 59, 71))):
                piano.put(when(bar * 3 + q) + i * 0.014 + human(0.006), stick.play(note, 0.9, 0.5), g * swell * (1 + human(0.08)), -0.32)
        if part in (1, 3) and not last:
            piano.put(when(bar * 3 + 2.5) + human(0.006), stick.play(fold(top, 62, 74), 0.6, 0.4), 0.3 * swell, -0.32)
        # 셰이커는 둘째 줄부터
        if part:
            for i in range(6 if not last else 3):
                shake(when(bar * 3 + i / 2) + human(0.005), i % 2, (0.034 if i % 2 == 0 and i else 0.018) * (1 + human(0.12)))
        if bar % 16 == 15 or (part == 2 and bar % 2 == 1):
            for i, note in enumerate((mid + 24, top + 24)):
                piano.put(when(bar * 3 + 1.5 + i * 0.5) + human(), bell.play(fold(note, 74, 88), 1.6, 1.0), 0.17, 0.4)
        # 첼로
        b = bar * 3.0
        for x in low:
            name, n = x.split(':')
            n = float(n)
            bow.put(when(b) - 0.06, cello.play(midi(name), when(b + n) - when(b) + 0.34, 0.36, 0.16, 0.05), 0.8 * swell * (1 + human(0.03)), -0.18)
            b += n
        # 바이올린은 뒤에서 옅게
        for i, name in enumerate(pad):
            bow.put(when(bar * 3) - 0.1, violin.play(midi(name), when(bar * 3 + 3) - when(bar * 3) + 0.6, 0.6, 0.5, 0.05), (0.24 if part != 2 else 0.34) * swell, 0.3 - i * 0.16)
        # 하프는 줄이 바뀔 때 한 번씩 올라가고, 셋째 줄에서는 물방울처럼 떨어집니다.
        if bar % 8 == 7:
            for i, note in enumerate([root + 12, mid + 12, top + 12, root + 24, mid + 24, top + 24]):
                bow.put(when(bar * 3 + 1 + i * 0.25), harp.play(note, 3.0, 2.0), 0.3 - i * 0.02, 0.25)
        elif part == 2:
            for q, note in ((0.5, top + 12), (1.5, mid + 24 if mid < 54 else mid + 12), (2.5, top + 12)):
                bow.put(when(bar * 3 + q) + human(), harp.play(note, 2.4, 1.8), 0.2, 0.3)

    a, b = finish(piano, 0.2, 5200, 7600, 1.5), finish(bow, 0.42, 4800, 6500)
    # 두 겹의 크기를 맞춥니다. 함께 틀어도 넘치지 않습니다.
    rms = lambda v: float(np.sqrt((v**2).mean()))
    a *= 0.085 / rms(a)
    b *= 0.05 / rms(b)
    print('loop', LOOP, 'peaks', np.abs(a).max().round(3), np.abs(b).max().round(3), np.abs(a + b).max().round(3))
    save('theme-piano', loop(a), '80k', wavs)
    save('theme-strings', loop(b), '72k', wavs)
    # 화면을 누를 때 나는 한 음 (D5)
    one = Track()
    one.put(0, harp.play(midi('D5'), 1.8, 1.5), 1)
    one.put(0, soft.play(midi('D5'), 1.8, 1.5), 0.7)
    v = one.buf[: int(1.9 * SR)]
    ir = room(1.6, 6000, 8)
    v = v + np.stack([fftconvolve(v[:, c], ir[:, c]) for c in (0, 1)], 1)[: len(v)] * 0.3
    v[-4000:] *= np.linspace(1, 0, 4000)[:, None]
    save('note', v / np.abs(v).max() * 0.5, '64k', wavs)


if __name__ == '__main__':
    main()
