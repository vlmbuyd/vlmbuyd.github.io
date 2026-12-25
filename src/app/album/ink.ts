/**
 * 사진 뒤에 깔리는 지도와 배경. 어두운 땅 위에 가 본 나라만 밝게 떠오르고, 선은 가늘게 긋습니다.
 * 사진을 꺼내면 그 사진의 색이 물결처럼 차올라 배경이 됩니다.
 */
import type { Camera } from './formation';

type Ring = { path: Path2D; box: [number, number, number, number] };
export type AlbumMap = { size: number; been: { name: string; rings: Ring[]; inner: Ring[] }[]; land: Ring[] };
type Raw = { size: number; been: { name: string; rings: number[][]; inner: number[][] }[]; land: number[][] };

function ring(d: number[]): Ring {
  const path = new Path2D();
  let [x, y] = d;
  const box: Ring['box'] = [x, y, x, y];
  path.moveTo(x, y);
  for (let i = 2; i < d.length; i += 2) {
    x += d[i];
    y += d[i + 1];
    path.lineTo(x, y);
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  }
  path.closePath();
  return { path, box };
}
export const readMap = (raw: Raw): AlbumMap => ({ size: raw.size, land: raw.land.map(ring), been: raw.been.map((b) => ({ name: b.name, rings: b.rings.map(ring), inner: b.inner.map(ring) })) });

export type InkTone = { line: string; soft: string; text: string; faint: string; land: string; accent: string; bg: string };
export const inkTone = (el: Element): InkTone => {
  const css = getComputedStyle(el);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return { line: v('--graphite'), soft: v('--text-3'), text: v('--text'), faint: v('--bg-soft'), land: v('--graphite'), accent: v('--accent'), bg: v('--bg') };
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export type Stop = { x: number; y: number; label: string; count: number; /** 0~1, 손을 올린 정도 */ hot: number; /** 사진까지 올라가는 가는 줄의 길이 */ stem: number; alpha: number };
/** 배경을 채우는 물결 한 번. dir 0 은 아래에서 위로, 1 은 오른쪽에서, -1 은 왼쪽에서 밀려옵니다. */
export type Wash = { under: string | null; color: string; level: number; dir: number; swell: number; time: number };

export function createInk(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  // 지도는 움직이지 않는 동안 다시 그리지 않고, 그려 둔 한 장을 그대로 씁니다.
  const kept = document.createElement('canvas');
  const m = kept.getContext('2d')!;
  let drawn = '';
  let [w, h, dpr] = [1, 1, 1];
  let tone: InkTone;
  let sans = '';
  const screen = () => c.setTransform(dpr, 0, 0, dpr, (w / 2) * dpr, (h / 2) * dpr);
  return {
    size(nw: number, nh: number, nd: number) {
      [w, h, dpr] = [nw, nh, nd];
      for (const el of [canvas, kept]) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      drawn = '';
    },
    tone(t: InkTone, font: string) {
      tone = t;
      sans = font;
      drawn = '';
    },
    clear() {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.clearRect(0, 0, canvas.width, canvas.height);
    },
    /**
     * 가 본 나라는 왼쪽부터 차례로 밝아지고(lit 0~1 만큼), 나머지는 어둠 속에 윤곽만 남습니다.
     * only 를 주면 solo 만큼 다른 나라가 물러나고 그 나라만 남습니다.
     */
    map(map: AlbumMap, cam: Camera, lit: number, quiet: number, heat: readonly number[], only: string | undefined, solo: number) {
      const key = [cam.x.toFixed(1), cam.y.toFixed(1), cam.k.toFixed(6), lit.toFixed(3), quiet.toFixed(3), only, solo.toFixed(3), ...heat.map((v) => v.toFixed(2))].join();
      if (key !== drawn) {
        drawn = key;
        m.setTransform(1, 0, 0, 1, 0, 0);
        m.clearRect(0, 0, kept.width, kept.height);
        const seen = ({ box }: Ring) => (box[2] - cam.x) * cam.k > -w / 2 && (box[0] - cam.x) * cam.k < w / 2 && (box[3] - cam.y) * cam.k > -h / 2 && (box[1] - cam.y) * cam.k < h / 2 && Math.max(box[2] - box[0], box[3] - box[1]) * cam.k > 1.6;
        m.setTransform(cam.k * dpr, 0, 0, cam.k * dpr, (w / 2 - cam.x * cam.k) * dpr, (h / 2 - cam.y * cam.k) * dpr);
        m.lineJoin = 'round';
        const fill = (list: Ring[], color: string, alpha: number) => {
          m.fillStyle = color;
          m.globalAlpha = alpha;
          for (const r of list) m.fill(r.path);
        };
        const stroke = (list: Ring[], color: string, width: number, alpha: number) => {
          m.strokeStyle = color;
          m.globalAlpha = alpha;
          m.lineWidth = width / cam.k;
          for (const r of list) m.stroke(r.path);
        };
        const far = quiet * (1 - solo);
        if (far > 0.01) {
          const land = map.land.filter(seen);
          fill(land, tone.faint, 0.9 * far);
          stroke(land, tone.soft, 0.6, 0.34 * far);
        }
        map.been.forEach((b, n) => {
          const show = b.name === only ? quiet : far;
          if (show < 0.01) return;
          const list = b.rings.filter(seen);
          if (!list.length) return;
          const p = clamp01(lit * (1 + 0.24 * (map.been.length - 1)) - n * 0.24);
          const here = b.name === only ? solo : 0;
          fill(list, tone.faint, 0.9 * show);
          fill(list, tone.land, (0.17 * p + 0.15 * (heat[n] ?? 0)) * (1 - here * 0.62) * show);
          if (cam.k > 0.09) stroke(b.inner.filter(seen), tone.line, 0.6, clamp01((cam.k - 0.09) / 0.1) * 0.22 * (1 - here * 0.6) * show);
          stroke(list, tone.line, 1, (0.24 + 0.46 * p + 0.3 * (heat[n] ?? 0)) * (1 - here * 0.5) * show);
        });
        m.globalAlpha = 1;
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(kept, 0, 0);
    },
    /** 한국에서 다녀온 나라로 이어지는 가는 선. 다 그어지면 작은 빛이 가끔 그 길을 다녀옵니다. */
    route(a: readonly [number, number], b: readonly [number, number], t: number, alpha: number, time: number) {
      if (t <= 0 || alpha <= 0.01) return;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const mid = [(a[0] + b[0]) / 2 + dy * 0.2, (a[1] + b[1]) / 2 - Math.abs(dx) * 0.2];
      const at = (s: number) => [(1 - s) ** 2 * a[0] + 2 * s * (1 - s) * mid[0] + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * mid[1] + s * s * b[1]] as [number, number];
      const draw = (s0: number, s1: number, width: number, strength: number) => {
        c.globalAlpha = strength * alpha;
        c.lineWidth = width;
        c.beginPath();
        for (let i = 0; i <= 40; i++) c.lineTo(...at(s0 + ((s1 - s0) * i) / 40));
        c.stroke();
      };
      screen();
      c.lineCap = 'round';
      c.strokeStyle = tone.accent;
      draw(0, t, 1, t < 1 ? 0.8 : 0.42);
      const head = t < 1 ? t : time;
      if (head > 0 && head < 1.16) {
        // 꼬리는 뒤로 갈수록 옅어집니다.
        for (let k = 0; k < 6; k++) {
          const [s0, s1] = [clamp01(head - 0.16 + k * 0.0267), clamp01(head - 0.16 + (k + 1) * 0.0267)];
          if (s1 > s0) draw(s0, s1, 1.6, (k + 1) / 6);
        }
        if (head < 1) {
          c.fillStyle = tone.accent;
          c.globalAlpha = alpha;
          c.beginPath();
          c.arc(...at(head), 2.6, 0, 7);
          c.fill();
        }
      }
      c.globalAlpha = 1;
    },
    /** 사진이 꽂힌 자리와 이름 */
    stop({ x, y, label, count, hot, stem, alpha }: Stop) {
      if (alpha <= 0.01) return;
      screen();
      c.globalAlpha = 0.55 * alpha;
      c.strokeStyle = tone.line;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y - stem);
      c.stroke();
      c.globalAlpha = alpha;
      c.fillStyle = tone.accent;
      c.beginPath();
      c.arc(x, y, 3 + hot * 1.4, 0, 7);
      c.fill();
      if (hot > 0.01) {
        c.globalAlpha = alpha * 0.6 * hot;
        c.strokeStyle = tone.accent;
        c.beginPath();
        c.arc(x, y, 4 + hot * 8, 0, 7);
        c.stroke();
      }
      if (!label) return;
      c.globalAlpha = alpha;
      c.textAlign = 'left';
      const size = w < 640 ? 13 : 14;
      c.font = `600 ${size}px ${sans}`;
      const name = c.measureText(label).width;
      c.font = `400 ${size - 1}px ${sans}`;
      const num = c.measureText(String(count)).width;
      const left = x - (name + 6 + num) / 2;
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = tone.bg;
      for (const [text, at, font, color] of [[label, left, `600 ${size}px ${sans}`, tone.text], [String(count), left + name + 6, `400 ${size - 1}px ${sans}`, tone.soft]] as const) {
        c.font = font;
        c.strokeText(text, at, y + 25);
        c.fillStyle = color;
        c.fillText(text, at, y + 25);
      }
      c.globalAlpha = 1;
    },
    /** 누른 자리에서 퍼지는 동그라미 */
    pulse(x: number, y: number, t: number) {
      screen();
      c.strokeStyle = tone.accent;
      c.lineWidth = 1.2;
      c.globalAlpha = (1 - t) ** 2;
      c.beginPath();
      c.arc(x, y, 4 + (1 - (1 - t) ** 3) * 74, 0, 7);
      c.stroke();
      c.globalAlpha = 1;
    },
    /** 장소 이름 둘레의 궤도. 앞쪽에서 양옆으로 갈라져 뒤에서 만납니다. */
    orbit(at: (angle: number) => readonly [number, number], t: number, alpha: number) {
      if (t <= 0 || alpha <= 0.01) return;
      screen();
      c.strokeStyle = tone.line;
      c.lineWidth = 1;
      for (const side of [1, -1]) {
        for (let k = 0; k < 24; k++) {
          const [a, b] = [(k / 24) * Math.PI * t, ((k + 1) / 24) * Math.PI * t];
          c.globalAlpha = alpha * (0.62 - 0.44 * (a / Math.PI));
          c.beginPath();
          c.moveTo(...(at(a * side) as [number, number]));
          c.lineTo(...(at(((a + b) / 2) * side) as [number, number]));
          c.lineTo(...(at(b * side) as [number, number]));
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    },
    wash({ under, color, level, dir, swell, time }: Wash) {
      screen();
      if (under) {
        c.globalAlpha = 1;
        c.fillStyle = under;
        c.fillRect(-w / 2, -h / 2, w, h);
      }
      if (level <= 0) return;
      c.fillStyle = color;
      if (level >= 1) return c.fillRect(-w / 2, -h / 2, w, h);
      // long 은 물결이 늘어선 쪽, deep 은 차오르는 쪽입니다.
      const [long, deep] = dir ? [h, w] : [w, h];
      const amp = deep * 0.075 * swell;
      for (const [ahead, alpha] of [[0.07, 0.4], [0, 1]] as const) {
        const edge = deep / 2 + amp * 1.5 - clamp01(level + ahead * swell) * (deep + amp * 3);
        c.globalAlpha = alpha;
        c.beginPath();
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const d = edge + Math.sin(u * 6.1 + time * 3.2 + ahead * 20) * amp + Math.sin(u * 11.3 - time * 2.3) * amp * 0.34;
          const l = (u - 0.5) * long;
          if (dir) c.lineTo(d * dir, l);
          else c.lineTo(l, d);
        }
        if (dir) { c.lineTo((dir * w) / 2 + dir * 2, h / 2); c.lineTo((dir * w) / 2 + dir * 2, -h / 2); }
        else { c.lineTo(w / 2, h / 2 + 2); c.lineTo(-w / 2, h / 2 + 2); }
        c.fill();
      }
      c.globalAlpha = 1;
    },
  };
}
export type Ink = ReturnType<typeof createInk>;
