'use client';

/**
 * 블록 왼쪽에 뜨는 손잡이. 노션처럼 움직입니다. (블록 한 칸과 놓을 자리 규칙은 blocks.ts)
 *   - 마우스가 올라간 줄에서 가장 안쪽 블록을 잡습니다. 줄 왼쪽 빈자리에 있어도 그 줄의 블록입니다.
 *   - 손잡이는 그 블록의 첫 줄 가운데, 목록 항목이면 글머리표 바로 앞에 붙습니다. 그래서 들여 쓴 만큼 함께 들어갑니다.
 *   - 끌면 놓일 자리에 파란 선이 그려집니다. 목록 항목 아래에서 오른쪽으로 끌면 선이 안으로 들어가고, 놓으면 하위로 들어갑니다.
 *   - 누르면 그 블록이 골라지고, 지우기나 ⌘D 같은 단축키가 메뉴가 떠 있어도 바로 통합니다. Shift 를 누르고 누르면 그 사이의 블록을 모두 고릅니다.
 *   - 함께 뜨는 메뉴에는 종류 바꾸기, 복제, AI에게 부탁, 퇴고, 삭제만 둡니다. 넣기는 + 와 / 로, 옮기기는 끌기와 ⌘⇧↑↓ 로 합니다. 종류를 바꿔도 하위 블록은 그대로 따라갑니다.
 *   - ⌘/ 를 누르면 커서가 있는 블록에서 같은 메뉴가 열리고, 방향키와 Enter 로 고릅니다.
 * 휴대폰에서는 손잡이를 누르면 메뉴가 열리고, 끌면 블록을 옮깁니다.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, TextSelection, type Transaction } from '@tiptap/pm/state';
import clsx from 'clsx';
import { BLOCKS } from './slash';
import { currentBlock } from './extensions';
import BoxSettings from './boxSettings';
import PickedArea from './PickedArea';
import { useDropdown } from './useDropdown';
import { EDIT_BOX, isBox } from './boxView';
import { bindBlockDrag } from './blockDrag';
import { bindMarquee } from './marquee';
import { Unfold } from './Motion';
import { useAIName } from '../lib/ai';
import { paneOf } from '../lib/scroller';
import { BlockSelection, isPicked, pick } from './blockSelection';
import { firstLineBox, unitAtPoint, unitEnd, unitLeft } from './blocks';
import { isTurnId, turnSelection, turnTo } from './nest';
import { foldedAt, sectionOf, toggleFold, wrapSection } from './fold';
import { keyLabel } from './keys';
import s from '../write.module.css';

type Target = { pos: number; top: number; left: number; height: number };

/** 커서가 있는 블록의 메뉴를 열라는 신호 (노션의 ⌘/) */
export const OPEN_BLOCK_MENU = 'blog-writer:block-menu';

const TURN_INTO = ['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'task', 'quote', 'question', 'accordion', 'code'];

type Props = { editor: Editor; onRevise: () => void; /** 고른 블록을 붙여 AI에게 부탁합니다. 앱에서만 있습니다. */ onAsk?: () => void };

export default function BlockHandle(props: Props) {
  return <>
    <PickedArea editor={props.editor} />
    <Handle {...props} />
    <BoxSettings editor={props.editor} />
  </>;
}

function Handle({ editor, onRevise, onAsk }: Props) {
  const name = useAIName();
  const [target, setTarget] = useState<Target | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [turning, setTurning] = useState(false);
  if (!menuOpen && turning) setTurning(false);
  const dropdown = useDropdown(menuOpen);
  const wrap = useRef<HTMLDivElement>(null);
  const coarse = useRef(false);
  const dragging = useRef(false);

  /** 지금 손잡이가 붙은 블록. 화면을 다시 그리기 전에도 가장 최근 자리를 알 수 있게 따로 둡니다. */
  const spot = useRef<number | null>(null);
  const locate = useCallback(
    (pos: number | null) => {
      spot.current = pos;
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
      // 나란히 놓인 옆 칸 위에서는 따라가지 않습니다.
      const pane = paneOf(root);
      if (pane && !(e.target instanceof Node && pane.contains(e.target))) return;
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

  useEffect(() => bindMarquee(editor.view), [editor]);

  // 사진이 뜨거나 글이 바뀌어 블록이 밀리면 손잡이도 같은 블록을 따라갑니다.
  useEffect(() => {
    const follow = ({ transaction: tr }: { transaction: Transaction }) => {
      if (!tr.docChanged || spot.current == null) return;
      const { pos, deleted } = tr.mapping.mapResult(spot.current, 1);
      locate(deleted ? null : pos);
    };
    const watch = new ResizeObserver(() => spot.current != null && locate(spot.current));
    editor.on('transaction', follow);
    watch.observe(editor.view.dom);
    return () => {
      editor.off('transaction', follow);
      watch.disconnect();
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

  /** 여러 블록을 골라 두고 그중 하나의 메뉴를 열었으면 고른 블록 모두에 합니다. */
  const many = () => {
    const { selection } = editor.state;
    return !!target && selection instanceof BlockSelection && target.pos >= selection.from && target.pos < selection.to;
  };
  const select = () => {
    if (!target) return false;
    const { selection: sel } = editor.state;
    if (many() || (isPicked(editor.state) && sel.from === target.pos)) return true;
    const node = editor.state.doc.nodeAt(target.pos);
    if (!node) return false;
    const inside = node.isTextblock ? target.pos + 1 : target.pos + 2;
    const tr = editor.state.tr.setSelection(node.isAtom || isBox(node) ? NodeSelection.create(editor.state.doc, target.pos) : TextSelection.near(editor.state.doc.resolve(Math.min(inside, editor.state.doc.content.size))));
    editor.view.dispatch(tr);
    return true;
  };

  /** 종류 바꾸기. 글과 하위 블록은 그대로 두고 블록만 바뀝니다. */
  const turn = (id: string) => run(() => {
    const tr = target && isTurnId(id) ? (many() ? turnSelection(editor.state, id, true) : turnTo(editor.state, target.pos, id)) : null;
    if (tr) editor.view.dispatch(tr.scrollIntoView());
    editor.view.focus();
  });

  const run = (fn: () => void) => {
    select();
    fn();
    setMenuOpen(false);
    if (dropdown.ref.current?.contains(document.activeElement)) editor.view.focus();
    requestAnimationFrame(() => {
      const b = currentBlock(editor.state);
      locate(b ? b.pos : null);
    });
  };

  /** 손잡이를 누르면 블록을 고르고 메뉴를 엽니다. 이미 고른 여러 블록 가운데 하나면 고른 것을 그대로 둡니다. */
  const press = (e: React.MouseEvent) => {
    if (!target) return;
    const { state, view } = editor;
    const extend = e.shiftKey && isPicked(state);
    if (extend || !many()) view.dispatch(state.tr.setSelection(pick(state.doc, extend ? state.selection.anchor : target.pos, target.pos)));
    // 휴대폰에서는 자판이 올라오지 않게 초점을 옮기지 않습니다.
    if (!coarse.current) view.focus();
    setMenuOpen(!extend && !menuOpen);
  };

  // 메뉴가 떠 있어도 커서는 편집기에 있습니다. 방향키만 메뉴로 보내고, 지우기와 단축키는 고른 블록에 그대로 듣습니다.
  useEffect(() => {
    if (!menuOpen) return;
    const key = (e: KeyboardEvent) => {
      if (e.isComposing || ['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) return;
      const menu = dropdown.ref.current;
      const inMenu = !!menu?.contains(document.activeElement);
      const plain = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
      if (inMenu) {
        const own = plain ? !['Backspace', 'Delete'].includes(e.key) : e.code === 'Slash';
        if (own) return;
        // 메뉴의 항목에 가 있을 때 누른 지우기와 ⌘D 도 고른 블록에 합니다.
        select();
        editor.view.focus();
        e.preventDefault();
        e.stopPropagation();
        setMenuOpen(false);
        editor.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, code: e.code, keyCode: e.keyCode, metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, bubbles: true, cancelable: true }));
        return;
      }
      if (!editor.view.hasFocus()) return;
      const into = plain && (e.key === 'ArrowDown' || e.key === 'ArrowUp');
      if (into || (plain && (e.key === 'Escape' || e.key === 'Tab')) || ((e.metaKey || e.ctrlKey) && e.code === 'Slash')) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!into) return setMenuOpen(false);
      const items = menu?.querySelectorAll<HTMLElement>('[role="menuitem"]');
      items?.[e.key === 'ArrowDown' ? 0 : items.length - 1]?.focus();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  /** 위나 아래에 빈 블록을 넣고 바로 블록 고르기 메뉴를 엽니다. */
  const add = (where: 'above' | 'below') => {
    setMenuOpen(false);
    if (!target) return;
    const node = editor.state.doc.nodeAt(target.pos);
    if (!node) return;
    // 빈 줄에서 누르면 줄을 더 만들지 않고 그 줄에서 고릅니다.
    if (where === 'below' && node.type.name === 'paragraph' && !node.childCount) {
      editor.chain().focus(target.pos + 1).insertContent('/').run();
      return;
    }
    const at = where === 'above' ? target.pos : unitEnd(editor.state.doc, target.pos);
    const para = node.type.name === 'listItem' ? editor.schema.nodes.listItem.create(null, editor.schema.nodes.paragraph.create()) : editor.schema.nodes.paragraph.create();
    const tr = editor.state.tr.insert(at, para);
    tr.setSelection(TextSelection.near(tr.doc.resolve(at + (node.type.name === 'listItem' ? 2 : 1))));
    editor.view.dispatch(tr);
    editor.chain().focus().insertContent('/').run();
  };

  /** 상자를 벗기고 안의 글만 남깁니다. 토글의 제목은 제목 블록으로 살립니다. */
  const unwrap = (pos: number, box: PMNode) => {
    const { schema, doc } = editor.state;
    const toggle = box.type.name === 'accordion';
    const title = (toggle ? box.firstChild!.textContent : String(box.attrs.label ?? '')).trim();
    const text = title ? schema.text(title) : null;
    const head = text && (toggle ? schema.nodes.heading.create({ level: 3 }, text) : schema.nodes.paragraph.create(null, text));
    const body = toggle ? box.content.cut(box.firstChild!.nodeSize) : box.content;
    const content = head ? body.addToStart(head) : body;
    const $pos = doc.resolve(pos);
    if (!$pos.parent.canReplace($pos.index(), $pos.index() + 1, content)) return;
    const tr = editor.state.tr.replaceWith(pos, pos + box.nodeSize, content);
    editor.view.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1))).scrollIntoView());
    editor.view.focus();
  };

  // ⌘/ 로 열면 첫 항목에 초점을 두고 방향키로 고릅니다.
  const byKey = useRef(false);
  useEffect(() => {
    const root = editor.view.dom;
    const open = () => {
      const b = currentBlock(editor.state);
      if (!b) return;
      byKey.current = true;
      locate(b.pos);
      setMenuOpen(true);
    };
    root.addEventListener(OPEN_BLOCK_MENU, open);
    return () => root.removeEventListener(OPEN_BLOCK_MENU, open);
  }, [editor, locate]);
  useEffect(() => {
    if (!menuOpen || !dropdown.shown || !byKey.current) return;
    byKey.current = false;
    dropdown.ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [menuOpen, dropdown.shown, dropdown.ref]);
  const walk = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape' || e.key === 'Tab' || ((e.metaKey || e.ctrlKey) && e.code === 'Slash')) {
      e.preventDefault();
      e.stopPropagation();
      setMenuOpen(false);
      editor.view.focus();
      return;
    }
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const from = items[at]?.getBoundingClientRect();
    // 위아래는 다음 줄의 가장 가까운 항목으로, 좌우는 옆 항목으로 갑니다.
    const next = e.key === 'ArrowDown' || e.key === 'ArrowUp'
      ? items.map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => from && (step > 0 ? r.top >= from.bottom - 1 : r.bottom <= from.top + 1))
        .sort((a, b) => Math.abs(a.r.top - from.top) - Math.abs(b.r.top - from.top) || Math.abs(a.r.left - from.left) - Math.abs(b.r.left - from.left))[0]?.el
      : items[at + step];
    (next ?? items.at(step > 0 ? 0 : -1))?.focus();
  };

  // 고른 블록을 가리지 않게 왼쪽에 자리가 있으면 손잡이 왼쪽에 둡니다. 화면 아래에서 열면 메뉴가 잘리지 않게 그만큼 올립니다.
  useLayoutEffect(() => {
    const el = dropdown.ref.current;
    if (!dropdown.shown || !el || !target) return;
    el.style.marginTop = '';
    el.style.marginLeft = '';
    const beside = el.offsetWidth + (wrap.current?.querySelector<HTMLElement>('[data-block-handle]')?.offsetWidth ?? 0) + 16;
    const edge = paneOf(editor.view.dom)?.getBoundingClientRect().left ?? 0;
    if (!coarse.current && el.offsetParent!.getBoundingClientRect().left + target.left - beside >= edge + 8) {
      el.style.marginLeft = `${-beside}px`;
      el.style.marginTop = '-32px';
    } else {
      // 왼쪽이 좁으면 고른 블록 아래에 둡니다.
      const below = [...(wrap.current?.parentElement?.querySelectorAll('[data-picked-area]') ?? [])].at(-1)?.getBoundingClientRect().bottom;
      const top = el.getBoundingClientRect().top;
      if (below && below > top - 12 && below + el.offsetHeight + 24 < innerHeight) el.style.marginTop = `${below + 8 - top}px`;
    }
    const over = el.getBoundingClientRect().top + el.offsetHeight - innerHeight + 16;
    if (over > 0) el.style.marginTop = `${(parseFloat(el.style.marginTop) || 0) - Math.min(over, el.getBoundingClientRect().top - 64)}px`;
  }, [dropdown.shown, dropdown.ref, target, editor]);

  if (!target) return <div ref={wrap} className={s.handleHost} />;
  const menuNode = dropdown.shown && target.pos < editor.state.doc.content.size ? editor.state.doc.nodeAt(target.pos) : null;
  const box = isBox(menuNode);
  const canTurn = menuNode && !menuNode.isAtom && menuNode.type.name !== 'table';
  const section = menuNode?.type.name === 'heading' ? sectionOf(editor.state.doc, target.pos) : null;
  return (
    <div ref={wrap} className={s.handleHost}>
      <div
        className={s.handle}
        style={{ top: target.top, left: target.left }}
        onMouseDown={(e) => e.preventDefault()}
        data-block-handle=""
      >
        <button type="button" className={s.handleBtn} aria-label="아래에 블록 더하기" title={`아래에 블록 더하기, ${keyLabel('⌥')}클릭하면 위에 더하기`} onClick={(e) => add(e.altKey ? 'above' : 'below')}>
          +
        </button>
        <button
          type="button"
          className={s.handleBtn}
          data-drag-pos={target.pos}
          aria-label="블록 메뉴. 끌어서 옮길 수도 있어요"
          title={`끌어서 옮기기, ${keyLabel('⌥')}끌기로 복제, 눌러서 메뉴`}
          aria-expanded={menuOpen}
          onClick={press}
        >
          ⋮⋮
        </button>
      </div>
      {dropdown.shown && (
        <>
          {menuOpen && <div className={s.scrim} onClick={() => setMenuOpen(false)} />}
          <div ref={dropdown.ref} inert={!menuOpen} className={s.blockMenu} style={{ top: target.top + 16, left: Math.max(0, target.left) }} role="menu" onKeyDown={walk} onMouseDown={(e) => e.preventDefault()}>
            {canTurn && (
              <>
                <button type="button" role="menuitem" className={s.turnOpen} aria-expanded={turning} onClick={() => setTurning((v) => !v)}>
                  종류 바꾸기 <i aria-hidden="true">›</i>
                </button>
                <Unfold open={turning}>{() => <div className={s.turnGrid}>
                  {BLOCKS.filter((b) => TURN_INTO.includes(b.id)).map((b) => (
                    <button key={b.id} type="button" role="menuitem" className={clsx(s.turn)} title={b.label} onClick={() => turn(b.id)}>
                      <span>{b.icon}</span>
                      {b.label}
                    </button>
                  ))}
                </div>}</Unfold>
              </>
            )}
            {box && menuNode && (
              <>
                <button type="button" role="menuitem" onClick={() => {
                  setMenuOpen(false);
                  editor.view.dom.dispatchEvent(new CustomEvent(EDIT_BOX, { detail: target.pos }));
                }}>{menuNode.type.name === 'blockquote' ? '색 바꾸기' : menuNode.type.name === 'accordion' ? '이름표와 색 바꾸기' : '제목과 색 바꾸기'}</button>
                <button type="button" role="menuitem" onClick={() => (setMenuOpen(false), unwrap(target.pos, menuNode))}>상자 풀고 글만 남기기</button>
              </>
            )}
            {!!section?.count && (
              <>
                <button type="button" role="menuitem" title="편집 화면에서만 접혀요. 발행된 글에는 펼쳐져 보여요" onClick={() => (setMenuOpen(false), toggleFold(editor.view, target.pos))}>
                  {foldedAt(editor.state, target.pos) ? '아래 내용 펼치기' : '아래 내용 접어 두기'} <small>쓰는 동안만</small>
                </button>
                <button type="button" role="menuitem" title="발행된 글에서도 눌러서 펼치는 상자가 돼요" onClick={() => run(() => {
                  const tr = wrapSection(editor.state, target.pos);
                  if (tr) editor.view.dispatch(tr);
                  editor.view.focus();
                })}>
                  토글로 묶기 <small>글에서도 접혀요</small>
                </button>
              </>
            )}
            <hr />
            <button type="button" role="menuitem" onClick={() => run(() => editor.commands.duplicateBlock())}>
              복제 <kbd>{keyLabel('⌘D')}</kbd>
            </button>
            {onAsk && (
              <button type="button" role="menuitem" title="이 블록을 붙여 채팅창을 열어요. 바꾸기, 옮기기, 그림 가리기까지 부탁할 수 있어요" onClick={() => {
                const held = many() || isPicked(editor.state);
                if (!held) editor.view.dispatch(editor.state.tr.setSelection(pick(editor.state.doc, target.pos)));
                setMenuOpen(false);
                onAsk();
              }}>
                {name}에게 부탁
              </button>
            )}
            {!box && (
              <button type="button" role="menuitem" onClick={() => run(onRevise)}>
                이 블록 퇴고 <kbd>{keyLabel('⌘J')}</kbd>
              </button>
            )}
            <button type="button" role="menuitem" className={s.danger} onClick={() => run(() => editor.commands.deleteBlock())}>
              삭제 <kbd>{keyLabel('⌫')}</kbd>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
