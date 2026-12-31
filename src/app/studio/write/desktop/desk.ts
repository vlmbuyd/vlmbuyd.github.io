/**
 * 탭과 나란히 보기의 규칙. 탭 하나에 칸을 옆으로 넷까지 놓고, 칸마다 페이지나 화면 하나를 엽니다.
 * 그리는 일은 Workspace.tsx 와 TabStrip.tsx 가 하고, 여기서는 어디에 무엇이 열려 있는지만 다룹니다.
 */
export type View =
  /** 글쓰기 화면. 아무것도 열지 않은 새 탭이기도 합니다. */
  | { kind: 'home' }
  | { kind: 'page'; draft: string; path?: string }
  /** 올라간 글을 고치던 내용이 있어, 이어 쓸지 묻는 화면 */
  | { kind: 'resume'; path: string }
  /** at 이 바뀌면 같은 주소라도 다시 엽니다. */
  | { kind: 'site'; to: string; at?: number };
export type Pane = { id: string; view: View; size: number; /** 이 칸에서 앞서 본 것과, 뒤로 갔을 때 다시 앞으로 갈 것. 앱을 끄면 잊습니다. */ past?: View[]; next?: View[] };
export type Tab = { id: string; panes: Pane[]; /** 커서가 있는 칸 */ on: string };
export type Desk = { tabs: Tab[]; on: string; /** 바로 앞에 보던 탭 */ was?: string; closed: { at: number; tab: Tab }[] };
export type Side = 'left' | 'right';
/** 끌어 온 것: 사이드바의 페이지나 화면, 탭, 나란히 놓인 칸 */
export type Held = { view: View } | { tab: string } | { pane: string };
export type Spot = { pane: string; side: Side | 'here' } | { strip: number };

export const MOST_PANES = 4;
const MOST_CLOSED = 12;
const MOST_PAST = 30;
const HOME: View = { kind: 'home' };

let last = 0;
const id = () => `${Date.now().toString(36)}${(last++).toString(36)}`;
const pane = (view: View): Pane => ({ id: id(), view, size: 1 });
const tabOf = (panes: Pane[], on = panes[0].id): Tab => ({ id: id(), panes, on });
/** 칸이 들고 날 때는 폭을 똑같이 나눕니다. */
const even = (panes: Pane[]) => panes.map((p) => (p.size === 1 ? p : { ...p, size: 1 }));
const swap = (d: Desk, tab: Tab): Desk => ({ ...d, tabs: d.tabs.map((t) => (t.id === tab.id ? tab : t)) });
const put = <T,>(list: T[], at: number, ...items: T[]) => [...list.slice(0, at), ...items, ...list.slice(at)];

export function start(view: View = HOME): Desk {
  const tab = tabOf([pane(view)]);
  return { tabs: [tab], on: tab.id, closed: [] };
}
export const tabNow = (d: Desk) => d.tabs.find((t) => t.id === d.on)!;
export const paneNow = (d: Desk) => {
  const tab = tabNow(d);
  return tab.panes.find((p) => p.id === tab.on)!;
};
export const panesOf = (d: Desk) => d.tabs.flatMap((t) => t.panes);
export const tabWith = (d: Desk, paneId: string) => d.tabs.find((t) => t.panes.some((p) => p.id === paneId));
export const seek = (d: Desk, test: (v: View) => boolean) => panesOf(d).find((p) => test(p.view));

/** 탭을 옮겨 갔으면 떠나온 탭을 적어 둡니다. */
export const trail = (from: Desk, to: Desk): Desk => (from.on === to.on ? to : { ...to, was: from.on });
export const pickTab = (d: Desk, tab: string): Desk => (d.tabs.some((t) => t.id === tab) && d.on !== tab ? { ...d, on: tab } : d);
export function focusPane(d: Desk, paneId: string): Desk {
  const tab = tabWith(d, paneId);
  if (!tab || (d.on === tab.id && tab.on === paneId)) return d;
  return { ...swap(d, { ...tab, on: paneId }), on: tab.id };
}
/** 앞뒤 탭으로. 끝에서는 반대쪽 끝으로 돌아갑니다. */
export function stepTab(d: Desk, by: number): Desk {
  const at = d.tabs.findIndex((t) => t.id === d.on);
  return pickTab(d, d.tabs[(at + by + d.tabs.length) % d.tabs.length].id);
}
/** ⌘1 부터 ⌘8 은 그 자리의 탭, ⌘9 는 마지막 탭 */
export const nthTab = (d: Desk, n: number): Desk => pickTab(d, (n === 9 ? d.tabs.at(-1) : d.tabs[n - 1])?.id ?? d.on);

/** 같은 글의 주소만 바뀌거나 잠깐 묻고 지나가는 화면은 지나온 길에 남기지 않습니다. */
const moved = (p: Pane, view: View): Pane =>
  p.view.kind === 'resume' || (p.view.kind === 'home' && view.kind === 'home') || same(p.view, view) ? { ...p, view } : { ...p, view, past: [...(p.past ?? []), p.view].slice(-MOST_PAST), next: undefined };
/** 지금 칸에서 앞서 본 것으로 돌아가거나(-1) 다시 앞으로 갑니다(1). 그 사이 다른 칸에 열린 글은 건너뜁니다. */
export function travel(d: Desk, by: 1 | -1): Desk {
  const now = paneNow(d);
  const back = [...(now.past ?? [])];
  const ahead = [...(now.next ?? [])];
  const [from, to] = by < 0 ? [back, ahead] : [ahead, back];
  let view: View | undefined;
  while ((view = from.pop()) && view.kind !== 'home' && panesOf(d).some((p) => p.id !== now.id && same(p.view, view!)));
  if (!view) return d;
  to.push(now.view);
  const tab = tabNow(d);
  return swap(d, { ...tab, panes: tab.panes.map((p) => (p.id === now.id ? { ...p, view, past: back, next: ahead } : p)) });
}

/** 칸에 다른 것을 엽니다. 칸을 적지 않거나 그 사이 닫혔으면 지금 칸에 엽니다. */
export function show(d: Desk, view: View, paneId?: string): Desk {
  const target = (paneId && panesOf(d).find((p) => p.id === paneId)) || paneNow(d);
  const tab = tabWith(d, target.id)!;
  return swap(d, { ...tab, panes: tab.panes.map((p) => (p.id === target.id ? moved(p, view) : p)) });
}
/** 새 탭. 자리를 적지 않으면 맨 오른쪽에 쌓습니다. */
export function addTab(d: Desk, view: View = HOME, at = d.tabs.length): Desk {
  const tab = tabOf([pane(view)]);
  return { ...d, tabs: put(d.tabs, at, tab), on: tab.id };
}

/**
 * 이미 열려 있으면 그리로 가고, 아니면 새 탭으로 옆에 쌓습니다. 보던 글을 다른 글로 바꾸지 않습니다.
 * 아무것도 열지 않은 칸(from)에서 골랐을 때만 그 칸에 엽니다.
 */
export function stack(d: Desk, view: View, from = paneNow(d).id): Desk {
  const there = view.kind === 'home' ? d.tabs.find((t) => t.panes.length === 1 && t.panes[0].view.kind === 'home')?.panes[0] : seek(d, (v) => same(v, view));
  if (there) {
    const now = there.view.kind === 'page' ? d : show(d, view, there.id);
    return fill(now, view, from) ?? focusPane(now, there.id);
  }
  const blank = panesOf(d).find((p) => p.id === from && p.view.kind === 'home');
  return blank && view.kind !== 'home' ? focusPane(show(d, view, blank.id), blank.id) : addTab(d, view);
}

/** 나란히 놓인 빈 칸에서 고른 글이 다른 탭에 열려 있으면, 그 탭으로 떠나지 않고 이 칸으로 가져옵니다. */
export function fill(d: Desk, view: View, paneId: string): Desk | null {
  const tab = tabWith(d, paneId);
  const spot: Spot = { pane: paneId, side: 'here' };
  if (!tab || tab.panes.length < 2 || tab.panes.find((p) => p.id === paneId)!.view.kind !== 'home' || view.kind === 'home') return null;
  return seek(d, (v) => same(v, view)) && fits(d, { view }, spot) ? place(d, { view }, spot) : null;
}

/** 칸들을 지금 자리에서 뗍니다. 비게 된 탭은 닫은 탭으로 남기지 않고 없앱니다. */
function lift(d: Desk, ids: string[]): Desk {
  const tabs = d.tabs.flatMap((t) => {
    const panes = t.panes.filter((p) => !ids.includes(p.id));
    if (panes.length === t.panes.length) return [t];
    if (!panes.length) return [];
    const at = t.panes.findIndex((p) => p.id === t.on);
    return [{ ...t, panes: even(panes), on: panes.some((p) => p.id === t.on) ? t.on : panes[Math.min(at, panes.length - 1)].id }];
  });
  return { ...d, tabs };
}

/** 끌어 온 글이 이미 열려 있으면 하나 더 열지 않고, 열려 있는 칸이나 탭을 끄는 것으로 봅니다. */
function grip(d: Desk, held: Held, spot: Spot): Held {
  const there = 'view' in held && seek(d, (v) => same(v, held.view));
  if (!there) return held;
  const tab = tabWith(d, there.id)!;
  return tab.panes.length === 1 && ('strip' in spot || spot.side !== 'here') ? { tab: tab.id } : { pane: there.id };
}

/**
 * 보고 있는 탭을 그 탭의 화면에 놓을 때, 반대쪽에 설 탭. 바로 앞에 보던 탭, 없으면 왼쪽부터 가까운 탭입니다.
 * 설 탭이 없으면 고를 수 있게 빈 칸을 둡니다. 자기 화면에 놓는 것이 아니거나 나눌 수 없으면 null 입니다.
 */
export function mate(d: Desk, held: Held, spot: Spot): Pane[] | null {
  if ('strip' in spot || spot.side === 'here') return null;
  const self = tabWith(d, spot.pane);
  const what = grip(d, held, spot);
  if (!self || self.panes.length > 1 || !('tab' in what) || what.tab !== self.id) return null;
  const at = d.tabs.indexOf(self);
  const near = d.tabs.filter((t) => t !== self && t.panes.length < MOST_PANES).sort((a, b) => Math.abs(d.tabs.indexOf(a) - at) - Math.abs(d.tabs.indexOf(b) - at));
  const other = near.find((t) => t.id === d.was) ?? near[0];
  if (other) return other.panes;
  return self.panes[0].view.kind === 'home' ? null : [BLANK];
}
/** 아직 놓지 않은 빈 칸. 놓을 때 새로 만듭니다. */
const BLANK: Pane = { id: '', view: HOME, size: 1 };

/** 그 자리에 놓을 수 있는지. 놓아도 달라지지 않는 자리면 거짓입니다. */
export function fits(d: Desk, from: Held, spot: Spot): boolean {
  if (mate(d, from, spot)) return true;
  const held = grip(d, from, spot);
  if ('strip' in spot) return !('pane' in held) || (tabWith(d, held.pane)?.panes.length ?? 0) > 1;
  const tab = tabWith(d, spot.pane);
  if (!tab) return false;
  if ('tab' in held && held.tab === tab.id) return false;
  if ('pane' in held && held.pane === spot.pane) return false;
  if (spot.side === 'here') return 'view' in held || ('view' in from && 'pane' in held && !tab.panes.some((p) => p.id === held.pane));
  if ('pane' in held && tab.panes.some((p) => p.id === held.pane)) {
    const at = tab.panes.findIndex((p) => p.id === spot.pane);
    return tab.panes[at + (spot.side === 'left' ? -1 : 1)]?.id !== held.pane;
  }
  const more = 'tab' in held ? (d.tabs.find((t) => t.id === held.tab)?.panes.length ?? 0) : 1;
  return more > 0 && tab.panes.length + more <= MOST_PANES;
}

/** 끌어 온 것을 놓습니다. 놓을 수 없으면 그대로 둡니다. */
export function place(d: Desk, from: Held, spot: Spot): Desk {
  if (!fits(d, from, spot)) return d;
  const beside = mate(d, from, spot);
  if (beside && 'side' in spot) {
    // 보던 탭은 제자리에 남고, 짝이 된 탭이 그리로 들어옵니다.
    const self = tabWith(d, spot.pane)!;
    const others = beside[0] === BLANK ? [pane(HOME)] : beside;
    const panes = even(spot.side === 'right' ? [...others, ...self.panes] : [...self.panes, ...others]);
    const tabs = d.tabs.filter((t) => t === self || !t.panes.some((p) => others.includes(p)));
    // 빈 칸이 생기면 바로 고를 수 있게 커서를 그리로 옮깁니다.
    return swap({ ...d, tabs, on: self.id }, { ...self, panes, on: (others.find((p) => p.view.kind === 'home') ?? self.panes[0]).id });
  }
  const held = grip(d, from, spot);
  if ('strip' in spot) {
    if ('view' in held) return addTab(d, held.view, spot.strip);
    if ('tab' in held) {
      const from = d.tabs.findIndex((t) => t.id === held.tab);
      if (from < 0) return d;
      const rest = d.tabs.filter((t) => t.id !== held.tab);
      return { ...d, tabs: put(rest, spot.strip > from ? spot.strip - 1 : spot.strip, d.tabs[from]) };
    }
    const moved = panesOf(d).find((p) => p.id === held.pane)!;
    const tab = tabOf(even([moved]));
    return { ...d, tabs: put(lift(d, [moved.id]).tabs, spot.strip, tab), on: tab.id };
  }
  if (spot.side === 'here') {
    if ('view' in held) return focusPane(show(d, held.view, spot.pane), spot.pane);
    // 열려 있던 칸을 되돌리기 기록까지 그대로 옮겨 오고, 비켜난 글은 뒤로 가기에 남깁니다.
    const moved = panesOf(d).find((p) => 'pane' in held && p.id === held.pane);
    if (!moved) return d;
    const base = lift(d, [moved.id]);
    const tab = tabWith(base, spot.pane)!;
    const old = tab.panes.find((p) => p.id === spot.pane)!;
    const past = [...(old.past ?? []), ...(old.view.kind === 'home' || old.view.kind === 'resume' ? [] : [old.view])].slice(-MOST_PAST);
    return { ...swap(base, { ...tab, panes: tab.panes.map((p) => (p === old ? { ...moved, size: old.size, past, next: undefined } : p)), on: moved.id }), on: tab.id };
  }
  const moved = 'view' in held ? [pane(held.view)] : 'tab' in held ? d.tabs.find((t) => t.id === held.tab)!.panes : panesOf(d).filter((p) => p.id === held.pane);
  const focus = 'tab' in held ? d.tabs.find((t) => t.id === held.tab)!.on : moved[0].id;
  const base = 'view' in held ? d : lift(d, moved.map((p) => p.id));
  const tab = tabWith(base, spot.pane)!;
  const at = tab.panes.findIndex((p) => p.id === spot.pane) + (spot.side === 'right' ? 1 : 0);
  return { ...swap(base, { ...tab, panes: even(put(tab.panes, at, ...moved)), on: focus }), on: tab.id };
}

export function closeTab(d: Desk, tab: string): Desk {
  const at = d.tabs.findIndex((t) => t.id === tab);
  if (at < 0) return d;
  const gone = d.tabs[at];
  const tabs = d.tabs.filter((t) => t.id !== tab);
  // 아무것도 열지 않은 탭은 되살릴 것이 없습니다.
  const closed = gone.panes.some((p) => p.view.kind !== 'home') ? [...d.closed, { at, tab: gone }].slice(-MOST_CLOSED) : d.closed;
  if (!tabs.length) return { ...start(), closed };
  return { tabs, on: d.on === tab ? tabs[Math.min(at, tabs.length - 1)].id : d.on, closed };
}
/** 지금 탭만 남깁니다. 닫은 탭은 하나씩 되살릴 수 있습니다. */
export const closeOthers = (d: Desk): Desk => d.tabs.filter((t) => t.id !== d.on).reduceRight((x, t) => closeTab(x, t.id), d);
/** 칸을 닫습니다. 그 탭의 마지막 칸이면 탭을 닫습니다. */
export function closePane(d: Desk, paneId: string): Desk {
  const tab = tabWith(d, paneId);
  if (!tab) return d;
  if (tab.panes.length < 2) return closeTab(d, tab.id);
  const at = tab.panes.findIndex((p) => p.id === paneId);
  const gone = tab.panes[at];
  const closed = gone.view.kind === 'home' ? d.closed : [...d.closed, { at: d.tabs.indexOf(tab) + 1, tab: tabOf([{ ...gone, size: 1 }]) }].slice(-MOST_CLOSED);
  return { ...lift(d, [paneId]), closed };
}
/** 마지막으로 닫은 탭을 있던 자리에 되살립니다. 그 사이 다른 곳에 열린 페이지는 빼고, 남는 것이 없으면 그 앞의 탭을 봅니다. */
export function reopen(d: Desk): Desk {
  const back = d.closed.at(-1);
  if (!back) return d;
  const rest = { ...d, closed: d.closed.slice(0, -1) };
  const panes = back.tab.panes.filter((p) => p.view.kind === 'home' || !seek(d, (v) => same(v, p.view)));
  if (!panes.some((p) => p.view.kind !== 'home')) return reopen(rest);
  const fresh = panes.map((p) => ({ ...p, id: id() }));
  const at = panes.findIndex((p) => p.id === back.tab.on);
  const tab = tabOf(even(fresh), fresh[Math.max(0, at)].id);
  // 빈 탭만 남아 있었으면 그 자리에 엽니다.
  const empty = d.tabs.length === 1 && d.tabs[0].panes.every((p) => p.view.kind === 'home');
  return { ...rest, tabs: empty ? [tab] : put(d.tabs, Math.min(back.at, d.tabs.length), tab), on: tab.id };
}
/** 같은 글이나 화면인지. 블로그 화면은 앱에 하나뿐이라 주소가 달라도 같습니다. */
export function same(a: View, b: View) {
  if (a.kind === 'site' || b.kind === 'site') return a.kind === b.kind;
  const path = 'path' in a && a.path;
  if (path && 'path' in b && path === b.path) return true;
  return a.kind === 'page' && b.kind === 'page' && a.draft === b.draft;
}

/** 경계를 끌어 양옆 두 칸의 폭만 바꿉니다. share 는 두 칸을 더한 폭에서 왼쪽 칸의 몫입니다. */
export function resize(d: Desk, left: string, share: number): Desk {
  const tab = tabWith(d, left);
  const at = tab?.panes.findIndex((p) => p.id === left) ?? -1;
  if (!tab || !tab.panes[at + 1]) return d;
  const both = tab.panes[at].size + tab.panes[at + 1].size;
  const size = both * Math.min(0.85, Math.max(0.15, share));
  return swap(d, { ...tab, panes: tab.panes.map((p, i) => (i === at ? { ...p, size } : i === at + 1 ? { ...p, size: both - size } : p)) });
}

/** 저장해 둔 것을 읽습니다. 모양이 어긋난 칸은 버리고, 남는 것이 없으면 없다고 답합니다. */
export function load(raw: string | null): Desk | null {
  const str = (v: unknown): v is string => typeof v === 'string' && !!v;
  const readView = (v: Partial<Record<string, unknown>> | undefined): View | null => {
    if (v?.kind === 'home') return HOME;
    if (v?.kind === 'page' && str(v.draft)) return { kind: 'page', draft: v.draft, ...(str(v.path) ? { path: v.path } : {}) };
    if (v?.kind === 'resume' && str(v.path)) return { kind: 'resume', path: v.path };
    if (v?.kind === 'site' && str(v.to) && v.to.startsWith('/')) return { kind: 'site', to: v.to };
    return null;
  };
  const seen: View[] = [];
  const readTab = (t: Tab, unique: boolean): Tab[] => {
    const panes = (Array.isArray(t?.panes) ? t.panes : []).slice(0, MOST_PANES).flatMap((p): Pane[] => {
      const view = readView(p?.view);
      if (!view || !str(p.id) || (unique && view.kind !== 'home' && seen.some((x) => same(x, view)))) return [];
      if (unique) seen.push(view);
      return [{ id: p.id, view, size: p.size > 0 && p.size < 100 ? p.size : 1 }];
    });
    return panes.length && str(t.id) ? [{ id: t.id, panes, on: panes.some((p) => p.id === t.on) ? t.on : panes[0].id }] : [];
  };
  try {
    const v = JSON.parse(raw ?? '') as Desk;
    const tabs = v.tabs.flatMap((t) => readTab(t, true));
    if (!tabs.length) return null;
    const closed = (Array.isArray(v.closed) ? v.closed : []).flatMap((c) => readTab(c?.tab, false).map((tab) => ({ at: Number(c.at) || 0, tab })));
    return { tabs, on: tabs.some((t) => t.id === v.on) ? v.on : tabs[0].id, closed };
  } catch {
    return null;
  }
}
