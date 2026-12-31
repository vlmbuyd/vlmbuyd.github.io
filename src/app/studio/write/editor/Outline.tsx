'use client';
/**
 * 쓰는 글의 목차. 발행된 글의 목차(TocRail)와 같은 그림이고, 제목을 적는 대로 따라 바뀝니다.
 * 본문 오른쪽 여백이 넉넉하면 제목을 늘 펼쳐 두고, 좁거나 넓은 사진이 그 자리까지 오면 짧은 획으로 줄입니다.
 */
import { useEffect, useRef, useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import TocRail from '@/components/TocRail';
import { vars } from '@/lib/css';
import { frameOf, paneOf } from '../lib/scroller';
import { showAt } from './fold';
import { outlineOf } from './headings';
import s from '../write.module.css';

const LIST = 160;
const TICKS = 56;

export default function Outline({ editor, quiet }: { editor: Editor; /** 휴대폰에서 다른 창이 떠 있어 단추를 감출 때 */ quiet: boolean }) {
  const { headings, typing } = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ headings: outlineOf(e.state.doc).map(({ slug, depth, text }) => ({ slug, depth, text })), typing: e.isFocused }),
  });
  const anchor = useRef<HTMLDivElement>(null);
  const aim = useRef('');
  const [view, setView] = useState({ at: '', show: 'none' as 'list' | 'ticks' | 'none', height: 0, width: 0 });
  const count = headings.length;

  useEffect(() => {
    const el = anchor.current;
    if (!el || !count) return;
    const body = editor.view.dom;
    const pane = paneOf(el);
    const page = el.parentElement;
    let raf = 0;
    const measure = () => {
      raf = 0;
      if (editor.isDestroyed) return;
      const frame = frameOf(el);
      const height = frame.bottom - frame.top;
      const { right } = body.getBoundingClientRect();
      const room = Math.min(el.getBoundingClientRect().right, frame.inner) - right;
      const middle = frame.top + height / 2;
      const half = Math.min(height - 160, count * 30 + 50) / 2;
      const meets = (x: Element) => {
        const r = x.getBoundingClientRect();
        return r.right > right + 12 && r.bottom > middle - half && r.top < middle + half;
      };
      const crowded = [...body.querySelectorAll('img, table, pre')].some(meets);
      // 글 머리의 썸네일 사진이 지나갈 때까지는 사진 위에 겹치지 않게 비켜 있습니다.
      const head = [...(page?.querySelectorAll('[data-head-photo]') ?? [])].some(meets);
      // 화면 위쪽 3분의 1을 지난 마지막 제목이 지금 쓰는 자리입니다. 끝까지 내리면 보이는 마지막 제목입니다.
      const box = pane ?? document.documentElement;
      const ended = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 4;
      const line = frame.top + height * (ended ? 0.9 : 0.34);
      let at = '';
      for (const { slug, pos } of outlineOf(editor.state.doc)) {
        const r = (editor.view.nodeDOM(pos) as HTMLElement | null)?.getBoundingClientRect?.();
        if (!r?.height) continue;
        if (r.top > line) break;
        at = slug;
      }
      const next = { at: aim.current || at, show: head ? 'none' as const : room >= LIST && !crowded ? 'list' as const : room >= TICKS ? 'ticks' as const : 'none' as const, height: Math.round(height), width: Math.min(220, Math.round(room - 32)) };
      setView((old) => (Object.keys(next) as (keyof typeof next)[]).every((k) => old[k] === next[k]) ? old : next);
    };
    const soon = () => { raf ||= requestAnimationFrame(measure); };
    // 목차에서 고른 제목은 직접 스크롤하거나 쓰기 전까지 켜 둡니다.
    const free = () => { aim.current = ''; };
    const scroller = pane ?? window;
    const abort = new AbortController();
    const quietly = { passive: true, signal: abort.signal };
    scroller.addEventListener('scroll', soon, quietly);
    window.addEventListener('resize', soon, quietly);
    for (const type of ['wheel', 'touchmove', 'keydown']) scroller.addEventListener(type, free, quietly);
    const sizes = new ResizeObserver(soon);
    sizes.observe(el);
    sizes.observe(body);
    if (page) sizes.observe(page);
    soon();
    return () => {
      abort.abort();
      sizes.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [editor, count]);

  const go = (slug: string, byKey: boolean) => {
    const pos = outlineOf(editor.state.doc).find((h) => h.slug === slug)?.pos;
    if (pos == null) return;
    showAt(editor.view, pos + 1);
    // 키보드로 골랐으면 그 제목에서 바로 이어 쓰게 하고, 마우스로 골랐으면 쓰던 커서는 그대로 둡니다.
    if (byKey) editor.chain().setTextSelection(pos + editor.state.doc.nodeAt(pos)!.nodeSize - 1).focus(undefined, { scrollIntoView: false }).run();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    (editor.view.nodeDOM(pos) as HTMLElement | null)?.scrollIntoView({ block: 'start', behavior: still ? 'instant' : 'smooth' });
    aim.current = slug;
    setView((v) => ({ ...v, at: slug }));
  };

  return (
    <div ref={anchor} className={s.outline} style={vars({ '--frame-h': `${view.height}px`, '--list-w': `${view.width}px` })} onMouseDown={(e) => e.preventDefault()} data-editor-toc={view.show}>
      {count > 0 && <TocRail headings={headings} place={{ at: view.at, go, show: view.show, away: quiet || typing }} />}
    </div>
  );
}
