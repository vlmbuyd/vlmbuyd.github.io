'use client';
/**
 * 이 페이지 안에서 영상, 발표 자료, 스터디 답변을 펼쳐 보는 창.
 * 여는 버튼은 ViewTrigger 가 만들고, 창은 사이트에 하나만 둡니다.
 * 영상과 슬라이드는 창을 열 때 불러오므로 페이지가 무거워지지 않습니다.
 */
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { track } from '@/scripts/analytics';

function mountEmbeds(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-embed-src]').forEach((box) => {
    const iframe = document.createElement('iframe');
    iframe.src = box.dataset.embedSrc!;
    iframe.title = box.dataset.embedTitle ?? '자료';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.addEventListener('load', () => box.classList.add('is-loaded'));
    box.appendChild(iframe);
  });
}

export default function Viewer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let lastTrigger: HTMLElement | null = null;

    const open = (id: string, trigger: HTMLElement) => {
      const tpl = document.getElementById(id);
      if (!dialog.current || !tpl || !body.current) return;
      body.current.replaceChildren(...[...tpl.children].map((c) => c.cloneNode(true)));
      body.current.scrollTop = 0;
      dialog.current.toggleAttribute('data-wide', tpl.hasAttribute('data-wide'));
      mountEmbeds(body.current);
      lastTrigger = trigger;
      dialog.current.showModal();
      track('viewer_open', { title: body.current.querySelector('.v-title')?.textContent?.trim().slice(0, 80), page: location.pathname });
      document.documentElement.classList.add('viewer-open');
      requestAnimationFrame(() => dialog.current?.classList.add('is-open'));
      // 창 안에 복사해 온 손글씨 밑줄은 페이지의 등장 감시를 받지 않으므로, 창이 열린 뒤 직접 그립니다.
      window.setTimeout(() => body.current?.querySelectorAll('[data-draw]').forEach((el) => el.classList.add('is-in')), 260);
    };

    const close = () => {
      const d = dialog.current;
      if (!d?.open) return;
      d.classList.remove('is-open');
      const done = () => {
        d.close();
        body.current?.replaceChildren();
        document.documentElement.classList.remove('viewer-open');
        lastTrigger?.focus({ preventScroll: true });
      };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
      else window.setTimeout(done, 200);
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const trigger = target.closest<HTMLElement>('[data-view-open]');
      if (trigger) {
        e.preventDefault();
        open(trigger.dataset.viewOpen!, trigger);
        return;
      }
      if (target.closest('[data-viewer-close]')) return close();
      // 큰 그림은 누르면 누른 곳을 중심으로 확대하고, 다시 누르면 줄입니다.
      const zoom = target.closest<HTMLElement>('[data-zoomable]');
      if (zoom && !zoom.dataset.dragged) {
        const img = zoom.querySelector('img');
        if (img) {
          const r = img.getBoundingClientRect();
          const fx = (e.clientX - r.left) / r.width;
          const fy = (e.clientY - r.top) / r.height;
          zoom.classList.toggle('is-zoomed');
          requestAnimationFrame(() => {
            zoom.scrollLeft = fx * zoom.scrollWidth - zoom.clientWidth / 2;
            zoom.scrollTop = fy * zoom.scrollHeight - zoom.clientHeight / 2;
          });
        }
      }
      if (zoom) delete zoom.dataset.dragged;
      // 바깥 어두운 곳을 누르면 닫습니다.
      if (target === dialog.current) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dialog.current?.open) {
        e.preventDefault();
        close();
      }
    };
    // 확대한 그림은 끌어서 둘러봅니다.
    let drag: { el: HTMLElement; x: number; y: number; sl: number; st: number } | null = null;
    const onDown = (e: PointerEvent) => {
      // 터치 화면은 브라우저의 기본 스크롤과 관성을 사용합니다.
      if (e.pointerType === 'touch') return;
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-zoomable].is-zoomed');
      if (el) drag = { el, x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.el.dataset.dragged = '1';
      drag.el.scrollLeft = drag.sl - dx;
      drag.el.scrollTop = drag.st - dy;
    };
    const onUp = () => {
      drag = null;
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };
  }, []);

  // 다른 페이지로 넘어가면 열려 있던 창을 닫습니다.
  useEffect(() => {
    if (dialog.current?.open) dialog.current.close();
    document.documentElement.classList.remove('viewer-open');
  }, [pathname]);

  return (
    <dialog className="viewer" ref={dialog} aria-label="자료 보기">
      <div className="viewer-shell">
        <button type="button" className="viewer-close" data-viewer-close aria-label="닫기">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5.5 L19 18.5 M18.6 5 L5.4 19" />
          </svg>
        </button>
        <div className="viewer-body" ref={body} />
      </div>
    </dialog>
  );
}
