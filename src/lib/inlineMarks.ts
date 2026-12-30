/**
 * 페이지 편집기에서 한 문단을 표시까지 한 줄의 글자로 다루는 방법.
 * 굵게, 밑줄, 동그라미처럼 글자에 입힌 표시는 쓰는 사람이 칠 수 없는 글자(U+E010 부터) 한 쌍으로 감싸 둡니다.
 * 그래서 원문 비교, 임시 저장, 합치기는 지금처럼 글자만 견주면 됩니다.
 */
// 차례가 곧 저장해 둔 글의 글자 번호이므로, 새 표시는 맨 뒤에만 더합니다.
export const MARKS = ['bold', 'strike', 'under', 'circle', 'bracket', 'shade', 'italic'] as const;
export type Mark = (typeof MARKS)[number];
/** 겹친 표시를 바깥부터 두르는 차례. 길게 칠한 색연필이 밑줄이나 동그라미 때문에 토막 나지 않게 앞에 둡니다. */
const NEST: readonly Mark[] = ['bold', 'italic', 'strike', 'shade', 'under', 'circle', 'bracket'];
/** 글자 하나와 그 글자에 입힌 표시들(MARKS 차례의 비트) */
export type Ink = { ch: string; on: number };

const SYNTAX: Record<Mark, [string, string]> = { bold: ['**', '**'], italic: ['*', '*'], strike: ['~~', '~~'], under: ['==', '=='], circle: ['((', '))'], bracket: ['<<', '>>'], shade: ['{{', '}}'] };
// markdown-inline.ts 가 알아보는 범위. 넘치면 기호가 글자로 새어 나오므로 표시를 입히지 않습니다.
const FITS: Record<Mark, RegExp> = { bold: /^(?:[^*\n]|\*[^*\n]+\*)+$/, italic: /^(?=.*[\p{L}\p{N}])(?:[^*\n]|\*\*[^*\n]+\*\*)+$/u, strike: /^[^~\n]+$/, under: /^[^=\n]+$/, circle: /^[^()\n]{1,24}$/, bracket: /^[^<>\n]{1,40}$/, shade: /^[^{}\n]+$/ };
const OPEN = 0xe010;
const CLOSE = 0xe018;
// 동그라미와 밑줄 안, 표시의 바로 옆, 두 번 잇달아 적은 기호
const INSIDE = /\uE013[^\uE01B]*\uE01B|\uE012[^\uE01A]*\uE01A|[(){}=]{2,}|(?<=[\uE010-\uE01F])[(){}=]|[(){}=](?=[\uE010-\uE01F])/g;
const SHADED = /\uE015[^\uE01D]*\uE01D/g;
const SIGNS = /[\uE010-\uE01F]/g;

export const bit = (mark: Mark) => 1 << MARKS.indexOf(mark);
export const plainText = (text: string) => text.replace(SIGNS, '');

export function readInk(text: string): Ink[] {
  const out: Ink[] = [];
  let on = 0;
  for (const ch of text.split('')) {
    const code = ch.charCodeAt(0);
    if (code >= OPEN && code < OPEN + MARKS.length) on |= 1 << (code - OPEN);
    else if (code >= CLOSE && code < CLOSE + MARKS.length) on &= ~(1 << (code - CLOSE));
    else out.push({ ch, on });
  }
  return out;
}

/**
 * 굵게(1)와 기울임(2)은 기호가 같은 별표라서, 앞뒤로 어긋나게 겹치면 어느 별표가 닫는 것인지 알 수 없습니다.
 * 굵게로 들어가 기울임으로 나오는(또는 그 반대인) 겹친 자리는 굵게만 남깁니다.
 */
export function untangle(stars: number[]) {
  const out = [...stars];
  for (let i = 0; i < out.length; i++) {
    if (out[i] !== 3) continue;
    let end = i;
    while (out[end] === 3) end++;
    if (out[i - 1] && out[end] && out[i - 1] !== out[end]) out.fill(1, i, end);
    i = end - 1;
  }
  return out;
}

/** 별표를 쓰는 두 표시는 이어진 자리마다 더 길게 입힌 쪽을 바깥에 둡니다. */
function byStars<I extends { on: number }>(inks: I[]): [I[], readonly Mark[]][] {
  const both = bit('bold') | bit('italic');
  const stars = untangle(inks.map(({ on }) => (on & bit('bold') ? 1 : 0) | (on & bit('italic') ? 2 : 0)));
  const out: [I[], readonly Mark[]][] = [];
  for (let i = 0; i < inks.length;) {
    let end = i + 1;
    while (end < inks.length && !stars[end] === !stars[i] && (!stars[i] || stars[end] & stars[end - 1])) end++;
    const part = inks.slice(i, end).map((ink, n) => (stars[i + n] === 1 && (ink.on & both) === both ? { ...ink, on: ink.on & ~bit('italic') } : ink));
    const wide = stars.slice(i, end).every((x) => x & 1) ? NEST : (['italic', 'bold', ...NEST.slice(2)] as const);
    out.push([part, wide]);
    i = end;
  }
  return out;
}

/** 같은 표시가 이어지는 동안을 한 번에 감쌉니다. 겹치면 NEST 차례로 바깥부터 두릅니다. */
export function nestInk<I extends { on: number }, T>(inks: I[], leaf: (inks: I[]) => T, wrap: (mark: Mark, inner: T[], inks: I[]) => T, nest?: readonly Mark[], from = 0): T[] {
  if (!inks.length) return [];
  if (!nest) return byStars(inks).flatMap(([part, order]) => nestInk(part, leaf, wrap, order));
  if (from === nest.length) return [leaf(inks)];
  const own = bit(nest[from]);
  const out: T[] = [];
  for (let i = 0; i < inks.length;) {
    const has = inks[i].on & own;
    let end = i;
    while (end < inks.length && (inks[end].on & own) === has) end++;
    const part = inks.slice(i, end);
    const inner = nestInk(part, leaf, wrap, nest, from + 1);
    if (has) out.push(wrap(nest[from], inner, part));
    else out.push(...inner);
    i = end;
  }
  return out;
}

const sign = (mark: Mark, inner: string) => String.fromCharCode(OPEN + MARKS.indexOf(mark)) + inner + String.fromCharCode(CLOSE + MARKS.indexOf(mark));

/** 표시는 한 줄 안에서만 긋고 양 끝의 빈칸은 뺍니다. 길이를 넘긴 동그라미와 낫표는 글자만 남깁니다. */
export function writeInk(inks: Ink[]): string {
  const lines: Ink[][] = [[]];
  for (const ink of inks) {
    if (ink.ch === '\n') lines.push([]);
    else lines.at(-1)!.push({ ...ink });
  }
  return lines.map(line => {
    MARKS.forEach((_, i) => {
      for (let a = 0; a < line.length;) {
        let b = a;
        while (b < line.length && line[b].on & (1 << i)) b++;
        if (b === a) { a++; continue; }
        const part = line.slice(a, b);
        while (part.length && !part[0].ch.trim()) part.shift()!.on &= ~(1 << i);
        while (part.length && !part.at(-1)!.ch.trim()) part.pop()!.on &= ~(1 << i);
        a = b;
      }
    });
    return nestInk<Ink, string>(line, part => part.map(p => p.ch).join(''), (mark, inner) => {
      // 바깥 표시 때문에 칠이 나뉘면 그 자리의 빈칸이 안쪽 끝에 남습니다. 빈칸을 물고 있으면 기호가 글자로 새므로 밖으로 뺍니다.
      const [, before, text, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner.join(''))!;
      return before + (FITS[mark].test(inkMarkdown(sign(mark, text)).slice(2, -2)) ? sign(mark, text) : text) + after;
    }).join('');
  }).join('\n');
}

/** 한 줄을 화면에 보이는 그대로 읽히는 마크다운으로 바꿉니다. 친 기호는 글자로 두고, 입힌 표시만 문법으로 적습니다. */
export function inkMarkdown(line: string, inline = false) {
  return literal(line, inline).replace(SIGNS, c => {
    const code = c.charCodeAt(0);
    return code < CLOSE ? SYNTAX[MARKS[code - OPEN]][0] : SYNTAX[MARKS[code - CLOSE]][1];
  });
}

function literal(line: string, inline: boolean) {
  const entity = (c: string) => `&#${c.charCodeAt(0)};`;
  return line
    .replace(/[&<>\\*`_|]|~(?!\s|$)/g, entity)
    // 이미 쓴 글의 원문이 지저분해지지 않게, 링크나 표시로 읽힐 수 있는 괄호와 등호만 바꿉니다.
    .replace(/^.*(?:\]\s*[([:]|^\s*\[[ xX!]).*$/, (all) => all.replace(/[[\]]/g, entity))
    .replace(SHADED, (run) => run.replace(/[{}]/g, entity))
    .replace(inline ? /[(){}=]/g : INSIDE, (run) => run.replace(/[(){}=]/g, entity))
    .replace(/^([ \t]*)([-+#=>])/, (_, indent, marker) => indent + entity(marker))
    .replace(/^([ \t]*\d+)([.)])/, (_, number, marker) => number + entity(marker))
    .replace(/^(?: {4}|\t)/, (s) => s.replace(/./g, entity))
    .replace(/(https?|ftp):\/\/|www\.|[\w.-]+@/gi, (s) => s.replace(/[:.@]/, entity));
}
