/**
 * 지도 주소에 `?note=http-05` 를 붙이면 그 노트에서 공부한 자리로 바로 들어갑니다. 노트가 둘 이상이면 쉼표로 잇습니다.
 * 어느 카드가 그 노트의 것인지는 카드 설명 끝의 노트 링크로 압니다. 따로 적어 둘 것은 없습니다.
 */
import type { Canvas } from './model';
import { boxOf, type Region, type Road } from './road';

type Noted = Record<string, { note?: { href: string } }>;

/** 노트 이름은 주소의 앞부분만 적어도 됩니다. http-0 처럼 이름 중간에서 끊긴 것은 알아보지 않습니다. */
export function studiedCards(concepts: Noted | undefined, search: string): Set<string> {
  const notes = (new URLSearchParams(search).get('note') ?? '').split(',').filter(Boolean);
  const hit = (href: string) => notes.some((n) => [`/posts/${n}-`, `/posts/${n}/`].some((head) => decodeURI(href).startsWith(head)));
  return new Set(Object.entries(concepts ?? {}).flatMap(([id, { note }]) => (note && hit(note.href) ? [id] : [])));
}

/**
 * 공부한 카드가 한눈에 들어오는 자리. 길을 따라가는 지도에서는 그 카드가 가장 많은 구역 안에서 찾습니다.
 * 좁은 화면(narrow)에는 다 담기지 않으므로, 공부한 가지가 가장 많이 뻗은 카드와 그 가지만 담습니다.
 */
export function studiedPlace({ nodes, edges }: Canvas, road: Road | undefined, cards: Set<string>, narrow = false): (Pick<Region, 'box' | 'near'> & { region?: string }) | undefined {
  const own = (list: Canvas['nodes']) => list.filter((n) => cards.has(n.id));
  const region = road?.regions.reduce((a, b) => (own(b.nodes).length > own(a.nodes).length ? b : a));
  const inside = region?.nodes ?? nodes;
  const found = own(inside);
  if (!found.length) return;
  const branch = (from: string) => found.filter((n) => edges.some((e) => e.fromNode === from && e.toNode === n.id));
  const hub = inside.reduce((a, b) => (branch(b.id).length > branch(a.id).length ? b : a));
  const twigs = branch(hub.id);
  const near = boxOf(twigs.length ? [hub, ...twigs] : found);
  return { region: region?.id, box: narrow ? near : boxOf(found), near };
}

/** 공부한 카드에 두르는 표시. 뷰어의 카드에는 id 만 있어서 id 로 고릅니다. */
export function studiedStyle(id: string, cards: Set<string>) {
  if (!cards.size) return '';
  const pick = [...cards].map((c) => `[data-id="${c.replace(/["\\<]/g, '\\$&')}"]`).join(',');
  // 지도 종류마다 다른 테두리 색보다 앞서도록 이름을 겹쳐 적습니다.
  return `[data-canvas="${id}"] .atlas-node.atlas-node.atlas-node.atlas-node:is(${pick}){border-color:var(--accent);box-shadow:0 0 0 4px var(--accent-soft)}`;
}
