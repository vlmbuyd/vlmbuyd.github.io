'use client';
/**
 * 글 속 컨셉 맵을 살립니다. 사이트에 하나만 둡니다. (layout.tsx)
 *
 * 마크다운 렌더러가 ```canvas 블록을 밑그림과 데이터만 담은 figure 로 내보내면,
 * 여기서 화면에 가까워진 지도부터 실제 지도로 바꾸고 '크게 보기' 단추를 붙입니다.
 * 누르면 지도 화면(ConceptCanvas)과 같은 화면이 전체 화면으로 열리고, 뒤로 가기나 '글로 돌아가기' 로 닫으면 읽던 자리로 돌아옵니다.
 *
 * 글 페이지뿐 아니라 글쓰기 편집기의 미리보기처럼 나중에 그려지는 본문도 알아봅니다.
 * 편집기 본문 안의 지도는 편집기가 따로 다룹니다. (studio/write/editor/mapView.ts)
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
import c from './ConceptMaps.module.css';

const ConceptCanvas = dynamic(() => import('@/app/maps/ConceptCanvas'), {
  ssr: false,
  loading: () => <p className={c.loading}>지도를 펼치는 중이에요</p>,
});

const READY = 'mapReady';
const EXPAND = 'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5M3.4 3.4l6 6M20.6 3.4l-6 6M3.4 20.6l6-6M20.6 20.6l-6-6';

function openButton(title: string) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'concept-map-open';
  b.dataset.conceptMapOpen = '';
  b.setAttribute('aria-label', `${title} 크게 보기`);
  b.innerHTML = `<span class="concept-map-chip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EXPAND}"/></svg>크게 보기</span>`;
  return b;
}

type Open = { map: ConceptMap; trigger: HTMLElement; layer: Layer; unlock: () => void };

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
    const live = new Map<HTMLElement, () => void>();
    const near = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const fig = e.target as HTMLElement;
          near.unobserve(fig);
          const map = mapFromElement(fig);
          const host = fig.querySelector<HTMLElement>('.concept-map-view');
          if (!map || !host) continue;
          import('./ConceptMapView').then(({ mountInlineMap }) => {
            if (fig.isConnected && !live.has(fig)) live.set(fig, mountInlineMap(host, map));
          });
        }
      },
      { rootMargin: '400px 0px' },
    );

    const scan = () => {
      for (const [fig, off] of live) {
        if (!fig.isConnected) {
          off();
          live.delete(fig);
        }
      }
      document.querySelectorAll<HTMLElement>('figure.concept-map[data-concept-map]').forEach((fig) => {
        if (fig.dataset[READY] != null || fig.closest('.ProseMirror')) return;
        fig.dataset[READY] = '';
        const map = mapFromElement(fig);
        if (!map?.nodes.length) return;
        fig.append(openButton(mapTitle(map)));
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

    const onClick = (e: MouseEvent) => {
      const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-concept-map-open]');
      const fig = trigger?.closest<HTMLElement>('figure.concept-map');
      const map = fig && mapFromElement(fig);
      if (!trigger || !map || openRef.current) return;
      e.preventDefault();
      // 기록 한 칸은 누르는 순간에 더합니다. 뒤로 가기를 누르면 창만 닫힙니다.
      const layer = openLayer('concept-map', () => close(true));
      setOpen({ map, trigger, layer, unlock: lockPage('concept-map-locked') });
      track('concept_map_open', { page: location.pathname });
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      watch.disconnect();
      near.disconnect();
      cancelAnimationFrame(queued);
      live.forEach((off) => off());
      // 다시 붙일 때(개발 모드의 두 번 실행 포함) 처음부터 살리도록 붙였던 것을 모두 거둡니다.
      document.querySelectorAll<HTMLElement>('figure.concept-map[data-map-ready]').forEach((fig) => {
        delete fig.dataset[READY];
        fig.querySelector('[data-concept-map-open]')?.remove();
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
      aria-label={mapTitle(open.map) + ' 크게 보기'}
      tabIndex={-1}
      ref={(el) => {
        layerRef.current = el;
        // 창이 열리면 손을 창 안으로 옮겨, 키보드로도 바로 지도를 다룰 수 있게 합니다.
        if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
      }}
    >
      <ConceptCanvas
        canvas={open.map as Canvas}
        id="post-map"
        title={mapTitle(open.map)}
        series=""
        book=""
        className={c.full}
        embed={{ back: '글로 돌아가기', onBack: () => close() }}
      />
    </div>,
    document.body,
  );
}
