'use client';

/**
 * 표 가장자리에 붙는 도구. 마우스를 올린 칸이나 커서가 있는 칸을 따라갑니다.
 * 오른쪽과 아래의 + 는 칸과 줄을 더하고, 칸 위와 줄 앞의 손잡이는 메뉴를 엽니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import clsx from 'clsx';
import { alignsOf, canDo, cellAt, setAlign, tableAction, type Align, type Cell, type TableAction } from './tableTools';
import s from './tools.module.css';

type Box = { top: number; left: number; width: number; height: number };
type Spot = { cell: Cell; at: number; table: Box; box: Box };
const ALIGN: [Exclude<Align, null>, string][] = [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']];
const ROW: [TableAction, string][] = [['rowAbove', '위에 줄 넣기'], ['rowBelow', '아래에 줄 넣기'], ['rowUp', '위로 옮기기'], ['rowDown', '아래로 옮기기'], ['rowDelete', '이 줄 지우기']];
const COL: [TableAction, string][] = [['colBefore', '왼쪽에 칸 넣기'], ['colAfter', '오른쪽에 칸 넣기'], ['colLeft', '왼쪽으로 옮기기'], ['colRight', '오른쪽으로 옮기기'], ['colDelete', '이 칸 지우기']];

export default function TableBar({ editor }: { editor: Editor }) {
  const host = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [menu, setMenu] = useState<'' | 'row' | 'col'>('');
  const open = useRef(false);
  open.current = !!menu;

  const place = useCallback((at: number | null) => {
    const base = host.current?.getBoundingClientRect();
    const cell = at == null || editor.isDestroyed ? null : cellAt(editor.state, at);
    const table = cell && editor.view.nodeDOM(cell.pos);
    const el = table instanceof HTMLElement ? table.querySelector('table') ?? table : null;
    const td = cell && (el as HTMLTableElement | null)?.rows?.[cell.row]?.cells[cell.col];
    if (!base || !cell || !el || !td) return setSpot(null);
    const rel = (e: Element): Box => {
      const r = e.getBoundingClientRect();
      return { top: r.top - base.top, left: r.left - base.left, width: r.width, height: r.height };
    };
    // 넓은 표는 상자 안에서 가로로 구르므로 보이는 만큼만 재고, 도구도 그 안에 둡니다.
    const whole = rel(el);
    const frame = rel(table as HTMLElement);
    whole.width = Math.min(whole.width, frame.left + frame.width - whole.left);
    setSpot({ cell, at: at!, table: whole, box: rel(td) });
  }, [editor]);

  useEffect(() => {
    const area = editor.view.dom.closest<HTMLElement>('[data-editor-area]');
    if (!area) return;
    let frame = 0;
    const cursor = () => (editor.isFocused && cellAt(editor.state) ? editor.state.selection.from : null);
    const later = (find: () => number | null) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { if (!open.current) place(find()); });
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || open.current || e.buttons || !(e.target instanceof Element) || e.target.closest('[data-table-bar]')) return;
      const td = e.target.closest('td, th');
      if (td && editor.view.dom.contains(td)) later(() => (td.isConnected ? editor.view.posAtDOM(td, 0) : null));
      else later(cursor);
    };
    const follow = () => later(cursor);
    area.addEventListener('pointermove', move);
    editor.on('transaction', follow);
    editor.on('focus', follow);
    editor.on('blur', follow);
    window.addEventListener('resize', follow);
    area.addEventListener('scroll', follow, true);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener('pointermove', move);
      editor.off('transaction', follow);
      editor.off('focus', follow);
      editor.off('blur', follow);
      window.removeEventListener('resize', follow);
      area.removeEventListener('scroll', follow, true);
    };
  }, [editor, place]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element).closest?.('[data-table-bar]')) {
        if (e instanceof KeyboardEvent) (e.preventDefault(), e.stopPropagation());
        setMenu('');
      }
    };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', close, true);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('keydown', close, true);
    };
  }, [menu]);

  // 도구를 그린 뒤에 글이 바뀌었을 수 있으니, 누르는 순간의 표를 다시 읽습니다.
  const now = () => spot && cellAt(editor.state, spot.at);
  const run = (action: TableAction, from: (cell: Cell) => Cell = (cell) => cell) => {
    setMenu('');
    const cell = now();
    if (cell) tableAction(editor, from(cell), action);
  };
  const line = (value: Exclude<Align, null>) => {
    setMenu('');
    const cell = now();
    if (cell) setAlign(editor, cell, value);
  };
  if (!spot) return <div ref={host} className={s.tableHost} />;
  const { cell, table, box } = spot;
  const align = alignsOf(cell.table, cell.cols)[cell.col];
  return (
    <div ref={host} className={s.tableHost} data-table-bar="" onMouseDown={(e) => e.preventDefault()}>
      <button type="button" className={s.colGrip} style={{ top: table.top, left: box.left + box.width / 2 }} aria-label={`${cell.col + 1}번째 칸 메뉴`} title="칸 메뉴" aria-expanded={menu === 'col'} onClick={() => setMenu(menu === 'col' ? '' : 'col')}>•••</button>
      <button type="button" className={s.rowGrip} style={{ top: box.top + box.height / 2, left: table.left }} aria-label={`${cell.row + 1}번째 줄 메뉴`} title="줄 메뉴" aria-expanded={menu === 'row'} onClick={() => setMenu(menu === 'row' ? '' : 'row')}>⋮</button>
      <button type="button" className={s.addCol} style={{ top: table.top, left: table.left + table.width, height: table.height }} aria-label="오른쪽 끝에 칸 더하기" title="칸 더하기" onClick={() => run('colAfter', (c) => ({ ...c, col: c.cols - 1 }))}>+</button>
      <button type="button" className={s.addRow} style={{ top: table.top + table.height, left: table.left, width: table.width }} aria-label="맨 아래에 줄 더하기" title="줄 더하기" onClick={() => run('rowBelow', (c) => ({ ...c, row: c.rows - 1 }))}>+</button>
      {menu && (
        <div className={s.pop} role="menu" aria-label={menu === 'col' ? '칸 메뉴' : '줄 메뉴'} style={menu === 'col' ? { top: table.top + 14, left: Math.max(0, box.left + box.width / 2 - 100) } : { top: box.top + box.height / 2 + 16, left: table.left }}>
          {menu === 'col' && (
            <div className={s.seg} role="group" aria-label="칸 정렬">
              {ALIGN.map(([value, label]) => <button key={value} type="button" aria-pressed={align === value} onClick={() => line(value)}>{label}</button>)}
            </div>
          )}
          {(menu === 'col' ? COL : ROW).map(([action, label]) => (
            <button key={action} type="button" role="menuitem" className={clsx(action.endsWith('Delete') && s.danger)} disabled={!canDo(cell, action)} onClick={() => run(action)}>{label}</button>
          ))}
          {menu === 'row' && cell.row === 0 && <p>첫 줄은 표의 제목 줄이라 지우거나 옮길 수 없어요.</p>}
        </div>
      )}
    </div>
  );
}
