'use client';

/**
 * AI 작업대: API 키 없이 퇴고와 그림을 하는 자리.
 *
 * 편집기가 요청문을 만들어 화면에 그대로 보여 주고, 사람이든 브라우저 속 AI(Claude in Chrome 등)든
 * 그 요청문대로 답을 만들어 아래 칸에 붙여 넣고 적용을 누르면, API 로 받았을 때와 같은 검사를 거쳐 반영합니다.
 * 검사에서 걸리면 고쳐 달라는 요청문을 새로 보여 줍니다.
 *
 * 브라우저 속 AI 가 헤매지 않도록 이름을 고정해 둡니다. (skills/blog-editor-assistant/SKILL.md, skills/concept-map/SKILL.md 와 맞춰 둘 것)
 *   section#workbench-{id}         [data-workbench={id}] [data-state=waiting|fix|done]
 *   pre#workbench-{id}-request     지금 보낼 요청문 (고쳐 달라는 요청문이 생기면 그것으로 바뀝니다)
 *   textarea#workbench-{id}-reply  답을 붙여 넣는 칸
 *   button#workbench-{id}-apply    적용
 *   p#workbench-{id}-result        적용 결과 한 줄
 */
import { josa, useAIName } from '../lib/ai';
import { desktop, askAI } from '@/lib/desktop';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import s from '../write.module.css';

export type WorkbenchId = 'revise' | 'thumbnail' | 'sketch' | 'place' | 'map';
export type WorkbenchResult = { ok: true; message?: string } | { ok: false; message: string; fix?: string };

const WHAT: Record<WorkbenchId, string> = { revise: '퇴고', thumbnail: '썸네일', sketch: '본문 그림', place: '자리 찾기', map: '컨셉 맵' };

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export default function Workbench({
  id,
  request,
  onApply,
  note,
}: {
  id: WorkbenchId;
  request: string;
  onApply: (reply: string) => WorkbenchResult | Promise<WorkbenchResult>;
  /** 요청문 위에 붙일 한 줄 (예: 보낼 문단 범위) */
  note?: string;
}) {
  const name = useAIName();
  const [reply, setReply] = useState('');
  const [fix, setFix] = useState<string | null>(null);
  const [result, setResult] = useState<WorkbenchResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const task = useRef<AbortController | null>(null);

  // 요청이 바뀌면(부탁, 그림 종류, 고를 문단) 처음부터 다시 시작합니다.
  useEffect(() => {
    setFix(null);
    setResult(null);
    setCopied(false);
    setBusy(false);
    return () => { task.current?.abort(); };
  }, [request]);

  const shown = fix ?? request;
  const state = result?.ok ? 'done' : fix ? 'fix' : 'waiting';

  const suggest = async () => {
    const ctl = new AbortController();
    task.current = ctl;
    setBusy(true);
    try {
      const answer = await askAI(request, ctl.signal);
      if (!ctl.signal.aborted) setResult(await onApply(answer));
    } catch (error) {
      if (!ctl.signal.aborted) setResult({ ok: false, message: error instanceof Error ? error.message : '제안을 받지 못했어요.' });
    } finally {
      if (task.current === ctl) setBusy(false);
    }
  };

  const apply = async () => {
    if (!reply.trim() || busy) return;
    setBusy(true);
    try {
      const r = await onApply(reply);
      setResult(r);
      if (r.ok) {
        setFix(null);
        setReply('');
      } else if (r.fix) {
        setFix(r.fix);
        setReply('');
        setCopied(false);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id={`workbench-${id}`} data-workbench={id} data-state={state} className={s.workbench} aria-label={`AI 작업대: ${WHAT[id]}`}>
      {desktop && id === 'place' && (
        <div className={s.row}>
          <button type="button" className={s.primary} onClick={busy ? () => task.current?.abort() : suggest}>
            {busy ? '멈추기' : `${josa(name, ['으로', '로'])} 제안 받기`}
          </button>
          <span className={s.hint}>본문 전체를 보내요. 적용하기 전에 바뀐 내용을 확인할 수 있어요.</span>
        </div>
      )}
      <h3 className={s.visualHead}>AI 작업대</h3>
      <p id={`workbench-${id}-howto`} className={s.hint}>
        이 요청문대로 답을 만들어 아래 칸에 붙여 넣고 적용을 누르세요. Claude 앱에 요청문을 붙여 넣거나, 크롬의 Claude 확장에 이 화면을 맡기면 돼요.
      </p>
      {fix && <p className={clsx(s.hint, s.badText)}>검사에서 걸린 곳이 있어요. 아래는 고쳐 달라는 요청문이에요. 같은 대화에 이어서 보내 주세요.</p>}
      {note && <p className={s.hint}>{note}</p>}

      <pre id={`workbench-${id}-request`} className={s.request} aria-label={fix ? '고쳐 달라는 요청문' : '요청문'} tabIndex={0}>
        {shown}
      </pre>
      <div className={s.row}>
        <button type="button" onClick={async () => setCopied(await copy(shown))}>
          {copied ? '복사했어요' : fix ? '고쳐 달라는 요청문 복사' : '요청문 복사'}
        </button>
        <span className={s.saved}>{shown.length.toLocaleString()}자</span>
      </div>

      <label className={s.field}>
        <span>답 붙여 넣기</span>
        <textarea
          id={`workbench-${id}-reply`}
          className={s.code}
          rows={5}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder={id === 'place' ? '받은 답(JSON 한 줄과 === 본문 === 아래 본문)을 그대로 붙여 넣어 주세요' : '받은 답(JSON)을 그대로 붙여 넣어 주세요'}
          spellCheck={false}
        />
      </label>
      <div className={s.row}>
        <button id={`workbench-${id}-apply`} type="button" className={s.primary} onClick={apply} disabled={!reply.trim() || busy}>
          적용
        </button>
      </div>
      {result && (
        <p id={`workbench-${id}-result`} role="status" className={clsx(s.hint, result.ok ? s.goodText : s.badText)}>
          {result.ok ? (result.message ?? '적용했어요.') : result.message}
        </p>
      )}
    </section>
  );
}
