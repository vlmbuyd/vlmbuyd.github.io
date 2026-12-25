'use client';
/**
 * 페이지를 옮기는 데 시간이 걸릴 때만 화면 맨 위에 연필 선 하나가 천천히 그어집니다.
 * 대부분의 이동은 미리 받아 둔 덕에 금방 끝나므로, 짧은 이동에서는 아무것도 보이지 않아 깜빡이지 않습니다.
 * 스켈레톤처럼 화면을 바꾸지 않고, 지금 화면을 그대로 둔 채 기다린다는 표시만 합니다.
 */
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { sheetUrl } from '@/app/about/puppet/sheets';
import s from './NavProgress.module.css';

/** 이보다 빨리 끝나는 이동에는 표시를 띄우지 않습니다. */
const SHOW_AFTER = 260;
/** 이동이 끝났다는 소식을 끝내 받지 못해도 이만큼 지나면 표시를 거둡니다. */
const GIVE_UP = 12000;
/** 새 화면이 자리를 잡는 동안(ms) 늘 도는 장식(별, 떠다니는 그림)을 멈춰 두어, 화면을 옮기는 움직임이 끊기지 않게 합니다. */
const SETTLE = 900;
const settle = (on: boolean) => document.documentElement.toggleAttribute('data-settling', on);

/** 소개 페이지의 첫 그림. 어느 화면에서든 한가할 때 받아 두어, 소개 탭을 누르면 사람과 고양이가 처음부터 보입니다. */
const COVER = '/about/still-cover.webp';
/** 움직이는 그림의 조각. 소개로 가는 링크에 손이 닿으면 그때 받습니다. */
const PUPPETS = [sheetUrl('people'), sheetUrl('things')];
const warmed = new Map<string, HTMLImageElement>();
function warm(...list: string[]) {
  for (const src of list) {
    if (warmed.has(src)) continue;
    const im = new Image();
    im.src = src;
    warmed.set(src, im);
    im.decode().catch(() => {});
  }
}

function internalTarget(e: MouseEvent): string | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(a instanceof HTMLAnchorElement)) return null;
  if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
  // 누르면 그 자리에서 창으로 펼쳐지는 링크(Viewer)는 페이지를 옮기지 않습니다.
  if (a.dataset.viewOpen) return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return null;
  // 같은 페이지 안의 이동(목차, 해시)은 기다릴 것이 없습니다.
  if (url.pathname === location.pathname && url.search === location.search) return null;
  return url.pathname;
}

export default function NavProgress() {
  const pathname = usePathname();
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!internalTarget(e)) return;
      clear();
      settle(true);
      timers.current.push(
        window.setTimeout(() => setState('busy'), SHOW_AFTER),
        window.setTimeout(() => {
          settle(false);
          setState('idle');
        }, GIVE_UP),
      );
    };
    const onNear = (e: Event) => {
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (a?.getAttribute('href')?.replace(/\/?(#.*)?$/, '') === '/about') warm(COVER, ...PUPPETS);
    };
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const idle = window.setTimeout(() => !saving && warm(COVER), 1800);
    const near = ['pointerover', 'pointerdown', 'focusin'] as const;
    near.forEach((n) => document.addEventListener(n, onNear, { passive: true }));
    document.addEventListener('click', onClick);
    return () => {
      window.clearTimeout(idle);
      near.forEach((n) => document.removeEventListener(n, onNear));
      document.removeEventListener('click', onClick);
      clear();
    };
  }, []);

  useEffect(() => {
    clear();
    setState((prev) => (prev === 'busy' ? 'done' : 'idle'));
    const calm = window.setTimeout(() => settle(false), SETTLE);
    return () => window.clearTimeout(calm);
  }, [pathname]);

  useEffect(() => {
    if (state !== 'done') return;
    const t = window.setTimeout(() => setState('idle'), 360);
    return () => window.clearTimeout(t);
  }, [state]);

  return <div className={s.bar} data-state={state} aria-hidden="true" />;
}
