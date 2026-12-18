import { useEffect, useState } from 'react';
import type { Board, Card, Canvas } from './model';
import { GRID, snap } from './alignment';
import { reserveDiagrams, toBoard, toCanvas } from './board';

type Snapshot = { board: Board; selection: string[] };
const keep = (list: Snapshot[], item: Snapshot) => [...list.slice(-49), item];
const empty: Snapshot[] = [];

export function useDraft(id: string, original: Board) {
  const key = 'concept-map:v1:' + id;
  const [editing, setEditing] = useState(false);
  const [past, setPast] = useState(empty);
  const [future, setFuture] = useState(empty);
  const [draft, setDraft] = useState<Board>();
  const [warning, setWarning] = useState('');
  const map = editing && draft ? draft : original;

  useEffect(() => {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return;
      const raw = JSON.parse(stored);
      if (raw.nodes.length > 2000 || raw.edges.length > 5000) throw Error();
      setDraft(toBoard(raw, original.origin));
    } catch {
      setWarning('초안을 열 수 없어요. 작업을 마치면 파일로 내보내 주세요.');
    }
  }, [key, original]);

  function save(board: Board) {
    const changed = board !== original;
    setDraft(changed ? board : undefined);
    try {
      if (changed) localStorage.setItem(key, JSON.stringify(toCanvas(board)));
      else localStorage.removeItem(key);
      setWarning('');
    } catch {
      setWarning(changed ? '저장하지 못했어요. 파일로 내보내 주세요.' : '저장한 초안을 지울 수 없어요. 브라우저 설정을 확인해 주세요.');
    }
  }

  function commit(selection: string[], change: Pick<Board, 'nodes'> | Pick<Board, 'edges'> | Pick<Board, 'edges' | 'nodes'>) {
    setPast(keep(past, { board: map, selection }));
    setFuture(empty);
    const next = { ...map, ...change };
    if (next.nodes !== map.nodes) next.nodes = reserveDiagrams(next.nodes);
    save(next);
  }

  function travel(selection: string[], redo: boolean) {
    const list = redo ? future : past;
    const step = list.at(-1);
    if (!step) return;
    const current = { board: map, selection };
    setPast(redo ? keep(past, current) : past.slice(0, -1));
    setFuture(redo ? future.slice(0, -1) : keep(future, current));
    save(step.board);
    return step;
  }

  /** GitHub에 저장한 뒤 지금 보드를 새 기준으로 삼고 브라우저 초안을 지웁니다. */
  function accept() {
    setDraft(undefined);
    try {
      localStorage.removeItem(key);
    } catch {}
    setWarning('');
  }

  function restore() {
    if (!window.confirm('저장하지 않은 변경과 편집 기록을 지우고 마지막으로 저장한 상태로 돌아갈까요?')) return false;
    setPast(empty);
    setFuture(empty);
    save(original);
    return true;
  }

  function download() {
    const body = JSON.stringify(toCanvas(map), null, 2) + '\n';
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = id + '.canvas';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  return { editing, setEditing, map, hasDraft: !!draft, warning, commit, travel, accept, canUndo: !!past.length, canRedo: !!future.length, restore, download };
}

// 원본과 겹치지 않는 빈 공간을 화면 중심에서부터 찾습니다.
export function place(nodes: Card[], point: { x: number; y: number }, width: number, height: number, gridOrigin?: Board['origin']) {
  const candidates = nodes.filter((n) => n.type === 'text' && !n.inset);
  const align = (pos: number, axis: 'x' | 'y') => (gridOrigin ? snap(pos, gridOrigin[axis]) : Math.round(pos));
  const x = align(point.x - width / 2, 'x'),
    y = align(point.y - height / 2, 'y');
  const stride = (size: number) => Math.ceil(size / GRID) * GRID + 2 * GRID;
  const free = (a: number, b: number) =>
    candidates.every((n) => a + width + 20 <= n.x || a >= n.x + n.width + 20 || b + height + 20 <= n.y || b >= n.y + n.height + 20);
  for (let r = 0; r <= 10; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const a = x + dx * stride(width),
          b = y + dy * stride(height);
        if (free(a, b)) return { x: a, y: b };
      }
    }
  }
  return { x: align(Math.max(...nodes.map((n) => n.x + n.width)) + 48, 'x'), y };
}

export function makeEdge(a: Card, b: Card): Canvas['edges'][number] {
  const dx = b.x + b.width / 2 - a.x - a.width / 2;
  const dy = b.y + b.height / 2 - a.y - a.height / 2;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  return {
    id: crypto.randomUUID(),
    fromNode: a.id,
    toNode: b.id,
    fromSide: horizontal ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'bottom' : 'top',
    toSide: horizontal ? (dx > 0 ? 'left' : 'right') : dy > 0 ? 'top' : 'bottom',
    fromEnd: 'none',
    toEnd: 'arrow',
  };
}
