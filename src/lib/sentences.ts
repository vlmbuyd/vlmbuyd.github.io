/**
 * 서평을 한 장에 한 문장씩 넘겨 볼 때(PageTurner) 문단을 문장으로 나눕니다.
 * 글자는 하나도 고치지 않고, 어디서 어디까지가 한 장인지만 [시작, 끝) 으로 돌려줍니다. 줄바꿈은 '\n' 으로 받습니다.
 * - 마침표, 물음표, 느낌표와 뒤따르는 닫는 따옴표까지가 한 문장입니다. 문장 가운데서 줄을 바꾼 곳은 이어진 한 문장으로 봅니다.
 * - "그래. 그랬어." 처럼 같은 줄에 붙은 아주 짧은 말은 옆 문장과 한 장에 둡니다.
 * - 마침표 없이 줄만 바꿔 적은 글은 줄마다 나눕니다. 글머리표를 단 목록은 한 장에 모아 둡니다.
 * - "…" 나 "(…)" 만 적은 줄은 뒤 문장 앞에 붙입니다.
 */
const END = /[.!?。]+[”’"')\]」』》]*(?=\s|$)|…+[”’"')\]」』》]*(?=\n|$)/g;
/** 따옴표를 닫은 뒤에도 문장이 이어지는 말. “…”라고 했다, ‘…’ 하고 말했다 */
const GOES_ON = /^[ \n]*(이?라고|이?라는|이?라며|이?란|하고|하며|하는|고 |는 |며 |생각)/;
const SHORT = 10;
const LONG = 150;

const size = (s: string) => s.replace(/\s/g, '').length;
type Span = [number, number];

/** 글자 없이 줄임표 같은 부호만 적은 조각인지 */
export const isGap = (s: string) => !/[\p{L}\p{N}]/u.test(s);

export function sentenceSpans(text: string): Span[] {
  const spans: Span[] = [];
  const add = (from: number, to: number) => {
    while (from < to && /\s/.test(text[from])) from++;
    while (to > from && /\s/.test(text[to - 1])) to--;
    if (to > from) spans.push([from, to]);
  };
  let from = 0;
  for (const m of text.matchAll(END)) {
    const to = m.index + m[0].length;
    // "1. 첫째" 의 숫자와 점은 문장이 끝난 자리가 아닙니다.
    if (/^\s*\d+\.$/.test(text.slice(from, to))) continue;
    if (/[”’"']$/.test(m[0]) && GOES_ON.test(text.slice(to))) continue;
    if (/^ 이?라[는고] /.test(text.slice(to))) continue;
    // 큰따옴표 안에서 닫힌 작은따옴표는 바깥 말이 끝날 때까지 이어집니다.
    if (/’$/.test(m[0]) && !/^\s*($|\n\s*[“"])/.test(text.slice(to)) && text.lastIndexOf('“', to) > text.lastIndexOf('”', to)) continue;
    add(from, to);
    from = to;
  }
  add(from, text.length);

  const cut = spans.flatMap(([a, b]): Span[] => {
    const rows = text.slice(a, b).split('\n');
    if (rows.length < 4 && (rows.length < 2 || size(text.slice(a, b)) <= LONG)) return [[a, b]];
    if (rows.some((row) => /^\s*([•*-]|\d+[.)])\s/.test(row))) return [[a, b]];
    const lines: Span[] = [];
    let at = a;
    for (const line of rows) {
      if (line.trim()) lines.push([at, at + line.length]);
      at += line.length + 1;
    }
    return lines;
  });

  const joined: Span[] = [];
  for (const span of cut) {
    const last = joined[joined.length - 1];
    if (last && isGap(text.slice(...last))) {
      last[1] = span[1];
      continue;
    }
    const sameLine = last && !text.slice(last[1], span[0]).includes('\n');
    if (sameLine && Math.min(size(text.slice(...last)), size(text.slice(...span))) < SHORT && size(text.slice(last[0], span[1])) <= LONG) last[1] = span[1];
    else joined.push([...span]);
  }
  return joined;
}
