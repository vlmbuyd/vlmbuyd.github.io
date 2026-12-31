'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import { NodeSelection, type Transaction } from '@tiptap/pm/state';
import { closeHistory } from '@tiptap/pm/history';
import { applyPhotoLayout, normalizePhoto, type PhotoOptions } from '@/lib/photoLayout';
import { useAIName } from '../lib/ai';
import { storeImage } from '../lib/images';
import { addPhotos, arrangePhotos, photoRowState, removeFromRow, rowLimit, type PhotoAction } from './photoRows';
import { photoWidth } from './photoView';
import PhotoCropper from './PhotoCropper';
import s from './PhotoTools.module.css';
import write from '../write.module.css';

type Props = { editor: Editor; draftId: string; flash: (message: string) => void; /** 이 사진을 붙여 AI에게 부탁합니다. */ onAsk?: () => void };
type Upload = 'replace' | 'add' | 'carousel';
type Panel = 'layout' | 'crop' | 'description' | 'more';
const alignments = [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']] as const;

export default function PhotoTools(props: Props) {
  useLayoutEffect(() => {
    const dom = props.editor.view.dom;
    dom.classList.add(s.photoEditor);
    return () => dom.classList.remove(s.photoEditor);
  }, [props.editor]);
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

function Tools({ editor, draftId, flash, onAsk, pos, attrs, row }: Props & Selected) {
  const photo = attrs.photo as PhotoOptions | null;
  const name = useAIName();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [cropSrc, setCropSrc] = useState('');
  const [width, setWidth] = useState(() => photo?.width ?? 100);
  const [caption, setCaption] = useState(photo?.caption ?? '');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const action = useRef<Upload>('replace');
  const getFrame = () => editor.view.nodeDOM(pos) as HTMLElement;
  // 되돌리기로 값이 바뀌면 도구의 칸도 따라갑니다. 정한 너비가 없으면 지금 보이는 너비에서 시작합니다.
  useLayoutEffect(() => {
    const frame = editor.view.nodeDOM(pos);
    setWidth(photo?.width ?? (frame instanceof HTMLElement ? photoWidth(frame, photo) : 100));
    if (document.activeElement?.id !== 'photo-caption') setCaption(photo?.caption ?? '');
  }, [editor, pos, photo]);
  const toggle = (name: Panel) => setPanel(prev => prev === name ? null : name);

  // 다른 사진으로 옮겨 갈 때만 가로로 스크롤합니다. 사용자가 쓸어 보는 동안에는 따라가지 않습니다.
  useLayoutEffect(() => {
    if (!row.carousel) return;
    const frame = editor.view.nodeDOM(pos);
    if (!(frame instanceof HTMLElement)) return;
    const track = frame.closest<HTMLElement>('.ed-carousel');
    if (!track) return;
    const parent = track.getBoundingClientRect();
    const selected = frame.getBoundingClientRect();
    track.scrollLeft += (selected.left + selected.right - parent.left - parent.right) / 2;
  }, [editor, pos, row.carousel, row.count]);

  // 사진 바로 아래에 붙어 함께 움직이고, 아래에 자리가 없으면 위로, 그것도 없으면 화면 아래 끝에 붙입니다.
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
      const track = frame.closest('.ed-carousel')?.getBoundingClientRect();
      const visible = r.bottom > top && r.top < bottom && (!track || (r.right > track.left && r.left < track.right));
      bar.style.visibility = visible ? 'visible' : 'hidden';
      const left = Math.max(8, Math.min(innerWidth - bar.offsetWidth - 8, (r.left + r.right - bar.offsetWidth) / 2));
      bar.style.left = left + 'px';
      const above = r.top - bar.offsetHeight - 8;
      const below = r.bottom + 8;
      const y = below + bar.offsetHeight <= bottom ? below : above >= top ? above : bottom - bar.offsetHeight;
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
  /** 한마디는 적는 대로 사진 아래에 보입니다. 입력하던 칸의 커서는 그대로 둡니다. */
  const writeCaption = (text: string) => {
    setCaption(text);
    const { state } = editor;
    if (pos >= state.doc.content.size || state.doc.nodeAt(pos)?.type.name !== 'image') return;
    const now = state.doc.nodeAt(pos)!.attrs;
    const tr = state.tr.setNodeMarkup(pos, undefined, { ...now, photo: normalizePhoto({ ...(now.photo as PhotoOptions | null), caption: text }) });
    editor.view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, pos)));
  };
  const arrange = (kind: PhotoAction) => commit(arrangePhotos(editor.state, pos, kind), true);
  const remove = () => {
    const { state } = editor;
    if (row.count < 2) return editor.chain().focus().deleteSelection().run();
    commit(removeFromRow(state, pos));
  };
  const openCrop = () => {
    const img = getFrame().querySelector('img');
    if (!img?.naturalWidth || img.dataset.img === 'broken') return flash('사진을 불러온 뒤 다시 시도해 주세요.');
    setCropSrc(img.src);
    setPanel('crop');
  };
  const choose = (mode: Upload) => {
    action.current = mode;
    if (input.current) input.current.multiple = mode !== 'replace';
    input.current?.click();
  };
  const upload = async (files: File[]) => {
    const node = editor.state.doc.nodeAt(pos);
    const mode = action.current;
    if (mode === 'add' && files.length + row.count > rowLimit) {
      return flash('가로 배치는 한 줄에 네 장까지 가능해요. 더 넣으려면 캐러셀을 선택해 주세요.');
    }
    setBusy(true);
    try {
      const sources: string[] = [];
      // 큰 원본 여러 장을 동시에 메모리에 올리지 않고 파일을 고른 순서대로 처리합니다.
      for (const file of files) sources.push((await storeImage(file, draftId)).src);
      if (editor.isDestroyed) return;
      const { state } = editor;
      if (!node || pos >= state.doc.content.size || state.doc.nodeAt(pos) !== node) return flash('편집 중에 사진 위치가 바뀌었어요. 다시 선택해 주세요.');
      if (mode === 'replace') {
        change({ crop: undefined, ratio: undefined }, { src: sources[0], originalHtml: null, width: null, height: null });
      } else {
        const tr = addPhotos(state, pos, sources, mode === 'carousel');
        if (!tr) return flash('사진 배치가 바뀌었어요. 다시 선택해 주세요.');
        commit(tr, true);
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
        <div className={s.quick}>
          <input id="photo-caption" value={caption} placeholder="사진 아래에 적을 한마디" aria-label="사진 아래에 적을 한마디" autoComplete="off"
            onChange={e => writeCaption(e.target.value)}
            onKeyDown={e => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
              e.preventDefault();
              editor.view.focus();
            }} />
          {!row.carousel && (
            <div className={s.group}>
              {!row.canSplit && (
                <div className={s.seg} role="group" aria-label="사진 정렬">
                  {alignments.map(([value, label]) => <button key={value} type="button" aria-pressed={(photo?.align ?? 'center') === value} onClick={() => change({ align: value })}>{label}</button>)}
                </div>
              )}
              <input aria-label="사진 너비" title="사진 너비" type="range" min="10" max="100" value={width}
                onChange={e => {
                  setWidth(e.target.valueAsNumber);
                  applyPhotoLayout(getFrame(), { ...photo, width: e.target.valueAsNumber });
                }}
                onPointerUp={e => change({ width: e.currentTarget.valueAsNumber })}
                onKeyUp={e => { if (e.key.startsWith('Arrow') || ['Home', 'End', 'PageDown', 'PageUp'].includes(e.key)) change({ width: e.currentTarget.valueAsNumber }); }}
              />
              <output>{Math.round(width)}%</output>
            </div>
          )}
        </div>
        <div className={s.tabs}>
          <button type="button" aria-expanded={panel === 'layout'} onClick={() => toggle('layout')}><i className={s.columns} />여러 장 놓기</button>
          {row.carousel && <button type="button" disabled={busy} onClick={() => choose('carousel')}>＋ 추가</button>}
          <button type="button" onClick={openCrop}><i className={s.crop} />자르기</button>
          {onAsk && <button type="button" title="가리기, 표시하기, 설명 쓰기처럼 이 사진에 할 일을 부탁해요" onClick={onAsk}>{name}에게 부탁</button>}
          <button type="button" aria-label="사진 더보기" aria-expanded={panel === 'more'} onClick={() => toggle('more')}>•••</button>
        </div>
        {panel === 'layout' && (
          <div className={s.panel}>
            {row.adjacentCount > 1 && (
              <button type="button" className={s.apply} onClick={() => arrange('carousel')}>
                {row.adjacentCount === row.count ? '이 줄' : '이어진 사진'} {row.adjacentCount}장을 캐러셀로 묶기
              </button>
            )}
            {row.count > 1 && row.count < row.adjacentCount &&
              <button type="button" onClick={() => arrange('carouselRow')}>이 줄 {row.count}장만 캐러셀로 묶기</button>}
            {row.canSplit ? (
              <>
                <div className={s.group}>
                  <button type="button" disabled={!row.canMoveLeft} onClick={() => arrange('left')}>← 왼쪽으로</button>
                  <button type="button" disabled={!row.canMoveRight} onClick={() => arrange('right')}>오른쪽으로 →</button>
                </div>
                {row.carousel && <button type="button" onClick={() => arrange('rows')}>가로로 나란히 놓기{row.count > rowLimit ? ` (${Math.ceil(row.count / rowLimit)}줄)` : ''}</button>}
                <button type="button" onClick={() => arrange('split')}>세로로 한 장씩 놓기</button>
              </>
            ) : null}
            {row.canJoinPrevious && <button type="button" onClick={() => arrange('joinPrevious')}>{row.carousel ? '위 사진을 캐러셀에 추가' : '위 사진과 가로로 놓기'}</button>}
            {row.canJoinNext && <button type="button" onClick={() => arrange('joinNext')}>{row.carousel ? '아래 사진을 캐러셀에 추가' : '아래 사진과 가로로 놓기'}</button>}
            {row.adjacentCount === 1 && <button type="button" disabled={busy} onClick={() => choose('carousel')}>사진을 추가해 캐러셀 만들기</button>}
            {!row.carousel && row.count > 0 && row.count < rowLimit && <button type="button" disabled={busy} onClick={() => choose('add')}>＋ 옆에 사진 추가</button>}
            {row.count === 0 && <p>사진을 별도 문단에 두면 다른 사진과 나란히 놓을 수 있어요.</p>}
            {!row.carousel && row.count >= rowLimit && <p>한 줄에 네 장까지 놓을 수 있어요.</p>}
          </div>
        )}
        {panel === 'description' && (
          <form className={s.panel} onSubmit={e => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            change({}, { alt: String(fields.get('alt')).trim() });
          }}>
            <label>화면을 읽어 주는 기기에 들려줄 설명<input name="alt" autoFocus defaultValue={String(attrs.alt ?? '')} placeholder="사진에 담긴 장면을 적어 주세요" /></label>
            <div className={s.group}>
              <button type="button" onClick={() => setPanel(null)}>취소</button>
              <button type="submit" className={s.apply}>적용</button>
            </div>
          </form>
        )}
        {panel === 'more' && (
          <div className={s.panel}>
            <button type="button" onClick={() => toggle('description')}>대체 텍스트 쓰기</button>
            <button type="button" disabled={busy} onClick={() => choose('replace')}>다른 사진으로 바꾸기</button>
            {row.carousel
              ? <button type="button" disabled={!photo?.crop} onClick={() => change({ crop: undefined, ratio: undefined })}>자르기 초기화</button>
              : <button type="button" onClick={() => change({ width: row.count > 1 ? 100 : undefined, crop: undefined, ratio: undefined, align: undefined })}>크기와 자르기 초기화</button>}
            <button type="button" className={s.remove} onClick={remove}>사진 삭제</button>
          </div>
        )}
        <input ref={input} type="file" accept="image/*" hidden onChange={e => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          if (files.length) void upload(files);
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
