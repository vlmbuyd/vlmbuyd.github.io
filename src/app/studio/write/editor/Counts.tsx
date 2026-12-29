'use client';

/** 더 보기 메뉴 아래의 글자 수, 단어 수, 읽는 시간. 글자를 골랐으면 고른 만큼만 셉니다. */
import { useEditorState, type Editor } from '@tiptap/react';
import type { Node as PMNode } from '@tiptap/pm/model';
import s from './tools.module.css';

type Sum = { chars: number; words: number };
const cache = new WeakMap<PMNode, Sum>();
const add = (sum: Sum, text: string) => {
  sum.chars += text.replace(/\s+/g, '').length;
  sum.words += text.split(/\s+/).filter(Boolean).length;
};
function count(doc: PMNode): Sum {
  const known = cache.get(doc);
  if (known) return known;
  const sum = { chars: 0, words: 0 };
  doc.descendants((node) => {
    if (!node.isTextblock) return true;
    // 본문 그림과 컨셉 맵의 설계도, HTML 원문은 읽는 글이 아니라서 세지 않습니다.
    if (node.attrs.language !== 'sketch' && node.attrs.language !== 'canvas' && node.type.name !== 'rawBlock') add(sum, node.textBetween(0, node.content.size, undefined, ' '));
    return false;
  });
  cache.set(doc, sum);
  return sum;
}

export default function Counts({ editor, minutes }: { editor: Editor; minutes: number }) {
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const { selection, doc } = e.state;
      const all = count(doc);
      if (selection.empty) return { ...all, picked: false };
      const part = { chars: 0, words: 0 };
      add(part, doc.textBetween(selection.from, selection.to, ' ', ' '));
      return part.chars ? { ...part, picked: true } : { ...all, picked: false };
    },
  });
  const n = (v: number) => v.toLocaleString('ko-KR');
  return (
    <span className={s.counts} id="editor-counts" title="띄어쓰기를 뺀 글자 수, 단어 수, 읽는 데 걸리는 시간이에요. 글자를 고르면 고른 만큼만 세요.">
      {now.picked && <span>고른 글</span>}
      <span>{n(now.chars)}자</span>
      <span>{n(now.words)}단어</span>
      {!now.picked && <span>읽기 {minutes}분</span>}
    </span>
  );
}
