'use client';

/** 고른 블록이 어디까지인지 하위 블록까지 한 덩어리로 옅게 덮어 보여 줍니다. 글머리표, 사진, 코드처럼 바탕이 따로 있는 것도 함께 덮습니다. */
import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { unitEnd, unitLeft } from './blocks';
import { isPicked } from './blockSelection';
import { topUnits } from './nest';
import s from '../write.module.css';

type Area = { pos: number; top: number; left: number; width: number; height: number };

export default function PickedArea({ editor }: { editor: Editor }) {
  const host = useRef<HTMLDivElement>(null);
  const [areas, setAreas] = useState<Area[]>([]);

  useEffect(() => {
    const draw = () => {
      if (editor.isDestroyed) return;
      const { view, state } = editor;
      const base = host.current?.offsetParent?.getBoundingClientRect();
      if (!base || !isPicked(state)) return setAreas((a) => (a.length ? [] : a));
      const root = view.dom.getBoundingClientRect();
      const { paddingRight } = getComputedStyle(view.dom);
      const right = root.right - parseFloat(paddingRight);
      setAreas(topUnits(state).flatMap((u) => {
        const dom = view.nodeDOM(u.pos);
        if (!(dom instanceof HTMLElement)) return [];
        const own = dom.getBoundingClientRect();
        // 문단에 들여 쓴 하위 블록은 바로 뒤의 묶음에 있습니다.
        const after = u.pos + u.node.nodeSize;
        const kids = unitEnd(state.doc, u.pos) > after ? view.nodeDOM(after) : null;
        const bottom = kids instanceof HTMLElement ? kids.getBoundingClientRect().bottom : own.bottom;
        if (bottom <= own.top) return [];
        const left = unitLeft(view, u, own);
        return [{ pos: u.pos, top: own.top - base.top, left: left - base.left, width: Math.max(own.right, right) - left, height: bottom - own.top }];
      }));
    };
    draw();
    editor.on('transaction', draw);
    // 사진이 뜨거나 칸의 폭이 바뀌어 글이 밀리면 다시 맞춥니다.
    const watch = new ResizeObserver(draw);
    watch.observe(editor.view.dom);
    return () => {
      editor.off('transaction', draw);
      watch.disconnect();
    };
  }, [editor]);

  return (
    <div ref={host} className={s.pickedHost} aria-hidden="true">
      {areas.map(({ pos, ...at }) => <i key={pos} data-picked-area="" className={s.pickedArea} style={at} />)}
    </div>
  );
}
