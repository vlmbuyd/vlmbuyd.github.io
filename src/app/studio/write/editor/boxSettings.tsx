'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { Node as PMNode } from '@tiptap/pm/model';
import { closeHistory } from '@tiptap/pm/history';
import { BOX_COLORS, CALLOUTS, type BoxColor, type CalloutKind } from '@/lib/writingBoxes';
import { boxColor, boxKind, EDIT_BOX, isBox, removeBox } from './boxView';
import s from '../write.module.css';

const colorNames: Record<BoxColor, string> = {
  blue: '파랑', lavender: '연보라', clay: '벽돌색', sage: '세이지 초록', ochre: '황토색',
};

// 예전 노트의 종류별 색은 그대로 보여 주고, 설정을 열었다 닫아도 원문은 바꾸지 않습니다.
const originalColors: Partial<Record<CalloutKind, BoxColor>> = {
  quote: 'ochre', tip: 'ochre', warning: 'clay', note: 'sage', open: 'lavender',
};

type Target = { pos: number; node: PMNode };

export default function BoxSettings({ editor }: { editor: Editor }) {
  const [target, setTarget] = useState<Target | null>(null);
  useEffect(() => {
    const root = editor.view.dom;
    const open = (event: Event) => {
      const pos = (event as CustomEvent<number>).detail;
      const node = editor.state.doc.nodeAt(pos);
      if (node && isBox(node)) setTarget({ pos, node });
    };
    root.addEventListener(EDIT_BOX, open);
    return () => root.removeEventListener(EDIT_BOX, open);
  }, [editor]);
  return target && <BoxDialog editor={editor} {...target} close={() => setTarget(null)} />;
}

function BoxDialog({ editor, pos, node, close }: Target & { editor: Editor; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fold = node.type.name === 'accordion';
  const quote = node.type.name === 'blockquote';
  const [kind, setKind] = useState(boxKind(node.attrs.kind));
  const [title, setTitle] = useState<string>((fold ? node.attrs.title : node.attrs.label) ?? '');
  const [tag, setTag] = useState<string>(node.attrs.tag ?? '');
  const original = boxColor(node.attrs.color) ?? (fold && node.attrs.title === '스터디에서 나눈 이야기' ? 'lavender' : originalColors[boxKind(node.attrs.kind)] ?? 'blue');
  const [color, setColor] = useState(original);
  const [deleting, setDeleting] = useState(false);
  const preset = CALLOUTS[kind];
  const name = fold ? '접기 블록' : quote ? '인용문' : '콜아웃';

  useLayoutEffect(() => {
    const el = dialog.current!;
    const vv = window.visualViewport;
    const fit = () => {
      const height = vv?.height ?? innerHeight;
      el.style.maxHeight = Math.max(120, height - 24) + 'px';
      el.style.top = (vv?.offsetTop ?? 0) + height / 2 + 'px';
    };
    fit();
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    el.showModal();
    return () => {
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
      el.close();
    };
  }, []);

  const finish = (action: 'apply' | 'unwrap' | 'delete') => {
    dialog.current?.close();
    close();
    if (editor.isDestroyed || editor.state.doc.nodeAt(pos) !== node) return;
    if (action === 'apply') {
      const unchanged = color === original && (fold ? title.trim() === node.attrs.title : kind === node.attrs.kind);
      const tint = unchanged ? node.attrs.color : color;
      const attrs = quote ? { color: color === 'blue' ? null : color }
        : fold ? { title: title.trim(), tag: tag.trim(), color: tint } : { kind, label: title.trim() || null, color: tint };
      // 열기만 했다 닫은 옛 학습 노트의 원문 형식은 그대로 둡니다.
      if (!Object.entries(attrs).some(([key, value]) => node.attrs[key] !== value)) return;
      editor.view.dispatch(closeHistory(editor.state.tr.setNodeMarkup(pos, undefined, attrs)));
    } else {
      const tr = removeBox(editor.state, pos, action === 'unwrap');
      if (tr) editor.view.dispatch(tr);
    }
    editor.view.focus();
  };

  return (
    <dialog
      className={s.boxDialog}
      ref={dialog}
      aria-label={name + ' 설정'}
      onCancel={close}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      onKeyDown={e => e.stopPropagation()}
    >
      <form onSubmit={e => { e.preventDefault(); finish('apply'); }}>
        <header>
          <b>{name} 설정</b>
          <button type="button" aria-label="닫기" onClick={close}>×</button>
        </header>
        {!quote && <label>
          제목
          <input value={title} placeholder={fold ? '펼쳐 보기' : preset.label} onChange={e => setTitle(e.target.value)} />
        </label>}
        {!quote && (fold ? (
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
        ))}
        <fieldset>
          <legend>색상</legend>
          <div className={s.boxColors}>
            {BOX_COLORS.map(c => (
              <label key={c}>
                <input type="radio" name="box-color" checked={color === c} onChange={() => setColor(c)} />
                <span aria-hidden="true" style={{ background: c === 'blue' ? 'var(--accent)' : 'var(--pencil-' + c + ')' }} />
                {colorNames[c]}
              </label>
            ))}
          </div>
        </fieldset>
        <footer>
          {deleting ? (
            <>
              <button type="button" className={s.ghost} onClick={() => setDeleting(false)}>취소</button>
              <button type="button" className={s.danger} onClick={() => finish('delete')}>내용까지 삭제</button>
            </>
          ) : (
            <>
              <button type="button" className={s.danger} onClick={() => setDeleting(true)}>삭제</button>
              <button type="button" className={s.ghost} onClick={() => finish('unwrap')}>내용만 남기기</button>
              <button type="submit" className={s.primary}>적용</button>
            </>
          )}
        </footer>
      </form>
    </dialog>
  );
}
