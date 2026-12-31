type Hunk = { start: number; end: number; lines: string[] };

/** base 의 어느 줄을 무엇으로 바꿨는지 줄 단위로 찾습니다. */
function hunks(base: string[], next: string[]): Hunk[] {
  const common = Array.from({ length: base.length + 1 }, () => new Uint32Array(next.length + 1));
  for (let i = base.length - 1; i >= 0; i--)
    for (let j = next.length - 1; j >= 0; j--)
      common[i][j] = base[i] === next[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  const found: Hunk[] = [];
  for (let i = 0, j = 0; i < base.length || j < next.length;) {
    if (i < base.length && j < next.length && base[i] === next[j]) { i++; j++; continue; }
    const hunk: Hunk = { start: i, end: i, lines: [] };
    while ((i < base.length || j < next.length) && !(i < base.length && j < next.length && base[i] === next[j])) {
      if (j >= next.length || (i < base.length && common[i + 1][j] >= common[i][j + 1])) i++;
      else hunk.lines.push(next[j++]);
    }
    hunk.end = i;
    found.push(hunk);
  }
  return found;
}

/** 두 곳에서 서로 다르게 고친 한 자리. 지운 쪽은 빈 글입니다. */
export type Clash = { mine: string; theirs: string };

/** 서로 다른 줄을 고친 것은 모두 담고, 같은 줄을 다르게 고친 자리에는 내 글을 두면서 어디가 겹쳤는지 알려 줍니다. */
export function mergeBoth(base: string, mine: string, theirs: string): { text: string; clashes: Clash[] } {
  if (mine === theirs || theirs === base) return { text: mine, clashes: [] };
  const lines = base.split('\n');
  const ours = hunks(lines, mine.split('\n'));
  const others = hunks(lines, theirs.split('\n')).filter(b => !ours.some(a =>
    a.start === b.start && a.end === b.end && a.lines.join('\n') === b.lines.join('\n')));
  const meet = (a: Hunk, b: Hunk) => a.start === a.end || b.start === b.end
    ? a.start <= b.end && b.start <= a.end
    : a.start < b.end && b.start < a.end;
  const clashes: Clash[] = [];
  const kept = others.filter(b => {
    const met = ours.filter(a => meet(a, b));
    if (met.length) clashes.push({ mine: met.flatMap(a => a.lines).join('\n'), theirs: b.lines.join('\n') });
    return !met.length;
  });
  for (const { start, end, lines: next } of [...ours, ...kept].sort((a, b) => b.start - a.start)) lines.splice(start, end - start, ...next);
  return { text: lines.join('\n'), clashes };
}

/**
 * 편집하는 동안 다른 곳에서 같은 파일을 고쳤을 때, 서로 다른 줄을 고친 것이면 둘을 합칩니다.
 * 같은 줄을 서로 다르게 고쳤으면 어느 쪽도 잃지 않도록 undefined 를 돌려줍니다.
 */
export function mergeText(base: string, mine: string, theirs: string): string | undefined {
  const { text, clashes } = mergeBoth(base, mine, theirs);
  return clashes.length ? undefined : text;
}
