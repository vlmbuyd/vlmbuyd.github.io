'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Editor } from '@tiptap/react';
import type { Node as PMNode } from '@tiptap/pm/model';
import { closeHistory } from '@tiptap/pm/history';
import { WRITING_COLORS as colorNames } from '@ds/tokens';
import { BOX_COLORS, CALLOUTS, type BoxColor, type CalloutKind } from '@/lib/writingBoxes';
import { boxColor, boxKind, EDIT_BOX, isBox, removeBox, STUDY } from './boxView';
import { useDropdown } from './useDropdown';
import s from '../write.module.css';

// 예전 노트의 종류별 색은 그대로 보여 주고, 설정을 열었다 닫아도 원문은 바꾸지 않습니다.
const originalColors: Partial<Record<CalloutKind, BoxColor>> = {
  quote: 'ochre', tip: 'ochre', warning: 'clay', note: 'sage', open: 'lavender',
};

type Target = { pos: number; node: PMNode; trigger: HTMLButtonElement };

export default function BoxSettings({ editor }: { editor: Editor }) {
  const [target, setTarget] = useState<(Target & { session: number }) | null>(null);
  const session = useRef(0);
  const { ref, shown } = useDropdown(target);
  const close = useCallback(() => setTarget(null), []);
  useEffect(() => {
    const root = editor.view.dom;
    const open = (event: Event) => {
      const pos = (event as CustomEvent<number>).detail;
      const node = editor.state.doc.nodeAt(pos);
      const block = editor.view.nodeDOM(pos);
      if (!node || !isBox(node) || !(block instanceof HTMLElement)) return;
      const trigger = block.firstElementChild?.querySelector<HTMLButtonElement>('.ed-box-edit');
      if (!trigger) return;
      const next = { pos, node, trigger, session: ++session.current };
      setTarget(prev => prev?.trigger === trigger ? null : next);
    };
    root.addEventListener(EDIT_BOX, open);
    return () => root.removeEventListener(EDIT_BOX, open);
  }, [editor]);
  return shown && <BoxMenu key={shown.session} menu={ref} open={!!target} editor={editor} {...shown} close={close} />;
}

type MenuProps = Target & { editor: Editor; menu: RefObject<HTMLDivElement | null>; open: boolean; close: () => void };

function BoxMenu({ editor, pos, node, trigger, menu, open, close }: MenuProps) {
  const id = useId();
  const fold = node.type.name === 'accordion';
  const quote = node.type.name === 'blockquote';
  const [kind, setKind] = useState(boxKind(node.attrs.kind));
  const [title, setTitle] = useState<string>((fold ? node.firstChild!.textContent : node.attrs.label) ?? '');
  const [tag, setTag] = useState<string>(node.attrs.tag ?? '');
  const color = boxColor(node.attrs.color) ?? (fold && node.firstChild!.textContent === STUDY ? 'lavender' : originalColors[boxKind(node.attrs.kind)] ?? 'blue');
  const [hint, setHint] = useState<BoxColor | null>(null);
  const [pane, setPane] = useState<'colors' | 'text' | 'delete'>('colors');
  const heading = useRef<HTMLInputElement>(null);
  const name = fold ? '토글' : quote ? '인용문' : '콜아웃';

  useLayoutEffect(() => {
    const el = menu.current;
    if (!open || !el) return;
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', id);
    const writer = el.closest('.' + s.writer);
    const header = writer?.querySelector('.' + s.bar);
    const tools = writer?.querySelector('.' + s.mobileBar);
    const vv = window.visualViewport;
    // 위아래 여백이 좁으면 펼치는 방향을 바꾸고, 휴대폰 키보드도 피합니다.
    const fit = () => {
      const r = trigger.getBoundingClientRect();
      const top = Math.max(header?.getBoundingClientRect().bottom ?? 0, vv?.offsetTop ?? 0) + 8;
      const bottom = Math.min(vv ? vv.offsetTop + vv.height : innerHeight, tools?.getBoundingClientRect().top || innerHeight) - 8;
      if (!trigger.isConnected || (!heading.current && (r.bottom < top || r.top > bottom))) return close();
      const left = (vv?.offsetLeft ?? 0) + 10;
      const right = left + (vv?.width ?? document.documentElement.clientWidth) - 20;
      el.style.maxHeight = Math.max(100, bottom - top) + 'px';
      el.style.maxWidth = (right - left) + 'px';
      const up = bottom - r.bottom < el.offsetHeight + 6 && r.top - top > bottom - r.bottom;
      const y = up ? r.top - el.offsetHeight - 6 : r.bottom + 6;
      el.dataset.side = up ? 'top' : 'bottom';
      el.style.top = Math.max(top, Math.min(y, bottom - el.offsetHeight)) + 'px';
      el.style.left = Math.max(left, Math.min(r.right, right) - el.offsetWidth) + 'px';
    };
    const dismiss = (e: Event) => {
      const outside = !el.contains(e.target as Node) && !trigger.contains(e.target as Node);
      if (outside) close();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    observer.observe(trigger);
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    window.addEventListener('resize', fit, options);
    window.addEventListener('scroll', fit, options);
    vv?.addEventListener('resize', fit, options);
    vv?.addEventListener('scroll', fit, options);
    document.addEventListener('pointerdown', dismiss, options);
    document.addEventListener('focusin', dismiss, options);
    return () => {
      controller.abort();
      observer.disconnect();
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-controls');
    };
  }, [open, trigger, menu, id, close]);

  useLayoutEffect(() => {
    if (!open) return;
    const active = pane === 'text' ? heading.current : menu.current?.querySelector(pane === 'colors' ? 'button[aria-pressed="true"]' : 'button');
    if (active instanceof HTMLElement) active.focus({ preventScroll: true });
  }, [menu, open, pane]);

  const finish = (action: 'text' | 'unwrap' | 'delete' | BoxColor) => {
    close();
    if (editor.isDestroyed || pos >= editor.state.doc.content.size || editor.state.doc.nodeAt(pos) !== node) return;
    if (action === 'unwrap' || action === 'delete') {
      const tr = removeBox(editor.state, pos, action === 'unwrap');
      if (tr) editor.view.dispatch(tr);
      editor.view.focus();
      return;
    }
    const attrs = { ...node.attrs };
    const tr = editor.state.tr;
    if (action === 'text') {
      if (fold) {
        const old = node.firstChild!;
        attrs.tag = tag.trim();
        if (title.trim() !== old.textContent) {
          attrs.color = color;
          if (title.trim()) tr.replaceWith(pos + 2, pos + 2 + old.content.size, editor.schema.text(title.trim()));
          else tr.delete(pos + 2, pos + 2 + old.content.size);
        }
      } else {
        attrs.kind = kind;
        attrs.label = title.trim() || null;
        if (kind !== node.attrs.kind) attrs.color = color;
      }
    } else if (action !== color) {
      attrs.color = quote && action === 'blue' ? null : action;
    }
    if (Object.keys(attrs).some(key => node.attrs[key] !== attrs[key])) tr.setNodeMarkup(pos, undefined, attrs);
    if (tr.docChanged) editor.view.dispatch(closeHistory(tr));
    // 본문으로 돌아가면 실행 취소와 다시 실행을 이어서 쓸 수 있습니다.
    editor.view.focus();
  };

  return (
    <div
      ref={menu}
      id={id}
      className={s.boxMenu}
      data-box-menu=""
      inert={!open}
      role="group"
      aria-label={name + ' 설정'}
      onKeyDown={e => {
        e.stopPropagation();
        if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
          e.preventDefault();
          close();
          trigger.focus({ preventScroll: true });
        }
      }}
    >
      {pane === 'colors' && (
        <>
          <div className={s.boxLabel}>{name} 색상<span>{colorNames[hint ?? color]}</span></div>
          <div className={s.boxColors} role="group" aria-label="색상" onPointerLeave={() => setHint(null)}>
            {BOX_COLORS.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-label={colorNames[c]}
                aria-pressed={color === c}
                onPointerEnter={() => setHint(c)}
                onFocus={() => setHint(c)}
                onBlur={() => setHint(null)}
                onKeyDown={e => {
                  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = (i + step + BOX_COLORS.length) % BOX_COLORS.length;
                  e.currentTarget.parentElement!.querySelectorAll('button')[next].focus({ preventScroll: true });
                }}
                onClick={() => finish(c)}
              >
                <span aria-hidden="true" style={{ background: 'var(--writing-' + c + ')' }} />
              </button>
            ))}
          </div>
          {!quote && <button type="button" className={s.boxEditText} onClick={() => setPane('text')}>
            {fold ? '제목과 꼬리표 수정' : '제목과 종류 수정'}<span aria-hidden="true">›</span>
          </button>}
          <footer>
            <button type="button" onClick={() => finish('unwrap')}>내용만 남기기</button>
            <button type="button" className={s.danger} onClick={() => setPane('delete')}>삭제</button>
          </footer>
        </>
      )}
      {pane === 'text' && (
        <form onSubmit={e => { e.preventDefault(); finish('text'); }}>
          <label>
            제목
            <input ref={heading} value={title} placeholder={fold ? '펼쳐 보기' : CALLOUTS[kind].label} onChange={e => setTitle(e.target.value)} />
          </label>
          {fold ? (
            <label>
              꼬리표
              <input value={tag} placeholder="제목 옆에 덧붙일 말 (선택)" onChange={e => setTag(e.target.value)} />
            </label>
          ) : (
            <label>
              종류
              <select value={kind} onChange={e => setKind(e.target.value as CalloutKind)}>
                {Object.entries(CALLOUTS).map(([key, item]) => <option value={key} key={key}>{item.label}</option>)}
              </select>
            </label>
          )}
          <footer>
            <button type="button" onClick={() => setPane('colors')}>뒤로</button>
            <button type="submit" className={s.primary}>적용</button>
          </footer>
        </form>
      )}
      {pane === 'delete' && (
        <>
          <p>블록 안의 내용도 함께 삭제할까요?</p>
          <footer>
            <button type="button" onClick={() => setPane('colors')}>취소</button>
            <button type="button" className={s.danger} onClick={() => finish('delete')}>내용까지 삭제</button>
          </footer>
        </>
      )}
    </div>
  );
}
