'use client';

/**
 * 글자를 고르면 뜨는 작은 막대와, 휴대폰에서 키보드 위에 붙는 막대.
 */
import { useAIName } from '../lib/ai';
import { useEffect, useRef, useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import clsx from 'clsx';
import { BlockSelection } from './blockSelection';
import { hasInk, isInked } from './ink';
import { keyLabel } from './keys';
import { paneOf } from '../lib/scroller';
import { loadPages } from '@/lib/pageIndex';
import type { PageInfo } from '@/lib/pageLinks';
import { findPages } from '../lib/linkInfo';
import PlainMark from '@/components/PlainMark';
import s from '../write.module.css';

type Actions = { onRevise: () => void; onKeep: () => void; onImage: () => void; onSketch: () => void };

function useMarks(editor: Editor) {
  return useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: isInked(e.state, 'bold'),
      italic: isInked(e.state, 'italic'),
      strike: isInked(e.state, 'strike'),
      code: isInked(e.state, 'code'),
      link: e.isActive('link'),
      shade: isInked(e.state, 'handShade'),
      under: isInked(e.state, 'handUnder'),
      circle: isInked(e.state, 'handCircle'),
      bracket: isInked(e.state, 'handBracket'),
      any: hasInk(e.state),
      href: (e.getAttributes('link').href as string | undefined) ?? '',
    }),
  });
}

/** 링크 주소로 받을 수 있는 것만 받습니다. javascript: 같은 것은 막습니다. */
export function safeHref(raw: string) {
  const v = raw.trim();
  if (!v) return '';
  if (/^(https?:|mailto:|\/|#|\.\.?\/)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return '';
  if (/^[\w-]+(\.[\w-]+)+/.test(v)) return 'https://' + v;
  return v;
}

export function BubbleBar({
  editor,
  onRevise,
  onKeep,
  onSketch,
  onMap,
  onAsk,
  linkOpen,
  setLinkOpen,
  pages,
  onPlaced,
}: Omit<Actions, 'onImage'> & { pages: () => PageInfo[]; onPlaced: (from: number, to: number, href: string) => void; onMap: () => void; onAsk?: () => void; editor: Editor; linkOpen: boolean; setLinkOpen: (v: boolean) => void }) {
  const name = useAIName();
  const m = useMarks(editor);
  const [href, setHref] = useState('');
  const [at, setAt] = useState(-1);
  // 주소가 아니라 낱말을 적으면 내 글과 컨셉 맵에서 찾아 줍니다.
  const word = href.trim();
  const found = linkOpen && word && word !== m.href && !/^([a-z]+:|[/#]|www\.|[^\s]+@|[^\s]+\.[a-z]{2,}(\/|$))/i.test(word) ? findPages(word, pages(), 6) : [];
  const input = useRef<HTMLInputElement>(null);
  // 도구 막대는 이 글의 본문 안에서만 옆으로 밀리고, 글이 스크롤되는 칸을 따라 움직입니다.
  const [area, setArea] = useState<HTMLElement | null>(null);
  useEffect(() => setArea(editor.view.dom.closest<HTMLElement>('[data-editor-area]')), [editor]);
  useEffect(() => {
    if (linkOpen) {
      setHref(m.href);
      setAt(-1);
      void loadPages();
      // 글자를 고르자마자 ⌘K 를 누르면 막대가 조금 뒤에 뜨므로, 칸이 보일 때까지 기다렸다가 옮깁니다.
      let left = 40;
      let frame = requestAnimationFrame(function go() {
        input.current?.focus();
        if (document.activeElement !== input.current && left--) frame = requestAnimationFrame(go);
      });
      return () => cancelAnimationFrame(frame);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkOpen]);

  const setLink = () => {
    const url = safeHref(href);
    const chain = editor.chain().focus().extendMarkRange('link');
    if (url) chain.setLink({ href: url }).run();
    else chain.unsetLink().run();
    setLinkOpen(false);
  };

  const choose = (page: PageInfo) => {
    editor.chain().focus().extendMarkRange('link').setLink({ href: page.href }).run();
    const { from, to, $from, $to } = editor.state.selection;
    setLinkOpen(false);
    if ($from.sameParent($to)) onPlaced(from, to, page.href);
  };

  const B = (p: { on: boolean; label: string; keys?: string; run: () => void; children: React.ReactNode; className?: string; off?: boolean }) => (
    <button type="button" className={clsx(s.bb, p.on && s.on, p.className)} aria-pressed={p.on} disabled={p.off} title={p.keys ? `${p.label} ${keyLabel(p.keys)}` : p.label} aria-label={p.label} onClick={p.run}>
      {p.children}
    </button>
  );

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: 'top', offset: 8, flip: true, shift: { padding: 8, boundary: area ?? undefined }, scrollTarget: (area && paneOf(area)) ?? undefined }}
      shouldShow={({ editor: e, state }) => {
        if (!e.isEditable || state.selection.empty) return false;
        if (state.selection.$from.parent.type.spec.code) return false;
        if ('node' in state.selection || state.selection instanceof BlockSelection) return false;
        return state.doc.textBetween(state.selection.from, state.selection.to).trim().length > 0;
      }}
      className={s.bubble}
    >
      {linkOpen ? (
        <form
          className={s.linkForm}
          onSubmit={(e) => {
            e.preventDefault();
            if (found.length) choose(found[Math.max(at, 0)]);
            else setLink();
          }}
        >
          <input ref={input} value={href} onChange={(e) => (setHref(e.target.value), setAt(-1))} placeholder="주소나 내 글 제목을 적으세요" aria-label="링크 주소" onKeyDown={(e) => {
            if (found.length && !e.nativeEvent.isComposing && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              setAt((i) => (e.key === 'ArrowDown' ? (i + 1) % found.length : i <= 0 ? found.length - 1 : i - 1));
            }
            if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              setLinkOpen(false);
              editor.commands.focus();
            }
          }} />
          <button type="submit">{href ? '넣기' : '빼기'}</button>
          {found.length > 0 && (
            <div className={s.linkFound} role="listbox" aria-label="내 페이지">
              {found.map((p, i) => (
                <button key={p.href} type="button" role="option" aria-selected={i === at} onMouseDown={(e) => e.preventDefault()} onMouseMove={() => setAt(i)} onClick={() => choose(p)}>
                  <b>{p.title}</b>
                  <small>{[p.label, p.date].filter(Boolean).join(', ')}</small>
                </button>
              ))}
            </div>
          )}
        </form>
      ) : (
        <>
          <B on={m.bold} label="굵게" keys="⌘B" run={() => editor.chain().focus().toggleBold().run()}>
            <b>B</b>
          </B>
          <B on={m.italic} label="기울임" keys="⌘I" run={() => editor.chain().focus().toggleItalic().run()}>
            <i className={s.bbItalic}>기울임</i>
          </B>
          <B on={m.strike} label="취소선" keys="⌘⇧S" run={() => editor.chain().focus().toggleStrike().run()}>
            <s>S</s>
          </B>
          <B on={m.code} label="코드" keys="⌘E" run={() => editor.chain().focus().toggleCode().run()}>
            {'<>'}
          </B>
          <B on={m.link} label="링크" keys="⌘K" run={() => setLinkOpen(true)}>
            🔗
          </B>
          <B on={m.shade} label="색연필로 칠하기" keys="⌘⇧E" run={() => editor.chain().focus().toggleHandShade().run()} className={s.bbHand}>
            <span className={s.bbShade}>색연필</span>
          </B>
          <B on={m.under} label="손 밑줄" keys="⌘⇧H" run={() => editor.chain().focus().toggleHandUnder().run()} className={s.bbHand}>
            <span className={s.bbUnder}>밑줄</span>
          </B>
          <B on={m.circle} label="동그라미" keys="⌘⇧O" run={() => editor.chain().focus().toggleHandCircle().run()} className={s.bbHand}>
            <span className={s.bbCircle}>○</span>
          </B>
          <B on={m.bracket} label="낫표 (작품 이름)" run={() => editor.chain().focus().toggleHandBracket().run()} className={s.bbHand}>
            <span className={s.bbBracket} aria-hidden="true" />
          </B>
          <B on={false} off={!m.any} label="서식 지우기" run={() => editor.chain().focus().clearInk().run()}>
            <PlainMark />
          </B>
          <span className={s.bbSep} />
          {onAsk && <B on={false} label={`고른 글을 붙여 ${name}에게 묻기`} run={onAsk} className={s.bbText}>
            {name}에게 묻기
          </B>}
          <B on={false} label="여기만 퇴고" keys="⌘J" run={onRevise} className={s.bbText}>
            퇴고
          </B>
          <B on={false} label="퇴고할 때 이 문장은 그대로 두기" run={onKeep} className={s.bbText}>
            지키기
          </B>
          <B on={false} label="고른 부분을 본문 그림으로" run={onSketch} className={s.bbText}>
            그림으로
          </B>
          <B on={false} label="고른 부분을 컨셉 맵으로" run={onMap} className={s.bbText}>
            지도로
          </B>
        </>
      )}
    </BubbleMenu>
  );
}

/** 휴대폰과 태블릿에서 키보드 바로 위에 붙는 막대 */
export function MobileBar({ editor, onRevise, onImage }: Pick<Actions, 'onRevise' | 'onImage'> & { editor: Editor }) {
  const [bottom, setBottom] = useState(0);
  const focused = useEditorState({ editor, selector: ({ editor: e }) => e.isFocused });
  const m = useMarks(editor);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => setBottom(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    fit();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => {
      vv.removeEventListener('resize', fit);
      vv.removeEventListener('scroll', fit);
    };
  }, []);
  const run = (fn: () => void) => (e: React.MouseEvent) => {
    e.preventDefault();
    fn();
  };
  const tab = (shiftKey: boolean) => void editor.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }));
  return (
    <div className={clsx(s.mobileBar, focused && s.show)} style={{ bottom }} onMouseDown={(e) => e.preventDefault()} role="toolbar" aria-label="글쓰기 도구">
      <button type="button" onClick={run(() => {
        const { $to } = editor.state.selection;
        // 선택한 글을 덮어쓰지 않도록 문단 끝에 명령을 추가합니다.
        const pos = $to.end();
        const prefix = $to.parent.textContent && !/\s$/.test($to.parent.textContent) ? ' ' : '';
        editor.chain().focus().setTextSelection(pos).unsetMark('link').unsetMark('code').insertContent(prefix + '/').run();
      })} aria-label="블록 고르기">
        ＋
      </button>
      <button type="button" onClick={run(() => editor.chain().focus().setHardBreak().run())} aria-label="같은 문단에서 줄바꿈">
        ↵
      </button>
      <button type="button" className={clsx(m.bold && s.on)} onClick={run(() => editor.chain().focus().toggleBold().run())} aria-label="굵게">
        <b>B</b>
      </button>
      <button type="button" className={clsx(m.italic && s.on)} onClick={run(() => editor.chain().focus().toggleItalic().run())} aria-label="기울임">
        <i className={s.bbItalic}>기울임</i>
      </button>
      <button type="button" className={clsx(m.shade && s.on)} onClick={run(() => editor.chain().focus().toggleHandShade().run())} aria-label="색연필로 칠하기">
        <span className={s.bbShade}>색연필</span>
      </button>
      <button type="button" className={clsx(m.under && s.on)} onClick={run(() => editor.chain().focus().toggleHandUnder().run())} aria-label="손 밑줄">
        <span className={s.bbUnder}>밑줄</span>
      </button>
      <button type="button" onClick={run(() => editor.chain().focus().turnInto('ul').run())} aria-label="글머리 목록">
        •≡
      </button>
      <button type="button" onClick={run(() => tab(true))} aria-label="내어쓰기">
        ⇤
      </button>
      <button type="button" onClick={run(() => tab(false))} aria-label="들여쓰기">
        ⇥
      </button>
      <button type="button" onClick={run(onImage)} aria-label="사진 넣기">
        ▣
      </button>
      <button type="button" onClick={run(() => editor.commands.moveBlock(-1))} aria-label="블록 위로">
        ↑
      </button>
      <button type="button" onClick={run(() => editor.commands.moveBlock(1))} aria-label="블록 아래로">
        ↓
      </button>
      <button type="button" onClick={run(() => editor.chain().focus().undo().run())} aria-label="되돌리기">
        ↶
      </button>
      <button type="button" className={s.mbText} onClick={run(onRevise)} aria-label="퇴고">
        퇴고
      </button>
      <button type="button" onClick={run(() => editor.commands.blur())} aria-label="키보드 내리기">
        ⌄
      </button>
    </div>
  );
}
