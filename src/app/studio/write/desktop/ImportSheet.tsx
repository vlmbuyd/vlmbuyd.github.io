'use client';

import { useEffect, useRef, useState } from 'react';
import { newId, putDraft, type Draft } from '../lib/store';
import { storeImage } from '../lib/images';
import { markdownToDoc } from '../lib/markdown';
import { slugify } from '../lib/slug';
import Sheet from '../editor/Sheet';
import w from '../write.module.css';
import { planImport } from './importPages';

/** 가져온 페이지와 부모의 짝을 돌려줘서 나무 모양까지 옮깁니다. */
export default function ImportSheet({ onDone, onClose }: { onDone: (parents: Record<string, string>, first?: Draft) => Promise<void>; onClose: () => void }) {
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<{ busy?: string; done?: string; error?: string }>({});
  useEffect(() => folder.current?.setAttribute('webkitdirectory', ''), []);

  const bring = async (list: File[]) => {
    const pathOf = (f: File) => (f.webkitRelativePath || f.name).normalize('NFC');
    const byPath = new Map(list.map((f) => [pathOf(f), f]));
    const notes = list.filter((f) => /\.(md|markdown)$/i.test(f.name));
    if (!notes.length) return setState({ error: '마크다운 파일(.md)을 찾지 못했어요. 노션에서는 Markdown & CSV 로 내보낸 뒤 압축을 풀어 주세요.' });
    try {
      const plan = planImport(await Promise.all(notes.map(async (f) => ({ path: pathOf(f), text: await f.text() }))), [...byPath.keys()]);
      const ids = new Map(plan.map((p) => [p.path, newId()]));
      const parents: Record<string, string> = {};
      let first: Draft | undefined;
      let lost = 0;
      for (const [i, p] of plan.entries()) {
        setState({ busy: `${i + 1} / ${plan.length} 옮기는 중` });
        const id = ids.get(p.path)!;
        let body = p.body;
        for (const image of p.images) {
          try {
            const { src } = await storeImage(byPath.get(image.path)!, id);
            body = body.split(`](${image.ref}`).join(`](${src}`);
          } catch {
            lost++;
          }
        }
        // 목록에서 노션의 순서가 그대로 보이도록 만든 시각을 하나씩 늦춥니다.
        const now = Date.now() + i;
        const draft: Draft = { id, slug: slugify(p.title), frontMatter: p.frontMatter, body, doc: markdownToDoc(body), title: p.title, unplaced: p.placed ? undefined : true, createdAt: now, updatedAt: now };
        await putDraft(draft);
        first ??= draft;
        if (p.parent) parents[id] = ids.get(p.parent)!;
      }
      await onDone(parents, first);
      const tables = list.filter((f) => /\.csv$/i.test(f.name)).length;
      setState({ done: `${plan.length}개를 내 페이지로 가져왔어요.${lost ? ` 그림 ${lost}장은 읽지 못했어요.` : ''}${tables ? ` 노션 데이터베이스 표(.csv) ${tables}개는 옮기지 않았어요. 안에 있던 페이지는 모두 가져왔어요.` : ''}` });
    } catch (e) {
      setState({ error: e instanceof Error ? e.message : String(e) });
    }
  };

  const input = (ref: typeof files) => (
    <input ref={ref} type="file" multiple hidden accept={ref === files ? '.md,.markdown' : undefined} onChange={(e) => {
      const list = Array.from(e.target.files ?? []);
      e.target.value = '';
      if (list.length) void bring(list);
    }} />
  );

  return (
    <Sheet title="가져오기" onClose={() => !state.busy && onClose()}>
      <p>노션에서 페이지의 ⋯ 메뉴를 열고 <b>내보내기</b>에서 <b>Markdown &amp; CSV</b>를 고른 뒤, 받은 파일의 압축을 풀어 폴더째 골라 주세요. 하위 페이지와 사진도 함께 옮겨요.</p>
      <p className={w.hint}>가져온 페이지는 이 Mac에만 저장돼요. 블로그에는 올라가지 않아요.</p>
      <div className={w.row}>
        <button type="button" className={w.primary} disabled={!!state.busy} onClick={() => folder.current?.click()}>폴더 고르기</button>
        <button type="button" disabled={!!state.busy} onClick={() => files.current?.click()}>마크다운 파일 고르기</button>
        {input(folder)}
        {input(files)}
      </div>
      <div aria-live="polite">
        {state.busy && <p className={w.working}>{state.busy}</p>}
        {state.done && <p className={w.good}>{state.done}</p>}
        {state.error && <p className={w.error}>{state.error}</p>}
      </div>
    </Sheet>
  );
}
