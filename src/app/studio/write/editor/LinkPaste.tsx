'use client';

/** 주소 하나를 붙여 넣은 자리에 뜨는 작은 메뉴. 고르지 않고 이어 쓰면 주소가 그대로 남습니다. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { TextSelection } from '@tiptap/pm/state';
import { linkCard, linkInfo, type LinkInfo } from '../lib/linkInfo';
import { storeImage } from '../lib/images';
import { fetchPost } from '../lib/publish';
import { readMeta, splitPost } from '../lib/frontmatter';
import type { PostIndex } from '../Writer';
import s from './tools.module.css';

export type Pasted = { from: number; to: number; url: string };
const CHOICES = [
  { id: 'url', label: '주소 그대로', hint: '붙여 넣은 주소를 보여 줘요' },
  { id: 'title', label: '제목으로 바꾸기', hint: '페이지 제목에 링크를 걸어요' },
  { id: 'card', label: '링크 카드', hint: '그림, 제목, 설명을 상자에 담아요' },
] as const;

const read = async (path: string) => {
  const { description, photo } = readMeta(splitPost((await fetchPost(path)).text).frontMatter);
  return { description, photo };
};

export default function LinkPaste({ editor, pasted, posts, draftId, onClose, flash }: { editor: Editor; pasted: Pasted; posts: () => PostIndex[]; draftId: string; onClose: () => void; flash: (m: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(-1);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const choices = editor.isActive('table') ? CHOICES.slice(0, 2) : CHOICES;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      if (editor.isDestroyed || pasted.to > editor.state.doc.content.size) return;
      const at = editor.view.coordsAtPos(pasted.from);
      const end = editor.view.coordsAtPos(pasted.to);
      const below = end.bottom + 6;
      el.style.left = `${Math.max(8, Math.min(at.left, innerWidth - el.offsetWidth - 8))}px`;
      el.style.top = `${below + el.offsetHeight > innerHeight - 8 ? at.top - el.offsetHeight - 6 : below}px`;
    };
    fit();
    window.addEventListener('scroll', fit, true);
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('scroll', fit, true);
      window.removeEventListener('resize', fit);
    };
  }, [editor, pasted]);

  const pick = async (id: (typeof CHOICES)[number]['id']) => {
    if (working.current) return;
    if (id === 'url') return (onClose(), void editor.commands.focus());
    working.current = true;
    setBusy(true);
    const before = editor.state.doc;
    try {
      const info: LinkInfo = await linkInfo(pasted.url, posts(), read, id === 'card');
      const src = info.image ? (await storeImage(info.image, draftId).catch(() => null))?.src : info.photo;
      if (editor.isDestroyed) return;
      const { state, view } = editor;
      if (state.doc !== before) return flash('읽는 동안 글이 바뀌어서 주소를 그대로 뒀어요.');
      const { schema } = state;
      if (id === 'title') {
        const text = schema.text(info.title, [schema.marks.link.create({ href: info.href })]);
        view.dispatch(state.tr.replaceWith(pasted.from, pasted.to, text).removeStoredMark(schema.marks.link).scrollIntoView());
      } else {
        const card = schema.nodeFromJSON(linkCard(info, src));
        const $at = state.doc.resolve(pasted.from);
        const alone = $at.parent.textContent === pasted.url && !($at.node(-1).type.name === 'listItem' && $at.index(-1) === 0);
        const tr = state.tr;
        if (alone) tr.replaceWith($at.before(), $at.after(), card);
        else tr.insert($at.after(), card).delete(pasted.from, pasted.to);
        // 카드 다음 줄에서 이어 쓰게 합니다.
        const end = tr.mapping.map($at.after());
        if (!tr.doc.nodeAt(end)) tr.insert(end, schema.nodes.paragraph.create());
        tr.setSelection(TextSelection.near(tr.doc.resolve(end + 1)));
        view.dispatch(tr.scrollIntoView());
      }
      view.focus();
    } catch (e) {
      flash(e instanceof Error ? e.message : '제목을 읽지 못했어요. 주소는 그대로 남겨 뒀어요.');
    } finally {
      onClose();
    }
  };

  // 고르지 않고 글을 이어 쓰거나 다른 곳을 누르면 조용히 닫습니다.
  useEffect(() => {
    const changed = () => { if (!working.current) onClose(); };
    const down = (e: PointerEvent) => { if (!working.current && !box.current?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229 || working.current || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const n = choices.length;
      if (e.key === 'ArrowDown') setIndex((i) => (i + 1) % n);
      else if (e.key === 'ArrowUp') setIndex((i) => (i <= 0 ? n - 1 : i - 1));
      else if (e.key === 'Escape') onClose();
      else if ((e.key === 'Enter' || e.key === 'Tab') && index >= 0) void pick(choices[index].id);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    editor.on('update', changed);
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key, true);
    return () => {
      editor.off('update', changed);
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key, true);
    };
  });

  return (
    <div ref={box} id="link-paste" className={s.linkPaste} role="listbox" aria-label="링크 넣는 방법" aria-busy={busy} onMouseDown={(e) => e.preventDefault()}>
      {busy ? <p role="status">페이지를 읽는 중이에요</p> : choices.map((c, i) => (
        <button key={c.id} type="button" role="option" data-choice={c.id} aria-selected={i === index} onMouseMove={() => setIndex(i)} onClick={() => void pick(c.id)}>
          <b>{c.label}</b>
          <small>{c.hint}</small>
        </button>
      ))}
    </div>
  );
}
