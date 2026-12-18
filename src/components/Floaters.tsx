/**
 * 무중력으로 천천히 떠 있는 취향 오브제. 농구공, 노트북, 헬멧 쓴 고양이, 춤 동작, 팝콘, 표창, 기계 팔 가운데
 * 페이지 이름으로 한두 개를 골라 빈 여백에 띄웁니다. 마우스를 올리면 살짝 돌고, 움직임 줄이기 설정이면 멈춰 있습니다.
 * 특정 작품의 캐릭터, 문양, 로고는 그리지 않고 누구나 쓰는 물건으로만 취향을 보여 줍니다.
 */
import clsx from 'clsx';
import Doodle from './Doodle';
import { floatersFor } from '@/lib/cosmos';
import { vars } from '@/lib/css';
import s from './Floaters.module.css';

export default function Floaters({ seed, count, className }: { seed: string; count?: number; className?: string }) {
  const items = floatersFor(seed, count);
  return (
    <div className={clsx(s.floaters, className)} aria-hidden="true">
      {items.map((item, i) => (
        <span key={item.name} className={s.item} style={vars({ '--i': i })}>
          <Doodle
            name={item.name}
            ink="var(--graphite)"
            paper="var(--paper-raised)"
            tint={`var(--pencil-${item.tint})`}
            accent="var(--accent)"
            className={s.doodle}
          />
        </span>
      ))}
    </div>
  );
}
