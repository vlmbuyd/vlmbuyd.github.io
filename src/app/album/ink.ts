/**
 * 지도를 그리는 두 장의 종이.
 * - ground: 땅. 가 본 나라만 밝게 떠오릅니다. 지도가 움직일 때만 다시 그립니다.
 * - ink   : 사진 앞에 얹는 가는 선과 이름. 한국에서 다녀온 곳으로 이어지는 길도 여기 있습니다.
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
/** CSS 색을 0~1 세 숫자로 */
export function channels(color: string): number[] {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v / 255);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
type Point = readonly [number, number];
export type Stop = { /** 땅 위의 자리 */ at: Point; /** 사진 묶음의 가운데와 크기 */ card: Point; size: number; label: string; count: number; /** 이름이 드러난 정도 */ said: number; /** 손을 올린 정도 0~1 */ hot: number; alpha: number; /** 나라 그림과, 종이 위로 떠오른 정도 0~1 */ art?: ImageBitmap; come: number };

export function createInk(ground: HTMLCanvasElement, canvas: HTMLCanvasElement) {
  const m = ground.getContext('2d')!;
  const c = canvas.getContext('2d')!;
  let drawn = '';
  let dirty = false;
  let [w, h, dpr, near] = [1, 1, 1, 1];
  let tone: InkTone;
  let sans = '';
  let mono = '';
  const screen = () => { dirty = true; c.setTransform(dpr, 0, 0, dpr, (w / 2) * dpr, (h / 2) * dpr); };
  return {
    size(nw: number, nh: number, nd: number) {
      [w, h, dpr, near] = [nw, nh, nd, Math.min(1.5, nd)];
      for (const [el, k] of [[ground, near], [canvas, dpr]] as const) {
        el.width = Math.round(w * k);
        el.height = Math.round(h * k);
      }
      drawn = '';
    },
    tone(t: InkTone, font: string, digits: string) {
      tone = t;
      sans = font;
      mono = digits;
      drawn = '';
    },
    clear() {
      if (!dirty) return;
      dirty = false;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.clearRect(0, 0, canvas.width, canvas.height);
    },
    /** 가 본 나라는 왼쪽부터 차례로 밝아지고(lit 0~1 만큼), 나머지는 어둠 속에 윤곽만 남습니다. 움직이는 동안(moving)에는 도 경계와 작은 섬을 덜어 냅니다. */
    map(map: AlbumMap, cam: Camera, lit: number, alpha: number, heat: readonly number[], moving: boolean) {
      ground.parentElement!.style.opacity = alpha.toFixed(3); // 세션 리플레이는 캔버스에 직접 건 모양이 바뀌는 것을 따라가지 못합니다
      if (alpha < 0.005) return;
      const key = [cam.x.toFixed(1), cam.y.toFixed(1), cam.k.toFixed(6), lit.toFixed(2), moving, ...heat.map((v) => v.toFixed(2))].join();
      if (key === drawn) return;
      drawn = key;
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.clearRect(0, 0, ground.width, ground.height);
      const least = moving ? 4 : 1.6;
      const seen = ({ box }: Ring) => (box[2] - cam.x) * cam.k > -w / 2 && (box[0] - cam.x) * cam.k < w / 2 && (box[3] - cam.y) * cam.k > -h / 2 && (box[1] - cam.y) * cam.k < h / 2 && Math.max(box[2] - box[0], box[3] - box[1]) * cam.k > least;
      m.setTransform(cam.k * near, 0, 0, cam.k * near, (w / 2 - cam.x * cam.k) * near, (h / 2 - cam.y * cam.k) * near);
      m.lineJoin = 'round';
      const fill = (list: Ring[], color: string, a: number) => {
        m.fillStyle = color;
        m.globalAlpha = a;
        for (const r of list) m.fill(r.path);
      };
      const stroke = (list: Ring[], color: string, width: number, a: number) => {
        m.strokeStyle = color;
        m.globalAlpha = a;
        m.lineWidth = width / cam.k;
        for (const r of list) m.stroke(r.path);
      };
      const land = map.land.filter(seen);
      fill(land, tone.faint, 0.9);
      if (!moving) stroke(land, tone.soft, 0.6, 0.34);
      map.been.forEach((b, n) => {
        const list = b.rings.filter(seen);
        if (!list.length) return;
        const p = clamp01(lit * (1 + 0.24 * (map.been.length - 1)) - n * 0.24);
        fill(list, tone.faint, 0.9);
        fill(list, tone.land, 0.17 * p + 0.15 * (heat[n] ?? 0));
        if (cam.k > 0.09 && !moving) stroke(b.inner.filter(seen), tone.line, 0.6, clamp01((cam.k - 0.09) / 0.1) * 0.22);
        stroke(list, tone.line, 1, 0.24 + 0.46 * p + 0.3 * (heat[n] ?? 0));
      });
      m.globalAlpha = 1;
    },
    /** 한국에서 다녀온 나라로 이어지는 가는 선. 다 그어지면 작은 빛이 가끔 그 길을 다녀옵니다. */
    route(a: Point, b: Point, t: number, alpha: number, time: number) {
      if (t <= 0 || alpha <= 0.01) return;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const mid = [(a[0] + b[0]) / 2 + dy * 0.2, (a[1] + b[1]) / 2 - Math.abs(dx) * 0.2];
      const at = (s: number) => [(1 - s) ** 2 * a[0] + 2 * s * (1 - s) * mid[0] + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * mid[1] + s * s * b[1]] as [number, number];
      const draw = (s0: number, s1: number, width: number, strength: number) => {
        c.globalAlpha = strength * alpha;
        c.lineWidth = width;
        c.beginPath();
        const n = Math.max(2, Math.ceil((s1 - s0) * 32));
        for (let i = 0; i <= n; i++) c.lineTo(...at(s0 + ((s1 - s0) * i) / n));
        c.stroke();
      };
      screen();
      c.lineCap = 'round';
      c.strokeStyle = tone.accent;
      draw(0, t, 1, t < 1 ? 0.8 : 0.42);
      const head = t < 1 ? t : time;
      if (head > 0 && head < 1.16) {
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
    /** 달력에서 손을 올린 날에 두르는 고리 */
    ring(x: number, y: number, r: number, t: number) {
      if (t <= 0.01) return;
      screen();
      c.strokeStyle = tone.accent;
      c.lineWidth = 1.6;
      c.globalAlpha = 1;
      c.beginPath();
      c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t);
      c.stroke();
    },
    /** 땅 위의 점에서 묶음까지 가는 줄을 잇고, 아래에 이름을 적습니다. 멀리서는 나라 그림(art)도 여기서 그립니다. */
    stop({ at: [x, y], card: [cx, cy], size, label, count, said, hot, alpha, art, come }: Stop) {
      if (alpha <= 0.01) return;
      screen();
      const under = cy + size / 2 + 30;
      // 줄은 이름 아래에서 시작해 점에서 끝납니다. 점이 옆에 있으면 묶음의 옆구리에서 나옵니다.
      const [fx, fy] = y > under ? [cx, under] : [cx + Math.sign(x - cx) * Math.min(Math.abs(x - cx), size / 2 + 4), Math.min(cy + size / 2, Math.max(cy - size / 2, y))];
      c.globalAlpha = 0.5 * alpha;
      c.strokeStyle = tone.line;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(fx, fy);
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
      if (art) {
        // 그림의 바닥을 발판 삼아 살짝 커집니다. 처음에는 아래에서부터 드러납니다.
        const s = size * (1 + hot * 0.12);
        const top = cy + size / 2 - s;
        const cut = 1 - come;
        c.globalAlpha = alpha * come;
        c.imageSmoothingQuality = 'high';
        c.drawImage(art, 0, art.height * cut, art.width, art.height * come, cx - s / 2, top + s * cut, s, s * come);
      }
      // 손을 올리면 이름은 그 자리에 뜨는 안내판(Album.tsx 의 board)에 넘겨줍니다.
      if (hot > 0.98 || said < 0.01) { c.globalAlpha = 1; return; }
      const big = w < 640 ? 12.5 : 14;
      const [f1, f2] = [`500 ${big}px ${sans}`, `400 ${big - 2.5}px ${mono}`];
      c.font = f2;
      const num = c.measureText(String(count)).width;
      c.font = f1;
      const name = c.measureText(label).width;
      const left = cx - (name + 6 + num) / 2;
      const base = cy + size / 2 + 20;
      c.globalAlpha = alpha * said * (1 - hot);
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = tone.bg;
      c.strokeText(label, left, base);
      c.fillStyle = tone.text;
      c.fillText(label, left, base);
      c.font = f2;
      c.strokeText(String(count), left + name + 6, base);
      c.fillStyle = tone.soft;
      c.fillText(String(count), left + name + 6, base);
      c.globalAlpha = 1;
    },
  };
}
export type Ink = ReturnType<typeof createInk>;
