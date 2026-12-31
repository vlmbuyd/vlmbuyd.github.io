'use client';

/**
 * 탭 하나의 칸들을 옆으로 나란히 놓습니다. 한 번 연 탭은 숨겨만 두어서, 돌아오면 보던 자리와 되돌리기 기록이 그대로 있습니다.
 * 칸은 만든 차례대로 그리고 보이는 순서는 CSS 의 order 로 바꿉니다. 자리를 옮길 때마다 다시 그리면 쓰던 편집기가 새로 열립니다.
 */
import { useLayoutEffect, useRef, useState, type DragEvent, type ReactNode, type RefObject } from 'react';
import clsx from 'clsx';
import { calm } from '../lib/leave';
import { sheetOpen } from './sheets';
import { fits, mate, tabNow, type Desk, type Held, type Pane, type Side, type Spot } from './desk';
import type { Named } from './TabStrip';
import Icon from './icons';
import s from './workspace.module.css';

const WORDS: Record<Side | 'here', string> = { left: '왼쪽에 나란히', right: '오른쪽에 나란히', here: '이 칸에서 열기' };
const KEYS: Record<string, number> = { ArrowLeft: -0.04, ArrowRight: 0.04 };

type Props = {
  desk: Desk;
  named: Named;
  held: Held | null;
  /** 지금 칸이 창에서 차지한 자리를 적어 둘 곳. 채팅과 퇴고 창이 그 칸의 구석에 놓입니다. */
  root: RefObject<HTMLElement | null>;
  onDrop: (spot: Spot) => void;
  onHold: (e: DragEvent, pane: string) => void;
  onFocus: (pane: string) => void;
  onClose: (pane: string) => void;
  onResize: (left: string, share: number) => void;
  children: (pane: Pane, shown: boolean, active: boolean) => ReactNode;
};

export default function Stage({ desk, named, held, root, onDrop, onHold, onFocus, onClose, onResize, children }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const tab = tabNow(desk);
  const split = tab.panes.length > 1;

  /* 한 번이라도 본 탭의 칸만, 처음 그린 차례대로 */
  const met = useRef<string[]>([]);
  const all = desk.tabs.flatMap((t) => t.panes.map((pane, at) => ({ tab: t, pane, at })));
  met.current = [...met.current.filter((id) => all.some((x) => x.pane.id === id)), ...tab.panes.map((p) => p.id).filter((id) => !met.current.includes(id))];
  const alive = met.current.map((id) => all.find((x) => x.pane.id === id)!);
  const box = (id: string) => stage.current?.querySelector<HTMLElement>(`[data-box="${id}"]`);

  // 칸이 들고 날 때 남은 칸은 있던 자리에서 미끄러져 오고, 새 칸은 옆에서 나타납니다.
  const was = useRef<{ tab: string; at: Map<string, number> } | null>(null);
  const order = tab.panes.map((p) => p.id).join();
  useLayoutEffect(() => {
    const now = new Map(order.split(',').map((id) => [id, box(id)?.offsetLeft ?? 0]));
    const before = was.current;
    was.current = { tab: tab.id, at: now };
    if (before?.tab !== tab.id || calm()) return;
    for (const [id, left] of now) {
      const from = before.at.get(id);
      const by = from == null ? 36 : from - left;
      if (by) box(id)?.animate([{ translate: `${by}px 0`, ...(from == null ? { opacity: 0 } : {}) }, { translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    }
  }, [order, tab.id]);

  useLayoutEffect(() => {
    const el = box(tab.on);
    const space = root.current;
    if (!el || !space) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      space.style.setProperty('--pane-right', `${Math.round(innerWidth - r.right)}px`);
      space.style.setProperty('--pane-width', `${Math.round(r.width)}px`);
      window.dispatchEvent(new Event('desktop:arranged'));
    };
    // 미끄러지는 동안의 자리가 아니라 놓인 자리를 잽니다.
    const place = () => {
      const moving = el.getAnimations();
      if (moving.length) void Promise.allSettled(moving.map((a) => a.finished)).then(fit);
      fit();
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el);
    watch.observe(stage.current!);
    return () => watch.disconnect();
  }, [order, tab.on, root]);

  // 숨긴 칸은 스크롤이 맨 위로 돌아가서, 보던 자리를 적어 두었다가 되돌립니다.
  const rolled = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    for (const id of order.split(',')) {
      const view = box(id)?.querySelector<HTMLElement>('[data-pane]');
      if (view) view.scrollTop = rolled.current.get(id) ?? 0;
    }
    // 칸을 더하거나 옮길 때는 보던 자리가 그대로라 탭을 바꿀 때만 봅니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab.id]);

  // 탭이나 칸을 옮기면 그 칸에서 쓰던 자리로 커서를 돌려놓습니다.
  const touched = useRef(new Map<string, HTMLElement>());
  useLayoutEffect(() => {
    const last = touched.current.get(tab.on);
    const here = document.activeElement;
    if (!last?.isConnected || box(tab.on)?.contains(here) || sheetOpen()) return;
    last.focus({ preventScroll: true });
  }, [tab.on]);

  /* ── 끌어다 놓기 ── */

  const [spot, setSpot] = useState<{ pane: string; side: Side | 'here' } | null>(null);
  const spotAt = (x: number) => {
    const p = tab.panes.find((x_) => x < box(x_.id)!.getBoundingClientRect().right) ?? tab.panes.at(-1)!;
    const r = box(p.id)!.getBoundingClientRect();
    const share = (x - r.left) / r.width;
    // 글은 가운데에 놓으면 그 칸에서 열리고, 탭과 칸, 이미 이 탭에 있는 글은 늘 양옆 가운데 가까운 쪽에 놓입니다.
    const edge = held && fits(desk, held, { pane: p.id, side: 'here' }) ? 0.3 : 0.5;
    return { pane: p.id, side: share < edge ? 'left' as const : share >= 1 - edge ? 'right' as const : 'here' as const };
  };
  const hint = () => {
    const el = held && spot && box(spot.pane);
    if (!el) return null;
    const half = spot.side === 'here' ? 1 : 0.5;
    return { left: el.offsetLeft + (spot.side === 'right' ? el.offsetWidth / 2 : 0), width: el.offsetWidth * half };
  };
  const mark = hint();
  /** 보고 있는 탭을 제 화면에 놓을 때 반대쪽에 설 글 */
  const beside = mark && mate(desk, held!, spot!);
  const besideName = beside && (beside[0].id ? beside.map((p) => named(p.view).label).join(', ') : '함께 볼 글 고르기');

  /* ── 경계 끌기 ── */

  const drag = (e: React.PointerEvent<HTMLElement>, at: number) => {
    if (e.button) return;
    e.preventDefault();
    const bar: HTMLElement = e.currentTarget;
    const [a, b] = [tab.panes[at], tab.panes[at + 1]];
    const [left, right] = [box(a.id)!, box(b.id)!];
    const from = left.getBoundingClientRect().left;
    const width = left.offsetWidth + right.offsetWidth;
    const both = a.size + b.size;
    let share = left.offsetWidth / width;
    const stop = new AbortController();
    bar.setPointerCapture(e.pointerId);
    // 끄는 동안에는 폭만 바꾸고, 놓을 때 한 번 적어 둡니다.
    bar.addEventListener('pointermove', (m) => {
      share = Math.min(0.85, Math.max(0.15, (m.clientX - from) / width));
      left.style.flexGrow = String(both * share);
      right.style.flexGrow = String(both * (1 - share));
    }, { signal: stop.signal });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) bar.addEventListener(end, () => {
      if (stop.signal.aborted) return;
      stop.abort();
      onResize(a.id, share);
    }, { signal: stop.signal });
  };
  const nudge = (at: number, by: number) => {
    const [a, b] = [tab.panes[at], tab.panes[at + 1]];
    onResize(a.id, a.size / (a.size + b.size) + by);
  };

  return (
    <div ref={stage} className={clsx(s.stage, split && s.split)}>
      {alive.map(({ tab: t, pane, at }) => {
        const shown = t.id === tab.id;
        const active = shown && pane.id === tab.on;
        const { label, icon } = named(pane.view);
        return (
          <section
            key={pane.id}
            data-box={pane.id}
            className={clsx(s.pane, active && s.on)}
            hidden={!shown}
            aria-label={split && shown ? label : undefined}
            style={{ order: at * 2, flexGrow: pane.size }}
            onPointerDownCapture={() => onFocus(pane.id)}
            onFocusCapture={(e) => {
              touched.current.set(pane.id, e.target as HTMLElement);
              onFocus(pane.id);
            }}
          >
            {t.panes.length > 1 && (
              <header className={s.paneHead} draggable onDragStart={(e) => onHold(e, pane.id)}>
                <Icon name={icon} size={14} />
                <span title={label}>{label}</span>
                <button type="button" className={s.tabClose} aria-label={`${label} 칸 닫기`} title="칸 닫기" onClick={() => onClose(pane.id)}><Icon name="close" size={13} /></button>
              </header>
            )}
            <div className={s.view} data-pane={pane.id} onScroll={(e) => e.target === e.currentTarget && e.currentTarget.checkVisibility() && rolled.current.set(pane.id, e.currentTarget.scrollTop)}>{children(pane, shown, active)}</div>
          </section>
        );
      })}
      {tab.panes.slice(0, -1).map((p, at) => (
        <div
          key={`after-${p.id}`}
          className={s.divider}
          style={{ order: at * 2 + 1 }}
          role="separator"
          aria-orientation="vertical"
          aria-label="칸 폭 바꾸기"
          aria-valuenow={Math.round((p.size / (p.size + tab.panes[at + 1].size)) * 100)}
          tabIndex={0}
          title="끌어서 폭을 바꾸고, 두 번 누르면 똑같이 나눠요"
          onPointerDown={(e) => drag(e, at)}
          onDoubleClick={() => onResize(p.id, 0.5)}
          onKeyDown={(e) => {
            if (!KEYS[e.key]) return;
            e.preventDefault();
            nudge(at, KEYS[e.key]);
          }}
        />
      ))}
      {held && (
        <div
          className={s.dropLayer}
          onDragOver={(e) => {
            const next = spotAt(e.clientX);
            const ok = fits(desk, held, next);
            if (next.pane !== spot?.pane || next.side !== spot?.side || !ok) setSpot(ok ? next : null);
            if (!ok) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          }}
          onDragLeave={() => setSpot(null)}
          onDrop={(e) => {
            e.preventDefault();
            setSpot(null);
            const at = spotAt(e.clientX);
            if (fits(desk, held, at)) onDrop(at);
          }}
        >
          {mark && beside && <div className={clsx(s.dropHint, s.beside)} style={{ ...mark, left: spot!.side === 'right' ? mark.left - mark.width : mark.left + mark.width }}><span>{besideName}</span></div>}
          {mark && <div className={s.dropHint} data-to={spot!.side} style={mark}><span>{WORDS[spot!.side]}</span></div>}
        </div>
      )}
    </div>
  );
}
