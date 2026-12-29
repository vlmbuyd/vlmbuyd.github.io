'use client';

/** 창 맨 위의 탭 줄. 탭을 끌어 순서를 바꾸고, 사이드바의 글이나 나란히 놓인 칸을 끌어다 놓으면 그 자리에 새 탭이 생깁니다. */
import { useLayoutEffect, useRef, useState, type DragEvent } from 'react';
import clsx from 'clsx';
import { keyLabel } from '../editor/keys';
import { calm } from '../lib/leave';
import type { Desk, Spot, View } from './desk';
import Icon, { type IconName } from './icons';
import s from './workspace.module.css';

export type Named = (view: View) => { label: string; icon: IconName };

/** 자리가 바뀐 탭은 있던 곳에서 미끄러져 오고, 새 탭은 옆에서 나타납니다. */
function useGlide(order: string) {
  const strip = useRef<HTMLDivElement>(null);
  const was = useRef<Map<string, number> | null>(null);
  useLayoutEffect(() => {
    const tabs = [...(strip.current?.querySelectorAll<HTMLElement>('[data-tab]') ?? [])];
    const now = new Map(tabs.map((el) => [el.dataset.tab!, el.offsetLeft]));
    const before = was.current;
    was.current = now;
    if (!before || calm()) return;
    for (const el of tabs) {
      const from = before.get(el.dataset.tab!);
      const by = from == null ? -14 : from - now.get(el.dataset.tab!)!;
      if (by) el.animate([{ translate: `${by}px 0`, ...(from == null ? { opacity: 0 } : {}) }, { translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    }
  }, [order]);
  return strip;
}

type Props = {
  desk: Desk;
  named: Named;
  /** 무언가를 끌고 있는지, 그 자리에 놓을 수 있는지 */
  holding: boolean;
  fits: (spot: Spot) => boolean;
  onDrop: (spot: Spot) => void;
  onHold: (e: DragEvent, tab: string) => void;
  onPick: (tab: string) => void;
  onClose: (tab: string) => void;
  onNew: () => void;
  /** 사이드바를 접어 두었을 때만 있습니다. */
  onSide?: () => void;
};

export default function TabStrip({ desk, named, holding, fits, onDrop, onHold, onPick, onClose, onNew, onSide }: Props) {
  const strip = useGlide(desk.tabs.map((t) => t.id).join());
  const [mark, setMark] = useState<{ strip: number; left: number } | null>(null);
  const spotAt = (e: DragEvent) => {
    const tabs = [...strip.current!.querySelectorAll<HTMLElement>('[data-tab]')];
    const at = tabs.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return e.clientX < r.left + r.width / 2;
    });
    const index = at < 0 ? tabs.length : at;
    const last = tabs.at(-1)!;
    return { strip: index, left: tabs[index] ? tabs[index].offsetLeft - 2 : last.offsetLeft + last.offsetWidth + 1 };
  };
  // 고른 탭이 가려져 있으면 닫는 단추까지 보이게 넘깁니다. 탭이 미끄러지는 중이라 화면이 아니라 놓일 자리로 셉니다.
  useLayoutEffect(() => {
    const row = strip.current;
    const tab = row?.querySelector<HTMLElement>(`[data-tab="${desk.on}"]`);
    if (row && tab) row.scrollLeft = Math.min(tab.offsetLeft, Math.max(row.scrollLeft, tab.offsetLeft + tab.offsetWidth - row.clientWidth));
  }, [desk.on, desk.tabs.length, strip]);

  return (
    <div
      className={clsx(s.strip, holding && s.holding)}
      onDragOver={(e) => {
        if (!holding) return;
        const at = spotAt(e);
        const ok = fits(at);
        setMark(ok ? at : null);
        if (!ok) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setMark(null)}
      onDrop={(e) => {
        setMark(null);
        if (!holding) return;
        e.preventDefault();
        onDrop({ strip: spotAt(e).strip });
      }}
    >
      {/* 창을 옮기는 자리(app-region: drag)는 문서에서 뒤에 있는 것이 이깁니다. 단추가 탭 줄보다 앞에 있으면 눌러도 창만 움직입니다. */}
      {onSide && <button type="button" id="show-sidebar" className={clsx(s.icon, s.show)} aria-label="사이드바 보이기" title={`사이드바 보이기 ${keyLabel('⌘\\')}`} onClick={onSide}><Icon name="sidebar" /></button>}
      <div ref={strip} className={s.tabs} role="tablist" aria-label="탭" onWheel={(e) => { if (!e.deltaX) e.currentTarget.scrollLeft += e.deltaY; }}>
        {desk.tabs.map((t) => {
          const { label, icon } = named(t.panes.find((p) => p.id === t.on)!.view);
          const names = t.panes.map((p) => named(p.view).label).join(', ');
          return (
            <div
              key={t.id}
              data-tab={t.id}
              className={clsx(s.tab, t.id === desk.on && s.on)}
              draggable
              onDragStart={(e) => onHold(e, t.id)}
              onAuxClick={(e) => e.button === 1 && onClose(t.id)}
            >
              <button type="button" role="tab" aria-selected={t.id === desk.on} className={s.tabName} title={names} onClick={() => onPick(t.id)}>
                <Icon name={t.panes.length > 1 ? 'split' : icon} size={15} />
                <span>{label}</span>
                {t.panes.length > 1 && <small aria-label={`${t.panes.length}개를 나란히 보고 있어요`}>{t.panes.length}</small>}
              </button>
              <button type="button" className={s.tabClose} aria-label={`${label} 탭 닫기`} title={`탭 닫기 ${keyLabel('⌘W')}`} onClick={() => onClose(t.id)}><Icon name="close" size={13} /></button>
            </div>
          );
        })}
        {mark && <i className={s.tabMark} style={{ translate: `${mark.left}px 0` }} />}
      </div>
      <button type="button" id="new-tab" className={s.icon} aria-label="새 탭" title={`새 탭 ${keyLabel('⌘T')}`} onClick={onNew}><Icon name="plus" size={16} /></button>
    </div>
  );
}
