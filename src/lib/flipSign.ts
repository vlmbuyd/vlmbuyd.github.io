/** 마크다운을 그대로 쓰는 칸에서 고른 말에 기호를 두르고 걷습니다. */
const PAIRS = [['**', '**'], ['{{', '}}'], ['==', '=='], ['((', '))'], ['<<', '>>'], ['~~', '~~'], ['*', '*']] as const;

/** 앞에 적은 기호가 아직 닫히지 않았는지. 여는 기호와 닫는 기호가 같으면 그 줄에 적힌 수로 가늠합니다. */
function opened(before: string, open: string, end: string) {
  if (open !== end) return true;
  const line = before.slice(before.lastIndexOf('\n') + 1);
  return ((open === '*' ? line.replaceAll('**', '') : line).split(open).length - 1) % 2 === 1;
}

/**
 * 고른 말을 이미 같은 기호가 두르고 있으면 걷고, 아니면 두릅니다.
 * 기호까지 함께 골랐거나 다른 기호가 사이에 끼어 있어도 알아봅니다. `[a, b]` 는 고친 뒤에도 골라 둘 자리입니다.
 */
export function flipSign(value: string, a: number, b: number, open: string, end = open) {
  const cut = (outer: [number, number], inner: [number, number]) => {
    const [o, c] = [inner[0] - outer[0], outer[1] - inner[1]];
    const shift = (at: number) => at - (at >= inner[0] ? o : at > outer[0] ? at - outer[0] : 0) - (at >= outer[1] ? c : at > inner[1] ? at - inner[1] : 0);
    return { value: value.slice(0, outer[0]) + value.slice(inner[0], inner[1]) + value.slice(outer[1]), a: shift(a), b: shift(b) };
  };
  // 고른 말 바깥으로 한 겹씩
  for (let [x, y] = [a, b]; a < b && value[a].trim() && value[b - 1].trim();) {
    const pair = PAIRS.find(([l, r]) => value.slice(0, x).endsWith(l) && value.startsWith(r, y) && opened(value.slice(0, x), l, r));
    if (!pair) break;
    const outer: [number, number] = [x - pair[0].length, y + pair[1].length];
    if (pair[0] === open) return cut(outer, [x, y]);
    [x, y] = outer;
  }
  // 고른 말 안으로 한 겹씩
  for (let [x, y] = [a, b]; ;) {
    const pair = PAIRS.find(([l, r]) => {
      const inner = value.slice(x + l.length, y - r.length);
      return y - x > l.length + r.length && value.startsWith(l, x) && value.slice(0, y).endsWith(r) && !inner.includes(l) && !inner.includes(r);
    });
    if (!pair) break;
    const inner: [number, number] = [x + pair[0].length, y - pair[1].length];
    if (pair[0] === open) return cut([x, y], inner);
    [x, y] = inner;
  }
  return { value: value.slice(0, a) + open + value.slice(a, b) + end + value.slice(b), a: a + open.length, b: b + open.length };
}
