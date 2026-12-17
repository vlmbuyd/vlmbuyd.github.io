import { useEffect, useRef, useState } from 'react';
import { content } from './board';
import { ink, type Card } from './model';
import type { useDraft } from './useDraft';
import s from './map.module.css';

const paths = {
  pencil: 'M3 21l1.6-5.5L17.3 2.7Q19 1 21.5 4q1.3 1.4-.3 3L8.4 19.6z M5 15.3l3.7 3.8M15.4 4.7l4.1 4 M12 21q6-1 10 0',
  plus: 'M3 12Q10 11.5 21 12M12 3l-.4 18',
  undo: 'M2 10Q15 0 20 9q5 11-11 10M3 3l-1 7 7 1',
  redo: 'M22 10Q9 0 4 9q-5 11 11 10M21 3l1 7-7 1',
  download: 'M12 2l.2 13M6 10l6 6 6-6M3 15l-.1 6h18l-.3-6',
  snap: 'M7 3l-.3 18M17 3l-.3 18M3 7l18-.3M3 17l18-.3',
  multi: 'M3 4l12-.5V15H3ZM20 9l.3 11-11 .5M6 9l2 2 4-4',
  tick: 'M3 12l6 6L21 5',
  upload: 'M12 16l.2-13M6 8l6-6 6 6M3 15l-.1 6h18l-.3-6',
};
export function Mark({ icon }: { icon: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" className={s.mark} width="20" height="20" viewBox="0 0 24 24">
      <path d={paths[icon]} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Tools = {
  draft: ReturnType<typeof useDraft>;
  grid: boolean;
  toggleGrid: () => void;
  multi: boolean;
  selecting?: number;
  toggleMulti: () => void;
  add: () => void;
  restore: () => void;
  travel: (redo: boolean) => void;
  importCanvas: (file: File) => void;
};
export function EditorTools({ draft, add, restore, travel, importCanvas, grid, toggleGrid, multi, selecting, toggleMulti }: Tools) {
  const hint = multi ? '빈 곳에서 드래그하거나 카드를 하나씩 누르세요.' : draft.hasDraft ? '이 브라우저에 초안을 저장했어요.' : '이 브라우저에만 저장합니다.';
  return (
    <div className={s.tools} role="group" aria-label="컨셉맵 편집 도구">
      <button onClick={add} className={s.action}>
        <Mark icon="plus" />
        카드 추가
      </button>
      <button aria-label="되돌리기" title="되돌리기 (⌘/Ctrl+Z)" onClick={() => travel(false)} disabled={!draft.canUndo}>
        <Mark icon="undo" />
      </button>
      <button aria-label="다시 실행" title="다시 실행 (⌘/Ctrl+Shift+Z)" onClick={() => travel(true)} disabled={!draft.canRedo}>
        <Mark icon="redo" />
      </button>
      <button aria-label="격자 맞춤" title="격자 맞춤 (Alt로 잠시 해제)" aria-pressed={grid} onClick={toggleGrid}>
        <Mark icon="snap" />
        <span>격자 맞춤</span>
      </button>
      <button aria-label="여러 장 선택" title="여러 장 선택 (Shift + 드래그 또는 클릭)" aria-pressed={multi} onClick={toggleMulti}>
        <Mark icon="multi" />
        <span>여러 장 선택</span>
      </button>
      <span role="status" data-warning={!!draft.warning || undefined}>
        {draft.warning || (selecting === undefined ? hint : `${selecting}장 선택`)}
      </span>
      <label className={s.importer} title="옵시디언 등에서 만든 .canvas 파일 불러오기">
        <Mark icon="upload" />
        가져오기
        <input
          type="file"
          accept=".canvas,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importCanvas(file);
            e.target.value = '';
          }}
        />
      </label>
      <button onClick={draft.download} title=".canvas 파일로 내보내기">
        <Mark icon="download" />
        내보내기
      </button>
      <button onClick={restore} disabled={!draft.hasDraft && !draft.canRedo && !draft.warning}>
        원본 복원
      </button>
    </div>
  );
}

export type Input = { raw: string; width: number; height: number; color?: string };
type Props = { card?: Card; close: () => void; submit: (values: Input) => void };
const palette = ['기본', '빨강', '주황', '노랑', '초록', '파랑', '보라'];
export function CardDialog({ card, close, submit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const group = card?.type === 'group';
  const [raw, setRaw] = useState((group ? card.label : card?.text) ?? '');
  const [color, setColor] = useState(card?.color);
  const [preview, setPreview] = useState(false);
  const title = group ? '그룹 수정' : card ? '카드 수정' : '카드 추가';
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector('textarea')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} className={s.dialog} aria-label={title} onCancel={close} onKeyDown={(e) => e.stopPropagation()}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!raw.trim()) return;
          const form = new FormData(e.currentTarget);
          submit({ raw, width: Number(form.get('width')), height: Number(form.get('height')), color });
        }}
      >
        <header>
          <Mark icon="pencil" />
          <h2>{title}</h2>
          <button type="button" onClick={close} aria-label="닫기">
            ×
          </button>
        </header>
        <div className={s.write}>
          <label htmlFor="concept-text">{group ? '그룹 이름' : '카드 내용'}</label>
          {!group && (
            <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>
              {preview ? '다시 쓰기' : '미리보기'}
            </button>
          )}
        </div>
        {preview ? (
          <div className={s.preview}>
            <div className={s.copy} dangerouslySetInnerHTML={{ __html: content(raw).html }} />
          </div>
        ) : (
          <textarea
            id="concept-text"
            rows={group ? 1 : 5}
            autoComplete="off"
            spellCheck="false"
            value={raw}
            placeholder={group ? '그룹 이름을 입력하세요.' : '마크다운으로 제목이나 코드를 적을 수 있어요.'}
            required
            maxLength={group ? 120 : 12000}
            onChange={(e) => setRaw(e.target.value)}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
        )}
        <div className={s.dimension}>
          <label>
            너비 <input type="number" inputMode="numeric" required name="width" min="30" max="20000" defaultValue={card?.width ?? 300} />
          </label>
          <label>
            높이 <input type="number" inputMode="numeric" required name="height" min="16" max="20000" defaultValue={card?.height ?? 138} />
          </label>
        </div>
        <div className={s.swatches} role="group" aria-label="카드 색상">
          {palette.map((name, i) => {
            const value = i ? String(i) : undefined;
            return (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={value === color}
                onClick={() => setColor(value)}
                style={{ color: ink(value) }}
              >
                <span />
              </button>
            );
          })}
        </div>
        <footer>
          <button type="button" onClick={close}>
            취소
          </button>
          <button type="submit" className={s.action} disabled={!raw.trim()}>
            {card ? '적용' : '추가'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
