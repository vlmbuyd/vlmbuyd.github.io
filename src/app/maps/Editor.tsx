import { useEffect, useRef, useState } from 'react';
import { content } from './board';
import { ink, type Board, type Card } from './model';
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
  save: 'M4 3h12.5L21 7.5V21H3.2ZM7 3.3V9h9V3.5M7 21v-7.5h10.2V21',
  link: 'M3 17Q9 6 21 7M16 3l5 4-4.5 4.5',
};
export function Mark({ icon }: { icon: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" className={s.mark} width="20" height="20" viewBox="0 0 24 24">
      <path d={paths[icon]} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type Sync = { state: 'idle' | 'loading' | 'saving' | 'saved' | 'error'; message?: string };
type Tools = {
  draft: ReturnType<typeof useDraft>;
  sync: Sync;
  save: () => void;
  grid: boolean;
  toggleGrid: () => void;
  multi: boolean;
  selecting?: number;
  toggleMulti: () => void;
  add: () => void;
  restore: () => void;
  travel: (redo: boolean) => void;
  importCanvas: (file: File) => void;
  practice?: boolean;
  linking: boolean;
  toggleLink: () => void;
};
export function EditorTools({ draft, sync, save, add, restore, travel, importCanvas, grid, toggleGrid, multi, selecting, toggleMulti, practice, linking, toggleLink }: Tools) {
  const failed = sync.state === 'error' ? sync.message : draft.warning;
  const hint = linking
    ? '카드를 차례로 누르면 화살표로 이어집니다. Esc로 마쳐요.'
    : multi
    ? '빈 곳에서 드래그하거나 카드를 하나씩 누르세요.'
    : practice
    ? '연습 편집기예요. 이 브라우저에만 남고 저장되지 않아요.'
    : sync.state === 'saving'
      ? 'GitHub에 저장하는 중이에요.'
      : draft.hasDraft
        ? '저장하지 않은 변경이 있어요. 이 브라우저에는 남아 있습니다.'
        : sync.state === 'saved'
          ? '저장했어요. 1~2분 뒤 사이트에 반영됩니다.'
          : '마지막으로 저장한 상태 그대로예요.';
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
      <button aria-label="격자 맞춤" title="격자 맞춤 (G, Alt로 잠시 해제)" aria-pressed={grid} onClick={toggleGrid}>
        <Mark icon="snap" />
        <span>격자 맞춤</span>
      </button>
      <button aria-label="화살표로 잇기" title="화살표로 잇기 (A)" aria-pressed={linking} onClick={toggleLink}>
        <Mark icon="link" />
        <span>잇기</span>
      </button>
      <button aria-label="여러 장 선택" title="여러 장 선택 (Shift + 드래그 또는 클릭)" aria-pressed={multi} onClick={toggleMulti}>
        <Mark icon="multi" />
        <span>여러 장 선택</span>
      </button>
      <span role="status" data-warning={!!failed || undefined}>
        {failed || (selecting === undefined ? hint : `${selecting}장 선택`)}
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
      <button onClick={restore} disabled={!draft.hasDraft && !draft.canRedo && !draft.warning} title="저장하지 않은 변경을 지우고 마지막 저장본으로 돌아가기">
        되돌리기
      </button>
      <button className={s.action} onClick={save} disabled={practice || !draft.hasDraft || sync.state === 'saving'} title="GitHub에 저장 (⌘/Ctrl+S)">
        <Mark icon="save" />
        {sync.state === 'saving' ? '저장 중' : '저장'}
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
        <Swatches value={color} change={setColor} label="카드 색상" />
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

type Edge = Board['edges'][number];
const directions = [
  { value: 'to', label: '→ 한쪽', ends: ['none', 'arrow'] },
  { value: 'from', label: '← 반대쪽', ends: ['arrow', 'none'] },
  { value: 'both', label: '↔ 양쪽', ends: ['arrow', 'arrow'] },
  { value: 'none', label: '선만', ends: ['none', 'none'] },
] as const;
type LinkProps = { edge: Edge; from: string; to: string; close: () => void; submit: (edge: Edge) => void };
/** 연결선의 이름과 색, 화살표 방향을 고칩니다. */
export function LinkDialog({ edge, from, to, close, submit }: LinkProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [label, setLabel] = useState(edge.label ?? '');
  const [color, setColor] = useState(edge.color);
  const [direction, setDirection] = useState(
    directions.find((d) => d.ends[0] === edge.fromEnd && d.ends[1] === edge.toEnd)?.value ?? 'to',
  );
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector('input')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} className={s.dialog} aria-label="연결 고치기" onCancel={close} onKeyDown={(e) => e.stopPropagation()}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const [fromEnd, toEnd] = directions.find((d) => d.value === direction)!.ends;
          submit({ ...edge, label: label.trim() || undefined, color, fromEnd, toEnd });
        }}
      >
        <header>
          <Mark icon="link" />
          <h2>연결 고치기</h2>
          <button type="button" onClick={close} aria-label="닫기">
            ×
          </button>
        </header>
        <p className={s.route}>
          <span>{from}</span>
          <span aria-hidden="true">{directions.find((d) => d.value === direction)!.label.split(' ')[0]}</span>
          <span>{to}</span>
        </p>
        <div className={s.write}>
          <label htmlFor="concept-link">연결 이름</label>
        </div>
        <input
          id="concept-link"
          className={s.field}
          value={label}
          maxLength={80}
          autoComplete="off"
          placeholder="예: 만든다, 참조한다 (비워 두어도 됩니다)"
          onChange={(e) => setLabel(e.target.value)}
        />
        <div className={s.segments} role="radiogroup" aria-label="화살표 방향">
          {directions.map((d) => (
            <button key={d.value} type="button" role="radio" aria-checked={direction === d.value} onClick={() => setDirection(d.value)}>
              {d.label}
            </button>
          ))}
        </div>
        <Swatches value={color} change={setColor} label="연결선 색상" />
        <footer>
          <button type="button" onClick={close}>
            취소
          </button>
          <button type="submit" className={s.action}>
            적용
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export function Swatches({ value, change, label }: { value?: string; change: (color?: string) => void; label: string }) {
  return (
    <div className={s.swatches} role="group" aria-label={label}>
      {palette.map((name, i) => {
        const color = i ? String(i) : undefined;
        return (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={color === value}
            onClick={() => change(color)}
            style={{ color: ink(color) }}
          >
            <span />
          </button>
        );
      })}
    </div>
  );
}
