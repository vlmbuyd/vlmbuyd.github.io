/**
 * 블로그 마크다운과 편집기 문서(Tiptap JSON)를 서로 바꿉니다.
 *
 * 읽을 때는 블로그 렌더러와 같은 marked 규칙(손 밑줄, 손 동그라미, 한국어 옆 굵게)으로 자르고,
 * 쓸 때는 다시 읽었을 때 같은 HTML이 나오도록 필요한 곳만 \ 로 막습니다.
 * 편집기가 모르는 HTML 덩어리는 손대지 않고 원문 그대로 들고 다닙니다.
 */
import { withoutGuides } from './templates';
import { Marked, type Token, type Tokens } from 'marked';
import type { JSONContent } from '@tiptap/core';
import { blogInlineExtensions } from '@/lib/markdown-inline';
import { untangle } from '@/lib/inlineMarks';
import { photoComment, readPhotoComment } from '@/lib/photoLayout';
import { lookMark, readPageLinks, type PageLook } from '@/lib/pageLinks';
import { calloutMarker, foldBlocks, foldMarker, INDENT_CLOSE, INDENT_OPEN, legacyTag, quoteColor, readCallout, readQuote } from '@/lib/writingBoxes';

type MarkJSON = { type: string; attrs?: Record<string, unknown> };

let lexer: Marked | undefined;
function lex(md: string) {
  if (!lexer) {
    lexer = new Marked({ gfm: true });
    lexer.use(blogInlineExtensions());
  }
  return lexer.lexer(md);
}

/* ───────────────────────── 글자 엔티티 ───────────────────────── */

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', hellip: '…', middot: '·', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', copy: '©', reg: '®', trade: '™', times: '×', divide: '÷',
  larr: '←', rarr: '→', uarr: '↑', darr: '↓', harr: '↔', bull: '•', laquo: '«', raquo: '»', ensp: '\u2002',
  emsp: '\u2003', thinsp: '\u2009', zwj: '\u200d', zwnj: '\u200c', shy: '\u00ad', deg: '°', plusmn: '±', check: '✓',
};

export function decodeEntities(s: string) {
  if (!s.includes('&')) return s;
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z][a-z0-9]*);/gi, (all, name: string) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : all;
    }
    return NAMED[name] ?? NAMED[name.toLowerCase()] ?? all;
  });
}

/* ───────────────────────── 마크다운 → 문서 ───────────────────────── */

function pushText(out: JSONContent[], text: string, marks: MarkJSON[]) {
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (i > 0) out.push({ type: 'softBreak' });
    if (line) out.push(marks.length ? { type: 'text', text: line, marks: [...marks] } : { type: 'text', text: line });
  });
}

function withMarks(node: JSONContent, marks: MarkJSON[]): JSONContent {
  return marks.length ? { ...node, marks: [...marks] } : node;
}

function inline(tokens: Token[] | undefined, marks: MarkJSON[] = []): JSONContent[] {
  const out: JSONContent[] = [];
  for (const t of tokens ?? []) {
    switch (t.type) {
      case 'text':
        if ('tokens' in t && t.tokens?.length) out.push(...inline(t.tokens, marks));
        else pushText(out, decodeEntities(t.text), marks);
        break;
      case 'escape':
        pushText(out, t.text, marks);
        break;
      case 'strong':
      case 'cjkStrong':
        out.push(...inline(t.tokens, [...marks, { type: 'bold' }]));
        break;
      case 'em':
        out.push(...inline(t.tokens, [...marks, { type: 'italic' }]));
        break;
      case 'del':
        out.push(...inline(t.tokens, [...marks, { type: 'strike' }]));
        break;
      case 'handUnder':
        out.push(...inline(t.tokens, [...marks, { type: 'handUnder' }]));
        break;
      case 'handCircle':
        out.push(...inline(t.tokens, [...marks, { type: 'handCircle' }]));
        break;
      case 'handBracket':
        out.push(...inline(t.tokens, [...marks, { type: 'handBracket' }]));
        break;
      case 'handShade':
        out.push(...inline(t.tokens, [...marks, { type: 'handShade' }]));
        break;
      case 'codespan':
        if (t.text) out.push({ type: 'text', text: t.text, marks: [...marks, { type: 'code' }] });
        break;
      case 'link': {
        const l = t as Tokens.Link;
        out.push(...inline(l.tokens, [...marks, { type: 'link', attrs: { href: l.href, title: l.title ?? null } }]));
        break;
      }
      case 'image': {
        const img = t as Tokens.Image;
        out.push(withMarks({ type: 'image', attrs: { src: img.href, alt: decodeEntities(img.text), title: img.title ?? null } }, marks));
        break;
      }
      case 'br':
        out.push({ type: 'hardBreak' });
        break;
      case 'html': {
        const before = out.at(-1);
        const photo = before?.type === 'image' && readPhotoComment(t.text);
        if (before && photo) before.attrs = { ...before.attrs, photo };
        else out.push(withMarks({ type: 'inlineHtml', attrs: { html: t.text } }, marks));
        break;
      }
      default:
        if ('raw' in t && t.raw) pushText(out, t.raw, marks);
    }
  }
  return out;
}

function paragraph(tokens: Token[] | undefined): JSONContent {
  const content = inline(tokens);
  return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
}

function blocks(tokens: Token[]): JSONContent[] {
  const out: JSONContent[] = [];
  for (const t of tokens) {
    switch (t.type) {
      case 'space':
      case 'def':
        break;
      case 'paragraph':
      case 'text': {
        const cards = 'tokens' in t ? readPageLinks(t.tokens) : null;
        if (cards) out.push(...cards.map((attrs) => ({ type: 'pageLink', attrs: { ...attrs, title: decodeEntities(attrs.title) } })));
        else out.push(paragraph('tokens' in t && t.tokens ? t.tokens : [{ type: 'text', raw: t.raw, text: t.text } as Token]));
        break;
      }
      case 'heading': {
        const content = inline(t.tokens);
        out.push({ type: 'heading', attrs: { level: t.depth }, ...(content.length ? { content } : {}) });
        break;
      }
      case 'code':
        out.push({ type: 'codeBlock', attrs: { language: t.lang || null }, ...(t.text ? { content: [{ type: 'text', text: t.text }] } : {}) });
        break;
      case 'hr':
        out.push({ type: 'horizontalRule' });
        break;
      case 'blockquote': {
        const quote = readCallout(t.tokens ?? []) ?? readQuote(t.tokens ?? []);
        const inner = blocks(quote.blocks);
        const content = inner.length ? inner : [{ type: 'paragraph' }];
        out.push('attrs' in quote ? { type: 'questionCallout', attrs: quote.attrs, content } : { type: 'blockquote', attrs: { color: quote.color }, content });
        break;
      }
      case 'list': {
        const l = t as Tokens.List;
        out.push({
          type: l.ordered ? 'orderedList' : 'bulletList',
          attrs: l.ordered ? { start: typeof l.start === 'number' ? l.start : 1, tight: !l.loose } : { tight: !l.loose },
          content: l.items.map((item) => {
            const inner = blocks(item.tokens);
            if (inner[0]?.type !== 'paragraph') inner.unshift({ type: 'paragraph' });
            return { type: 'listItem', attrs: { checked: item.task ? !!item.checked : null }, content: inner };
          }),
        });
        break;
      }
      case 'table': {
        const tb = t as Tokens.Table;
        const row = (cells: Tokens.TableCell[], header: boolean): JSONContent => ({
          type: 'tableRow',
          content: cells.map((c) => ({ type: header ? 'tableHeader' : 'tableCell', content: [paragraph(c.tokens)] })),
        });
        out.push({ type: 'table', attrs: { align: tb.align }, content: [row(tb.header, true), ...tb.rows.map((r) => row(r, false))] });
        break;
      }
      case 'html': {
        const raw = t.text.replace(/\n+$/, '');
        if (raw) out.push({ type: 'rawBlock', content: [{ type: 'text', text: raw }] });
        break;
      }
      default: {
        const raw = ('raw' in t ? String(t.raw) : '').replace(/\n+$/, '');
        if (raw) out.push({ type: 'rawBlock', content: [{ type: 'text', text: raw }] });
      }
    }
  }
  return out;
}

// marked는 줄바꿈 태그가 줄을 혼자 차지하면 HTML 블록, 글 사이에 있으면 인라인 HTML로 읽습니다.
// 다른 태그나 속성이 섞인 HTML과 코드 예시는 원문을 그대로 둡니다.
const BR = /<br\s*\/?>/gi;
function htmlSource(node: JSONContent) {
  if (node.type === 'rawBlock') return node.content?.map((n) => n.text).join('') ?? '';
  return node.type === 'inlineHtml' ? String(node.attrs?.html ?? '') : '';
}

function formattingSpace(node?: JSONContent) {
  return node?.type === 'softBreak' || (node?.type === 'text' && !node.marks?.length && /^[ \t]+$/.test(node.text ?? ''));
}

/** 옛 글의 단독 이미지 태그만 편집 대상으로 삼고, 수정하지 않은 태그는 그대로 돌려줍니다. */
function originalImage(raw: string) {
  if (!/^<img(?:\s+(?:src|alt|title|width|height)\s*=\s*(?:"[^"<>]*"|'[^'<>]*'))+\s*\/?>$/i.test(raw.trim())) return null;
  const attrs: Record<string, string> = {};
  for (const [, name, , value] of raw.matchAll(/(\w+)\s*=\s*(["'])(.*?)\2/g)) {
    if (name.toLowerCase() in attrs) return null;
    attrs[name.toLowerCase()] = decodeEntities(value);
  }
  if (!attrs.src || /[\u0000-\u0020]/.test(attrs.src) || (/^[^/?#]*:/.test(attrs.src) && !/^https?:\/\//i.test(attrs.src))) return null;
  const width = /^(\d{1,5})\s*(?:px)?$/i.exec(attrs.width)?.[1];
  return { src: attrs.src, alt: attrs.alt ?? '', title: attrs.title ?? null, width: width ? Number(width) : null, originalHtml: raw };
}

function unchangedImageTag(node: JSONContent) {
  const attrs = node.attrs;
  if (typeof attrs?.originalHtml !== 'string' || photoComment(attrs.photo)) return null;
  const original = originalImage(attrs.originalHtml);
  return original && original.src === attrs.src && original.alt === attrs.alt && original.title === attrs.title
    ? original.originalHtml : null;
}

function imageFromHtml(node: JSONContent, raw: string): JSONContent | null {
  if (!/^\s*<img\b/i.test(raw)) return null;
  const photos: JSONContent[] = [];
  for (const line of raw.split('\n')) {
    const attrs = originalImage(line);
    if (!attrs) return null;
    if (photos.length) photos.push({ type: 'softBreak' });
    photos.push({ type: 'image', attrs, ...(node.marks ? { marks: node.marks } : {}) });
  }
  return node.type === 'rawBlock' ? { type: 'paragraph', content: photos } : photos.length === 1 ? photos[0] : null;
}

// 예전 글에는 본문 바로 다음 줄에 사진 여러 장이 이어지기도 합니다.
// 편집할 때만 사진을 한 행으로 분리하고, 저장할 때 원래 개행을 복원합니다.
function separatePhotoRow(paragraph: JSONContent) {
  const items = paragraph.content;
  if (paragraph.type !== 'paragraph' || !items || items.at(-1)?.type !== 'image') return [paragraph];
  let first = items.length - 1;
  while (first >= 2 && formattingSpace(items[first - 1]) && items[first - 2].type === 'image') first -= 2;
  if (first === items.length - 1 || items[first - 1]?.type !== 'softBreak' || items[first - 2]?.type !== 'text') return [paragraph];
  const photo = items[first];
  return [
    { ...paragraph, content: items.slice(0, first - 1) },
    { type: 'paragraph', content: [{ ...photo, attrs: { ...photo.attrs, afterText: true } }, ...items.slice(first + 1)] },
  ];
}

function heading2(node: JSONContent) {
  if (node.type !== 'heading' || node.attrs?.level !== 2) return;
  const first = node.content?.[0];
  return node.content?.length === 1 && !first?.marks?.length ? first?.text ?? '' : '';
}

/* 토글의 제목은 본문과 같은 한 줄입니다. 예전 임시 저장본은 제목을 속성으로 들고 있어서 열 때 옮깁니다. */
const titleLine = (title: unknown): JSONContent => ({ type: 'accordionTitle', ...(title ? { content: [{ type: 'text', text: String(title) }] } : {}) });
const hasTitle = (node: JSONContent) => node.content?.[0]?.type === 'accordionTitle';
export const toggleTitle = (node: JSONContent) => (hasTitle(node) ? node.content![0].content?.map((t) => t.text ?? '').join('') ?? '' : String(node.attrs?.title ?? ''));
const toggleBody = (node: JSONContent) => (hasTitle(node) ? node.content!.slice(1) : node.content ?? []);
function toggle({ title, ...attrs }: Record<string, unknown>, inner: JSONContent[]): JSONContent {
  return { type: 'accordion', attrs, content: [titleLine(title), ...(inner.length ? inner : [{ type: 'paragraph' }])] };
}

const titled = (node: JSONContent) => (node.type === 'accordion' && !hasTitle(node) ? toggle(node.attrs ?? {}, node.content ?? []) : node);

/** 원문과 예전 임시 저장본 모두 사진, 줄바꿈, 접힌 절을 편집 가능한 블록으로 복원합니다. */
export function restoreEditorDoc(node: JSONContent): JSONContent {
  if (!node.content || node.type === 'rawBlock' || node.type === 'codeBlock') return node;
  const content: JSONContent[] = [];
  let afterBreak = false;
  for (const child of node.content) {
    // 태그 앞뒤의 마크다운 개행은 별도의 줄이나 들여쓰기를 만들지 않습니다.
    if (afterBreak && formattingSpace(child)) continue;
    const html = htmlSource(child);
    const count = html && !html.replace(BR, '').trim() ? html.match(BR)?.length ?? 0 : 0;
    afterBreak = count > 0 && child.type === 'inlineHtml';
    if (!count) {
      content.push(imageFromHtml(child, html) ?? restoreEditorDoc(child));
    } else if (child.type === 'rawBlock' && node.type !== 'listItem') {
      for (let i = 0; i < count; i++) content.push({ type: 'paragraph' });
    } else {
      while (formattingSpace(content.at(-1))) content.pop();
      const breaks = Array.from({ length: count }, () => ({ type: 'hardBreak' }));
      if (child.type === 'rawBlock') content.push({ type: 'paragraph', content: breaks });
      else content.push(...breaks);
    }
  }
  if (node.type === 'doc' || content.some((item) => item.type === 'rawBlock')) {
    const grouped = foldBlocks(
      node.type === 'doc' ? content.flatMap(separatePhotoRow) : content,
      (item) => item.type === 'rawBlock' ? htmlSource(item) : '',
      node.type === 'doc' ? heading2 : undefined,
      toggle,
      (inner) => ({ type: 'indent', content: inner }),
    );
    return titled({ ...node, content: grouped });
  }
  return titled({ ...node, content });
}

export function markdownToDoc(md: string): JSONContent {
  const content = blocks(lex(md.replace(/\r\n?/g, '\n')));
  return restoreEditorDoc({ type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] });
}

/** 붙여 넣은 글이 마크다운처럼 보이는지 대강 봅니다. */
export function looksLikeMarkdown(text: string) {
  if (/(?:\\| {2,})\r?\n|<br\s*\/?>|^<!--(?:fold:|indent-->)/im.test(text)) return true;
  return /^(#{1,6}\s|>\s|[-*+]\s|\d+[.)]\s|```|\|.*\|\s*$)|\*\*[^*\n]+\*\*|==[^=\n]+==|\[[^\]\n]+\]\([^)\s]+\)|!\[[^\]\n]*\]\(/m.test(text);
}

/* ───────────────────────── 문서 → 마크다운 ───────────────────────── */

const ORDER = ['link', 'bold', 'italic', 'strike', 'handShade', 'handUnder', 'handCircle', 'handBracket'];
const DELIMITER = new Set(['handShade', 'handUnder', 'handCircle', 'handBracket', 'bold', 'italic', 'strike']);

function sameMark(a: MarkJSON, b: MarkJSON) {
  if (a.type !== b.type) return false;
  if (a.type !== 'link') return true;
  return a.attrs?.href === b.attrs?.href && (a.attrs?.title ?? null) === (b.attrs?.title ?? null);
}
const marksOf = (n: JSONContent) => ((n.marks ?? []) as MarkJSON[]).filter((m) => m.type === 'code' || ORDER.includes(m.type));
const sameMarks = (a: MarkJSON[], b: MarkJSON[]) => a.length === b.length && a.every((m) => b.some((x) => sameMark(m, x)));

/**
 * 같은 표시가 붙은 글자를 하나로 합치고, 굵게 같은 표시의 양 끝 띄어쓰기는 표시 바깥으로 뺍니다.
 * 옆 글자에도 같은 표시가 이어지면 띄어쓰기를 그대로 둡니다.
 */
function normalize(nodes: JSONContent[]) {
  const merged: JSONContent[] = [];
  for (const n of nodes) {
    if (n.type === 'text' && !n.text) continue;
    const last = merged[merged.length - 1];
    if (n.type === 'text' && last?.type === 'text' && sameMarks(marksOf(last), marksOf(n))) last.text = (last.text ?? '') + (n.text ?? '');
    else merged.push(n.type === 'text' ? { ...n, marks: marksOf(n) } : n);
  }
  // 별표가 글자로 새지 않게, 어긋나게 겹친 굵게와 기울임을 풀고 마침표 하나만 기울인 자리는 걷습니다.
  const inked = merged.filter((n) => n.type !== 'softBreak' && n.type !== 'hardBreak');
  const wears = (n: JSONContent, type: string) => n.type === 'text' && marksOf(n).some((m) => m.type === type);
  const stars = inked.map((n) => (wears(n, 'bold') ? 1 : 0) | (wears(n, 'italic') ? 2 : 0));
  untangle(stars).forEach((on, i, now) => {
    const alone = on & 2 && !(now[i - 1] & 2) && !(now[i + 1] & 2) && !/[\p{L}\p{N}]/u.test(inked[i].text ?? '');
    if (on !== stars[i] || alone) inked[i].marks = marksOf(inked[i]).filter((m) => m.type !== 'italic');
  });
  const has = (n: JSONContent | undefined, m: MarkJSON) => !!n && marksOf(n).some((x) => sameMark(x, m));
  const out: JSONContent[] = [];
  merged.forEach((n, i) => {
    const marks = n.type === 'text' ? marksOf(n) : [];
    if (n.type !== 'text' || marks.some((m) => m.type === 'code') || !marks.some((m) => DELIMITER.has(m.type))) {
      out.push(n);
      return;
    }
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(n.text ?? '')!;
    const isBreak = (x?: JSONContent) => x?.type === 'softBreak' || x?.type === 'hardBreak';
    let p = i - 1;
    while (isBreak(merged[p])) p--;
    let q = i + 1;
    while (isBreak(merged[q])) q++;
    const prev = merged[p];
    const next = merged[q];
    const keepBefore = marks.filter((x) => !DELIMITER.has(x.type) || has(prev, x));
    const keepAfter = marks.filter((x) => !DELIMITER.has(x.type) || has(next, x));
    if (m[1]) out.push({ type: 'text', text: m[1], marks: keepBefore });
    if (m[2]) out.push({ type: 'text', text: m[2], marks });
    else if (!m[1] && !m[3]) return;
    if (m[3]) out.push({ type: 'text', text: m[3], marks: keepAfter });
  });
  return out;
}

type InlineOpts = { table?: boolean; heading?: boolean };

function escapeText(s: string, lineStart: boolean, opts: InlineOpts) {
  let out = s
    .replace(/\\/g, '\\\\')
    .replace(/[*_`~[\]]/g, '\\$&')
    .replace(/<(?=[A-Za-z/!?])/g, '\\<')
    .replace(/&(?=#?[A-Za-z0-9]+;)/g, '&amp;')
    .replace(/=/g, (eq, i: number, str: string) => (str[i - 1] === '=' || str[i + 1] === '=' ? '\\=' : eq))
    .replace(/\((?=\()/g, '\\(')
    .replace(/<(?=<)/g, '\\<')
    .replace(/\{(?=\{)/g, '\\{');
  if (opts.table) out = out.replace(/\|/g, '\\|');
  if (lineStart) {
    out = out
      .replace(/^[ \t]+/, '')
      .replace(/^([#>+\-=])/, '\\$1')
      .replace(/^(\d+)([.)])/, '$1\\$2');
  }
  return out;
}

function codeSpan(text: string, opts: InlineOpts) {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((r) => r.length));
  const fence = '`'.repeat(longest + 1);
  const pad = text.startsWith('`') || text.endsWith('`') || (text.startsWith(' ') && text.endsWith(' ') && text.trim() !== '');
  let body = pad ? ` ${text} ` : text;
  if (opts.table) body = body.replace(/\|/g, '\\|');
  return fence + body + fence;
}

function destination(href: string, title: unknown) {
  const dest = /[\s()<>]/.test(href) ? `<${href.replace(/[<>]/g, encodeURIComponent)}>` : href;
  return title ? `${dest} "${String(title).replace(/[\\"]/g, '\\$&')}"` : dest;
}

function open(m: MarkJSON) {
  switch (m.type) {
    case 'bold':
      return '**';
    case 'italic':
      return '*';
    case 'strike':
      return '~~';
    case 'handUnder':
      return '==';
    case 'handCircle':
      return '((';
    case 'handBracket':
      return '<<';
    case 'handShade':
      return '{{';
    case 'link':
      return '[';
  }
  return '';
}
function close(m: MarkJSON) {
  switch (m.type) {
    case 'handCircle':
      return '))';
    case 'handBracket':
      return '>>';
    case 'handShade':
      return '}}';
    case 'link':
      return `](${destination(String(m.attrs?.href ?? ''), m.attrs?.title)})`;
  }
  return open(m);
}

export function inlineToMarkdown(nodes: JSONContent[] | undefined, opts: InlineOpts = {}) {
  const list = normalize(nodes ?? []);
  while (list.at(-1)?.type === 'softBreak') list.pop();
  let out = '';
  let lineStart = true;
  const active: MarkJSON[] = [];
  // 표시의 안쪽 끝에 빈칸이 있으면 기호가 글자로 새므로, 닫을 때 빈칸을 밖으로 뺍니다.
  const shut = () => {
    const m = active.pop()!;
    const gap = DELIMITER.has(m.type) ? /[ \t]*$/.exec(out)![0] : '';
    out = out.slice(0, out.length - gap.length) + close(m) + gap;
  };
  const outer = (n: JSONContent | undefined) => (n && n.type !== 'softBreak' && n.type !== 'hardBreak' ? marksOf(n).filter((m) => m.type !== 'code') : []);
  list.forEach((node, i) => {
    // 줄바꿈은 앞뒤에 함께 걸린 표시 안에 그대로 둡니다. 줄 끝에서 표시를 닫으면 다음 줄에서 다시 열 수 없습니다.
    const isBreak = node.type === 'softBreak' || node.type === 'hardBreak';
    const blank = node.type === 'text' && !node.text?.trim();
    const marks = isBreak ? outer(list[i - 1]).filter((m) => outer(list[i + 1]).some((x) => sameMark(x, m))) : outer(node);
    let keep = 0;
    while (keep < active.length && marks.some((m) => sameMark(m, active[keep]))) keep++;
    while (active.length > keep) shut();
    // 빈칸만 있는 자리에는 표시를 새로 열지 않습니다.
    const opening = marks.filter((m) => !(blank && DELIMITER.has(m.type)) && !active.some((a) => sameMark(a, m))).sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
    // 굵게보다 기울임이 더 길게 이어지면 기울임을 바깥에 둡니다.
    const [bold, italic] = ['bold', 'italic'].map((type) => opening.findIndex((m) => m.type === type));
    if (bold >= 0 && italic > bold) {
      const after = list.slice(i + 1).find((n) => n.type !== 'softBreak' && n.type !== 'hardBreak' && !(['bold', 'italic'].every((type) => marksOf(n).some((m) => m.type === type))));
      if (after && marksOf(after).some((m) => m.type === 'italic')) opening.splice(bold, 0, ...opening.splice(italic, 1));
    }
    let text = node.text ?? '';
    if (!blank && opening.some((m) => DELIMITER.has(m.type)) && !marksOf(node).some((m) => m.type === 'code')) {
      const gap = /^[ \t]*/.exec(text)![0];
      if (!lineStart) out += gap;
      text = text.slice(gap.length);
    }
    for (const m of opening) {
      out += open(m);
      active.push(m);
      lineStart = false;
    }
    switch (node.type) {
      case 'text': {
        const isCode = marksOf(node).some((m) => m.type === 'code');
        out += isCode ? codeSpan(text, opts) : escapeText(text, lineStart, opts);
        lineStart = false;
        break;
      }
      case 'softBreak': {
        out = out.replace(/[ \t]+$/, '');
        // 첫 줄에 HTML 사진이 단독으로 오면 뒤쪽 마크다운 사진까지 HTML 블록으로 읽힙니다.
        const mixedPhotos = i === 1 && /^\s*<img\s/i.test(out) &&
          list.some((n) => n.type === 'image' && !unchangedImageTag(n));
        // 빈 줄이 되면 문단이 끊기므로 줄바꿈을 겹쳐 쓰지 않습니다.
        if (opts.table || mixedPhotos) out += ' ';
        else if (out && !out.endsWith('\n')) out += '\n';
        lineStart = !opts.table;
        break;
      }
      case 'hardBreak':
        // 제목과 표는 한 줄이어야 하고, 문단 맨 끝의 역슬래시는 글자로 보입니다.
        lineStart = !opts.table && !opts.heading && i < list.length - 1;
        out += lineStart ? '\\\n' : '<br>';
        break;
      case 'image': {
        const a = node.attrs ?? {};
        const original = unchangedImageTag(node);
        if (original) {
          out += original;
          lineStart = false;
          break;
        }
        const alt = String(a.alt ?? '').replace(/&(?=#?[a-z0-9]+;)/gi, '&amp;').replace(/\\/g, '&#92;').replace(/[\[\]]/g, '\\$&');
        out += `![${alt}](${destination(String(a.src ?? ''), a.title)})` + photoComment(a.photo);
        lineStart = false;
        break;
      }
      case 'inlineHtml': {
        const html = String(node.attrs?.html ?? '');
        out += opts.table ? html.replace(/\|/g, '\\|') : html;
        lineStart = false;
        break;
      }
      default:
        if (node.text) out += escapeText(node.text, lineStart, opts);
    }
  });
  while (active.length) shut();
  return out.replace(/[ \t]+$/, '');
}

const indent = (text: string, pad: string) => text.replace(/\n(?!\n|$)/g, '\n' + pad);

const onlyPhotos = (md = '') => /^(?:!\[[^\]\n]*\]\([^)\n]*\)(?:<!--photo:[^>]*-->)?\s*)+$/.test(md);

function list(node: JSONContent, marker: string) {
  // 목록 안의 인용은 다음 문단도 자신의 일부로 읽습니다. 상자가 있으면 블록 사이를 한 줄씩 띄웁니다.
  const hasBox = node.content?.some(item => item.content?.some((child, i, siblings) =>
    child.type === 'questionCallout' || child.type === 'accordion' || child.type === 'indent' ||
    (child.type === 'blockquote' && i < siblings.length - 1)));
  const tight = node.attrs?.tight !== false && !hasBox;
  const ordered = node.type === 'orderedList';
  const start = Number(node.attrs?.start ?? 1);
  const items = (node.content ?? []).map((item, i) => {
    const head = ordered ? `${start + i}${marker}` : marker;
    const check = item.attrs?.checked == null ? '' : item.attrs.checked ? '[x] ' : '[ ] ';
    const parts = (item.content ?? []).map((c) => block(c)).filter((x): x is string => x !== null);
    const firstEmpty = item.content?.[0]?.type === 'paragraph' && block(item.content[0]) === null;
    // 줄을 나눠 놓은 사진은 빈 줄로 띄웁니다. 붙여 적으면 글 화면에서 한 줄에 나란히 놓입니다.
    const body = !parts.length ? '' : parts.reduce((all, part, k) => all + (tight && !(onlyPhotos(parts[k - 1]) && onlyPhotos(part)) ? '\n' : '\n\n') + part);
    const pad = ' '.repeat(head.length + 1);
    if (!body) return head + (check ? ' ' + check.trimEnd() : '');
    if (firstEmpty && !check) return head + '\n' + pad + indent(body, pad);
    return `${head} ${check}${indent(body, pad)}`;
  });
  return items.join(tight ? '\n' : '\n\n');
}

const pageLink = ({ attrs }: JSONContent, opts?: InlineOpts) =>
  inlineToMarkdown([{ type: 'text', text: String(attrs?.title || attrs?.href), marks: [{ type: 'link', attrs: { href: attrs?.href } }] }], opts);

// 마크다운 표의 한 칸에는 블록을 넣을 수 없어 붙여 넣은 접기와 콜아웃은 제목과 본문을 차례로 남깁니다.
function tableBlock(node: JSONContent): string {
  if (['accordion', 'questionCallout', 'blockquote', 'bulletList', 'orderedList', 'listItem', 'indent'].includes(node.type ?? '')) {
    const labels = node.type === 'accordion' ? [toggleTitle(node), node.attrs?.tag] : [node.attrs?.label];
    const title = labels.filter(Boolean).map(s => escapeText(String(s).replace(/\r?\n/g, ' '), false, { table: true }));
    return [...title, ...(node.type === 'accordion' ? toggleBody(node) : node.content ?? []).map(tableBlock)].filter(Boolean).join('<br>');
  }
  if (node.type === 'pageLink') return pageLink(node, { table: true });
  return inlineToMarkdown(node.content, { table: true }).replace(/\r?\n/g, '<br>');
}

function table(node: JSONContent) {
  const rows = node.content ?? [];
  if (!rows.length) return null;
  const cell = (c: JSONContent) =>
    (c.content ?? [])
      .map(tableBlock)
      .filter(Boolean)
      .join('<br>') || ' ';
  const cols = Math.max(...rows.map((r) => r.content?.length ?? 0));
  const line = (r: JSONContent) => {
    const cells = (r.content ?? []).map(cell);
    while (cells.length < cols) cells.push(' ');
    return `| ${cells.join(' | ')} |`;
  };
  const align = (node.attrs?.align as (string | null)[] | undefined) ?? [];
  const sep = Array.from({ length: cols }, (_, i) => {
    const a = align[i];
    return a === 'left' ? ':---' : a === 'right' ? '---:' : a === 'center' ? ':---:' : '---';
  });
  return [line(rows[0]), `| ${sep.join(' | ')} |`, ...rows.slice(1).map(line)].join('\n');
}

function legacyFold(node: JSONContent) {
  const attrs = node.attrs;
  return node.type === 'accordion' && attrs?.legacy && !attrs.color &&
    legacyTag(toggleTitle(node)) === (attrs.tag ?? '') &&
    !node.content?.some((item) => heading2(item) !== undefined);
}

function block(node: JSONContent, marker?: string, topLevel = false, next?: JSONContent): string | null {
  switch (node.type) {
    case 'paragraph': {
      const text = inlineToMarkdown(node.content);
      return text.trim() ? text : null;
    }
    case 'heading': {
      const text = inlineToMarkdown(node.content, { heading: true }).replace(/\n/g, ' ');
      return text.trim() ? `${'#'.repeat(Number(node.attrs?.level ?? 2))} ${text}` : null;
    }
    case 'codeBlock': {
      const text = (node.content ?? []).map((t) => t.text ?? '').join('');
      const longest = Math.max(2, ...(text.match(/`{3,}/g) ?? []).map((r) => r.length));
      const fence = '`'.repeat(longest + 1);
      return `${fence}${node.attrs?.language ?? ''}\n${text}${text ? '\n' : ''}${fence}`;
    }
    case 'horizontalRule':
      return '---';
    case 'accordion': {
      const inner = children(toggleBody(node));
      const title = toggleTitle(node);
      let open = foldMarker({ ...node.attrs, title });
      let close = '<!--/fold-->';
      if (topLevel && legacyFold(node)) {
        // 예전 절을 옮겨서 뒤에 본문이 오면 그 문단까지 함께 접히지 않게 경계를 남깁니다.
        const { marker } = node.attrs!;
        open = '## ' + title;
        const needsEnd = next && !heading2(next)?.trim() && !legacyFold(next);
        close = marker || needsEnd ? `<!-- /${title} -->` : '';
      }
      return [open, inner, close].filter(Boolean).join('\n\n');
    }
    case 'indent': {
      const inner = children(node.content);
      return inner ? [INDENT_OPEN, inner, INDENT_CLOSE].join('\n\n') : null;
    }
    case 'blockquote':
    case 'questionCallout': {
      const inner = children(node.content);
      const quoted = inner ? inner.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n') : '';
      if (node.type === 'questionCallout') {
        const mark = '> ' + calloutMarker(node.attrs);
        // 첫 블록이 가로선이나 빈 문단이면 이름표와 한 문단으로 읽히지 않게 분리합니다.
        const first = node.content?.[0];
        const gap = first?.type === 'horizontalRule' || (first?.type === 'paragraph' && !first.content?.length) ? '>\n' : '';
        return quoted ? `${mark}\n${gap}${quoted}` : mark;
      }
      const color = quoteColor(node.attrs?.color);
      if (color) return `> <!--quote:${color}-->` + (quoted ? '\n' + quoted : '');
      return quoted || '>';
    }
    case 'bulletList':
      return list(node, marker ?? '-');
    case 'orderedList':
      return list(node, marker ?? '.');
    case 'table':
      return table(node);
    case 'rawBlock': {
      const text = (node.content ?? []).map((t) => t.text ?? '').join('');
      return text.trim() ? text : null;
    }
    case 'image':
      return inlineToMarkdown([node]);
    case 'pageLink':
      return pageLink(node) + lookMark(node.attrs?.look as PageLook);
    default:
      return node.content ? children(node.content) || null : null;
  }
}

function children(nodes: JSONContent[] = [], topLevel = false) {
  const parts: string[] = [];
  let prev: JSONContent | undefined;
  let alt = false;
  for (const [i, n] of nodes.entries()) {
    // 같은 종류의 목록이 바로 이어지면 마크다운에서는 하나로 합쳐지므로, 표시 기호를 번갈아 써서 따로 둡니다.
    let marker: string | undefined;
    if ((n.type === 'bulletList' || n.type === 'orderedList') && prev?.type === n.type) alt = !alt;
    else alt = false;
    if (n.type === 'bulletList') marker = alt ? '*' : '-';
    if (n.type === 'orderedList') marker = alt ? ')' : '.';
    // Tiptap 이 마지막 블록 뒤에 붙인 입력용 빈 문단은 뒤따르는 본문이 아닙니다. 열어 보기만 한 글이 바뀐 글로 보이지 않게 합니다.
    const after = nodes[i + 1];
    const typing = i + 1 === nodes.length - 1 && after?.type === 'paragraph' && !after.content?.length;
    let md = block(n, marker, topLevel, typing ? undefined : after);
    // 마크다운은 빈 줄이 여러 개여도 하나로 합칩니다. 엔터로 추가한 빈 문단은 발행할 때도 한 줄씩 남깁니다.
    // 비어 있는 문서와 Tiptap이 마지막 블록 뒤에 자동으로 붙이는 입력용 문단은 제외합니다.
    if (n.type === 'paragraph' && !n.content?.length && nodes.length > 1) {
      if (topLevel && i === nodes.length - 1 && prev?.type !== 'paragraph') continue;
      md = '<br/>';
    }
    if (md !== null) {
      const first = n.content?.[0];
      if (n.type === 'paragraph' && first?.type === 'image' && first.attrs?.afterText &&
          prev?.type === 'paragraph' && prev.content?.at(-1)?.type === 'text' &&
          n.content?.some((item, index) => index > 0 && item.type === 'image')) {
        parts[parts.length - 1] += '\n' + md;
      } else {
        parts.push(md);
      }
      prev = n;
    }
  }
  return parts.join('\n\n');
}

export function docToMarkdown(doc: JSONContent) {
  const body = children(withoutGuides(doc.content), true);
  return body ? body + '\n' : '';
}
