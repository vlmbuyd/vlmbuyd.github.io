import type { Board, Card } from './model';

type Point = Board['origin'];
type Axis = 'x' | 'y';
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

/** 화면에서 이만큼(px) 가까워지면 다른 카드의 선에 딱 붙습니다. */
export const MAGNET = 9;

type Span = { at: number; from: number; to: number };
export type SnapGuides = { x?: Span; y?: Span };

function spanOf(axis: 'x' | 'y', at: number, a: Card, b: Card): Span {
  const cross = axis === 'x' ? 'y' : 'x';
  const size = extent[cross];
  return { at, from: Math.min(a[cross], b[cross]), to: Math.max(a[cross] + a[size], b[cross] + b[size]) };
}

/** 이 카드의 끝과 가운데가 붙을 수 있는 다른 카드의 선. 같은 쪽끼리, 그리고 맞닿는 쪽끼리 맞춥니다. */
const PAIRS: [number, number][] = [
  [0, 0],
  [1, 1],
  [0.5, 0.5],
  [0, 1],
  [1, 0],
];

// 다른 카드의 끝이나 가운데가 가까우면 그 선에 딱 붙고, 아니면 격자에 맞춥니다.
// 매 프레임 포인터를 누른 시점의 원본에서 거리를 계산합니다.
export function snapMove(board: Board, anchor: Card, members: Map<string, Card>, delta: Point, zoom: number, grid = true) {
  const guides: SnapGuides = {};
  const result = { ...delta };
  for (const axis of ['x', 'y'] as const) {
    const raw = anchor[axis] + delta[axis];
    let dest = grid ? snap(raw, board.origin[axis]) : Math.round(raw);
    let near = Math.min(MAGNET / zoom, 40);
    const side = extent[axis];
    const cross = axis === 'x' ? 'y' : 'x';
    const moved = { ...anchor, [axis]: raw, [cross]: anchor[cross] + delta[cross] } as Card;
    for (const n of board.nodes) {
      if (members.has(n.id)) continue;
      if (n[cross] > moved[cross] + anchor[extent[cross]] + 900 / zoom || n[cross] + n[extent[cross]] < moved[cross] - 900 / zoom) continue;
      for (const [mine, theirs] of PAIRS) {
        const line = n[axis] + n[side] * theirs;
        const candidate = Math.round(line - anchor[side] * mine);
        const distance = Math.abs(raw - candidate);
        if (distance >= near) continue;
        near = distance;
        dest = candidate;
        guides[axis] = spanOf(axis, line, { ...moved, [axis]: candidate } as Card, n);
      }
    }
    result[axis] = dest - anchor[axis];
  }
  return { delta: result, guides };
}

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const MIN = { width: 60, height: 40 };

/**
 * 손잡이로 크기를 바꿉니다. 움직이는 변은 다른 카드의 변이나 격자에 붙고,
 * 너비나 높이가 다른 카드와 거의 같아지면 똑같이 맞춥니다.
 */
export function snapResize(board: Board, card: Card, handle: Handle, delta: Point, zoom: number, grid = true) {
  const guides: SnapGuides = {};
  const same: { width?: boolean; height?: boolean } = {};
  const near0 = Math.min(MAGNET / zoom, 40);
  const others = board.nodes.filter((n) => n.id !== card.id && n.type !== 'group');
  let left = card.x,
    top = card.y,
    right = card.x + card.width,
    bottom = card.y + card.height;
  const moveEdge = (axis: 'x' | 'y', value: number, fixed: number, low: boolean) => {
    const side = extent[axis];
    let dest = grid ? snap(value, board.origin[axis]) : Math.round(value);
    let near = near0;
    let guide: Span | undefined;
    for (const n of others) {
      for (const line of [n[axis], n[axis] + n[side]]) {
        const d = Math.abs(value - line);
        if (d >= near) continue;
        near = d;
        dest = line;
        guide = spanOf(axis, line, card, n);
      }
    }
    // 크기를 다른 카드와 똑같이 맞추는 쪽이 더 가까우면 그쪽을 고릅니다.
    for (const n of others) {
      const size = n[side];
      const line = low ? fixed - size : fixed + size;
      const d = Math.abs(value - line);
      // 변에 붙은 자리와 같은 크기 자리가 겹치면 같은 크기로 알려 줍니다.
      if (d > near || (d === near && line !== dest)) continue;
      near = d;
      dest = line;
      guide = undefined;
      same[side] = true;
    }
    if (!same[side] && guide) guides[axis] = guide;
    return dest;
  };
  if (handle.includes('e')) right = Math.max(left + MIN.width, moveEdge('x', right + delta.x, left, false));
  if (handle.includes('w')) left = Math.min(right - MIN.width, moveEdge('x', left + delta.x, right, true));
  if (handle.includes('s')) bottom = Math.max(top + MIN.height, moveEdge('y', bottom + delta.y, top, false));
  if (handle.includes('n')) top = Math.min(bottom - MIN.height, moveEdge('y', top + delta.y, bottom, true));
  if (same.width && Math.round(right - left) !== Math.round(others.find((n) => Math.abs(n.width - (right - left)) < 0.5)?.width ?? -1)) same.width = false;
  if (same.height && Math.round(bottom - top) !== Math.round(others.find((n) => Math.abs(n.height - (bottom - top)) < 0.5)?.height ?? -1)) same.height = false;
  return { box: { x: left, y: top, width: Math.round(right - left), height: Math.round(bottom - top) }, guides, same };
}

/** 화면 좌표의 점에서 가장 가까운 카드의 면 */
export function nearestSide(card: Card, p: Point): 'top' | 'right' | 'bottom' | 'left' {
  const d = {
    top: Math.abs(p.y - card.y),
    bottom: Math.abs(p.y - card.y - card.height),
    left: Math.abs(p.x - card.x),
    right: Math.abs(p.x - card.x - card.width),
  };
  return (Object.keys(d) as (keyof typeof d)[]).reduce((a, b) => (d[a] <= d[b] ? a : b));
}
