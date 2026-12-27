/**
 * 그림 검사기. 사람이 그렸든 어떤 AI가 그렸든 같은 기준으로 봅니다.
 * - 본문 그림: 글자끼리 겹치거나 바짝 붙음, 글자가 상자 테두리나 화살표에 걸림, 그림 밖으로 나감, 휴대폰에서 너무 작아짐,
 *   낱말이 중간에서 잘림, 그림 모양을 부르는 이름
 * - 썸네일 낙서: 모양 규칙, 200칸 안쪽, 구도(크기, 쏠림), 칠한 면과 강조 획 개수, 다른 낙서 돌려쓰기,
 *   유치한 장식(얼굴, 반짝이), 무거운 그림(먹으로 꽉 채운 면, 굵은 획), 어두운 색
 * - 공통: 블로그에서 쓰지 않는 문자(·, —)와 knot 표기
 * 하지 않는 것의 전체 목록과 검사 코드는 rules.ts 의 DONTS 에 있습니다.
 */
import { z } from 'zod';
import { STROKE } from '../tokens';
import { BANNED_CHARS, CHILDISH_WORDS, DOODLE, KNOT_CASE, MIN_FILL_CONTRAST, MIN_INK_CONTRAST, NIGHT, PENCILS, SKETCH, THEME } from './rules';
import { type DoodleDraft, toStroke, type Stroke } from './doodle';
import { layout, paintFor, segHitsRect, type Rect, type Scene } from './sketch';
import { parseSketch, type SketchSpec } from './spec';

export type Issue = { level: 'error' | 'warn'; code: string; message: string };

const err = (code: string, message: string): Issue => ({ level: 'error', code, message });
const warn = (code: string, message: string): Issue => ({ level: 'warn', code, message });

// ───────────────────────── 글자 규칙 ─────────────────────────

/** 블로그 글 규칙에 맞지 않는 표기를 찾습니다. where 에는 "단계 2 이름"처럼 어디인지 적습니다. */
export function checkText(text: string, where: string): Issue[] {
  const out: Issue[] = [];
  for (const c of BANNED_CHARS) if (text.includes(c)) out.push(err('banned-char', `${where}: "${c}" 문자는 쓰지 않습니다. 쉼표나 띄어쓰기로 바꿔 주세요.`));
  if (KNOT_CASE.test(text) || text.includes('노트 팀')) out.push(err('knot-case', `${where}: 서비스 이름은 항상 소문자 knot 으로 씁니다.`));
  return out;
}

/** 그림 모양을 부르는 말. 무슨 일이 일어나는지는 알려 주지 못합니다. ("화살표 함수"는 문법 이름이라 뺍니다.) */
const DRAWING_WORDS = /화살표(?!\s*함수)|점선|실선|(?:왼쪽|오른쪽|위쪽|아래쪽)\s*상자/;

/** 상자, 메모, 선 이름에 그림 모양을 부르는 말이 있는지 봅니다. 설명(caption)에서는 써도 됩니다. */
export function checkLabel(text: string, where: string): Issue[] {
  const m = text.match(DRAWING_WORDS);
  return m ? [err('drawing-word', `${where}: "${m[0]}" 은 그림 모양을 부르는 말이라 뜻이 전해지지 않습니다. 거기서 무슨 일이 일어나는지 적어 주세요.`)] : [];
}

function specTexts(spec: SketchSpec): [string, string][] {
  const t: [string, string][] = [['설명(caption)', spec.caption]];
  const add = (where: string, v?: string) => v && t.push([where, v]);
  switch (spec.kind) {
    case 'flow':
    case 'cycle':
      spec.steps.forEach((s, i) => {
        add(`단계 ${i + 1} 이름`, s.label);
        add(`단계 ${i + 1} 설명`, s.sub);
        if ('note' in s) add(`단계 ${i + 1} 메모`, s.note);
      });
      if (spec.kind === 'cycle') add('가운데 글', spec.center);
      break;
    case 'layers':
      spec.layers.forEach((l, i) => {
        add(`층 ${i + 1} 이름`, l.label);
        l.items?.forEach((it, k) => add(`층 ${i + 1} 항목 ${k + 1}`, it));
        add(`층 ${i + 1} 메모`, l.note);
      });
      add('화살표 메모', spec.arrowNote);
      break;
    case 'compare':
      spec.columns.forEach((c, i) => {
        add(`칸 ${i + 1} 제목`, c.title);
        c.items.forEach((it, k) => add(`칸 ${i + 1} 항목 ${k + 1}`, it));
      });
      break;
    case 'workflow':
      spec.nodes.forEach((n) => {
        add(`칸 ${n.id} 이름`, n.label);
        for (const x of [n.sub, n.badge, n.tag, ...(n.notes ?? [])]) add(`칸 ${n.id} 설명`, x);
      });
      spec.groups?.forEach((g) => add(`묶음 ${g.id} 이름`, g.label));
      spec.edges.forEach((e) => add(`선 ${e.from}→${e.to}`, e.label));
      break;
    case 'graph':
      spec.nodes.forEach((n) => {
        add(`상자 ${n.id} 이름`, n.label);
        add(`상자 ${n.id} 설명`, n.sub);
        add(`상자 ${n.id} 메모`, n.note);
      });
      spec.groups?.forEach((g) => {
        add(`묶음 ${g.id} 이름`, g.label);
        add(`묶음 ${g.id} 설명`, g.sub);
      });
      spec.edges.forEach((e) => add(`선 ${e.from}→${e.to}`, e.label));
      break;
    case 'bars':
      spec.bars.forEach((b, i) => {
        add(`막대 ${i + 1} 이름`, b.label);
        add(`막대 ${i + 1} 메모`, b.note);
      });
      add('단위', spec.unit);
      break;
    case 'funnel':
      add('제목', spec.title);
      add('제목 설명', spec.sub);
      spec.steps.forEach((st, i) => add(`단계 ${i + 1} 이름`, st.label));
      for (const h of [spec.before, spec.after]) {
        add('퍼널 이름', h?.title);
        add('퍼널 설명', h?.sub);
      }
      break;
    case 'crowd':
      add('들어온 사람', spec.start);
      add('끝까지 간 사람', spec.end);
      add('떠난 사람', spec.left);
      add('좁아지는 곳', spec.narrow?.label);
      break;
    case 'decision':
      spec.steps.forEach((st, i) => {
        add(`질문 ${i + 1}`, st.ask);
        add(`질문 ${i + 1}의 결과`, st.then);
      });
      add('마지막 결과', spec.otherwise);
      break;
    case 'sequence':
      spec.actors.forEach((a) => add(`세로줄 ${a.id} 이름`, a.label));
      spec.steps.forEach((st, i) => add(`주고받기 ${i + 1}`, st.label));
      break;
    case 'trees':
      spec.rows.forEach((r, i) => {
        add(`줄 ${i + 1} 이름`, r.label);
        add(`줄 ${i + 1} 화살표`, r.arrow);
        r.trees.forEach((t) => {
          add('트리 이름', t.title);
          add('트리 화살표', t.arrow);
        });
      });
      break;
    case 'stacks':
      spec.stacks.forEach((k) => {
        add('묶음 이름', k.title);
        k.items.forEach((it) => add(`${k.title} 칸`, it));
      });
      break;
    case 'folders':
      spec.columns.forEach((c, i) => {
        add(`칸 ${i + 1} 제목`, c.title);
        add(`칸 ${i + 1} 메모`, c.note);
        c.folders.forEach((d) => {
          add('폴더 이름', d.name);
          d.files.forEach((it) => add(`${d.name} 파일`, it));
        });
      });
      break;
    case 'range':
      spec.rows.forEach((r, i) => add(`줄 ${i + 1} 이름`, r.label));
      add('만나는 자리', spec.mark?.label);
      add('원하는 지점 이름', spec.bestLabel);
      add('범위 이름', spec.rangeLabel);
      break;
  }
  return t;
}

// ───────────────────────── 겹침 계산 ─────────────────────────

const overlap = (a: Rect, b: Rect, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
const contains = (outer: Rect, inner: Rect, inset = 0) =>
  inner.x >= outer.x + inset && inner.y >= outer.y + inset && inner.x + inner.w <= outer.x + outer.w - inset && inner.y + inner.h <= outer.y + outer.h - inset;
const shrink = (r: Rect, k: number): Rect => ({ x: r.x + k, y: r.y + k, w: r.w - 2 * k, h: r.h - 2 * k });

const short = (lines: string[]) => {
  const s = lines.join(' ');
  return s.length > 14 ? `"${s.slice(0, 14)}…"` : `"${s}"`;
};

/** 배치가 끝난 장면에서 겹침을 찾습니다. */
export function checkScene(scene: Scene): Issue[] {
  const out: Issue[] = [];
  const { texts, boxes, paths } = scene;
  const boxById = new Map(boxes.map((b) => [b.id, b]));

  texts.forEach((t, i) => {
    const name = short(t.lines);
    if (t.x < 0 || t.y < 0 || t.x + t.w > scene.width || t.y + t.h > scene.height) out.push(err('out-of-bounds', `글자 ${name} 가 그림 밖으로 나갑니다.`));
    if (t.lines.length > SKETCH.maxLines) out.push(warn('too-many-lines', `글자 ${name} 가 ${t.lines.length}줄로 길어집니다. ${SKETCH.maxLines}줄 안으로 줄여 주세요.`));
    if (t.broken) out.push(warn('word-broken', `글자 ${name} 는 낱말이 중간에서 잘립니다. 더 짧은 이름을 쓰거나 상자를 옆 칸과 떨어뜨려 주세요.`));
    const effective = t.size * (scene.minScale ?? SKETCH.mobileWidth / scene.width);
    if (effective < SKETCH.minEffectiveFont) out.push(err('too-small', `글자 ${name} 가 휴대폰에서 ${effective.toFixed(1)}px 로 너무 작아집니다.`));

    // 글자끼리
    for (let k = i + 1; k < texts.length; k++) {
      const o = texts[k];
      if (overlap(t, o, 2)) out.push(err('text-overlap', `글자 ${name} 와 ${short(o.lines)} 가 겹칩니다.`));
      // 상자 밖 손글씨 메모가 같은 높이에 바짝 붙으면 한 문장처럼 이어져 읽힙니다.
      else if (t.font === 'hand' && o.font === 'hand' && !t.inside && !o.inside && overlap(t, o, SKETCH.noteGap) && t.y < o.y + o.h && o.y < t.y + t.h)
        out.push(err('text-too-close', `메모 ${name} 와 ${short(o.lines)} 가 너무 가까워 한 문장처럼 이어져 보입니다. 더 짧게 줄이거나 그림을 세로로 놓아 주세요.`));
    }

    // 글자와 상자
    const own = t.inside ? boxById.get(t.inside) : undefined;
    if (own && !contains(own, t, t.snug ? 0 : SKETCH.inset - 2)) out.push(err('text-overflow', `글자 ${name} 가 자기 상자 밖으로 삐져나옵니다. 글을 줄여 주세요.`));
    for (const b of boxes) {
      if (b === own) continue;
      // 자기 상자를 품은 큰 상자(층 안의 칩 같은 경우)는 괜찮습니다.
      if (own && contains(b, own)) continue;
      if (b.fill === 'none' && !b.id.startsWith('b')) continue;
      if (overlap(t, b)) out.push(err(contains(b, t) ? 'text-in-box' : 'text-on-border', `글자 ${name} 가 다른 상자에 걸립니다.`));
    }

    // 글자와 선
    for (const p of paths) {
      if (p.id === t.on) continue;
      if (p.segs.some((s) => segHitsRect(s, shrink(t, -2)))) out.push(err('text-on-line', `글자 ${name} 위로 선이 지나갑니다.`));
    }
  });

  // 선이 엉뚱한 상자를 뚫고 지나가는지
  for (const p of paths) {
    if (!p.segs.length) continue;
    const [sx, sy] = [p.segs[0][0], p.segs[0][1]];
    const last = p.segs[p.segs.length - 1];
    const ends = [
      [sx, sy],
      [last[2], last[3]],
    ];
    for (const b of boxes) {
      // 묶음 테두리는 안팎으로 선이 드나드는 자리라 보지 않습니다.
      if (b.id.startsWith('g')) continue;
      const near = ends.some(([x, y]) => x > b.x - 16 && x < b.x + b.w + 16 && y > b.y - 16 && y < b.y + b.h + 16);
      if (near) continue;
      const inside = p.segs.every(([x1, y1, x2, y2]) => contains(b, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }));
      if (inside) continue;
      if (p.segs.some((s) => segHitsRect(s, shrink(b, 4)))) out.push(warn('line-through-box', `선 하나가 관계없는 상자를 가로지릅니다. 상자 자리(col, row)를 바꿔 보세요.`));
    }
  }
  return dedupe(out);
}

function dedupe(list: Issue[]) {
  const seen = new Set<string>();
  return list.filter((i) => (seen.has(i.message) ? false : (seen.add(i.message), true)));
}

export type SketchCheck = { spec?: SketchSpec; scene?: Scene; issues: Issue[] };

/** 본문 그림 설계도(JSON 글자 또는 객체)를 읽고, 배치까지 해 본 뒤 문제를 모읍니다. */
export function checkSketch(input: string | unknown): SketchCheck {
  const parsed = parseSketch(input);
  if (!parsed.spec) return { issues: parsed.errors.map((m) => err('schema', m)) };
  const spec = parsed.spec;
  const issues: Issue[] = [];
  for (const [where, text] of specTexts(spec)) {
    issues.push(...checkText(text, where));
    if (text !== spec.caption) issues.push(...checkLabel(text, where));
  }
  if (spec.kind === 'graph' || spec.kind === 'workflow') {
    const nodes = new Set(spec.nodes.map((n) => n.id));
    const ids = new Set([...nodes, ...(spec.groups ?? []).map((g) => g.id)]);
    for (const g of spec.groups ?? []) for (const id of g.nodes) if (!nodes.has(id)) issues.push(err('unknown-node', `묶음 ${g.id} 가 없는 상자 ${id} 를 담고 있습니다.`));
    const cells = new Set<string>();
    for (const n of spec.nodes) {
      const cell = `${n.col},${n.row}`;
      if (cells.has(cell)) issues.push(err('same-cell', `상자 ${n.id} 가 다른 상자와 같은 자리(col ${n.col}, row ${n.row})에 있습니다.`));
      cells.add(cell);
    }
    for (const e of spec.edges) if (!ids.has(e.from) || !ids.has(e.to)) issues.push(err('unknown-node', `선 ${e.from}→${e.to} 가 없는 상자를 가리킵니다.`));
  }
  if (spec.kind === 'sequence') {
    const ids = new Set(spec.actors.map((a) => a.id));
    for (const st of spec.steps) for (const id of [st.from, st.to]) if (id && !ids.has(id)) issues.push(err('unknown-node', `"${st.label}" 이 없는 세로줄 ${id} 를 가리킵니다.`));
  }
  if (spec.highlight != null && Array.isArray(spec.highlight) && spec.highlight.length > SKETCH.maxHighlight)
    issues.push(warn('too-many-highlights', `강조(highlight)가 ${spec.highlight.length}곳입니다. 독자가 가장 먼저 봐야 할 ${SKETCH.maxHighlight}곳만 남겨 주세요.`));
  if (spec.color && !(spec.color in PENCILS)) issues.push(...checkFillColor(spec.color));
  const scene = layout(spec);
  issues.push(...checkScene(scene));
  return { spec, scene, issues };
}

// ───────────────────────── 칠한 면과 바탕의 대비 ─────────────────────────

function luminance(hex: string) {
  const v = hex.replace('#', '').match(/../g)!.map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

/** 두 색의 밝기 대비. 1이면 똑같고, 21이 가장 큽니다. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * 칠한 면이 바탕에 묻히지 않는지 봅니다.
 * fills 는 이름과 색(#rrggbb), bg 는 그 그림이 놓일 바탕색입니다.
 */
export function checkFillContrast(fills: { name: string; color: string }[], bg: string, where = '그림'): Issue[] {
  return fills
    .filter((f) => /^#[0-9a-f]{6}$/i.test(f.color) && contrast(f.color, bg) < MIN_FILL_CONTRAST)
    .map((f) =>
      err(
        'fill-too-dark',
        `${where}의 ${f.name} 칠(${f.color})이 바탕(${bg})과 너무 비슷해 면이 바탕에 묻힙니다. 대비 ${contrast(f.color, bg).toFixed(2)}, ${MIN_FILL_CONTRAST} 이상이 되도록 더 밝거나 진한 색을 고르세요.`,
      ),
    );
}

/**
 * 본문 그림에 직접 고른 색이 어두운 화면에서 바탕에 묻히지 않는지 봅니다.
 * 밝은 화면은 진한 연필선이 면을 감싸고 색의 차이로도 구분되어 따로 보지 않습니다.
 * 어두운 화면에서는 밝은 선 안쪽이 바탕만큼 어두우면 면이 뚫린 구멍처럼 보입니다.
 */
export function checkFillColor(color: string): Issue[] {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return [];
  const p = paintFor(color, 'dark');
  return checkFillContrast(
    [
      { name: '종이', color: p.paper },
      { name: '강조', color: p.tint },
    ],
    THEME.dark.bg,
    '어두운 화면',
  );
}

// ───────────────────────── 썸네일 낙서 ─────────────────────────

const styleFields = {
  fill: z.enum(['paper', 'tint', 'ink']).optional(),
  w: z.number().min(0.2).max(3).optional(),
  dash: z.boolean().optional(),
  accent: z.boolean().optional(),
};
const pt = z.tuple([z.number(), z.number()]);
const strokeSchema = z.union([
  z.object({ d: z.string().min(3), ...styleFields }),
  z.object({ shape: z.literal('circle'), cx: z.number(), cy: z.number(), r: z.number().positive(), ...styleFields }),
  z.object({ shape: z.literal('ellipse'), cx: z.number(), cy: z.number(), rx: z.number().positive(), ry: z.number().positive(), rotate: z.number().optional(), ...styleFields }),
  z.object({ shape: z.literal('rect'), x: z.number(), y: z.number(), width: z.number().positive(), height: z.number().positive(), round: z.number().optional(), tilt: z.number().optional(), ...styleFields }),
  z.object({ shape: z.literal('sparkle'), cx: z.number(), cy: z.number(), r: z.number().positive(), ...styleFields }),
  z.object({ shape: z.literal('gear'), cx: z.number(), cy: z.number(), r: z.number().positive(), teeth: z.number().int().min(5).max(14).optional(), ...styleFields }),
  z.object({ shape: z.literal('arrow'), from: pt, to: pt, bend: z.number().min(-0.6).max(0.6).optional(), ...styleFields }),
  z.object({ shape: z.literal('polyline'), points: z.array(pt).min(2), close: z.boolean().optional(), ...styleFields }),
]);

export const doodleDraftSchema = z.object({
  name: z.string(),
  note: z.string(),
  color: z.string().optional(),
  strokes: z.array(strokeSchema),
});

/** SVG 호(A)를 중심과 각도로 바꿔 점 몇 개로 나눕니다. (SVG 명세의 끝점에서 중심 구하기) */
function arcPoints(x1: number, y1: number, rx: number, ry: number, deg: number, large: number, sweep: number, x2: number, y2: number): [number, number][] {
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (!rx || !ry) return [[x2, y2]];
  const phi = (deg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const xp = cos * dx + sin * dy;
  const yp = -sin * dx + cos * dy;
  const lambda = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (k * rx * yp) / ry;
  const cyp = (-k * ry * xp) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = angle(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = angle((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const out: [number, number][] = [];
  for (let i = 1; i <= 16; i++) {
    const t = t1 + (dt * i) / 16;
    out.push([cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos]);
  }
  return out;
}

/** 경로 글자에서 좌표를 대략 뽑아 그림이 200칸 안에 있는지 봅니다. */
export function pathPoints(d: string): [number, number][] {
  const tokens = d.match(/[MLHVCSQTAZmlhvcsqtaz]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const pts: [number, number][] = [];
  let cmd = '';
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let i = 0;
  const num = () => Number(tokens[i++]);
  const arity: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  while (i < tokens.length) {
    const t = tokens[i];
    if (/[A-Za-z]/.test(t)) {
      cmd = t;
      i++;
      if (cmd === 'Z' || cmd === 'z') {
        x = sx;
        y = sy;
        continue;
      }
    }
    const up = cmd.toUpperCase();
    const n = arity[up];
    if (!n || i + n > tokens.length) break;
    const rel = cmd !== up;
    const v = Array.from({ length: n }, num);
    if (v.some(Number.isNaN)) break;
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    if (up === 'H') x = v[0] + (rel ? x : 0);
    else if (up === 'V') y = v[0] + (rel ? y : 0);
    else if (up === 'A') {
      const nx = v[5] + ox;
      const ny = v[6] + oy;
      pts.push(...arcPoints(x, y, v[0], v[1], v[2], v[3], v[4], nx, ny));
      x = nx;
      y = ny;
    } else {
      for (let k = 0; k < n; k += 2) pts.push([v[k] + ox, v[k + 1] + oy]);
      x = v[n - 2] + ox;
      y = v[n - 1] + oy;
    }
    if (up === 'M') {
      sx = x;
      sy = y;
      if (cmd === 'M') cmd = 'L';
      else if (cmd === 'm') cmd = 'l';
    }
    pts.push([x, y]);
  }
  return pts;
}

export type DoodleCheck = { draft?: DoodleDraft; strokes?: Stroke[]; issues: Issue[] };

export type DoodleCheckOptions = {
  /** 이미 있는 낙서 이름들. 새 낙서는 겹치지 않는 이름을 써야 합니다. */
  existing?: string[];
  /** 이미 있는 낙서들의 획. 새 낙서가 다른 낙서를 거의 그대로 옮겨 그렸는지 봅니다. */
  library?: Record<string, Stroke[]>;
  /** 기존 낙서를 고치는 중이면 true. 이름이 이미 있어도 괜찮습니다. */
  update?: boolean;
};

/** 썸네일 낙서(JSON 글자 또는 객체)를 검사합니다. */
export function checkDoodle(input: string | unknown, o: DoodleCheckOptions = {}): DoodleCheck {
  let data: unknown = input;
  if (typeof input === 'string') {
    try {
      data = JSON.parse(input);
    } catch {
      return { issues: [err('json', 'JSON 으로 읽을 수 없습니다.')] };
    }
  }
  const r = doodleDraftSchema.safeParse(data);
  if (!r.success) {
    return { issues: r.error.issues.slice(0, 8).map((i) => err('schema', `${i.path.join('.') || '전체'}: ${i.message}`)) };
  }
  const draft = r.data as DoodleDraft;
  const issues: Issue[] = [];
  if (!/^[a-z][a-z0-9]{2,23}$/.test(draft.name)) issues.push(err('name', `이름 "${draft.name}" 은 영어 소문자와 숫자로 3~24자여야 합니다. (예: rendercommit)`));
  if (!o.update && o.existing?.includes(draft.name)) issues.push(err('name-taken', `"${draft.name}" 이름의 낙서가 이미 있습니다. 글마다 새 그림을 그리니 다른 이름을 지어 주세요.`));
  if (draft.note.trim().length < 6) issues.push(err('note', '장면 설명(note)을 한 문장으로 적어 주세요. 무엇이 무엇을 뜻하는지 적습니다.'));
  issues.push(...checkText(draft.note, '장면 설명'));

  const n = draft.strokes.length;
  if (n < DOODLE.minStrokes) issues.push(err('too-few', `획이 ${n}개뿐입니다. ${DOODLE.minStrokes}개 이상으로 장면을 채워 주세요.`));
  if (n > DOODLE.maxStrokes) issues.push(err('too-many', `획이 ${n}개입니다. ${DOODLE.maxStrokes}개 이하로 덜어 내 주세요. 담백한 그림이 이 블로그의 결입니다.`));

  let strokes: Stroke[] = [];
  try {
    strokes = draft.strokes.map(toStroke);
  } catch {
    issues.push(err('shape', '모양 획을 경로로 바꾸지 못했습니다.'));
  }
  const tints = strokes.filter((s) => s.fill === 'tint').length;
  const accents = strokes.filter((s) => s.accent).length;
  if (!strokes.some((s) => s.fill)) issues.push(err('no-fill', '칠한 면(fill)이 하나도 없습니다. 주인공 하나는 paper 나 tint 로 칠해 주세요.'));
  if (tints > DOODLE.maxTint) issues.push(warn('tint', `tint 로 칠한 면이 ${tints}개입니다. ${DOODLE.maxTint}개 이하가 보기 좋습니다.`));
  if (accents > DOODLE.maxAccent) issues.push(warn('accent', `강조 획(accent)이 ${accents}개입니다. ${DOODLE.maxAccent}개 이하로 아껴 주세요.`));

  strokes.forEach((s, i) => {
    if (s.w != null && (s.w < STROKE.range[0] || s.w > STROKE.range[1])) issues.push(warn('weight', `${i + 1}번째 획 굵기 w=${s.w} 는 ${STROKE.range[0]}~${STROKE.range[1]} 사이가 좋습니다.`));
    if (!/^\s*[Mm]/.test(s.d)) issues.push(err('path', `${i + 1}번째 획 경로가 M 으로 시작하지 않습니다.`));
    if (/[^MLHVCSQTAZmlhvcsqtaz0-9.,\-\se]/.test(s.d)) issues.push(err('path', `${i + 1}번째 획 경로에 쓸 수 없는 글자가 있습니다.`));
    const pts = pathPoints(s.d);
    const out = pts.some(([x, y]) => x < 0 || y < 0 || x > DOODLE.box || y > DOODLE.box);
    const edge = pts.some(([x, y]) => x < DOODLE.safe[0] || y < DOODLE.safe[0] || x > DOODLE.safe[1] || y > DOODLE.safe[1]);
    if (out) issues.push(err('out-of-box', `${i + 1}번째 획이 200 x 200 밖으로 나갑니다.`));
    else if (edge) issues.push(warn('near-edge', `${i + 1}번째 획이 가장자리에 붙어 있습니다. ${DOODLE.safe[0]}~${DOODLE.safe[1]} 안에 그려야 잘리지 않습니다.`));
  });

  issues.push(...checkDoodleLook(draft, strokes));
  if (o.library) issues.push(...checkReuse(strokes, o.library, o.update ? draft.name : undefined));
  return { draft, strokes, issues };
}

type Box = { x0: number; y0: number; x1: number; y1: number };
const boxOf = (pts: [number, number][]): Box | undefined =>
  pts.length
    ? pts.reduce((b, [x, y]) => ({ x0: Math.min(b.x0, x), y0: Math.min(b.y0, y), x1: Math.max(b.x1, x), y1: Math.max(b.y1, y) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity })
    : undefined;

/**
 * 낙서의 생김새를 봅니다.
 * - 구도: 그림이 너무 작거나 한쪽으로 쏠렸는지
 * - 무거움: 먹(ink)으로 큰 면을 채웠는지, 칠한 면이 너무 넓은지, 굵은 획이 많은지
 * - 유치함: 눈 두 개처럼 나란한 먹 점, 반짝이 여러 개, 장면 설명의 유치한 말
 * - 어두움: 직접 고른 색이 어두운 바탕에서 꺼져 보이는지
 */
export function checkDoodleLook(draft: DoodleDraft, strokes: Stroke[]): Issue[] {
  const issues: Issue[] = [];
  const boxes = strokes.map((s) => boxOf(pathPoints(s.d)));
  const all = boxOf(strokes.flatMap((s) => pathPoints(s.d)));
  if (all) {
    const span = Math.max(all.x1 - all.x0, all.y1 - all.y0) / DOODLE.box;
    if (span < DOODLE.minSpan) issues.push(warn('too-small', `그림이 200칸 중 ${Math.round(span * 100)}%만 차지해 썸네일에서 점처럼 보입니다. ${Math.round(DOODLE.minSpan * 100)}% 이상으로 키워 주세요.`));
    const off = Math.hypot((all.x0 + all.x1) / 2 - 100, (all.y0 + all.y1) / 2 - 100);
    if (off > DOODLE.maxOffCenter) issues.push(warn('off-center', `그림이 가운데에서 ${Math.round(off)}만큼 쏠려 있습니다. 장면 전체를 100, 100 둘레로 모아 주세요.`));
  }

  // 무거움
  const ink: (Box & { i: number })[] = [];
  strokes.forEach((s, i) => {
    if (s.fill !== 'ink') return;
    for (const sub of subpaths(s.d)) {
      const b = boxOf(pathPoints(sub));
      if (!b) continue;
      const side = Math.max(b.x1 - b.x0, b.y1 - b.y0);
      if (side > DOODLE.maxInkDot)
        issues.push(err('heavy-ink', `${i + 1}번째 획이 ${Math.round(b.x1 - b.x0)} x ${Math.round(b.y1 - b.y0)} 면을 먹(ink)으로 꽉 채워 무겁습니다. 먹 칠은 한 변 ${DOODLE.maxInkDot} 이하의 점에만 쓰고, 면은 paper 나 tint 로 칠해 주세요.`));
      else ink.push({ ...b, i });
    }
  });
  const cover = fillCover(strokes);
  const strong = fillCover(strokes.filter((s) => s.fill !== 'paper'));
  if (cover > DOODLE.maxFillCover || strong > DOODLE.maxStrongCover)
    issues.push(
      warn(
        'heavy-fill',
        `칠한 면이 그림 칸의 ${Math.round(cover * 100)}%(색연필과 먹 칠 ${Math.round(strong * 100)}%)를 덮어 무거워 보입니다. 주인공 하나만 칠하고 나머지는 선과 빈자리로 두세요.`,
      ),
    );
  const heavy = strokes.filter((s) => (s.w ?? 1) > 1.6).length;
  if (heavy > DOODLE.maxHeavyStrokes) issues.push(warn('heavy-line', `굵은 획(w 1.6 초과)이 ${heavy}개입니다. ${DOODLE.maxHeavyStrokes}개 이하로 줄여야 그림이 가볍습니다.`));

  // 유치함: 닫힌 모양 안 위쪽 가운데에 나란히 놓인 비슷한 먹 점 두 개는 눈으로 읽힙니다.
  const shells = strokes.map((s, i) => ({ i, b: boxes[i], closed: /z\s*$/i.test(s.d.trim()) || /A/.test(s.d) })).filter((x) => x.b && x.closed && strokes[x.i].fill !== 'ink');
  const eyes = ink.find((a, k) =>
    ink.slice(k + 1).some((b) => {
      const dx = Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2);
      const dy = Math.abs((a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
      const sa = Math.max(a.x1 - a.x0, a.y1 - a.y0);
      const sb = Math.max(b.x1 - b.x0, b.y1 - b.y0);
      if (dy > 8 || dx < 8 || dx > 40 || Math.max(sa, sb) > 1.6 * Math.min(sa, sb)) return false;
      const mx = ((a.x0 + a.x1) / 2 + (b.x0 + b.x1) / 2) / 2;
      const my = ((a.y0 + a.y1) / 2 + (b.y0 + b.y1) / 2) / 2;
      return shells.some(({ b: h }) => {
        const w = h!.x1 - h!.x0;
        const ht = h!.y1 - h!.y0;
        const inside = Math.min(a.x0, b.x0) > h!.x0 && Math.max(a.x1, b.x1) < h!.x1 && Math.min(a.y0, b.y0) > h!.y0 && Math.max(a.y1, b.y1) < h!.y1;
        return inside && w <= dx * 4.5 && Math.abs(mx - (h!.x0 + h!.x1) / 2) < w * 0.2 && my < h!.y0 + ht * 0.65;
      });
    }),
  );
  if (eyes) issues.push(err('face-like', `${eyes.i + 1}번째 획 둘레의 먹 점 두 개가 얼굴 속 눈처럼 보입니다. 얼굴과 캐릭터는 그리지 않습니다. 점을 하나로 줄이거나 자리를 옮겨 주세요.`));
  const sparkles = draft.strokes.filter((s) => 'shape' in s && s.shape === 'sparkle').length;
  if (sparkles > DOODLE.maxSparkle) issues.push(err('too-many-sparkles', `반짝이가 ${sparkles}개입니다. 반짝이 장식은 꼭 필요할 때 ${DOODLE.maxSparkle}개만 씁니다.`));
  const words = CHILDISH_WORDS.filter((w) => draft.note.includes(w));
  if (words.length) issues.push(warn('childish-word', `장면 설명에 "${words.join('", "')}" 이 있습니다. 얼굴, 캐릭터, 장식 대신 글의 생각을 사물과 장면으로 그려 주세요.`));

  // 어두움
  if (draft.color?.startsWith('#') && /^#[0-9a-f]{6}$/i.test(draft.color)) {
    const c = contrast(draft.color, NIGHT.bg);
    if (c < MIN_INK_CONTRAST) issues.push(err('color-too-dark', `색 ${draft.color} 가 어두운 바탕에서 대비 ${c.toFixed(2)}로 꺼져 보입니다. 색연필 이름(${Object.keys(PENCILS).join(', ')})에서 고르거나 ${MIN_INK_CONTRAST} 이상 밝은 색을 써 주세요.`));
  } else if (draft.color && !(draft.color in PENCILS)) {
    issues.push(warn('color', `색 "${draft.color}" 은 색연필 이름이 아닙니다. ${Object.keys(PENCILS).join(', ')} 중에서 골라 주세요.`));
  }
  return issues;
}

/** 경로를 M 으로 시작하는 조각들로 나눕니다. 점 여러 개를 한 경로에 그린 경우 점마다 따로 봅니다. */
function subpaths(d: string) {
  return d.split(/(?=[M])/).map((x) => x.trim()).filter(Boolean);
}

/** 칠한 면이 그림 칸(안전 영역)을 얼마나 덮는지. 4칸 격자의 칸 가운데가 칠한 모양 안에 드는지 세어 겹친 면은 한 번만 셉니다. */
export function fillCover(strokes: Stroke[]) {
  const polys = strokes.filter((s) => s.fill).flatMap((s) => subpaths(s.d).map((sub) => pathPoints(sub)).filter((p) => p.length >= 3));
  const [lo, hi] = DOODLE.safe;
  const step = 4;
  let hit = 0;
  let total = 0;
  for (let y = lo + step / 2; y < hi; y += step)
    for (let x = lo + step / 2; x < hi; x += step) {
      total++;
      if (polys.some((p) => inPolygon(x, y, p))) hit++;
    }
  return hit / total;
}

function inPolygon(x: number, y: number, p: [number, number][]) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const norm = (d: string) => d.replace(/\s+/g, ' ').replace(/(\d)\.0\b/g, '$1').trim();
/** 10칸 격자로 뭉갠 점 모음. 조금 옮기거나 다시 그린 획도 같은 칸에 떨어집니다. */
function cells(strokes: Stroke[]) {
  const set = new Set<string>();
  for (const s of strokes) for (const [x, y] of pathPoints(s.d)) set.add(`${Math.round(x / 10)},${Math.round(y / 10)}`);
  return set;
}

/** 다른 낙서를 거의 그대로 옮겨 그렸는지 봅니다. 같은 경로 획이 많거나, 점이 놓인 자리가 대부분 겹치면 돌려쓴 것으로 봅니다. */
export function checkReuse(strokes: Stroke[], library: Record<string, Stroke[]>, self?: string): Issue[] {
  const mine = new Set(strokes.map((s) => norm(s.d)));
  const myCells = cells(strokes);
  for (const [name, other] of Object.entries(library)) {
    if (name === self || !other.length) continue;
    const same = other.filter((s) => mine.has(norm(s.d))).length;
    const theirs = cells(other);
    let both = 0;
    for (const c of myCells) if (theirs.has(c)) both++;
    const jaccard = both / (myCells.size + theirs.size - both || 1);
    if (same >= 3 || same / strokes.length >= 0.5 || jaccard >= 0.6)
      return [err('reused-strokes', `"${name}" 낙서와 거의 같습니다(같은 획 ${same}개, 자리 겹침 ${Math.round(jaccard * 100)}%). 글마다 그 글의 장면을 새로 그려 주세요.`)];
  }
  return [];
}

export const hasErrors = (issues: Issue[]) => issues.some((i) => i.level === 'error');

export function formatIssues(issues: Issue[]) {
  if (!issues.length) return '문제없음';
  return issues.map((i) => `${i.level === 'error' ? '고칠 것' : '살펴볼 것'}: ${i.message}`).join('\n');
}
