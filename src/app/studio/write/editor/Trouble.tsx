'use client';

/** Claude Code 를 쓸 수 없을 때, 까닭마다 무엇을 하면 되는지 채팅 안에서 짧게 알려 줍니다. */
import { useState } from 'react';
import clsx from 'clsx';
import type { ClaudeTrouble } from '@/lib/desktop';
import s from '../write.module.css';

const HOW: Partial<Record<ClaudeTrouble, { how: string; command?: string }>> = {
  install: { how: '터미널을 열고 아래 명령을 붙여 넣으면 Claude Code가 설치돼요. 설치한 뒤 claude auth login으로 로그인해 주세요.', command: 'curl -fsSL https://claude.ai/install.sh | bash' },
  login: { how: '터미널을 열고 아래 명령으로 로그인한 뒤 다시 보내 주세요. 쓰던 이야기는 그대로 있어요.', command: 'claude auth login' },
  limit: { how: '한도가 풀린 뒤 다시 보내 주세요. 설정에서 더 가벼운 모델로 바꾸면 조금 더 쓸 수 있을 때도 있어요.' },
  timeout: { how: '부탁을 나누거나, 고른 부분만 붙여서 다시 보내 보세요.' },
  network: { how: '인터넷 연결을 확인하고 잠시 뒤 다시 보내 주세요.' },
};

export function Copy({ text, label = '복사하기' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={s.linkBtn} onClick={() => void navigator.clipboard.writeText(text).then(() => (setDone(true), setTimeout(() => setDone(false), 2000)))}>
      {done ? '복사했어요' : label}
    </button>
  );
}

export default function Trouble({ code, message, onRetry }: { code: ClaudeTrouble; message: string; onRetry?: () => void }) {
  const help = HOW[code];
  return (
    <div className={clsx(s.callout, code !== 'stop' && s.bad)} data-trouble={code}>
      <p>{message}</p>
      {help && <p>{help.how}</p>}
      {help?.command && <p className={s.command}><code>{help.command}</code><Copy text={help.command} /></p>}
      {onRetry && <button type="button" onClick={onRetry}>다시 보내기</button>}
    </div>
  );
}
