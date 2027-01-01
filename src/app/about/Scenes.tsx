/**
 * '저는 이런 사람입니다' 사이사이에 놓는 그림. 첫 화면의 나와 고양이(Pair.tsx)를 그대로 데려와 같은 연필 선으로 그립니다.
 * 움직임은 scenes.module.css 에 있습니다.
 */
import { vars } from '@/lib/css';
import { Cat, Me } from '@/components/oneline/Pair';
import s from './scenes.module.css';

/** 머리 둘레를 도는 일 네 가지. 색연필 색과 그림입니다. */
const WORK = [
  { name: '기획', tint: 'ochre', d: 'M12 8L46 6L48 50L14 52Z', line: 'M21 18L39 17M21 27L40 26M22 36L33 35' },
  { name: '디자인', tint: 'rose', d: 'M16 50L13 38L40 7L50 16L24 47Z', line: 'M13 38L24 47M34 14L44 23' },
  { name: '개발', tint: 'blue', d: 'M5 12L55 10L56 48L6 50Z', line: 'M19 24L12 31L19 38M41 23L48 30L41 37M33 20L27 41' },
  { name: 'QA', tint: 'sage', d: 'M10 10L48 8L50 48L12 50Z', line: 'M19 29L28 38L43 18' },
] as const;

/** 하루 종일 제품 생각을 하는 나. 기획, 디자인, 개발, QA 가 머리 둘레를 돕니다. */
export function Thinking() {
  return (
    <div className={s.thinking} role="img" aria-label="언덕에 앉은 내 머리 둘레를 기획, 디자인, 개발, QA 가 돌고 있는 그림">
      <svg className={s.sheet} viewBox="-240 -290 480 330" aria-hidden="true">
        <path className={s.ring} filter="url(#pencil)" d="M-205 -160C-205 -212 -96 -252 2 -250C110 -249 206 -212 205 -158C204 -106 104 -70 0 -70C-104 -70 -205 -106 -205 -160Z" />
        <g filter="url(#pencil)">
          <path d="M-236 30C-160 26 -90 4 0 3S160 24 238 30" />
          <path className={s.thin} d="M-182 22l-5 -12M-174 20l3 -13M184 23l6 -12M193 25l-1 -13" />
        </g>
        <g transform="translate(0 -4)">
          <Me />
        </g>
      </svg>
      <div className={s.orbit} aria-hidden="true">
        <div className={s.turn}>
          {WORK.map(({ name, tint, d, line }, i) => (
            <span key={name} className={s.item} style={vars({ '--x': Math.cos(((i + 0.5) * Math.PI) / 2).toFixed(4), '--y': Math.sin(((i + 0.5) * Math.PI) / 2).toFixed(4), '--tint': `var(--pencil-${tint})`, '--i': i })}>
              <span className={s.level}>
                <svg viewBox="0 0 60 58">
                  <g filter="url(#pencil)">
                    <path className={s.tinted} d={d} />
                    <path d={line} />
                  </g>
                </svg>
                {name}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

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
