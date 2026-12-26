'use client';

/** 다른 AI 프로그램에서 6log의 글을 읽고 새 초안을 남기게 잇는 방법 (앱 전용) */
import { useEffect, useState } from 'react';
import Choice from './Choice';
import { Copy } from './Trouble';
import s from '../write.module.css';

const PROGRAMS = [
  { value: 'claude', label: 'Claude Code' },
  { value: 'codex', label: 'Codex' },
  { value: 'grok', label: 'Grok' },
  { value: 'json', label: 'Claude 앱, Gemini, Cursor 등' },
] as const;
type Program = (typeof PROGRAMS)[number]['value'];

export default function Connect() {
  const [setup, setSetup] = useState<Record<Program, string>>();
  const [to, setTo] = useState<Program>('claude');
  useEffect(() => void window.studio.mcp.setup().then(setSetup).catch(() => {}), []);
  return (
    <section className={s.group}>
      <h3>다른 AI에서 6log 쓰기</h3>
      <p className={s.hint}>쓰던 AI 프로그램에 한 번 등록해 두면(MCP), 거기서 보관함의 글을 찾아 읽고 새 초안을 6log로 보낼 수 있어요. 있는 글을 고치거나 지우거나 올리지는 못해요.</p>
      <div className={s.field}>
        <span>프로그램</span>
        <Choice id="mcp-program" label="프로그램" size="md" value={to} options={[...PROGRAMS]} onChange={setTo} />
      </div>
      {setup && (
        <>
          <p className={s.hint}>{to === 'json' ? '그 프로그램의 MCP 설정 파일에 아래 내용을 더하고, 프로그램을 껐다 켜 주세요.' : '터미널에 아래 명령을 한 번 붙여 넣어 주세요.'}</p>
          <p className={s.command} id="mcp-setup"><code>{setup[to]}</code><Copy text={setup[to]} /></p>
        </>
      )}
      <p className={s.hint}>등록한 AI는 보관함에 있는 글을 모두 읽을 수 있어요. 이 Mac 안에서 도는 프로그램만 이을 수 있고, 웹이나 휴대폰에서만 쓰는 AI는 닿지 못해요.</p>
    </section>
  );
}
