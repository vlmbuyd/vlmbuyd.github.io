/**
 * 본문 그림(스케치)을 손그림 SVG로 그립니다.
 * - 설계도(spec.ts)를 받아 배치를 정하고, 상자와 화살표를 연필 결로 그립니다.
 * - 글자는 상자 크기에 맞춰 줄을 나누고, 상자와 선을 피해서 놓습니다. 그래도 겹치면 check.ts 가 알려 줍니다.
 * - 사이트 안에서는 화면 테마 색(var(--text) 등)을 따르고, 파일로 뽑을 때는 밝은 화면이나 어두운 화면 색을 골라 굳힙니다.
 */
import { MIX, STROKE } from '../tokens';
import { hash, rng } from './hash';
import { drawFigure } from './figures';
import { FONTS, PENCILS, RAISED_PAPER, SKETCH, THEME, pencilFor } from './rules';
import { PENCIL_FILTERS, cssMix, esc, hexMix } from './pencil';
import { BOX_PX, BOX_PY, P, PAD, W, arrowPath, bentPath, blockH, boxContent, breaksWord, edgePoint, f, highlighted, lineH, placeContent, roughOval, roughRect, segHitsRect, textItem, textWidth, wrap, type BoxItem, type PathItem, type Rect, type Scene, type Seg, type TextItem } from './scene';
import { parseSketch, type SketchSpec } from './spec';
import { layoutWorkflow, renderWorkflow, workflowFigure } from './workflow';

export { breaksWord, segHitsRect, textWidth, wrap } from './scene';
export type { BoxItem, PathItem, Rect, Scene, Seg, TextItem } from './scene';

// ───────────────────────── 배치 ─────────────────────────

function layoutFlow(spec: Extract<SketchSpec, { kind: 'flow' }>, s: Scene) {
  const n = spec.steps.length;
  if (spec.direction === 'wrap') return wrapFlow(spec, s);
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

/** 한 줄에 세 단계씩 놓고, 줄 끝에서 다음 줄 처음으로 이어 갑니다. */
function wrapFlow(spec: Extract<SketchSpec, { kind: 'flow' }>, s: Scene) {
  const n = spec.steps.length;
  const per = 3;
  const gap = 38;
  const boxW = (W - 2 * PAD - (per - 1) * gap) / per;
  const inner = boxW - 2 * BOX_PX;
  const h = Math.max(...spec.steps.map((st) => boxContent(st.label, st.sub, inner).h)) + 2 * BOX_PY;
  const vgap = 58;
  spec.steps.forEach((st, i) => {
    const row = Math.floor(i / per);
    const inRow = Math.min(per, n - row * per);
    // 덜 찬 줄은 가운데에 놓습니다.
    const x = PAD + (i % per) * (boxW + gap) + ((per - inRow) * (boxW + gap)) / 2;
    const y = PAD + row * (h + vgap);
    const box: BoxItem = { id: `s${i}`, x, y, w: boxW, h, fill: highlighted(spec, i, st.id) ? 'tint' : 'paper', dash: st.dash, round: 10 };
    s.boxes.push(box);
    placeContent(s, box, st.label, st.sub, inner);
    if (i === n - 1) return;
    const accent = highlighted(spec, i + 1, spec.steps[i + 1].id);
    if (i % per < per - 1) s.paths.push({ id: `a${i}`, ...arrowPath(x + boxW + 6, y + h / 2, x + boxW + gap - 6, y + h / 2, 0.12), accent });
    else {
      const nextRow = Math.min(per, n - (row + 1) * per);
      const nx = PAD + ((per - nextRow) * (boxW + gap)) / 2 + boxW / 2;
      s.paths.push({ id: `a${i}`, ...bentPath([[x + boxW / 2, y + h + 5], [x + boxW / 2, y + h + vgap / 2], [nx, y + h + vgap / 2], [nx, y + h + vgap - 7]]), accent });
    }
  });
  s.height = PAD + (Math.floor((n - 1) / per) + 1) * (h + vgap) - vgap + PAD;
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

type Pt = [number, number];

/** 묶음 안쪽 여백. 이름은 위쪽에, band 면 왼쪽 칸에 적습니다. */
const GROUP = { top: 18, bottom: 16, side: 13 };

/** 꺾인 선: 옆으로 나가 위나 아래로 들어가는 길과, 위아래로 나가 옆으로 들어가는 길 가운데 다른 상자를 덜 지나는 쪽을 고릅니다. */
function elbowPath(a: BoxItem, b: BoxItem, others: BoxItem[], taken: Seg[]) {
  const ac: Pt = [a.x + a.w / 2, a.y + a.h / 2];
  const bc: Pt = [b.x + b.w / 2, b.y + b.h / 2];
  const right = bc[0] > ac[0];
  const below = bc[1] > ac[1];
  const sideOf = (r: BoxItem, toRight: boolean, gap: number): Pt => [toRight ? r.x + r.w + gap : r.x - gap, r.y + r.h / 2];
  const edgeOf = (r: BoxItem, down: boolean, gap: number): Pt => [r.x + r.w / 2, down ? r.y + r.h + gap : r.y - gap];
  if (Math.abs(ac[0] - bc[0]) < 6) return [edgeOf(a, below, 6), edgeOf(b, !below, 7)];
  if (Math.abs(ac[1] - bc[1]) < 6) return [sideOf(a, right, 6), sideOf(b, !right, 7)];
  const p1 = sideOf(a, right, 6);
  const p2 = edgeOf(b, !below, 7);
  const q1 = edgeOf(a, below, 6);
  const q2 = sideOf(b, !right, 7);
  const ways: Pt[][] = [];
  if (right ? p2[0] > p1[0] + 12 : p2[0] < p1[0] - 12) ways.push([p1, [p2[0], p1[1]], p2]);
  if (right ? q2[0] > q1[0] + 12 : q2[0] < q1[0] - 12) ways.push([q1, [q1[0], q2[1]], q2]);
  const mid = (q1[1] + p2[1]) / 2;
  ways.push([q1, [q1[0], mid], [p2[0], mid], p2]);
  // 묶음에서 나가는 선은 아래로 먼저 빠져나옵니다.
  if (a.id.startsWith('g:')) ways.reverse();
  const hits = (way: Pt[], r: Rect, pad: number) => way.slice(1).some(([x, y], i) => Math.min(x, way[i][0]) < r.x + r.w + pad && Math.max(x, way[i][0]) > r.x - pad && Math.min(y, way[i][1]) < r.y + r.h + pad && Math.max(y, way[i][1]) > r.y - pad);
  const cost = (way: Pt[]) => others.filter((o) => hits(way, o, 6)).length * 2 + taken.filter(([x1, y1, x2, y2]) => hits(way, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }, 4)).length + (way.length > 3 ? 0.5 : 0);
  return ways.reduce((best, way) => (cost(way) < cost(best) ? way : best));
}

function layoutGraph(spec: Extract<SketchSpec, { kind: 'graph' }>, s: Scene) {
  const cols = Math.max(...spec.nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...spec.nodes.map((n) => n.row)) + 1;
  // 띠로 묶으면 첫 칸은 이름만 적는 좁은 칸이 됩니다.
  const nameW = spec.groups?.some((g) => g.band) ? 130 : 0;
  const colW = nameW ? (W - 2 * PAD - nameW) / (cols - 1) : (W - 2 * PAD) / cols;
  const colX = (col: number) => PAD + (nameW ? nameW + colW * (col - 0.5) : colW * (col + 0.5));
  const noteW = Math.min(colW - 16, 300);
  const noteSize = SKETCH.hand - 4;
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
  const groups = (spec.groups ?? []).map((g) => {
    const at = spec.nodes.filter((n) => g.nodes.includes(n.id));
    const cs = at.map((n) => n.col);
    const span = Math.max(...cs) - Math.min(...cs) + 1;
    const natural = (span - 1) * colW + Math.max(...at.map((n) => Math.min(colW - 24, Math.max(contents.get(n.id)!.w + 2 * BOX_PX + 8, 96))));
    const label = textItem(g.label, { size: g.band ? SKETCH.hand - 6 : SKETCH.hand, font: 'hand', tone: 'accent', maxW: g.band ? nameW + 2 : Math.max(natural, span * colW - 46), anchor: 'start', x: 0, y: 0 });
    const sub = g.sub ? textItem(g.sub, { size: SKETCH.hand - 8, font: 'hand', tone: 'muted', maxW: nameW - 8, anchor: 'start', x: 0, y: 0 }) : undefined;
    return { ...g, label, sub, top: g.band ? GROUP.top : GROUP.top + label.h, first: Math.min(...at.map((n) => n.row)), last: Math.max(...at.map((n) => n.row)) };
  });
  // 띠의 이름과 설명이 상자보다 길면 그만큼 줄을 높입니다.
  for (const g of groups) if (g.band && g.first === g.last) rowH[g.first] = Math.max(rowH[g.first], g.label.h + (g.sub ? g.sub.h + 10 : 0) - 8);
  const rowY: number[] = [];
  let y = PAD;
  for (let r = 0; r < rows; r++) {
    y += Math.max(0, ...groups.filter((g) => g.first === r).map((g) => g.top));
    rowY.push(y);
    if (groups.some((g) => g.last === r)) y += GROUP.bottom;
    y += Math.max(0, ...spec.nodes.filter((n) => n.row === r && n.note).map((n) => 12 + blockH(wrap(n.note!, noteSize, noteW, 'hand').length, noteSize, 'hand') - 20));
    y += (rowH[r] || 0) + (rowH[r] ? vgap : 0);
  }
  const byId = new Map<string, BoxItem>();
  spec.nodes.forEach((n, i) => {
    const c = contents.get(n.id)!;
    const w = Math.min(maxBoxW(n), Math.max(c.w + 2 * BOX_PX + 8, 96));
    const h = rowH[n.row];
    const box: BoxItem = {
      id: `n:${n.id}`,
      x: colX(n.col) - w / 2,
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
    if (n.note) s.texts.push(textItem(n.note, { size: noteSize, font: 'hand', tone: 'accent', maxW: noteW, x: box.x + w / 2, y: box.y + h + 10 }));
  });
  const height = y - vgap + PAD;
  const nodeBoxes = [...byId.values()];
  for (const g of groups) {
    const inside = g.nodes.map((id) => byId.get(id)).filter((b) => b != null);
    if (!inside.length) continue;
    const { label } = g;
    let x0 = Math.min(...inside.map((b) => b.x)) - GROUP.side;
    let x1 = Math.max(...inside.map((b) => b.x + b.w)) + GROUP.side;
    const need = label.w + 2 * GROUP.side + 6 - (x1 - x0);
    if (g.band) {
      // 층처럼 가로로 길게 두르고, 이름은 비워 둔 첫 칸에 적습니다.
      x0 = PAD - 6;
      x1 = W - PAD + 6;
    } else if (need > 0) {
      x0 -= need / 2;
      x1 += need / 2;
    }
    const y0 = Math.min(...inside.map((b) => b.y)) - g.top + 2;
    const box: BoxItem = { id: `g:${g.id}`, x: x0, y: y0, w: x1 - x0, h: Math.max(...inside.map((b) => b.y + b.h)) + GROUP.bottom - y0, fill: 'none', dash: true, round: 14, w0: 0.7, accent: true };
    s.boxes.push(box);
    byId.set(g.id, box);
    label.x = x0 + GROUP.side + 3;
    label.y = y0 + 9;
    s.texts.push(label);
    if (g.band) {
      const { sub } = g;
      label.y = y0 + (box.h - label.h - (sub ? sub.h + 10 : 0)) / 2;
      if (sub) s.texts.push(Object.assign(sub, { x: label.x, y: label.y + label.h + 10 }));
    }
  }
  const routed: { from: string; to: string; segs: Seg[] }[] = [];
  const pairs = new Set(spec.edges.map((e) => `${e.from}>${e.to}`));
  const labels: EdgeLabel[] = [];
  spec.edges.forEach((e, i) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) return;
    if (spec.elbow) {
      // 같은 상자에서 나가거나 같은 상자로 모이는 선은 겹쳐도 한 갈래로 읽히고, 나머지는 피합니다.
      const taken = routed.filter((p) => p.from !== e.from && p.to !== e.to).flatMap((p) => p.segs);
      const way = elbowPath(a, b, nodeBoxes.filter((o) => o !== a && o !== b), taken);
      const id = `e${i}`;
      const bent = bentPath(way);
      routed.push({ from: e.from, to: e.to, segs: bent.segs.slice(0, way.length - 1) });
      s.paths.push({ id, ...bent, dash: e.dash, accent: highlighted(spec, -1, `${e.from}>${e.to}`) });
      if (e.label) {
        // 이름은 가장 긴 마디 옆에 붙입니다. 세로 마디면 오른쪽, 가로 마디면 위쪽
        const legs = way.slice(1).map((p, k) => ({ p, q: way[k], len: Math.hypot(p[0] - way[k][0], p[1] - way[k][1]) }));
        const leg = legs.reduce((m, l) => (l.len > m.len ? l : m));
        const mx = (leg.p[0] + leg.q[0]) / 2;
        const my = (leg.p[1] + leg.q[1]) / 2;
        const upright = Math.abs(leg.p[0] - leg.q[0]) < Math.abs(leg.p[1] - leg.q[1]);
        if (upright) {
          // 양옆 가운데 빈자리가 넓은 쪽에 적고, 긴 낱말이 잘리면 조금 작게 씁니다.
          const beside = [...nodeBoxes, ...groups.map((g) => byId.get(g.id)!)].filter((o) => o.y < my + 50 && o.y + o.h > my - 50);
          const roomL = mx - Math.max(PAD - 8, ...beside.map((o) => o.x + o.w).filter((x) => x < mx)) - 24;
          const roomR = Math.min(W + 8, ...beside.map((o) => o.x).filter((x) => x > mx)) - mx - 24;
          const right = roomR >= Math.min(roomL, 150);
          const room = Math.min(170, right ? roomR : roomL);
          const size = [SKETCH.hand, SKETCH.hand - 3, SKETCH.hand - 7].find((z) => e.label!.split(' ').every((w) => textWidth(w, z, 'hand') <= room)) ?? SKETCH.hand - 7;
          const t = textItem(e.label, { size, font: 'hand', tone: 'accent', maxW: room, anchor: 'start', x: 0, y: 0 });
          t.x = right ? mx + 14 : mx - 14 - t.w;
          t.y = my - t.h / 2;
          s.texts.push(t);
        } else {
          const t = textItem(e.label, { size: SKETCH.hand, font: 'hand', tone: 'accent', maxW: Math.max(leg.len, 130), x: mx, y: 0 });
          t.y = my - t.h - 8;
          s.texts.push(t);
        }
      }
      return;
    }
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
  if (spec.kind === 'workflow') return layoutWorkflow(spec);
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
    default:
      drawFigure(spec, s);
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
  // 조각마다 다른 색연필을 골랐으면 그 색으로 칠합니다.
  const paintOf = (x: { pencil?: keyof typeof PENCILS }) => (x.pencil ? paintFor(PENCILS[x.pencil], theme) : paint);
  const fade = (x: { faded?: boolean }) => (x.faded ? ` opacity="${SKETCH.faded}"` : '');
  const r = rng(`sketch:${hash(JSON.stringify(spec))}`);
  const fillOf = (v: string, by: Paint) => (v === 'tint' ? by.tint : v === 'paper' ? by.paper : 'none');
  const off = STROKE.offset.sketch;

  const shapes = scene.boxes.map((b) => ({ b, d: b.oval ? roughOval(b, r) : roughRect(b, b.round, r) }));
  const boxFills = shapes
    .filter(({ b }) => b.fill !== 'none')
    .map(({ b, d }) => `<path d="${d}" style="fill:${fillOf(b.fill, paintOf(b))};stroke:none"${fade(b)}/>`)
    .join('');
  const pathFills = scene.paths
    .filter((p) => p.fill)
    .map((p) => `<path d="${p.d}" style="fill:${fillOf(p.fill!, paintOf(p))};stroke:none"${fade(p)}/>`)
    .join('');
  const fills = boxFills + pathFills;
  const outlines = shapes
    .map(({ b, d }) => {
      const dash = b.dash ? ` stroke-dasharray="${f(WEIGHT * DASH_ON)} ${f(WEIGHT * DASH_OFF)}"` : '';
      return `<path d="${d}" style="fill:none;stroke:${b.accent ? paintOf(b).accent : paint.ink}" stroke-width="${f(WEIGHT * (b.w0 ?? 1))}" stroke-linecap="round" stroke-linejoin="round"${dash}${fade(b)}/>`;
    })
    .join('');
  const drawLines = (paths: PathItem[]) =>
    paths.map((p) => {
      const dash = p.dash ? ` stroke-dasharray="${f(WEIGHT * DASH_ON)} ${f(WEIGHT * DASH_OFF)}"` : '';
      return `<path d="${p.d}" style="fill:none;stroke:${p.accent ? paintOf(p).accent : paint.ink}" stroke-width="${f(WEIGHT * (p.weight ?? 1))}" stroke-linecap="round" stroke-linejoin="round"${dash}${fade(p)}/>`;
    })
    .join('');
  const lines = drawLines(scene.paths.filter((p) => !p.under && p.stroke !== false));
  const under = drawLines(scene.paths.filter((p) => p.under));

  const family = (font: 'sans' | 'hand') => (theme === 'site' ? (font === 'hand' ? 'var(--font-hand)' : 'var(--font-sans)') : FONTS[font]);
  const toneColor = (t: TextItem) => (t.tone === 'accent' ? paintOf(t).accent : t.tone === 'muted' ? paint.muted : paint.ink);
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
      return `<text text-anchor="${t.anchor}" font-size="${t.size}" font-weight="${t.weight}" style="fill:${toneColor(t)};font-family:${family(t.font)}"${fade(t)}>${spans}</text>`;
    })
    .join('');

  const H = scene.height;
  const defs = theme === 'site' ? '' : `<defs>${PENCIL_FILTERS}</defs><rect width="${W}" height="${H}" fill="${paint.bg}"/>`;
  const label = esc(spec.caption);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="sketch-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}" style="width:100%;height:auto;max-width:${W}px;margin-inline:auto;overflow:visible">` +
    defs +
    `<g filter="url(#pencil)">${under}<g transform="translate(${off} ${f(off * 0.7)})">${fills}</g>${outlines}${lines}</g>` +
    knock +
    texts +
    `</svg>`
  );
}

export function sketchSvg(spec: SketchSpec, o: RenderOptions = {}) {
  if (spec.kind === 'workflow') return renderWorkflow(layoutWorkflow(spec), spec, o.theme ?? 'site');
  return renderScene(layout(spec), spec, o);
}

/** 글 본문에 넣는 그림 한 장. 그림 아래에 설명을 붙입니다. */
export function sketchFigure(spec: SketchSpec, o: RenderOptions = {}) {
  if (spec.kind === 'workflow') return workflowFigure(sketchSvg(spec, o), layoutWorkflow(spec), spec.caption);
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
