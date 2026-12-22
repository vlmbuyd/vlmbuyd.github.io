"""
소개 페이지 이야기의 장면 소리. 음악 밑에 아주 작게 깔려 그 자리의 공기만 느끼게 합니다(src/app/about/toon/music.ts 의 play).
쓰는 법: python3 scripts/sound/ambience.py 소리폴더 [이름,...] [--wav 폴더]
- 소리폴더는 https://github.com/rafaelmardojai/blanket 의 data/resources/sounds 입니다. 쓰는 소리와 만든 사람은 public/about/toon/CREDITS.txt 에 적어 둡니다.
- 세탁기, 자판, 연필, 심장 소리와 버스의 엔진, 전철의 이음매 소리는 여기서 직접 만듭니다.
- 결과는 public/about/toon/amb-이름.m4a 이고, 앞뒤로 PAD 만큼 서로의 소리를 덧대 되감는 자리가 튀지 않습니다. 길이는 모두 LONG 초입니다.
필요한 것: numpy, scipy, ffmpeg
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

ROOT = Path(__file__).resolve().parents[2]
SR = 44100
LONG = 16.0
PAD = 0.25
N = int(LONG * SR)
T = np.arange(N) / SR
rng = np.random.default_rng(11)
SRC = Path(sys.argv[1])


def band(v, lo, hi, order=2):
    """처음과 끝이 이어진 소리로 보고 거릅니다."""
    k = SR
    v = np.concatenate([v[-k:], v, v[:k]])
    kind, at = ('low', hi) if not lo else ('high', lo) if not hi else ('band', [lo, hi])
    return sosfiltfilt(butter(order, at, kind, fs=SR, output='sos'), v)[k:-k]


def take(name, start=0.0, speed=1.0):
    """녹음에서 LONG 초를 떼어 처음과 끝을 겹쳐 잇습니다. 짧은 녹음은 자리를 바꿔 가며 이어 붙입니다."""
    raw = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', SRC / f'{name}.ogg', '-ac', '1', '-ar', str(int(SR / speed)), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    fade = int(1.4 * SR)
    ramp = np.sin(np.linspace(0, np.pi / 2, fade))
    out = np.zeros(N + fade)
    at = 0
    while at < N:
        i = 0 if at == 0 else int(rng.uniform(0, max(1, len(raw) * 0.3)))
        bit = raw[i:i + min(len(raw) - i, N + fade - at)].copy()
        if at:
            bit[:fade] *= ramp[: len(bit)]
        end = at + len(bit)
        if end < N + fade:
            bit[-fade:] *= ramp[::-1]
        out[at:end] += bit
        at = end - fade
    out[:fade] = out[:fade] * ramp + out[N:] * ramp[::-1]
    return level(out[:N])


noise = lambda: rng.normal(size=N)
level = lambda v: v / np.sqrt((v**2).mean())


def dab(out, at, sound, gain=1.0):
    """둥근 시간 위에 짧은 소리를 얹습니다."""
    i = (int(at * SR) + np.arange(len(sound))) % N
    np.add.at(out, i, sound * gain)


def click(lo, hi, sec, attack=0.001):
    n = int(sec * SR)
    t = np.arange(n) / SR
    v = sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), rng.normal(size=n + 400))[400:]
    v *= np.clip(t / attack, 0, 1) * np.exp(-t * 6 / sec)
    return v / np.abs(v).max()


def thud(freq, sec, drop=0.4):
    t = np.arange(int(sec * SR)) / SR
    return np.sin(2 * np.pi * freq * (t - drop * t**2 / sec / 2)) * np.exp(-t * 5 / sec) * np.clip(t / 0.006, 0, 1)


def pencil():
    """종이 위를 사각사각 지나가는 연필"""
    out, at = np.zeros(N), 0.4
    while at < LONG - 0.6:
        for i in range(int(rng.integers(3, 8))):
            sec = rng.uniform(0.09, 0.17)
            n = int(sec * SR)
            v = sosfilt(butter(2, [1700 + 500 * (i % 2), 6200], 'band', fs=SR, output='sos'), rng.normal(size=n)) * np.sin(np.linspace(0, np.pi, n)) ** 1.4
            dab(out, at, v, rng.uniform(0.5, 1))
            at += sec + rng.uniform(0.0, 0.05)
        at += rng.uniform(0.3, 1.2)
    return level(out)


def keys():
    """멀지 않은 데서 들리는 노트북 자판"""
    out, at = np.zeros(N), 0.2
    while at < LONG - 0.5:
        for _ in range(int(rng.integers(4, 13))):
            g = rng.uniform(0.5, 1)
            dab(out, at, click(1400, 5200, 0.022), 0.5 * g)
            dab(out, at, thud(190, 0.05), 0.5 * g)
            dab(out, at + rng.uniform(0.05, 0.08), click(2400, 6500, 0.012), 0.16 * g)
            at += rng.uniform(0.09, 0.2)
        at += rng.uniform(0.35, 1.3)
    return level(out)


def hum(freqs, wob=0.0):
    """LONG 초에 딱 맞아떨어지는 낮은 울림"""
    return sum(g * np.sin(2 * np.pi * round(f * LONG) / LONG * T + wob * np.sin(2 * np.pi * T * 5 / LONG) + i) for i, (f, g) in enumerate(freqs))


def slow(n, seed, depth=0.3):
    r = np.random.default_rng(seed)
    v = sum(np.sin(2 * np.pi * T * k / LONG + r.uniform(0, 7)) / k for k in range(1, n))
    return 1 + depth * v / np.abs(v).max()


def bus():
    """창가에 앉아 듣는 버스. 웅웅대는 엔진에 바퀴 소리, 이따금 덜컹이는 창문"""
    pulse = (0.6 + 0.4 * np.sin(2 * np.pi * round(13.5 * LONG) / LONG * T)) # 덜덜거림
    engine = level(hum([(27, 0.7), (54, 1), (81, 0.8), (108, 0.5), (162, 0.32), (216, 0.18)], 2.4) * pulse)
    out = 0.55 * engine * slow(6, 1) + 0.5 * band(take('boat', 4), 60, 900) + 0.62 * level(band(noise(), 60, 480)) * slow(9, 2, 0.4)
    for at in (2.7, 6.1, 6.35, 11.2, 14.6):
        dab(out, at, thud(62, 0.24), 2.6)
        for k in range(5):
            dab(out, at + 0.03 + k * rng.uniform(0.02, 0.045), click(900, 3400, 0.03), 0.62 * 0.7**k)
    return out


def subway():
    """굴속을 달리는 전철. 이음매를 지날 때마다 덜컹덜컹"""
    out = take('train', 0.1) + 0.5 * level(band(noise(), 90, 620)) * slow(7, 5, 0.35)
    step = LONG / 10
    for i in range(10):
        for d, g in ((0, 1), (0.13, 0.8), (0.5, 0.62), (0.63, 0.5)):
            dab(out, i * step + d, thud(88, 0.12), 2.3 * g)
            dab(out, i * step + d, click(300, 1500, 0.06), 1.1 * g)
    return out


def washer():
    """달달거리는 세탁기. 통이 도는 동안 물과 빨래가 한 번씩 넘어갑니다."""
    turn = round(0.8 * LONG) / LONG
    roll = np.clip(np.sin(2 * np.pi * turn * T), 0, 1) ** 1.6
    slosh = level(band(noise(), 240, 1500) * roll) + 0.5 * level(take('stream', 30) * np.roll(roll, int(0.1 * SR)))
    motor = level(hum([(50, 1), (100, 0.8), (150, 0.32), (200, 0.22), (300, 0.1)]) * (1 + 0.24 * np.sin(2 * np.pi * round(9 * LONG) / LONG * T)))
    out = 0.62 * motor + 0.62 * slosh
    for i in range(int(turn * LONG)):
        dab(out, (i + 0.36) / turn, thud(74, 0.16), 1.5 * rng.uniform(0.7, 1))
        if i % 3 == 1:
            dab(out, (i + 0.42) / turn, click(1900, 5200, 0.02), 0.45)  # 지퍼가 유리를 톡
    for k in range(int(LONG * 9)):
        dab(out, k / 9, click(500, 1800, 0.03), 0.12 * rng.uniform(0.6, 1))
    return out


def heart():
    """떨릴 때 귓속에서 들리는 심장"""
    out = np.zeros(N)
    beats = 22
    for i in range(beats):
        dab(out, i * LONG / beats, thud(56, 0.2), 1)
        dab(out, i * LONG / beats + 0.2, thud(66, 0.15), 0.66)
    return level(out) + 0.05 * level(band(noise(), 80, 400))


SCENES = {
    # 이름: (소리, 크기). 크기 1 은 음악보다 13dB 쯤 작습니다.
    'paper': (lambda: 0.8 * band(take('birds', 20), 1500, 6000) + 0.62 * pencil(), 0.62),
    'night': (lambda: band(take('summer-night', 6), 300, 5600), 0.6),
    'washer': (washer, 1.0),
    'desk': (lambda: keys() + 0.24 * band(take('summer-night', 20), 300, 5200), 0.62),
    'crowd': (lambda: band(take('coffee-shop'), 140, 3400) + 0.6 * band(take('coffee-shop', 5, 1.09), 180, 3000), 0.95),
    'tree': (lambda: 0.9 * band(take('birds', 70), 1200, 6500) + 0.8 * band(take('wind'), 120, 1200), 0.72),
    'heart': (heart, 1.25),
    'subway': (subway, 1.05),
    'bus': (bus, 1.05),
    'water': (lambda: band(take('stream', 60), 240, 4200) * slow(6, 8, 0.35) + 0.3 * band(take('birds', 100), 1400, 6000), 0.7),
}


def save(name, v, wavs):
    k = int(PAD * SR)
    v = np.concatenate([v[-k:], v, v[:k]])
    raw = (np.clip(v, -1, 1) * 32000).astype(np.int16).tobytes()
    outs = [['-c:a', 'aac', '-b:a', '48k', '-movflags', '+faststart', ROOT / f'public/about/toon/amb-{name}.m4a']]
    if wavs:
        outs.append([wavs / f'amb-{name}.wav'])
    for o in outs:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', *o], input=raw, check=True)


def main():
    wavs = Path(sys.argv[sys.argv.index('--wav') + 1]) if '--wav' in sys.argv else None
    only = sys.argv[2].split(',') if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else SCENES
    for name in only:
        make, size = SCENES[name]
        v = level(make())
        v = np.tanh(v * 0.32) / 0.32  # 튀는 소리를 부드럽게 눌러 둡니다
        v = level(v) * 0.05 * size
        print(name, 'peak', np.abs(v).max().round(3))
        save(name, v, wavs)


main()
