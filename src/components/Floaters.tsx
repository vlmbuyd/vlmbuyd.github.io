/**
 * 빈 여백에 두는 무중력 한 장면. 글 목록 옆에는 뒤에서 본 노트북과, 점선 끈으로 그 노트북에 이어진 채 둥실 떠오른 헬멧 쓴 고양이를 둡니다.
 * 둘은 서로 다른 박자로 떠다니고, 끈은 천천히 흘러가며, 작은 별 세 개가 번갈아 반짝입니다.
 * 마우스를 올리면 그 오브제가 살짝 기울고 진해집니다. 움직임 줄이기 설정이면 멈춰 있고, 여백이 모자란 화면에서는 띄우지 않습니다.
 */
import clsx from 'clsx';
import Doodle from './Doodle';
import { FLOAT_SCENES, type FloatScene } from '@/lib/cosmos';
import { vars } from '@/lib/css';
import s from './Floaters.module.css';

export default function Floaters({ scene, className }: { scene: FloatScene; className?: string }) {
  const def = FLOAT_SCENES[scene];
  return (
    <div className={clsx(s.floaters, className)} style={vars({ '--w': `${def.width}px`, '--h': `${def.height}px` })} aria-hidden="true">
      <svg className={s.sky} viewBox={`0 0 ${def.width} ${def.height}`}>
        {def.tether && <path d={def.tether} className={s.tether} />}
        {def.stars?.map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 5} L${x} ${y + 5} M${x - 5} ${y} L${x + 5} ${y}`} className={s.star} style={vars({ '--i': i })} />
        ))}
      </svg>
      {def.items.map((item, i) => (
        <span
          key={item.name}
          className={s.item}
          style={vars({
            '--i': i,
            '--x': `${item.x}px`,
            '--y': `${item.y}px`,
            '--size': `${item.width}px`,
            '--lift': `${item.lift ?? 8}px`,
            '--tilt': `${item.tilt ?? 0}deg`,
          })}
        >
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
