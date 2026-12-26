'use client';

/** 본문 위에 떠 있는 찾기 막대. 찾는 일은 find.ts 가 합니다. */
import { useEffect, useRef, useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import { closeFind, readFind, replaceAll, replaceOne, search, step } from './find';
import { keyLabel } from './keys';
import s from './tools.module.css';

export type FindOpen = { replace: boolean; at: number };

export default function FindBar({ editor, open, onReplace, onClose, flash }: { editor: Editor; open: FindOpen; onReplace: (on: boolean) => void; onClose: () => void; flash: (m: string) => void }) {
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');
  const [exact, setExact] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { count, index } = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const found = readFind(e.state);
      return { count: found.matches.length, index: found.index };
    },
  });

  // 단축키를 다시 누르면 고른 글자로 새로 찾습니다.
  useEffect(() => {
    const { from, to, empty } = editor.state.selection;
    const picked = empty || !editor.isFocused ? '' : editor.state.doc.textBetween(from, to, '\n').trim();
    if (picked && !picked.includes('\n')) {
      setQuery(picked);
      search(editor.view, picked, exact);
    }
    input.current?.focus();
    input.current?.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open.at]);
  useEffect(() => () => {
    if (!editor.isDestroyed && readFind(editor.state).query) closeFind(editor.view);
  }, [editor]);

  const look = (q: string, same = exact) => {
    setQuery(q);
    setExact(same);
    search(editor.view, q, same);
  };
  return (
    <div className={s.find} role="search" aria-label="본문에서 찾기" onKeyDown={(e) => {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }}>
      <div className={s.findRow}>
        <input
          ref={input} id="find-text" value={query} placeholder="본문에서 찾기" aria-label="찾을 말" autoComplete="off" spellCheck={false}
          onChange={(e) => look(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            step(editor.view, e.shiftKey ? -1 : 1);
          }}
        />
        <output aria-live="polite">{query ? (count ? `${index + 1} / ${count}` : '없음') : ''}</output>
        <button type="button" aria-label="앞에서 찾기" title={`앞에서 찾기 ${keyLabel('⇧↵')}`} disabled={!count} onClick={() => step(editor.view, -1)}>↑</button>
        <button type="button" aria-label="다음 찾기" title={`다음 찾기 ${keyLabel('↵')}`} disabled={!count} onClick={() => step(editor.view, 1)}>↓</button>
        <button type="button" aria-label="대소문자 맞추기" title="대소문자 맞추기" aria-pressed={exact} onClick={() => look(query, !exact)}>Aa</button>
        <button type="button" aria-expanded={open.replace} title={`찾아 바꾸기 ${keyLabel('⌘⌥F')}`} onClick={() => onReplace(!open.replace)}>바꾸기</button>
        <button type="button" aria-label="찾기 닫기" title="닫기 Esc" onClick={onClose}>✕</button>
      </div>
      {open.replace && (
        <div className={s.findRow}>
          <input
            id="replace-text" value={text} placeholder="바꿀 말 (비워 두면 지워요)" aria-label="바꿀 말" autoComplete="off" spellCheck={false}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
              e.preventDefault();
              replaceOne(editor.view, text);
            }}
          />
          <button type="button" id="replace-one" disabled={!count} onClick={() => replaceOne(editor.view, text)}>하나 바꾸기</button>
          <button type="button" id="replace-all" disabled={!count} onClick={() => flash(`${replaceAll(editor.view, text)}곳을 바꿨어요. ${keyLabel('⌘Z')}로 되돌릴 수 있어요.`)}>모두 바꾸기</button>
        </div>
      )}
    </div>
  );
}
