type Card = {
  id: string;
  type: 'text' | 'group';
  x: number;
  y: number;
  width: number;
  height: number;
};
type Side = 'top' | 'bottom' | 'left' | 'right';
type Edge = { fromSide: Side; toSide: Side };
type Point = { x: number; y: number };
type Curve = [Point, Point, Point, Point];

const directions = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] } as const;
const sides = Object.keys(directions) as Side[];

function anchor(card: Card, side: Side) {
  const [dx, dy] = directions[side];
  return { x: card.x + ((1 + dx) * card.width) / 2, y: card.y + ((1 + dy) * card.height) / 2, dx, dy };
}

function surrounds(outer: Card, inner: Card) {
  return outer.x <= inner.x && outer.y <= inner.y && outer.x + outer.width >= inner.x + inner.width && outer.y + outer.height >= inner.y + inner.height;
}

function half(a: Point, b: Point) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

// 제어점이 모두 카드 한쪽 바깥에 있으면 곡선 전체를 건너뜁니다.
// 경계에 걸친 구간만 드 카스텔조 알고리즘으로 반씩 나눠 확인합니다.
function intersects([a, p, q, b]: Curve, card: Card, gap: number, depth = 0): boolean {
  const left = card.x - gap,
    top = card.y - gap;
  const right = card.x + card.width + gap,
    bottom = card.y + card.height + gap;
  if (
    Math.max(a.x, p.x, q.x, b.x) <= left ||
    Math.min(a.x, p.x, q.x, b.x) >= right ||
    Math.max(a.y, p.y, q.y, b.y) <= top ||
    Math.min(a.y, p.y, q.y, b.y) >= bottom
  )
    return false;
  if (depth === 10) return true;
  const ap = half(a, p),
    pq = half(p, q),
    qb = half(q, b);
  const l = half(ap, pq),
    r = half(pq, qb),
    m = half(l, r);
  if (m.x > left && m.x < right && m.y > top && m.y < bottom) return true;
  return intersects([a, ap, l, m], card, gap, depth + 1) || intersects([m, r, qb, b], card, gap, depth + 1);
}

function path([a, p, q, b]: Curve) {
  return {
    d: `M${a.x},${a.y} C${p.x},${p.y} ${q.x},${q.y} ${b.x},${b.y}`,
    x: (a.x + 3 * p.x + 3 * q.x + b.x) / 8,
    y: (a.y + 3 * p.y + 3 * q.y + b.y) / 8,
  };
}

export function connect(a: Card, b: Card, edge: Edge, nodes: Card[]): { d: string; x: number; y: number } {
  let best: Curve | undefined;
  let fewest = Infinity;
  function route(from: Side, to: Side, original = false) {
    const start = anchor(a, from),
      end = anchor(b, to);
    const span = Math.hypot(start.x - end.x, start.y - end.y);
    // 맞닿은 면은 건너뛰고, 같은 위치에 겹친 카드에는 바깥쪽으로 고리를 냅니다.
    if (span < 1) {
      if (from !== to) return;
      const { x, y, dx, dy } = start;
      return path([start, { x: x + 64 * dx - 36 * dy, y: y + 64 * dy + 36 * dx }, { x: x + 64 * dx + 36 * dy, y: y + 64 * dy - 36 * dx }, end]);
    }
    const normal = Math.min(220, span * 0.45);
    const short = Math.min(8, span * 0.18);
    const long = Math.min(920, span * 0.9);
    const bends = original
      ? [
          [normal, normal],
          [short, short],
          [normal, short],
          [short, normal],
          [long, long],
          [normal, long],
          [long, normal],
        ]
      : [
          [normal, normal],
          [short, short],
          [long, long],
        ];

    for (const [u, v] of bends) {
      const curve: Curve = [start, { x: start.x + start.dx * u, y: start.y + start.dy * u }, { x: end.x + end.dx * v, y: end.y + end.dy * v }, end];
      let hits = 0;
      for (const node of nodes) {
        if (node.type === 'group') continue;
        const endpoint = node.id === a.id || node.id === b.id;
        if (!intersects(curve, node, endpoint ? 0 : 3)) continue;
        // 타입 추론 보드에는 작은 카드들을 감싼 큰 텍스트 카드도 있습니다.
        if (!endpoint && (surrounds(node, a) || surrounds(node, b))) continue;
        hits += endpoint ? 2 : 1;
        if (hits >= fewest) break;
      }
      if (hits === 0) return path(curve);
      if (hits < fewest) {
        best = curve;
        fewest = hits;
      }
    }
  }

  // 저장된 방향에서 곡률을 먼저 조절하고, 한쪽씩 다른 면을 시도합니다.
  const direct = route(edge.fromSide, edge.toSide, true);
  if (direct) return direct;
  const alternatives = sides.flatMap((from) =>
    sides.map((to) => {
      const p = anchor(a, from),
        q = anchor(b, to);
      const changes = Number(from !== edge.fromSide) + Number(to !== edge.toSide);
      return { from, to, changes, distance: Math.hypot(q.x - p.x, q.y - p.y) };
    }),
  );
  alternatives.sort((x, y) => x.changes - y.changes || x.distance - y.distance);
  for (const pair of alternatives) {
    if (!pair.changes) continue;
    const clear = route(pair.from, pair.to);
    if (clear) return clear;
  }
  // 카드를 겹쳐 놓아도 선이 사라지지 않도록, 가려지는 카드가 가장 적은 곡선을 씁니다.
  return path(best ?? [a, a, b, b]);
}
