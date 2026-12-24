'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { GitHubError, readFile, writePageFiles } from '@/app/maps/github';
import { pageSource, postSource, type PageSource } from '@/lib/pageEdit';
import { pageDocument } from '@/lib/pageDocument';
import { draftKeys, pageTexts, patchPage, requiresText, type Draft, type PageText } from '@/lib/pagePatches';
import { frontTitle, postRefEdits } from '@/lib/postRefs';
import { mergeText } from '@/lib/mergeText';
import { applyDeletions, bindBody, matchesField, prepareTargets, renderText, startInput, targetSelector } from './pageTargets';
import s from './PageEditor.module.css';

type Status = { count: number; deleted: number; empty: boolean; loading: boolean; saving: boolean; done: boolean; error: string };
const initial: Status = { count: 0, deleted: 0, empty: false, loading: false, saving: false, done: false, error: '' };
const describe = (e: unknown) => e instanceof Error ? e.message : '원본을 확인할 수 없어요. 다시 시도해 주세요.';

type Save = { path: string; sha: string; base: string; text: string };

/** 편집하는 사이 다른 곳에서 먼저 고쳤으면, 최신 원본에 이번에 고친 줄을 얹어 다시 저장합니다. */
async function saveFiles(drafts: Save[]) {
  for (let left = 3; ; left--) {
    try {
      return await writePageFiles(drafts.map(({ path, sha, text }) => ({ path, sha, text })));
    } catch (e) {
      if (!left || !(e instanceof GitHubError) || ![409, 422].includes(e.status)) throw e;
      drafts = await Promise.all(drafts.map(async draft => {
        const file = await readFile(draft.path);
        const text = file && mergeText(draft.base, draft.text, file.text);
        if (!file || text == null) throw e;
        return { ...draft, sha: file.sha, base: file.text, text };
      }));
    }
  }
}

// 저장하기 전에 새로 고침하거나 창을 닫아도 이어서 고칠 수 있게, 고친 문구를 이 브라우저에만 적어 둡니다.
const draftKey = (path: string) => 'page-draft:' + path;
function readDraft(path: string): Draft[] {
  try {
    return JSON.parse(localStorage.getItem(draftKey(path)) ?? '[]');
  } catch {
    return [];
  }
}
function writeDraft(path: string, edits: Draft[]) {
  try {
    if (edits.length) localStorage.setItem(draftKey(path), JSON.stringify(edits));
    else localStorage.removeItem(draftKey(path));
  } catch { /* 저장 공간을 못 써도 편집은 계속합니다. */ }
}

async function loadPage(source: PageSource, root: HTMLElement) {
  const file = await readFile(source.path);
  if (!file) throw Error('저장소에서 원본을 찾지 못했어요.');
  const doc = pageDocument(file.text, source, true);
  const texts = pageTexts(doc);
  const { fields } = texts;
  // 글 파일은 머리말(제목)만 고칩니다. 이 페이지의 본문을 글 본문과 이어 붙이지 않습니다.
  const body = source.copy || source.post ? new Map<HTMLElement, PageText>() : bindBody(root, texts);
  return { source, doc, sha: file.sha, text: file.text, fields, body, keys: draftKeys(texts), lost: [] as Draft[], changes: new Set<PageText>() };
}
type Loaded = Awaited<ReturnType<typeof loadPage>>;

function editPage(main: HTMLElement, here: string, update: (status: Status) => void, close: () => void) {
  const cleanup = prepareTargets(main);
  const files = new Map<string, Promise<Loaded>>();
  const loaded = new Set<Loaded>();
  const originals = new Map<HTMLElement, { key?: string; nodes: Node[] }>();
  const abort = new AbortController();
  const options = { signal: abort.signal, capture: true };
  let active: { input: HTMLElement; el: HTMLElement; value: PageText; page: Loaded; before: string } | undefined;
  let status = initial;
  let request = 0;
  let timeout: number | undefined;

  function notify(change: Partial<Status> = {}) {
    const edits = [...loaded].flatMap(p => [...p.changes]);
    const cleared = edits.filter(v => !v.text.trim());
    status = { ...status, count: edits.length, empty: cleared.some(requiresText), deleted: cleared.length, ...change };
    if (!abort.signal.aborted) update(status);
  }

  function original(el: HTMLElement) {
    if (!originals.has(el) || originals.get(el)?.key !== el.dataset.pageField)
      originals.set(el, { key: el.dataset.pageField, nodes: Array.from(el.childNodes) });
    return originals.get(el)!;
  }

  function change(value: PageText, page: Loaded, next: string) {
    value.text = next;
    if (value.original === next) page.changes.delete(value);
    else page.changes.add(value);
    keep(page);
    notify({ error: '' });
  }

  // 원본이 바뀌어 되살리지 못한 문구(lost)도 저장하거나 버릴 때까지 남겨 둡니다.
  function keep(page: Loaded) {
    writeDraft(page.source.path, [...page.lost, ...[...page.changes].map(v => ({ key: page.keys.get(v)!, original: v.original, text: v.text }))]);
  }

  function restore(page: Loaded) {
    const values = new Map([...page.keys].map(([value, key]) => [key, value]));
    const elements = new Map([...page.body].map(([el, value]) => [value, el]));
    for (const edit of readDraft(page.source.path)) {
      const value = values.get(edit.key);
      const el = value && (elements.get(value) ?? [...main.querySelectorAll<HTMLElement>('[data-page-field]')]
        .find(e => e.dataset.pageField === value.field.key && sourceOf(e)?.path === page.source.path));
      if (!value || !el || value.original !== edit.original) {
        page.lost.push(edit);
        continue;
      }
      value.text = edit.text;
      page.changes.add(value);
      display(el, value, page);
    }
    if (page.lost.length) notify({ error: `그사이 원본이 바뀌어 ${page.lost.length}곳은 자리를 찾지 못했어요. 고쳤던 문구: ` + page.lost.map(e => e.text || '(삭제)').join(' / ') });
    else notify();
  }

  function display(el: HTMLElement, value: PageText, page: Loaded) {
    const copies = value.piece ? [el] : main.querySelectorAll<HTMLElement>('[data-page-field]');
    for (const copy of copies) {
      if (copy !== el && (copy.dataset.pageField !== value.field.key || sourceOf(copy)?.path !== page.source.path)) continue;
      const orig = original(copy);
      const dirty = page.changes.has(value);
      const deleted = dirty && !value.text.trim() && !requiresText(value);
      copy.toggleAttribute('data-page-changed', dirty);
      copy.toggleAttribute('data-page-deleted', deleted);
      if (dirty && !deleted) renderText(copy, value.text);
      else copy.replaceChildren(...orig.nodes);
    }
  }

  function finish(discard = false) {
    if (!active) return;
    const { el, value, page, before, input } = active;
    active = undefined;
    if (discard) change(value, page, before);
    if (el.contains(input)) display(el, value, page);
  }

  function sourceOf(el: HTMLElement) {
    const post = el.closest<HTMLElement>('[data-page-post]');
    if (post) return postSource(post.dataset.pagePost);
    const entry = el.closest<HTMLElement>('[data-page-entry]')?.dataset.pageEntry;
    if (here.replace(/\/$/, '') === '/projects/knot' && el.closest('[data-page-copy="/portfolio"]')) return pageSource('/portfolio');
    if (el.dataset.pageCopy === '/diary' && pageSource(here)?.year) return pageSource('/diary');
    return pageSource(here, entry);
  }

  // 일기 전체를 내려받지 않고 누른 날의 원본만 읽습니다. 같은 날 쓴 두 번째 글도 파일이 다릅니다.
  function open(source: PageSource, root: HTMLElement) {
    if (!files.has(source.path)) {
      files.set(source.path, loadPage(source, root).then(page => {
        loaded.add(page);
        if (!abort.signal.aborted) restore(page);
        return page;
      }).catch(e => { files.delete(source.path); throw e; }));
    }
    return files.get(source.path)!;
  }
  const source = pageSource(here);
  if (source?.path) {
    notify({ loading: true });
    open(source, main).then(() => { if (!request) notify({ loading: false }); })
      .catch(e => { if (!request) notify({ loading: false, error: describe(e) }); });
  }

  // 일기처럼 날마다 파일이 다른 화면은, 임시 저장이 남은 날만 미리 엽니다.
  for (const el of main.querySelectorAll<HTMLElement>('[data-page-entry], [data-page-post]')) {
    const source = sourceOf(el);
    if (source?.path && readDraft(source.path).length) open(source, el.closest<HTMLElement>('[data-page-entry]') ?? main).catch(e => notify({ error: describe(e) }));
  }

  async function activate(el: HTMLElement, click?: MouseEvent) {
    if (status.saving || status.done) return;
    finish();
    const source = sourceOf(el);
    if (!source?.path) return;
    const id = ++request;
    notify({ loading: true, error: '' });
    try {
      const page = await open(source, el.closest<HTMLElement>('[data-page-entry]') ?? main);
      if (id !== request || abort.signal.aborted) return;
      if (!el.isConnected) return notify({ loading: false });
      const key = el.dataset.pageField;
      const value = key ? page.fields.get(key) : page.body.get(el);
      if (!value || (key && !matchesField(el, value))) throw Error('화면과 원본이 달라요. 새로 고침한 뒤 다시 확인해 주세요.');
      notify({ loading: false });
      if (el.hasAttribute('data-page-deleted')) {
        change(value, page, value.original);
        display(el, value, page);
        return;
      }
      const orig = original(el);
      const { input, read } = startInput(el, value, click);
      active = { input, el, value, page, before: value.text };
      input.oninput = () => {
        // Chrome은 맨 끝에서 Enter를 누르면 커서를 놓을 줄바꿈도 한 글자 더 둡니다.
        let text = read().replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '');
        if (value.piece && text.trim()) {
          if (/^ /.test(value.original) && !/^\s/.test(text)) text = ' ' + text;
          if (/ $/.test(value.original) && !/\s$/.test(text)) text += ' ';
        }
        change(value, page, value.field.single ? text.replace(/\n/g, ' ') : text);
        // 다음 문장을 누르는 순간 앞 문장이 다시 펼쳐져 터치 위치가 밀리지 않도록 합니다.
        const deleted = !text.trim() && !!value.original && !requiresText(value);
        if (deleted !== el.hasAttribute('data-page-deleted')) {
          el.toggleAttribute('data-page-deleted', deleted);
          if (deleted) el.append(...orig.nodes);
          else for (const node of orig.nodes) if (node.parentNode === el) el.removeChild(node);
        }
      };
      input.onblur = () => { if (active?.input === input) finish(); };
    } catch (e) {
      if (id === request) notify({ loading: false, error: describe(e) });
    }
  }

  function cancel() {
    if (status.saving) return;
    if (status.done || !status.count || confirm('저장하지 않은 수정 내용을 버릴까요?')) {
      for (const page of loaded) writeDraft(page.source.path, []);
      close();
    }
  }

  async function save() {
    if (status.loading || status.saving || !status.count || status.empty || status.done) return;
    finish();
    notify({ saving: true, error: '' });
    try {
      const batch = [...loaded].filter(p => p.changes.size).map(p => ({
        path: p.source.path, sha: p.sha, base: p.text, text: patchPage(p.doc, p.changes),
      }));
      // 글 제목을 고쳤으면 다른 글에 그 제목을 그대로 적은 링크도 같은 커밋에서 새 제목으로 바꿉니다.
      for (const page of [...loaded].filter(p => p.source.post && p.changes.size)) {
        const slug = page.source.path.split('/').pop()!.replace(/\.md$/, '');
        const after = batch.find(f => f.path === page.source.path)!.text;
        const read = new Map<string, { sha: string; text: string }>();
        const edits = await postRefEdits(
          { fromSlug: slug, toSlug: slug, fromTitle: frontTitle(page.text), toTitle: frontTitle(after) },
          async path => { const file = await readFile(path); if (file) read.set(path, file); return file?.text; },
          batch.map(f => f.path),
        );
        for (const edit of edits) {
          const { sha, text: base } = read.get(edit.path)!;
          batch.push({ path: edit.path, sha, base, text: edit.text });
        }
      }
      await saveFiles(batch);
      if (abort.signal.aborted) return;
      for (const page of loaded) writeDraft(page.source.path, []);
      applyDeletions(main);
      originals.clear();
      notify({ done: true, saving: false });
      timeout = window.setTimeout(close, 2100);
    } catch (e) {
      notify({ saving: false, error: e instanceof GitHubError && [409, 422].includes(e.status)
        ? '다른 곳에서 같은 줄을 먼저 고쳤어요. 고친 문구를 복사해 두고, 새로 고침한 뒤 다시 고쳐 주세요.' : describe(e) });
    }
  }

  // 같은 문구의 다른 줄을 누를 때 blur로 그 줄이 먼저 사라지지 않게 합니다.
  document.addEventListener('mousedown', e => {
    if (e.target instanceof HTMLElement && e.target.hasAttribute('data-page-fragment') && active?.el.contains(e.target)) e.preventDefault();
  }, options);
  document.addEventListener('click', e => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const el = target.closest<HTMLElement>(targetSelector) ??
      (target.matches('[data-page-body] :is(p,h1,h2,h3,h4,h5,h6,li,strong,em)')
        ? target.querySelector<HTMLElement>(':scope > [data-page-run]:not([data-page-unbound])') : null);
    if (el && main.contains(el)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (el === active?.el && el.hasAttribute('data-page-deleted')) finish(true);
      else if (!active?.input.contains(target)) void activate(el, e);
      return;
    }
    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (link && link.target !== '_blank' && !status.done &&
      (status.saving || (status.count && link.href.split('#')[0] !== location.href.split('#')[0] && !confirm('저장하지 않은 수정을 버리고 이동할까요?')))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, options);
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopImmediatePropagation();
      void save();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (active) {
        const el = active.el;
        finish(true);
        (el.querySelector<HTMLElement>('[data-page-fragment]') ?? el).focus({ preventScroll: true });
      } else cancel();
    } else if (active && e.target === active.input) {
      e.stopPropagation();
      if (e.key === 'Enter' && (active.value.field.single || e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        active.input.blur();
      }
    } else if (e.key === 'Enter' && e.target instanceof HTMLElement && main.contains(e.target) && e.target.matches(targetSelector + ', [data-page-fragment]')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      void activate(e.target.closest<HTMLElement>(targetSelector)!);
    }
  }, options);
  window.addEventListener('beforeunload', e => {
    if (status.count && !status.done) { e.preventDefault(); e.returnValue = true; }
  }, options);
  return { save, cancel, dispose() {
    abort.abort();
    window.clearTimeout(timeout);
    active = undefined;
    for (const [el, orig] of originals) {
      if (el.dataset.pageField === orig.key) el.replaceChildren(...orig.nodes);
    }
    cleanup();
  } };
}

export default function PageEditor({ onClose }: { onClose: () => void }) {
  const here = usePathname();
  const ref = useRef<ReturnType<typeof editPage> | null>(null);
  const [status, setStatus] = useState(initial);
  useEffect(() => {
    const main = document.getElementById('main');
    if (!main) return;
    const session = editPage(main, here, setStatus, onClose);
    ref.current = session;
    return () => session.dispose();
  }, [here, onClose]);
  const { count, deleted, done, loading, saving, error, empty } = status;
  const summary = [count > deleted && (count - deleted) + '곳 수정', deleted > 0 && deleted + '곳 삭제'].filter(Boolean).join(', ');
  return (
    <div className={s.dock} data-owner-edit="" data-year={pageSource(here)?.year} role="group" aria-label="페이지 편집">
      {error && <p className={s.error} role="alert">{error}</p>}
      <div className={s.bar}>
        <span role="status">
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round"><path d="m4 16 13-13 4 4-13 13-5 1ZM14 6l4 4" /></svg>
          {done ? '저장했어요. 배포를 시작합니다.' : saving ? '저장 중…' : loading ? '불러오는 중…' :
            empty ? '필수 항목을 채워 주세요' : count ? summary : '고칠 문구를 누르세요'}
        </span>
        {!done && <>
          <button type="button" onClick={() => ref.current?.cancel()} disabled={saving}>취소</button>
          <button type="button" className={s.primary} onClick={() => ref.current?.save()} aria-keyshortcuts="Control+s Meta+s"
            disabled={!count || saving || loading || empty}>수정 완료</button>
        </>}
      </div>
    </div>
  );
}
