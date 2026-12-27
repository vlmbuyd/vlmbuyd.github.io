/** 모바일 서비스의 화면을 한눈에 나란히 놓고, 화면마다 무엇을 하는 곳인지 적습니다. 좁은 화면에서는 옆으로 넘겨 봅니다. */
import { vars } from '@/lib/css';
import { lineBreaks } from './Lines';
import Screen from './Screen';
import s from './PhoneScreens.module.css';

type Shot = { src: string; alt: string; title?: string; body?: string };

export default function PhoneScreens({ shots, name }: { shots: Shot[]; name: string }) {
  return (
    <ol className={s.row} style={vars({ '--count': shots.length })} tabIndex={0} aria-label={`${name} 화면`}>
      {shots.map((sh, i) => (
        <li key={sh.src}>
          <Screen src={sh.src} alt={sh.alt} frame="phone" />
          <h3 data-page-field={`shots.${i}.title`}>{sh.title}</h3>
          <p data-page-field={`shots.${i}.body`}>{lineBreaks(sh.body ?? '')}</p>
        </li>
      ))}
    </ol>
  );
}
