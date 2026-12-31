'use client';
/**
 * 글 속 컨셉 맵을 살립니다. 사이트에 하나만 둡니다. (layout.tsx)
 *
 * 마크다운 렌더러가 내보내는 지도는 두 가지입니다.
 * - ```canvas 블록: 지도 데이터가 figure 의 data-concept-map 에 들어 있습니다.
 * - 올려 둔 지도를 끼운 링크(pageLinks.ts): data-map-src 에 적힌 자리에서 받아 옵니다.
 * 화면에 가까워지면 밑그림을 실제 지도로 바꿔, 그 자리에서 끌어 옮기고 확대할 수 있게 합니다.
 * '크게 보기' 를 누르면 지도 화면(ConceptCanvas)이 전체 화면으로 열리고, 뒤로 가기나 '글로 돌아가기' 로 닫으면 읽던 자리로 돌아옵니다.
 *
 * 글 페이지뿐 아니라 글쓰기 편집기의 미리보기처럼 나중에 그려지는 본문도 알아봅니다.
 * 편집기 본문 안의 지도는 편집기가 따로 다룹니다. (studio/write/editor/mapView.ts, pageLinkView.ts)
 */
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { leave } from '@/scripts/unfold';
import { track } from '@/scripts/analytics';
import { mapFromElement, mapTitle, type ConceptMap } from '@/lib/conceptMap';
import { lockPage, openLayer, type Layer } from '@/lib/historyLayer';
import type { Canvas } from '@/app/maps/model';
import type { Concept } from '@/app/maps/concepts';
import type { InlineMapHandle } from './ConceptMapView';
import c from './ConceptMaps.module.css';

const ConceptCanvas = dynamic(() => import('@/app/maps/ConceptCanvas'), {
  ssr: false,
  loading: () => <p className={c.loading}>지도를 펼치는 중이에요</p>,
});

const READY = 'mapReady';
const EXPAND = 'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5M3.4 3.4l6 6M20.6 3.4l-6 6M3.4 20.6l6-6M20.6 20.6l-6-6';

const FIT = 'M4 9V4h5M15 4h5v5M4 15v5h5M20 15v5h-5';
const FIG = 'figure.concept-map:is([data-concept-map], [data-map-src])';

/** 지도 화면을 여는 데 필요한 것. 끼운 지도는 지도 페이지와 같은 설명과 구역도 함께 받습니다. */
type Loaded = { map: ConceptMap; id?: string; title: string; series?: string; book?: string; concepts?: Record<string, Concept> };
const files = new Map<string, Promise<Loaded>>();

function loadMap(fig: HTMLElement): Promise<Loaded> {
  const src = fig.dataset.mapSrc;
  if (!src) {
    const map = mapFromElement(fig);
    return map ? Promise.resolve({ map, title: mapTitle(map) }) : Promise.reject(new Error('지도를 읽지 못했어요.'));
  }
  let file = files.get(src);
  if (!file) {
    file = fetch(src)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then(({ canvas, ...rest }) => ({ ...rest, map: { ...canvas, title: rest.title } }) as Loaded);
    file.catch(() => files.delete(src));
    files.set(src, file);
  }
  return file;
}

const ICON = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

/** 지도 칸 오른쪽 아래의 단추들 */
function tools(title: string) {
  const bar = document.createElement('div');
  bar.className = 'concept-map-tools';
  const add = (label: string, act: string, html: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.mapAct = act;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.innerHTML = html;
    bar.append(b);
    return b;
  };
  add('축소', 'out', ICON('M4.5 12.2q7-.5 15-.2'));
  add('확대', 'in', ICON('M4.5 12.2q7-.5 15-.2M12.1 4.5q-.4 7 .1 15'));
  add('지도 전체 보기', 'fit', ICON(FIT));
  add(`${title} 크게 보기`, 'open', ICON(EXPAND) + '크게 보기').dataset.conceptMapOpen = '';
  return bar;
}

type Open = { loaded?: Loaded; title: string; trigger: HTMLElement; layer: Layer; unlock: () => void };

export default function ConceptMaps() {
  const pathname = usePathname();
  const [open, setOpen] = useState<Open | null>(null);
  const openRef = useRef<Open | null>(null);
  openRef.current = open;
  const layerRef = useRef<HTMLDivElement | null>(null);

  /** 창을 닫고 누른 자리로 손을 돌려놓습니다. fromHistory 면 이미 뒤로 가기로 기록이 돌아간 뒤입니다. */
  const close = useCallback((fromHistory = false) => {
    const o = openRef.current;
    if (!o) return;
    if (!fromHistory) o.layer.close();
    leave(layerRef.current, () => {
      o.unlock();
      setOpen(null);
      requestAnimationFrame(() => o.trigger.isConnected && o.trigger.focus({ preventScroll: true }));
    });
  }, []);

  useEffect(() => {
    const live = new Map<HTMLElement, InlineMapHandle>();
    const near = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const fig = e.target as HTMLElement;
          near.unobserve(fig);
          const host = fig.querySelector<HTMLElement>('.concept-map-view');
          if (!host) continue;
          // 받지 못하면 밑그림을 그대로 두고, 지도 페이지로 가는 링크는 언제나 남아 있습니다.
          Promise.all([import('./ConceptMapView'), loadMap(fig)])
            .then(([{ mountInlineMap }, { map, concepts }]) => {
              if (fig.isConnected && !live.has(fig)) live.set(fig, mountInlineMap(host, map, { road: !!concepts }));
            })
            .catch(() => {});
        }
      },
      { rootMargin: '400px 0px' },
    );

    const scan = () => {
      for (const [fig, { off }] of live) {
        if (!fig.isConnected) {
          off();
          live.delete(fig);
        }
      }
      document.querySelectorAll<HTMLElement>(FIG).forEach((fig) => {
        if (fig.dataset[READY] != null || fig.closest('.ProseMirror')) return;
        fig.dataset[READY] = '';
        const map = mapFromElement(fig);
        if (!fig.dataset.mapSrc && !map?.nodes.length) return;
        fig.append(tools(fig.dataset.mapTitle || (map ? mapTitle(map) : '컨셉 맵')));
        near.observe(fig);
      });
    };

    let queued = 0;
    const later = () => {
      if (!queued) queued = requestAnimationFrame(() => ((queued = 0), scan()));
    };
    scan();
    const watch = new MutationObserver(later);
    watch.observe(document.body, { childList: true, subtree: true });

    const open = (fig: HTMLElement, trigger: HTMLElement) => {
      if (openRef.current) return;
      // 기록 한 칸은 누르는 순간에 더합니다. 뒤로 가기를 누르면 창만 닫힙니다.
      const layer = openLayer('concept-map', () => close(true));
      const next: Open = { title: fig.dataset.mapTitle ?? '컨셉 맵', trigger, layer, unlock: lockPage('concept-map-locked') };
      openRef.current = next;
      setOpen(next);
      loadMap(fig)
        .then((loaded) => setOpen((o) => o && o.trigger === trigger ? { ...o, loaded } : o))
        .catch(() => close());
      track('concept_map_open', { page: location.pathname });
    };
    const onClick = (e: MouseEvent) => {
      const at = e.target as HTMLElement;
      const fig = at.closest<HTMLElement>(FIG);
      const act = at.closest<HTMLElement>('[data-map-act]')?.dataset.mapAct;
      if (!fig || fig.closest('.ProseMirror')) return;
      if (act) {
        e.preventDefault();
        if (act === 'open') return open(fig, at.closest<HTMLElement>('[data-map-act]')!);
        const map = live.get(fig);
        if (act === 'fit') map?.fit();
        else map?.zoom(act === 'in' ? 1.45 : 1 / 1.45);
      } else if (at.closest('.concept-map-view')) {
        // 손가락으로는 한 번 누른 뒤부터 지도가 움직입니다. 그 전에는 글이 스크롤됩니다.
        fig.dataset.mapOn = '';
      }
    };
    /** 지도 밖을 누르면 손가락이 다시 글을 넘깁니다. */
    const onDown = (e: PointerEvent) => {
      document.querySelectorAll<HTMLElement>('figure.concept-map[data-map-on]').forEach((fig) => {
        if (!fig.contains(e.target as Node)) delete fig.dataset.mapOn;
      });
    };
    /** 휠은 글을 넘기는 데 쓰고, ctrl 을 누르거나 두 손가락을 벌릴 때만 지도를 확대합니다. */
    const onWheel = (e: WheelEvent) => {
      const at = e.target as HTMLElement;
      if (!e.ctrlKey && !e.metaKey && at.closest?.(`${FIG} .concept-map-view`) && !at.closest('.ProseMirror')) e.stopPropagation();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('wheel', onWheel, { capture: true, passive: true });
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('wheel', onWheel, true);
      watch.disconnect();
      near.disconnect();
      cancelAnimationFrame(queued);
      live.forEach(({ off }) => off());
      // 다시 붙일 때(개발 모드의 두 번 실행 포함) 처음부터 살리도록 붙였던 것을 모두 거둡니다.
      document.querySelectorAll<HTMLElement>('figure.concept-map[data-map-ready]').forEach((fig) => {
        delete fig.dataset[READY];
        fig.querySelector('.concept-map-tools')?.remove();
      });
    };
  }, [close]);

  // 다른 페이지로 넘어가면 열려 있던 창을 거둡니다. 그 이동이 이미 기록을 옮겼으니 기록은 건드리지 않습니다.
  useEffect(() => {
    const o = openRef.current;
    if (!o) return;
    o.layer.dispose();
    o.unlock();
    setOpen(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!open) return null;
  return createPortal(
    <div
      className={c.layer}
      role="dialog"
      aria-modal="true"
      aria-label={(open.loaded?.title ?? open.title) + ' 크게 보기'}
      tabIndex={-1}
      onKeyDown={(e) => e.key === 'Escape' && e.target === e.currentTarget && close()}
      ref={(el) => {
        layerRef.current = el;
        // 창이 열리면 손을 창 안으로 옮겨, 키보드로도 바로 지도를 다룰 수 있게 합니다.
        if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
      }}
    >
      {open.loaded ? (
        <ConceptCanvas
          canvas={open.loaded.map as Canvas}
          id={open.loaded.id ?? 'post-map'}
          title={open.loaded.title}
          series={open.loaded.series ?? ''}
          book={open.loaded.book ?? ''}
          concepts={open.loaded.concepts}
          className={c.full}
          embed={{ back: '글로 돌아가기', onBack: () => close() }}
        />
      ) : (
        <p className={c.loading}>지도를 펼치는 중이에요</p>
      )}
    </div>,
    document.body,
  );
}
