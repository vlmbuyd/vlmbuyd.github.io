/**
 * 서재 네 칸이 함께 쓰는 머리. 들어서자마자 책과 글이 보이도록 높이를 아낍니다.
 * 제목은 칸마다 한 낱말만 바꾸고(Things, Books, Scenes, Days), 오른쪽에는 그 칸의 그림을 둡니다.
 * 긴 머리말은 여기에 펼쳐 두지 않고 칸마다 다른 방법으로 꺼내 봅니다.
 * 서평은 끈을 당기고(IntroDrop), 감상평은 관람권을 뜯고, 생각들은 접어 둔 쪽지를 폅니다(IntroPeek).
 */
import clsx from 'clsx';
import type { ReactNode } from 'react';
import s from './head.module.css';

export default function ShelfHead({ what, children, art, className }: { what: string; children: ReactNode; art?: ReactNode; className?: string }) {
  return (
    <header className={clsx(s.head, className)}>
      <div className={s.words}>
        <h1>{what} I&apos;ve kept.</h1>
        {children}
      </div>
      {art && <div className={s.art}>{art}</div>}
    </header>
  );
}
