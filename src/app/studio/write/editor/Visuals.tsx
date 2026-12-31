'use client';

/**
 * 썸네일 낙서와 본문 그림을 그려 달라고 하는 창.
 * 그림은 블로그와 같은 함수(src/lib/visuals)로 그리므로 여기서 보이는 모습이 발행된 글의 모습입니다.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { SKETCH_KINDS, hasErrors, sketchBlockHtml, thumbnailSvg, toEntry, type DoodleDraft, type DoodleEntry, type Issue, type SketchKind, type SketchSpec } from '@/lib/visuals';
import { DOODLES } from '@/lib/doodles';
import { artFor, type Art } from '@/lib/art';
import { desktop } from '@/lib/desktop';
import { josa, useAIName } from '../lib/ai';
import { ReviseError, API_KEY, readSetting } from '../lib/revise';
import Setup from './Setup';
import { checkSketchReply, checkThumbnailReply, drawSketch, drawThumbnail, fixRequest, sketchRequest, thumbnailRequest } from '../lib/visualsAI';
import Workbench, { type WorkbenchResult } from './Workbench';
import type { Meta } from '../lib/frontmatter';
import CardPreview from './CardPreview';
import ThumbPhoto from './ThumbPhoto';
import Sheet from './Sheet';
import s from '../write.module.css';

export type Phase<T> = { kind: 'idle' } | { kind: 'busy'; try: number } | { kind: 'done'; result: T; issues: Issue[] } | { kind: 'error'; message: string };

const KIND_SHORT: Record<SketchKind, string> = { flow: '흐름', layers: '층', compare: '비교', cycle: '순환', graph: '관계', bars: '막대', funnel: '퍼널', crowd: '사람 깔때기', decision: '판단', sequence: '주고받기', trees: '트리', stacks: '쌓기', folders: '폴더', range: '범위', workflow: '작업 흐름' };

export function Issues({ issues }: { issues: Issue[] }) {
  if (!issues.length) return null;
  return (
    <ul className={s.issueList}>
      {issues.map((i, n) => (
        <li key={n} className={i.level === 'error' ? s.badText : undefined}>
          {i.message}
        </li>
      ))}
    </ul>
  );
}

export function Busy({ n, what, onStop }: { n: number; what: string; onStop: () => void }) {
  return (
    <div className={s.row}>
      <span className={s.saved} aria-live="polite">
        {n > 1 ? `검사에서 걸린 곳을 고쳐 달라고 다시 부탁하는 중 (${n}번째)` : `${what} 그리는 중`}
      </span>
      <button type="button" onClick={onStop}>
        멈추기
      </button>
    </div>
  );
}

/** 키가 없을 때는 작업대가 기본이고, 키를 넣으면 버튼 하나로 그리는 길도 열린다는 것을 접어서 알려 줍니다. */
export function KeyOption({ onKey }: { onKey: () => void }) {
  return (
    <details className={s.contextBox}>
      <summary>API 키가 있으면 버튼 하나로 그려요 (선택)</summary>
      <Setup always keyOnly onKey={onKey} />
    </details>
  );
}

export function failText(issues: Issue[]) {
  const bad = issues.filter((i) => i.level === 'error').map((i) => i.message);
  return bad.length ? `검사에서 걸렸어요: ${bad.join(' ')}` : '답을 읽지 못했어요.';
}

/* ───────────── 썸네일 ───────────── */

/** 지금 이 글의 썸네일이 어떤 낙서로 그려지는지. 블로그의 postArt 와 같은 규칙입니다. */
export function currentThumb(meta: Meta, slug: string, own?: { name: string; entry: DoodleEntry }) {
  const tags = [...meta.tags, meta.title];
  const ownStrokes = own && meta.motif === own.name ? own.entry.strokes : undefined;
  const art = artFor({ seed: slug || 'draft', kind: meta.category, motif: meta.motif, color: meta.color, tags });
  const name = ownStrokes ? own!.name : art.motif;
  const strokes = ownStrokes ?? DOODLES[art.motif] ?? [];
  return { name, strokes, note: ownStrokes ? own!.entry.note : undefined, chosen: !!meta.motif };
}

export function thumbHtml(meta: Meta, slug: string, strokes: DoodleEntry['strokes'], shape: 'card' | 'wide' | 'square', color = meta.color) {
  return thumbnailSvg({ strokes, seed: slug || 'draft', category: meta.category, color, tags: [...meta.tags, meta.title], shape });
}

export function ThumbSheet({
  meta,
  slug,
  body,
  own,
  art,
  draftId,
  onPhoto,
  onError,
  onPick,
  onClose,
}: {
  art: Art;
  draftId: string;
  onPhoto: (src?: string) => void;
  onError: (message: string) => void;
  meta: Meta;
  slug: string;
  body: () => string;
  own?: { name: string; entry: DoodleEntry };
  onPick: (draft: DoodleDraft, entry: DoodleEntry) => void;
  onClose: () => void;
}) {
  const name = useAIName();
  // 회고와 감상 글은 사진을 올리는 일이 많아 사진 쪽을 먼저 엽니다.
  const [tab, setTab] = useState<'photo' | 'doodle'>(meta.photo || ((meta.category === 'journal' || meta.category === 'review') && !meta.motif) ? 'photo' : 'doodle');
  const [text] = useState(body);
  const [hint, setHint] = useState('');
  const [phase, setPhase] = useState<Phase<DoodleDraft & { strokes: DoodleEntry['strokes'] }>>({ kind: 'idle' });
  const abort = useRef<AbortController | null>(null);
  const now = useMemo(() => currentThumb(meta, slug, own), [meta, slug, own]);
  const [hasKey, setHasKey] = useState(() => desktop || !!readSetting(API_KEY));
  useEffect(() => () => abort.current?.abort(), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const request = useMemo(() => thumbnailRequest({ title: meta.title || '제목 없음', description: meta.description, category: meta.category, tags: meta.tags, body: body(), hint: hint.trim() || undefined }), [meta, hint]);
  const applyReply = (text: string): WorkbenchResult => {
    const r = checkThumbnailReply(text);
    if (r.draft && r.strokes && !hasErrors(r.issues)) {
      setPhase({ kind: 'done', result: { ...r.draft, strokes: r.strokes }, issues: r.issues });
      return { ok: true, message: '검사를 넘었어요. 위에서 그림을 보고 "이 그림으로 정하기"를 눌러 주세요.' };
    }
    return { ok: false, message: failText(r.issues), fix: fixRequest(text, r.issues) };
  };
  const pick =
    phase.kind === 'done'
      ? () => {
          const { strokes, ...draft } = phase.result;
          onPick({ ...draft, strokes }, toEntry({ ...draft, strokes }));
        }
      : undefined;

  const draw = async () => {
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    setPhase({ kind: 'busy', try: 1 });
    try {
      const r = await drawThumbnail(
        { title: meta.title || '제목 없음', description: meta.description, category: meta.category, tags: meta.tags, body: body(), hint: hint.trim() || undefined },
        { signal: ctl.signal, onTry: (n) => setPhase({ kind: 'busy', try: n }) },
      );
      if (!r.draft || !r.strokes || hasErrors(r.issues)) setPhase({ kind: 'error', message: '세 번 부탁했지만 검사를 넘지 못했어요. 부탁을 조금 바꿔 다시 그려 보세요.' });
      else setPhase({ kind: 'done', result: { ...r.draft, strokes: r.strokes }, issues: r.issues });
    } catch (e) {
      if (ctl.signal.aborted) return setPhase({ kind: 'idle' });
      setPhase({ kind: 'error', message: e instanceof ReviseError || (desktop && e instanceof Error) ? e.message : '그리지 못했어요. 다시 눌러 주세요.' });
    }
  };

  const busy = phase.kind === 'busy';
  return (
    <Sheet title="썸네일" onClose={() => (abort.current?.abort(), onClose())}>
      <div className={clsx(s.previewTabs, s.thumbTabs)} role="group" aria-label="썸네일 종류">
        {([['photo', '사진 올리기'], ['doodle', '낙서 그리기']] as const).map(([id, label]) => (
          <button key={id} type="button" id={`thumb-${id}`} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === 'photo' ? (
        <div className={s.visual}>
          <ThumbPhoto value={meta.photo} draftId={draftId} body={text} onChange={onPhoto} onError={onError} />
          <section>
            <h3 className={s.visualHead}>{meta.photo ? '목록에는 이렇게 보여요' : '지금은 낙서가 보여요'}</h3>
            <CardPreview meta={meta} slug={slug} art={art} compact />
          </section>
        </div>
      ) : (
      <div className={s.visual}>
        {meta.photo && (
          <p className={s.hint}>
            지금은 올린 사진이 썸네일로 보여요. <button type="button" className={s.linkBtn} onClick={() => onPhoto(undefined)}>사진 빼고 낙서 쓰기</button>
          </p>
        )}
        <section>
          <h3 className={s.visualHead}>{meta.photo ? '이 글의 낙서' : now.chosen ? '지금 썸네일' : '지금은 태그로 고른 기본 낙서예요'}</h3>
          <div className={s.thumbPair}>
            <div className={s.thumbCard} dangerouslySetInnerHTML={{ __html: thumbHtml(meta, slug, now.strokes, 'card') }} />
          </div>
          {now.note && <p className={s.hint}>{now.note}</p>}
        </section>

        {phase.kind === 'done' && (
          <section>
            <h3 className={s.visualHead}>새로 그린 낙서 ({phase.result.name})</h3>
            <div className={s.thumbPair}>
              <div className={s.thumbCard} dangerouslySetInnerHTML={{ __html: thumbHtml(meta, slug, phase.result.strokes, 'card', phase.result.color) }} />
              <div className={s.thumbWide} dangerouslySetInnerHTML={{ __html: thumbHtml(meta, slug, phase.result.strokes, 'wide', phase.result.color) }} />
            </div>
            <p className={s.hint}>{phase.result.note}</p>
            <Issues issues={phase.issues} />
          </section>
        )}
        {phase.kind === 'error' && <p className={clsx(s.hint, s.badText)}>{phase.message}</p>}

        <label className={s.field}>
          <span>바라는 장면 (선택)</span>
          <input value={hint} onChange={(e) => setHint(e.target.value)} placeholder="예: 엉킨 실이 하나로 묶이는 모습" disabled={busy} />
        </label>
        {!hasKey ? (
          <>
            {pick && (
              <div className={s.row}>
                <button type="button" className={s.primary} onClick={pick}>
                  이 그림으로 정하기
                </button>
              </div>
            )}
            <Workbench id="thumbnail" request={request} onApply={applyReply} />
            <p className={s.hint}>정한 낙서는 발행할 때 글과 함께 올라가요.</p>
            <KeyOption onKey={() => setHasKey(true)} />
          </>
        ) : (
          <>
            {busy ? (
              <Busy n={phase.try} what="썸네일" onStop={() => abort.current?.abort()} />
            ) : (
              <div className={s.row}>
                {pick && (
                  <button type="button" className={s.primary} onClick={pick}>
                    이 그림으로 정하기
                  </button>
                )}
                <button type="button" className={phase.kind === 'done' ? undefined : s.primary} onClick={draw}>
                  {phase.kind === 'done' ? '다시 그리기' : '그리기'}
                </button>
              </div>
            )}
            <p className={s.hint}>제목, 설명, 본문 앞부분을 보내 낙서 하나를 받아요. {desktop ? `${josa(name, ['으로', '로'])} 그려요.` : '그릴 때마다 API 요금이 조금 나가요.'} 정한 낙서는 발행할 때 글과 함께 올라가요.</p>
            <details className={s.contextBox}>
              <summary>{desktop ? '요청문과 답 직접 입력하기' : '키 없이 작업대로 하기'}</summary>
              <Workbench id="thumbnail" request={request} onApply={applyReply} />
            </details>
          </>
        )}
      </div>
      )}
    </Sheet>
  );
}

/* ───────────── 본문 그림 ───────────── */

export type SketchTarget = {
  /** 앞뒤 문단 */
  context: string;
  /** 다시 그리기면 지금 설계도 */
  source?: string;
};

export function SketchSheet({ target, title, onInsert, onClose }: { target: SketchTarget; title: string; onInsert: (spec: SketchSpec) => void; onClose: () => void }) {
  const name = useAIName();
  const [kind, setKind] = useState<SketchKind | ''>('');
  const [hint, setHint] = useState('');
  const [phase, setPhase] = useState<Phase<SketchSpec>>({ kind: 'idle' });
  const abort = useRef<AbortController | null>(null);
  const [hasKey, setHasKey] = useState(() => desktop || !!readSetting(API_KEY));
  useEffect(() => () => abort.current?.abort(), []);
  const context = target.source ? `${target.context}\n\n지금 그림의 설계도(이것을 바탕으로 고쳐 주세요):\n${target.source}` : target.context;
  const request = useMemo(() => sketchRequest({ context, kind: kind || undefined, hint: hint.trim() || undefined, title: title || undefined }), [context, kind, hint, title]);
  const applyReply = (text: string): WorkbenchResult => {
    const r = checkSketchReply(text);
    if (r.spec && !hasErrors(r.issues)) {
      setPhase({ kind: 'done', result: r.spec, issues: r.issues });
      return { ok: true, message: `검사를 넘었어요. 위에서 그림을 보고 "${target.source ? '이 그림으로 바꾸기' : '본문에 넣기'}"를 눌러 주세요.` };
    }
    return { ok: false, message: failText(r.issues), fix: fixRequest(text, r.issues) };
  };

  const draw = async () => {
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    setPhase({ kind: 'busy', try: 1 });
    try {
      const r = await drawSketch({ context, kind: kind || undefined, hint: hint.trim() || undefined, title: title || undefined }, { signal: ctl.signal, onTry: (n) => setPhase({ kind: 'busy', try: n }) });
      if (!r.spec || hasErrors(r.issues)) setPhase({ kind: 'error', message: '세 번 부탁했지만 검사를 넘지 못했어요. 그림 종류를 골라 주거나 부탁을 바꿔 다시 그려 보세요.' });
      else setPhase({ kind: 'done', result: r.spec, issues: r.issues });
    } catch (e) {
      if (ctl.signal.aborted) return setPhase({ kind: 'idle' });
      setPhase({ kind: 'error', message: e instanceof ReviseError || (desktop && e instanceof Error) ? e.message : '그리지 못했어요. 다시 눌러 주세요.' });
    }
  };

  const busy = phase.kind === 'busy';
  // 블로그와 같은 함수, 같은 옵션으로 그립니다. (src/lib/markdown-shared.ts)
  const preview = phase.kind === 'done' ? sketchBlockHtml(JSON.stringify(phase.result, null, 2)) : '';
  return (
    <Sheet title={target.source ? '본문 그림 다시 그리기' : '본문 그림'} onClose={() => (abort.current?.abort(), onClose())} wide fit>
      <div className={s.visual}>
        <details className={s.contextBox}>
          <summary>보낼 문단 보기</summary>
          <p>{target.context || '(비어 있어요)'}</p>
        </details>

        {phase.kind === 'done' && (
          <section className="prose">
            <div className={s.sketchPreview} dangerouslySetInnerHTML={{ __html: preview }} />
            <Issues issues={phase.issues} />
          </section>
        )}
        {phase.kind === 'error' && <p className={clsx(s.hint, s.badText)}>{phase.message}</p>}

        <div className={s.field}>
          <span>그림 종류</span>
          <div className={s.chips} role="radiogroup" aria-label="그림 종류">
            <button type="button" role="radio" aria-checked={kind === ''} className={clsx(kind === '' && s.on)} onClick={() => setKind('')} disabled={busy}>
              알아서
            </button>
            {(Object.keys(SKETCH_KINDS) as SketchKind[]).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} title={SKETCH_KINDS[k]} className={clsx(kind === k && s.on)} onClick={() => setKind(k)} disabled={busy}>
                {KIND_SHORT[k]}
              </button>
            ))}
          </div>
          {kind && <small className="faint">{SKETCH_KINDS[kind]}</small>}
        </div>
        <label className={s.field}>
          <span>부탁 (선택)</span>
          <input value={hint} onChange={(e) => setHint(e.target.value)} placeholder="예: 요청이 서버를 거쳐 돌아오는 순서로" disabled={busy} />
        </label>
        {!hasKey ? (
          <>
            {phase.kind === 'done' && (
              <div className={s.row}>
                <button type="button" className={s.primary} onClick={() => onInsert(phase.result)}>
                  {target.source ? '이 그림으로 바꾸기' : '본문에 넣기'}
                </button>
              </div>
            )}
            <Workbench id="sketch" request={request} onApply={applyReply} />
            <p className={s.hint}>넣은 뒤에도 그림을 누르면 설계도를 바로 고칠 수 있어요.</p>
            <KeyOption onKey={() => setHasKey(true)} />
          </>
        ) : (
          <>
            {busy ? (
              <Busy n={phase.try} what="그림" onStop={() => abort.current?.abort()} />
            ) : (
              <div className={s.row}>
                {phase.kind === 'done' && (
                  <button type="button" className={s.primary} onClick={() => onInsert(phase.result)}>
                    {target.source ? '이 그림으로 바꾸기' : '본문에 넣기'}
                  </button>
                )}
                <button type="button" className={phase.kind === 'done' ? undefined : s.primary} onClick={draw}>
                  {phase.kind === 'done' ? '다시 그리기' : '그리기'}
                </button>
              </div>
            )}
            <p className={s.hint}>앞뒤 문단만 보내 그림 설계도를 받아요. {desktop ? `${josa(name, ['으로', '로'])} 그려요.` : '그릴 때마다 API 요금이 조금 나가요.'} 넣은 뒤에도 그림을 누르면 설계도를 바로 고칠 수 있어요.</p>
            <details className={s.contextBox}>
              <summary>{desktop ? '요청문과 답 직접 입력하기' : '키 없이 작업대로 하기'}</summary>
              <Workbench id="sketch" request={request} onApply={applyReply} />
            </details>
          </>
        )}
      </div>
    </Sheet>
  );
}
