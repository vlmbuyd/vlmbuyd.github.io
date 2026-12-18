/**
 * 빈 여백에 무중력으로 천천히 떠 있는 오브제. 글 목록에는 노트북에서 떠오른 헬멧 쓴 고양이를 한 장면으로,
 * 글 안에는 분류에 맞는 노트북이나 회고 공책 하나를 둡니다. 마우스를 올리면 살짝 기울고, 움직임 줄이기 설정이면 멈춰 있습니다.
 * 본문과 겹치지 않도록 여백이 모자란 화면에서는 띄우지 않습니다.
 */
import clsx from 'clsx';
import Doodle from './Doodle';
import { COSMOS } from '@ds/tokens';
import { FLOAT_SCENES, type FloatScene } from '@/lib/cosmos';
import { vars } from '@/lib/css';
import s from './Floaters.module.css';

export default function Floaters({ scene, className }: { scene: FloatScene; className?: string }) {
  const items = FLOAT_SCENES[scene].slice(0, COSMOS.floatMax);
  const width = Math.max(...items.map((it) => it.x + it.width));
  const height = Math.max(...items.map((it) => it.y + it.width));
  return (
    <div className={clsx(s.floaters, className)} style={vars({ '--w': `${width}px`, '--h': `${height}px` })} aria-hidden="true">
      {items.map((item, i) => (
        <span key={item.name} className={s.item} style={vars({ '--i': i, '--x': `${item.x}px`, '--y': `${item.y}px`, '--size': `${item.width}px` })}>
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
