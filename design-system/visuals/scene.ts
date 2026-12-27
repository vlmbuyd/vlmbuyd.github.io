/**
 * 본문 그림을 이루는 조각: 장면 형식, 글자 재기, 손그림 상자와 화살표.
 * 그림 종류마다 다른 배치는 sketch.ts(흐름, 층, 비교, 순환, 관계, 막대)와 figures.ts(퍼널, 판단, 트리 등)에 있습니다.
 */
import { SKETCH, type PencilName } from './rules';
import type { SketchSpec } from './spec';

// ───────────────────────── 장면 ─────────────────────────

export type Rect = { x: number; y: number; w: number; h: number };
export type Seg = [number, number, number, number];

/** 그림 바탕 색연필 말고 다른 색연필로 그리거나, 지금 이야기하지 않는 부분이라 흐리게 물릴 때 */
export type Tone = { pencil?: PencilName; faded?: boolean };

export type TextItem = Rect & {
  lines: string[];
  size: number;
  font: 'sans' | 'hand';
  weight: number;
  tone: 'ink' | 'muted' | 'accent';
  anchor: 'start' | 'middle';
  /** 이 글자를 담은 상자 id. 상자 밖 글자는 비워 둡니다. */
  inside?: string;
  /** 선 위에 얹는 글자. 뒤에 바탕색을 깔아 선을 가립니다. */
  knockout?: boolean;
  /** 이 글자가 붙어 있는 선. 그 선과는 겹쳐도 됩니다. */
  on?: string;
  /** 폭이 모자라 낱말이 글자 중간에서 잘렸는지 */
  broken?: boolean;
  /** 막대 안의 숫자처럼 상자에 꼭 맞게 넣은 글자. 여백을 넉넉히 보지 않습니다. */
  snug?: boolean;
} & Tone;

export type BoxItem = Rect & { id: string; fill: 'paper' | 'tint' | 'none'; dash?: boolean; accent?: boolean; round: number; w0?: number; /** 상자 대신 동그라미 */ oval?: boolean } & Tone;
/** under 는 상자보다 먼저 그려 상자 뒤로 지나가게 할 선, stroke: false 는 칠만 있는 면 */
export type PathItem = { id: string; d: string; segs: Seg[]; accent?: boolean; dash?: boolean; weight?: number; fill?: 'tint' | 'paper'; stroke?: false; under?: boolean } & Tone;

export type Scene = { width: number; height: number; /** 휴대폰에서 폭에 맞춰 줄이지 않고 옆으로 밀어 보는 그림이면, 줄여도 되는 가장 작은 비율 */ minScale?: number; boxes: BoxItem[]; paths: PathItem[]; texts: TextItem[] };

/** 선분이 사각형 안을 지나는지 봅니다. 배치와 검사(check.ts)가 함께 씁니다. */
export function segHitsRect([x1, y1, x2, y2]: Seg, r: Rect) {
  // 선분을 잘게 나눠 사각형 안에 들어오는 점이 있는지 봅니다. 그림이 작아 이 정도로 충분합니다.
  const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 3));
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    const y = y1 + ((y2 - y1) * i) / n;
    if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true;
  }
  return false;
}

// ───────────────────────── 글자 재기 ─────────────────────────

const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]/;

/** 글자 폭을 어림합니다. 두 글꼴(Pretendard, 나눔펜)을 재어 본 값보다 조금 넓게 잡아 겹칠 일을 줄입니다. */
function charWidth(c: string, hand: boolean) {
  if (HANGUL.test(c)) return hand ? 0.66 : 0.96;
  if (/[A-Z]/.test(c)) return hand ? 0.46 : 0.68;
  if (/[a-z]/.test(c)) return hand ? 0.41 : 0.56;
  if (/[0-9]/.test(c)) return hand ? 0.4 : 0.6;
  if (c === ' ') return 0.28;
  if (/[.,:;'"!|()[\]]/.test(c)) return hand ? 0.34 : 0.32;
  if (c === '%') return 0.86;
  return hand ? 0.52 : 0.64;
}

export function textWidth(s: string, size: number, font: 'sans' | 'hand' = 'sans', weight = 400) {
  let w = 0;
  for (const c of s) w += charWidth(c, font === 'hand');
  return w * size * (weight >= 600 ? 1.04 : 1);
}

/** camelCase, 점, 빗금, 밑줄 자리. 긴 코드 이름은 여기서 먼저 나눕니다. */
const WORD_JOINTS = /(?<=[a-z0-9])(?=[A-Z])|(?<=[./_-])/;

/** 폭이 모자라 낱말이 글자 중간에서 잘리는지 봅니다. ([[Environme / nt]] 처럼) */
export function breaksWord(s: string, size: number, maxW: number, font: 'sans' | 'hand' = 'sans', weight = 400) {
  return s
    .trim()
    .split(/\s+/)
    .some((word) => textWidth(word, size, font, weight) > maxW && word.split(WORD_JOINTS).some((part) => textWidth(part, size, font, weight) > maxW));
}

/** 폭에 맞춰 줄을 나눕니다. 띄어쓰기 단위로 나누고, 한 낱말이 너무 길면 글자 단위로 자릅니다. */
export function wrap(s: string, size: number, maxW: number, font: 'sans' | 'hand' = 'sans', weight = 400): string[] {
  const words = s.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  const fits = (t: string) => textWidth(t, size, font, weight) <= maxW;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (fits(next)) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    if (fits(word)) {
      line = word;
      continue;
    }
    // 너무 긴 낱말은 camelCase, 점, 빗금, 밑줄 자리에서 먼저 나누고, 그래도 길면 글자 단위로 자릅니다.
    const parts = word.split(WORD_JOINTS);
    line = '';
    for (const part of parts) {
      if (fits(line + part)) {
        line += part;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const c of part) {
        if (fits(line + c)) line += c;
        else {
          if (line) lines.push(line);
          line = c;
        }
      }
    }
  }
  if (line) lines.push(line);
  // 마지막 줄에 한두 글자만 남으면 앞 줄의 마지막 낱말을 내려 보내 균형을 맞춥니다.
  // 내려 보낸 뒤 앞 줄이 더 짧아지면("가격 / 정보를 안다") 뜻이 끊겨 보이므로 그대로 둡니다.
  const n = lines.length;
  if (n >= 2 && [...lines[n - 1]].length <= 2) {
    const prev = lines[n - 2].split(' ');
    if (prev.length >= 2) {
      const moved = `${prev.pop()} ${lines[n - 1]}`;
      const rest = prev.join(' ');
      if (fits(moved) && textWidth(moved, size, font, weight) <= textWidth(rest, size, font, weight) * 2.2) {
        lines[n - 2] = rest;
        lines[n - 1] = moved;
      }
    }
  }
  return lines;
}

export const lineH = (font: 'sans' | 'hand') => (font === 'hand' ? SKETCH.handLineHeight : SKETCH.lineHeight);
export const blockH = (n: number, size: number, font: 'sans' | 'hand' = 'sans') => (n <= 0 ? 0 : size + (n - 1) * size * lineH(font));

export function textItem(s: string, o: { size: number; font?: 'sans' | 'hand'; weight?: number; tone?: TextItem['tone']; maxW: number; anchor?: 'start' | 'middle'; x: number; y: number; inside?: string }): TextItem {
  const font = o.font ?? 'sans';
  const weight = o.weight ?? 400;
  const lines = wrap(s, o.size, o.maxW, font, weight);
  const w = Math.max(...lines.map((l) => textWidth(l, o.size, font, weight)));
  const h = blockH(lines.length, o.size, font);
  const anchor = o.anchor ?? 'middle';
  return { lines, size: o.size, font, weight, tone: o.tone ?? 'ink', anchor, x: anchor === 'middle' ? o.x - w / 2 : o.x, y: o.y, w, h, inside: o.inside, broken: breaksWord(s, o.size, o.maxW, font, weight) };
}

/** 이름과 작은 설명을 담은 상자 내용 */
export function boxContent(label: string, sub: string | undefined, maxW: number) {
  const L = wrap(label, SKETCH.label, maxW, 'sans', 600);
  const S = sub ? wrap(sub, SKETCH.body, maxW) : [];
  const w = Math.max(...L.map((l) => textWidth(l, SKETCH.label, 'sans', 600)), ...S.map((l) => textWidth(l, SKETCH.body)));
  const h = blockH(L.length, SKETCH.label) + (S.length ? 6 + blockH(S.length, SKETCH.body) : 0);
  return { L, S, w, h };
}

export function placeContent(scene: Scene, box: BoxItem, label: string, sub: string | undefined, maxW: number) {
  const c = boxContent(label, sub, maxW);
  const top = box.y + (box.h - c.h) / 2;
  const cx = box.x + box.w / 2;
  scene.texts.push(textItem(label, { size: SKETCH.label, weight: 600, maxW, x: cx, y: top, inside: box.id }));
  if (sub) scene.texts.push(textItem(sub, { size: SKETCH.body, tone: box.fill === 'tint' ? 'ink' : 'muted', maxW, x: cx, y: top + blockH(c.L.length, SKETCH.label) + 6, inside: box.id }));
}

// ───────────────────────── 손그림 모양 ─────────────────────────

export const f = (n: number) => Number(n.toFixed(1));
export const P = (x: number, y: number) => `${f(x)} ${f(y)}`;

/** 모서리가 둥근 손그림 상자. 마지막 획은 시작점을 조금 지나쳐 손으로 닫은 것처럼 보이게 합니다. */
export function roughRect(b: Rect, round: number, r: () => number) {
  const j = (a = 1.6) => (r() - 0.5) * a;
  const rr = Math.min(round, b.w / 2, b.h / 2);
  const x0 = b.x + j();
  const y0 = b.y + j();
  const x1 = b.x + b.w + j();
  const y1 = b.y + b.h + j();
  const over = Math.min(14, b.w * 0.12);
  return (
    `M${P(x0 + rr, y0 + j(0.8))} L${P(x1 - rr, y0 + j(1.2))} Q${P(x1, y0)} ${P(x1 + j(0.6), y0 + rr)} ` +
    `L${P(x1 + j(1.2), y1 - rr)} Q${P(x1, y1)} ${P(x1 - rr, y1 + j(0.6))} ` +
    `L${P(x0 + rr, y1 + j(1.2))} Q${P(x0, y1)} ${P(x0 + j(0.6), y1 - rr)} ` +
    `L${P(x0 + j(1.2), y0 + rr)} Q${P(x0, y0)} ${P(x0 + rr, y0 + j(0.6))} L${P(x0 + rr + over, y0 + j(1.4))}`
  );
}

/** 손으로 두른 동그라미. 한 바퀴를 조금 지나쳐 겹치게 닫습니다. */
export function roughOval(b: Rect, r: () => number) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const k = 0.5523;
  const j = () => 1 + (r() - 0.5) * 0.07;
  const [l, t, rt, bt] = [(b.w / 2) * j(), (b.h / 2) * j(), (b.w / 2) * j(), (b.h / 2) * j()];
  return (
    `M${P(cx - 2, cy - t)} C${P(cx + rt * k, cy - t)} ${P(cx + rt, cy - t * k)} ${P(cx + rt, cy)} ` +
    `C${P(cx + rt, cy + bt * k)} ${P(cx + rt * k, cy + bt)} ${P(cx, cy + bt)} ` +
    `C${P(cx - l * k, cy + bt)} ${P(cx - l, cy + bt * k)} ${P(cx - l, cy)} ` +
    `C${P(cx - l, cy - t * k)} ${P(cx - l * k, cy - t + 1)} ${P(cx + 4, cy - t - 1)}`
  );
}

/** 휘어진 선과 열린 화살촉. 선을 짧은 마디로 나눈 좌표도 함께 돌려줘 겹침 검사에 씁니다. */
export function arrowPath(x1: number, y1: number, x2: number, y2: number, bend: number, head = true) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = (x1 + x2) / 2 - (dy / len) * len * bend;
  const cy = (y1 + y2) / 2 + (dx / len) * len * bend;
  const segs: Seg[] = [];
  let px = x1;
  let py = y1;
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    const qx = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t ** 2 * x2;
    const qy = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t ** 2 * y2;
    segs.push([px, py, qx, qy]);
    px = qx;
    py = qy;
  }
  let d = `M${P(x1, y1)} Q${P(cx, cy)} ${P(x2, y2)}`;
  if (head) {
    const ang = Math.atan2(y2 - cy, x2 - cx);
    const hl = Math.min(13, len * 0.4);
    const a1 = ang + Math.PI * 0.8;
    const a2 = ang - Math.PI * 0.8;
    const h1: [number, number] = [x2 + Math.cos(a1) * hl, y2 + Math.sin(a1) * hl];
    const h2: [number, number] = [x2 + Math.cos(a2) * hl, y2 + Math.sin(a2) * hl];
    d += ` M${P(...h1)} L${P(x2, y2)} L${P(...h2)}`;
    segs.push([h1[0], h1[1], x2, y2], [x2, y2, h2[0], h2[1]]);
  }
  return { d, segs };
}

/** 모서리가 둥근 꺾인 선. 자로 그은 듯 곧지 않게 마디마다 조금씩 어긋나게 잇습니다. */
export function bentPath(points: [number, number][]) {
  const segs: Seg[] = points.slice(1).map(([x, y], i) => [points[i][0], points[i][1], x, y]);
  let d = `M${P(...points[0])}`;
  points.slice(1, -1).forEach(([x, y], i) => {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 2];
    const la = Math.hypot(ax - x, ay - y) || 1;
    const lb = Math.hypot(bx - x, by - y) || 1;
    const r = Math.min(18, la / 2, lb / 2);
    const j = i % 2 ? -1.2 : 1.2;
    d += ` L${P(x + ((ax - x) / la) * r + j, y + ((ay - y) / la) * r + j)} Q${P(x, y)} ${P(x + ((bx - x) / lb) * r, y + ((by - y) / lb) * r)}`;
  });
  const [ex, ey] = points[points.length - 1];
  const [px, py] = points[points.length - 2];
  d += ` L${P(ex, ey)}`;
  const ang = Math.atan2(ey - py, ex - px);
  const hl = Math.min(13, Math.hypot(ex - px, ey - py) * 0.5);
  const h1: [number, number] = [ex + Math.cos(ang + Math.PI * 0.8) * hl, ey + Math.sin(ang + Math.PI * 0.8) * hl];
  const h2: [number, number] = [ex + Math.cos(ang - Math.PI * 0.8) * hl, ey + Math.sin(ang - Math.PI * 0.8) * hl];
  d += ` M${P(...h1)} L${P(ex, ey)} L${P(...h2)}`;
  segs.push([h1[0], h1[1], ex, ey], [ex, ey, h2[0], h2[1]]);
  return { d, segs };
}

/** 상자 가운데에서 다른 점을 향해 나갈 때 상자 테두리와 만나는 점 */
export function edgePoint(b: Rect, tx: number, ty: number, gap: number) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  const sx = dx === 0 ? Infinity : (b.w / 2 + gap) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (b.h / 2 + gap) / Math.abs(dy);
  const s = Math.min(sx, sy);
  return [cx + dx * s, cy + dy * s] as const;
}

// ───────────────────────── 강조 ─────────────────────────

export function highlighted(spec: SketchSpec, i: number, id?: string) {
  const h = spec.highlight;
  if (h == null) return false;
  const list = Array.isArray(h) ? h : [h];
  return list.some((v) => v === i || (id != null && v === id));
}

// ───────────────────────── 자주 쓰는 치수 ─────────────────────────

export const W = SKETCH.width;
export const PAD: number = SKETCH.pad;
export const BOX_PX = 14;
export const BOX_PY = 13;
