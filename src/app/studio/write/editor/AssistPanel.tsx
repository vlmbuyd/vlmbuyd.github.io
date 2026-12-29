'use client';

/**
 * 고른 AI와 이야기하는 작은 창 (앱 전용). 화면 오른쪽 아래에 떠서 글을 밀어내지 않습니다.
 * 고칠 곳은 본문에 제안으로 표시하고, 새로 쓴 글과 제목은 여기서 먼저 견주어 보여 줍니다. 누르기 전에는 글이 바뀌지 않습니다.
 */
import { Fragment, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import clsx from 'clsx';
import { CLAUDE_MODELS } from '@/lib/desktop';
import { chatClosed, closeChat, dropTalk, HOME, justOpened, lookAt, resumeTalk, threadOf, useChat, useThreads, wantsFocus, type AssistTurn, type MetaPatch, type Talk, type Thread } from '../desktop/chat';
import { josa, nameOfAI, useAI, useAIState, useModel } from '../lib/ai';
import { wordDiff } from '../lib/diff';
import { calm, useLeave } from '../lib/leave';
import AIPicker from './AIPicker';
import Icon from '../desktop/icons';
import { Suggestions } from './RevisePanel';
import Trouble, { Copy } from './Trouble';
import s from '../write.module.css';

/** AI에게 함께 보여 줄 것. 누르면 빼고, 다시 누르면 붙입니다. */
export type Chip = { id: string; label: string; title: string };
type Done = string | void;

type Props = {
  editor?: Editor;
  talk: Talk;
  starters: string[];
  hint: string;
  placeholder: string;
  chips: Chip[];
  /** 지금 골라 둔 글 */
  picked?: string;
  onUnpick?: () => void;
  onAsk: (ask: string, again?: AssistTurn) => void;
  /** 써 준 글을 넣는 단추. 못 했으면 까닭을 돌려줍니다. */
  insert?: (turn: AssistTurn) => { label: string; run: (turn: AssistTurn) => Done | Promise<Done>; back?: (turn: AssistTurn) => Done | Promise<Done> };
  /** 지금의 제목, 설명, 태그. 여기 있는 칸만 바꿀 수 있습니다. */
  now?: MetaPatch;
  onMeta?: (patch: MetaPatch) => Done | Promise<Done>;
  onEdits?: (turn: AssistTurn) => void;
};

const LABEL = { title: '제목', description: '설명', tags: '태그' } as const;
type Field = keyof MetaPatch;
const show = (v: string | string[] | undefined) => (Array.isArray(v) ? v.map((x) => `#${x}`).join(' ') : v) || '비어 있음';
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** 고른 부분을 두고 자주 하는 부탁 */
const QUICK: [string, string][] = [
  ['다듬기', '고른 부분을 내 말투를 살려서 다듬어 줘'],
  ['줄이기', '고른 부분을 뜻은 그대로 두고 줄여 줘'],
  ['쉽게 풀기', '고른 부분을 처음 읽는 사람도 알기 쉽게 풀어 줘'],
  ['근거 보강', '고른 부분에서 근거가 부족한 곳을 짚어 줘. 글 안에 있는 내용으로 보강하고, 없는 사실은 나한테 물어봐 줘'],
];

function Clock({ since }: { since: number }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const sec = Math.floor((Date.now() - since) / 1000);
  return <p className={s.working}>쓰고 있어요{sec > 5 ? ` (${sec}초)` : ''}</p>;
}

function Diff({ from, to }: { from: string; to: string }) {
  return (
    <p className={clsx(s.diff, s.pieceText)}>
      {wordDiff(from, to).map((d, i) => (d.kind === 'same' ? <span key={i}>{d.text}</span> : d.kind === 'del' ? <del key={i}>{d.text}</del> : <ins key={i}>{d.text}</ins>))}
    </p>
  );
}

/** 바꿀 글이 열려 있지 않을 때는 지어 준 제목과 설명을 보여 주기만 합니다. */
function MetaText({ t }: { t: AssistTurn }) {
  const rows = (Object.keys(LABEL) as Field[]).filter((f) => t.reply?.[f]?.length);
  if (!rows.length) return null;
  return <dl className={s.metaText}>{rows.map((f) => <div key={f}><dt>{LABEL[f]}</dt><dd>{show(t.reply![f])}</dd></div>)}</dl>;
}

/** 지금 것과 새 것을 견주어 보고, 한 칸씩 바꾸거나 되돌립니다. */
function MetaRows({ t, p }: { t: AssistTurn; p: Props }) {
  const [note, setNote] = useState('');
  const rows = (Object.keys(LABEL) as Field[]).filter((f) => f in (p.now ?? {}) && t.reply?.[f]?.length);
  if (!p.onMeta || !rows.length) return <MetaText t={t} />;
  const done = (f: Field) => t.used?.meta?.[f] !== undefined;
  const put = async (fields: Field[]) => {
    const next = Object.fromEntries(fields.map((f) => [f, t.reply![f]])) as MetaPatch;
    const was = Object.fromEntries(fields.map((f) => [f, p.now![f]])) as MetaPatch;
    const why = await p.onMeta!(next);
    setNote(why || '');
    if (!why) p.talk.mark(t, { meta: next }, was);
  };
  const back = async (f: Field) => {
    if (!same(p.now![f], t.used!.meta![f])) return setNote(`그 뒤에 ${LABEL[f]}을 다시 고쳐서 되돌리지 않았어요.`.replace('태그을', '태그를'));
    const why = await p.onMeta!({ [f]: t.was?.[f] ?? (f === 'tags' ? [] : '') });
    setNote(why || '');
    if (!why) p.talk.mark(t, { meta: { [f]: undefined } });
  };
  const left = rows.filter((f) => !done(f) && !same(p.now![f], t.reply![f]));
  return (
    <div className={s.piece} data-meta="">
      <dl>
        {rows.map((f) => (
          <div key={f} data-field={f}>
            <dt>{LABEL[f]}</dt>
            <dd><small>{done(f) ? '전' : '지금'}</small><span>{show(done(f) ? t.was?.[f] : p.now![f])}</span></dd>
            <dd className={s.newer}><small>{done(f) ? '지금' : '새로'}</small><span>{show(t.reply![f])}</span></dd>
            {done(f)
              ? <button type="button" className={s.linkBtn} onClick={() => void back(f)} aria-label={`${LABEL[f]} 되돌리기`}>되돌리기</button>
              : same(p.now![f], t.reply![f])
                ? <span className={s.hint}>지금과 같아요</span>
                : <button type="button" className={s.linkBtn} onClick={() => void put([f])} aria-label={`${LABEL[f]} 바꾸기`}>바꾸기</button>}
          </div>
        ))}
      </dl>
      {left.length > 1 && <button type="button" className={s.ghost} onClick={() => void put(left)}>모두 바꾸기</button>}
      {note && <p className={s.hint} role="status">{note}</p>}
    </div>
  );
}

function Piece({ t, p }: { t: AssistTurn; p?: Props }) {
  const [note, setNote] = useState('');
  const text = t.reply!.insert!;
  const way = p?.insert?.(t);
  const run = async (what: ((t: AssistTurn) => Done | Promise<Done>) | undefined, on: boolean) => {
    const why = await what?.(t);
    setNote(why || '');
    // 새 페이지로 만들면 이야기도 그 페이지로 옮겨 갑니다. 부탁의 번호로 찾아 고치므로 그대로 표시됩니다.
    if (!why) p!.talk.mark(t, { insert: on });
  };
  return (
    <div className={s.piece} data-piece="">
      {t.diary?.trim() ? <Diff from={t.diary} to={text} /> : <pre>{text}</pre>}
      <div className={s.pieceActions}>
        {way && (t.used?.insert
          ? <><span className={s.tag}>넣었어요</span>{way.back && <button type="button" className={s.linkBtn} onClick={() => void run(way.back, false)}>되돌리기</button>}</>
          : <button type="button" className={s.ghost} onClick={() => void run(way.run, true)}>{way.label}</button>)}
        <Copy text={text} />
      </div>
      {note && <p className={s.hint} role="status">{note}</p>}
    </div>
  );
}

function TurnView({ t, p, last }: { t: AssistTurn; p?: Props; last?: boolean }) {
  const waiting = !t.reply && !t.error;
  const ai = useAI();
  // 방금 보낸 부탁만 떠오르고, 창을 열 때 있던 이야기는 가만히 둡니다.
  const [fresh] = useState(() => Date.now() - t.id < 600);
  const again = p && last && !p.talk.busy ? () => p.onAsk(t.ask, t) : undefined;
  return (
    <div className={clsx(s.talk, fresh && s.rising)} data-turn={t.id}>
      <p className={s.mine}>
        {t.picked && <small>{t.picked.replace(/\s+/g, ' ').slice(0, 60)}</small>}
        {t.ask}
      </p>
      {waiting && t.partial && (t.partial.reply || t.partial.insert) && (
        <div className={s.reply} data-partial="">
          {t.partial.reply && <p>{t.partial.reply}</p>}
          {t.partial.insert && <div className={s.piece}><pre>{t.partial.insert}</pre></div>}
        </div>
      )}
      {waiting && p && <Clock since={t.id} />}
      {t.error && <Trouble {...t.error} ai={t.ai} onRetry={again} />}
      {t.reply && (
        <div className={s.reply}>
          {t.ai && t.ai !== ai && <small className={s.hint}>{josa(nameOfAI(t.ai), ['이', '가'])} 쓴 답</small>}
          {t.reply.reply && <p>{t.reply.reply}</p>}
          {t.reply.edits.length > 0 && (
            <div className={s.hint}>
              고칠 곳 {t.reply.edits.length}개를 {t.used?.edits ? '본문에 표시했어요.' : '찾았어요.'}
              {t.reply.dropped > 0 && ` 원문에 없거나 지키기로 한 문장을 건드린 ${t.reply.dropped}개는 뺐어요.`}
              {p?.onEdits && !t.used?.edits && <> <button type="button" className={s.linkBtn} onClick={() => (p.onEdits!(t), p.talk.mark(t, { edits: true }))}>본문에 표시하기</button></>}
            </div>
          )}
          {!t.reply.edits.length && t.reply.dropped > 0 && <p className={s.hint}>원문에 없거나 지키기로 한 문장을 건드린 제안 {t.reply.dropped}개는 뺐어요.</p>}
          {t.reply.insert && <Piece t={t} p={p} />}
          {p ? <MetaRows t={t} p={p} /> : <MetaText t={t} />}
          {again && <button type="button" className={clsx(s.linkBtn, s.again)} onClick={again}>다시 답 받기</button>}
        </div>
      )}
    </div>
  );
}

const nameOf = (t: Thread) => (t.key === HOME || t.of === HOME ? '글쓰기에서 나눈 이야기' : t.title || '제목 없는 페이지');
const when = (at: number) => new Date(at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const openPage = (key: string) => window.dispatchEvent(new CustomEvent('desktop:open-page', { detail: key }));

/** 다른 페이지에서 나눈 이야기와 지난 이야기 */
function Threads({ current, view, setView }: { current: string; view: string; setView: (v: string) => void }) {
  const all = useThreads().filter((t) => t.key !== current);
  const t = view === 'list' ? undefined : threadOf(view);
  if (!t) {
    return (
      <>
        {all.length ? (
          <ul className={s.threads}>
            {all.map((x) => (
              <li key={x.key}>
                <button type="button" onClick={() => setView(x.key)}>
                  <b>{nameOf(x)}{x.fresh && <i>새 답</i>}</b>
                  <span>{x.turns.at(-1)!.ask}</span>
                  <small>{x.of ? '지난 이야기, ' : ''}{when(x.updatedAt)}</small>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className={s.hint}>다른 페이지에서 나눈 이야기나 지난 이야기가 여기 모여요.</p>}
        <p className={s.hint}>이야기는 이 Mac에만 보관해요. 초안이나 보관함 폴더와는 따로 있어요.</p>
      </>
    );
  }
  const home = (t.of ?? t.key) === HOME;
  const resume = () => {
    const to = t.of ?? t.key;
    if (t.of) resumeTalk(t.key);
    setView('');
    if (to !== current) openPage(to);
  };
  return (
    <>
      <div className={s.threadHead}>
        <b>{nameOf(t)}</b>
        <span>
          <button type="button" className={s.ghost} onClick={resume}>{t.of === current ? '이어서 이야기하기' : home ? '글쓰기에서 이어 하기' : '페이지를 열고 이어 하기'}</button>
          <button type="button" className={s.linkBtn} onClick={() => confirm('이 이야기를 지울까요? 글은 지워지지 않아요.') && (dropTalk(t.key), setView('list'))}>지우기</button>
        </span>
      </div>
      {t.turns.map((x) => <TurnView key={x.id} t={x} />)}
    </>
  );
}

export default function AssistPanel(p: Props) {
  const { turns, busy, field, stop, clear, set, key } = p.talk;
  const { focus, top } = useChat();
  const [view, setView] = useState('');
  const [fresh] = useState(justOpened);
  const root = useRef<HTMLElement>(null);
  // 화면을 옮기며 창을 다시 그릴 때는 접히는 모습을 남기지 않습니다.
  useLeave(root, chatClosed);
  const ai = useAI();
  const name = nameOfAI(ai);
  const model = useModel();
  const [linked] = useAIState(ai);
  const others = useThreads().filter((t) => t.key !== key);
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const near = useRef(true);
  useEffect(() => {
    if (wantsFocus()) input.current?.focus();
  }, [focus]);
  useEffect(() => lookAt(key), [key]);
  // 새 부탁을 보내면 맨 아래로, 답이 오는 동안에는 맨 아래를 보고 있을 때만 따라 내려갑니다.
  const latest = turns.at(-1);
  const marked = turns.findLast((t) => t.used?.edits);
  useEffect(() => {
    near.current = true;
  }, [latest?.id, view]);
  useEffect(() => {
    const el = body.current;
    if (!el || !near.current || view) return;
    // 답을 다 받으면 그 부탁부터 차례로 읽을 수 있게 맞춥니다.
    const mine = latest?.reply && el.querySelector<HTMLElement>(`[data-turn="${latest.id}"]`);
    el.scrollTop = mine ? el.scrollTop + mine.getBoundingClientRect().top - el.getBoundingClientRect().top - 12 : el.scrollHeight;
    if (mine) near.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turns, view]);
  const seen = useRef(view);
  useEffect(() => {
    if (seen.current === view) return;
    seen.current = view;
    body.current?.animate([{ opacity: 0, translate: calm() ? '0' : '0 8px' }, { opacity: 1, translate: '0' }], { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }, [view]);
  const send = (text: string) => {
    if (busy || !text.trim()) return;
    p.onAsk(text.trim());
    set({ ask: '' });
  };
  const toggle = (id: string) => set({ off: field.off.includes(id) ? field.off.filter((x) => x !== id) : [...field.off, id] });
  const shown = CLAUDE_MODELS.find((m) => ai === 'claude' && m.value === model)?.label.replace(/ \(.*/, '') ?? model.replace(/^.*\//, '');

  return (
    <aside
      ref={root}
      className={clsx(s.panel, s.assist, top && s.onTop, fresh && s.popping)}
      aria-label={name}
      data-chat=""
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
        e.stopPropagation();
        if (view) return setView(view === 'list' || view === 'ai' ? '' : 'list');
        closeChat();
      }}
    >
      <header className={s.panelHead}>
        {view ? <h2>{view === 'ai' ? 'AI 고르기' : '이야기 목록'}</h2> : (
          <h2 className={s.who}>
            <button type="button" id="chat-ai" title="다른 AI나 모델로 바꿔요" onClick={() => setView('ai')}><span>{name}</span><small>{shown}</small><Icon name="chevron" size={14} /></button>
          </h2>
        )}
        {view ? <button type="button" className={clsx(s.linkBtn, s.first)} onClick={() => setView(view === 'list' || view === 'ai' ? '' : 'list')}>{view === 'list' || view === 'ai' ? '지금 이야기로' : '목록으로'}</button> : (
          <>
            {turns.length > 0 && !busy && <button type="button" className={s.linkBtn} onClick={clear}>새로 이야기하기</button>}
            {others.length > 0 && <button type="button" id="chat-list" className={s.linkBtn} onClick={() => setView('list')}>목록{others.some((t) => t.fresh) && <i className={s.dot} aria-label="새 답이 있어요" />}</button>}
          </>
        )}
        <button type="button" className={s.close} onClick={closeChat} aria-label="채팅창 닫기">✕</button>
      </header>

      <div ref={body} className={s.panelBody} aria-live="polite" aria-busy={busy} onScroll={(e) => {
        const el = e.currentTarget;
        near.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      }}>
        {view === 'ai' ? <AIPicker /> : view ? <Threads current={key} view={view} setView={setView} /> : (
          <>
            {!turns.length && (
              <>
                {linked && !linked.ok && <Trouble ai={ai} code={linked.code === 'store' ? 'other' : linked.code!} message={linked.code === 'install' ? `이 Mac에서 ${ai === 'claude' ? 'Claude Code를' : josa(name, ['을', '를'])} 찾지 못했어요.` : linked.code === 'store' ? '저장해 둔 키를 읽지 못했어요. 앱을 껐다 켜 주세요.' : `${josa(name, ['을', '를'])} 연결하면 바로 이야기할 수 있어요.`} />}
                <p className={s.hint}>{p.hint}</p>
                <ul className={s.starters}>
                  {p.starters.map((x) => <li key={x}><button type="button" onClick={() => send(x)}>{x}</button></li>)}
                </ul>
              </>
            )}
            {/* 본문에 표시한 제안은 그 답 바로 아래에 둡니다. */}
            {turns.map((t) => (
              <Fragment key={t.id}>
                <TurnView t={t} p={p} last={t === latest} />
                {p.editor && t === marked && <Suggestions editor={p.editor} />}
              </Fragment>
            ))}
            {p.editor && !marked && <Suggestions editor={p.editor} />}
          </>
        )}
      </div>

      {!view && (
        <form className={s.composer} onSubmit={(e) => (e.preventDefault(), send(field.ask))}>
          <div className={s.context} role="group" aria-label="함께 보여 줄 것">
            {p.chips.map((c) => (
              <button key={c.id} type="button" data-chip={c.id} aria-pressed={!field.off.includes(c.id)} title={field.off.includes(c.id) ? `${c.title} 지금은 빼 두었어요. 누르면 다시 붙여요.` : `${c.title} 누르면 빼요.`} onClick={() => toggle(c.id)}>{c.label}</button>
            ))}
            {p.picked && (
              <span className={s.pickedChip} data-chip="picked">
                <span title={p.picked}>고른 글: {p.picked.replace(/\s+/g, ' ')}</span>
                <button type="button" onClick={p.onUnpick} aria-label="고른 글 빼기">✕</button>
              </span>
            )}
          </div>
          {p.picked && (
            <div className={s.quickAsks} role="group" aria-label="고른 글로 부탁하기">
              {QUICK.map(([label, text]) => <button key={label} type="button" disabled={busy} onClick={() => send(text)}>{label}</button>)}
            </div>
          )}
          <textarea
            id="assist-ask"
            ref={input}
            rows={1}
            value={field.ask}
            placeholder={p.placeholder}
            aria-label={`${name}에게 부탁하기`}
            onChange={(e) => set({ ask: e.target.value })}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
              e.preventDefault();
              send(field.ask);
            }}
          />
          {busy ? <button type="button" className={s.ghost} onClick={stop}>멈추기</button> : <button type="submit" className={s.primary} disabled={!field.ask.trim()}>보내기</button>}
        </form>
      )}
    </aside>
  );
}
