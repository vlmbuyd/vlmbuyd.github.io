'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { GitHubError, readFile, writeFile } from '@/app/maps/github';
import { lockPage } from '@/lib/historyLayer';
import { pageSource, type PageSource } from '@/lib/pageEdit';
import { pageDocument, type PageDocument } from '@/lib/pageDocument';
import s from './PageEditor.module.css';

function diaryChoices() {
  return Array.from(document.querySelectorAll<HTMLElement>('#main [data-entry], #main [data-entry] section[id]'), el => ({
    id: el.id,
    title: el.querySelector('h3')?.textContent?.slice(0, 38),
    current: el.hasAttribute('data-current'),
    subentry: !el.hasAttribute('data-entry'),
    visible: el.getBoundingClientRect().top <= innerHeight / 2 && el.getBoundingClientRect().bottom > innerHeight / 2,
  }));
}

const describe = (error: unknown) => error instanceof Error ? error.message : '파일을 읽지 못했어요.';

export default function PageEditor({ onClose }: { onClose: () => void }) {
  const here = usePathname();
  const [days] = useState(() => pageSource(here)?.year ? diaryChoices() : []);
  const [entry, setEntry] = useState(() => (days.find(d => d.visible && d.subentry) ?? days.find(d => d.current) ?? days[0])?.id);
  const source = pageSource(here, entry);
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const panel = dialog.current!;
    const unlock = lockPage(s.locked);
    panel.showModal();
    return () => { panel.close(); unlock(); };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const mayLeave = () => !busy && (!dirty || confirm('아직 저장하지 않은 수정 내용을 버릴까요?'));
  const close = () => { if (mayLeave()) onClose(); };

  return (
    <dialog ref={dialog} aria-labelledby="page-edit-title" className={s.panel}
      onCancel={e => { e.preventDefault(); close(); }}
      onKeyDown={e => e.stopPropagation()}>
      <header className={s.header}>
        <div>
          <span className="hand">{source?.title}</span>
          <h2 id="page-edit-title">이 페이지 고치기</h2>
        </div>
        <button className={s.close} aria-label="닫기" disabled={busy} onClick={close}>×</button>
      </header>
      {days.length > 0 && (
        <select className={s.picker} aria-label="고칠 일기" disabled={busy} value={entry} onChange={e => {
          if (!mayLeave()) return;
          setDirty(false);
          setEntry(e.target.value);
        }}>
          {days.map(d => <option key={d.id} value={d.id}>{d.id.slice(5, 10).replace('-', '.')}　{d.title}</option>)}
        </select>
      )}
      {source?.path ? (
        <PageForm key={source.path} source={source} onDirty={setDirty} busy={busy} setBusy={setBusy} onClose={onClose} />
      ) : <p role="alert">고칠 글을 찾지 못했어요.</p>}
    </dialog>
  );
}

type FormProps = {
  source: PageSource;
  onDirty: (dirty: boolean) => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onClose: () => void;
};

function PageForm({ source, onDirty, busy, setBusy, onClose }: FormProps) {
  const [doc, setDoc] = useState<PageDocument & { sha: string }>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [changes, setChanges] = useState(new Map<string, string>());
  const [filter, setFilter] = useState('');
  const [review, setReview] = useState(false);
  const [done, setDone] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const search = useRef<HTMLInputElement>(null);
  const { path, part, copy } = source;

  useEffect(() => {
    let cancelled = false;
    setError('');
    readFile(path).then(file => {
      if (cancelled) return;
      if (!file) throw Error('저장소에서 이 페이지의 원본을 찾지 못했어요.');
      const parsed = pageDocument(file.text, { path, part, copy });
      if (!parsed.fields.length) throw Error('이 페이지에서 고칠 문장을 찾지 못했어요.');
      setDoc({ ...parsed, sha: file.sha });
    }).catch(e => { if (!cancelled) setError(describe(e)); });
    return () => { cancelled = true; };
  }, [path, part, copy, retry]);

  function change(key: string, before: string, after: string) {
    const next = new Map(changes);
    if (before === after) next.delete(key);
    else next.set(key, after);
    setChanges(next);
    onDirty(next.size > 0);
    setError('');
  }
  function toggleReview() {
    if (busy || !changes.size) return;
    if (!review) position.current = list.current?.scrollTop ?? 0;
    setReview(!review);
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollTop = review ? position.current : 0;
    });
  }
  async function save() {
    if (!doc || busy || !review || !changes.size) return;
    setBusy(true);
    setError('');
    try {
      const updated = doc.serialize(changes);
      await writeFile(path, updated, 'Update page text from the blog editor', doc.sha);
      onDirty(false);
      setDone(true);
    } catch (e) {
      setError(e instanceof GitHubError && [409, 422].includes(e.status)
        ? '다른 곳에서 먼저 수정했어요. 고친 내용을 복사해 둔 뒤 다시 열어 주세요.'
        : describe(e));
    } finally {
      setBusy(false);
    }
  }

  if (done) return (
    <div role="status" className={s.notice}>
      <h3>수정한 내용을 저장했어요.</h3>
      <p>배포가 끝나면 새로 고침해서 확인할 수 있어요.</p>
      <button className={s.primary} onClick={onClose}>닫기</button>
    </div>
  );
  if (!doc) return (
    <div role="status" className={s.notice}>
      <p>{error || '최신 글을 불러오고 있어요.'}</p>
      {error && <button onClick={() => setRetry(n => n + 1)}>다시 시도</button>}
    </div>
  );

  const query = filter.trim().toLowerCase();
  const fields = doc.fields.filter(f => review ? changes.has(f.key) :
    [f.section, f.label, f.value].some(v => v.toLowerCase().includes(query)));
  const empty = [...changes.values()].some(v => !v.trim());
  return (
    <div className={s.form} onKeyDown={e => {
      if (e.nativeEvent.isComposing || !(e.metaKey || e.ctrlKey)) return;
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!review) toggleReview();
      } else if (!review && e.key.toLowerCase() === 'f' && search.current) {
        e.preventDefault();
        search.current.select();
      }
    }}>
      {review ? <p className={s.help}>아래 내용을 저장하면 바로 배포가 시작됩니다.</p> :
        doc.fields.length > 5 && (
          <input ref={search} className={s.search} type="search" placeholder="제목이나 문장으로 찾기" aria-label="문구 찾기"
            value={filter} onChange={e => { setFilter(e.target.value); list.current?.scrollTo(0, 0); }} />
        )}
      <div ref={list} className={s.list}>
        {!fields.length && <p>일치하는 문구가 없어요.</p>}
        {fields.map((field, index) => {
          const { key, value, section, label, markdown } = field;
          const current = changes.get(key) ?? value;
          const props = {
            value: current, id: 'field-' + key, 'aria-invalid': !current.trim(),
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(key, value, e.target.value),
          };
          return (
            <div key={key} className={s.field} data-changed={changes.has(key) || undefined}>
              {section !== fields[index - 1]?.section && section !== label && <h3>{section}</h3>}
              <div className={s.label}>
                <label htmlFor={review ? undefined : props.id}>{label}{markdown && <small>Markdown</small>}</label>
                {!review && changes.has(key) && <button onClick={() => change(key, value, value)}>되돌리기</button>}
              </div>
              {review ? (
                <>
                  <div className={s.before}><span>수정 전</span>{value}</div>
                  <div className={s.after}><span>수정 후</span>{current}</div>
                </>
              ) : field.single ? <input {...props} /> :
                <textarea {...props} rows={Math.min(markdown ? 16 : 7, Math.max(2, value.split('\n').length + Math.floor(value.length / 44)))} />}
            </div>
          );
        })}
      </div>
      {error && <p className={s.error} role="alert">{error}</p>}
      <footer className={s.foot}>
        {review ? (
          <>
            <button disabled={busy} onClick={toggleReview}>계속 고치기</button>
            <button className={s.primary} disabled={busy || empty} onClick={save}>{busy ? '저장 중…' : '저장하고 배포'}</button>
          </>
        ) : (
          <>
            <span aria-live="polite">{empty ? '빈칸을 채워 주세요.' : changes.size ? changes.size + '곳 수정' : 'Enter로 줄을 바꿀 수 있어요.'}</span>
            <button className={s.primary} disabled={!changes.size || empty} onClick={toggleReview}>수정 내용 확인</button>
          </>
        )}
      </footer>
    </div>
  );
}
