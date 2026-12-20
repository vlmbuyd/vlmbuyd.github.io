'use client';

/**
 * 블록 왼쪽에 뜨는 손잡이. 노션처럼 움직입니다. (블록 한 칸과 놓을 자리 규칙은 blocks.ts)
 *   - 마우스가 올라간 줄에서 가장 안쪽 블록을 잡습니다. 줄 왼쪽 빈자리에 있어도 그 줄의 블록입니다.
 *   - 손잡이는 그 블록의 첫 줄 가운데, 목록 항목이면 글머리표 바로 앞에 붙습니다. 그래서 들여 쓴 만큼 함께 들어갑니다.
 *   - 끌면 놓일 자리에 파란 선이 그려집니다. 목록 항목 아래에서 오른쪽으로 끌면 선이 안으로 들어가고, 놓으면 하위로 들어갑니다.
 *   - 누르면 옮기기, 복제, 삭제, 바꾸기 메뉴. 목록 항목을 글이나 코드로 바꾸면 같은 들여쓰기에 남습니다.
 * 휴대폰에서는 손잡이를 누르면 메뉴가 열리고, 끌면 블록을 옮깁니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import clsx from 'clsx';
import { BLOCKS } from './slash';
import { currentBlock } from './extensions';
import BoxSettings from './boxSettings';
import { useDropdown } from './useDropdown';
import { EDIT_BOX, isBox } from './boxView';
import { bindBlockDrag } from './blockDrag';
import { firstLineBox, isTurnId, turnItemTo, unitAtPoint, unitLeft } from './blocks';
import { keyLabel } from './keys';
import s from '../write.module.css';

type Target = { pos: number; top: number; left: number; height: number };

const TURN_INTO = ['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'task', 'quote', 'question', 'accordion', 'code'];

type Props = { editor: Editor; onRevise: () => void };

export default function BlockHandle(props: Props) {
  return <>
    <Handle {...props} />
    <BoxSettings editor={props.editor} />
  </>;
}

function Handle({ editor, onRevise }: Props) {
  const [target, setTarget] = useState<Target | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdown = useDropdown(menuOpen);
  const wrap = useRef<HTMLDivElement>(null);
  const coarse = useRef(false);
  const dragging = useRef(false);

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
      // 긴 문단 안에서도 손으로 고른 사진 바로 옆에 손잡이를 둡니다.
      const photo = coarse.current && dom.querySelector('.photo-frame.ProseMirror-selectednode, .ed-ihtml--img.ProseMirror-selectednode img');
      const mid = photo ? photo.getBoundingClientRect().top + 16 : firstLineBox(editor.view, unit).mid;
      setTarget({ pos, top: mid - base.top, left: Math.max(0, unitLeft(editor.view, unit, box) - base.left), height: box.height });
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
      if (e.target instanceof Element && e.target.closest('[data-box-menu]')) return;
      // 글 칸 왼쪽의 손잡이 자리(약 120px)까지는 그 줄의 블록으로 봅니다.
      const r = root.getBoundingClientRect();
      if (e.clientX < r.left - 120 || e.clientX > r.right + 40 || e.clientY < r.top - 8 || e.clientY > r.bottom + 8) return;
      last = { x: e.clientX, y: e.clientY };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (editor.isDestroyed || dragging.current) return;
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

  useEffect(() => {
    const area = editor.view.dom.closest<HTMLElement>('[data-editor-area]');
    if (!area) return;
    return bindBlockDrag(editor.view, area, held => { dragging.current = held; }, () => {
      locate(currentBlock(editor.state)?.pos ?? null);
    });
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
    const tr = editor.state.tr.setSelection(node.isAtom || isBox(node) ? NodeSelection.create(editor.state.doc, target.pos) : TextSelection.near(editor.state.doc.resolve(Math.min(inside, editor.state.doc.content.size))));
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
  const menuNode = dropdown.shown && target.pos < editor.state.doc.content.size ? editor.state.doc.nodeAt(target.pos) : null;
  const box = isBox(menuNode);
  const canTurn = menuNode && !box && menuNode.type.name !== 'table';
  return (
    <div ref={wrap} className={s.handleHost}>
      <div
        className={s.handle}
        style={{ top: target.top, left: target.left }}
        onMouseDown={(e) => e.preventDefault()}
        data-block-handle=""
      >
        <button type="button" className={s.handleBtn} aria-label="아래에 블록 더하기" title="아래에 블록 더하기" onClick={addBelow}>
          +
        </button>
        <button
          type="button"
          className={s.handleBtn}
          data-drag-pos={target.pos}
          aria-label="블록 메뉴. 끌어서 옮길 수도 있어요"
          title="끌어서 옮기기, 눌러서 메뉴"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          ⋮⋮
        </button>
      </div>
      {dropdown.shown && (
        <>
          {menuOpen && <div className={s.scrim} onClick={() => setMenuOpen(false)} />}
          <div ref={dropdown.ref} inert={!menuOpen} className={s.blockMenu} style={{ top: target.top + 16, left: Math.max(0, target.left) }} role="menu" onMouseDown={(e) => e.preventDefault()}>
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
            {box ? (
              <button type="button" role="menuitem" onClick={() => {
                setMenuOpen(false);
                editor.view.dom.dispatchEvent(new CustomEvent(EDIT_BOX, { detail: target.pos }));
              }}>{menuNode?.type.name === 'blockquote' ? '인용문 색상 바꾸기' : '제목과 색상 바꾸기'}</button>
            ) : (
              <button type="button" role="menuitem" onClick={() => run(onRevise)}>
                이 블록 퇴고 <kbd>{keyLabel('⌘J')}</kbd>
              </button>
            )}
            <button type="button" role="menuitem" className={s.danger} onClick={() => run(() => editor.commands.deleteBlock())}>
              삭제
            </button>
            {canTurn && (
              <>
                <p className={s.menuLabel}>바꾸기</p>
                <div className={s.turnGrid}>
                  {BLOCKS.filter((b) => TURN_INTO.includes(b.id)).map((b) => (
                    <button key={b.id} type="button" role="menuitem" className={clsx(s.turn)} title={b.label} onClick={() => turn(b)}>
                      <span>{b.icon}</span>
                      {b.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
