'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { useDropdown } from '@/app/studio/write/editor/useDropdown';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useOwner } from '@/app/maps/github';
import { isPageEditable } from '@/lib/pageEdit';
import { rememberEditPosition } from '@/lib/editPosition';
import { OwnerActions, writeHref, type PageActions } from './OwnerEdit';
import s from './QuickNote.module.css';

const PageEditor = dynamic(() => import('./PageEditor'), { ssr: false });
const DiaryComposer = dynamic(() => import('@/app/diary/DiaryComposer'), { ssr: false });

export default function QuickNote({ children }: { children: ReactNode }) {
  const owner = useOwner();
  const here = usePathname();
  const enabled = owner.status === 'owner' && !here.startsWith('/studio/write');
  const [actions, setActions] = useState<PageActions | null>(null);

  return (
    <OwnerActions.Provider value={enabled ? setActions : null}>
      {children}
      {enabled && <FloatingActions key={here} here={here} {...actions} />}
    </OwnerActions.Provider>
  );
}

function FloatingActions({ here, edit, write, from = here }: PageActions & { here: string }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const dropdown = useDropdown(open);
  const [editing, setEditing] = useState(false);
  const [composing, setComposing] = useState(false);
  const diary = /^\/diary(?:\/\d{4})?\/?$/.test(here);
  // 앱의 '일기 쓰기' 는 /diary/?write 로 열어, 메뉴를 거치지 않고 일기 창부터 띄웁니다.
  useEffect(() => {
    const url = new URL(location.href);
    if (!diary || !url.searchParams.has('write')) return;
    url.searchParams.delete('write');
    history.replaceState(history.state, '', url);
    setComposing(true);
  }, [diary]);
  const blank = writeHref({}, from);
  const canEdit = !edit && isPageEditable(here);

  useEffect(() => {
    if (editing || composing) return;
    function onKey(e: KeyboardEvent) {
      if (open && e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
        return;
      }
      if (e.defaultPrevented || e.isComposing || e.repeat || e.code !== 'KeyN' || !e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const el = e.target;
      if (el instanceof HTMLElement && (el.isContentEditable || el.closest('input, textarea, select, [role="textbox"], dialog'))) return;
      e.preventDefault();
      setOpen(false);
      router.push(blank);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [blank, editing, composing, open, router]);

  useEffect(() => {
    if (!open) return;
    function closeOutside(e: Event) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open]);

  function move(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (!open || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('nav > a, nav > button'));
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? index + 1 : (index < 0 ? items.length : index) - 1;
    e.preventDefault();
    items[(next + items.length) % items.length]?.focus();
  }

  const closeEditor = useCallback(() => {
    setEditing(false);
    setComposing(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }, []);

  if (editing) return <PageEditor onClose={closeEditor} />;

  return (
    <div
      ref={root}
      className={s.dock}
      data-quick-dock=""
      data-year={/^\/diary\/\d{4}/.test(here) || undefined}
      data-map={here.startsWith('/maps/') || undefined}
      onKeyDown={move}
    >
      {edit || canEdit || write || diary ? (
        <>
          <button
            ref={trigger}
            type="button"
            className={s.fab}
            id="owner-menu-toggle"
            aria-label="글쓰기 및 편집"
            title="글쓰기 및 편집"
            aria-expanded={open}
            aria-controls={open ? 'owner-actions' : undefined}
            onClick={(e) => {
              e.currentTarget.focus({ preventScroll: true });
              setOpen(!open);
            }}
          >
            {open ? <span aria-hidden="true">×</span> : <Pencil />}
          </button>
          {dropdown.shown && (
            <nav ref={dropdown.ref} inert={!open} id="owner-actions" className={s.menu} aria-label="글쓰기 및 편집" data-owner-edit>
              {diary && (
                <button type="button" aria-haspopup="dialog" onClick={() => { setOpen(false); setComposing(true); }}>
                  <span aria-hidden="true">+</span> 일기 쓰기
                </button>
              )}
              {edit && (
                <Link
                  href={`/studio/write/?${new URLSearchParams({ open: edit, from: here })}`}
                  onNavigate={() => {
                    rememberEditPosition(edit);
                    setOpen(false);
                  }}
                >
                  <Pencil /> 이 글 고치기
                </Link>
              )}
              {canEdit && (
                <button type="button" onClick={() => { setOpen(false); setEditing(true); }}>
                  <Pencil /> 이 페이지 고치기
                </button>
              )}
              {write && (
                <Link href={writeHref(write, from)} onNavigate={() => setOpen(false)}>
                  <span aria-hidden="true">+</span> {write.label ?? '새 글'}
                </Link>
              )}
              <Link id="quick-note" className={s.blank} href={blank} aria-keyshortcuts="Alt+N" onNavigate={() => setOpen(false)}>
                빈 페이지에 쓰기 <kbd aria-hidden="true">Alt+N</kbd>
              </Link>
            </nav>
          )}
        </>
      ) : (
        <Link id="quick-note" className={s.fab} href={blank} aria-label="빈 페이지에 쓰기" aria-keyshortcuts="Alt+N" title="빈 페이지에 쓰기 (Alt+N)">
          <Pencil />
        </Link>
      )}
      {composing && <DiaryComposer onClose={closeEditor} />}
    </div>
  );
}

function Pencil() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 3.5l3 3L7 16H4v-3z M11.5 5.5l3 3" />
    </svg>
  );
}
