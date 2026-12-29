import { Marked, type Token } from 'marked';
import { blogInlineExtensions } from './markdown-inline';
import { decodeEntities } from '@/app/studio/write/lib/markdown';
import { bit, inkMarkdown, writeInk, type Ink, type Mark } from './inlineMarks';

type Piece = { start: number; end: number; text: string; page?: boolean };
type Wrapper = { start: number; end: number; from: number; to: number; mark?: boolean };
type Context = { prefix: string; inline: boolean; quote: boolean; wrappers: Wrapper[] };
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

const marks: Record<string, Mark> = { strong: 'bold', cjkStrong: 'bold', em: 'italic', del: 'strike', handUnder: 'under', handCircle: 'circle', handBracket: 'bracket', handShade: 'shade' };
const isPage = (raw: string) => /^\*\*\d[\dp~\-,]*\*\*$/.test(raw); // 서평의 인용 쪽수

/** 글자와 표시로만 된 문단이면 표시까지 함께 읽습니다. 링크, 코드, 사진이 섞였으면 null 입니다. */
function readMarks(tokens: Token[], on = 0): Ink[] | null {
  const out: Ink[] = [];
  for (const token of tokens) {
    if (token.type === 'br' || (token.type === 'html' && /^<br\s*\/?>$/i.test(token.raw.trim()))) {
      out.push({ ch: '\n', on });
    } else if ((token.type === 'text' && !('tokens' in token && token.tokens)) || token.type === 'escape') {
      if (('escaped' in token && token.escaped) || /^@\d{4}\.\d{2}\.\d{2}$/.test(token.raw)) return null;
      const text = token.type === 'escape' ? token.text : decodeEntities(token.raw);
      for (const ch of text.split('')) out.push({ ch, on });
    } else if (marks[token.type] && 'tokens' in token && token.tokens) {
      const inner = readMarks(token.tokens, on | bit(marks[token.type]));
      if (!inner) return null;
      out.push(...inner);
    } else return null;
  }
  return out;
}

/**
 * 보이는 글자와 그 글자를 바꿀 원문 범위입니다. 주소, 코드, 표, 사진과 서식 기호는 건드리지 않습니다.
 * `blocks` 를 켜면 글자와 표시로만 된 문단을 조각내지 않고 하나로 읽습니다. 표시를 넘나들며 고르고, 줄을 나누고, 긋고 지울 수 있습니다.
 */
export function markdownPieces(value: string, blocks = false): Piece[] {
  const pieces: Piece[] = [];

  function whole(tokens: Token[], cursor: number, limit: number, ctx: Context) {
    if (!blocks || !tokens.some(t => marks[t.type])) return false;
    let from = 0;
    if (ctx.quote && isPage(tokens[0].raw)) {
      cursor = locate(value, tokens[0].raw, cursor, limit)?.end ?? cursor;
      for (from = 1; tokens[from]?.type === 'br';) from++;
    }
    const rest = tokens.slice(from);
    if (!rest.some(t => marks[t.type]) || (ctx.quote && /^\[!/.test(rest[0].raw))) return false;
    const inks = readMarks(rest);
    const start = inks && locate(value, rest[0].raw.replace(/\n+$/, ''), cursor, limit)?.start;
    if (!inks || start == null) return false;
    let end = limit;
    while (/\s/.test(value[end - 1])) end--;
    const piece = { start, end, text: writeInk(inks) };
    pieces.push(piece);
    contexts.set(piece, { ...ctx, raw: value.slice(start, end) });
    return true;
  }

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
        const marker = ctx.quote && raw.match(/^\[!(?:question|quote|tip|warning|note|conclusion|talk|open)\]/i);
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
      // 안쪽 글을 모두 지울 때만 바깥의 서식 기호와 링크 주소도 함께 걷어 냅니다.
      const inline = (from: number, to: number) => {
        const wrapper = { start, end, from, to, mark: !!marks[token.type] };
        walk(inner, from, to, { ...ctx, inline: true, wrappers: [wrapper, ...ctx.wrappers] });
      };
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
        case 'heading': {
          const at = start + (raw.match(/^ {0,3}#{1,6}[ \t]+/)?.[0].length ?? 0);
          if (!whole(inner, at, end, { ...ctx, inline: true })) walk(inner, at, end, { ...ctx, inline: true });
          break;
        }
        case 'paragraph':
        case 'text':
          if (!whole(inner, start, end, ctx)) walk(inner, start, end, ctx);
          break;
        case 'link':
          // 자동 링크와 축약 참조는 글자 자체가 주소나 식별자입니다.
          if (raw.startsWith('[') && /\](?:\(|\[[^\]]+\])/.test(raw)) {
            const label = locate(value, inner.map(t => t.raw).join(''), start + 1, end);
            if (label && label.start === start + 1) inline(label.start, label.end);
          }
          break;
        case 'strong':
        case 'cjkStrong':
        case 'em':
        case 'del':
        case 'handUnder':
        case 'handCircle':
        case 'handBracket':
        case 'handShade': {
          if (ctx.quote && isPage(raw)) break;
          const length = raw[0] === raw[1] && token.type !== 'em' ? 2 : 1;
          inline(start + length, end - length);
          break;
        }
      }
    }
  }

  walk(marked.lexer(value), 0, value.length, { prefix: '', inline: false, quote: false, wrappers: [] });
  return pieces.filter((piece) => piece.text.trim());
}

/** 서평의 인용문마다 쪽수를 적는 자리입니다. 쪽수가 없으면 앞머리의 빈자리를 가리킵니다. */
export function quotePages(value: string) {
  return [...value.matchAll(/(?:^>[^\n]*(?:\n|$))+/gm)].map(m => {
    const [head, mark, page] = m[0].match(/^> ?(\*\*(\d[\dp~\-,]*)\*\*)?/)!;
    const end = m.index + head.length;
    const piece: Piece = { start: end - (mark?.length ?? 0), end, text: (page ?? '').replace(/p$/, ''), page: true };
    return { piece, from: m.index, to: m.index + m[0].length };
  });
}

function pageMark(text: string) {
  const page = text.replace(/\s|^\s*p\.?|(?:p|쪽|페이지)\s*$/gi, '').replace(/[~–]/g, '-');
  if (!page) return '';
  if (!/^\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/.test(page)) throw Error('쪽수는 71 또는 71-72처럼 숫자로 적어 주세요.');
  return '**' + page + 'p**';
}

/** 문장을 모두 지운 인용문은 쪽수만 남지 않게 함께 걷어 냅니다. */
export const dropEmptyQuotes = (value: string) =>
  value.replace(/^> ?\*\*\d[\dp~\-,]*\*\*[ \t]*(?:\r?\n>[ \t]*)*(?:\r?\n(?!>)(?:[ \t]*\r?\n)*|$(?![\r\n]))/gm, '').trimEnd();

/** 표시를 새로 입힐 수 있는 자리인지. 이미 표시 안에 든 조각에는 겹쳐 긋지 않습니다. */
export const canMark = (piece: Piece) => !piece.page && !contexts.get(piece)?.wrappers.some(w => w.mark);

/** 바뀐 조각만 원문에 끼울 문자열로 바꿉니다. 양옆에 붙은 강조나 링크의 경계 공백도 유지합니다. */
export function replacePiece(piece: Piece, next: string): string {
  const ctx = contexts.get(piece);
  if (ctx && next === piece.text) return ctx.raw;
  const before = /^\s/.test(next) ? '' : piece.text.match(/^[ \t]+/)?.[0] ?? '';
  const after = /\s$/.test(next) ? '' : piece.text.match(/[ \t]+$/)?.[0] ?? '';
  const newline = ctx?.inline ? '<br>' : '\n' + (ctx?.prefix ?? '');
  return before + next.split(/\r\n?|\n/).map(line => inkMarkdown(line, !!ctx?.inline)).join(newline) + after;
}

type Edit = { start: number; end: number; text: string };

// 지운 줄 양옆의 개행만 정리합니다. 다른 문단의 빈 줄이나 코드의 들여쓰기는 유지합니다.
function removeText(before: string, removed: string, after: string) {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const prefix = /^[ \t]*(?:>[ \t]*)*(?:(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?|#{1,6}[ \t]+)?$/.test(line);
  const tail = after.match(/^[ \t]*(?:\\?\r?\n|$)/);
  if (prefix && tail) {
    let left = before.slice(0, before.length - line.length);
    let right = after.slice(tail[0].length);
    if (line.includes('>')) {
      if (!/^[ \t]*>/.test(right)) left = left.replace(/(^|\n)(?:[ \t]*>[ \t]*\r?\n)+$/, '$1');
      if (!/(^|\n)[ \t]*>[^\n]*\n$/.test(left)) right = right.replace(/^(?:[ \t]*>[ \t]*\r?\n)+/, '');
    }
    if (!right.trim()) return left.replace(/\\\r?\n$/, '').trimEnd();
    if (!left) return right.replace(/^(?:[ \t]*\r?\n)+/, '');
    return left + (/\n[ \t]*\r?\n$/.test(left) ? right.replace(/^(?:[ \t]*\r?\n)+/, '') : right);
  }
  if (prefix || /[ \t]$/.test(before)) return before + after.replace(/^[ \t]+/, '');
  if (tail) return before.replace(/[ \t]+$/, '') + after;
  // 두 서식 사이의 일반 문장을 지워도 앞뒤 단어를 붙이지 않습니다.
  const gap = /^[ \t]|[ \t]$/.test(removed) && !/^[ \t]/.test(after) ? ' ' : '';
  return before + gap + after;
}

export function editMarkdown(value: string, all: { piece: Piece; text: string }[]) {
  // 쪽수부터 바꾸고, 뒤에 오는 문장의 위치를 길이가 달라진 만큼 옮깁니다.
  const pages = all.filter(e => e.piece.page).map(({ piece, text }) => {
    const mark = pageMark(text);
    // 새로 적으면 문장과 한 칸 띄우고, 지우면 띄웠던 칸도 없앱니다.
    return piece.text ? { start: piece.start - (mark ? 0 : 1), end: piece.end, text: mark } : { ...piece, text: mark && mark + ' ' };
  });
  const edits = all.filter(e => !e.piece.page);
  const at = (n: number) => pages.reduce((sum, p) => p.end <= n ? sum + p.text.length - (p.end - p.start) : sum, n);
  for (const p of [...pages].sort((a, b) => b.start - a.start)) value = value.slice(0, p.start) + p.text + value.slice(p.end);
  const wrappers = new Set<Wrapper>();
  let changes: Edit[] = edits.map(({ piece, text }) => {
    if (!text.trim()) for (const w of contexts.get(piece)?.wrappers ?? []) wrappers.add(w);
    return { start: at(piece.start), end: at(piece.end), text: text.trim() ? replacePiece(piece, text) : '' };
  });
  // 중첩된 표시를 안쪽부터 확인합니다. 글 사이의 사진, 코드 등은 편집 범위에 들어가지 않습니다.
  for (const w of [...wrappers].map(w => ({ start: at(w.start), end: at(w.end), from: at(w.from), to: at(w.to) })).sort((a, b) => b.start - a.start)) {
    const inside = changes.filter(e => e.start >= w.from && e.end <= w.to).sort((a, b) => b.start - a.start);
    let content = value.slice(w.from, w.to);
    for (const e of inside) content = content.slice(0, e.start - w.from) + e.text + content.slice(e.end - w.from);
    changes = changes.filter(e => !inside.includes(e));
    if (!content.trim()) changes.push({ start: w.start, end: w.end, text: '' });
    else changes.push({ start: w.from, end: w.to, text: content.trim() });
  }
  // 뒤에서부터 바꿔야 아직 편집하지 않은 문구의 원래 위치가 유지됩니다.
  for (const { start, end, text } of changes.sort((a, b) => b.start - a.start)) {
    const before = value.slice(0, start);
    const after = value.slice(end);
    value = text ? before + text + after : removeText(before, value.slice(start, end), after);
  }
  return value;
}
