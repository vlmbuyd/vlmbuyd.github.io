'use client';
/**
 * 주소를 복사하는 단추. 누르면 주소가 복사되고, 복사 아이콘이 잠깐 체크로 바뀌며 쪽지(Toast)로 알립니다.
 * 주소를 화면에 그대로 적어 두어 스크립트가 없어도 읽고 옮길 수 있습니다.
 */
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { copyText } from '@/lib/copyText';
import { toast } from './Toast';
import CopyMark from './CopyMark';

type Props = { url: string; /** 무엇의 주소인지. 예: 블로그 */ name: string; className?: string; children?: React.ReactNode };

export default function CopyLink({ url, name, className, children }: Props) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1800);
    return () => clearTimeout(t);
  }, [done]);
  const onClick = async () => {
    const ok = await copyText(url);
    setDone(ok);
    toast(ok ? `${name} 주소를 복사했습니다.` : '복사하지 못했습니다. 아래 주소를 직접 옮겨 주세요.', url);
  };
  return (
    <button type="button" className={clsx(className)} onClick={onClick} aria-label={`${name} 주소 복사 (${url})`} title={`${name} 주소 복사`} data-ph="copy_link">
      {children}
      <span>{url.replace(/^https?:\/\//, '')}</span>
      <CopyMark done={done} />
    </button>
  );
}
