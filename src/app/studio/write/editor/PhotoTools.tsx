'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import { NodeSelection, type Transaction } from '@tiptap/pm/state';
import { closeHistory } from '@tiptap/pm/history';
import { applyPhotoLayout, normalizePhoto, type PhotoOptions } from '@/lib/photoLayout';
import { storeImage } from '../lib/images';
import { arrangePhotos, photoRowState, type PhotoAction } from './photoRows';
import { photoWidth } from './photoView';
import PhotoCropper from './PhotoCropper';
import s from './PhotoTools.module.css';
import write from '../write.module.css';

type Props = { editor: Editor; draftId: string; flash: (message: string) => void };
type Panel = 'layout' | 'size' | 'crop' | 'description' | 'more';
const alignments = [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']] as const;

export default function PhotoTools(props: Props) {
  const selected = useEditorState({
    editor: props.editor,
    selector: ({ editor }) => {
      const sel = editor.state.selection;
      if (!(sel instanceof NodeSelection) || sel.node.type.name !== 'image') return null;
      return { pos: sel.from, attrs: sel.node.attrs, row: photoRowState(editor.state, sel.from) };
    },
  });
  return selected && <Tools key={selected.pos + ':' + selected.attrs.src} {...props} {...selected} />;
}

type Selected = { pos: number; attrs: Record<string, unknown>; row: ReturnType<typeof photoRowState> };

function Tools({ editor, draftId, flash, pos, attrs, row }: Props & Selected) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [cropSrc, setCropSrc] = useState('');
  const [width, setWidth] = useState(100);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const action = useRef<'replace' | 'add'>('replace');
  const photo = attrs.photo as PhotoOptions | null;
  const getFrame = () => editor.view.nodeDOM(pos) as HTMLElement;
  const toggle = (name: Panel) => setPanel(prev => prev === name ? null : name);

  // 사진과 함께 움직이고, 화면 위쪽에서는 글쓰기 도구 아래에 붙입니다.
  useLayoutEffect(() => {
    const bar = box.current;
    const frame = editor.view.nodeDOM(pos);
    if (!bar || !(frame instanceof HTMLElement)) return;
    const writer = bar.closest('.' + write.writer);
    const header = writer?.querySelector('.' + write.bar);
    const mobile = writer?.querySelector('.' + write.mobileBar);
    const fit = () => {
      const r = frame.getBoundingClientRect();
      const vv = window.visualViewport;
      const top = Math.max((header?.getBoundingClientRect().bottom ?? 0) + 6, (vv?.offsetTop ?? 0) + 6);
      const bottom = Math.min(vv ? vv.offsetTop + vv.height : innerHeight, mobile?.getBoundingClientRect().top || innerHeight) - 8;
      const visible = r.bottom > top && r.top < bottom;
      bar.style.visibility = visible ? 'visible' : 'hidden';
      const left = Math.max(8, Math.min(innerWidth - bar.offsetWidth - 8, (r.left + r.right - bar.offsetWidth) / 2));
      bar.style.left = left + 'px';
      const above = r.top - bar.offsetHeight - 8;
      const below = r.bottom + 8;
      const y = above < top && below + bar.offsetHeight <= bottom ? below : above;
      bar.style.top = Math.max(top, Math.min(bottom - bar.offsetHeight, y)) + 'px';
      bar.style.maxHeight = Math.max(100, bottom - top) + 'px';
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    observer.observe(bar);
    window.addEventListener('scroll', fit, true);
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    const dismiss = (e: PointerEvent) => {
      if (panel !== 'crop' && !bar.contains(e.target as Node)) setPanel(null);
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', fit, true);
      window.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('resize', fit);
      document.removeEventListener('pointerdown', dismiss, true);
    };
  }, [editor, pos, panel, attrs]);

  const commit = (tr: Transaction | null, scroll = false) => {
    if (!tr) return;
    editor.view.dispatch(scroll ? tr.scrollIntoView() : tr);
    editor.view.focus();
    setPanel(null);
  };
  const change = (delta: PhotoOptions, extra: Record<string, unknown> = {}) => {
    const { state } = editor;
    if (pos >= state.doc.content.size || state.doc.nodeAt(pos)?.type.name !== 'image') return;
    const next = normalizePhoto({ ...photo, ...delta });
    const tr = closeHistory(state.tr).setNodeMarkup(pos, undefined, { ...attrs, ...extra, photo: next });
    commit(tr.setSelection(NodeSelection.create(tr.doc, pos)));
  };
  const arrange = (kind: PhotoAction) => commit(arrangePhotos(editor.state, pos, kind), true);
  const remove = () => {
    const { state } = editor;
    if (row.count < 2) return editor.chain().focus().deleteSelection().run();
    const parent = state.doc.resolve(pos);
    const previous = parent.nodeBefore;
    const next = state.doc.resolve(pos + 1).nodeAfter;
    const separator = (n: typeof previous) => n && (n.isText || n.type.name === 'softBreak' || n.type.name === 'hardBreak');
    const before = separator(previous) ? previous!.nodeSize : 0;
    const after = !before && separator(next) ? next!.nodeSize : 0;
    commit(closeHistory(state.tr).delete(pos - before, pos + 1 + after));
  };
  const openCrop = () => {
    const img = getFrame().querySelector('img');
    if (!img?.naturalWidth || img.dataset.img === 'broken') return flash('사진을 불러온 뒤 다시 시도해 주세요.');
    setCropSrc(img.src);
    setPanel('crop');
  };
  const choose = (mode: 'replace' | 'add') => {
    action.current = mode;
    input.current?.click();
  };
  const upload = async (file: File) => {
    const node = editor.state.doc.nodeAt(pos);
    const mode = action.current;
    setBusy(true);
    try {
      const { src } = await storeImage(file, draftId);
      if (editor.isDestroyed) return;
      const { state } = editor;
      if (!node || pos >= state.doc.content.size || state.doc.nodeAt(pos) !== node) return flash('편집 중에 사진 위치가 바뀌었어요. 다시 선택해 주세요.');
      if (mode === 'replace') {
        change({ crop: undefined, ratio: undefined }, { src, originalHtml: null, width: null, height: null });
      } else {
        const tr = closeHistory(state.tr);
        if (!photo) tr.setNodeMarkup(pos, undefined, { ...attrs, photo: { width: 100 } });
        tr.insert(pos + 1, [state.schema.nodes.softBreak.create(), state.schema.nodes.image.create({ src, alt: '', photo: { width: 100 } })]);
        commit(tr.setSelection(NodeSelection.create(tr.doc, pos + 2)), true);
      }
    } catch {
      flash('사진을 넣지 못했어요. 파일을 다시 확인해 주세요.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div ref={box} className={s.tools} data-photo-tools="" role="group" aria-label="사진 편집"
        onMouseDown={e => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); }}
        onKeyDown={e => {
          if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            setPanel(null);
            editor.view.focus();
          }
        }}>
        <div className={s.tabs}>
          <button type="button" aria-expanded={panel === 'layout'} onClick={() => toggle('layout')}><i className={s.columns} />배치</button>
          <button type="button" aria-expanded={panel === 'size'} onClick={() => { setWidth(photoWidth(getFrame(), photo)); toggle('size'); }}>크기</button>
          <button type="button" onClick={openCrop}><i className={s.crop} />자르기</button>
          <button type="button" aria-expanded={panel === 'description'} onClick={() => toggle('description')}>설명</button>
          <button type="button" aria-label="사진 더보기" aria-expanded={panel === 'more'} onClick={() => toggle('more')}>•••</button>
        </div>
        {panel === 'layout' && (
          <div className={s.panel}>
            {row.canSplit ? (
              <>
                <div className={s.group}>
                  <button type="button" disabled={!row.canMoveLeft} onClick={() => arrange('left')}>← 왼쪽으로</button>
                  <button type="button" disabled={!row.canMoveRight} onClick={() => arrange('right')}>오른쪽으로 →</button>
                </div>
                <button type="button" onClick={() => arrange('split')}>세로로 한 장씩 놓기</button>
              </>
            ) : (
              <div className={s.group} role="group" aria-label="사진 정렬">
                {alignments.map(([value, label]) => <button key={value} type="button" aria-pressed={(photo?.align ?? 'center') === value} onClick={() => change({ align: value })}>{label}</button>)}
              </div>
            )}
            {row.canJoinPrevious && <button type="button" onClick={() => arrange('joinPrevious')}>위 사진과 가로로 놓기</button>}
            {row.canJoinNext && <button type="button" onClick={() => arrange('joinNext')}>아래 사진과 가로로 놓기</button>}
            {row.count > 0 && row.count < 4 && <button type="button" disabled={busy} onClick={() => choose('add')}>＋ 옆에 사진 추가</button>}
            {row.count === 0 && <p>사진을 별도 문단에 두면 다른 사진과 나란히 놓을 수 있어요.</p>}
            {row.count >= 4 && <p>한 줄에 네 장까지 놓을 수 있어요.</p>}
          </div>
        )}
        {panel === 'size' && (
          <div className={s.panel}>
            <div className={s.group}>
              <input aria-label="사진 너비" type="range" min="10" max="100" value={width}
                onChange={e => {
                  setWidth(e.target.valueAsNumber);
                  applyPhotoLayout(getFrame(), { ...photo, width: e.target.valueAsNumber });
                }}
                onPointerUp={e => change({ width: e.currentTarget.valueAsNumber })}
                onKeyUp={e => { if (e.key.startsWith('Arrow') || ['Home', 'End', 'PageDown', 'PageUp'].includes(e.key)) change({ width: e.currentTarget.valueAsNumber }); }}
              />
              <output>{width}%</output>
            </div>
            <div className={s.group}>
              {[25, 50, 75, 100].map(value => <button key={value} type="button" aria-pressed={width === value} onClick={() => change({ width: value })}>{value}%</button>)}
            </div>
            {row.count > 1 && <p>같은 줄에 있는 다른 사진에 맞춰 너비를 나눠요.</p>}
            <button type="button" onClick={() => change({ width: row.count > 1 ? 100 : undefined })}>기본 크기로</button>
          </div>
        )}
        {panel === 'description' && (
          <form className={s.panel} onSubmit={e => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            change({ caption: String(fields.get('caption')).trim() }, { alt: String(fields.get('alt')).trim() });
          }}>
            <label>사진 아래 설명<input name="caption" defaultValue={photo?.caption} placeholder="사진에 덧붙일 한마디" /></label>
            <label>대체 텍스트<input name="alt" defaultValue={String(attrs.alt ?? '')} placeholder="사진에 담긴 장면을 설명해 주세요" /></label>
            <div className={s.group}>
              <button type="button" onClick={() => setPanel(null)}>취소</button>
              <button type="submit" className={s.apply}>적용</button>
            </div>
          </form>
        )}
        {panel === 'more' && (
          <div className={s.panel}>
            <button type="button" disabled={busy} onClick={() => choose('replace')}>사진 교체</button>
            <button type="button" onClick={() => change({ width: row.count > 1 ? 100 : undefined, crop: undefined, ratio: undefined, align: undefined })}>크기와 자르기 초기화</button>
            <button type="button" className={s.remove} onClick={remove}>사진 삭제</button>
          </div>
        )}
        <input ref={input} type="file" accept="image/*" hidden onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void upload(file);
        }} />
      </div>
      {panel === 'crop' && <PhotoCropper src={cropSrc} alt={String(attrs.alt ?? '')} initial={photo?.crop}
        onClose={() => setPanel(null)}
        onApply={crop => {
          const img = getFrame().querySelector('img')!;
          change({ crop: crop ?? undefined, ratio: crop ? img.naturalWidth / img.naturalHeight : undefined });
        }} />}
    </>
  );
}
