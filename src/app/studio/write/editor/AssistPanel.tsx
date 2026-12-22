'use client';

/**
 * Claude 와 이야기하는 작은 창 (앱 전용). 화면 오른쪽 아래에 떠서 글을 밀어내지 않습니다.
 * 고칠 곳은 본문에 제안으로 표시하고, 새로 쓴 글은 여기서 먼저 보여 줍니다. 누르기 전에는 글이 바뀌지 않습니다.
 */
import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import clsx from 'clsx';
import { CLAUDE_MODELS, claudeModel } from '@/lib/desktop';
import { closeChat, useChat, type AssistTurn, type Talk } from '../desktop/chat';
import { Suggestions } from './RevisePanel';
import s from '../write.module.css';

type Props = {
  editor?: Editor;
  talk: Talk;
  starters: string[];
  hint: string;
  placeholder: string;
  insertLabel: string;
  onAsk: (ask: string) => void;
  onInsert: (turn: AssistTurn) => void;
  onMeta?: (turn: AssistTurn) => void;
};

function Clock() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSec((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return <p className={s.working}>생각하고 있어요{sec > 5 ? ` (${sec}초)` : ''}</p>;
}

export default function AssistPanel(p: Props) {
  const { turns, busy, stop, clear } = p.talk;
  const { focus } = useChat();
  const [ask, setAsk] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.focus(), [focus]);
  // 새 크로미움의 scrollIntoView 는 Promise 를 돌려줘서, 정리 함수로 오해하지 않게 감쌉니다.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [turns, busy]);
  const send = (text: string) => {
    if (busy || !text.trim()) return;
    p.onAsk(text.trim());
    setAsk('');
  };
  const model = CLAUDE_MODELS.find((m) => m.value === claudeModel())!.label.replace(/ \(.*/, '');

  return (
    <aside
      className={clsx(s.panel, s.assist)}
      aria-label="Claude"
      data-chat=""
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
        e.stopPropagation();
        closeChat();
      }}
    >
      <header className={s.panelHead}>
        <h2>Claude</h2>
        <span className={s.hint}>{model}</span>
        {turns.length > 0 && !busy && <button type="button" className={s.linkBtn} onClick={clear}>새로 이야기하기</button>}
        <button type="button" className={s.close} onClick={closeChat} aria-label="Claude 닫기">✕</button>
      </header>

      <div className={s.panelBody} aria-live="polite">
        {!turns.length && (
          <>
            <p className={s.hint}>{p.hint}</p>
            <ul className={s.starters}>
              {p.starters.map((x) => <li key={x}><button type="button" onClick={() => send(x)}>{x}</button></li>)}
            </ul>
          </>
        )}
        {turns.map((t) => (
          <div key={t.id} className={s.talk}>
            <p className={s.mine}>
              {t.picked && <small>{t.picked.replace(/\s+/g, ' ').slice(0, 60)}</small>}
              {t.ask}
            </p>
            {t.error && <p className={clsx(s.callout, s.bad)}>{t.error}</p>}
            {t.reply && (
              <div className={s.reply}>
                {t.reply.reply && <p>{t.reply.reply}</p>}
                {t.reply.edits.length > 0 && <p className={s.hint}>고칠 곳 {t.reply.edits.length}개를 본문에 표시했어요.{t.reply.dropped > 0 && ` 원문에 없거나 지키기로 한 문장을 건드린 ${t.reply.dropped}개는 뺐어요.`}</p>}
                {t.reply.insert && (
                  <div className={s.piece}>
                    <pre>{t.reply.insert}</pre>
                    <button type="button" className={s.ghost} disabled={t.used?.insert} onClick={() => p.onInsert(t)}>{t.used?.insert ? '넣었어요' : p.insertLabel}</button>
                  </div>
                )}
                {p.onMeta && (t.reply.title || t.reply.description || t.reply.tags?.length) && (
                  <div className={s.piece}>
                    <dl>
                      {t.reply.title && <><dt>제목</dt><dd>{t.reply.title}</dd></>}
                      {t.reply.description && <><dt>설명</dt><dd>{t.reply.description}</dd></>}
                      {!!t.reply.tags?.length && <><dt>태그</dt><dd>{t.reply.tags.map((x) => `#${x}`).join(' ')}</dd></>}
                    </dl>
                    <button type="button" className={s.ghost} disabled={t.used?.meta} onClick={() => p.onMeta!(t)}>{t.used?.meta ? '바꿨어요' : '이대로 바꾸기'}</button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {busy && <Clock />}
        {p.editor && <Suggestions editor={p.editor} />}
        <div ref={end} />
      </div>

      <form className={s.composer} onSubmit={(e) => (e.preventDefault(), send(ask))}>
        <textarea
          id="assist-ask"
          ref={field}
          rows={1}
          value={ask}
          placeholder={p.placeholder}
          aria-label="Claude에게 부탁하기"
          onChange={(e) => setAsk(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            send(ask);
          }}
        />
        {busy ? <button type="button" className={s.ghost} onClick={stop}>멈추기</button> : <button type="submit" className={s.primary} disabled={!ask.trim()}>보내기</button>}
      </form>
    </aside>
  );
}
