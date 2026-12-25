/**
 * 본문 그림(스케치)을 손그림 SVG로 그립니다.
 * - 설계도(spec.ts)를 받아 배치를 정하고, 상자와 화살표를 연필 결로 그립니다.
 * - 글자는 상자 크기에 맞춰 줄을 나누고, 상자와 선을 피해서 놓습니다. 그래도 겹치면 check.ts 가 알려 줍니다.
 * - 사이트 안에서는 화면 테마 색(var(--text) 등)을 따르고, 파일로 뽑을 때는 밝은 화면이나 어두운 화면 색을 골라 굳힙니다.
 */
import { MIX, STROKE } from '../tokens';
import { hash, rng } from './hash';
import { FONTS, PENCILS, RAISED_PAPER, SKETCH, THEME, pencilFor } from './rules';
import { PENCIL_FILTERS, cssMix, esc, hexMix } from './pencil';
import { parseSketch, type SketchSpec } from './spec';

// ───────────────────────── 장면 ─────────────────────────

export type Rect = { x: number; y: number; w: number; h: number };
export type Seg = [number, number, number, number];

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
};

export type BoxItem = Rect & { id: string; fill: 'paper' | 'tint' | 'none'; dash?: boolean; accent?: boolean; round: number; w0?: number };
export type PathItem = { id: string; d: string; segs: Seg[]; accent?: boolean; dash?: boolean; weight?: number; fill?: 'tint' | 'paper' };

export type Scene = { width: number; height: number; boxes: BoxItem[]; paths: PathItem[]; texts: TextItem[] };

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

const lineH = (font: 'sans' | 'hand') => (font === 'hand' ? SKETCH.handLineHeight : SKETCH.lineHeight);
const blockH = (n: number, size: number, font: 'sans' | 'hand' = 'sans') => (n <= 0 ? 0 : size + (n - 1) * size * lineH(font));

function textItem(s: string, o: { size: number; font?: 'sans' | 'hand'; weight?: number; tone?: TextItem['tone']; maxW: number; anchor?: 'start' | 'middle'; x: number; y: number; inside?: string }): TextItem {
  const font = o.font ?? 'sans';
  const weight = o.weight ?? 400;
  const lines = wrap(s, o.size, o.maxW, font, weight);
  const w = Math.max(...lines.map((l) => textWidth(l, o.size, font, weight)));
  const h = blockH(lines.length, o.size, font);
  const anchor = o.anchor ?? 'middle';
  return { lines, size: o.size, font, weight, tone: o.tone ?? 'ink', anchor, x: anchor === 'middle' ? o.x - w / 2 : o.x, y: o.y, w, h, inside: o.inside, broken: breaksWord(s, o.size, o.maxW, font, weight) };
}

/** 이름과 작은 설명을 담은 상자 내용 */
function boxContent(label: string, sub: string | undefined, maxW: number) {
  const L = wrap(label, SKETCH.label, maxW, 'sans', 600);
  const S = sub ? wrap(sub, SKETCH.body, maxW) : [];
  const w = Math.max(...L.map((l) => textWidth(l, SKETCH.label, 'sans', 600)), ...S.map((l) => textWidth(l, SKETCH.body)));
  const h = blockH(L.length, SKETCH.label) + (S.length ? 6 + blockH(S.length, SKETCH.body) : 0);
  return { L, S, w, h };
}

function placeContent(scene: Scene, box: BoxItem, label: string, sub: string | undefined, maxW: number) {
  const c = boxContent(label, sub, maxW);
  const top = box.y + (box.h - c.h) / 2;
  const cx = box.x + box.w / 2;
  scene.texts.push(textItem(label, { size: SKETCH.label, weight: 600, maxW, x: cx, y: top, inside: box.id }));
  if (sub) scene.texts.push(textItem(sub, { size: SKETCH.body, tone: box.fill === 'tint' ? 'ink' : 'muted', maxW, x: cx, y: top + blockH(c.L.length, SKETCH.label) + 6, inside: box.id }));
}

// ───────────────────────── 손그림 모양 ─────────────────────────

const f = (n: number) => Number(n.toFixed(1));
const P = (x: number, y: number) => `${f(x)} ${f(y)}`;

/** 모서리가 둥근 손그림 상자. 마지막 획은 시작점을 조금 지나쳐 손으로 닫은 것처럼 보이게 합니다. */
function roughRect(b: Rect, round: number, r: () => number) {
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

/** 휘어진 선과 열린 화살촉. 선을 짧은 마디로 나눈 좌표도 함께 돌려줘 겹침 검사에 씁니다. */
function arrowPath(x1: number, y1: number, x2: number, y2: number, bend: number, head = true) {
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

/** 상자 가운데에서 다른 점을 향해 나갈 때 상자 테두리와 만나는 점 */
function edgePoint(b: Rect, tx: number, ty: number, gap: number) {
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

function highlighted(spec: SketchSpec, i: number, id?: string) {
  const h = spec.highlight;
  if (h == null) return false;
  const list = Array.isArray(h) ? h : [h];
  return list.some((v) => v === i || (id != null && v === id));
}

// ───────────────────────── 배치 ─────────────────────────

const W = SKETCH.width;
const PAD: number = SKETCH.pad;
const BOX_PX = 14;
const BOX_PY = 13;

function layoutFlow(spec: Extract<SketchSpec, { kind: 'flow' }>, s: Scene) {
  const n = spec.steps.length;
  const gap = 38;
  const boxW = (W - 2 * PAD - (n - 1) * gap) / n;
  const inner = boxW - 2 * BOX_PX;
  const rowFits = n <= 4 && spec.steps.every((st) => boxContent(st.label, st.sub, inner).L.length <= 3 && (!st.sub || wrap(st.sub, SKETCH.body, inner).length <= 2));
  // 옆 상자와 나란히 달린 메모가 두 줄로 접히면 두 메모가 한 문장처럼 이어져 읽힙니다. 이때는 세로로 놓아 상자마다 한 줄씩 씁니다.
  const noteWraps = (i: number) => !!spec.steps[i].note && wrap(spec.steps[i].note, SKETCH.hand, boxW, 'hand').length > 1;
  const notesRunOn = spec.steps.some((st, i) => i > 0 && !!st.note && !!spec.steps[i - 1].note && (noteWraps(i) || noteWraps(i - 1)));
  const dir = spec.direction ?? (rowFits && !notesRunOn ? 'row' : 'column');

  if (dir === 'row') {
    const contents = spec.steps.map((st) => boxContent(st.label, st.sub, inner));
    const h = Math.max(...contents.map((c) => c.h)) + 2 * BOX_PY;
    const y = PAD;
    let noteBottom = y + h;
    spec.steps.forEach((st, i) => {
      const x = PAD + i * (boxW + gap);
      const box: BoxItem = { id: `s${i}`, x, y, w: boxW, h, fill: highlighted(spec, i, st.id) ? 'tint' : 'paper', dash: st.dash, round: 10 };
      s.boxes.push(box);
      placeContent(s, box, st.label, st.sub, inner);
      if (st.note) {
        const t = textItem(st.note, { size: SKETCH.hand, font: 'hand', tone: 'accent', maxW: boxW, x: x + boxW / 2, y: y + h + 12 });
        s.texts.push(t);
        noteBottom = Math.max(noteBottom, t.y + t.h);
      }
      if (i < n - 1) {
        const a = arrowPath(x + boxW + 6, y + h / 2, x + boxW + gap - 6, y + h / 2, 0.12);
        s.paths.push({ id: `a${i}`, ...a, accent: highlighted(spec, i + 1, spec.steps[i + 1].id) });
      }
    });
    s.height = noteBottom + PAD;
    return;
  }

  // 세로: 상자를 한 줄로 내려 쓰고, 메모는 오른쪽에 둡니다.
  const hasNote = spec.steps.some((st) => st.note);
  const colW = hasNote ? 300 : Math.min(420, Math.max(240, ...spec.steps.map((st) => boxContent(st.label, st.sub, 392).w + 2 * BOX_PX)));
  const x = hasNote ? PAD + 8 : (W - colW) / 2;
  const vgap = 40;
  let y = PAD;
  spec.steps.forEach((st, i) => {
    const c = boxContent(st.label, st.sub, colW - 2 * BOX_PX);
    const h = c.h + 2 * BOX_PY;
    const box: BoxItem = { id: `s${i}`, x, y, w: colW, h, fill: highlighted(spec, i, st.id) ? 'tint' : 'paper', dash: st.dash, round: 10 };
    s.boxes.push(box);
    placeContent(s, box, st.label, st.sub, colW - 2 * BOX_PX);
    if (st.note) {
      const nx = x + colW + 26;
      const maxW = W - 8 - nx;
      const t = textItem(st.note, { size: SKETCH.hand, font: 'hand', tone: 'accent', anchor: 'start', maxW, x: nx, y: 0 });
      t.y = y + (h - t.h) / 2;
      s.texts.push(t);
      s.paths.push({ id: `n${i}`, ...arrowPath(nx - 6, y + h / 2, x + colW + 6, y + h / 2, 0.25, false), dash: true, weight: 0.6 });
    }
    if (i < spec.steps.length - 1) {
      s.paths.push({ id: `a${i}`, ...arrowPath(x + colW / 2, y + h + 6, x + colW / 2 + 2, y + h + vgap - 6, 0.08), accent: highlighted(spec, i + 1, spec.steps[i + 1].id) });
    }
    y += h + vgap;
  });
  s.height = y - vgap + PAD;
}

function layoutLayers(spec: Extract<SketchSpec, { kind: 'layers' }>, s: Scene) {
  const arrow = spec.arrow ?? 'none';
  const right = arrow === 'none' ? W - PAD : W - PAD - 46;
  const labelW = 150;
  const chipH = blockH(1, SKETCH.body) + 14;
  const gap = 14;
  let y = PAD;
  const top = y;
  spec.layers.forEach((layer, i) => {
    const bx = PAD;
    const bw = right - PAD;
    const tint = highlighted(spec, i, layer.id);
    const label = textItem(layer.label, { size: SKETCH.label, weight: 600, maxW: labelW - 18, anchor: 'start', x: bx + 18, y: 0, inside: `l${i}` });
    // 칩을 오른쪽 칸에 흘려 놓습니다.
    const cx0 = bx + labelW + 8;
    const cx1 = bx + bw - 16;
    const chips: { t: string; x: number; row: number; w: number }[] = [];
    let cx = cx0;
    let row = 0;
    for (const item of layer.items ?? []) {
      const w = Math.min(textWidth(item, SKETCH.body) + 22, cx1 - cx0);
      if (cx + w > cx1 && cx > cx0) {
        row++;
        cx = cx0;
      }
      chips.push({ t: item, x: cx, row, w });
      cx += w + 10;
    }
    const chipsH = chips.length ? (row + 1) * chipH + row * 8 : 0;
    const note = layer.note ? textItem(layer.note, { size: SKETCH.hand, font: 'hand', tone: 'accent', anchor: 'start', maxW: cx1 - cx0, x: cx0, y: 0, inside: `l${i}` }) : undefined;
    const contentH = Math.max(label.h, chipsH + (note ? (chipsH ? 8 : 0) + note.h : 0));
    const h = contentH + 2 * 16;
    const box: BoxItem = { id: `l${i}`, x: bx, y, w: bw, h, fill: tint ? 'tint' : 'paper', round: 12 };
    s.boxes.push(box);
    label.y = y + (h - label.h) / 2;
    s.texts.push(label);
    const cTop = y + (h - (chipsH + (note ? (chipsH ? 8 : 0) + note.h : 0))) / 2;
    chips.forEach((c, k) => {
      const chip: BoxItem = { id: `l${i}c${k}`, x: c.x, y: cTop + c.row * (chipH + 8), w: c.w, h: chipH, fill: 'paper', round: chipH / 2, w0: 0.6 };
      s.boxes.push(chip);
      s.texts.push(textItem(c.t, { size: SKETCH.body, maxW: c.w - 12, x: c.x + c.w / 2, y: chip.y + 7, inside: chip.id }));
    });
    if (note) {
      note.y = cTop + chipsH + (chipsH ? 8 : 0);
      s.texts.push(note);
    }
    y += h + gap;
  });
  const bottom = y - gap;
  if (arrow !== 'none') {
    const ax = W - PAD - 20;
    const [y1, y2] = arrow === 'down' ? [top + 10, bottom - 10] : [bottom - 10, top + 10];
    s.paths.push({ id: 'dir', ...arrowPath(ax, y1, ax + 3, y2, 0.03), accent: true, weight: 1.1 });
  }
  y = bottom;
  if (spec.arrowNote) {
    const t = textItem(spec.arrowNote, { size: SKETCH.hand, font: 'hand', tone: 'accent', maxW: W - 2 * PAD, x: W / 2, y: y + 12 });
    s.texts.push(t);
    y = t.y + t.h;
  }
  s.height = y + PAD;
}

function layoutCompare(spec: Extract<SketchSpec, { kind: 'compare' }>, s: Scene) {
  const n = spec.columns.length;
  const arrow = spec.arrow ?? n === 2;
  const gap = arrow ? 44 : 20;
  const colW = (W - 2 * PAD - (n - 1) * gap) / n;
  const inner = colW - 2 * 16;
  const bulletW = 16;
  const cols = spec.columns.map((c, i) => {
    const title = textItem(c.title, { size: SKETCH.label, weight: 600, maxW: inner, x: 0, y: 0, inside: `c${i}` });
    const items = c.items.map((it) => textItem(it, { size: SKETCH.body, maxW: inner - bulletW, anchor: 'start', x: 0, y: 0, inside: `c${i}` }));
    const h = 18 + title.h + 18 + items.reduce((a, t) => a + t.h, 0) + (items.length - 1) * 10 + 20;
    return { title, items, h };
  });
  const H = Math.max(...cols.map((c) => c.h));
  const tintIndex = spec.highlight == null && arrow ? n - 1 : -1;
  cols.forEach((c, i) => {
    const x = PAD + i * (colW + gap);
    const box: BoxItem = { id: `c${i}`, x, y: PAD, w: colW, h: H, fill: highlighted(spec, i, spec.columns[i].id) || i === tintIndex ? 'tint' : 'paper', round: 12 };
    s.boxes.push(box);
    c.title.x = x + colW / 2 - c.title.w / 2;
    c.title.y = PAD + 18;
    s.texts.push(c.title);
    const uy = c.title.y + c.title.h + 9;
    s.paths.push({ id: `u${i}`, ...arrowPath(x + 18, uy, x + colW - 18, uy + 1, 0.02, false), weight: 0.55 });
    let y = uy + 13;
    c.items.forEach((t, k) => {
      t.x = x + 16 + bulletW;
      t.y = y;
      s.texts.push(t);
      const by = y + SKETCH.body * 0.52;
      s.paths.push({ id: `b${i}-${k}`, ...arrowPath(x + 16, by, x + 16 + 8, by - 1, 0, false), weight: 0.9 });
      y += t.h + 10;
    });
    if (arrow && i < n - 1) s.paths.push({ id: `a${i}`, ...arrowPath(x + colW + 8, PAD + H / 2, x + colW + gap - 8, PAD + H / 2, 0.14), accent: true });
  });
  s.height = PAD + H + PAD;
}

function layoutCycle(spec: Extract<SketchSpec, { kind: 'cycle' }>, s: Scene) {
  const n = spec.steps.length;
  const boxW = n <= 4 ? 176 : 158;
  const inner = boxW - 2 * BOX_PX;
  const contents = spec.steps.map((st) => boxContent(st.label, st.sub, inner));
  const boxH = Math.max(...contents.map((c) => c.h)) + 2 * BOX_PY;
  const rx = (W - 2 * PAD - boxW) / 2;
  const ry = n <= 4 ? 120 : 140;
  const cx = W / 2;
  const cy = PAD + boxH / 2 + ry;
  const angle = (i: number) => -Math.PI / 2 + (i / n) * Math.PI * 2;
  const boxes = spec.steps.map((st, i) => {
    const a = angle(i);
    const bx = cx + Math.cos(a) * rx - boxW / 2;
    const by = cy + Math.sin(a) * ry - boxH / 2;
    const box: BoxItem = { id: `s${i}`, x: bx, y: by, w: boxW, h: boxH, fill: highlighted(spec, i, st.id) ? 'tint' : 'paper', dash: st.dash, round: 14 };
    s.boxes.push(box);
    placeContent(s, box, st.label, st.sub, inner);
    return box;
  });
  const inside = (b: Rect, x: number, y: number) => x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 8 && y < b.y + b.h + 8;
  for (let i = 0; i < n; i++) {
    const a0 = angle(i);
    const a1 = angle(i + 1);
    const pts: [number, number][] = [];
    for (let k = 0; k <= 60; k++) {
      const a = a0 + ((a1 - a0) * k) / 60;
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry;
      if (!inside(boxes[i], x, y) && !inside(boxes[(i + 1) % n], x, y)) pts.push([x, y]);
    }
    if (pts.length < 2) continue;
    const [sx, sy] = pts[0];
    const [ex, ey] = pts[pts.length - 1];
    const m = pts[Math.floor(pts.length / 2)];
    // 호의 가운데 점을 지나도록 휨 정도를 맞춥니다.
    const dx = ex - sx;
    const dy = ey - sy;
    const len = Math.hypot(dx, dy) || 1;
    const off = ((m[0] - (sx + ex) / 2) * -dy + (m[1] - (sy + ey) / 2) * dx) / len;
    const bend = (off * 2) / len;
    s.paths.push({ id: `a${i}`, ...arrowPath(sx, sy, ex, ey, bend), accent: highlighted(spec, (i + 1) % n, spec.steps[(i + 1) % n].id) });
  }
  if (spec.center) {
    const t = textItem(spec.center, { size: SKETCH.hand + 3, font: 'hand', tone: 'accent', maxW: rx, x: cx, y: 0 });
    t.y = cy - t.h / 2;
    s.texts.push(t);
  }
  s.height = cy + ry + boxH / 2 + PAD;
}

function layoutGraph(spec: Extract<SketchSpec, { kind: 'graph' }>, s: Scene) {
  const cols = Math.max(...spec.nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...spec.nodes.map((n) => n.row)) + 1;
  const colW = (W - 2 * PAD) / cols;
  // 양옆 칸이 비어 있으면 상자를 조금 넓혀 긴 코드 이름이 글자 중간에서 잘리지 않게 합니다.
  const taken = new Set(spec.nodes.map((n) => `${n.col},${n.row}`));
  const maxBoxW = (n: (typeof spec.nodes)[number]) => {
    const inner = colW - 24 - 2 * BOX_PX;
    const cut = breaksWord(n.label, SKETCH.label, inner, 'sans', 600) || (!!n.sub && breaksWord(n.sub, SKETCH.body, inner));
    const alone = !taken.has(`${n.col - 1},${n.row}`) && !taken.has(`${n.col + 1},${n.row}`);
    return cut && alone ? colW + 12 : colW - 24;
  };
  const contents = new Map(spec.nodes.map((n) => [n.id, boxContent(n.label, n.sub, Math.min(maxBoxW(n), 220) - 2 * BOX_PX)]));
  const rowH = Array.from({ length: rows }, (_, r) => Math.max(0, ...spec.nodes.filter((n) => n.row === r).map((n) => contents.get(n.id)!.h + 2 * BOX_PY)));
  const vgap = spec.edges.some((e) => e.label) ? 74 : 56;
  const rowY: number[] = [];
  let y = PAD;
  for (let r = 0; r < rows; r++) {
    rowY.push(y);
    y += (rowH[r] || 0) + (rowH[r] ? vgap : 0);
  }
  const byId = new Map<string, BoxItem>();
  spec.nodes.forEach((n, i) => {
    const c = contents.get(n.id)!;
    const w = Math.min(maxBoxW(n), Math.max(c.w + 2 * BOX_PX + 8, 96));
    const h = rowH[n.row];
    const box: BoxItem = {
      id: `n:${n.id}`,
      x: PAD + colW * (n.col + 0.5) - w / 2,
      y: rowY[n.row],
      w,
      h,
      fill: highlighted(spec, i, n.id) ? 'tint' : 'paper',
      dash: n.dash,
      round: n.shape === 'pill' ? h / 2 : 10,
    };
    s.boxes.push(box);
    byId.set(n.id, box);
    placeContent(s, box, n.label, n.sub, w - 2 * BOX_PX);
  });
  const height = y - vgap + PAD;
  const pairs = new Set(spec.edges.map((e) => `${e.from}>${e.to}`));
  const labels: EdgeLabel[] = [];
  spec.edges.forEach((e, i) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) return;
    const [x1, y1] = edgePoint(a, b.x + b.w / 2, b.y + b.h / 2, 6);
    const [x2, y2] = edgePoint(b, a.x + a.w / 2, a.y + a.h / 2, 7);
    const back = pairs.has(`${e.to}>${e.from}`);
    const bend = back ? 0.16 : 0.06;
    const id = `e${i}`;
    s.paths.push({ id, ...arrowPath(x1, y1, x2, y2, bend), dash: e.dash, accent: highlighted(spec, -1, `${e.from}>${e.to}`) });
    if (!e.label) return;
    const cx = (x1 + x2) / 2 - (y2 - y1) * bend;
    const cy = (y1 + y2) / 2 + (x2 - x1) * bend;
    const at = (t: number): [number, number] => [(1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t ** 2 * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t ** 2 * y2];
    labels.push({ id, text: e.label, at, mid: at(0.5) });
  });
  // 선 이름은 선을 다 그은 뒤에 놓아야 다른 선과 상자를 모두 피할 수 있습니다.
  for (const l of labels) s.texts.push(edgeLabel(s, l, height));
  s.height = height;
}

const GAP_LABEL = 7;

/** 이름을 달 선. at 은 선 위의 자리(0은 시작, 1은 끝)를 좌표로 바꿉니다. */
type EdgeLabel = { id: string; text: string; at: (t: number) => [number, number]; mid: [number, number] };

/**
 * 선 이름은 선 위에 얹지 않고 선 바로 곁에 둡니다. 선이 끊기지 않아 어디서 어디로 가는지 잘 보입니다.
 * 가로선은 위쪽, 세로선은 오른쪽을 먼저 보고, 상자나 다른 선, 글자에 걸리면 반대쪽이나 선의 다른 자리로 옮깁니다.
 * 곁에 놓을 자리가 없을 때만 선 가운데에 얹고 바탕색으로 선을 가립니다.
 */
function edgeLabel(s: Scene, l: EdgeLabel, height: number): TextItem {
  const item = (maxW: number) => textItem(l.text, { size: SKETCH.hand, font: 'hand', tone: 'accent', maxW, x: l.mid[0], y: l.mid[1] });
  // 한 줄로 놓을 자리가 없으면 두 줄로 접어 한 번 더 찾습니다.
  const one = item(176);
  const two = item(100);
  const found = besideLine(s, l, one, height) ?? (two.lines.length > one.lines.length && !two.broken ? besideLine(s, l, two, height) : undefined);
  return found ?? { ...one, x: l.mid[0] - one.w / 2, y: l.mid[1] - one.h / 2, knockout: true, on: l.id };
}

function besideLine(s: Scene, l: EdgeLabel, t: TextItem, height: number): TextItem | undefined {
  const hit = (r: Rect, pad: number, o: Rect) => r.x - pad < o.x + o.w && r.x + r.w + pad > o.x && r.y - pad < o.y + o.h && r.y + r.h + pad > o.y;
  const crosses = (r: Rect, pad: number, p: PathItem) => p.segs.some((seg) => segHitsRect(seg, { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad }));
  let best: { cost: number; x: number; y: number } | undefined;
  for (const at of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
    const [px, py] = l.at(at);
    const [ax, ay] = l.at(at - 0.05);
    const [bx, by] = l.at(at + 0.05);
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let nx = -(by - ay) / len;
    let ny = (bx - ax) / len;
    if (Math.abs(ny) > 0.35 ? ny > 0 : nx < 0) [nx, ny] = [-nx, -ny];
    for (const side of [1, -1]) {
      for (const gap of [GAP_LABEL, GAP_LABEL * 2]) {
        const d = side * ((Math.abs(nx) * t.w) / 2 + (Math.abs(ny) * t.h) / 2 + gap);
        const r: Rect = { x: px + nx * d - t.w / 2, y: py + ny * d - t.h / 2, w: t.w, h: t.h };
        let cost = Math.abs(at - 0.5) * 60 + (side < 0 ? 10 : 0) + gap;
        if (r.x < 4 || r.y < 0 || r.x + r.w > s.width - 4 || r.y + r.h > height) cost += 1000;
        for (const b of s.boxes) if (hit(r, 5, b)) cost += 1000;
        for (const o of s.texts) if (!o.inside && hit(r, 12, o)) cost += 1000;
        for (const p of s.paths) {
          if (crosses(r, 3, p)) cost += 1000;
          else if (p.id !== l.id && crosses(r, 12, p)) cost += 40;
        }
        if (!best || cost < best.cost) best = { cost, x: r.x, y: r.y };
      }
    }
  }
  return best && best.cost < 1000 ? { ...t, x: best.x, y: best.y } : undefined;
}

function layoutBars(spec: Extract<SketchSpec, { kind: 'bars' }>, s: Scene) {
  const unit = spec.unit ?? '';
  const labelW = Math.min(200, Math.max(...spec.bars.map((b) => textWidth(b.label, SKETCH.body, 'sans', 500))) + 4);
  const valueW = Math.max(...spec.bars.map((b) => textWidth(`${b.value}${unit}`, SKETCH.label, 'sans', 600))) + 14;
  const x0 = PAD + labelW + 16;
  const maxLen = W - PAD - valueW - x0;
  const max = spec.max ?? Math.max(...spec.bars.map((b) => b.value), 1);
  const barH = 30;
  let y = PAD;
  spec.bars.forEach((b, i) => {
    const label = textItem(b.label, { size: SKETCH.body, weight: 500, maxW: labelW, anchor: 'start', x: PAD, y: 0 });
    const rowH = Math.max(label.h, barH);
    label.y = y + (rowH - label.h) / 2;
    s.texts.push(label);
    const len = Math.max(6, (b.value / max) * maxLen);
    const by = y + (rowH - barH) / 2;
    const tint = highlighted(spec, i, b.id);
    s.boxes.push({ id: `b${i}`, x: x0, y: by, w: len, h: barH, fill: tint ? 'tint' : 'none', round: 6 });
    // 빗금으로 색연필 칠한 느낌을 냅니다.
    let d = '';
    for (let hx = x0 + 6; hx < x0 + len - 2; hx += 9) {
      const top = Math.min(hx + barH * 0.55, x0 + len - 3);
      d += `M${P(hx, by + barH - 5)} L${P(top, by + 5)} `;
    }
    if (d) s.paths.push({ id: `h${i}`, d, segs: [], weight: 0.45, accent: tint });
    const v = textItem(`${b.value}${unit}`, { size: SKETCH.label, weight: 600, tone: tint ? 'accent' : 'ink', maxW: valueW + 40, anchor: 'start', x: x0 + len + 10, y: by + (barH - SKETCH.label) / 2 });
    s.texts.push(v);
    y += rowH;
    if (b.note) {
      const t = textItem(b.note, { size: SKETCH.hand, font: 'hand', tone: 'accent', anchor: 'start', maxW: W - PAD - x0, x: x0, y: y + 4 });
      s.texts.push(t);
      y = t.y + t.h;
    }
    y += 18;
  });
  s.height = y - 18 + PAD;
}

export function layout(spec: SketchSpec): Scene {
  const s: Scene = { width: W, height: 0, boxes: [], paths: [], texts: [] };
  switch (spec.kind) {
    case 'flow':
      layoutFlow(spec, s);
      break;
    case 'layers':
      layoutLayers(spec, s);
      break;
    case 'compare':
      layoutCompare(spec, s);
      break;
    case 'cycle':
      layoutCycle(spec, s);
      break;
    case 'graph':
      layoutGraph(spec, s);
      break;
    case 'bars':
      layoutBars(spec, s);
      break;
  }
  s.height = Math.ceil(s.height);
  return s;
}

// ───────────────────────── 색 ─────────────────────────

export type SketchTheme = 'site' | 'dark' | 'navy' | 'light';

type Paint = { ink: string; muted: string; paper: string; tint: string; accent: string; bg: string };


/** 본문 그림의 칠 색. 검사기가 바탕과의 대비를 볼 때도 씁니다. */
export function paintFor(pencil: string, theme: SketchTheme): Paint {
  if (theme === 'site') {
    return {
      ink: 'var(--text)',
      muted: 'var(--text-2)',
      paper: RAISED_PAPER,
      tint: cssMix(pencil, 'var(--bg)', MIX.sketchTint),
      accent: cssMix(pencil, 'var(--text)', MIX.sketchAccent),
      bg: 'var(--bg)',
    };
  }
  const t = THEME[theme];
  return { ink: t.text, muted: t.text2, paper: t.paper, tint: hexMix(pencil, t.bg, theme === 'light' ? MIX.sketchTintLight : MIX.sketchTintDark), accent: hexMix(pencil, t.text, MIX.sketchAccent), bg: t.bg };
}

// ───────────────────────── 그리기 ─────────────────────────

const WEIGHT = STROKE.sketch;
const [DASH_ON, DASH_OFF] = STROKE.dash.sketch;

export type RenderOptions = {
  /** site: 사이트 화면 테마를 따릅니다(기본). dark, light: 색을 굳혀 파일 하나로도 보이게 합니다. */
  theme?: SketchTheme;
  /** 글 분류. 색을 정하지 않았을 때 분류에 맞는 색연필을 고릅니다. */
  category?: string;
  /** 색을 고를 때 쓰는 씨앗. 보통 글 id */
  seed?: string;
};

export function renderScene(scene: Scene, spec: SketchSpec, o: RenderOptions = {}): string {
  const theme = o.theme ?? 'site';
  const seed = o.seed ?? JSON.stringify(spec);
  const pencil = spec.color && spec.color in PENCILS ? PENCILS[spec.color as keyof typeof PENCILS] : pencilFor(o.category, seed, spec.color);
  const paint = paintFor(pencil, theme);
  const r = rng(`sketch:${hash(JSON.stringify(spec))}`);
  const fillOf = (v: string) => (v === 'tint' ? paint.tint : v === 'paper' ? paint.paper : 'none');
  const off = STROKE.offset.sketch;

  const shapes = scene.boxes.map((b) => ({ b, d: roughRect(b, b.round, r) }));
  const fills = shapes
    .filter(({ b }) => b.fill !== 'none')
    .map(({ b, d }) => `<path d="${d}" style="fill:${fillOf(b.fill)};stroke:none"/>`)
    .join('');
  const outlines = shapes
    .map(({ b, d }) => {
      const dash = b.dash ? ` stroke-dasharray="${f(WEIGHT * DASH_ON)} ${f(WEIGHT * DASH_OFF)}"` : '';
      return `<path d="${d}" style="fill:none;stroke:${b.accent ? paint.accent : paint.ink}" stroke-width="${f(WEIGHT * (b.w0 ?? 1))}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
    })
    .join('');
  const lines = scene.paths
    .map((p) => {
      const dash = p.dash ? ` stroke-dasharray="${f(WEIGHT * DASH_ON)} ${f(WEIGHT * DASH_OFF)}"` : '';
      return `<path d="${p.d}" style="fill:none;stroke:${p.accent ? paint.accent : paint.ink}" stroke-width="${f(WEIGHT * (p.weight ?? 1))}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
    })
    .join('');

  const family = (font: 'sans' | 'hand') => (theme === 'site' ? (font === 'hand' ? 'var(--font-hand)' : 'var(--font-sans)') : FONTS[font]);
  const toneColor = { ink: paint.ink, muted: paint.muted, accent: paint.accent };
  const knock = scene.texts
    .filter((t) => t.knockout)
    .map((t) => `<rect x="${f(t.x - 5)}" y="${f(t.y - 2)}" width="${f(t.w + 10)}" height="${f(t.h + 4)}" rx="6" style="fill:${paint.bg}"/>`)
    .join('');
  const texts = scene.texts
    .map((t) => {
      const ax = t.anchor === 'middle' ? t.x + t.w / 2 : t.x;
      const spans = t.lines
        .map((l, i) => `<tspan x="${f(ax)}" y="${f(t.y + t.size * 0.86 + i * t.size * lineH(t.font))}">${esc(l)}</tspan>`)
        .join('');
      return `<text text-anchor="${t.anchor}" font-size="${t.size}" font-weight="${t.weight}" style="fill:${toneColor[t.tone]};font-family:${family(t.font)}">${spans}</text>`;
    })
    .join('');

  const H = scene.height;
  const defs = theme === 'site' ? '' : `<defs>${PENCIL_FILTERS}</defs><rect width="${W}" height="${H}" fill="${paint.bg}"/>`;
  const label = esc(spec.caption);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="sketch-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}" style="width:100%;height:auto;max-width:${W}px;margin-inline:auto;overflow:visible">` +
    defs +
    `<g filter="url(#pencil)"><g transform="translate(${off} ${f(off * 0.7)})">${fills}</g>${outlines}${lines}</g>` +
    knock +
    texts +
    `</svg>`
  );
}

export function sketchSvg(spec: SketchSpec, o: RenderOptions = {}) {
  return renderScene(layout(spec), spec, o);
}

/** 글 본문에 넣는 그림 한 장. 그림 아래에 설명을 붙입니다. */
export function sketchFigure(spec: SketchSpec, o: RenderOptions = {}) {
  return `<figure class="sketch" data-kind="${spec.kind}">${sketchSvg(spec, o)}<figcaption>${esc(spec.caption)}</figcaption></figure>`;
}

/** 편집기가 본문에 끼워 넣을 마크다운 코드 블록 */
export function sketchFence(spec: SketchSpec) {
  return '```sketch\n' + JSON.stringify(spec, null, 2) + '\n```';
}

/**
 * 마크다운의 ```sketch 코드 블록을 그림으로 바꿉니다. 블로그 빌드와 편집기 미리보기가 함께 씁니다.
 * 설계도가 틀려도 빌드를 멈추지 않고, 무엇이 틀렸는지 적은 상자를 대신 보여 줍니다.
 */
export function sketchBlockHtml(source: string, o: RenderOptions = {}): string {
  const parsed = parseSketch(source);
  if (!parsed.spec) {
    const why = parsed.errors.slice(0, 3).map((e) => `<li>${esc(e)}</li>`).join('');
    return `<div class="sketch-error" role="note" style="border:1px dashed var(--line, currentColor);border-radius:12px;padding:12px 16px;font-size:14px;color:var(--text-2)"><strong>그림 설계도를 읽지 못했어요</strong><ul style="margin:6px 0 0">${why}</ul></div>`;
  }
  return sketchFigure(parsed.spec, o);
}
