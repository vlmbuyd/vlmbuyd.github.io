import type { Board, Card } from './model';

type Point = Board['origin'];
type Axis = 'x' | 'y';
export type Guides = Partial<Point>;
export const GRID = 20;

// 선택 영역은 화면에 그리되, 카드는 확대와 이동을 되돌린 맵 좌표로 판정한다.
export function marquee(nodes: Card[], from: Point, to: Point, cam: Point & { k: number }, keep: string[]) {
  const box = { left: Math.min(from.x, to.x), top: Math.min(from.y, to.y), width: Math.abs(to.x - from.x), height: Math.abs(to.y - from.y) };
  const left = (box.left - cam.x) / cam.k;
  const top = (box.top - cam.y) / cam.k;
  const right = left + box.width / cam.k;
  const bottom = top + box.height / cam.k;
  const ids = new Set(keep);
  for (const n of nodes) {
    // 그룹 안에서 일부 카드만 고를 때 그룹 전체가 딸려오지 않게 한다.
    const hit =
      n.type === 'group' || n.inset > 0
        ? left <= n.x && top <= n.y && right >= n.x + n.width && bottom >= n.y + n.height
        : left < n.x + n.width && top < n.y + n.height && right > n.x && bottom > n.y;
    if (hit) ids.add(n.id);
  }
  return { box, ids: [...ids] };
}

// 내보낸 .canvas의 좌표계에서 맞춰야 다시 열어도 격자가 움직이지 않는다.
export function snap(value: number, origin: number) {
  return Math.round((value + origin) / GRID) * GRID - origin;
}

function holds(parent: Card, child: Card) {
  return (
    (parent.type === 'group' || parent.inset > 0) &&
    parent.x <= child.x &&
    parent.y <= child.y &&
    parent.x + parent.width >= child.x + child.width &&
    parent.y + parent.height >= child.y + child.height &&
    (parent.width > child.width || parent.height > child.height)
  );
}

// 그룹과 안에 있는 카드를 같이 선택하더라도 한 번만 옮긴다.
export function clusters(nodes: Card[], ids: string[]) {
  const selected = nodes.filter((n) => ids.includes(n.id));
  const roots = selected.filter((n) => !selected.some((other) => holds(other, n)));
  const members = new Map<string, Card>();
  for (const node of nodes) {
    const root = roots.find((parent) => parent === node || holds(parent, node));
    if (root) members.set(node.id, root);
  }
  return { roots, members };
}

export function translate(nodes: Card[], members: Map<string, Card>, delta: Point) {
  if (!delta.x && !delta.y) return nodes;
  return nodes.map((n) => (members.has(n.id) ? { ...n, x: n.x + delta.x, y: n.y + delta.y } : n));
}

const extent = { x: 'width', y: 'height' } as const;

export function arrange(board: Board, ids: string[], axis: Axis, grid: boolean) {
  const { nodes, origin } = board;
  const { roots, members } = clusters(nodes, ids);
  if (roots.length < 2) return nodes;
  const line = axis === 'x' ? 'y' : 'x';
  const offsets = new Map<Card, Point>();
  const start = (a: Axis) => {
    const low = Math.min(...roots.map((n) => n[a]));
    return grid ? snap(low, origin[a]) : low;
  };
  let cursor = start(axis);
  const baseline = start(line);
  roots.sort((a, b) => a[axis] - b[axis] || a[line] - b[line]);
  for (const node of roots) {
    const delta = { x: 0, y: 0 };
    delta[axis] = cursor - node[axis];
    delta[line] = baseline - node[line];
    offsets.set(node, delta);
    const size = node[extent[axis]];
    cursor += (grid ? Math.ceil(size / GRID) * GRID : size) + GRID * 2;
  }
  if (![...offsets.values()].some((d) => d.x || d.y)) return nodes;
  return nodes.map((node) => {
    const root = members.get(node.id);
    if (!root) return node;
    const d = offsets.get(root)!;
    return { ...node, x: node.x + d.x, y: node.y + d.y };
  });
}

// 다른 카드의 같은 쪽 끝이나 중심이 가까우면 그 선을 우선한다.
// 매 프레임 포인터를 누른 시점의 원본에서 거리를 계산한다.
export function snapMove(board: Board, anchor: Card, members: Map<string, Card>, delta: Point, zoom: number) {
  const guides: Guides = {};
  const result = { ...delta };
  for (const axis of ['x', 'y'] as const) {
    const raw = anchor[axis] + delta[axis];
    let dest = snap(raw, board.origin[axis]);
    let near = Math.min(GRID * 0.4, 5 / zoom);
    const side = extent[axis];
    const cross = axis === 'x' ? 'y' : 'x';
    const t = anchor[cross] + delta[cross];
    for (const n of board.nodes) {
      if (members.has(n.id) || n[cross] > t + anchor[extent[cross]] + 480 / zoom || n[cross] + n[extent[cross]] < t - 480 / zoom) continue;
      for (const fraction of [0, 1, 0.5]) {
        const guide = n[axis] + n[side] * fraction;
        const candidate = Math.round(guide - anchor[side] * fraction);
        const distance = Math.abs(raw - candidate);
        if (distance >= near) continue;
        near = distance;
        dest = candidate;
        guides[axis] = guide;
      }
    }
    result[axis] = dest - anchor[axis];
  }
  return { delta: result, guides };
}
