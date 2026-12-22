'use client';

/**
 * 컨셉 맵을 AI 에게 맡기는 창. 글쓰기 화면(새 지도 넣기, 지도 블록 고치기)과 전체 화면 지도 편집기 안에서 같은 창을 씁니다.
 *
 * AI 는 좌표 없이 "초안" 만 내고, 카드 크기와 자리는 블로그 코드(src/lib/conceptMapDraft.ts)가 정합니다.
 * 브라우저 속 AI 가 헤매지 않도록 이름을 고정해 둡니다. (skills/concept-map/SKILL.md 와 맞춰 둘 것)
 *   section#map-ai                 [data-mode=new|edit]
 *   button#map-ai-layout-{auto|flow|mind|keep}  배치 고르기
 *   input#map-ask                  부탁 (선택)
 *   div#map-ai-preview             검사를 넘은 지도 미리보기
 *   button#map-ai-insert           본문에 넣기 / 이 지도로 바꾸기
 *   section#workbench-map …        AI 작업대 (Workbench.tsx)
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { conceptMapHtml, type ConceptMap } from '@/lib/conceptMap';
import { hasErrors, mapSource } from '@/lib/conceptMapDraft';
import { ReviseError, API_KEY, readSetting } from '../lib/revise';
import { checkMapReply, drawMap, mapFixRequest, mapRequestText } from '../lib/mapAI';
import Workbench, { type WorkbenchResult } from './Workbench';
import { Busy, Issues, KeyOption, failText, type Phase } from './Visuals';
import Sheet from './Sheet';
import s from '../write.module.css';

export type MapAITarget = {
  /** 지도가 들어갈 자리 앞뒤 문단 */
  context: string;
  /** 글에서 고른 부분 */
  picked?: string;
  /** 고치기면 지금 지도 */
  current?: ConceptMap;
};

type LayoutChoice = 'auto' | 'flow' | 'mind' | 'steps' | 'keep';
const LAYOUTS: { id: LayoutChoice; label: string; title: string }[] = [
  { id: 'auto', label: '알아서', title: 'AI 가 글을 보고 고릅니다' },
  { id: 'flow', label: '흐름', title: '화살표를 따라 단계별로. 과정, 순서, 원인과 결과' },
  { id: 'mind', label: '마인드맵', title: '가운데 개념에서 가지를 좌우로' },
  { id: 'steps', label: '단계', title: '단계를 한 줄로 놓고 딸린 카드를 아래로 쌓기' },
  { id: 'keep', label: '자리 지키기', title: '지금 카드 자리는 두고 고칩니다' },
];

export function MapAISheet({ target, title, onInsert, onClose }: { target: MapAITarget; title: string; onInsert: (map: ConceptMap) => void; onClose: () => void }) {
  const editing = !!target.current?.nodes.some((n) => n.type === 'text');
  const [layout, setLayout] = useState<LayoutChoice>(editing ? 'keep' : 'auto');
  const [hint, setHint] = useState('');
  const [phase, setPhase] = useState<Phase<ConceptMap>>({ kind: 'idle' });
  const abort = useRef<AbortController | null>(null);
  const [hasKey, setHasKey] = useState(() => !!readSetting(API_KEY));
  useEffect(() => () => abort.current?.abort(), []);
  // 검사를 넘은 지도가 작업대 아래에 가려 있지 않게 미리보기로 올려 보여 줍니다. (화면에 들어와야 실제 지도로 그려집니다)
  const doneMap = phase.kind === 'done' ? phase.result : null;
  useEffect(() => {
    if (doneMap) document.getElementById('map-ai-preview')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [doneMap]);

  const req = useMemo(
    () => ({
      context: target.context,
      picked: target.picked || undefined,
      current: editing ? target.current : undefined,
      layout: layout === 'auto' ? undefined : layout,
      hint: hint.trim() || undefined,
      title: title || undefined,
    }),
    [target, editing, layout, hint, title],
  );
  const request = useMemo(() => mapRequestText(req), [req]);
  const verb = editing ? '이 지도로 바꾸기' : '본문에 넣기';

  const applyReply = (text: string): WorkbenchResult => {
    const r = checkMapReply(text, req);
    if (r.map && !hasErrors(r.issues)) {
      setPhase({ kind: 'done', result: r.map, issues: r.issues });
      return { ok: true, message: `검사를 넘었어요. 위에서 지도를 보고 "${verb}"를 눌러 주세요.` };
    }
    return { ok: false, message: failText(r.issues), fix: mapFixRequest(text, r.issues) };
  };

  const draw = async () => {
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    setPhase({ kind: 'busy', try: 1 });
    try {
      const r = await drawMap(req, { signal: ctl.signal, onTry: (n) => setPhase({ kind: 'busy', try: n }) });
      if (!r.map || hasErrors(r.issues)) setPhase({ kind: 'error', message: '세 번 부탁했지만 검사를 넘지 못했어요. 배치를 골라 주거나 부탁을 바꿔 다시 해 보세요.' });
      else setPhase({ kind: 'done', result: r.map, issues: r.issues });
    } catch (e) {
      if (ctl.signal.aborted) return setPhase({ kind: 'idle' });
      setPhase({ kind: 'error', message: e instanceof ReviseError ? e.message : '만들지 못했어요. 다시 눌러 주세요.' });
    }
  };

  const busy = phase.kind === 'busy';
  // 블로그와 같은 함수로 그립니다. 화면에 들어오면 ConceptMaps 가 실제 지도로 바꿔 그립니다.
  const preview = phase.kind === 'done' ? conceptMapHtml(mapSource(phase.result)) : '';
  const insert = phase.kind === 'done' && (
    <button type="button" id="map-ai-insert" className={s.primary} onClick={() => onInsert(phase.result)}>
      {verb}
    </button>
  );
  return (
    <Sheet title={editing ? '컨셉 맵 AI 로 고치기' : '컨셉 맵 AI 로 만들기'} onClose={() => (abort.current?.abort(), onClose())} wide fit>
      <section id="map-ai" data-mode={editing ? 'edit' : 'new'} className={s.visual} aria-label="컨셉 맵 AI">
        <details className={s.contextBox}>
          <summary>보낼 문단 보기</summary>
          {target.picked && <p>지도로 보여 줄 부분: {target.picked}</p>}
          <p>{target.context || '(비어 있어요)'}</p>
        </details>

        {phase.kind === 'done' && (
          <section className="prose">
            <div id="map-ai-preview" className={s.mapPreview} dangerouslySetInnerHTML={{ __html: preview }} />
            <Issues issues={phase.issues} />
          </section>
        )}
        {phase.kind === 'error' && <p className={clsx(s.hint, s.badText)}>{phase.message}</p>}

        <div className={s.field}>
          <span>배치</span>
          <div className={s.chips} role="radiogroup" aria-label="배치">
            {LAYOUTS.filter((l) => l.id !== 'keep' || editing).map((l) => (
              <button key={l.id} id={`map-ai-layout-${l.id}`} type="button" role="radio" aria-checked={layout === l.id} title={l.title} className={clsx(layout === l.id && s.on)} onClick={() => setLayout(l.id)} disabled={busy}>
                {l.label}
              </button>
            ))}
          </div>
          <small className="faint">{LAYOUTS.find((l) => l.id === layout)?.title}</small>
        </div>
        <label className={s.field}>
          <span>부탁 (선택)</span>
          <input
            id="map-ask"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder={editing ? '예: 커밋 다음 단계를 하나 더 이어 줘' : '예: 실행 컨텍스트가 만들어지는 순서로'}
            disabled={busy}
          />
        </label>
        {!hasKey ? (
          <>
            {insert && <div className={s.row}>{insert}</div>}
            <Workbench id="map" request={request} onApply={applyReply} />
            <p className={s.hint}>넣은 뒤에도 지도를 누르면 카드를 끌어 옮기고 글을 고칠 수 있어요.</p>
            <KeyOption onKey={() => setHasKey(true)} />
          </>
        ) : (
          <>
            {busy ? (
              <Busy n={phase.try} what="컨셉 맵" onStop={() => abort.current?.abort()} />
            ) : (
              <div className={s.row}>
                {insert}
                <button type="button" id="map-ai-draw" className={phase.kind === 'done' ? undefined : s.primary} onClick={draw}>
                  {phase.kind === 'done' ? '다시 만들기' : editing ? '고치기' : '만들기'}
                </button>
              </div>
            )}
            <p className={s.hint}>앞뒤 문단만 보내 지도 초안을 받아요. 부탁할 때마다 API 요금이 조금 나가요. 넣은 뒤에도 지도를 누르면 바로 고칠 수 있어요.</p>
            <details className={s.contextBox}>
              <summary>키 없이 작업대로 하기</summary>
              <Workbench id="map" request={request} onApply={applyReply} />
            </details>
          </>
        )}
      </section>
    </Sheet>
  );
}
