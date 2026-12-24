"""노래와 영상 소리를 만들 때 함께 쓰는 악기와 효과음. 악기는 theme.py 의 것을 그대로 씁니다. 샘플은 VCSL 과 VSCO-2-CE(모두 CC0)입니다."""
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

import theme
from theme import SR, Voice, midi, read

rng = np.random.default_rng(11)


def band(src):
    strings = src / 'VSCO-2-CE/Strings'
    struck = src / 'VCSL/Idiophones/Struck Idiophones'
    box = src / 'VCSL/Chordophones'
    get = lambda root, glob: Voice(sorted(root.glob(glob)), 12)
    return dict(
        piano=Voice([f for f in (box / 'Zithers/Upright Piano, Knight/Sustains').glob('Player_vl1*') if '7' not in f.name], 12),
        cello=get(strings / 'Cello Section/susvib', '*_v1_1.wav'),
        viola=get(strings / 'Viola Section/susvib', '*v1_1.wav'),
        violin=get(strings / 'Violin Section/susVib', '*_v1.wav'),
        bass=get(strings / 'Solo Contrabass/Pizz', '*_v1_rr1.wav'),
        harp=Voice(list((strings / 'Harp').glob('*_mf.wav'))),
        clar=get(src / 'VSCO-2-CE/Woodwinds/Clarinet/susLong', '*v1*.wav'),
        marimba=get(struck / 'Marimba', '*_soft_01.wav'),
        vibes=get(struck / 'Vibraphone/Soft Mallets', '*v1*.wav'),
        bell=get(struck / 'Glockenspiel', 'glock_soft_*.wav'),
        kalimba=get(src / 'VCSL/Idiophones/Plucked Idiophones/Kalimba, Kenya', '*.wav'),
        harmonica=Voice([f for f in (src / 'VCSL/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Vib').glob('*.wav') if '_C6' not in f.name], 12),
    )


def one(path, length, speed=1.0, fade=0.6):
    """음높이가 없는 소리 하나를 SR 로 맞추고 가장 큰 곳을 1로 둡니다. speed 를 낮추면 낮고 무거워집니다."""
    rate, v = read(path)
    n = min(int(length * SR), int(len(v) * SR / rate / speed) - 2)
    at = np.arange(n) * rate * speed / SR
    s = np.stack([np.interp(at, np.arange(len(v)), v[:, c]) for c in (0, 1)], 1)
    k = max(1, int(n * fade))
    s[n - k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
    return s / np.abs(s).max()


def hits(src):
    struck = src / 'VCSL/Idiophones/Struck Idiophones'
    drum = src / 'VCSL/Membranophones/Struck Membranophones/Frame Drum'
    return dict(
        shake=[one(f, 0.2) for d in ('Down', 'Up') for f in sorted((struck / 'Shaker, Small').glob(f'Mid_ShakerLowFaster_{d}_*.wav'))[:2]],
        clap=[one(f, 0.35) for f in sorted((struck / 'Claps').glob('*.wav'))[:6]],
        wood=[one(f, 0.3) for f in sorted((struck / 'Woodblock').glob('wood_click_mp*'))],
        knock=[one(f, 0.5, 0.5) for f in sorted((struck / 'Woodblock').glob('wood_click_f_*'))],
        low=[one(f, 1.8, 0.62) for f in sorted(drum.glob('HDrumL_Hit_v2*'))],
        soft=[one(f, 0.9, 0.8) for f in sorted(drum.glob('HDrumL_Hand*'))],
        boom=[one(f, 3.0, 0.42) for f in sorted(drum.glob('HDrumL_Hit_v3*'))],
        tap=[one(f, 0.4) for f in sorted(drum.glob('HDrumS_HitMuted_v2*'))],
    )


def noise(length, low, high, shape):
    """시간에 따라 음색이 옮겨 가는 바람 소리. low 와 high 는 (처음, 끝) 주파수이고 shape 는 0에서 1을 받는 크기입니다."""
    n = int(length * SR)
    q = np.linspace(0, 1, n)
    out = np.zeros((n, 2))
    raw = rng.normal(size=(n, 2))
    for i in range(12):
        c = i / 11
        near = np.clip(1 - np.abs(q - c) * 11, 0, 1)
        a, b = low[0] * (low[1] / low[0]) ** c, high[0] * (high[1] / high[0]) ** c
        out += sosfilt(butter(2, [a, min(b, 18000)], 'band', fs=SR, output='sos'), raw, axis=0) * near[:, None]
    out *= shape(q)[:, None]
    return out / np.abs(out).max()


def tone(length, f0, f1, decay, bend=1.0):
    """높이가 미끄러지는 둥근 소리"""
    n = int(length * SR)
    q = np.linspace(0, 1, n)
    f = f0 * (f1 / f0) ** (q ** bend)
    v = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-q * decay) * np.clip(q * n / 90, 0, 1)
    return np.stack([v, v], 1)


swell = lambda q: np.sin(np.pi * q ** 1.6) ** 2
fall = lambda q: np.clip(q / 0.02, 0, 1) * np.exp(-q * 6)
human = lambda s=0.008: rng.normal() * s


def seconds(n):
    """트랙과 되감기가 이 길이를 따릅니다."""
    theme.LOOP = round(n * SR) / SR
