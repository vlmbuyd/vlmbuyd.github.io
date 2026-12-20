'use client';

/**
 * 블록 왼쪽에 뜨는 손잡이. 노션처럼 움직입니다. (블록 한 칸과 놓을 자리 규칙은 blocks.ts)
 *   - 마우스가 올라간 줄에서 가장 안쪽 블록을 잡습니다. 줄 왼쪽 빈자리에 있어도 그 줄의 블록입니다.
 *   - 손잡이는 그 블록의 첫 줄 가운데, 목록 항목이면 글머리표 바로 앞에 붙습니다. 그래서 들여 쓴 만큼 함께 들어갑니다.
 *   - 끌면 놓일 자리에 파란 선이 그려집니다. 목록 항목 아래에서 오른쪽으로 끌면 선이 안으로 들어가고, 놓으면 하위로 들어갑니다.
 *   - 누르면 옮기기, 복제, 삭제, 바꾸기 메뉴. 목록 항목을 글이나 코드로 바꾸면 같은 들여쓰기에 남습니다.
 * 손가락으로 쓸 때는 커서가 있는 블록 옆에 늘 떠 있어서, 메뉴로 위아래를 옮깁니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import clsx from 'clsx';
import { BLOCKS } from './slash';
import { currentBlock } from './extensions';
import { dropAt, firstLineBox, isTurnId, moveUnit, turnItemTo, unitAtPoint, unitLeft, type Drop, type Unit } from './blocks';
import { keyLabel } from './keys';
import s from '../write.module.css';

type Target = { pos: number; top: number; left: number; height: number };
type Line = { top: number; left: number; width: number; child: boolean };

const TURN_INTO = ['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'task', 'quote', 'question', 'code'];

export default function BlockHandle({ editor, onRevise }: { editor: Editor; onRevise: () => void }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const coarse = useRef(false);
  const dragging = useRef<Unit | null>(null);

  const locate = useCallback(
    (pos: number | null) => {
      const host = wrap.current?.offsetParent as HTMLElement | null;
      if (pos == null || !host || editor.isDestroyed) return setTarget(null);
      const node = editor.state.doc.nodeAt(pos);
      const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
      if (!node || !dom || !(dom instanceof HTMLElement)) return setTarget(null);
      const unit = { pos, node, depth: editor.state.doc.resolve(pos).depth + 1 };
      const box = dom.getBoundingClientRect();
      const base = host.getBoundingClientRect();
      // 첫 줄 가운데, 목록 항목이면 글머리표 앞에 맞춥니다.
      setTarget({ pos, top: firstLineBox(editor.view, unit).mid - base.top, left: unitLeft(editor.view, unit, box) - base.left, height: box.height });
    },
    [editor],
  );

  // 마우스가 올라간 줄의 가장 안쪽 블록을 따라갑니다. 손잡이가 있는 왼쪽 빈자리도 그 줄로 봅니다.
  useEffect(() => {
    coarse.current = matchMedia('(hover: none)').matches;
    const root = editor.view.dom as HTMLElement;
    const area = root.closest('[data-editor-area]') as HTMLElement | null;
    if (!area) return;
    let frame = 0;
    let last = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || menuOpen || dragging.current) return;
      // 글 칸 왼쪽의 손잡이 자리(약 120px)까지는 그 줄의 블록으로 봅니다.
      const r = root.getBoundingClientRect();
      if (e.clientX < r.left - 120 || e.clientX > r.right + 40 || e.clientY < r.top - 8 || e.clientY > r.bottom + 8) return;
      last = { x: e.clientX, y: e.clientY };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (editor.isDestroyed) return;
        // 손잡이 위에 있으면 지금 블록을 그대로 둡니다.
        if ((document.elementFromPoint(last.x, last.y) as HTMLElement | null)?.closest('[data-block-handle]')) return;
        const hit = unitAtPoint(editor.view, last.y);
        if (hit) locate(hit.unit.pos);
      });
    };
    document.addEventListener('pointermove', onMove);
    return () => {
      document.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, [editor, locate, menuOpen]);

  // 끌어 놓기: 브라우저의 끌기를 받아 놓을 자리에 선을 그리고, 놓으면 blocks.ts 의 규칙대로 옮깁니다.
  // 편집기 기본 끌어 놓기(글자 사이에 떨어뜨리기)가 끼어들지 않도록 문서에서 먼저 받습니다. 손잡이 자리인 왼쪽 여백에서도 놓을 수 있습니다.
  useEffect(() => {
    const root = editor.view.dom as HTMLElement;
    let drop: Drop | null = null;
    const show = (d: Drop | null) => {
      drop = d;
      const host = wrap.current?.offsetParent as HTMLElement | null;
      if (!d || !host) return setLine(null);
      const base = host.getBoundingClientRect();
      setLine({ top: d.top - base.top, left: d.left - base.left, width: d.width, child: d.where === 'child' });
    };
    const near = (e: DragEvent) => {
      const r = root.getBoundingClientRect();
      return e.clientX >= r.left - 160 && e.clientX <= r.right + 60 && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 120;
    };
    const onOver = (e: DragEvent) => {
      const src = dragging.current;
      if (!src) return;
      if (!near(e)) return show(null);
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      show(dropAt(editor.view, e.clientX, e.clientY, src));
    };
    const onDrop = (e: DragEvent) => {
      const src = dragging.current;
      if (!src) return;
      e.preventDefault();
      e.stopPropagation();
      const d = near(e) ? (drop ?? dropAt(editor.view, e.clientX, e.clientY, src)) : null;
      dragging.current = null;
      show(null);
      if (!d) return;
      const tr = moveUnit(editor.state, src, d);
      if (tr) {
        editor.view.dispatch(tr);
        editor.view.focus();
        requestAnimationFrame(() => {
          const b = currentBlock(editor.state);
          locate(b ? b.pos : null);
        });
      }
    };
    const onLeave = (e: DragEvent) => {
      if (dragging.current && !e.relatedTarget) show(null);
    };
    document.addEventListener('dragover', onOver, true);
    document.addEventListener('drop', onDrop, true);
    document.addEventListener('dragleave', onLeave, true);
    return () => {
      document.removeEventListener('dragover', onOver, true);
      document.removeEventListener('drop', onDrop, true);
      document.removeEventListener('dragleave', onLeave, true);
    };
  }, [editor, locate]);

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

  /** 바꾸기: 목록 항목을 글, 제목, 인용, 코드로 바꾸면 같은 들여쓰기에 남습니다(노션처럼). */
  const turn = (b: (typeof BLOCKS)[number]) => {
    const node = target && editor.state.doc.nodeAt(target.pos);
    if (target && node?.type.name === 'listItem' && isTurnId(b.id)) {
      select();
      const tr = turnItemTo(editor.state, target.pos, b.id);
      if (tr) editor.view.dispatch(tr.scrollIntoView());
      editor.view.focus();
      setMenuOpen(false);
      requestAnimationFrame(() => {
        const cur = currentBlock(editor.state);
        locate(cur ? cur.pos : null);
      });
      return;
    }
    run(() => b.run(editor));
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
    dragging.current = { pos: target.pos, node, depth: editor.state.doc.resolve(target.pos).depth + 1 };
    setMenuOpen(false);
    const dom = editor.view.nodeDOM(target.pos) as HTMLElement | null;
    if (dom) e.dataTransfer.setDragImage(dom, 12, 14);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', node.textContent);
    // 편집기 기본 끌기는 쓰지 않습니다. (놓기는 위의 drop 처리가 맡습니다)
    editor.view.dragging = null;
  };
  const onDragEnd = () => {
    dragging.current = null;
    setLine(null);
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

  const dropLine = line && <div className={clsx(s.dropLine, line.child && s.dropChild)} style={{ top: line.top, left: line.left, width: line.width }} aria-hidden="true" />;
  if (!target) return <div ref={wrap} className={s.handleHost}>{dropLine}</div>;
  return (
    <div ref={wrap} className={s.handleHost}>
      {dropLine}
      <div
        className={s.handle}
        style={{ top: target.top, left: target.left }}
        // 편집기 커서를 지키려고 누름을 막되, 끌기 손잡이는 브라우저가 끌기를 시작할 수 있게 둡니다.
        onMouseDown={(e) => !(e.target as HTMLElement).closest('[draggable]') && e.preventDefault()}
        data-block-handle=""
      >
        <button type="button" className={s.handleBtn} aria-label="아래에 블록 더하기" title="아래에 블록 더하기" onClick={addBelow}>
          +
        </button>
        <button
          type="button"
          className={s.handleBtn}
          draggable
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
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
                <button key={b.id} type="button" role="menuitem" className={clsx(s.turn)} title={b.label} onClick={() => turn(b)}>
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
