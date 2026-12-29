'use client';

import { leave } from '@/scripts/unfold';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { vars } from '@/lib/css';
import { circleImage, underlineImage } from '@/lib/handmark';
import { diaryRenderer } from '@/lib/diaryMarkdown';
import { publishDiary, type DiaryDraft } from '@/lib/diaryWrite';
import { waitForLive } from '@/lib/waitForLive';
import book from './diary.module.css';
import s from './DiaryComposer.module.css';

const storageKey = 'blog-writer:diary';
function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
}

function openDraft() {
  const empty = { date: today(), title: '', body: '' };
  try {
    const raw = localStorage.getItem(storageKey);
    const item = raw && JSON.parse(raw);
    if (item && [item.date, item.title, item.body].every(v => typeof v === 'string')) {
      return { draft: item as DiaryDraft, raw };
    }
    return { draft: empty, raw };
  } catch {
    return { draft: empty, raw: null };
  }
}

export default function DiaryComposer({ onClose }: { onClose: () => void }) {
  const [initial] = useState(openDraft);
  const [draft, setDraft] = useState(initial.draft);
  const saved = useRef(initial.raw);
  const [notice, setNotice] = useState(initial.raw ? '쓰던 일기를 불러왔어요.' : '');
  const [problem, setProblem] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof publishDiary>>>();
  const [live, setLive] = useState(false);
  const previewBody = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const date = useRef<HTMLInputElement>(null);
  const year = draft.date.slice(0, 4);
  const hasBody = !!draft.body.trim();

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    text.current?.focus({ preventScroll: true });
    return () => el.close();
  }, []);

  useEffect(() => {
    if (!busy && !problem) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy, problem]);

  useEffect(() => {
    if (result) {
      const controller = new AbortController();
      void waitForLive(result.url.split('#')[0], 'id="' + result.id + '"', controller.signal).then(ok => {
        if (!controller.signal.aborted) setLive(ok);
      });
      return () => controller.abort();
    }
    previewBody.current?.focus({ preventScroll: true });
  }, [preview, result]);

  function persist(next: DiaryDraft | null) {
    try {
      if (localStorage.getItem(storageKey) !== saved.current) {
        if (next) setProblem('다른 탭에서 일기가 바뀌어 이 탭의 내용은 임시 저장하지 못했어요.');
        return;
      }
      const raw = next && (next.title || next.body) ? JSON.stringify(next) : null;
      if (raw) localStorage.setItem(storageKey, raw);
      else localStorage.removeItem(storageKey);
      saved.current = raw;
      setNotice(raw ? '이 기기에 임시 저장했어요.' : '');
      setProblem('');
    } catch {
      if (next) setProblem('이 기기에 임시 저장할 수 없어요.');
    }
  }

  function change(patch: Partial<DiaryDraft>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    setError('');
    persist(next);
  }

  function close() {
    if (busy || (problem && !result && !confirm('임시 저장하지 못했어요. 그래도 닫을까요?'))) return;
    leave(dialog.current, onClose);
  }

  function mark(open: string, end = open) {
    const el = text.current!;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const ps = !end;
    const prefix = ps && a > 0 ? (value.slice(0, a).endsWith('\n\n') ? '' : value[a - 1] === '\n' ? '\n' : '\n\n') : '';
    // 굵은 글의 별표 두 개를 기울임의 별표로 잘못 걷지 않습니다.
    const stars = value.slice(0, a).match(/\*+$/)?.[0].length ?? 0;
    const undo = !ps && value.slice(0, a).endsWith(open) && value.slice(b).startsWith(end) && (open !== '*' || stars % 2 === 1);
    const start = undo ? a - open.length : a + prefix.length + open.length;
    el.focus({ preventScroll: true });
    if (undo) el.setRangeText(value.slice(a, b), start, b + end.length);
    else el.setRangeText(prefix + open + value.slice(a, b) + end, a, b);
    el.setSelectionRange(start, start + b - a);
    change({ body: el.value });
  }

  async function check() {
    if (busy || !hasBody || !date.current?.reportValidity()) return;
    setBusy(true);
    setError('');
    try {
      const [{ renderMarkdown }, { default: purify }] = await Promise.all([import('@/lib/markdown-shared'), import('dompurify')]);
      const { html } = await renderMarkdown(draft.body, { breaks: true, renderer: diaryRenderer });
      setPreview(purify.sanitize(html, {
        FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed'],
        FORBID_ATTR: ['style', 'autofocus'],
      }));
    } catch {
      setError('미리보기를 열지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (busy || preview === null) return;
    setBusy(true);
    setError('');
    try {
      const entry = await publishDiary(draft);
      persist(null);
      setResult(entry);
    } catch (e) {
      setError(e instanceof Error ? e.message : '일기를 올리지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  const reading = preview !== null;
  return (
    <dialog ref={dialog} className={book.paper + ' ' + s.note} aria-labelledby="diary-heading"
      style={vars({ '--diary-underline': underlineImage(year), '--diary-circle': circleImage(year) })}
      onCancel={e => { e.preventDefault(); close(); }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229 || reading || busy || (!e.metaKey && !e.ctrlKey)) return;
        if (e.key === 'Enter') { e.preventDefault(); void check(); }
        if (e.target !== text.current) return;
        const key = { KeyB: '**', KeyI: '*', KeyU: '==' }[e.code];
        if (key) { e.preventDefault(); mark(key); }
      }}>
      <header className={s.header}>
        <h2 id="diary-heading">{result ? '일기를 저장했어요' : reading ? '미리보기' : '일기 쓰기'}</h2>
        <button type="button" className={s.close} onClick={close} aria-label="닫기" disabled={busy}>×</button>
      </header>
      {result ? (
        <div className={s.success} role="status">
          {live ? (
            <a href={result.url.replace('#', '?v=' + result.sha + '#')}>일기 보러 가기 ↗</a>
          ) : (
            <p>배포가 끝나면 생각들에서 {draft.date.replaceAll('-', '. ')} 일기를 읽을 수 있어요. 지금 창을 닫아도 괜찮아요.</p>
          )}
        </div>
      ) : (
        <>
          <div className={s.date}>
            {reading ? (
              <time dateTime={draft.date}>
                {new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(draft.date))}
              </time>
            ) : (
              <input ref={date} type="date" aria-label="일기 날짜" value={draft.date} required min="1000-01-01" max="9999-12-31"
                readOnly={busy} onChange={e => change({ date: e.target.value })} />
            )}
            {!reading && draft.date !== today() && <button type="button" disabled={busy} onClick={() => change({ date: today() })}>오늘</button>}
          </div>
          <input className={s.title} type="text" placeholder="제목 (선택)" aria-label="일기 제목" hidden={reading && !draft.title.trim()}
            value={draft.title} readOnly={reading || busy} onChange={e => change({ title: e.target.value })}
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !e.metaKey && !e.ctrlKey) text.current?.focus(); }} />
          <textarea className={book.body + ' ' + s.body} ref={text} rows={8} placeholder="오늘은 어떤 일이 있었나요?"
            hidden={reading} aria-label="일기 내용" value={draft.body} readOnly={busy}
            onChange={e => change({ body: e.target.value })} />
          {reading ? (
            <div ref={previewBody} tabIndex={0} className={book.body + ' ' + s.body} aria-label="일기 미리보기" dangerouslySetInnerHTML={{ __html: preview }} />
          ) : (
            <div className={s.tools} role="group" aria-label="일기 꾸미기" onMouseDown={e => e.preventDefault()}>
              <button type="button" disabled={busy} onClick={() => mark('**')}><b>굵게</b></button>
              <button type="button" disabled={busy} onClick={() => mark('*')}><i>기울임</i></button>
              <button type="button" disabled={busy} onClick={() => mark('{{', '}}')}><span className={s.shade}>색연필</span></button>
              <button type="button" disabled={busy} onClick={() => mark('==')}><span className={s.under}>밑줄</span></button>
              <button type="button" disabled={busy} onClick={() => mark('((', '))')}><span className={s.circle}>동그라미</span></button>
              <button type="button" disabled={busy} onClick={() => mark('P.S. ', '')} className="hand" aria-label="추신 추가">P.S.</button>
            </div>
          )}
          {problem && <p role="alert" className={s.error}>{problem}</p>}
          {error && <p role="alert" className={s.error}>{error}</p>}
          <footer className={s.footer}>
            {reading ? (
              <>
                <span>생각들에 공개됩니다.</span>
                <button type="button" disabled={busy} onClick={() => {
                  setPreview(null);
                  setError('');
                  requestAnimationFrame(() => text.current?.focus({ preventScroll: true }));
                }}>수정하기</button>
                <button type="button" className={s.primary} disabled={busy} onClick={publish}>{busy ? '올리는 중…' : '공개하기'}</button>
              </>
            ) : (
              <>
                <span role="status">{problem ? '' : notice}</span>
                <button type="button" className={s.primary} disabled={busy || !hasBody} onClick={check}>{busy ? '준비 중…' : '미리보기'}</button>
              </>
            )}
          </footer>
        </>
      )}
    </dialog>
  );
}
