/** 마크다운에서 꾸밈 없이 화면에 그대로 나오는 글자 토막만 골라냅니다. 코드 블록과 HTML은 뺍니다. */
export function plainRuns(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/<[^>]+>/g, '\n')
    .replace(/^\s*\d+\.\s+/gm, '\n')
    .replace(/\]\([^)]*\)/g, '\n')
    .split(/[^0-9A-Za-z가-힣 ,.]+/)
    .map((run) => run.trim())
    .filter(Boolean);
}
