'use client';
/**
 * 일기장에 처음 들어오면 잠깐 멈춰 세웁니다. 한 번 펼치면 이번 방문 동안은 다시 묻지 않습니다.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { track } from '@/scripts/analytics';
import s from './notebook.module.css';

const KEY = 'notebook-opened';

export default function NotebookGate() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!sessionStorage.getItem(KEY)) setShow(true);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = show ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [show]);
  if (!show) return null;
  const open = () => {
    sessionStorage.setItem(KEY, '1');
    track('notebook_open', { from: 'gate' });
    setShow(false);
  };
  return (
    <div className={s.gate} role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className={s.gateCard}>
        <span className={s.clip} aria-hidden="true" />
        <p className="mono faint">여기서부터는 개발 이야기가 아닙니다</p>
        <h2 id="gate-title" className="hand">
          앗, 일기장을 찾으셨네요.
        </h2>
        <p>
          불침번을 서던 밤에, 방학의 아침에, 잠들기 전에 일기장 귀퉁이와 휴대폰 메모장에 적어 둔 말들입니다. 코드는 한 줄도 없지만, 저를 조금 더 알고 싶으셨다면 잘 찾아오셨어요.
        </p>
        <p className={s.gateSmall}>읽으신 내용은 면접 질문으로는 아껴 두셔도 괜찮습니다.</p>
        <div className={s.gateActions}>
          <button type="button" className="hand" onClick={open} autoFocus>
            조용히 펼쳐 보기
          </button>
          <Link href="/posts" className="faint">
            개발 이야기로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
