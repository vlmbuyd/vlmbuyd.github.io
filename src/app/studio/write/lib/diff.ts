/** 두 글을 낱말 단위로 비교합니다. 퇴고 제안을 지운 말과 더한 말로 보여 줄 때 씁니다. */
export type Part = { kind: 'same' | 'del' | 'ins'; text: string };

function tokens(s: string) {
  return s.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];
}

export function wordDiff(a: string, b: string): Part[] {
  const x = tokens(a);
  const y = tokens(b);
  // 너무 길면 통째로 바꾼 것으로 봅니다.
  if (x.length * y.length > 250_000) return [{ kind: 'del', text: a }, { kind: 'ins', text: b }];
  const n = x.length;
  const m = y.length;
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: Part[] = [];
  const push = (kind: Part['kind'], text: string) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else out.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (x[i] === y[j]) push('same', x[i++]), j++;
    else if (dp[i + 1][j] >= dp[i][j + 1]) push('del', x[i++]);
    else push('ins', y[j++]);
  }
  while (i < n) push('del', x[i++]);
  while (j < m) push('ins', y[j++]);
  return out;
}

/** 문장 단위로 나눕니다. */
export function sentences(text: string) {
  return text
    .split(/(?<=[.!?。…])\s+|\n+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1);
}

/** 글자 두 개씩 묶어 얼마나 닮았는지 0 에서 1 사이로 셉니다. */
export function likeness(a: string, b: string) {
  const grams = (s: string) => {
    const t = s.replace(/\s+/g, '');
    const m = new Map<string, number>();
    for (let i = 0; i < t.length - 1; i++) m.set(t.slice(i, i + 2), (m.get(t.slice(i, i + 2)) ?? 0) + 1);
    return m;
  };
  const ga = grams(a);
  const gb = grams(b);
  let both = 0;
  let total = 0;
  ga.forEach((v, k) => {
    both += Math.min(v, gb.get(k) ?? 0);
    total += v;
  });
  gb.forEach((v) => (total += v));
  return total ? (2 * both) / total : 0;
}
