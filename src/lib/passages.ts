/**
 * 글에서 색연필로 칠한 구절({{이렇게}})만 꺼냅니다. 서재의 서평 전체 보기에서 한 구절씩 보여 줍니다.
 * - 파란 밑줄(**, ==)이나 다른 표시는 고르는 기준이 아닙니다. 칠한 말 안에 섞여 있으면 표시만 벗기고 글자는 남깁니다.
 * - 여러 줄을 한 번에 칠하면 편집기가 줄마다 표시를 나누어 적으므로, 사이에 빈칸이나 줄바꿈만 있으면 한 구절로 잇습니다.
 * - mark 는 그 구절이 몇 번째 칠에서 시작하는지입니다. 글을 그릴 때 shadeAnchors 가 같은 차례로 주소를 달아, 구절을 누르면 글의 그 자리로 갑니다.
 */
const SHADED = /\{\{(?!\s)([^{}]+?)(?<!\s)\}\}/g;

const bare = (text: string) =>
  text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|==|~~|\(\(|\)\)|`/g, '')
    .replace(/<<([^<>]+)>>/g, '「$1」')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\\([^\w\s])/g, '$1')
    .replace(/[ \t]*\n\s*/g, '\n')
    .trim();

export type Shaded = { text: string; mark: number };

export function shadedPassages(source: string): Shaded[] {
  const text = source.replace(/^(```|~~~)[\s\S]*?^\1/gm, '\n@\n').replace(/`[^`\n]*`/g, (code) => (code.includes('{{') ? '@' : code));
  const found: Shaded[] = [];
  let end = -1;
  let mark = 0;
  for (const m of text.matchAll(SHADED)) {
    const between = end < 0 ? null : text.slice(end, m.index);
    // 굵게 같은 표시가 경계에 걸리면 닫고 여는 기호만 남으므로 함께 건너뜁니다.
    if (between !== null && /^[\s*=~>]*$/.test(between)) found[found.length - 1].text += (between.includes('\n') ? '\n' : between.includes(' ') ? ' ' : '') + m[1];
    else found.push({ text: m[1], mark });
    mark++;
    end = m.index + m[0].length;
  }
  return found.map((f) => ({ ...f, text: bare(f.text) })).filter((f) => f.text);
}

const SHADE_HTML = /<span class="hand-mark hand-mark--shade"/g;

/** 그려진 HTML 의 칠에 차례대로 주소(#shade-0)를 답니다. 여러 조각으로 나뉜 글은 같은 함수에 차례로 넣습니다. */
export function shadeAnchors(prefix = 'shade') {
  let mark = 0;
  return (html: string) => html.replace(SHADE_HTML, (tag) => `${tag} id="${prefix}-${mark++}"`);
}
