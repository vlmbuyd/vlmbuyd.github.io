/**
 * 글 서랍 낙서. 열린 서랍에 묶음마다 정한 색연필 색의 카드가 꽂혀 있습니다.
 * 글 서랍 안의 표지, 책등과 같은 색이라 어디로 이어지는 문인지 색으로도 알 수 있습니다.
 * 부모(.drawer-link)에 손을 올리면 카드가 차례로 솟고 서랍 앞판이 살짝 앞으로 나옵니다.
 */
import { ARTICLE_TOPICS, JOURNAL_TOPICS } from '@/data/site';
import { vars } from '@/lib/css';
import s from './PostsMore.module.css';

/** 카드가 꽂힌 자리 [왼쪽, 위, 기울기]. 손으로 꽂은 듯 높이와 기울기를 조금씩 달리합니다. */
const SLOTS = [
  [32, 24, -7],
  [66, 13, -2.5],
  [102, 20, 3],
  [136, 9, -3.5],
  [168, 22, 7],
];

export default function DrawerArt() {
  const topics = [...ARTICLE_TOPICS, ...JOURNAL_TOPICS];
  return (
    <svg className={s.drawer} viewBox="0 0 240 150" aria-hidden="true">
      <g filter="url(#pencil-mark)" strokeLinecap="round" strokeLinejoin="round">
        <path className={s.drawerInside} d="M12 80C18 72 25 64 31 57C90 55 150 56 209 55C216 62 223 70 229 77Z" />
        {topics.map((topic, i) => {
          const [x, y, tilt] = SLOTS[i % SLOTS.length];
          return (
            <g key={topic.key} transform={`translate(${x} ${y}) rotate(${tilt} 21 60)`}>
              <g className={s.drawerCard} style={vars({ '--i': i, '--card': `var(--pencil-${topic.color})` })}>
                <path className={s.drawerPaper} d="M2 3C14 1 28 2 41 2C42 28 42 56 41 84L1 84C1 56 1 28 2 3Z" />
                <path className={s.drawerLines} d="M9 14C16 13 24 14 33 13M9 23C14 22 20 23 25 22" />
              </g>
            </g>
          );
        })}
        <g className={s.drawerFront}>
          <path d="M10 81C80 78 160 79 230 77C229 100 227 122 225 142C156 145 86 145 16 144C13 122 11 102 10 81Z" />
          <path className={s.drawerPlate} d="M82 92C106 90 132 91 158 91C159 100 159 109 158 118C132 119 108 119 83 119C82 110 81 101 82 92Z" />
          <circle className={s.drawerKnob} cx="120" cy="130" r="4.6" />
        </g>
      </g>
      <text className={s.drawerName} x="120" y="113" textAnchor="middle">
        글 서랍
      </text>
    </svg>
  );
}
