import { Marked, type Token } from 'marked';
import { blogInlineExtensions } from './markdown-inline';
import { decodeEntities } from '@/app/studio/write/lib/markdown';

type Piece = { start: number; end: number; text: string };
type Context = { prefix: string; inline: boolean; quote: boolean };
const contexts = new WeakMap<Piece, Context & { raw: string }>();
const marked = new Marked({ gfm: true, breaks: true });
marked.use(blogInlineExtensions());

// marked는 인용 부호나 목록 들여쓰기를 제거하고 안쪽 글을 다시 분석합니다.
// 줄마다 원문을 따라가며 위치를 찾되, 같은 말이 뒤에 반복되어도 부모 블록 밖으로 넘어가지 않습니다.
function locate(source: string, raw: string, cursor: number, end: number) {
  let start = -1;
  for (const line of raw.split('\n')) {
    const at = source.indexOf(line, cursor);
    if (at < 0 || at + line.length > end) return null;
    if (start < 0) start = at;
    cursor = at + line.length;
    if (source[cursor] === '\r') cursor++;
    if (source[cursor] === '\n') cursor++;
  }
  while (cursor > start && /[\r\n]/.test(source[cursor - 1])) cursor--;
  return { start, end: cursor };
}

/** 보이는 글자와 그 글자를 바꿀 원문 범위입니다. 주소, 코드, 표, 사진과 서식 기호는 건드리지 않습니다. */
export function markdownPieces(value: string): Piece[] {
  const pieces: Piece[] = [];

  function walk(tokens: Token[], cursor: number, limit: number, ctx: Context) {
    let previous: Piece | undefined;
    for (const token of tokens) {
      if (token.type === 'space' || token.type === 'br') continue;
      const raw = (token.type === 'text' && token.tokens ? token.text : token.raw).replace(/\n+$/, '');
      if (!raw) continue;
      const span = locate(value, raw, cursor, limit);
      if (!span) return;
      let { start } = span;
      const { end } = span;
      cursor = end;
      if (token.type === 'html' && /^<br\s*\/?>$/i.test(raw)) continue;

      if ((token.type === 'text' && !token.tokens) || token.type === 'escape') {
        if (('escaped' in token && token.escaped) || /^@\d{4}\.\d{2}\.\d{2}$/.test(raw)) continue;
        const marker = ctx.quote && raw.match(/^\[!(?:question|quote|tip|warning|note|conclusion|open)\]/i);
        if (marker) start += marker[0].length;
        if (start >= end) continue;
        const text = token.type === 'escape' ? token.text : decodeEntities(value.slice(start, end));
        // 같은 문단의 줄바꿈은 화면에서도 한 번에 편집합니다. 인용 부호와 들여쓰기는 저장할 때 복원합니다.
        const gap = previous && value.slice(previous.end, start).replace(/\r\n/g, '\n')
          .replaceAll('\n' + ctx.prefix, '\n').replace(/(?:\\|[ \t]+)?\n|<br\s*\/?>/gi, '\n');
        if (previous && gap != null && /^\n*$/.test(gap)) {
          previous.end = end;
          previous.text += gap + text;
        } else {
          previous = { start, end, text };
          pieces.push(previous);
        }
        contexts.set(previous, { ...ctx, raw: value.slice(previous.start, end) });
        continue;
      }

      previous = undefined;
      if (token.type === 'list') {
        walk(token.items, start, end, ctx);
        continue;
      }
      if (!('tokens' in token) || !token.tokens?.length) continue;
      const inner = token.tokens;
      switch (token.type) {
        case 'blockquote':
          walk(inner, start + (raw.match(/^ {0,3}>[ \t]?/)?.[0].length ?? 0), end, { ...ctx, quote: true, prefix: ctx.prefix + '> ' });
          break;
        case 'list_item': {
          const indent = raw.match(/^\s*(?:[-*+]|\d+[.)])[ \t]+/)?.[0].length ?? 0;
          const task = token.task ? raw.slice(indent).match(/^\[[ xX]\][ \t]+/)?.[0].length ?? 0 : 0;
          walk(inner, start + indent + task, end, { ...ctx, prefix: ctx.prefix + ' '.repeat(indent) });
          break;
        }
        case 'heading':
          walk(inner, start + (raw.match(/^ {0,3}#{1,6}[ \t]+/)?.[0].length ?? 0), end, { ...ctx, inline: true });
          break;
        case 'paragraph':
        case 'text':
          walk(inner, start, end, ctx);
          break;
        case 'link':
          // 자동 링크와 축약 참조는 글자 자체가 주소나 식별자입니다.
          if (raw.startsWith('[') && /\](?:\(|\[[^\]]+\])/.test(raw)) walk(inner, start + 1, end, { ...ctx, inline: true });
          break;
        case 'strong':
        case 'cjkStrong':
        case 'em':
        case 'del':
        case 'handUnder':
        case 'handCircle':
        case 'handBracket': {
          if (ctx.quote && /^\*\*\d[\dp~\-,]*\*\*$/.test(raw)) break; // 서평의 인용 쪽수
          const length = raw[0] === raw[1] && token.type !== 'em' ? 2 : 1;
          walk(inner, start + length, end - length, { ...ctx, inline: true });
          break;
        }
      }
    }
  }

  walk(marked.lexer(value), 0, value.length, { prefix: '', inline: false, quote: false });
  return pieces.filter((piece) => piece.text.trim());
}

function literal(line: string, inline: boolean) {
  const entity = (c: string) => `&#${c.charCodeAt(0)};`;
  return line
    .replace(/[&<>\\*`_~[\]|]/g, entity)
    .replace(inline ? /[()=]/g : /[()=]{2,}/g, (run) => run.replace(/./g, entity))
    .replace(/^([ \t]*)([-+#=>])/, (_, indent, marker) => indent + entity(marker))
    .replace(/^([ \t]*\d+)([.)])/, (_, number, marker) => number + entity(marker))
    .replace(/^(?: {4}|\t)/, (s) => s.replace(/./g, entity))
    .replace(/(https?|ftp):\/\/|www\.|[\w.-]+@/gi, (s) => s.replace(/[:.@]/, entity));
}

/** 바뀐 조각만 원문에 끼울 문자열로 바꿉니다. 양옆에 붙은 강조나 링크의 경계 공백도 유지합니다. */
export function replacePiece(piece: Piece, next: string): string {
  const ctx = contexts.get(piece);
  if (ctx && next === piece.text) return ctx.raw;
  const before = /^\s/.test(next) ? '' : piece.text.match(/^[ \t]+/)?.[0] ?? '';
  const after = /\s$/.test(next) ? '' : piece.text.match(/[ \t]+$/)?.[0] ?? '';
  const newline = ctx?.inline ? '<br>' : '\n' + (ctx?.prefix ?? '');
  return before + next.split(/\r\n?|\n/).map(line => literal(line, !!ctx?.inline)).join(newline) + after;
}
