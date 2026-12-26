"""
글에서 {{이렇게}} 쓴 말 뒤에 깔리는 색연필 칠을 만듭니다.
색연필을 뉘여 몇 번 오간 획을 겹치고, 종이의 오돌토돌한 결에 걸린 자리만 색이 묻게 합니다.
- public/textures/shade.webp       : 긴 칠. 글자 끝에 맞춰 오른쪽 끝부터 씁니다.
- public/textures/shade-start.webp : 칠을 시작하는 왼쪽 끝. 줄마다 앞에 덧댑니다.
색은 design-system/tokens.json 의 황토색 색연필입니다. 고친 뒤 `python3 scripts/paint/shade.py` 로 다시 뽑습니다.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d

ROOT = Path(__file__).resolve().parents[2]
H = 72
rng = np.random.default_rng(23)
ink = json.loads((ROOT / 'design-system/tokens.json').read_text())['color']['pencil']['ochre']['$value'].lstrip('#')
rgb = [int(ink[i:i + 2], 16) for i in (0, 2, 4)]


def unit(n):
    return (n - n.mean()) / n.std()


def shade(w, name, begin=False, end=False):
    noise = lambda sx, sy: unit(gaussian_filter(rng.standard_normal((H, w)), (sy, sx), mode='wrap'))
    drift = lambda sigma: unit(gaussian_filter1d(rng.standard_normal(w), min(sigma, w / 4), mode='wrap'))
    x, y = np.arange(w), np.arange(H)[:, None]
    press = np.zeros((H, w))
    # 위에서 아래로 조금씩 겹쳐 가며 오간 다섯 획. 시작과 끝은 획마다 들쭉날쭉합니다.
    for i in range(5):
        mid = 12 + i * (H - 24) / 4 + (drift(300) * 2 + drift(60) * 0.9 if w > 200 else 0)
        half = 8.2 + (drift(160) * 0.9 if w > 200 else 0)
        edge = np.clip((half - np.abs(y - mid)) / 4 + 0.5, 0, 1)
        if begin:
            edge = edge * np.clip((x - rng.uniform(3, 15)) / 7, 0, 1)
        if end:
            edge = edge * np.clip((w - rng.uniform(2, 20) - x) / 7, 0, 1)
        stroke = edge * (0.72 + (0.08 * drift(140) if w > 200 else 0))
        press = np.maximum(press, stroke) + 0.34 * np.minimum(press, stroke)
    # 종이 결: 고운 알갱이가 먼저고, 획 방향으로 끌린 자국은 아주 조금만 섞습니다.
    tooth = unit(noise(0.9, 0.8) + noise(5, 0.8) * 0.9)
    cover = 1 / (1 + np.exp(-(press * 3.1 - 1.62 - tooth * 1.05) * 2.2))
    # 글자가 놓이는 가운데는 고르고 옅게 깔고, 글자를 비켜난 위아래 가장자리에만 거친 결을 진하게 남깁니다.
    # 알갱이가 글자와 섞이면 획이 끊겨 보이므로, 가운데의 결은 명암 차이를 아주 작게 둡니다.
    rim = np.clip((np.abs(y - H / 2) - H * 0.27) / (H * 0.2), 0, 1)
    wash = np.clip(press * 2.2, 0, 1) * 0.94 * (0.265 + 0.075 * np.tanh(-tooth))
    alpha = np.where(press < 0.04, 0, wash * (1 - rim) + cover * np.clip(press, 0, 1.1) * 0.5 * rim)
    out = np.zeros((H, w, 4), np.uint8)
    out[..., :3] = rgb
    out[..., 3] = np.clip(alpha * 255, 0, 255)
    file = ROOT / 'public/textures' / name
    Image.fromarray(out).save(file, quality=30, alpha_quality=60, method=6)
    print(name, file.stat().st_size)


shade(2560, 'shade.webp', end=True)
shade(30, 'shade-start.webp', begin=True)
