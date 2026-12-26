'use client';

/** 고른 AI를 쓸 수 없을 때, 까닭마다 무엇을 하면 되는지 채팅 안에서 짧게 알려 줍니다. */
import { useState } from 'react';
import clsx from 'clsx';
import type { AIId, AITrouble } from '@/lib/desktop';
import { aiOf, josa } from '../lib/ai';
import s from '../write.module.css';

function help(code: AITrouble, id: AIId): { how: string; command?: string } | undefined {
  const { name, install, login } = aiOf(id);
  if (code === 'install') return { how: `터미널을 열고 아래 명령을 붙여 넣으면 설치돼요. 설치한 뒤 ${login}으로 로그인해 주세요.`, command: install };
  if (code === 'login') return login ? { how: '터미널을 열고 아래 명령으로 로그인한 뒤 다시 보내 주세요. 쓰던 이야기는 그대로 있어요.', command: login } : { how: '위의 이름을 눌러 API 키를 다시 연결해 주세요.' };
  if (code === 'key') return { how: '위의 이름을 눌러 API 키를 연결해 주세요. 쓰던 이야기는 그대로 있어요.' };
  if (code === 'model') return { how: '위의 이름을 눌러 다른 모델을 골라 주세요.' };
  if (code === 'old') return { how: `${josa(name, ['을', '를'])} 최신 버전으로 올린 뒤 다시 보내 주세요.`, command: id === 'codex' ? 'codex update' : install };
  if (code === 'limit') return { how: '한도가 풀린 뒤 다시 보내 주세요. 위의 이름을 눌러 다른 AI나 더 가벼운 모델로 바꿔도 이야기는 이어져요.' };
  if (code === 'timeout') return { how: '부탁을 나누거나, 고른 부분만 붙여서 다시 보내 보세요.' };
  if (code === 'network') return { how: '인터넷 연결을 확인하고 잠시 뒤 다시 보내 주세요.' };
}

export function Copy({ text, label = '복사하기' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={s.linkBtn} onClick={() => void navigator.clipboard.writeText(text).then(() => (setDone(true), setTimeout(() => setDone(false), 2000)))}>
      {done ? '복사했어요' : label}
    </button>
  );
}

export default function Trouble({ code, message, ai = 'claude', onRetry }: { code: AITrouble; message: string; ai?: AIId; onRetry?: () => void }) {
  const next = help(code, ai);
  return (
    <div className={clsx(s.callout, code !== 'stop' && s.bad)} data-trouble={code}>
      <p>{message}</p>
      {next && <p>{next.how}</p>}
      {next?.command && <p className={s.command}><code>{next.command}</code><Copy text={next.command} /></p>}
      {onRetry && <button type="button" onClick={onRetry}>다시 보내기</button>}
    </div>
  );
}
