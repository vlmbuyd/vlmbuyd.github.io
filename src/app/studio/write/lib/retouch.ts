/**
 * AI가 정한 대로 그림을 고칩니다: 가리기, 글자 바꾸기, 자르기, 표시하기, 돌리기, 밝기.
 * 무엇을 가릴지는 AI가, 어디에 있는지는 이 Mac의 글자 인식이 정합니다. 가린 자리에는 원래 글자를 알아낼 수 있는 흔적을 남기지 않습니다.
 */
import { z } from 'zod/v4';
import type { Box, SeenLine } from '@/lib/desktop';

const Spot = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export const PictureOp = z.discriminatedUnion('op', [
  z.object({ op: z.literal('hide'), text: z.string().optional(), box: Spot.optional(), what: z.string().optional(), style: z.enum(['mosaic', 'fill']).optional() }),
  z.object({ op: z.literal('write'), text: z.string().optional(), box: Spot.optional(), to: z.string() }),
  z.object({ op: z.literal('mark'), shape: z.enum(['box', 'circle', 'underline', 'arrow']), text: z.string().optional(), box: Spot.optional() }),
  z.object({ op: z.literal('crop'), box: Spot }),
  z.object({ op: z.literal('turn'), deg: z.number() }),
  z.object({ op: z.literal('tone'), gray: z.boolean().optional(), bright: z.number().optional(), contrast: z.number().optional() }),
]);
export type PictureOp = z.infer<typeof PictureOp>;

/* ── 자리 찾기 ── */

const plain = (text: string) => text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const joinBoxes = (boxes: Box[]): Box => [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];

/**
 * 그 글자가 나오는 곳을 모두 찾습니다. 줄이 바뀌며 나뉜 말도 찾고, 긴 말은 글자 인식이 한두 글자를 잘못 읽었어도 찾습니다.
 * 낱말의 일부만 맞아도 낱말째 돌려주므로 모자라게 가리지 않습니다.
 */
export const findText = (lines: SeenLine[], text: string): Box[] => findWords(lines, text).map((w) => w.box);

function findWords(lines: SeenLine[], text: string): { box: Box; said: string }[] {
  const want = [...plain(text)];
  if (!want.length) return [];
  const chars: { c: string; line: number; word: number }[] = [];
  lines.forEach((l, line) => l.words.forEach((w, word) => [...plain(w.text)].forEach((c) => chars.push({ c, line, word }))));
  const slack = Math.floor(want.length / 5);
  const hit = new Map<number, Set<number>>();
  for (let i = 0; i + want.length <= chars.length; i++) {
    let wrong = 0;
    for (let k = 0; k < want.length && wrong <= slack; k++) if (chars[i + k].c !== want[k]) wrong++;
    if (wrong > slack) continue;
    for (let k = 0; k < want.length; k++) {
      const { line, word } = chars[i + k];
      hit.set(line, (hit.get(line) ?? new Set()).add(word));
    }
  }
  return [...hit].flatMap(([line, words]) => {
    // 한 줄에서 이어진 낱말은 하나로, 떨어진 낱말은 따로 가립니다.
    const runs: number[][] = [];
    for (const w of [...words].sort((a, b) => a - b)) (runs.at(-1)?.at(-1) === w - 1 ? runs.at(-1)! : (runs.push([]), runs.at(-1)!)).push(w);
    return runs.map((run) => ({ box: joinBoxes(run.map((w) => lines[line].words[w].box)), said: run.map((w) => lines[line].words[w].text).join(' ') }));
  });
}

const clip = (v: number) => Math.min(1, Math.max(0, v));
/** AI가 적은 0~1000 의 자리를 0~1 로. 좌우나 위아래가 뒤집혀 와도 바로잡습니다. */
export const fromAsk = (b: readonly number[]): Box => [clip(Math.min(b[0], b[2]) / 1000), clip(Math.min(b[1], b[3]) / 1000), clip(Math.max(b[0], b[2]) / 1000), clip(Math.max(b[1], b[3]) / 1000)];
const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export type Place = { box: Box; /** AI가 눈으로 짚은 자리라 조금 넉넉하게 잡습니다 */ rough: boolean; /** 그 자리의 낱말 그대로 (조사까지) */ said?: string };
/**
 * 한 가지 일을 할 자리들. 비어 있으면 찾지 못한 것입니다.
 * AI가 짚은 자리는 한 줄쯤 어긋날 때가 있어, 글자 인식이 같은 글자를 AI가 짚은 수(marked)만큼 찾았으면 그것만 믿습니다.
 */
export function placesOf(op: { text?: string; box?: readonly number[] }, lines: SeenLine[] | null, marked = 1): Place[] {
  const read = op.text && lines ? findWords(lines, op.text) : [];
  const seen = op.box && fromAsk(op.box);
  const usable = seen && seen[2] > seen[0] && seen[3] > seen[1];
  return [...read.map((w) => ({ ...w, rough: false })), ...(usable && read.length < marked && !read.some((w) => overlaps(w.box, seen)) ? [{ box: seen, rough: true }] : [])];
}

/* ── 그리기 ── */

type Px = { x: number; y: number; w: number; h: number };
type Ctx = CanvasRenderingContext2D;
const toPx = (b: Box, w: number, h: number): Px => ({ x: b[0] * w, y: b[1] * h, w: (b[2] - b[0]) * w, h: (b[3] - b[1]) * h });
function within(p: Px, w: number, h: number): Px {
  const x = Math.max(0, Math.floor(p.x));
  const y = Math.max(0, Math.floor(p.y));
  return { x, y, w: Math.max(1, Math.min(w, Math.ceil(p.x + p.w)) - x), h: Math.max(1, Math.min(h, Math.ceil(p.y + p.h)) - y) };
}
const grow = (p: Px, dx: number, dy = dx): Px => ({ x: p.x - dx, y: p.y - dy, w: p.w + dx * 2, h: p.h + dy * 2 });

/** 줄 하나(가로나 세로)가 한 가지 색인지. 글자나 그림의 획이 걸리면 아닙니다. */
function clean(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const { data } = ctx.getImageData(x, y, w, h);
  for (let c = 0; c < 3; c++) {
    let lo = 255;
    let hi = 0;
    for (let i = c; i < data.length; i += 4) {
      lo = Math.min(lo, data[i]);
      hi = Math.max(hi, data[i]);
    }
    if (hi - lo > 40) return false;
  }
  return true;
}
/** 눈으로 짚은 자리는 가장자리에 획이 걸리지 않을 때까지 넓힙니다. */
function settle(ctx: Ctx, p: Px, W: number, H: number): Px {
  let { x, y, w, h } = within(grow(p, Math.max(6, p.h * 0.2)), W, H);
  const most = Math.round(Math.max(12, p.h * 0.9));
  for (let n = 0; n < most && y > 0 && !clean(ctx, x, y, w, 1); n++) (y--, h++);
  for (let n = 0; n < most && y + h < H && !clean(ctx, x, y + h - 1, w, 1); n++) h++;
  for (let n = 0; n < most && x > 0 && !clean(ctx, x, y, 1, h); n++) (x--, w++);
  for (let n = 0; n < most && x + w < W && !clean(ctx, x + w - 1, y, 1, h); n++) w++;
  return { x, y, w, h };
}

/**
 * 글자 인식이 준 낱말의 좌우는 몇 픽셀씩 어긋납니다. 옆 낱말과의 빈틈을 찾아 거기까지 맞춰, 가릴 글자가 삐져나오거나 옆 글자가 잘리지 않게 합니다.
 * 안쪽으로 줄이는 것은 낱말 사이만큼 넓은 빈틈이 있을 때만 합니다. 글자 사이의 좁은 틈에서 멈추면 가릴 글자가 드러납니다.
 */
function fitWord(ctx: Ctx, p: Px, W: number, H: number): Px {
  const rows = within({ ...p, y: p.y + p.h * 0.1, h: p.h * 0.8 }, W, H);
  const edge = (x: number, out: 1 | -1) => {
    const blank = (d: number) => {
      const at = Math.round(x + out * d);
      return at < 0 || at >= W || clean(ctx, at, rows.y, 1, rows.h);
    };
    const wide = Math.max(2, p.h * 0.14);
    const far = p.h * 0.8;
    let best: number | undefined;
    for (let d = -Math.round(p.h * 0.35), start = d; d <= far + wide; d++) {
      if (!blank(d)) {
        start = d + 1;
        continue;
      }
      if (d - start + 1 < wide) continue;
      const near = Math.min(Math.max(1, start + 1), d - 1);
      if (best === undefined || Math.abs(near) < Math.abs(best)) best = near;
      if (d > 0) break;
    }
    return x + out * (best ?? p.h * 0.2);
  };
  const x = edge(p.x, -1);
  const pad = p.h * 0.1;
  return within({ x, y: p.y - pad, w: edge(p.x + p.w, 1) - x, h: p.h + pad * 2 }, W, H);
}

type Rgb = [number, number, number];
const css = ([r, g, b]: Rgb) => `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb;
const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1] ?? 0;
function colors(ctx: Ctx, p: Px, W: number, H: number): { paper: Rgb; ink: Rgb; mean: Rgb } {
  const edge = within(grow(p, 3), W, H);
  const rim: number[][] = [];
  for (const [x, y, w, h] of [[edge.x, edge.y, edge.w, 1], [edge.x, edge.y + edge.h - 1, edge.w, 1], [edge.x, edge.y, 1, edge.h], [edge.x + edge.w - 1, edge.y, 1, edge.h]]) {
    const { data } = ctx.getImageData(x, y, w, h);
    for (let i = 0; i < data.length; i += 4) rim.push([data[i], data[i + 1], data[i + 2]]);
  }
  const paper = [0, 1, 2].map((c) => middle(rim.map((v) => v[c]))) as Rgb;
  const { data } = ctx.getImageData(p.x, p.y, p.w, p.h);
  const sum: Rgb = [0, 0, 0];
  let far = 0;
  let ink = paper;
  for (let i = 0; i < data.length; i += 4) {
    const v: Rgb = [data[i], data[i + 1], data[i + 2]];
    v.forEach((x, c) => (sum[c] += x));
    const d = v.reduce((n, x, c) => n + Math.abs(x - paper[c]), 0);
    if (d > far) [far, ink] = [d, v];
  }
  return { paper, ink: far > 120 ? ink : paper[0] + paper[1] + paper[2] > 380 ? [40, 40, 40] : [235, 235, 235], mean: sum.map((v) => v / (data.length / 4)) as Rgb };
}

/** 모자이크처럼 보이지만 칸의 색은 원래 글자와 상관없이 정합니다. 흐리거나 뭉갠 그림처럼 되짚어 읽을 수 없습니다. */
function cover(ctx: Ctx, p: Px, W: number, H: number, style: 'mosaic' | 'fill') {
  const { paper, ink, mean } = colors(ctx, p, W, H);
  if (style === 'fill') {
    ctx.fillStyle = css(ink);
    return ctx.fillRect(p.x, p.y, p.w, p.h);
  }
  const deep = mix(mean, ink, 0.35);
  const cell = Math.min(36, Math.max(7, Math.min(p.w, p.h) / 3));
  const across = Math.max(1, Math.round(p.w / cell));
  const down = Math.max(1, Math.round(p.h / cell));
  for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) {
    const x = Math.round(p.x + (p.w * i) / across);
    const y = Math.round(p.y + (p.h * j) / down);
    ctx.fillStyle = css(mix(paper, deep, 0.35 + Math.random() * 0.65));
    ctx.fillRect(x, y, Math.round(p.x + (p.w * (i + 1)) / across) - x, Math.round(p.y + (p.h * (j + 1)) / down) - y);
  }
}

const FONT = 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
function write(ctx: Ctx, p: Px, W: number, H: number, text: string) {
  const { paper, ink } = colors(ctx, p, W, H);
  ctx.fillStyle = css(paper);
  ctx.fillRect(p.x, p.y, p.w, p.h);
  let size = p.h * 0.68;
  ctx.font = `500 ${size}px ${FONT}`;
  const wide = ctx.measureText(text).width;
  if (wide > p.w) ctx.font = `500 ${(size *= p.w / wide)}px ${FONT}`;
  ctx.fillStyle = css(ink);
  ctx.textBaseline = 'middle';
  ctx.fillText(text, p.x, p.y + p.h / 2);
}

/** 연필로 두 번 덧그은 표시 */
function mark(ctx: Ctx, p: Px, W: number, H: number, shape: 'box' | 'circle' | 'underline' | 'arrow') {
  const unit = Math.max(W, H) / 1000;
  const wob = () => (Math.random() - 0.5) * 5 * unit;
  ctx.strokeStyle = '#d9584a';
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (pts: [number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const between = (a: [number, number], b: [number, number]) => Array.from({ length: 9 }, (_, i): [number, number] => [a[0] + ((b[0] - a[0]) * i) / 8 + wob() / 2, a[1] + ((b[1] - a[1]) * i) / 8 + wob() / 2]);
  const { x, y, w, h } = shape === 'underline' ? p : grow(p, 10 * unit);
  for (const width of [3.6, 2]) {
    ctx.lineWidth = width * unit;
    ctx.globalAlpha = width > 3 ? 0.85 : 0.6;
    if (shape === 'underline') line(between([x, y + h + 3 * unit], [x + w, y + h + 3 * unit]));
    if (shape === 'box') for (const [a, b] of [[[x, y], [x + w, y]], [[x + w, y], [x + w, y + h]], [[x + w, y + h], [x, y + h]], [[x, y + h], [x, y]]] as [number, number][][]) line(between(a, b));
    if (shape === 'circle') line(Array.from({ length: 41 }, (_, i): [number, number] => [x + w / 2 + (w / 2) * 1.12 * Math.cos((i / 38) * Math.PI * 2 - 2) + wob() / 2, y + h / 2 + (h / 2) * 1.18 * Math.sin((i / 38) * Math.PI * 2 - 2) + wob() / 2]));
    if (shape === 'arrow') {
      // 넓은 쪽의 빈자리에서 그 자리로 향합니다.
      const side = x + w / 2 < W / 2 ? 1 : -1;
      const tip: [number, number] = [side > 0 ? x + w : x, y + h / 2];
      const tail: [number, number] = [tip[0] + side * 110 * unit, tip[1] - 60 * unit * (y > 80 * unit ? 1 : -1)];
      line(between(tail, tip));
      const angle = Math.atan2(tip[1] - tail[1], tip[0] - tail[0]);
      for (const turn of [2.6, -2.6]) line(between(tip, [tip[0] + Math.cos(angle + turn) * 26 * unit, tip[1] + Math.sin(angle + turn) * 26 * unit]));
    }
  }
  ctx.globalAlpha = 1;
}

const sheet = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true })! };
};

type Look = (canvas: HTMLCanvasElement) => Promise<SeenLine[] | null>;
export type Retouched = { canvas: HTMLCanvasElement; reshaped: boolean; /** 자리를 찾지 못한 것 */ missed: string[]; /** 가린 뒤에도 읽히는 글자 */ left: string[]; /** 글자 인식 없이 눈으로 짚은 자리 */ rough: boolean };

/** 원래 그림의 자리로 모두 그린 다음, 자르기와 돌리기를 맨 나중에 합니다. */
export async function retouch(image: CanvasImageSource & { width: number; height: number }, ops: PictureOp[], lines: SeenLine[] | null, look: Look): Promise<Retouched> {
  const [W, H] = [image.width, image.height];
  const { canvas, ctx } = sheet(W, H);
  const tone = ops.filter((o) => o.op === 'tone');
  ctx.filter = tone.map((t) => `${t.gray ? 'grayscale(1) ' : ''}brightness(${Math.min(3, Math.max(0.2, t.bright ?? 1))}) contrast(${Math.min(3, Math.max(0.2, t.contrast ?? 1))})`).join(' ') || 'none';
  ctx.drawImage(image, 0, 0, W, H);
  ctx.filter = 'none';
  const missed: string[] = [];
  let rough = false;
  const area = (place: Place) => {
    rough ||= place.rough;
    const p = toPx(place.box, W, H);
    return place.rough ? settle(ctx, p, W, H) : fitWord(ctx, p, W, H);
  };
  const spots = (op: { text?: string; box?: readonly number[]; what?: string }) => {
    const found = placesOf(op, lines, ops.filter((o) => 'text' in o && o.text === op.text && o.box).length || 1);
    if (!found.length) missed.push(op.what || op.text || '짚은 자리');
    return found;
  };
  const hides = ops.filter((o) => o.op === 'hide');
  for (const op of hides) for (const p of spots(op).map(area)) cover(ctx, p, W, H, op.style ?? 'mosaic');
  // 이름만 바꾸고 붙어 있던 조사는 남깁니다.
  for (const op of ops) if (op.op === 'write') for (const place of spots(op)) write(ctx, area(place), W, H, op.text && place.said?.includes(op.text) ? place.said.replaceAll(op.text, op.to) : op.to);

  // 가린 뒤에 다시 읽어 보고, 아직 읽히는 곳이 있으면 거기도 가립니다.
  const secret = [...hides.map((o) => o.text), ...ops.flatMap((o) => (o.op === 'write' && o.text && !findText([{ box: [0, 0, 1, 1], words: [{ text: o.to, box: [0, 0, 1, 1] }] }], o.text).length ? [o.text] : []))].filter((t): t is string => !!t && plain(t).length > 1);
  let left: string[] = [];
  for (let n = 0; secret.length && lines && n < 3; n++) {
    const again = await look(canvas);
    if (!again) break;
    const still = secret.map((text) => ({ text, boxes: findText(again, text) })).filter((x) => x.boxes.length);
    left = still.map((x) => x.text);
    if (!still.length || n === 2) break;
    for (const box of still.flatMap((x) => x.boxes)) cover(ctx, area({ box, rough: false }), W, H, 'mosaic');
  }

  for (const op of ops) if (op.op === 'mark') for (const place of spots(op)) mark(ctx, toPx(place.box, W, H), W, H, op.shape);

  let out = canvas;
  const crop = ops.findLast((o) => o.op === 'crop');
  const cut = crop && within(toPx(fromAsk(crop.box), W, H), W, H);
  if (cut && cut.w > 20 && cut.h > 20) {
    const next = sheet(cut.w, cut.h);
    next.ctx.drawImage(out, -cut.x, -cut.y);
    out = next.canvas;
  }
  const deg = ops.reduce((n, o) => n + (o.op === 'turn' ? o.deg : 0), 0) % 360;
  if (deg) {
    const r = (deg * Math.PI) / 180;
    const [c, d] = [Math.abs(Math.cos(r)), Math.abs(Math.sin(r))];
    const next = sheet(out.width * c + out.height * d, out.width * d + out.height * c);
    next.ctx.translate(next.canvas.width / 2, next.canvas.height / 2);
    next.ctx.rotate(r);
    next.ctx.drawImage(out, -out.width / 2, -out.height / 2);
    out = next.canvas;
  }
  return { canvas: out, reshaped: out !== canvas, missed, left, rough };
}
