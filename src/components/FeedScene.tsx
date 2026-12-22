/**
 * 글 목록 중간에 비워 둔 한 칸. 옆 카드에 등을 기대고 책을 읽는 사람(Reader) 위로 밤하늘 하나가 떠 있습니다.
 * 하늘은 셋(달, 고리 행성, 은하수) 가운데 하나이고 목록마다 다릅니다(look). 분화구의 그늘, 고리의 얼음 알갱이, 은하수의 별을
 * 점 하나하나로 찍은 그림이라 가까이 봐도 결이 살아 있습니다. 그림은 scripts/feed-sky.py 로 만들어 public/cosmos/feed 에 둡니다.
 * 언제 어디에 놓는지는 src/lib/feedRhythm.ts 가 정합니다.
 */
import { vars } from '@/lib/css';
import Reader from './Reader';
import s from './FeedScene.module.css';

const SKIES = [s.moon, s.planet, s.galaxy];

/** 멀리 있는 별. 씨앗이 정해져 있어 언제나 같은 자리에 찍힙니다. */
const STARS = (() => {
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 46 }, () => ({ x: 6 + rnd() * 288, y: 6 + rnd() * 210, r: 0.35 + rnd() ** 4 * 1.1, o: 0.25 + rnd() * 0.6 })).filter(({ x, y }) => x > 150 || y < 150);
})();
/** 십자로 빛이 번지는 별 셋. 번갈아 반짝입니다. */
const GLINTS: [number, number, number][] = [
  [58, 66, 8],
  [252, 204, 6],
  [112, 24, 5],
];
const glint = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r * 0.72} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r * 0.72} ${y}Q${x} ${y} ${x} ${y - r}Z`;

export default function FeedScene({ look }: { look: number }) {
  return (
    <span className={s.scene}>
      <svg className={s.stars} viewBox="0 0 300 328" preserveAspectRatio="xMidYMin slice">
        {STARS.map((o, i) => (
          <circle key={i} cx={o.x.toFixed(1)} cy={o.y.toFixed(1)} r={o.r.toFixed(2)} opacity={o.o.toFixed(2)} />
        ))}
        {GLINTS.map(([x, y, r], i) => (
          <path key={x} className={s.glint} style={vars({ '--k': i })} d={glint(x, y, r)} />
        ))}
      </svg>
      <span className={SKIES[look % SKIES.length]}>
        <span />
      </span>
      <Reader className={s.reader} />
    </span>
  );
}
