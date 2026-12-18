'use client';

/**
 * 어디서든 빈 페이지에 바로 쓰는 버튼. 사이트 주인에게만 보입니다. (OwnerEdit 와 같은 토큰 확인)
 * 분류도 시리즈도 정하지 않은 채 편집기를 열고, 다 쓴 뒤 편집기의 '어디에 올릴까' 에서 자리를 정합니다.
 * 페이지를 새로 읽지 않고 넘어가서(클라이언트 이동) 화면이 깜빡이지 않습니다.
 * 단축키: Alt+N (맥은 Option+N). 글쓰기 화면에서는 숨깁니다.
 */
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useOwner } from '@/app/maps/github';
import s from './QuickNote.module.css';

const href = (from: string) => `/studio/write/?${new URLSearchParams({ new: '', from }).toString()}`;

function editable(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

export default function QuickNote() {
  const owner = useOwner();
  const router = useRouter();
  const here = usePathname() ?? '/';
  const hidden = owner.status !== 'owner' || here.startsWith('/studio/write');

  useEffect(() => {
    if (hidden) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyN' || !e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || editable(e.target)) return;
      e.preventDefault();
      router.push(href(location.pathname));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hidden, router]);

  if (hidden) return null;
  return (
    <Link id="quick-note" className={s.fab} href={href(here)} aria-label="빈 페이지에 쓰기" title="빈 페이지에 쓰기 (Alt+N)">
      <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13.5 3.5l3 3L7 16H4v-3z M11.5 5.5l3 3" />
      </svg>
      <span>쓰기</span>
    </Link>
  );
}
