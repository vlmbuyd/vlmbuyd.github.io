/**
 * 작업 흐름 그림(kind: workflow). 왼쪽에서 오른쪽으로 읽고, 서비스는 공식 로고로 알아보게 합니다.
 * 칸의 배치와 이름, 설명은 또렷하게 두고, 테두리와 화살표는 연필로, 칠한 면은 색연필 빗금으로, 짧은 메모는 손글씨로 그려 낙서 느낌을 얹습니다.
 * 폭이 넓은 그림이라 본문보다 넓게 펼치고, 좁은 화면에서는 글자를 줄이지 않고 옆으로 밀어 봅니다(src/styles/prose.css).
 */
import { FONTS, PENCILS, THEME, type PencilName } from './rules';
import { PENCIL_FILTERS, PENCIL_FINE, cssMix, esc, hexMix } from './pencil';
import { WORK_ICONS, logoSvg, type LogoName, type WorkIcon } from './marks';
import { rng } from './hash';
import { blockH, f, highlighted, P, roughOval, roughRect, textItem, textWidth, type PathItem, type Rect, type Scene, type Seg, type TextItem } from './scene';
import type { SketchSpec } from './spec';

type Spec = Extract<SketchSpec, { kind: 'workflow' }>;
type Node = Spec['nodes'][number];
type Look = NonNullable<Node['look']>;
type Theme = 'site' | 'dark' | 'navy' | 'light';

const NAME = 18.5;
const SUB = 15;
const NO = 13.5;
/** 손글씨: 알약 글씨, 선 이름, 칸 아래 메모 */
const PILL = 21;
const HAND = 23;
const LINE = 1.42;
/** 칸의 가장 넓은 글줄. 넘으면 두 줄로 나눕니다. */
const TEXT_MAX = 172;
/** 줄여도 되는 가장 작은 비율. 작은 설명이 13px 아래로 내려가지 않습니다. */
export const WORKFLOW_MIN_SCALE = 0.867;
/** 이보다 넓으면 본문 옆까지 펼쳐 놓습니다. */
const FULL_FROM = 960;

const LOGOS = new Set(['notion', 'figma', 'github']);
const isLogo = (x: Node['icon']): x is LogoName => x != null && LOGOS.has(x);
const lookOf = (n: Node): Look => n.look ?? (n.icon ? 'step' : 'plain');

type Pill = Rect & { text: string; tone: PencilName };
type Card = Rect & { node: Node; look: Look; goal: boolean; pill?: Pill };
type Arrow = { d: string; head: [number, number, number]; tone?: PencilName };
export type WorkflowScene = Scene & { cards: Card[]; bands: (Rect & { tone: PencilName })[]; arrows: Arrow[]; pills: Pill[]; minScale: number };

const textW = (s: string, size: number, weight = 400) => textWidth(s, size, 'sans', weight);
const handW = (s: string, size: number) => textWidth(s, size, 'hand');
const pillW = (s: string) => handW(s, PILL) + 26;

function sizeOf(n: Node) {
  const look = lookOf(n);
  const sub = n.sub ? textItem(n.sub, { size: SUB, maxW: look === 'tool' ? 220 : TEXT_MAX, x: 0, y: 0 }) : undefined;
  const subH = sub ? blockH(sub.lines.length, SUB) : 0;
  const w = Math.max(textW(n.label, NAME, 600), sub?.w ?? 0);
  if (look === 'tool') return { w: Math.max(170, w + 82), h: 68 };
  if (look === 'plain') return { w: Math.max(140, w + 32), h: Math.max(64, 40 + NAME + (sub ? 8 + subH : 0)) };
  return { w: Math.max(154, w + 24, n.badge ? pillW(n.badge) + 20 : 0), h: 106 + (sub ? subH + 6 : 0) + (n.badge ? 38 : 0) + 18 };
}

const has = <T,>(x: T | undefined): x is T => x !== undefined;

export function layoutWorkflow(spec: Spec): WorkflowScene {
  const s: WorkflowScene = { width: 0, height: 0, boxes: [], paths: [], texts: [], cards: [], bands: [], arrows: [], pills: [], minScale: WORKFLOW_MIN_SCALE };
  const groups = spec.groups ?? [];
  const groupOf = (id: string) => groups.find((g) => g.nodes.includes(id));
  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  const size = new Map(spec.nodes.map((n) => [n.id, sizeOf(n)]));
  const lone = (n: Node) => Number.isInteger(n.col);

  // 칸 폭: 단계 칸은 같은 세로줄끼리 폭을 맞춥니다. 도구 칸은 옆으로 조금 나가도 됩니다.
  const cols = Math.floor(Math.max(...spec.nodes.map((n) => n.col))) + 1;
  const rows = [...new Set(spec.nodes.map((n) => n.row))].sort((a, b) => a - b);
  const steps = (c: number) => spec.nodes.filter((n) => n.col === c && lookOf(n) !== 'tool');
  const colW = Array.from({ length: cols }, (_, c) => {
    const own = steps(c).length ? steps(c) : spec.nodes.filter((n) => n.col === c);
    return Math.max(120, ...own.map((n) => size.get(n.id)!.w));
  });
  // 칸 사이: 꺾이는 선과 묶음 테두리, 선 이름이 들어갈 자리를 둡니다. 단계가 많으면 바짝 붙입니다.
  const tight = cols >= 7;
  const gap = Array.from({ length: Math.max(0, cols - 1) }, (_, c) => {
    if (tight) return 27;
    const across = spec.edges.filter((e) => {
      const ends = [e.from, e.to].flatMap((id) => (byId.get(id) ? [byId.get(id)!] : groups.find((g) => g.id === id)?.nodes.map((k) => byId.get(k)!) ?? []));
      return Math.min(...ends.map((n) => n.col)) <= c && Math.max(...ends.map((n) => n.col)) > c && (e.turn ?? 'side') === 'side';
    });
    const bent = across.some((e) => (byId.get(e.from)?.row ?? -1) !== (byId.get(e.to)?.row ?? -2));
    const edge = groups.some((g) => {
      const cs = g.nodes.map((id) => byId.get(id)?.col ?? 0);
      return Math.max(...cs) === c || Math.min(...cs) === c + 1;
    });
    return Math.max((bent ? 58 : 38) + (edge ? 18 : 0), ...across.map((e) => (e.label ? handW(e.label, HAND) + 48 : 0)));
  });
  const left: number[] = [];
  colW.forEach((w, c) => left.push(c === 0 ? 0 : left[c - 1] + colW[c - 1] + gap[c - 1]));
  const midX = (col: number) => {
    const c = Math.floor(col);
    const at = (k: number) => left[k] + colW[k] / 2;
    return col === c ? at(c) : (at(c) + at(Math.min(c + 1, cols - 1))) / 2;
  };

  // 줄 자리(가운데 높이). 온전한 줄을 위에서부터 놓고, 0.5 줄은 위아래 줄의 한가운데에 끼웁니다.
  const inRow = (r: number) => spec.nodes.filter((n) => n.row === r);
  const high = (ns: Node[]) => Math.max(...ns.map((n) => size.get(n.id)!.h));
  const below = (n: Node) => (n.tag ? 58 : 0) + (n.notes ? 12 + n.notes.length * 25 : 0) + (n.badge && lookOf(n) === 'plain' ? 38 : 0);
  const headed = (n: Node) => Boolean(groupOf(n.id)) && Math.min(...groupOf(n.id)!.nodes.map((id) => byId.get(id)?.row ?? 0)) === n.row;
  const footOf = (ns: Node[]) => Math.max(0, ...ns.map((n) => Math.max(below(n), groupOf(n.id) ? 14 : 0)));
  const apart = (up: Node[], down: Node[]) => {
    const foot = footOf(up);
    const head = down.some(headed) ? 44 : 0;
    return high(up) / 2 + foot + head + (foot && head ? 26 : foot || head ? 40 : 36) + high(down) / 2;
  };
  const rowMid = new Map<number, number>();
  const whole = rows.filter(Number.isInteger);
  whole.forEach((r, i) => rowMid.set(r, i === 0 ? 0 : rowMid.get(whole[i - 1])! + apart(inRow(whole[i - 1]), inRow(r))));
  for (const r of rows.filter((x) => !Number.isInteger(x))) {
    const up = rowMid.get(r - 0.5);
    const down = rowMid.get(r + 0.5);
    if (up !== undefined && down !== undefined) rowMid.set(r, (up + down) / 2);
    else {
      // 아래에 줄이 더 없으면 같은 세로줄에서 위에 놓인 칸 바로 밑에 둡니다.
      const over = spec.nodes.filter((n) => n.row < r && rowMid.has(n.row) && inRow(r).some((m) => Math.abs(m.col - n.col) < 1));
      rowMid.set(r, Math.max(0, ...over.map((n) => rowMid.get(n.row)! + apart([n], inRow(r)))));
    }
  }

  const cardOf = new Map<string, Card>();
  spec.nodes.forEach((n, i) => {
    const look = lookOf(n);
    const own = size.get(n.id)!;
    // 도구 칸만 있는 세로줄도 폭을 맞춥니다.
    const even = look !== 'tool' || (steps(n.col).length === 0 && spec.nodes.filter((m) => m.col === n.col).length > 1);
    const w = even && lone(n) ? colW[n.col] : own.w;
    // 같은 줄의 단계 칸은 높이를 맞춥니다.
    const mates = spec.nodes.filter((m) => m.row === n.row && lookOf(m) === look);
    const h = Math.max(...mates.map((m) => size.get(m.id)!.h));
    const card: Card = { x: midX(n.col) - w / 2, y: rowMid.get(n.row)! - h / 2, w, h, node: n, look, goal: highlighted(spec, i, n.id) };
    cardOf.set(n.id, card);
    s.cards.push(card);
  });

  // 묶음은 칸과 칸 아래 설명까지 두릅니다.
  const bandOf = new Map<string, Rect>();
  for (const g of groups) {
    const cs = g.nodes.map((id) => cardOf.get(id)).filter(has);
    if (!cs.length) continue;
    const x = Math.min(...cs.map((c) => c.x)) - 14;
    const y = Math.min(...cs.map((c) => c.y)) - 44;
    const band = { x, y, w: Math.max(...cs.map((c) => c.x + c.w)) + 14 - x, h: Math.max(...cs.map((c) => c.y + c.h)) + 14 - y };
    bandOf.set(g.id, band);
    s.bands.push({ ...band, tone: g.tone ?? 'blue' });
    s.boxes.push({ ...band, id: `g${g.id}`, fill: 'none', round: 20 });
    s.texts.push(textItem(g.label, { size: SUB, weight: 600, maxW: band.w - 20, x: band.x + band.w / 2, y: band.y + 15 }));
  }

  // ── 선 ──
  type End = { box: Rect; cx: number; cy: number };
  const endOf = (id: string): End | undefined => {
    const c = cardOf.get(id);
    if (c) return { box: c, cx: c.x + c.w / 2, cy: c.y + c.h / 2 };
    const band = bandOf.get(id);
    const cs = groups.find((g) => g.id === id)?.nodes.map((k) => cardOf.get(k)).filter(has);
    if (!band || !cs?.length) return undefined;
    const top = Math.min(...cs.map((k) => k.y));
    return { box: band, cx: band.x + band.w / 2, cy: (top + Math.max(...cs.map((k) => k.y + k.h))) / 2 };
  };
  type Side = 'l' | 'r' | 't' | 'b';
  const lines = spec.edges.flatMap((e, i) => {
    const a = endOf(e.from);
    const b = endOf(e.to);
    if (!a || !b) return [];
    const stacked = Math.abs(a.cx - b.cx) < 8;
    const turn = stacked ? 'drop' : (e.turn ?? 'side');
    const out: Side = turn === 'side' ? (b.cx > a.cx ? 'r' : 'l') : b.cy > a.cy ? 'b' : 't';
    const into: Side = turn === 'drop' ? (b.cy > a.cy ? 't' : 'b') : b.cx > a.cx ? 'l' : 'r';
    return [{ e, i, a, b, out, into }];
  });
  // 한 변에 선이 여럿 닿으면 상대가 있는 쪽 순서로 벌려 놓습니다.
  const port = (id: string, side: Side) => {
    const flat = side === 'l' || side === 'r';
    const me = endOf(id)!;
    const list = lines
      .flatMap((l) => [...(l.e.from === id && l.out === side ? [{ l, o: l.b }] : []), ...(l.e.to === id && l.into === side ? [{ l, o: l.a }] : [])])
      .sort((p, q) => (flat ? p.o.cy - q.o.cy : p.o.cx - q.o.cx));
    return (i: number) => {
      const k = list.findIndex((x) => x.l.i === i);
      const step = flat ? 26 : 60;
      return (flat ? me.cy : me.cx) + (k - (list.length - 1) / 2) * step;
    };
  };
  const TIP = 5;
  const labels: { text: string; x: number; y: number; side?: boolean; tone?: PencilName }[] = [];
  for (const l of lines) {
    const { e, a, b, out, into } = l;
    const pa = port(e.from, out)(l.i);
    const pb = port(e.to, into)(l.i);
    let pts: [number, number][];
    if (out === 'r' || out === 'l') {
      const dir = out === 'r' ? 1 : -1;
      const x1 = out === 'r' ? a.box.x + a.box.w : a.box.x;
      const x2 = (into === 'l' ? b.box.x : b.box.x + b.box.w) - dir * TIP;
      if (Math.abs(pa - pb) < 6) pts = [[x1, pb], [x2, pb]];
      else {
        // 꺾는 자리는 도착하는 칸(또는 그 칸을 두른 묶음) 바로 앞입니다. 나갈 때 묶음 안이면 묶음 밖에서 꺾습니다.
        const wall = (id: string) => (groupOf(id) && groupOf(e.from) !== groupOf(e.to) ? bandOf.get(groupOf(id)!.id) : undefined);
        const start = dir > 0 ? (wall(e.from) ? wall(e.from)!.x + wall(e.from)!.w : x1) : (wall(e.from)?.x ?? x1);
        const stop = dir > 0 ? (wall(e.to)?.x ?? x2) : wall(e.to) ? wall(e.to)!.x + wall(e.to)!.w : x2;
        const mid = Math.abs(stop - start) > 90 ? stop - dir * 36 : (start + stop) / 2;
        pts = [[x1, pa], [mid, pa], [mid, pb], [x2, pb]];
      }
    } else if (into === 'l' || into === 'r') {
      const y1 = out === 'b' ? a.box.y + a.box.h : a.box.y;
      const x2 = into === 'l' ? b.box.x - TIP : b.box.x + b.box.w + TIP;
      pts = [[pa, y1], [pa, pb], [x2, pb]];
    } else {
      const down = out === 'b';
      const y1 = down ? a.box.y + a.box.h : a.box.y;
      const y2 = (into === 't' ? b.box.y : b.box.y + b.box.h) + (down ? -TIP : TIP);
      const inside = Math.abs(pb - a.cx) < a.box.w / 2 - 20;
      if (inside) pts = [[pb, y1], [pb, y2]];
      else {
        const mid = y1 + (down ? 24 : -24);
        pts = [[pa, y1], [pa, mid], [pb, mid], [pb, y2]];
      }
    }
    const [ex, ey] = pts[pts.length - 1];
    const [px, py] = pts[pts.length - 2];
    const turn = (Math.atan2(ey - py, ex - px) * 180) / Math.PI;
    s.arrows.push({ d: bend(pts), head: [ex, ey, turn], tone: e.tone });
    const segs: Seg[] = pts.slice(1).map(([x, y], k) => [pts[k][0], pts[k][1], x, y]);
    s.paths.push({ id: `e${l.i}`, d: '', segs } satisfies PathItem);
    if (e.label) {
      const long = segs.reduce((m, q) => (Math.hypot(q[2] - q[0], q[3] - q[1]) > Math.hypot(m[2] - m[0], m[3] - m[1]) ? q : m));
      const flat = long[1] === long[3];
      labels.push(flat ? { text: e.label, x: (long[0] + long[2]) / 2, y: long[1] - HAND - 7 } : { text: e.label, x: long[0] + 13, y: (long[1] + long[3]) / 2 - HAND / 2, side: true });
    }
  }
  for (const l of labels) s.texts.push(textItem(l.text, { size: HAND, font: 'hand', maxW: 280, anchor: l.side ? 'start' : 'middle', x: l.x, y: l.y }));

  // ── 칸 속 글자 ──
  for (const c of s.cards) {
    const n = c.node;
    const id = `b${n.id}`;
    const cx = c.x + c.w / 2;
    s.boxes.push({ x: c.x, y: c.y, w: c.w, h: c.h, id, fill: 'paper', round: 14 });
    const put = (text: string, o: Partial<TextItem> & { x: number; y: number; size: number; maxW: number }) => {
      const t = textItem(text, { tone: 'ink', inside: id, ...o });
      s.texts.push(t);
      return t.y + t.h;
    };
    const muted = c.goal ? 'ink' : 'muted';
    const pill = (text: string, y: number, tone: PencilName, inside?: string) => {
      const w = pillW(text);
      const p = { x: cx - w / 2, y, w, h: 28, text, tone };
      s.pills.push(p);
      s.texts.push({ ...textItem(text, { size: PILL, font: 'hand', maxW: w, x: cx, y: y + (28 - PILL) / 2 }), snug: true, inside });
    };
    if (c.look === 'tool') {
      const top = c.y + (c.h - (NAME + (n.sub ? 8 + SUB : 0))) / 2;
      const y = put(n.label, { size: NAME, weight: 600, anchor: 'start', x: c.x + 66, y: top, maxW: 240 });
      if (n.sub) put(n.sub, { size: SUB, tone: muted, anchor: 'start', x: c.x + 66, y: y + 8, maxW: 240 });
    } else if (c.look === 'plain') {
      const sub = n.sub ? textItem(n.sub, { size: SUB, maxW: TEXT_MAX, x: 0, y: 0 }) : undefined;
      const y = put(n.label, { size: NAME, weight: 600, x: cx, y: c.y + (c.h - NAME - (sub ? 8 + sub.h : 0)) / 2, maxW: c.w - 16 });
      if (n.sub) put(n.sub, { size: SUB, tone: muted, x: cx, y: y + 8, maxW: TEXT_MAX });
      if (n.badge) pill(n.badge, c.y + c.h + 10, n.tone ?? 'ochre');
    } else {
      if (n.no) put(String(n.no), { size: NO, tone: muted, anchor: 'start', x: c.x + 13, y: c.y + 12, maxW: 30 });
      let y = put(n.label, { size: NAME, weight: 600, x: cx, y: c.y + 80, maxW: c.w - 12 });
      if (n.sub) y = put(n.sub, { size: SUB, tone: muted, x: cx, y: y + 9, maxW: TEXT_MAX });
      if (n.badge) pill(n.badge, y + 10, c.goal ? (n.tone ?? 'blue') : 'ochre', id);
    }
    let y = c.y + c.h;
    if (n.tag) {
      pill(n.tag, y + 26, n.tone ?? 'clay');
      s.arrows.push({ d: `M${f(cx)} ${f(y + 26)}V${f(y + TIP + 6)}`, head: [cx, y + TIP, -90], tone: n.tone ?? 'clay' });
      y += 58;
    }
    n.notes?.forEach((t, i) => s.texts.push(textItem(t, { size: HAND, font: 'hand', tone: 'muted', maxW: 280, x: cx, y: y + 12 + i * 25 })));
  }

  // 그림을 (여백, 여백)에서 시작하게 옮깁니다.
  const all: Rect[] = [...s.boxes, ...s.texts, ...s.pills];
  const M = 2;
  const x0 = Math.min(...all.map((r) => r.x)) - M;
  const y0 = Math.min(...all.map((r) => r.y)) - M;
  shift(s, -x0, -y0);
  s.width = Math.ceil(Math.max(...all.map((r) => r.x + r.w)) + M);
  s.height = Math.ceil(Math.max(...all.map((r) => r.y + r.h)) + M);
  return s;
}

function shift(s: WorkflowScene, dx: number, dy: number) {
  const seen = new Set<object>();
  for (const r of [...s.boxes, ...s.texts, ...s.cards, ...s.bands, ...s.pills]) {
    if (seen.has(r)) continue;
    seen.add(r);
    r.x += dx;
    r.y += dy;
  }
  for (const p of s.paths) p.segs = p.segs.map(([a, b, c, d]) => [a + dx, b + dy, c + dx, d + dy]);
  for (const a of s.arrows) {
    a.d = a.d.replace(/([MLQVH])([^MLQVH]*)/g, (_, k: string, nums: string) => {
      const v = nums.trim().split(/[\s,]+/).map(Number);
      return k + v.map((n, i) => f(n + (k === 'V' ? dy : k === 'H' ? dx : i % 2 ? dy : dx))).join(' ');
    });
    a.head = [a.head[0] + dx, a.head[1] + dy, a.head[2]];
  }
}

/** 모서리만 살짝 둥근 곧은 선. 끝은 화살촉 속에서 멈춥니다. */
function bend(pts: [number, number][]) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [px, py] = pts[i - 1];
    const back = Math.hypot(x - px, y - py) || 1;
    const last = i === pts.length - 1;
    const cut = last ? Math.min(6, back) : Math.min(10, back / 2);
    d += `L${f(x - ((x - px) / back) * cut)} ${f(y - ((y - py) / back) * cut)}`;
    if (last) break;
    const [nx, ny] = pts[i + 1];
    const on = Math.hypot(nx - x, ny - y) || 1;
    const r = Math.min(10, on / 2);
    d += `Q${f(x)} ${f(y)} ${f(x + ((nx - x) / on) * r)} ${f(y + ((ny - y) / on) * r)}`;
  }
  return d;
}

/** 색연필로 비스듬히 그은 빗금. 줄마다 길이와 간격이 조금씩 달라 손으로 칠한 것처럼 보입니다. */
function hatch(b: Rect, gap: number, r: () => number, round = false) {
  const slope = 0.72;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  let d = '';
  const reach = b.w + b.h * slope;
  for (let t = gap * (0.5 + r() * 0.4); t < reach; t += gap * (0.82 + r() * 0.36)) {
    // 아래쪽 끝이 (b.x + t, 바닥), 위로 갈수록 오른쪽으로 기우는 줄을 모양 안에서만 긋습니다.
    let y0 = Math.min(b.h, t / slope);
    let y1 = Math.max(0, (t - b.w) / slope);
    const at = (y: number) => b.x + t - y * slope;
    if (round) {
      const R = b.w / 2;
      const inside = [];
      for (let y = y1; y <= y0; y += 1) if (Math.hypot(at(y) - cx, b.y + y - cy) < R) inside.push(y);
      if (inside.length < 4) continue;
      [y1, y0] = [inside[0], inside[inside.length - 1]];
    }
    const j = () => (r() - 0.5) * 3;
    const cut = r() * 3;
    if (y0 - y1 < 5) continue;
    d += `M${P(at(y0 - cut) + j() * 0.4, b.y + y0 - cut)}L${P(at(y1 + cut) + j() * 0.4, b.y + y1 + cut)}`;
  }
  return d;
}

const inset = (b: Rect, k: number): Rect => ({ x: b.x + k, y: b.y + k, w: b.w - k * 2, h: b.h - k * 2 });

export function renderWorkflow(s: WorkflowScene, spec: Spec, theme: Theme): string {
  const site = theme === 'site';
  const t = site ? { bg: 'var(--bg)', text: 'var(--text)', text2: 'var(--text-2)' } : THEME[theme];
  const mix = (a: string, k: number) => (site ? cssMix(a, t.bg, k) : hexMix(a, t.bg, k));
  // 흰 종이에서는 색연필 색이 옅어 선을 한 톤 진하게 둡니다.
  const stroke = (p?: PencilName) => (!p ? t.text2 : theme === 'light' ? hexMix(PENCILS[p], t.text, 0.72) : PENCILS[p]);
  const r = rng(`workflow:${spec.caption}`);
  const fill = (d: string, color: string) => `<path d="${d}" style="fill:${color}"/>`;
  const line = (d: string, color: string, w: number, o = 1) => `<path d="${d}" style="fill:none;stroke:${color}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ''}/>`;

  // 묶음: 옅은 바탕 위에 색연필 빗금, 둘레는 같은 색 연필로
  const bands = s.bands
    .map((b) => {
      const c = PENCILS[b.tone];
      return fill(roughRect(b, 20, r), mix(c, 0.15)) + line(hatch(inset(b, 7), 9, r), mix(c, 0.215), 4.4) + line(roughRect(b, 20, r), mix(c, 0.62), 1.6);
    })
    .join('');

  // 화살표: 끝을 열어 둔 연필 화살촉
  const arrows = s.arrows
    .map((a) => {
      const [x, y, turn] = a.head;
      const n = () => f(r() * 2 - 1);
      return line(a.d, stroke(a.tone), 2.3) + `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})">${line(`M${-11 + n()} ${-6.5 + n()}L0 0L${-10 + n()} ${6.5 + n()}M0 0L-8 0`, stroke(a.tone), 2.5)}</g>`;
    })
    .join('');

  const under: string[] = [];
  const drawn: string[] = [];
  const logos: string[] = [];
  for (const c of s.cards) {
    const { node: n } = c;
    const tone = n.tone ? PENCILS[n.tone] : c.goal ? PENCILS.blue : undefined;
    const d = roughRect(c, 14, r);
    under.push(fill(d, c.goal ? mix(tone!, 0.24) : mix(t.text, 0.07)));
    if (c.goal) under.push(line(hatch(inset(c, 8), 10, r), mix(tone!, 0.33), 4.6));
    // 시작하는 칸과 강조하는 칸은 연필로 두 번 두릅니다.
    const edge = c.goal ? tone! : n.start ? t.text : mix(t.text, 0.42);
    drawn.push(line(d, edge, c.goal || n.start ? 2.2 : 1.9));
    if (c.goal || n.start) drawn.push(line(roughRect({ ...c, x: c.x + 1.6, y: c.y + 1.8 }, 17, r), edge, 1.2, 0.6));
    if (!n.icon || c.look === 'plain') continue;
    const tool = c.look === 'tool';
    const [x, y] = tool ? [c.x + 36, c.y + c.h / 2] : [c.x + c.w / 2, c.y + 44];
    if (isLogo(n.icon)) {
      logos.push(`<g transform="translate(${f(x)} ${f(y)})">${logoSvg(n.icon, t.text)}</g>`);
      continue;
    }
    // 아이콘 뒤 색은 색연필로 동그랗게 칠하고, 연필 윤곽을 살짝 어긋나게 두릅니다.
    const R = tool ? 20 : 25;
    const disc = { x: x - R, y: y - R, w: R * 2, h: R * 2 };
    const color = tone ?? t.text;
    const [base, top] = tone ? [0.34, 0.52] : [0.12, 0.22];
    under.push(fill(roughOval(disc, r), mix(color, base)) + line(hatch(disc, 6.4, r, true), mix(color, top), 3.8));
    drawn.push(line(roughOval({ ...disc, x: disc.x + 1.8, y: disc.y - 1.4 }, r), mix(color, tone ? 0.86 : 0.5), 1.5));
    drawn.push(`<g transform="translate(${f(x)} ${f(y)})">${line(WORK_ICONS[n.icon as WorkIcon], t.text, 2.2)}</g>`);
  }
  for (const p of s.pills) {
    const c = PENCILS[p.tone];
    under.push(fill(roughRect(p, 13, r), mix(c, 0.26)) + line(hatch(inset(p, 4), 7.5, r), mix(c, 0.35), 3.6));
    drawn.push(line(roughRect(p, 13, r), c, 1.6));
  }

  const family = (font: TextItem['font']) => (site ? `var(--font-${font})` : esc(FONTS[font]).replace(/&quot;/g, "'"));
  const texts = s.texts
    .map((x) => {
      const ax = x.anchor === 'middle' ? x.x + x.w / 2 : x.x;
      const spans = x.lines.map((l, i) => `<tspan x="${f(ax)}" y="${f(x.y + x.size * 0.88 + i * x.size * LINE)}">${esc(l)}</tspan>`).join('');
      return `<text text-anchor="${x.anchor}" font-size="${x.size}" font-weight="${x.weight}" style="fill:${x.tone === 'muted' ? t.text2 : t.text}${x.font === 'hand' ? `;font-family:${family('hand')};letter-spacing:0` : ''}">${spans}</text>`;
    })
    .join('');
  const defs = site ? '' : `<defs>${PENCIL_FILTERS}${PENCIL_FINE}</defs><rect width="${s.width}" height="${s.height}" fill="${t.bg}"/>`;
  const pencil = (id: string, body: string) => `<g filter="url(#${id})" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="sketch-svg" viewBox="0 0 ${s.width} ${s.height}" width="${s.width}" height="${s.height}" role="img" aria-label="${esc(spec.caption)}" ` +
    `style="display:block;width:100%;height:auto;max-width:${s.width}px;margin-inline:auto;overflow:visible;font-family:${family('sans')};letter-spacing:-0.02em">` +
    `${defs}${pencil('pencil', bands + under.join(''))}${pencil('pencil-fine', arrows + drawn.join(''))}${logos.join('')}${texts}</svg>`
  );
}

/** 옆으로 밀어 볼 수 있게 감싼 그림. 그림 폭에 따라 본문 옆까지 펼칠지 정합니다. */
export function workflowFigure(svg: string, s: WorkflowScene, caption: string) {
  const wide = s.width > FULL_FROM ? 'full' : 'side';
  return (
    `<figure class="sketch" data-kind="workflow" data-wide="${wide}" style="--sketch-min:${Math.round(s.width * WORKFLOW_MIN_SCALE)}px"><p class="sketch-hint" aria-hidden="true">옆으로 밀면 다음 단계가 이어집니다.</p>` +
    `<div class="sketch-scroll" tabindex="0" role="group" aria-label="옆으로 밀어 볼 수 있는 그림">${svg}</div><figcaption>${esc(caption)}</figcaption></figure>`
  );
}
