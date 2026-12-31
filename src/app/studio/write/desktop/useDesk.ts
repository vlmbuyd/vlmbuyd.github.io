'use client';

/** 탭과 칸에 글을 여는 일. 무엇이 어디에 열려 있는지는 desk.ts 의 규칙을 따르고, 다시 켰을 때 이어지도록 이 Mac에 적어 둡니다. */
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { newDraft, postDraft, repoDraftOf, type SeriesNext } from '../lib/begin';
import { isSaved } from '../lib/drafts';
import { askPersist, listDrafts, type Draft } from '../lib/store';
import { addTab, fill, fits, focusPane, load, paneNow, place, same, seek, show, stack, start, trail, type Desk, type Spot, type View } from './desk';

const KEY = 'desktop:tabs';
/** 탭이 없던 0.9 까지 마지막에 쓰던 페이지를 적어 둔 자리 */
const LAST = 'desktop:last';

/** 어디에 열지. 적지 않으면 새 탭으로 옆에 쌓습니다. */
export type To = 'tab' | 'side' | { pane: string } | Spot;
/** ⌘ 를 누르거나 가운데 단추로 누르면 빈 칸에서도 새 탭, ⌥ 를 누르면 오른쪽에 나란히 */
export const toOf = (e: Pick<MouseEvent | KeyboardEvent, 'metaKey' | 'ctrlKey' | 'altKey'> & { button?: number }): To | undefined =>
  e.metaKey || e.ctrlKey || e.button === 1 ? 'tab' : e.altKey ? 'side' : undefined;

function first(): Desk {
  try {
    const kept = load(localStorage.getItem(KEY));
    if (kept) return kept;
    const last = localStorage.getItem(LAST);
    if (last) return start({ kind: 'page', draft: last });
  } catch {}
  return start();
}

/** 이미 열려 있으면 그리로 가고, 아니면 부탁한 자리에 엽니다. 같은 글을 두 곳에서 고치면 내용이 섞입니다. */
export function land(d: Desk, view: View, to?: To, from?: string): Desk {
  if (!to) return stack(d, view, from);
  const spot: Spot | null = to === 'side' ? { pane: paneNow(d).id, side: 'right' } : typeof to === 'object' && ('side' in to || 'strip' in to) ? to : null;
  const there = view.kind === 'home' ? undefined : seek(d, (v) => same(v, view));
  if (there) {
    const now = there.view.kind === 'page' ? d : show(d, view, there.id);
    if (spot && fits(now, { view }, spot)) {
      // 짝이 없어 빈 칸이 생겼으면 커서는 고를 칸에 둡니다.
      const next = place(now, { view }, spot);
      return paneNow(next).view.kind === 'home' ? next : focusPane(next, there.id);
    }
    return (typeof to === 'object' && !spot && 'pane' in to && fill(now, view, to.pane)) || focusPane(now, there.id);
  }
  if (spot) return fits(d, { view }, spot) ? place(d, { view }, spot) : addTab(d, view);
  if (to === 'tab') return addTab(d, view);
  return show(d, view, 'pane' in (to as object) ? (to as { pane: string }).pane : undefined);
}

export function useDesk(seriesNext: Record<string, SeriesNext>) {
  const [desk, setDesk] = useState(first);
  const now = useRef(desk);
  const change = useCallback((run: (d: Desk) => Desk) => {
    now.current = trail(now.current, run(now.current));
    setDesk(now.current);
  }, []);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(desk));
    } catch {}
  }, [desk]);
  useEffect(() => void askPersist(), []);

  // 한 칸에서 잇달아 누르면 마지막에 누른 글만 엽니다. 탭으로 여는 글은 모두 열되, 늦게 받은 글이 화면을 뺏지 않습니다.
  const turns = useRef(new Map<string, number>());
  /** 글을 받는 동안 다른 탭으로 옮겨 가도 누른 칸에서 열리게, 누른 순간의 칸을 잡아 둡니다. */
  const aim = useCallback((to?: To) => {
    const slot = typeof to === 'object' && 'pane' in to && !('side' in to) ? to.pane : '';
    const turn = (turns.current.get(slot) ?? 0) + 1;
    turns.current.set(slot, turn);
    const from = paneNow(now.current).id;
    setError('');
    return (view: View) => {
      const late = turns.current.get(slot) !== turn;
      if (!late) change((d) => land(d, view, to, from));
      else if (!slot) change((d) => ({ ...land(d, view, to), on: d.on }));
    };
  }, [change]);
  // 받는 동안 한 번 더 눌러도 같은 글을 두 번 받지 않습니다.
  const going = useRef(new Set<string>());
  const fetching = useCallback(async (path: string, get: () => Promise<Draft>) => {
    if (going.current.has(path)) return;
    going.current.add(path);
    setBusy(path);
    try {
      return await get();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      going.current.delete(path);
      setBusy((b) => (b === path ? '' : b));
    }
  }, []);

  const open = useCallback((view: View, to?: To) => aim(to)(view), [aim]);
  const openPost = useCallback(async (path: string, to?: To, fresh = false) => {
    const go = aim(to);
    const there = fresh ? undefined : seek(now.current, (v) => 'path' in v && v.path === path);
    if (there) return go(there.view);
    if (!fresh && (await listDrafts()).some((d) => d.path === path && isSaved(d))) return go({ kind: 'resume', path });
    const d = await fetching(path, () => postDraft(path));
    if (d) go({ kind: 'page', draft: d.id, path });
  }, [aim, fetching]);
  const openRepo = useCallback(async (path: string, to?: To) => {
    const go = aim(to);
    const d = await fetching(path, () => repoDraftOf(path, seriesNext));
    if (d) go({ kind: 'page', draft: d.id });
  }, [aim, fetching, seriesNext]);
  const create = useCallback(async (preset?: URLSearchParams, to?: To, page?: { title: string; body: string }) => {
    const go = aim(to);
    const d = await newDraft(seriesNext, preset, page);
    go({ kind: 'page', draft: d.id });
    return d;
  }, [aim, seriesNext]);
  /** 새 글을 올려 경로가 생기면, 열어 둔 칸에도 적어 두어 블로그 글 목록에서 눌렀을 때 그 칸으로 갑니다. */
  const learn = useCallback((drafts: Draft[]) => {
    const paths = new Map(drafts.map((d) => [d.id, d.path]));
    change((d) => {
      const late = d.tabs.flatMap((t) => t.panes).filter(({ view: v }) => v.kind === 'page' && paths.get(v.draft) && paths.get(v.draft) !== v.path);
      return late.reduce((x, p) => show(x, { ...p.view, path: paths.get((p.view as { draft: string }).draft) } as View, p.id), d);
    });
  }, [change]);

  return useMemo(() => ({ desk, now, change, busy, error, open, openPost, openRepo, create, learn }), [desk, change, busy, error, open, openPost, openRepo, create, learn]);
}
export type DeskState = ReturnType<typeof useDesk>;
