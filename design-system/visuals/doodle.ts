/**
 * 썸네일 낙서를 다루는 함수 모음.
 * - AI나 사람이 적은 낙서(JSON)를 사이트가 쓰는 획 목록으로 바꿉니다. 원, 타원, 반짝이 같은 모양은 이름만 적어도 됩니다.
 * - 낙서를 사이트의 Doodle 컴포넌트와 같은 순서와 모양의 SVG 조각으로 그립니다. 썸네일 틀은 thumbnail.ts 에 있습니다.
 */
import { STROKE } from '../tokens';

/** 낙서 한 획. d 는 200 x 200 좌표의 SVG 경로입니다. */
export type Stroke = { d: string; fill?: 'paper' | 'tint' | 'ink'; w?: number; dash?: boolean; accent?: boolean };

type StrokeStyle = Omit<Stroke, 'd'>;

/** 경로 대신 모양 이름으로 적는 획. 좌표는 모두 200 x 200 안입니다. */
export type ShapeStroke = StrokeStyle &
  (
    | { shape: 'circle'; cx: number; cy: number; r: number }
    | { shape: 'ellipse'; cx: number; cy: number; rx: number; ry: number; rotate?: number }
    | { shape: 'rect'; x: number; y: number; width: number; height: number; round?: number; tilt?: number }
    | { shape: 'sparkle'; cx: number; cy: number; r: number }
    | { shape: 'gear'; cx: number; cy: number; r: number; teeth?: number }
    | { shape: 'arrow'; from: [number, number]; to: [number, number]; bend?: number }
    | { shape: 'polyline'; points: [number, number][]; close?: boolean }
  );

export type DraftStroke = Stroke | ShapeStroke;

/** 한 글의 썸네일 낙서. src/data/doodles.json 에 이 모양 그대로 저장합니다. */
export type DoodleEntry = {
  /** 장면을 한 문장으로. 무엇이 무엇을 뜻하는지 적어 두면 다음 사람이 고치기 쉽습니다. */
  note: string;
  strokes: Stroke[];
};

export type DoodleDraft = {
  /** 영어 소문자 이름. 글 앞머리의 motif 에 그대로 적습니다. */
  name: string;
  note: string;
  /** 바탕 색연필. src/lib/palette.ts 의 이름 */
  color?: string;
  strokes: DraftStroke[];
};

const f = (n: number) => Number(n.toFixed(1));
const pt = (x: number, y: number) => `${f(x)} ${f(y)}`;

const circle = (cx: number, cy: number, r: number) =>
  `M${f(cx - r)} ${f(cy)} A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)} A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}`;

const ellipse = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 36) => {
  const t = (rot * Math.PI) / 180;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return pt(cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t));
  });
  return `M${pts.join(' L')} Z`;
};

const sparkle = (cx: number, cy: number, r: number) => {
  const k = r * 0.22;
  return `M${pt(cx, cy - r)} C${pt(cx + k, cy - k)} ${pt(cx + k, cy - k)} ${pt(cx + r, cy)} C${pt(cx + k, cy + k)} ${pt(cx + k, cy + k)} ${pt(cx, cy + r)} C${pt(cx - k, cy + k)} ${pt(cx - k, cy + k)} ${pt(cx - r, cy)} C${pt(cx - k, cy - k)} ${pt(cx - k, cy - k)} ${pt(cx, cy - r)} Z`;
};

const gear = (cx: number, cy: number, r: number, teeth = 8) => {
  const steps = teeth * 4;
  const pts = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const rr = i % 4 < 2 ? r + 11 : r;
    return pt(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  });
  return `M${pts.join(' L')} Z`;
};

/** 모서리가 둥글고 조금 기울어진 손그림 상자 */
const rect = (x: number, y: number, w: number, h: number, round = 8, tilt = 0) => {
  const r = Math.min(round, w / 2, h / 2);
  const t = tilt;
  return `M${pt(x + r, y + t)} L${pt(x + w - r, y)} Q${pt(x + w, y)} ${pt(x + w, y + r)} L${pt(x + w + t, y + h - r)} Q${pt(x + w + t, y + h)} ${pt(x + w - r, y + h)} L${pt(x + r, y + h + t)} Q${pt(x, y + h + t)} ${pt(x, y + h - r)} L${pt(x, y + r + t)} Q${pt(x, y + t)} ${pt(x + r, y + t)} Z`;
};

/** 휘어진 화살표. 머리는 사이트 낙서처럼 열린 두 획으로 그립니다. */
const arrow = (from: [number, number], to: [number, number], bend = 0.18) => {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * len * bend;
  const cy = my + (dx / len) * len * bend;
  const ang = Math.atan2(y2 - cy, x2 - cx);
  const head = Math.min(12, len * 0.25);
  const a1 = ang + Math.PI * 0.82;
  const a2 = ang - Math.PI * 0.82;
  return `M${pt(x1, y1)} Q${pt(cx, cy)} ${pt(x2, y2)} M${pt(x2 + Math.cos(a1) * head, y2 + Math.sin(a1) * head)} L${pt(x2, y2)} L${pt(x2 + Math.cos(a2) * head, y2 + Math.sin(a2) * head)}`;
};

const polyline = (points: [number, number][], close = false) => `M${points.map(([x, y]) => pt(x, y)).join(' L')}${close ? ' Z' : ''}`;

function shapePath(s: ShapeStroke): string {
  switch (s.shape) {
    case 'circle':
      return circle(s.cx, s.cy, s.r);
    case 'ellipse':
      return ellipse(s.cx, s.cy, s.rx, s.ry, s.rotate ?? 0);
    case 'rect':
      return rect(s.x, s.y, s.width, s.height, s.round ?? 8, s.tilt ?? 0);
    case 'sparkle':
      return sparkle(s.cx, s.cy, s.r);
    case 'gear':
      return gear(s.cx, s.cy, s.r, s.teeth ?? 8);
    case 'arrow':
      return arrow(s.from, s.to, s.bend ?? 0.18);
    case 'polyline':
      return polyline(s.points, s.close);
  }
}

/** 모양 이름으로 적은 획을 사이트가 쓰는 경로 획으로 바꿉니다. 이미 경로인 획은 그대로 둡니다. */
export function toStroke(s: DraftStroke): Stroke {
  if ('d' in s && typeof s.d === 'string') return s;
  const shape = s as ShapeStroke;
  const out: Stroke = { d: shapePath(shape) };
  if (shape.fill) out.fill = shape.fill;
  if (shape.w != null && shape.w !== 1) out.w = shape.w;
  if (shape.dash) out.dash = true;
  if (shape.accent) out.accent = true;
  return out;
}

export function toEntry(draft: DoodleDraft): DoodleEntry {
  return { note: draft.note.trim(), strokes: draft.strokes.map(toStroke) };
}

/** src/data/doodles.json 내용에 낙서 하나를 더하거나 바꿉니다. 다른 낙서와 줄 순서는 그대로 둡니다. */
export function upsertDoodle(json: string, name: string, entry: DoodleEntry): string {
  const data = json.trim() ? (JSON.parse(json) as Record<string, DoodleEntry>) : {};
  data[name] = entry;
  const lines = Object.entries(data).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  return `{\n${lines.join(',\n')}\n}\n`;
}

export type DoodlePaint = { ink: string; paper: string; tint: string; accent: string; weight: number; offset: number };

/** src/components/Doodle.tsx 와 같은 순서와 모양으로 그립니다. */
export function doodleGroup(strokes: Stroke[], paint: DoodlePaint, transform?: string, filter = 'url(#pencil)') {
  const fillColor = (v?: string) => (v === 'paper' ? paint.paper : v === 'tint' ? paint.tint : v === 'ink' ? paint.ink : 'none');
  const fills = strokes
    .filter((s) => s.fill)
    .map((s) => `<path d="${s.d}" style="fill:${fillColor(s.fill)}"/>`)
    .join('');
  const lines = strokes
    .map((s) => {
      const dash = s.dash ? ` stroke-dasharray="${f(paint.weight * STROKE.dash.doodle[0])} ${f(paint.weight * STROKE.dash.doodle[1])}"` : '';
      return `<path d="${s.d}" style="fill:${s.fill === 'ink' ? paint.ink : 'none'};stroke:${s.accent ? paint.accent : paint.ink}" stroke-width="${f(paint.weight * (s.w ?? 1))}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
    })
    .join('');
  const t = transform ? ` transform="${transform}"` : '';
  return `<g class="doodle"${t} filter="${filter}"><g transform="translate(${paint.offset} ${f(paint.offset * 0.7)})">${fills}</g>${lines}</g>`;
}
