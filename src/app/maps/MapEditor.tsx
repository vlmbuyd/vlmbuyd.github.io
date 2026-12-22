'use client';

import { useEffect, useRef, useState } from 'react';
import { Editor } from './atlas/atlas-editor';
import { parseCanvas, type CanvasData } from './atlas/atlas-renderer';
import './atlas/atlas-editor.css';
import { writeFile } from './github';
import { MAP_ASSETS, type Canvas } from './model';
import { fromFile, toAtlas, toFile, type Sync } from './canvas';
import s from './map.module.css';

type Props = {
  base: Canvas;
  draftKey: string;
  title: string;
  path: string;
  /** 없으면 연습 편집이라 저장하지 않습니다. */
  sha?: string;
  onDraft: (has: boolean) => void;
  onSaved: (canvas: Canvas, sha: string) => void;
};

function readDraft(key: string) {
  try {
    const text = localStorage.getItem(key);
    // 예전 편집기가 남긴 초안도 같은 .canvas 형식이라 그대로 이어서 엽니다.
    return text ? parseCanvas(text).canvas : undefined;
  } catch {
    return undefined;
  }
}

/** 블로그 주인이 쓰는 지도 편집기. 고친 내용은 저장하기 전까지 이 브라우저에 초안으로 남습니다. */
export default function MapEditor({ base, draftKey, title, path, sha, onDraft, onSaved }: Props) {
  const [start] = useState(() => readDraft(draftKey) ?? toAtlas(base));
  const doc = useRef<CanvasData>(start);
  const [dirty, setDirty] = useState(() => !!readDraft(draftKey));
  const [sync, setSync] = useState<Sync>({ state: 'idle' });
  const [version, setVersion] = useState(0);
  const canSave = !!sha;

  function change(next: CanvasData) {
    doc.current = next;
    setDirty(true);
    if (sync.state !== 'saving') setSync({ state: 'idle' });
    try {
      // 블로그가 그릴 수 없는 카드가 섞여 있어도 초안은 그대로 남깁니다. 저장할 때 알려 줍니다.
      localStorage.setItem(draftKey, JSON.stringify(next));
      onDraft(true);
    } catch {
      /* 저장 공간이 없으면 초안만 포기합니다. */
    }
  }

  async function save() {
    if (!canSave || sync.state === 'saving') return;
    const saving = doc.current;
    let text: string;
    try {
      text = toFile(saving);
    } catch (e) {
      setSync({ state: 'error', message: e instanceof Error ? e.message : '저장할 수 없는 지도예요.' });
      return;
    }
    setSync({ state: 'saving' });
    try {
      const next = await writeFile(path, text, `Update concept map ${path.split("/").pop()}`, sha);
      onSaved(fromFile(text), next);
      if (doc.current === saving) {
        localStorage.removeItem(draftKey);
        onDraft(false);
        setDirty(false);
      }
      setSync({ state: 'saved', message: '저장했어요. 1~2분 뒤 사이트에 반영됩니다.' });
    } catch (e) {
      const message = e instanceof Error ? e.message : '저장하지 못했어요.';
      setSync({ state: 'error', message });
    }
  }

  function discard() {
    if (!confirm('이 브라우저에 남은 초안을 지우고 마지막 저장본으로 돌아갈까요?')) return;
    localStorage.removeItem(draftKey);
    onDraft(false);
    doc.current = toAtlas(base);
    setDirty(false);
    setSync({ state: 'idle' });
    setVersion((v) => v + 1);
  }

  // ⌘ 또는 Ctrl과 S로 저장합니다. 브라우저의 페이지 저장 창은 열지 않습니다.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const status =
    sync.state === 'saving'
      ? '저장하는 중'
      : sync.state === 'saved'
        ? '저장했어요'
        : canSave
          ? dirty
            ? '저장 전'
            : ''
          : '연습 모드';

  return (
    <>
    <Editor
      key={version}
      className={s.frame}
      value={version ? doc.current : start}
      onChange={change}
      assets={MAP_ASSETS}
      fitText
      actions={
        <div className={s.saveBar}>
          {status && (
            <span role="status" title={sync.state === 'saved' ? '1~2분 뒤 사이트에 반영됩니다.' : canSave ? undefined : '연습 모드에서는 저장하지 않아요.'}>
              {status}
            </span>
          )}
          {dirty && (
            <button className={s.quiet} onClick={discard}>
              초안 지우기
            </button>
          )}
          {canSave && (
            <button className={s.action} onClick={save} disabled={sync.state === 'saving' || !dirty} title="저장 (⌘/Ctrl+S)">
              저장
            </button>
          )}
        </div>
      }
    />
    {sync.state === 'error' && (
      <p className={s.notice} role="alert">
        {sync.message}
        <button onClick={() => setSync({ state: 'idle' })} aria-label="알림 닫기">
          ×
        </button>
      </p>
    )}
    </>
  );
}
