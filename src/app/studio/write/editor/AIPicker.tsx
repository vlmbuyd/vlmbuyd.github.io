'use client';

/** 글을 맡길 AI와 모델 고르기 (앱 전용). 채팅창과 설정이 같은 화면을 씁니다. */
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { CLAUDE_MODELS, currentAI, type AIModel } from '@/lib/desktop';
import { AIS, chooseAI, josa, useAI, useAIState, useModel, type AI } from '../lib/ai';
import { calm } from '../lib/leave';
import Choice from './Choice';
import { Copy } from './Trouble';
import s from '../write.module.css';

const SAY = { install: '설치 필요', login: '로그인 필요', key: '연결 전', store: '확인 필요' } as const;
const plain = (e: unknown) => (e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '') : '연결하지 못했어요.');

function Models({ ai }: { ai: AI }) {
  const model = useModel();
  const [list, setList] = useState<AIModel[]>();
  const [trouble, setTrouble] = useState('');
  useEffect(() => {
    if (ai.id === 'claude') return setList([...CLAUDE_MODELS]);
    let on = true;
    window.studio.ai.models(ai.id).then(({ models, first }) => {
      if (!on) return;
      // 계정으로 쓰는 프로그램은 모델을 비워 두면 권하는 모델을 씁니다.
      setList(ai.keys || ai.id === 'custom' ? models : [{ value: '', label: '권하는 모델 (자동)' }, ...models]);
      if (!currentAI().model && first && currentAI().id === ai.id) chooseAI(ai.id, first);
    }, (e) => on && setTrouble(plain(e)));
    return () => {
      on = false;
    };
  }, [ai]);
  if (trouble) return <p className={clsx(s.hint, s.badText)}>{trouble}</p>;
  if (!list) return <p className={s.hint}>모델을 불러오는 중</p>;
  const options = list.some((m) => m.value === model) ? list : [{ value: model, label: model || '모델을 골라 주세요' }, ...list];
  return <Choice id={`ai-model-${ai.id}`} label="모델" size="md" value={model} options={options} onChange={(v) => chooseAI(ai.id, v)} />;
}

/** 키를 붙여 넣는 칸. 확인된 키만 키체인에 저장합니다. */
function KeyForm({ ai, onDone }: { ai: AI; onDone: () => void }) {
  const [key, setKey] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const own = ai.id === 'custom';
  return (
    <form
      className={s.aiForm}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setNote('');
        const r = await window.studio.ai.key(ai.id, key, url).catch((x) => ({ error: plain(x) }));
        setBusy(false);
        if ('error' in r) return setNote(r.error);
        setKey('');
        chooseAI(ai.id, r.first);
        window.dispatchEvent(new Event('desktop:ai-changed'));
        onDone();
      }}
    >
      {own && <input id="ai-url" aria-label="AI 주소" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://openrouter.ai/api/v1" spellCheck={false} />}
      <input id={`ai-key-${ai.id}`} aria-label={`${ai.name} API 키`} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={own ? 'API 키 (필요할 때만)' : 'API 키 붙여 넣기'} />
      <div className={s.row}>
        <button type="submit" disabled={busy || !(own ? url.trim() : key.trim())}>{busy ? '확인하는 중' : '연결'}</button>
        {ai.keys && <a href={ai.keys} target="_blank" rel="noreferrer">키 만들기</a>}
      </div>
      {own && <p className={s.hint}>OpenRouter, Mistral, DeepSeek 같은 곳이나 이 Mac에서 도는 Ollama(http://localhost:11434/v1)를 이을 수 있어요.</p>}
      <p className={s.hint}>키는 이 Mac의 키체인에만 저장하고, 요금은 그 키의 계정으로 청구돼요.</p>
      {note && <p className={clsx(s.hint, s.badText)} role="alert">{note}</p>}
    </form>
  );
}

function One({ ai, on, open, toggle }: { ai: AI; on: boolean; open: boolean; toggle: (v: boolean) => void }) {
  const [state, look] = useAIState(ai.id);
  const more = useRef<HTMLDivElement>(null);
  // 아래쪽 칸을 펼치면 작은 창 밖에 가려지지 않게 보이는 자리로 옮깁니다.
  useEffect(() => {
    if (open) more.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }, [open]);
  const command = state?.code === 'install' ? ai.install : state?.code === 'login' ? ai.login : '';
  const hosted = !!ai.keys || ai.id === 'custom';
  return (
    <li data-ai={ai.id} data-on={on || undefined}>
      <button type="button" role="radio" aria-checked={on} onClick={() => (state?.ok ? (chooseAI(ai.id), toggle(false)) : toggle(!open))}>
        <i aria-hidden="true" />
        <span><b>{ai.name}</b><small>{ai.by}</small></span>
        <em className={clsx(state?.ok && s.goodText)}>{!state ? '확인 중' : state.ok ? '연결됨' : SAY[state.code ?? 'store']}</em>
      </button>
      {on && state?.ok && (
        <div className={s.aiMore}>
          <Models key={ai.id + (state.url ?? '')} ai={ai} />
          {hosted && <button type="button" className={s.linkBtn} onClick={async () => {
            if (!confirm(`${ai.name} 연결을 끊을까요? 키체인에 저장한 키도 지워요.`)) return;
            await window.studio.ai.key(ai.id, null).catch(() => {});
            chooseAI('claude');
            window.dispatchEvent(new Event('desktop:ai-changed'));
          }}>연결 끊기</button>}
        </div>
      )}
      {open && state && !state.ok && (
        <div ref={more} className={s.aiMore}>
          {command && (
            <>
              <p className={s.hint}>터미널을 열고 아래 명령을 붙여 넣어 주세요. {state.code === 'install' ? `그다음 ${josa(ai.name, ['을', '를'])} 열어 로그인하면 돼요.` : '로그인하고 돌아오면 바로 이어져요.'}</p>
              <p className={s.command}><code>{command}</code><Copy text={command} /></p>
              <button type="button" className={s.linkBtn} onClick={look}>다시 확인</button>
            </>
          )}
          {hosted && <KeyForm ai={ai} onDone={() => toggle(false)} />}
        </div>
      )}
    </li>
  );
}

export default function AIPicker() {
  const id = useAI();
  const [open, setOpen] = useState('');
  return (
    <ul className={s.ais} role="radiogroup" aria-label="글을 맡길 AI">
      {AIS.map((ai) => <One key={ai.id} ai={ai} on={ai.id === id} open={open === ai.id} toggle={(v) => setOpen(v ? ai.id : '')} />)}
    </ul>
  );
}
