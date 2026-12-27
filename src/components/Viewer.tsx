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

const SEEN = 'viewer-seen';
function readSeen(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(SEEN) || '[]');
  } catch {
    return [];
  }
}
/** 이미 펼쳐 본 카드에 표시를 남겨, 창을 닫고 돌아왔을 때 어디까지 읽었는지 보이게 합니다. */
function markSeen(id: string) {
  const all = new Set(readSeen());
  all.add(id);
  try {
    sessionStorage.setItem(SEEN, JSON.stringify([...all]));
  } catch {}
  document.querySelectorAll<HTMLElement>(`[data-view-open="${CSS.escape(id)}"]`).forEach((el) => el.setAttribute('data-seen', ''));
}
function applySeen() {
  readSeen().forEach((id) => document.querySelectorAll<HTMLElement>(`[data-view-open="${CSS.escape(id)}"]`).forEach((el) => el.setAttribute('data-seen', '')));
}

const groupIds = (group: string) => [...document.querySelectorAll<HTMLElement>(`[data-view-group="${CSS.escape(group)}"]`)].map((t) => t.id);

const svg = (d: string) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
const PREV = 'M12.6 4.6 L7.2 10 L12.8 15.4';
const NEXT = 'M7.4 4.6 L12.8 10 L7.2 15.4';
const LIST = 'M3.6 5.4 L16.4 5.2 M3.6 10.1 L16.4 9.9 M3.6 14.8 L12.4 14.6';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, html = '') => {
  const n = document.createElement(tag);
  n.className = cls;
  n.innerHTML = html;
  return n;
};
/** 제목을 HTML 로 옮기며, 백틱으로 감싼 코드 용어는 코드 서식으로 보여 줍니다. */
const text = (s = '') => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/`([^`]+)`/g, '<code>$1</code>');

/**
 * 같은 묶음의 질문 목록을 창 왼쪽에 두고, 위에는 몇 번째인지와 이전, 다음 버튼을, 글 끝에는 다음 질문으로 가는 카드를 붙입니다.
 * 목록은 페이지에 숨겨 둔 상자들의 순서를 그대로 따릅니다.
 */
function mountGroup(d: HTMLDialogElement, body: HTMLElement, id: string, group: string) {
  const tpls = [...document.querySelectorAll<HTMLElement>(`[data-view-group="${CSS.escape(group)}"]`)];
  const at = tpls.findIndex((t) => t.id === id);
  // 창에서 부르는 이름. 상자에 data-nav-noun 을 적으면 '질문' 대신 씁니다.
  const noun = tpls[at]?.dataset.navNoun ?? '질문';
  const seen = new Set(readSeen());
  seen.add(id);

  let nav = d.querySelector<HTMLElement>('.v-nav');
  if (!nav || nav.dataset.group !== group) {
    nav?.remove();
    nav = el('nav', 'v-nav');
    nav.dataset.group = group;
    nav.setAttribute('aria-label', `${noun} 목록`);
    let section: string | undefined;
    let list: HTMLElement | null = null;
    tpls.forEach((t) => {
      const name = t.dataset.navSection;
      if (!list || name !== section) {
        section = name;
        if (name) nav!.append(el('p', 'v-nav-section', text(name)));
        list = el('ol', 'v-nav-list');
        nav!.append(list);
      }
      const li = el('li', '');
      const b = el('button', 'v-nav-item', `<span class="v-nav-title">${text(t.dataset.navTitle)}</span>${t.hasAttribute('data-nav-mine') ? '<span class="v-nav-mine">내 질문</span>' : ''}`);
      b.setAttribute('type', 'button');
      b.dataset.viewOpen = t.id;
      li.append(b);
      list!.append(li);
    });
    d.querySelector('.viewer-shell')?.prepend(nav);
  }
  nav.querySelectorAll<HTMLElement>('.v-nav-item').forEach((b) => {
    const on = b.dataset.viewOpen === id;
    b.toggleAttribute('aria-current', on);
    b.toggleAttribute('data-seen', seen.has(b.dataset.viewOpen!));
    if (on) {
      const top = b.offsetTop - nav!.clientHeight / 2 + b.offsetHeight / 2;
      if (b.offsetTop < nav!.scrollTop || b.offsetTop + b.offsetHeight > nav!.scrollTop + nav!.clientHeight) nav!.scrollTop = top;
    }
  });

  const prev = tpls[at - 1];
  const next = tpls[at + 1];
  const pager = el(
    'div',
    'v-pager',
    `<button type="button" class="v-pager-list" data-view-list aria-label="${noun} 목록 열기">${svg(LIST)}<span>목록</span></button>` +
      `<button type="button" data-view-step="-1" aria-label="이전 ${noun}"${prev ? '' : ' disabled'}>${svg(PREV)}</button>` +
      `<span class="v-pager-at mono" aria-live="polite">${at + 1} / ${tpls.length}</span>` +
      `<button type="button" data-view-step="1" aria-label="다음 ${noun}"${next ? '' : ' disabled'}>${svg(NEXT)}</button>`,
  );
  body.querySelector('.v-side')?.append(pager);

  const card = (t: HTMLElement | undefined, dir: 'prev' | 'next') =>
    t
      ? `<button type="button" class="v-step is-${dir}" data-view-open="${t.id}"><span class="v-step-dir">${dir === 'prev' ? svg(PREV) + `이전 ${noun}` : `다음 ${noun}` + svg(NEXT)}</span><span class="v-step-title">${text(t.dataset.navTitle)}</span></button>`
      : '<span></span>';
  if (prev || next) body.querySelector('.v-main')?.append(el('div', 'v-steps', card(prev, 'prev') + card(next, 'next')));
}

export default function Viewer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const openHash = useRef<() => void>(undefined);

  useEffect(() => {
    let lastTrigger: HTMLElement | null = null;
    /** 창을 열 때 기록에 한 칸을 더했는지. 뒤로 가기를 누르면 페이지를 떠나지 않고 창만 닫습니다. */
    let pushed = false;

    /** history.back() 으로 직접 일으킨 되돌림. 페이지의 다른 뒤로 가기 처리가 이를 페이지 이동으로 여기지 않게 막습니다. */
    let expectPop = false;

    const pageTrigger = (id: string) => document.querySelector<HTMLElement>(`[data-view-open="${CSS.escape(id)}"]:not(.viewer *)`);

    const open = (id: string, trigger: HTMLElement) => {
      const tpl = document.getElementById(id);
      const d = dialog.current;
      if (!d || !tpl || !body.current) return;
      const switching = d.open;
      const group = tpl.dataset.viewGroup;
      body.current.replaceChildren(...[...tpl.children].map((c) => c.cloneNode(true)));
      body.current.scrollTop = 0;
      d.toggleAttribute('data-wide', tpl.hasAttribute('data-wide'));
      d.toggleAttribute('data-group', !!group);
      d.toggleAttribute('data-sheet', tpl.hasAttribute('data-sheet'));
      d.removeAttribute('data-nav-open');
      if (group) mountGroup(d, body.current, id, group);
      else d.querySelector('.v-nav')?.remove();
      mountEmbeds(body.current);
      // 페이지에서 복사해 온 화면 녹화는 창이 열린 뒤에 소리 없이 재생합니다.
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) body.current.querySelectorAll('video').forEach((v) => v.play().catch(() => {}));
      lastTrigger = pageTrigger(id) ?? trigger;
      if (group) markSeen(id);
      track('viewer_open', { title: body.current.querySelector('.v-title')?.textContent?.trim().slice(0, 80), page: location.pathname, via: switching ? 'nav' : 'page' });
      if (!switching) {
        d.showModal();
        document.documentElement.classList.add('viewer-open');
        requestAnimationFrame(() => d.classList.add('is-open'));
        if (group && !pushed) {
          history.pushState({ ...history.state, viewer: id }, '');
          pushed = true;
        }
      } else {
        d.querySelector<HTMLElement>('.v-pager [data-view-step]:not([disabled])')?.focus({ preventScroll: true });
      }
      // 창 안에 복사해 온 손글씨 밑줄은 페이지의 등장 감시를 받지 않으므로, 창이 열린 뒤 직접 그립니다.
      window.setTimeout(() => body.current?.querySelectorAll('[data-draw]').forEach((el) => el.classList.add('is-in')), switching ? 120 : 260);
    };

    const close = (fromHistory = false) => {
      const d = dialog.current;
      if (!d?.open) return;
      if (pushed && !fromHistory) {
        expectPop = true;
        history.back();
      }
      pushed = false;
      d.classList.remove('is-open');
      const done = () => {
        d.close();
        body.current?.replaceChildren();
        d.querySelector('.v-nav')?.remove();
        document.documentElement.classList.remove('viewer-open');
        if (!lastTrigger) return;
        lastTrigger.focus({ preventScroll: true });
        // 창에서 여러 질문을 넘겨 보았더라도, 마지막으로 본 카드 자리로 돌아와 표시해 둡니다.
        if (d.hasAttribute('data-group')) {
          document.querySelectorAll('.view-row.is-last').forEach((el) => el.classList.remove('is-last'));
          lastTrigger.classList.add('is-last');
          const r = lastTrigger.getBoundingClientRect();
          if (r.top < 80 || r.bottom > innerHeight - 24) {
            lastTrigger.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          }
        }
      };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
      else window.setTimeout(done, 200);
    };

    // 창을 열며 더한 기록 한 칸만 여기서 처리하고, 페이지 이동으로 번지지 않게 합니다.
    const onPop = (e: PopStateEvent) => {
      if (expectPop) {
        expectPop = false;
        e.stopImmediatePropagation();
      } else if (pushed && dialog.current?.open) {
        e.stopImmediatePropagation();
        close(true);
      }
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const trigger = target.closest<HTMLElement>('[data-view-open]');
      if (trigger) {
        // 링크로 된 질문은 새 탭으로도 열 수 있게, 보조 키를 누른 클릭은 브라우저에 맡깁니다.
        if (trigger.closest('a[href]') && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
        e.preventDefault();
        open(trigger.dataset.viewOpen!, trigger);
        return;
      }
      if (target.closest('[data-viewer-close]')) return close();
      const step = target.closest<HTMLElement>('[data-view-step]');
      if (step) return go(Number(step.dataset.viewStep));
      // 좁은 화면에서 목록을 펼친 채 바깥을 누르면 목록만 접습니다.
      if (dialog.current?.hasAttribute('data-nav-open') && !target.closest('.v-nav, [data-view-list]')) {
        dialog.current.removeAttribute('data-nav-open');
        return;
      }
      if (target.closest('[data-view-list]')) {
        const d = dialog.current;
        const on = !d?.hasAttribute('data-nav-open');
        d?.toggleAttribute('data-nav-open', on);
        if (on) d?.querySelector<HTMLElement>('.v-nav [aria-current]')?.scrollIntoView({ block: 'center' });
        return;
      }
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
    // 창 안에서 이전, 다음 질문으로 넘어갑니다.
    const go = (delta: number) => {
      const d = dialog.current;
      const group = d?.hasAttribute('data-group') ? lastTrigger && document.getElementById(lastTrigger.dataset.viewOpen!)?.dataset.viewGroup : undefined;
      if (!d || !group || !lastTrigger) return;
      const ids = groupIds(group);
      const next = ids[ids.indexOf(lastTrigger.dataset.viewOpen!) + delta];
      if (next) open(next, lastTrigger);
    };
    const onKey = (e: KeyboardEvent) => {
      const d = dialog.current;
      if (!d?.open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (d.hasAttribute('data-nav-open')) d.removeAttribute('data-nav-open');
        else close();
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && d.hasAttribute('data-group') && !e.altKey && !e.metaKey && !e.ctrlKey) {
        const el = e.target as HTMLElement;
        if (el.closest('pre, input, textarea')) return;
        e.preventDefault();
        go(e.key === 'ArrowLeft' ? -1 : 1);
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
    // 주소의 #이름이 창을 여는 자리(data-view-hash)면, 들어오자마자 그 창을 펼칩니다.
    openHash.current = () => {
      const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el && el.hasAttribute('data-view-hash') && !dialog.current?.open) open(el.dataset.viewOpen!, el);
    };
    const onHash = () => openHash.current?.();
    window.addEventListener('hashchange', onHash);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop, true);
    applySeen();
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop, true);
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
    applySeen();
    openHash.current?.();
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
