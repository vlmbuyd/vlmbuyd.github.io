/**
 * 본문 그림 가운데 장면이 정해진 종류의 배치: 퍼널, 사람 깔때기, 판단 흐름, 주고받기, 트리, 쌓기, 폴더, 범위.
 * 조각(scene.ts)만 놓고, 연필 결과 색은 sketch.ts 의 renderScene 이 입힙니다.
 * 사람은 얼굴 없이 머리와 어깨만 그립니다(rules/illustration.md 의 childish).
 */
import { SKETCH, type PencilName } from './rules';
import { P, PAD, W, arrowPath, blockH, highlighted, textItem, textWidth, wrap, type BoxItem, type PathItem, type Scene, type Seg, type TextItem, type Tone } from './scene';
import type { IconName, SketchSpec } from './spec';

type Of<K extends SketchSpec['kind']> = Extract<SketchSpec, { kind: K }>;

/** 떠난 사람과 줄어든 만큼은 늘 붉은 흙빛, 끝까지 간 마지막 단계는 늘 겨자빛 색연필로 칠합니다. */
const LEFT: PencilName = 'clay';
const GOAL: PencilName = 'ochre';
const CHANGED: PencilName = 'rose';

const LABEL = SKETCH.label;
const BODY = SKETCH.body;
const HAND = SKETCH.hand;

// ───────────────────────── 작은 낙서 ─────────────────────────

const line = (id: string, d: string, o: Partial<PathItem> = {}): PathItem => ({ id, d, segs: [], ...o });

/** 색연필로 칠한 듯한 빗금 */
function hatch(id: string, x: number, y: number, w: number, h: number, o: Partial<PathItem> = {}): PathItem[] {
  if (w < 5) return [];
  let d = '';
  for (let hx = x - h * 0.5 + 6; hx < x + w - 2; hx += 9) {
    // 위아래 끝에서 비스듬히 그은 선을 좌우 테두리 안쪽에서 끊습니다.
    const at = (t: number) => hx + h * 0.55 * t;
    let t0 = 0;
    let t1 = 1;
    if (at(0) < x + 3) t0 = (x + 3 - hx) / (h * 0.55);
    if (at(1) > x + w - 3) t1 = (x + w - 3 - hx) / (h * 0.55);
    if (t1 - t0 < 0.15) continue;
    const yy = (t: number) => y + h - 5 - (h - 10) * t;
    d += `M${P(at(t0), yy(t0))} L${P(at(t1), yy(t1))} `;
  }
  return d ? [line(id, d.trim(), { weight: 0.45, ...o })] : [];
}

/** 얼굴 없는 사람. (x, y) 는 발치 가운데, u 는 키 */
function person(id: string, x: number, y: number, u: number, o: Partial<PathItem> = {}): PathItem[] {
  const r = u * 0.24;
  const hy = y - u + r;
  const w = u * 0.4;
  const head = `M${P(x + r, hy)} A${P(r, r)} 0 1 1 ${P(x - r, hy)} A${P(r, r)} 0 1 1 ${P(x + r, hy)} Z`;
  const body = `M${P(x - w, y)} Q${P(x - w, y - u * 0.42)} ${P(x, y - u * 0.43)} Q${P(x + w, y - u * 0.42)} ${P(x + w, y)} Z`;
  return [line(`${id}b`, body, { fill: 'tint', weight: 0.6, ...o }), line(`${id}h`, head, { fill: 'tint', weight: 0.6, ...o })];
}

const circle = (x: number, y: number, r: number) => `M${P(x + r, y)} A${P(r, r)} 0 1 1 ${P(x - r, y)} A${P(r, r)} 0 1 1 ${P(x + r, y)} Z`;

/** 세로줄 머리에 놓는 물건. (cx, y) 는 위쪽 가운데, 크기는 약 56 x 50 */
function icon(id: string, name: IconName, cx: number, y: number): PathItem[] {
  const x = cx - 28;
  const t = { fill: 'tint' as const };
  const p = { fill: 'paper' as const };
  const thin = { weight: 0.7 };
  switch (name) {
    case 'browser':
      return [
        line(`${id}a`, `M${P(x, y + 5)} L${P(x + 57, y + 3)} L${P(x + 56, y + 46)} L${P(x + 1, y + 47)} Z`, p),
        line(`${id}b`, `M${P(x + 1, y + 16)} L${P(x + 57, y + 15)}`, thin),
        line(`${id}c`, `M${P(x + 7, y + 10)} L${P(x + 8, y + 10)} M${P(x + 14, y + 10)} L${P(x + 15, y + 10)} M${P(x + 23, y + 10)} L${P(x + 49, y + 9)}`, { weight: 0.9 }),
        line(`${id}d`, `M${P(x + 9, y + 24)} L${P(x + 27, y + 23)} L${P(x + 27, y + 39)} L${P(x + 9, y + 39)} Z`, { ...t, ...thin }),
        line(`${id}e`, `M${P(x + 34, y + 26)} L${P(x + 48, y + 25)} M${P(x + 34, y + 33)} L${P(x + 45, y + 33)}`, thin),
      ];
    case 'server':
      return [0, 1, 2].flatMap((k) => [
        line(`${id}${k}`, `M${P(x + 5, y + 2 + k * 16)} L${P(x + 51, y + 1 + k * 16)} L${P(x + 52, y + 14 + k * 16)} L${P(x + 5, y + 15 + k * 16)} Z`, k === 0 ? t : p),
        line(`${id}${k}l`, `M${P(x + 12, y + 8 + k * 16)} L${P(x + 13, y + 8 + k * 16)} M${P(x + 28, y + 8 + k * 16)} L${P(x + 45, y + 8 + k * 16)}`, thin),
      ]);
    case 'dns':
      // 주소록처럼 이름표가 달린 표지판
      return [
        line(`${id}p`, `M${P(cx, y + 2)} L${P(cx + 1, y + 49)}`, {}),
        line(`${id}a`, `M${P(cx - 22, y + 6)} L${P(cx + 16, y + 5)} L${P(cx + 25, y + 12)} L${P(cx + 16, y + 20)} L${P(cx - 22, y + 20)} Z`, t),
        line(`${id}b`, `M${P(cx + 21, y + 26)} L${P(cx - 14, y + 26)} L${P(cx - 24, y + 33)} L${P(cx - 14, y + 40)} L${P(cx + 21, y + 39)} Z`, p),
        line(`${id}c`, `M${P(cx - 13, y + 13)} L${P(cx + 10, y + 12)} M${P(cx - 10, y + 33)} L${P(cx + 12, y + 32)}`, thin),
      ];
    case 'db':
      return [
        line(`${id}a`, `M${P(cx - 21, y + 9)} L${P(cx - 21, y + 41)} Q${P(cx, y + 54)} ${P(cx + 21, y + 41)} L${P(cx + 21, y + 9)} Z`, p),
        line(`${id}b`, `M${P(cx - 21, y + 9)} Q${P(cx, y - 3)} ${P(cx + 21, y + 9)} Q${P(cx, y + 20)} ${P(cx - 21, y + 9)} Z`, t),
        line(`${id}c`, `M${P(cx - 21, y + 21)} Q${P(cx, y + 32)} ${P(cx + 21, y + 21)} M${P(cx - 21, y + 32)} Q${P(cx, y + 43)} ${P(cx + 21, y + 32)}`, thin),
      ];
    case 'person':
      return person(id, cx, y + 48, 46, { weight: 0.9 });
    case 'people':
      return [...person(`${id}1`, cx - 17, y + 45, 36, { weight: 0.8, fill: 'paper' }), ...person(`${id}2`, cx + 17, y + 45, 36, { weight: 0.8, fill: 'paper' }), ...person(`${id}3`, cx, y + 49, 42, { weight: 0.9 })];
    case 'doc':
      return [
        line(`${id}a`, `M${P(cx - 19, y + 2)} L${P(cx + 9, y + 1)} L${P(cx + 20, y + 12)} L${P(cx + 20, y + 49)} L${P(cx - 19, y + 49)} Z`, t),
        line(`${id}b`, `M${P(cx + 9, y + 1)} L${P(cx + 9, y + 12)} L${P(cx + 20, y + 12)} M${P(cx - 11, y + 21)} L${P(cx + 11, y + 20)} M${P(cx - 11, y + 29)} L${P(cx + 12, y + 29)} M${P(cx - 11, y + 37)} L${P(cx + 3, y + 37)}`, thin),
      ];
  }
}

const tone = <T extends Tone>(item: T, t: Tone): T => Object.assign(item, t);

// ───────────────────────── 퍼널 ─────────────────────────

function layoutFunnel(spec: Of<'funnel'>, s: Scene) {
  const unit = spec.unit ?? '';
  const dropUnit = spec.dropUnit ?? (unit === '%' ? '%p' : unit);
  const compare = spec.steps.some((st) => st.before != null);
  const lit = (i: number) => !spec.focus || spec.focus.includes(i);
  const last = spec.steps.length - 1;
  const labelW = 126;
  const sideW = 84;
  const x0 = PAD + labelW + 10;
  const x1 = W - PAD - sideW;
  const barH = 40;
  const gap = 12;
  let y = PAD;

  if (spec.title) {
    s.paths.push(...person('who', PAD + 20, y + 46, 42, { weight: 0.9 }));
    const t = textItem(spec.title, { size: LABEL, weight: 600, anchor: 'start', maxW: W - 2 * PAD - 54, x: PAD + 54, y: y + (spec.sub ? 1 : 14) });
    s.texts.push(t);
    let bottom = t.y + t.h;
    if (spec.sub) {
      const u = textItem(spec.sub, { size: BODY, tone: 'muted', anchor: 'start', maxW: W - 2 * PAD - 54, x: PAD + 54, y: bottom + 5 });
      s.texts.push(u);
      bottom = u.y + u.h;
    }
    y = Math.max(bottom, y + 48) + 24;
  }

  type Lane = { key: string; cx: number; width: number; values: number[]; quiet?: boolean };
  const lanes: Lane[] = compare
    ? (() => {
        const w = (x1 - x0 - 18) / 2;
        return [
          { key: 'p', cx: x0 + w / 2, width: w, values: spec.steps.map((st) => st.before ?? 0), quiet: true },
          { key: 'f', cx: x1 - w / 2, width: w, values: spec.steps.map((st) => st.value) },
        ];
      })()
    : [{ key: 'f', cx: (x0 + x1) / 2, width: x1 - x0, values: spec.steps.map((st) => st.value) }];

  if (compare && (spec.before || spec.after)) {
    let bottom = y;
    [spec.before, spec.after].forEach((h, k) => {
      if (!h) return;
      const t = textItem(h.title, { size: LABEL, weight: 600, tone: k ? 'ink' : 'muted', maxW: lanes[k].width, x: lanes[k].cx, y });
      s.texts.push(t);
      bottom = Math.max(bottom, t.y + t.h);
      if (h.sub) {
        const u = textItem(h.sub, { size: BODY, tone: 'muted', maxW: lanes[k].width + 10, x: lanes[k].cx, y: t.y + t.h + 4 });
        s.texts.push(u);
        bottom = Math.max(bottom, u.y + u.h);
      }
    });
    s.texts.push(textItem('변화', { size: BODY, tone: 'muted', maxW: sideW, x: W - PAD - sideW / 2 + 4, y }));
    y = bottom + 14;
  }

  const max = Math.max(...lanes.flatMap((l) => l.values), 1);
  spec.steps.forEach((st, i) => {
    const faded = !lit(i) || undefined;
    const label = textItem(st.label, { size: BODY, weight: 500, anchor: 'start', maxW: labelW, x: PAD, y: 0 });
    const rowH = Math.max(barH, label.h);
    label.y = y + (rowH - label.h) / 2;
    s.texts.push(tone(label, { faded }));
    const by = y + (rowH - barH) / 2;
    for (const lane of lanes) {
      const v = lane.values[i];
      const w = Math.max(8, (v / max) * lane.width);
      const prev = i ? Math.max(8, (lane.values[i - 1] / max) * lane.width) : w;
      const bar: BoxItem = { id: `${lane.key}${i}`, x: lane.cx - w / 2, y: by, w, h: barH, round: 7, fill: lane.quiet ? 'none' : 'tint', faded };
      if (i === last && !lane.quiet) bar.pencil = GOAL;
      if (prev - w > 4) {
        const quiet = st.quiet && !lane.quiet;
        const t: Tone = quiet ? { faded } : { pencil: LEFT, faded };
        const side = (prev - w) / 2;
        s.boxes.push({ id: `drop${lane.key}${i}`, x: lane.cx - prev / 2, y: by, w: prev, h: barH, round: 7, fill: 'none', dash: true, w0: 0.7, accent: !quiet, ...t });
        if (!quiet && !lane.quiet) {
          s.paths.push(...hatch(`hl${i}`, lane.cx - prev / 2, by, side, barH, { accent: true, ...t }));
          s.paths.push(...hatch(`hr${i}`, lane.cx + w / 2, by, side, barH, { accent: true, ...t }));
        }
      }
      s.boxes.push(bar);
      const str = `${v}${unit}`;
      // 막대에 들어가면 가운데에, 테두리에 닿을 만큼 막대가 짧으면 옆에 적습니다. 한글 단위는 어림한 폭보다 좁게 그려집니다.
      const tw = textWidth(str, LABEL, 'sans', 600) * (unit === '%' ? 1 : 0.92);
      const fits = tw <= w;
      const value = textItem(str, {
        size: LABEL,
        weight: 600,
        tone: lane.quiet ? 'muted' : 'ink',
        maxW: 200,
        anchor: fits ? 'middle' : 'start',
        x: fits ? lane.cx : lane.cx + Math.max(prev, w) / 2 + 7,
        y: by + (barH - LABEL) / 2,
        inside: fits ? bar.id : undefined,
      });
      if (fits) Object.assign(value, { x: lane.cx - tw / 2, w: tw, snug: true });
      s.texts.push(tone(value, { faded }));
    }
    // 오른쪽: 퍼널 하나면 줄어든 만큼, 둘이면 달라진 만큼
    const diff = compare ? st.value - (st.before ?? 0) : i ? st.value - spec.steps[i - 1].value : 0;
    const side = st.drop ?? (diff ? `${diff > 0 ? '+' : '−'}${Math.abs(Number(diff.toFixed(1)))}${dropUnit}` : '');
    if (side) {
      const t = textItem(side, { size: BODY, weight: 600, tone: st.quiet && !compare ? 'muted' : 'accent', maxW: 120, anchor: 'start', x: W - PAD - textWidth(side, BODY, 'sans', 600), y: by + (barH - BODY) / 2 });
      s.texts.push(tone(t, { faded, pencil: compare || (st.quiet && !compare) ? undefined : LEFT }));
    }
    y += rowH + gap;
  });
  s.height = y - gap + PAD;
}

// ───────────────────────── 사람 깔때기 ─────────────────────────

function layoutCrowd(spec: Of<'crowd'>, s: Scene) {
  const n = spec.counts.length;
  const u = 30;
  const x0 = PAD + 4;
  const x1 = 456;
  const segW = (x1 - x0) / n;
  const top = textItem(spec.left, { size: BODY, tone: 'accent', maxW: W - 2 * PAD - 90, anchor: 'start', x: x0 + 74, y: PAD });
  s.texts.push(tone(top, { pencil: LEFT }));
  const cy = top.y + top.h + 176;
  const half = (x: number) => 84 - ((x - x0) / (x1 - x0)) * 60;
  // 깔때기 몸통
  s.paths.push(line('body', `M${P(x0, cy - half(x0))} L${P(x1, cy - half(x1))} Q${P(x1 + 5, cy)} ${P(x1, cy + half(x1))} L${P(x0, cy + half(x0))} Q${P(x0 - 6, cy)} ${P(x0, cy - half(x0))} Z`, { fill: 'paper' }));
  for (let i = 1; i < n; i++) {
    const x = x0 + i * segW;
    s.paths.push(line(`d${i}`, `M${P(x, cy - half(x) + 4)} Q${P(x + 4, cy)} ${P(x, cy + half(x) - 4)}`, { weight: 0.7, dash: true }));
  }
  spec.counts.forEach((c, i) => {
    const mid = x0 + (i + 0.5) * segW;
    const room = Math.max(1, Math.floor((2 * half(mid + segW / 2)) / (u + 4)));
    const cols = Math.ceil(c / Math.min(room, 4));
    const per = Math.ceil(c / cols);
    const pitch = Math.min(27, (segW - 8) / cols);
    let k = 0;
    for (let q = 0; q < cols; q++) {
      const rows = Math.min(per, c - q * per);
      const px = mid + (q - (cols - 1) / 2) * pitch;
      for (let r = 0; r < rows; r++) {
        const py = cy + (r - (rows - 1) / 2) * (u + 3) + u / 2;
        s.paths.push(...person(`p${i}-${k++}`, px, py, u - 3));
      }
    }
    if (i === n - 1) return;
    // 떠난 사람은 칸 사이에서 점선을 따라 위로 빠집니다.
    const gone = c - spec.counts[i + 1];
    const bx = x0 + (i + 1) * segW;
    const by = cy - half(bx);
    for (let g = 0; g < gone; g++) {
      const row = Math.floor(g / 3);
      const inRow = Math.min(3, gone - row * 3);
      const gx = bx + ((g % 3) - (inRow - 1) / 2) * 27;
      const gy = by - 34 - row * (u + 7);
      s.paths.push(...person(`g${i}-${g}`, gx, gy, u - 4, { pencil: LEFT }));
    }
    if (gone) s.paths.push({ id: `gl${i}`, ...arrowPath(bx, by - 4, bx + 2, by - 28, 0.1), pencil: LEFT, accent: true, dash: false, weight: 0.7 });
  });
  // 끝까지 간 사람 곁의 결과물
  s.paths.push({ id: 'out', ...arrowPath(x1 + 10, cy, x1 + 48, cy, 0.1), accent: true, pencil: GOAL });
  s.paths.push(...icon('goal', 'doc', x1 + 88, cy - 25).map((p) => tone(p, { pencil: GOAL })));
  const endText = textItem(spec.end, { size: BODY, weight: 500, maxW: 110, x: x1 + 84, y: cy + 38 });
  s.texts.push(endText);
  const startText = textItem(spec.start, { size: BODY, weight: 500, maxW: 150, anchor: 'start', x: x0, y: cy + half(x0) + 18 });
  s.texts.push(startText);
  let bottom = startText.y + startText.h;
  if (spec.narrow) {
    const bx = x0 + (spec.narrow.at + 1) * segW;
    const t = textItem(spec.narrow.label, { size: HAND, font: 'hand', tone: 'accent', maxW: 220, anchor: 'start', x: Math.max(bx + 24, startText.x + startText.w + 20), y: cy + half(bx) + 34 });
    s.texts.push(t);
    s.paths.push({ id: 'narrow', ...arrowPath(t.x + 40, t.y - 6, bx + 6, cy + half(bx) + 6, -0.22), accent: true });
    bottom = Math.max(bottom, t.y + t.h);
  }
  s.height = Math.max(bottom, endText.y + endText.h) + PAD;
}

// ───────────────────────── 판단 흐름 ─────────────────────────

function layoutDecision(spec: Of<'decision'>, s: Scene) {
  const askW = 262;
  const outW = 196;
  const askX = PAD + 2;
  const outX = W - PAD - outW - (spec.steps.some((st) => st.loop) ? 18 : 0);
  const pad = 16;
  const vgap = 58;
  let y = PAD + (spec.steps[0].loop ? 26 : 0);
  const mark = (t: TextItem, on: string) => {
    t.on = on;
    s.texts.push(t);
  };
  spec.steps.forEach((st, i) => {
    const ask = wrap(st.ask, LABEL, askW - 2 * pad - 6, 'sans', 600);
    const out = wrap(st.then, BODY, outW - 2 * pad + 8, 'sans', 500);
    const h = Math.max(blockH(ask.length, LABEL), blockH(out.length, BODY)) + 2 * pad;
    const q: BoxItem = { id: `q${i}`, x: askX, y, w: askW, h, fill: 'paper', round: 24 };
    const o: BoxItem = { id: `o${i}`, x: outX, y, w: outW, h, fill: highlighted(spec, i) ? 'tint' : 'none', round: 9 };
    s.boxes.push(q, o);
    s.texts.push(textItem(st.ask, { size: LABEL, weight: 600, maxW: askW - 2 * pad - 6, x: q.x + askW / 2, y: y + (h - blockH(ask.length, LABEL)) / 2, inside: q.id }));
    s.texts.push(textItem(st.then, { size: BODY, weight: 500, maxW: outW - 2 * pad + 8, x: o.x + outW / 2, y: y + (h - blockH(out.length, BODY)) / 2, inside: o.id }));
    const side = `side${i}`;
    s.paths.push({ id: side, ...arrowPath(q.x + q.w + 5, y + h / 2, o.x - 7, y + h / 2, 0.05), accent: highlighted(spec, i) });
    const mid = (q.x + q.w + o.x) / 2;
    s.texts.push(textItem(st.on, { size: HAND - 3, font: 'hand', tone: 'accent', maxW: 70, x: mid, y: y + h / 2 - HAND - 7 }));
    if (st.loop) {
      // 고친 뒤 같은 질문으로 돌아가는 점선
      const up = y - 18;
      const sx = o.x + o.w * 0.62;
      const ex = q.x + q.w * 0.6;
      const d = `M${P(sx, y - 5)} Q${P(sx, up)} ${P(sx - 26, up)} L${P(ex + 26, up + 1)} Q${P(ex, up + 1)} ${P(ex, y - 6)} M${P(ex - 7, y - 15)} L${P(ex, y - 5)} L${P(ex + 9, y - 14)}`;
      const segs: Seg[] = [[sx, y - 5, sx - 12, up], [sx - 12, up, ex + 12, up], [ex + 12, up, ex, y - 6]];
      s.paths.push({ id: `loop${i}`, d, segs, weight: 0.85 });
    }
    const next = i === spec.steps.length - 1 ? undefined : spec.steps[i + 1];
    const ny = y + h + vgap + (next?.loop ? 26 : 0);
    const down = `down${i}`;
    s.paths.push({ id: down, ...arrowPath(q.x + q.w / 2, y + h + 5, q.x + q.w / 2 + 1, ny - 7, 0.04) });
    mark(textItem(st.on === 'YES' ? 'NO' : 'YES', { size: HAND - 3, font: 'hand', tone: 'accent', maxW: 70, x: q.x + q.w / 2 - 34, y: y + h + 13 }), down);
    y = ny;
  });
  const end = wrap(spec.otherwise, BODY, askW - 2 * pad, 'sans', 500);
  const h = blockH(end.length, BODY) + 2 * pad;
  const e: BoxItem = { id: 'end', x: askX, y, w: askW, h, fill: highlighted(spec, spec.steps.length) ? 'tint' : 'none', round: 9 };
  s.boxes.push(e);
  s.texts.push(textItem(spec.otherwise, { size: BODY, weight: 500, maxW: askW - 2 * pad, x: e.x + askW / 2, y: y + pad, inside: e.id }));
  s.height = y + h + PAD;
}

// ───────────────────────── 주고받기 ─────────────────────────

function layoutSequence(spec: Of<'sequence'>, s: Scene) {
  const n = spec.actors.length;
  const headW = n === 2 ? 180 : (W - 2 * PAD) / n - 8;
  const edge = n === 2 ? 110 : PAD + headW * 0.4;
  const cx = (i: number) => edge + (i * (W - 2 * edge)) / (n - 1);
  const at = new Map(spec.actors.map((a, i) => [a.id, i]));
  let y = PAD;
  const hasIcon = spec.actors.some((a) => a.icon);
  let headBottom = y;
  spec.actors.forEach((a, i) => {
    if (a.icon) s.paths.push(...icon(`i${i}`, a.icon, cx(i), y));
    const t = textItem(a.label, { size: LABEL, weight: 600, maxW: headW, x: cx(i), y: y + (hasIcon ? 62 : 0) });
    s.texts.push(t);
    headBottom = Math.max(headBottom, t.y + t.h);
  });
  y = headBottom + 24;
  const lifeTop = headBottom + 9;
  const labels: TextItem[] = [];
  spec.steps.forEach((st, k) => {
    const a = at.get(st.from) ?? 0;
    const str = spec.numbered ? `${k + 1}. ${st.label}` : st.label;
    const hot = highlighted(spec, k);
    if (st.to == null || !at.has(st.to)) {
      // 혼자 하는 일은 세로줄 위에 놓은 쪽지로
      const maxW = Math.max(150, Math.min(headW + 40, 2 * Math.min(cx(a) - PAD, W - PAD - cx(a)) - 20 + 60));
      const lines = wrap(str, BODY, maxW - 24);
      const w = Math.max(...lines.map((l) => textWidth(l, BODY))) + 26;
      const h = blockH(lines.length, BODY) + 20;
      const x = Math.max(PAD, Math.min(W - PAD - w, cx(a) - w / 2));
      const box: BoxItem = { id: `m${k}`, x, y, w, h, fill: hot ? 'tint' : 'paper', round: 8, w0: 0.8 };
      s.boxes.push(box);
      s.texts.push(textItem(str, { size: BODY, maxW: maxW - 24, x: x + w / 2, y: y + 10, inside: box.id }));
      y += h + 20;
      return;
    }
    const b = at.get(st.to)!;
    const xa = cx(a);
    const xb = cx(b);
    const dir = Math.sign(xb - xa);
    const span = Math.abs(xb - xa);
    const t = textItem(str, { size: BODY, maxW: Math.max(span + 8, 120), x: (xa + xb) / 2, y });
    s.texts.push(t);
    labels.push(t);
    y = t.y + t.h + 9;
    s.paths.push({ id: `e${k}`, ...arrowPath(xa + dir * 5, y, xb - dir * 6, y + 2, dir * 0.012), dash: st.dash, accent: hot });
    y += 24;
  });
  // 세로줄은 글자를 만나면 끊었다가 다시 잇습니다. 바탕색을 깔면 종이 결 위에 네모가 비칩니다.
  spec.actors.forEach((_, i) => {
    const x = cx(i);
    let from = lifeTop;
    let d = '';
    for (const t of labels.filter((l) => l.x - 4 < x && l.x + l.w + 4 > x)) {
      if (t.y - 5 > from) d += `M${P(x, from)} L${P(x, t.y - 5)} `;
      from = t.y + t.h + 4;
    }
    d += `M${P(x, from)} L${P(x + 1, y - 2)}`;
    s.paths.unshift(line(`life${i}`, d, { dash: true, weight: 0.6, faded: true, under: true }));
  });
  s.height = y + PAD - 6;
}

// ───────────────────────── 트리 ─────────────────────────

type Node = { name: string; changed: boolean; empty: boolean; kids: Node[]; x: number; depth: number };

/** "root(main(h1, div*))" 를 마디로 읽습니다. 괄호가 덜 닫혀도 읽을 수 있는 데까지 읽습니다. */
export function parseTree(src: string): Node {
  let i = 0;
  const node = (depth: number): Node => {
    let name = '';
    while (i < src.length && !/[(),]/.test(src[i])) name += src[i++];
    name = name.trim();
    const out: Node = { name: name.replace(/[*?]/g, ''), changed: name.includes('*'), empty: name.includes('?'), kids: [], x: 0, depth };
    if (src[i] === '(') {
      do {
        i++;
        out.kids.push(node(depth + 1));
      } while (src[i] === ',');
      if (src[i] === ')') i++;
    }
    return out;
  };
  return node(0);
}

const leaves = (t: Node): number => (t.kids.length ? t.kids.reduce((a, k) => a + leaves(k), 0) : 1);
const depthOf = (t: Node): number => Math.max(t.depth, ...t.kids.map(depthOf));

function placeTree(id: string, root: Node, cx: number, y: number, room: number, s: Scene) {
  const named = (function any(t: Node): boolean {
    return t.name !== 'o' || t.kids.some(any);
  })(root);
  const r = named ? 34 : 15;
  const count = leaves(root);
  const pitch = Math.min(named ? 110 : 42, room / count);
  const dy = named ? 96 : 54;
  let leaf = 0;
  const place = (t: Node) => {
    t.kids.forEach(place);
    t.x = t.kids.length ? (t.kids[0].x + t.kids[t.kids.length - 1].x) / 2 : cx + (leaf++ - (count - 1) / 2) * pitch;
  };
  place(root);
  let k = 0;
  const draw = (t: Node): string => {
    const key = `${id}n${k++}`;
    const ty = y + r + t.depth * dy;
    const ry = named ? r * 0.82 : r;
    s.boxes.push({ id: key, x: t.x - r, y: ty - ry, w: 2 * r, h: 2 * ry, round: r, oval: true, fill: t.empty ? 'none' : t.changed ? 'tint' : 'paper', pencil: t.changed ? CHANGED : undefined, w0: named ? 0.95 : 0.8 });
    if (t.name !== 'o') s.texts.push(textItem(t.name, { size: BODY, weight: 600, maxW: 2 * r, x: t.x, y: ty - BODY / 2, inside: key }));
    for (const c of t.kids) {
      const cy = ty + dy;
      const len = Math.hypot(c.x - t.x, cy - ty);
      const ux = (c.x - t.x) / len;
      const uy = (cy - ty) / len;
      s.paths.push({ id: `${key}-${k}`, ...arrowPath(t.x + ux * (r + 5), ty + uy * (ry + 5), c.x - ux * (r + 5), cy - uy * (ry + 5), 0.03, false), weight: 0.75 });
      draw(c);
    }
    return key;
  };
  draw(root);
  return y + 2 * r + depthOf(root) * dy;
}

function layoutTrees(spec: Of<'trees'>, s: Scene) {
  let y = PAD;
  spec.rows.forEach((row, ri) => {
    const n = row.trees.length;
    const inset = row.label ? 14 : 0;
    const arrows = row.trees.slice(0, -1).map((t) => (t.arrow ? 74 : 6));
    const innerW = W - 2 * PAD - 2 * inset - arrows.reduce((a, b) => a + b, 0);
    const cell = Math.min(innerW / n, n === 1 ? 330 : 230);
    const total = cell * n + arrows.reduce((a, b) => a + b, 0);
    const parsed = row.trees.map((t) => parseTree(t.tree));
    const top = y;
    if (row.label) {
      const t = textItem(row.label, { size: HAND, font: 'hand', tone: 'accent', maxW: W - 2 * PAD - 40, anchor: 'start', x: n === 1 ? W / 2 - cell / 2 - 2 : PAD + 16, y: y + 10 });
      s.texts.push(t);
      y = t.y + t.h + 12;
    }
    let x = (W - total) / 2;
    const cells = row.trees.map((t, i) => {
      const cx = x + cell / 2;
      x += cell + (arrows[i] ?? 0);
      const title = t.title ? textItem(t.title, { size: BODY, weight: 600, maxW: cell + 36, x: cx, y }) : undefined;
      return { cx, title };
    });
    const titleH = Math.max(0, ...cells.map((c) => c.title?.h ?? 0));
    cells.forEach((c) => c.title && s.texts.push(c.title));
    const ty = y + titleH + (titleH ? 16 : 0);
    let bottom = ty;
    cells.forEach((c, i) => (bottom = Math.max(bottom, placeTree(`t${ri}${i}`, parsed[i], c.cx, ty, cell - 34, s))));
    row.trees.slice(0, -1).forEach((t, i) => {
      if (!t.arrow) return;
      const ax = cells[i].cx + cell / 2 + 2;
      const ay = ty + 74;
      s.paths.push({ id: `ar${ri}${i}`, ...arrowPath(ax, ay, ax + 70, ay, 0.08), accent: true });
      s.texts.push(textItem(t.arrow, { size: HAND, font: 'hand', tone: 'accent', maxW: 110, x: ax + 34, y: ay - HAND - 12 }));
    });
    y = bottom + (row.label ? 16 : 0);
    if (row.label) s.boxes.push({ id: `g${ri}`, x: n === 1 ? W / 2 - cell / 2 - 16 : PAD, y: top, w: n === 1 ? cell + 32 : W - 2 * PAD, h: y - top, fill: 'none', round: 14, w0: 0.7 });
    if (row.arrow && ri < spec.rows.length - 1) {
      s.paths.push({ id: `down${ri}`, ...arrowPath(W / 2, y + 7, W / 2 + 1, y + 51, 0.05), accent: true });
      s.texts.push(textItem(row.arrow, { size: HAND, font: 'hand', tone: 'accent', maxW: 140, anchor: 'start', x: W / 2 + 16, y: y + 11 }));
    }
    y += row.arrow ? 58 : 26;
  });
  s.height = y - (spec.rows[spec.rows.length - 1].arrow ? 58 : 26) + PAD;
}

// ───────────────────────── 쌓기 ─────────────────────────

const STACK_PENCILS: PencilName[] = ['lavender', 'blue', 'sky', 'sage', 'ochre', 'clay', 'rose', 'oat'];

function layoutStacks(spec: Of<'stacks'>, s: Scene) {
  const n = spec.stacks.length;
  const gap = 62;
  const w = (W - 2 * PAD - (n - 1) * gap - 8) / n;
  const cellH = 44;
  const most = Math.max(...spec.stacks.map((k) => k.items.length));
  const H = most * cellH;
  let from: { x: number; y: number; pencil: PencilName } | undefined;
  spec.stacks.forEach((st, i) => {
    const x = PAD + 4 + i * (w + gap);
    const h = st.items.length * cellH;
    // 열린 칸 높이에 맞춰 다음 묶음을 놓되, 그림 밖으로 나가지 않게 합니다.
    const y0 = from ? Math.max(PAD, Math.min(PAD + H - h, from.y - h / 2)) : PAD;
    const pencil = from?.pencil;
    st.items.forEach((it, k) => {
      const gone = st.gone?.includes(it);
      const open = it === st.open;
      const own = i === 0 ? STACK_PENCILS[k % STACK_PENCILS.length] : pencil;
      const box: BoxItem = { id: `k${i}-${k}`, x, y: y0 + k * cellH, w, h: cellH - 5, round: 7, fill: i === 0 || open ? 'tint' : 'paper', pencil: own, dash: gone, faded: gone, w0: open ? 1.25 : 0.9 };
      s.boxes.push(box);
      const t = textItem(it, { size: BODY, weight: open ? 600 : 500, maxW: w - 16, x: x + w / 2, y: box.y + (box.h - BODY) / 2, inside: box.id });
      s.texts.push(tone(t, { faded: gone }));
      if (gone) s.paths.push(line(`x${i}-${k}`, `M${P(t.x - 5, t.y + 12)} Q${P(t.x + t.w / 2, t.y + 8)} ${P(t.x + t.w + 6, t.y + 11)}`, { weight: 0.8 }));
    });
    if (from) {
      // 묶음 왼쪽의 손그림 괄호
      const bx = x - 12;
      s.paths.push(line(`br${i}`, `M${P(bx + 5, y0 - 1)} Q${P(bx - 4, y0 + 2)} ${P(bx - 3, y0 + 12)} L${P(bx - 4, y0 + h - 18)} Q${P(bx - 4, y0 + h - 5)} ${P(bx + 5, y0 + h - 4)}`, { accent: true, pencil }));
      s.paths.push({ id: `ln${i}`, ...arrowPath(from.x + 6, from.y, bx - 8, Math.max(y0 + 8, Math.min(y0 + h - 12, from.y)), 0.06), accent: true, pencil });
    }
    s.texts.push(textItem(st.title, { size: HAND, font: 'hand', tone: 'accent', maxW: w + 20, x: x + w / 2, y: PAD + H + 8 }));
    const oi = st.open ? st.items.indexOf(st.open) : -1;
    from = oi < 0 ? undefined : { x: x + w, y: y0 + oi * cellH + (cellH - 5) / 2, pencil: i === 0 ? STACK_PENCILS[oi % STACK_PENCILS.length] : (pencil ?? 'blue') };
  });
  s.height = PAD + H + 8 + HAND + PAD;
}

// ───────────────────────── 범위 ─────────────────────────

function layoutRange(spec: Of<'range'>, s: Scene) {
  const labelW = Math.max(...spec.rows.map((r) => textWidth(r.label, BODY, 'sans', 600)));
  const x0 = PAD + labelW + 40;
  const x1 = W - PAD - 24;
  // 눈금은 고르게 놓고, 눈금 사이 값은 그 안에서 나눕니다.
  const at = (v: number) => {
    const t = spec.ticks;
    let i = 0;
    while (i < t.length - 2 && v > t[i + 1]) i++;
    const k = (v - t[i]) / (t[i + 1] - t[i]);
    return x0 + ((i + Math.max(0, Math.min(1, k))) / (t.length - 1)) * (x1 - x0);
  };
  let y = PAD;
  if (spec.mark) {
    const t = textItem(spec.mark.label, { size: HAND, font: 'hand', tone: 'accent', maxW: 340, x: at(spec.mark.at), y });
    t.x = Math.min(t.x, W - PAD - t.w);
    s.texts.push(t);
    y = t.y + t.h + 14;
  }
  for (const v of spec.ticks) {
    const on = v === spec.mark?.at;
    s.texts.push(textItem(String(v), { size: BODY, weight: on ? 700 : 400, tone: on ? 'ink' : 'muted', maxW: 60, x: at(v), y }));
  }
  y += BODY + 16;
  const top = y - 6;
  const rowH = 50;
  const barH = 20;
  spec.rows.forEach((r, i) => {
    const cy = y + rowH / 2;
    s.texts.push(textItem(r.label, { size: BODY, weight: 600, maxW: labelW + 8, anchor: 'start', x: PAD + 6, y: cy - BODY / 2 }));
    const a = at(Math.min(r.from, r.to));
    const b = at(Math.max(r.from, r.to));
    const pencil = r.other ? LEFT : undefined;
    s.boxes.push({ id: `r${i}`, x: a - 6, y: cy - barH / 2, w: b - a + 12, h: barH, round: barH / 2, fill: 'paper', w0: 0.8, accent: true, pencil });
    s.paths.push(...hatch(`rh${i}`, a - 3, cy - barH / 2 - 1, b - a + 6, barH + 2, { accent: true, pencil }));
    s.paths.push(line(`best${i}`, circle(at(r.best), cy, 13), { fill: 'tint', pencil, weight: 1.1 }));
    y += rowH;
  });
  if (spec.mark) s.paths.unshift(line('mark', `M${P(at(spec.mark.at), top)} L${P(at(spec.mark.at) + 1, y + 2)}`, { dash: true, weight: 0.7, accent: true, under: true }));
  y += 18;
  const w1 = textWidth(spec.bestLabel, BODY);
  const w2 = textWidth(spec.rangeLabel, BODY);
  let x = (W - (26 + w1 + 34 + 48 + w2)) / 2;
  s.paths.push(line('lg1', circle(x + 10, y + BODY / 2, 10), { fill: 'tint' }));
  s.texts.push(textItem(spec.bestLabel, { size: BODY, tone: 'muted', maxW: w1 + 20, anchor: 'start', x: x + 28, y }));
  x += 28 + w1 + 34;
  s.boxes.push({ id: 'lg2', x, y: y + BODY / 2 - 8, w: 40, h: 16, round: 8, fill: 'paper', w0: 0.8, accent: true });
  s.paths.push(...hatch('lgh', x + 2, y + BODY / 2 - 9, 36, 18, { accent: true }));
  s.texts.push(textItem(spec.rangeLabel, { size: BODY, tone: 'muted', maxW: w2 + 20, anchor: 'start', x: x + 50, y }));
  s.height = y + BODY + PAD + 4;
}

/** 폴더 두 벌을 나란히 놓고, 바뀌는 파일만 칠합니다. 칠한 자리가 흩어졌는지 모였는지가 먼저 보입니다. */
function layoutFolders(spec: Of<'folders'>, s: Scene) {
  const gap = 28;
  const colW = (W - 2 * PAD - gap) / 2;
  const rowH = BODY + 16;
  const titles = spec.columns.map((c, i) => textItem(c.title, { size: LABEL, weight: 600, maxW: colW, x: PAD + colW / 2 + i * (colW + gap), y: PAD }));
  const top = PAD + Math.max(...titles.map((t) => t.h)) + 14;
  s.texts.push(...titles);
  const bottoms = spec.columns.map((c, i) => {
    const x = PAD + i * (colW + gap);
    let y = top;
    c.folders.forEach((d, k) => {
      const h = 12 + BODY + 10 + d.files.length * rowH + 8;
      const id = `g${i}-${k}`;
      s.boxes.push({ id, x, y, w: colW, h, fill: 'paper', round: 10 });
      s.texts.push(textItem(d.name, { size: BODY, weight: 600, maxW: colW - 28, anchor: 'start', x: x + 14, y: y + 12, inside: id }));
      d.files.forEach((raw, n) => {
        const hot = raw.endsWith('*');
        const fy = y + 12 + BODY + 8 + n * rowH;
        const file: BoxItem = { id: `${id}-${n}`, x: x + 12, y: fy, w: colW - 24, h: rowH - 4, fill: hot ? 'tint' : 'none', round: 7, w0: 0.7, accent: hot };
        // 그대로인 파일은 테두리 없이 글자만 두어, 바뀌는 파일만 눈에 들어오게 합니다.
        if (hot) s.boxes.push(file);
        s.texts.push(textItem(hot ? raw.slice(0, -1) : raw, { size: BODY, tone: hot ? 'ink' : 'muted', maxW: file.w - 16, anchor: 'start', x: file.x + 10, y: fy + 6, inside: hot ? file.id : id }));
      });
      y += h + 10;
    });
    return y - 10;
  });
  const end = Math.max(...bottoms);
  let bottom = end;
  spec.columns.forEach((c, i) => {
    if (!c.note) return;
    const t = textItem(c.note, { size: HAND, font: 'hand', tone: 'accent', maxW: colW - 20, x: PAD + colW / 2 + i * (colW + gap), y: end + 14 });
    s.texts.push(t);
    bottom = Math.max(bottom, t.y + t.h);
  });
  s.height = bottom + PAD;
}

/** 여기서 그리는 종류면 그리고 true 를 돌려줍니다. */
export function drawFigure(spec: SketchSpec, s: Scene): boolean {
  switch (spec.kind) {
    case 'funnel':
      layoutFunnel(spec, s);
      return true;
    case 'crowd':
      layoutCrowd(spec, s);
      return true;
    case 'decision':
      layoutDecision(spec, s);
      return true;
    case 'sequence':
      layoutSequence(spec, s);
      return true;
    case 'trees':
      layoutTrees(spec, s);
      return true;
    case 'stacks':
      layoutStacks(spec, s);
      return true;
    case 'folders':
      layoutFolders(spec, s);
      return true;
    case 'range':
      layoutRange(spec, s);
      return true;
    default:
      return false;
  }
}
