import type { Token } from 'marked';
import { WRITING_KEYS } from '@ds/tokens';

/**
 * 학습 노트의 콜아웃. 인용 블록 첫 줄에 `[!question]` 처럼 표지를 두면 손글씨 이름표가 달린 상자로 그립니다.
 * note 는 글쓴이가 아니라 정리하며 덧붙인 설명에만 씁니다.
 */
export const CALLOUTS = {
  question: { label: '궁금한 점', icon: 'M20 3C1-2-4 28 15 29S34 4 18 3M11 12C10 5 24 7 19 14Q15 17 15 19M15 23v.7' },
  quote: { label: '책 속 문장', icon: 'M5 22c-1-6 2-11 8-13M5 22a3 3 0 1 0 6 0a3 3 0 1 0-6 0M17 22c-1-6 2-11 8-13M17 22a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
  tip: { label: '핵심', icon: 'M16 3l2.8 8.6 9 .4-7.1 5.6 2.5 8.7L16 21.2l-7.4 5.1 2.6-8.7-7.1-5.6 9.1-.4z' },
  warning: { label: '헷갈리기 쉬운 점', icon: 'M16 4C12 11 7 19 3.5 27c8 1 17 1 25 0C25 19 20 11 16 4M16 12.5v7.5M16 24v.6' },
  note: { label: '덧붙임', icon: 'M5 27l2.5-8.5L22 4l6 6-14.5 14.5zM18.5 7.5l6 6M7.5 18.5l6 6' },
  conclusion: { label: '정리하면', icon: 'M4 17c3 2 6 5 8 8C16 17 21 10 28 5' },
  talk: { label: '나눈 논의', icon: 'M4 6c5-2 11-2 15 0c1 4 1 7 0 10c-3 1-6 1-9 1l-5 4l1-5c-3-3-3-7-2-10M22 12c2 0 4 0 6 1c1 3 1 6 0 9l1 5l-5-4c-3 0-6 0-9-1' },
  open: { label: '남은 질문', icon: 'M5 17c1-1 2 0 1.5 1M15 17c1-1 2 0 1.5 1M25 17c1-1 2 0 1.5 1' },
} as const;
export type CalloutKind = keyof typeof CALLOUTS;
export const BOX_COLORS = WRITING_KEYS;
export type BoxColor = typeof BOX_COLORS[number];
export type Fold = { title: string; tag: string; color: BoxColor | null; legacy: boolean; marker: boolean };

function color(value: unknown) {
  return BOX_COLORS.find((item) => item === value) ?? null;
}

/** 기본 파랑은 기존 인용문 그대로 둡니다. 색을 바꾸면 인용문 안의 첫 줄에만 주석을 넣습니다. */
export function quoteColor(value: unknown) {
  return value === 'blue' ? null : color(value);
}

export function readQuote(tokens: Token[]) {
  const first = tokens[0];
  const tint = first?.type === 'html' && color(/^<!--quote:([a-z]+)-->$/.exec(first.raw.trim())?.[1]);
  return { color: quoteColor(tint), blocks: tint ? tokens.slice(1) : tokens };
}

// 메타데이터의 기호가 HTML 주석을 닫거나 마크다운 문법으로 읽히지 않게 합니다.
function encode(value: object) {
  return encodeURIComponent(JSON.stringify(value)).replace(/[!'()*_~-]/g, (c) => '%' + c.charCodeAt(0).toString(16));
}

function decode(encoded: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(decodeURIComponent(encoded));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

export function calloutMarker(attrs: Record<string, unknown> = {}) {
  const kind = typeof attrs.kind === 'string' && Object.hasOwn(CALLOUTS, attrs.kind) ? attrs.kind : 'question';
  const label = typeof attrs.label === 'string' && attrs.label.trim() ? attrs.label : undefined;
  const tint = color(attrs.color) ?? undefined;
  const extra = label || tint ? ':' + encode({ label, color: tint }) : '';
  return `[!${kind}${extra}]`;
}

/** 첫 문단에서 이름표만 덜어냅니다. marked의 breaks 옵션에 따라 줄바꿈이 별도 토큰일 수 있습니다. */
export function readCallout(tokens: Token[]) {
  const first = tokens[0];
  if (first?.type !== 'paragraph') return;
  const [head, ...rest] = first.tokens ?? [];
  if (head?.type !== 'text') return;
  const marker = /^\[!(\w+)(?::([\w.%~]+))?\]\n?/.exec(head.text);
  if (!marker) return;
  const kind = marker[1].toLowerCase() as CalloutKind;
  if (!Object.hasOwn(CALLOUTS, kind)) return;
  const metadata = marker[2] ? decode(marker[2]) : {};
  if (!metadata) return;
  const label = typeof metadata.label === 'string' && metadata.label.trim() ? metadata.label : null;
  const text = head.text.slice(marker[0].length);
  if (text) rest.unshift({ ...head, raw: text, text });
  else if (!marker[0].endsWith('\n') && rest[0]?.type === 'br') rest.shift();
  const blocks = tokens.slice(1);
  if (rest.length) blocks.unshift({ ...first, tokens: rest });
  return { attrs: { kind, label, color: color(metadata.color) }, blocks };
}

export function legacyTag(title: string) {
  if (title === '책 내용 정리') return '';
  if (title === '스터디에서 나눈 이야기') return '함께 논의한 내용';
}

export function foldMarker(attrs: Record<string, unknown> = {}) {
  const title = typeof attrs.title === 'string' ? attrs.title : '';
  const tag = typeof attrs.tag === 'string' ? attrs.tag : '';
  return `<!--fold:${encode({ title, tag, color: color(attrs.color) ?? undefined })}-->`;
}

/** 문단 아래로 들여 쓴 블록의 앞뒤 표지. 마크다운에는 문단의 하위 블록이 없어서 주석 한 쌍으로 감쌉니다. */
export const INDENT_OPEN = '<!--indent-->';
export const INDENT_CLOSE = '<!--/indent-->';

/**
 * 원문과 임시 저장본이 같은 경계에서 접히도록 블록 단위로 묶습니다.
 * 코드 예시 속 주석은 건드리지 않고 짝이 맞는 주석만 안쪽부터 접습니다.
 * 옛 학습 노트는 문서 맨 바깥의 두 제목부터 종료 주석이나 다음 2단계 제목까지 접습니다.
 */
export function foldBlocks<T>(
  blocks: T[],
  comment: (node: T) => string,
  heading: ((node: T) => string | undefined) | undefined,
  wrap: (attrs: Fold, inner: T[]) => T,
  nest: (inner: T[]) => T,
) {
  const stack: { index: number; attrs: Fold | null; indent?: boolean }[] = [];
  // 짝이 어긋난 표지는 접거나 들여 쓰지 않고, 바깥 표지의 짝만 찾습니다.
  const open = (indent: boolean) => {
    const at = stack.findLastIndex((item) => !!item.indent === indent);
    return at < 0 ? undefined : stack.splice(at)[0];
  };
  const out: T[] = [];
  for (const node of blocks) {
    const raw = comment(node).trim();
    if (raw.startsWith('<!--fold:')) {
      const match = /^<!--fold:([\w.%~]+)-->$/.exec(raw);
      const data = match && decode(match[1]);
      const attrs = data && typeof data.title === 'string'
        ? { title: data.title, tag: typeof data.tag === 'string' ? data.tag : '', color: color(data.color), legacy: false, marker: false }
        : null;
      stack.push({ index: out.length, attrs });
    } else if (raw === '<!--/fold-->') {
      const start = open(false);
      if (start?.attrs) {
        const inner = out.splice(start.index + 1);
        out[start.index] = wrap(start.attrs, inner);
        continue;
      }
    } else if (raw === INDENT_OPEN) {
      stack.push({ index: out.length, attrs: null, indent: true });
    } else if (raw === INDENT_CLOSE) {
      const start = open(true);
      if (start) {
        const inner = out.splice(start.index + 1);
        if (inner.length) out[start.index] = nest(inner);
        else out.pop();
        continue;
      }
    }
    out.push(node);
  }
  if (!heading) return out;
  const grouped: T[] = [];
  for (let i = 0; i < out.length; i++) {
    const title = heading(out[i]) ?? '';
    const tag = legacyTag(title);
    if (tag === undefined) {
      grouped.push(out[i]);
      continue;
    }
    const start = i + 1;
    let marker = false;
    while (i + 1 < out.length && heading(out[i + 1]) === undefined) {
      marker = comment(out[i + 1]).trim() === `<!-- /${title} -->`;
      if (marker) break;
      i++;
    }
    grouped.push(wrap({ title, tag, color: null, legacy: true, marker }, out.slice(start, i + 1)));
    if (marker) i++;
  }
  return grouped;
}
