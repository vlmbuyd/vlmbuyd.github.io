/**
 * 글에서 색연필로 칠한 구절({{이렇게}})만 꺼냅니다. 서재의 서평 전체 보기에서 한 구절씩 보여 줍니다.
 * - 파란 밑줄(**, ==)이나 다른 표시는 고르는 기준이 아닙니다. 칠한 말 안에 섞여 있으면 표시만 벗기고 글자는 남깁니다.
 * - 여러 줄을 한 번에 칠하면 편집기가 줄마다 표시를 나누어 적으므로, 사이에 빈칸이나 줄바꿈만 있으면 한 구절로 잇습니다.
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

export function shadedPassages(source: string): string[] {
  const text = source.replace(/^(```|~~~)[\s\S]*?^\1/gm, '\n@\n').replace(/`[^`\n]*`/g, (code) => (code.includes('{{') ? '@' : code));
  const found: string[] = [];
  let end = -1;
  for (const m of text.matchAll(SHADED)) {
    const between = end < 0 ? null : text.slice(end, m.index);
    // 굵게 같은 표시가 경계에 걸리면 닫고 여는 기호만 남으므로 함께 건너뜁니다.
    if (between !== null && /^[\s*=~>]*$/.test(between)) found[found.length - 1] += (between.includes('\n') ? '\n' : between.includes(' ') ? ' ' : '') + m[1];
    else found.push(m[1]);
    end = m.index + m[0].length;
  }
  return found.map(bare).filter(Boolean);
}
