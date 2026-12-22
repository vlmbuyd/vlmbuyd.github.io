/**
 * 서평 머리말 곁의 시지프스. 긴 비탈 위에서 튜닉을 입은 작은 사람이 둥근 돌을 어깨로 밀고 있습니다.
 * 평소에는 가만히 있고, 마우스를 올리면 영차, 영차, 영차 세 번에 나눠 돌을 조금씩 밀어 올렸다가 슬쩍 미끄러져 다시 시작합니다.
 * 비탈은 (6,141) 에서 (172,42) 로 오르고, 사람과 돌은 비탈 위 한 점(ORIGIN)을 기준으로 그립니다.
 */
import { vars } from '@/lib/css';
import s from './SisyphusArt.module.css';

const ORIGIN = 'translate(55.7 111.1)';

export default function SisyphusArt() {
  return (
    <span className={s.art}>
      <svg viewBox="0 0 200 150" className={s.svg}>
        <g className={s.ink} filter="url(#pencil)">
          <path className="draw" pathLength={1} d="M6 141L172 42Q182 36 190 46L197 58" />
          <path className="draw" pathLength={1} d="M30 136l-5 5M74 110l-5 5M150 64l-5 5M181 51l-3 6" style={vars({ '--i': 1 })} />
        </g>
        <g transform={ORIGIN}>
          <g className={s.climber}>
            {/* 돌: 옅게 칠하고 금과 결 몇 줄을 넣어, 굴러갈 때 도는 게 보이게 합니다. */}
            <g className={s.rock}>
              <circle className={`${s.rockFill} fill-in`} cx="30.8" cy="-34.8" r="14" />
              <g className={s.ink} filter="url(#pencil)">
                <circle className="draw" pathLength={1} cx="30.8" cy="-34.8" r="14" style={vars({ '--i': 2 })} />
                <path className="draw" pathLength={1} d="M24 -43q4 3 2 8M33 -27q4-1 6 2M36 -42l3 1" style={vars({ '--i': 3 })} />
              </g>
            </g>
            {/* 사람: 몸을 45도쯤 숙여 어깨와 두 팔로 돌을 받치고, 뒷다리를 쭉 뻗어 비탈을 밟습니다. 얼굴은 그리지 않습니다. */}
            <g className={s.body}>
              <g className={s.limb} filter="url(#pencil)">
                <path className="draw" pathLength={1} d="M-4 -15L-10.5 -2.5L-17 10.2l-4 1.4" style={vars({ '--i': 3 })} />
                <path className="draw" pathLength={1} d="M-1 -14L6 -8L1 -0.6l-3.5 1.6" style={vars({ '--i': 3 })} />
                <path className="draw" pathLength={1} d="M5 -28L18.5 -30.5" style={vars({ '--i': 4 })} />
              </g>
              <path className={`${s.tunic} fill-in`} d="M2 -32Q8 -31 11 -25L5 -13Q-1 -9 -8 -12L-7 -19Q-4 -28 2 -32Z" />
              <g className={s.ink} filter="url(#pencil)">
                <path className="draw" pathLength={1} d="M2 -32Q8 -31 11 -25L5 -13Q-1 -9 -8 -12L-7 -19Q-4 -28 2 -32Z" style={vars({ '--i': 4 })} />
                <path className="draw" pathLength={1} d="M-7 -15.5Q-1 -15 4.5 -17" style={vars({ '--i': 5 })} />
              </g>
              <g className={s.limb} filter="url(#pencil)">
                <path className="draw" pathLength={1} d="M8 -26L19.5 -25" style={vars({ '--i': 5 })} />
              </g>
              <circle className={`${s.head} fill-in`} cx="11.5" cy="-33.5" r="5" />
              <g className={s.ink} filter="url(#pencil)">
                <circle className="draw" pathLength={1} cx="11.5" cy="-33.5" r="5" style={vars({ '--i': 6 })} />
              </g>
            </g>
            {/* 힘줄 때만 머리 뒤로 짧게 튀는 숨 표시 */}
            <g className={s.puff} filter="url(#pencil)">
              <path d="M3 -40l-5-3M1 -35h-6" />
            </g>
          </g>
        </g>
      </svg>
    </span>
  );
}
