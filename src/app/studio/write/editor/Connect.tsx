'use client';

/** 다른 AI 프로그램에서 6log의 글을 읽고 고치게 잇기 (앱 전용) */
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import type { MCPProgram } from '@/lib/desktop';
import Choice from './Choice';
import { Copy } from './Trouble';
import s from '../write.module.css';

const PROGRAMS: { id: MCPProgram; name: string; by: string; again: string }[] = [
  { id: 'desktop', name: 'Claude 앱', by: '이 Mac에 설치한 Claude', again: 'Claude 앱을 완전히 종료했다가(⌘Q) 다시 켜면 이어져요.' },
  { id: 'codex', name: 'ChatGPT 앱', by: 'Codex도 함께 이어져요', again: 'ChatGPT 앱이나 Codex를 완전히 종료했다가(⌘Q) 다시 켜면 이어져요.' },
  { id: 'claude', name: 'Claude Code', by: '터미널에서 쓰는 Claude', again: '새로 여는 Claude Code부터 이어져요.' },
];
const OTHERS = [
  { value: 'json', label: 'Gemini, Cursor 등' },
  { value: 'grok', label: 'Grok' },
  { value: 'codex', label: 'Codex 명령' },
  { value: 'claude', label: 'Claude Code 명령' },
] as const;
type Other = (typeof OTHERS)[number]['value'];
type State = Awaited<ReturnType<typeof window.studio.mcp.state>>;

export default function Connect() {
  const [state, setState] = useState<State>();
  const [busy, setBusy] = useState<MCPProgram>();
  const [note, setNote] = useState<{ id: MCPProgram; text: string; bad?: boolean }>();
  const [setup, setSetup] = useState<Record<Other, string>>();
  const [to, setTo] = useState<Other>('json');
  useEffect(() => {
    void window.studio.mcp.setup().then(setSetup).catch(() => {});
    void window.studio.mcp.state().then(setState).catch(() => {});
  }, []);

  async function connect({ id, again }: (typeof PROGRAMS)[number]) {
    setBusy(id);
    const { error } = await window.studio.mcp.connect(id).catch(() => ({ error: '연결하지 못했어요. 한 번 더 눌러 주세요.' }));
    setNote({ id, text: error ?? again, bad: !!error });
    setState(await window.studio.mcp.state().catch(() => state));
    setBusy(undefined);
  }

  return (
    <section className={s.group}>
      <h3>다른 AI에서 6log 쓰기</h3>
      <p className={s.hint}>한 번 연결해 두면 쓰던 AI에게 말로 부탁해 6log의 글을 찾고, 고치고, 새로 쓸 수 있어요. AI가 화면을 조작하지 않으니 고치는 동안에도 글을 그대로 볼 수 있어요.</p>
      <ul className={s.programs}>
        {PROGRAMS.map((p) => {
          const now = state?.[p.id];
          return (
            <li key={p.id} data-program={p.id}>
              <span><b>{p.name}</b><small>{p.by}</small></span>
              {now?.linked ? <em className={s.goodText}>연결됨</em> : now && !now.found ? <em>설치되어 있지 않음</em> : <button type="button" disabled={!now || !!busy} onClick={() => void connect(p)}>{busy === p.id ? '연결하는 중' : '연결'}</button>}
              {note?.id === p.id && <p className={clsx(s.hint, note.bad && s.badText)} role={note.bad ? 'alert' : 'status'}>{note.text}</p>}
            </li>
          );
        })}
      </ul>
      <p className={s.hint}>글을 연 채로 "지금 6log에서 보고 있는 글의 첫 문단을 다듬어 줘"처럼 부탁하면 돼요. 고친 곳은 바로 글에 나타나고, ⌘Z나 "방금 고친 것 되돌려 줘"로 되돌려요. 글을 지우거나 발행하지는 못해요.</p>
      <div className={s.field}>
        <span>다른 프로그램</span>
        <Choice id="mcp-program" label="다른 프로그램" size="md" value={to} options={[...OTHERS]} onChange={setTo} />
      </div>
      {setup && (
        <>
          <p className={s.hint}>{to === 'json' ? '그 프로그램의 MCP 설정 파일에 아래 내용을 더하고, 프로그램을 껐다 켜 주세요.' : '터미널에 아래 명령을 한 번 붙여 넣어 주세요.'}</p>
          <p className={s.command} id="mcp-setup"><code>{setup[to]}</code><Copy text={setup[to]} /></p>
        </>
      )}
      <p className={s.hint}>연결한 AI는 6log의 글을 모두 읽을 수 있어요. 이 Mac 안에서 도는 프로그램만 이을 수 있고, 웹이나 휴대폰에서만 쓰는 AI는 닿지 못해요.</p>
    </section>
  );
}
