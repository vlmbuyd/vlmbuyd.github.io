/**
 * '저는 이런 사람입니다' 사이사이에 놓는 그림. 고양이(oneline/Pair.tsx)를 데려와 같은 연필 선으로 그립니다.
 * 움직임은 scenes.module.css 에 있습니다.
 */
import { Cat } from '@/components/oneline/Pair';
import s from './scenes.module.css';

/** 패널을 반대쪽으로 옮겨도 패널 속 코드는 그대로입니다. 고양이는 창 위에서 꼬리만 흔듭니다. */
export function Moving() {
  return (
    <svg className={s.sheet} viewBox="0 0 480 356" role="img" aria-label="화면 속 패널이 오른쪽에서 왼쪽으로 자리를 옮기지만 패널 속 코드는 그대로인 그림">
      <g filter="url(#pencil)">
        <path className={s.page} d="M18 84L462 80L466 340L22 344Z" />
        <path d="M19 112L463 108" />
        <path className={s.thin} d="M34 98A4 4 0 1 0 42 98A4 4 0 1 0 34 98M50 98A4 4 0 1 0 58 98A4 4 0 1 0 50 98M66 97A4 4 0 1 0 74 97A4 4 0 1 0 66 97" />
      </g>
      <g className={s.body}>
        <g filter="url(#pencil)">
          <path d="M44 144L176 142" />
          <path className={s.thin} d="M44 172L252 170M44 194L236 193M44 216L246 214M44 260L252 258M44 282L190 281" />
        </g>
      </g>
      <g className={s.panel}>
        <g filter="url(#pencil)">
          <path className={s.lifted} d="M288 130L444 128L446 322L290 324Z" />
          <path className={s.code} d="M308 158L350 157M322 180L398 179M322 202L376 201M336 224L420 222M322 246L388 245M308 268L340 267M308 294L330 294" />
        </g>
      </g>
      <g transform="translate(392 82) scale(.78)">
        <Cat />
      </g>
    </svg>
  );
}
