'use client';

/**
 * 블록 왼쪽에 뜨는 손잡이.
 * 마우스로는 잡아 끌어 옮기고, 누르면 옮기기, 복제, 삭제, 바꾸기 메뉴가 열립니다.
 * 손가락으로 쓸 때는 커서가 있는 블록 옆에 늘 떠 있어서, 메뉴로 위아래를 옮깁니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import clsx from 'clsx';
import { BLOCKS } from './slash';
import { currentBlock } from './extensions';
import { keyLabel } from './keys';
import s from '../write.module.css';

type Target = { pos: number; top: number; left: number; height: number };

const TURN_INTO = ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'task', 'quote', 'question', 'code'];

export default function BlockHandle({ editor, onRevise }: { editor: Editor; onRevise: () => void }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const coarse = useRef(false);

  const locate = useCallback(
    (pos: number | null) => {
      const host = wrap.current?.offsetParent as HTMLElement | null;
      if (pos == null || !host || editor.isDestroyed) return setTarget(null);
      const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
      if (!dom || !(dom instanceof HTMLElement)) return setTarget(null);
      const box = dom.getBoundingClientRect();
      const base = host.getBoundingClientRect();
      // 첫 줄 가운데에 맞춥니다.
      const line = parseFloat(getComputedStyle(dom).lineHeight) || 28;
      setTarget({ pos, top: box.top - base.top + Math.min(line, box.height) / 2, left: box.left - base.left, height: box.height });
    },
    [editor],
  );

  // 마우스가 올라간 블록을 따라갑니다.
  useEffect(() => {
    coarse.current = matchMedia('(hover: none)').matches;
    const root = editor.view.dom as HTMLElement;
    const area = root.closest('[data-editor-area]') as HTMLElement | null;
    if (!area) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || menuOpen) return;
      const rect = root.getBoundingClientRect();
      const hit = editor.view.posAtCoords({ left: Math.min(Math.max(e.clientX, rect.left + 2), rect.right - 2), top: e.clientY });
      if (!hit) return;
      const $pos = editor.state.doc.resolve(hit.inside >= 0 ? hit.inside : hit.pos);
      let found: number | null = null;
      for (let d = $pos.depth; d > 0; d--) {
        const n = $pos.node(d);
        if (n.type.name === 'listItem' || d === 1) {
          found = $pos.before(d);
          break;
        }
      }
      if (found == null && $pos.depth === 0) {
        const after = $pos.nodeAfter;
        if (after) found = $pos.pos;
      }
      locate(found);
    };
    area.addEventListener('pointermove', onMove);
    return () => area.removeEventListener('pointermove', onMove);
  }, [editor, locate, menuOpen]);

  // 손가락으로 쓸 때와 키보드로 옮길 때는 커서가 있는 블록에 붙습니다.
  useEffect(() => {
    const follow = () => {
      if (menuOpen) return;
      if (!coarse.current && editor.view.hasFocus() === false) return;
      if (!coarse.current) return;
      const b = currentBlock(editor.state);
      locate(b ? b.pos : null);
    };
    editor.on('selectionUpdate', follow);
    editor.on('update', follow);
    return () => {
      editor.off('selectionUpdate', follow);
      editor.off('update', follow);
    };
  }, [editor, locate, menuOpen]);

  const select = () => {
    if (!target) return false;
    const node = editor.state.doc.nodeAt(target.pos);
    if (!node) return false;
    const inside = node.isTextblock ? target.pos + 1 : target.pos + 2;
    const tr = editor.state.tr.setSelection(node.isAtom ? NodeSelection.create(editor.state.doc, target.pos) : TextSelection.near(editor.state.doc.resolve(Math.min(inside, editor.state.doc.content.size))));
    editor.view.dispatch(tr);
    return true;
  };

  const run = (fn: () => void) => {
    select();
    fn();
    setMenuOpen(false);
    requestAnimationFrame(() => {
      const b = currentBlock(editor.state);
      locate(b ? b.pos : null);
    });
  };

  const onDragStart = (e: React.DragEvent) => {
    if (!target) return;
    const node = editor.state.doc.nodeAt(target.pos);
    if (!node) return;
    const sel = NodeSelection.create(editor.state.doc, target.pos);
    editor.view.dispatch(editor.state.tr.setSelection(sel));
    const dom = editor.view.nodeDOM(target.pos) as HTMLElement | null;
    if (dom) e.dataTransfer.setDragImage(dom, 0, 0);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', node.textContent);
    editor.view.dragging = { slice: sel.content(), move: true };
  };

  const addBelow = () => {
    if (!target) return;
    const node = editor.state.doc.nodeAt(target.pos);
    if (!node) return;
    const at = target.pos + node.nodeSize;
    const para = node.type.name === 'listItem' ? editor.schema.nodes.listItem.create(null, editor.schema.nodes.paragraph.create()) : editor.schema.nodes.paragraph.create();
    const tr = editor.state.tr.insert(at, para);
    tr.setSelection(TextSelection.near(tr.doc.resolve(at + (node.type.name === 'listItem' ? 2 : 1))));
    editor.view.dispatch(tr);
    editor.chain().focus().insertContent('/').run();
  };

  if (!target) return <div ref={wrap} className={s.handleHost} />;
  return (
    <div ref={wrap} className={s.handleHost}>
      <div className={s.handle} style={{ top: target.top, left: target.left }} onMouseDown={(e) => e.preventDefault()}>
        <button type="button" className={s.handleBtn} aria-label="아래에 블록 더하기" title="아래에 블록 더하기" onClick={addBelow}>
          +
        </button>
        <button
          type="button"
          className={s.handleBtn}
          draggable
          onDragStart={onDragStart}
          onDragEnd={() => setTarget(null)}
          aria-label="블록 메뉴. 끌어서 옮길 수도 있어요"
          title="끌어서 옮기기, 눌러서 메뉴"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          ⋮⋮
        </button>
      </div>
      {menuOpen && (
        <>
          <div className={s.scrim} onClick={() => setMenuOpen(false)} />
          <div className={s.blockMenu} style={{ top: target.top + 16, left: Math.max(0, target.left) }} role="menu" onMouseDown={(e) => e.preventDefault()}>
            <div className={s.menuRow}>
              <button type="button" role="menuitem" onClick={() => run(() => editor.commands.moveBlock(-1))}>
                ↑ 위로 <kbd>{keyLabel('⌘⇧↑')}</kbd>
              </button>
              <button type="button" role="menuitem" onClick={() => run(() => editor.commands.moveBlock(1))}>
                ↓ 아래로 <kbd>{keyLabel('⌘⇧↓')}</kbd>
              </button>
            </div>
            <button type="button" role="menuitem" onClick={() => run(() => editor.commands.duplicateBlock())}>
              복제 <kbd>{keyLabel('⌘D')}</kbd>
            </button>
            <button type="button" role="menuitem" onClick={() => run(onRevise)}>
              이 블록 퇴고 <kbd>{keyLabel('⌘J')}</kbd>
            </button>
            <button type="button" role="menuitem" className={s.danger} onClick={() => run(() => editor.commands.deleteBlock())}>
              삭제
            </button>
            <p className={s.menuLabel}>바꾸기</p>
            <div className={s.turnGrid}>
              {BLOCKS.filter((b) => TURN_INTO.includes(b.id)).map((b) => (
                <button key={b.id} type="button" role="menuitem" className={clsx(s.turn)} title={b.label} onClick={() => run(() => b.run(editor))}>
                  <span>{b.icon}</span>
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
