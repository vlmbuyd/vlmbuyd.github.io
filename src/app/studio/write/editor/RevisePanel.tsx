'use client';

/**
 * 퇴고 패널. 넓은 화면에서는 오른쪽에, 휴대폰에서는 아래에서 올라옵니다.
 * 제안마다 지운 말과 더한 말을 보여 주고, 하나씩 받거나 둘 수 있습니다.
 */
import { useRef, useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import clsx from 'clsx';
import { wordDiff } from '../lib/diff';
import { MODE_LABEL, type Finding, type Mode } from '../lib/skill';
import { accept, focusSuggestion, locate, revisionKey, setStatus, clearRevision, takeBack } from './revision';
import { josa, useAIName } from '../lib/ai';
import { useLeave } from '../lib/leave';
import { keyLabel } from './keys';
import Choice from './Choice';
import Workbench, { type WorkbenchResult } from './Workbench';
import s from '../write.module.css';

export type ReviseRun =
  | { phase: 'idle' }
  | { phase: 'linting' }
  | { phase: 'asking'; started: number }
  /** API 키 없이: 요청문을 보여 주고 붙여 넣은 답을 받습니다. */
  | { phase: 'manual'; request: string; apply: (reply: string) => WorkbenchResult }
  | { phase: 'done'; note?: string; cost?: string; model?: string; empty: boolean }
  | { phase: 'error'; message: string; settings?: boolean };

type Props = {
  editor: Editor;
  run: ReviseRun;
  mode: Mode;
  setMode: (m: Mode) => void;
  ask: string;
  setAsk: (v: string) => void;
  findings: Finding[] | null;
  hasSkill: boolean;
  hasKey: boolean;
  onStart: () => void;
  onStop: () => void;
  onLintAll: () => void;
  onFinding: (f: Finding) => void;
  onSettings: () => void;
  onClose: () => void;
};

/** 본문에 표시한 제안을 하나씩 받거나 둡니다. 퇴고와 Claude 패널이 함께 씁니다. */
export function Suggestions({ editor }: { editor: Editor }) {
  const view = editor.view;
  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      const r = revisionKey.getState(editor.state);
      if (!r) return { items: [], focus: undefined };
      return {
        focus: r.focus,
        items: r.items.map(({ undo, ...x }) => ({ ...x, back: !!undo, found: x.status !== 'pending' || !!locate(editor.state, x, r) })),
      };
    },
    equalityFn: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });
  const [stuck, setStuck] = useState('');
  const pending = state.items.filter((x) => x.status === 'pending' && x.found);

  const acceptAll = () => {
    // 뒤에서부터 받으면 앞의 위치가 덜 흔들립니다.
    for (const x of [...pending].reverse()) accept(view, x.id);
  };
  const rejectAll = () => pending.forEach((x) => setStatus(view, x.id, 'rejected'));

  if (!state.items.length) return null;
  return (
    <>
      <div className={s.bulk}>
        <span>{pending.length ? `남은 제안 ${pending.length}개` : '모두 살펴봤어요'}</span>
        {pending.length > 1 && (
          <>
            <button type="button" onClick={acceptAll}>
              모두 받기
            </button>
            <button type="button" onClick={rejectAll}>
              모두 두기
            </button>
          </>
        )}
        {!pending.length && (
          <button type="button" onClick={() => clearRevision(view)}>
            지우기
          </button>
        )}
      </div>
      <ol className={s.suggestions}>
        {state.items.map((x) => (
          <li
            key={x.id}
            className={clsx(s.sug, state.focus === x.id && s.focus, x.status !== 'pending' && s.settled, !x.found && s.stale)}
            onClick={() => x.status === 'pending' && x.found && focusSuggestion(view, x.id)}
          >
            <p className={s.diff}>
              {wordDiff(x.original, x.replacement).map((d, i) =>
                d.kind === 'same' ? <span key={i}>{d.text}</span> : d.kind === 'del' ? <del key={i}>{d.text}</del> : <ins key={i}>{d.text}</ins>,
              )}
            </p>
            <p className={s.reason}>{x.reason}</p>
            {x.status === 'pending' && x.found && (
              <div className={s.sugActions}>
                <button
                  type="button"
                  className={s.primary}
                  onClick={(e) => {
                    e.stopPropagation();
                    accept(view, x.id);
                  }}
                >
                  받기
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setStatus(view, x.id, 'rejected');
                  }}
                >
                  그대로 두기
                </button>
              </div>
            )}
            {x.status === 'accepted' && (
              <div className={s.sugActions}>
                <p className={s.tag}>받았어요</p>
                {x.back && (
                  <button type="button" onClick={() => setStuck(takeBack(view, x.id) ? '' : x.id)}>
                    되돌리기
                  </button>
                )}
              </div>
            )}
            {stuck === x.id && x.status === 'accepted' && <p className={s.hint}>그 뒤에 이 문장을 다시 고쳐서 되돌리지 않았어요.</p>}
            {x.status === 'rejected' && <p className={s.tag}>그대로 뒀어요. 다음 퇴고에서도 이 문장은 지켜요</p>}
            {x.status === 'pending' && !x.found && <p className={s.tag}>글이 바뀌어서 이 자리를 찾지 못했어요</p>}
          </li>
        ))}
      </ol>
    </>
  );
}

export default function RevisePanel(p: Props) {
  const name = useAIName();
  const root = useRef<HTMLElement>(null);
  useLeave(root);
  const busy = p.run.phase === 'asking' || p.run.phase === 'linting';

  return (
    <aside ref={root} className={s.panel} aria-label="퇴고">
      <header className={s.panelHead}>
        <h2>퇴고</h2>
        <Choice label="글 종류" value={p.mode} align="end" options={(Object.keys(MODE_LABEL) as Mode[]).map((m) => ({ value: m, label: MODE_LABEL[m] }))} onChange={(m) => p.setMode(m)} />
        <button type="button" className={s.close} onClick={p.onClose} aria-label="퇴고 닫기">
          ✕
        </button>
      </header>

      <div className={s.panelBody}>
        {!p.hasSkill && (
          <div className={s.callout}>
            <p>라이팅 스킬을 아직 읽지 않았어요. 설정에서 writing-skill 을 불러오면 그 기준으로 퇴고해요.</p>
            <button type="button" onClick={p.onSettings}>
              설정 열기
            </button>
          </div>
        )}

        <form
          className={s.askRow}
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) p.onStart();
          }}
        >
          <input value={p.ask} onChange={(e) => p.setAsk(e.target.value)} placeholder="부탁 한 줄 (안 써도 돼요)" aria-label="퇴고 부탁" />
          {busy ? (
            <button type="button" onClick={p.onStop}>
              멈추기
            </button>
          ) : (
            <button type="submit" className={s.primary} disabled={!p.hasSkill}>
              {p.hasKey ? '퇴고' : '요청문 만들기'} <kbd>{keyLabel('⌘J')}</kbd>
            </button>
          )}
        </form>
        <p className={s.hint}>
          {p.hasKey
            ? '커서가 있는 문단이나 고른 부분만 보내요. 앞뒤 문단은 흐름을 읽는 데만 써요.'
            : 'API 키 없이 작업대로 퇴고해요. 커서가 있는 문단이나 고른 부분으로 요청문을 만들어요. 다른 문단을 고친 뒤에는 다시 눌러 주세요.'}
        </p>
        {p.run.phase === 'manual' && <Workbench id="revise" request={p.run.request} onApply={p.run.apply} />}

        {p.run.phase === 'linting' && <p className={s.working}>금지 표현을 살피는 중</p>}
        {p.run.phase === 'asking' && <p className={s.working}>{josa(name, ['이', '가'])} 읽고 있어요</p>}
        {p.run.phase === 'error' && (
          <div className={clsx(s.callout, s.bad)}>
            <p>{p.run.message}</p>
            {p.run.settings && (
              <button type="button" onClick={p.onSettings}>
                설정 열기
              </button>
            )}
          </div>
        )}
        {p.run.phase === 'done' && p.run.empty && <p className={s.good}>고칠 곳을 찾지 못했어요. 이대로 좋아요.</p>}
        {p.run.phase === 'done' && p.run.note && (
          <div className={s.note}>
            <b>{name}의 메모</b>
            <p>{p.run.note}</p>
          </div>
        )}

        <Suggestions editor={p.editor} />
        {p.run.phase === 'done' && p.run.cost && (
          <p className={s.cost}>
            {p.run.model} 사용. 이번 퇴고는 약 {p.run.cost} 정도예요. API 계정으로 청구돼요.
          </p>
        )}

        <section className={s.lint}>
          <header>
            <h3>금지 표현 검사</h3>
            <button type="button" onClick={p.onLintAll} disabled={!p.hasSkill || busy}>
              글 전체 검사
            </button>
          </header>
          <p className={s.hint}>라이팅 스킬의 규칙으로 이 기기에서 바로 검사해요. 요금이 들지 않아요.</p>
          {p.findings && p.findings.length === 0 && <p className={s.good}>걸린 표현이 없어요.</p>}
          {p.findings && p.findings.length > 0 && (
            <ul>
              {p.findings.map((f, i) => (
                <li key={i}>
                  <button type="button" onClick={() => p.onFinding(f)} className={clsx(s.finding, f.level === 'error' && s.bad)}>
                    <b>{f.match}</b>
                    <span>{f.fix}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
}
