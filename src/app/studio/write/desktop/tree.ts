/**
 * 앱 사이드바의 '내 페이지' 나무. 어느 페이지 안에 두었는지, 즐겨찾기인지, 접어 뒀는지만 따로 적습니다.
 * 글 자체(Draft)에는 적지 않아서, 편집기가 저장하는 내용과 서로 덮어쓰지 않습니다.
 */
import { kvGet, kvSet } from '../lib/store';

export type Tree = { parent: Record<string, string>; favorites: string[]; closed: string[] };
export const EMPTY_TREE: Tree = { parent: {}, favorites: [], closed: [] };
const KEY = 'desktop-tree-v1';

export type Branch<T> = T & { children: Branch<T>[] };

/** 부모가 사라진 페이지는 맨 위로 올려 늘 보이게 합니다. */
export function grow<T extends { id: string; createdAt: number }>(pages: T[], tree: Tree): Branch<T>[] {
  const nodes = new Map(pages.map((p) => [p.id, { ...p, children: [] as Branch<T>[] } as Branch<T>]));
  const roots: Branch<T>[] = [];
  for (const node of [...nodes.values()].sort((a, b) => a.createdAt - b.createdAt)) {
    const up = tree.parent[node.id];
    const parent = up && !inside(tree, up, node.id) ? nodes.get(up) : undefined;
    (parent?.children ?? roots).push(node);
  }
  return roots;
}

/** id 가 root 이거나 root 아래에 있는지 */
export function inside(tree: Tree, id: string, root: string) {
  const seen = new Set<string>();
  for (let at: string | undefined = id; at && !seen.has(at); at = tree.parent[at]) {
    if (at === root) return true;
    seen.add(at);
  }
  return false;
}

/** 페이지를 다른 페이지 안(to)이나 맨 위(undefined)로 옮깁니다. 자기 안으로는 옮기지 못합니다. */
export function move(tree: Tree, id: string, to?: string): Tree {
  if (to && inside(tree, to, id)) return tree;
  const parent = { ...tree.parent };
  if (to) parent[id] = to;
  else delete parent[id];
  return { ...tree, parent, closed: tree.closed.filter((x) => x !== to) };
}

/** 페이지를 올리면 블로그 글이 됩니다. 즐겨찾기는 올라간 글을 가리키게 하고, 안에 두었던 페이지는 한 단계 바깥에 남깁니다. */
export function publish(tree: Tree, id: string, path: string): Tree {
  const { [id]: up, ...rest } = tree.parent;
  const parent = Object.fromEntries(Object.entries(rest).flatMap(([page, at]) => (at !== id ? [[page, at]] : up ? [[page, up]] : [])));
  return { ...tree, parent, favorites: [...new Set(tree.favorites.map((x) => (x === id ? path : x)))] };
}

/** 그 글이 놓인 묶음까지 펼칩니다. */
export function reveal(tree: Tree, category: string, series?: string): Tree {
  const open = [`open:${category}`, ...(series ? [`open:series:${series}`] : [])];
  return { ...tree, closed: [...new Set([...tree.closed.filter((x) => x !== 's:blog'), ...open])] };
}

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
export const toggleClosed = (tree: Tree, id: string): Tree => ({ ...tree, closed: flip(tree.closed, id) });
export const toggleFavorite = (tree: Tree, id: string): Tree => ({ ...tree, favorites: flip(tree.favorites, id) });

export const readTree = async (): Promise<Tree> => ({ ...EMPTY_TREE, ...(await kvGet<Tree>(KEY)) });
export const saveTree = (tree: Tree) => kvSet(KEY, tree);

/** 아직 비어 있어도 지우면 안 되는 페이지. 안에 다른 페이지가 있거나 즐겨찾기한 페이지입니다. */
export async function keptPages() {
  const tree = await readTree();
  return new Set([...Object.values(tree.parent), ...tree.favorites]);
}
