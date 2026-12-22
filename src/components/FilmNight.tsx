'use client';
/**
 * 서재 감상평에서 뒤돌아 앉아 영화를 보는 작은 사람(Sitter 와 같은 사람).
 * 스크린에는 오래 사랑받은 영화의 한 장면을 떠올리게 하는 낙서 일곱 컷이 돌아갑니다. 포스터나 화면을 베끼지 않고 구도만 빌려 새로 그렸습니다.
 * 달 앞을 나는 자전거, 물 밑에서 솟는 상어, 뱃머리에서 팔 벌린 두 사람, 빛의 문 앞에 모인 영웅들,
 * 비 오는 가로등에 매달린 사람, 고층 빌딩에 매달린 큰 고릴라, 검은 구멍 곁을 도는 우주선.
 * 가만히 두어도 장면마다 움직이고, 한 컷이 끝나면 저절로 다음 컷으로 넘어갑니다. 누르면 바로 넘어갑니다.
 * 컷 길이는 FilmNight.module.css 의 reel 애니메이션 한 곳에서 바꿉니다. 화면에 보이지 않으면 함께 멈춥니다.
 */
import { useId, useState, type AnimationEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import { LINE, Stroke, tones } from './sketch/PencilStroke';
import s from './FilmNight.module.css';

/** 스크린 안쪽 좌표는 왼쪽 위가 (0, 0), 오른쪽 아래가 (216, 128)입니다. */
const SCREEN = 'M2 1L215 -2L217 127L0 129Z';
const plus = (points: number[][]) => points.map(([x, y]) => `M${x - 4} ${y}h8M${x} ${y - 4}v8`).join('');

const CUTS: { name: string; scene: ReactNode }[] = [
  {
    name: '달 앞을 나는 자전거',
    scene: (
      <>
        <path className={tones.lavender} d={SCREEN} opacity="0.6" />
        <Stroke d="M168 54A40 40 0 1 1 88 54A40 40 0 1 1 168 54Z" w={0.6} fill="ochre" />
        <path d="M106 40q7 -5 13 0M136 70q8 -6 15 0M112 72q4 -3 8 0" strokeWidth={LINE * 0.4} opacity="0.5" />
        <path d={plus([[28, 26], [62, 52], [194, 30], [188, 78]])} strokeWidth={LINE * 0.4} opacity="0.8" />
        <g className={s.fly}>
          <g className={s.dark} transform="rotate(-14)">
            <path d="M-6 1A8 8 0 1 1 -22 1A8 8 0 1 1 -6 1ZM22 1A8 8 0 1 1 6 1A8 8 0 1 1 22 1Z" strokeWidth="3" />
            <path d="M-14 1L-5 -13L10 -14L14 1M-5 -13L0 1L10 -14M10 -14L9 -20L14 -21" strokeWidth="2.8" />
            <path d="M-5 -15L2 -30" strokeWidth="8" />
            <path d="M1 -27L11 -20M-4 -14L5 -8L1 2" strokeWidth="3.6" />
            <path className={s.shade} d="M9 -36A5.5 5.5 0 1 1 -2 -36A5.5 5.5 0 1 1 9 -36ZM12 -23L26 -25L24 -14L14 -13ZM23 -26A4 4 0 1 1 15 -26A4 4 0 1 1 23 -26Z" />
          </g>
        </g>
        <path className={s.shade} d="M0 129L0 108L9 90L17 106L27 94L37 112L58 108L70 92L80 110L112 114L128 106L138 90L149 109L178 111L192 94L203 109L217 102L217 128Z" />
      </>
    ),
  },
  {
    name: '뱃머리에서 팔 벌린 두 사람',
    scene: (
      <>
        <path className={tones.clay} d={SCREEN} opacity="0.7" />
        <Stroke d="M80 84A29 29 0 1 1 22 84A29 29 0 1 1 80 84Z" w={0.6} fill="ochre" />
        <path d="M96 24q14 -6 30 -1M20 32q12 -5 26 -1M160 30q12 -4 24 0" strokeWidth={LINE * 0.45} opacity="0.6" />
        <path className={tones.blue} d="M0 88L217 86L217 128L0 129Z" />
        <g className={s.wave}>
          <path d="M-24 100q8 -5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0M-16 114q8 -5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" strokeWidth={LINE * 0.45} opacity="0.75" />
        </g>
        <g className={clsx(s.dark, s.bow)}>
          <path className={s.shade} d="M94 72L218 58L218 132L134 132Z" />
          <path d="M90 60L218 45M101 70L99 59M130 67L128 56M160 63L158 52M190 60L188 49" strokeWidth="2.6" />
          <path className={s.shade} d="M94 70L103 41L114 69ZM114 36L127 35L131 67L115 69ZM108 33A5 5 0 1 1 98 33A5 5 0 1 1 108 33ZM126 25A5.5 5.5 0 1 1 115 25A5.5 5.5 0 1 1 126 25Z" />
          <path d="M103 45L80 38M106 45L118 42L138 36M107 30q5 0 8 4" strokeWidth="3.4" />
        </g>
      </>
    ),
  },
  {
    name: '비 오는 가로등에 매달린 사람',
    scene: (
      <>
        <path className={tones.blue} d={SCREEN} opacity="0.62" />
        <path d="M150 112L150 62L182 60L182 112M182 78L217 76M160 74h8M160 90h8M192 90h9M18 112L18 52L52 50L52 112M28 66h9M28 84h9" strokeWidth={LINE * 0.4} opacity="0.45" />
        <circle className={clsx(tones.ochre, s.lamp)} cx="78" cy="22" r="25" opacity="0.4" />
        <g className={s.dark}>
          <path d="M78 114L78 32M70 114L86 114M71 32L85 32" strokeWidth="4" />
        </g>
        <Stroke d="M71 31L68 14L88 14L85 31ZM68 14L78 6L88 14" w={0.6} fill="ochre" />
        <g className={clsx(s.dark, s.swing)}>
          <path d="M80 110L97 88M88 112L98 88" strokeWidth="4.5" />
          <path d="M98 88L109 63" strokeWidth="9" />
          <path d="M108 66L79 60M109 66L132 70" strokeWidth="3.8" />
          <path className={s.shade} d="M119 53A6 6 0 1 1 107 53A6 6 0 1 1 119 53ZM103 47L124 51L123 48L119 47L120 41L110 39L109 45L104 44Z" />
          <path d="M130 76L148 46" strokeWidth="2.4" />
          <path className={tones.clay} d="M126 36C136 22 162 30 170 58C163 52 157 53 154 57C152 47 146 44 139 48C139 40 133 36 126 36Z" />
          <path d="M126 36C136 22 162 30 170 58C163 52 157 53 154 57C152 47 146 44 139 48C139 40 133 36 126 36Z" strokeWidth="2.4" />
        </g>
        <path d="M0 115L217 113M40 122h22M112 122h30M176 121h18" strokeWidth={LINE * 0.5} opacity="0.7" />
        <g className={s.rain}>
          <path
            d={Array.from({ length: 40 }, (_, i) => `M${(i * 47) % 224} ${((i * 29) % 6) * 24 - 24 + ((i * 7) % 17)}l-3 11`).join('')}
            strokeWidth={LINE * 0.35}
            opacity="0.7"
          />
        </g>
      </>
    ),
  },
  {
    name: '헤엄치는 사람 밑에서 솟는 상어',
    scene: (
      <>
        <path className={tones.ochre} d={SCREEN} opacity="0.5" />
        <path className={tones.blue} d="M0 30C30 27 60 32 96 29S180 31 217 28L217 128L0 129Z" />
        <g className={s.wave}>
          <path d="M-24 30q8 -5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" strokeWidth={LINE * 0.5} />
        </g>
        <g className={s.swim}>
          <g className={s.dark}>
            <path className={s.shade} d="M97 25A5 5 0 1 1 87 25A5 5 0 1 1 97 25Z" />
            <path d="M99 29L122 31" strokeWidth="7" />
            <path d="M101 28L93 16L82 21M122 31L138 28M122 32L139 35" strokeWidth="3.6" />
          </g>
        </g>
        <g className={s.shark}>
          <path className={s.shade} d="M54 150C58 112 78 74 107 54C137 74 157 112 161 150Z" />
          <g transform="translate(0 -14)">
            <path className={tones.clay} d="M76 176C72 116 90 97 108 95C126 97 142 116 138 176Z" />
            <path
              className={s.teeth}
              d="M80 128L90 124L82 114ZM83 113L94 113L89 102ZM90 102L99 106L98 96ZM99 97L107 106L111 96ZM112 96L118 106L124 101ZM125 102L123 113L132 111ZM133 113L127 124L136 127Z"
            />
          </g>
          <path d="M84 77L90 74M125 74L131 77" strokeWidth="3.4" />
          <path d="M64 122l7 3M62 132l7 2M152 122l-7 3M154 132l-7 2" strokeWidth={LINE * 0.4} opacity="0.6" />
        </g>
        <path className={s.bubbles} d="M44 70a3 3 0 1 1 -6 0a3 3 0 1 1 6 0ZM36 92a2 2 0 1 1 -4 0a2 2 0 1 1 4 0ZM180 78a3 3 0 1 1 -6 0a3 3 0 1 1 6 0ZM190 100a2 2 0 1 1 -4 0a2 2 0 1 1 4 0Z" strokeWidth={LINE * 0.4} />
      </>
    ),
  },
  {
    name: '빛의 문 앞에 모인 영웅들',
    scene: (
      <>
        <path className={tones.lavender} d={SCREEN} opacity="0.55" />
        {[
          [34, 70, 27],
          [108, 54, 40],
          [184, 70, 27],
        ].map(([x, y, r]) => (
          <g key={x}>
            <circle className={tones.ochre} cx={x} cy={y} r={r} opacity="0.35" />
            <circle className={s.portal} cx={x} cy={y} r={r} strokeWidth="4.5" />
            <circle className={clsx(s.portal, s.sparks)} cx={x} cy={y} r={r + 5} strokeWidth="2.4" />
          </g>
        ))}
        <path className={s.shade} d="M0 129L0 113L30 110L62 113L104 109L150 113L188 110L217 113L217 128Z" />
        {/* 덩치 큰 사람 */}
        <g className={s.dark}>
          <path className={s.shade} d="M22 90C18 76 25 66 38 66C51 66 58 76 54 90L50 101L27 101ZM45 63A7 7 0 1 1 31 63A7 7 0 1 1 45 63Z" />
          <path d="M23 76L14 89L17 101M53 76L62 89L59 101" strokeWidth="8.5" />
          <path d="M32 98L30 111M45 98L47 111" strokeWidth="9" />
        </g>
        {/* 둥근 방패를 든 사람 */}
        <g className={s.dark}>
          <path className={s.shade} d="M94 71L117 71L112 92L99 92ZM111 61A5.5 5.5 0 1 1 100 61A5.5 5.5 0 1 1 111 61Z" />
          <path d="M103 91L97 111M109 91L115 111" strokeWidth="6.5" />
          <path d="M115 74L123 84L121 94M96 74L88 82" strokeWidth="5" />
          <path className={tones.clay} d="M96 84A12 12 0 1 1 72 84A12 12 0 1 1 96 84Z" />
          <path className={tones.paper} d="M92.5 84A8.5 8.5 0 1 1 75.5 84A8.5 8.5 0 1 1 92.5 84Z" />
          <path className={tones.blue} d="M89 84A5 5 0 1 1 79 84A5 5 0 1 1 89 84Z" />
          <path d="M96 84A12 12 0 1 1 72 84A12 12 0 1 1 96 84Z" strokeWidth="1.8" />
        </g>
        {/* 망치를 치켜든 사람 */}
        <g className={s.dark}>
          <path className={tones.clay} d="M138 70L152 70L160 109L134 111Z" />
          <path className={s.shade} d="M135 70L154 70L150 92L139 92ZM150 60A5.5 5.5 0 1 1 139 60A5.5 5.5 0 1 1 150 60Z" />
          <path d="M142 91L139 111M148 91L151 111" strokeWidth="6" />
          <path d="M152 73L160 60L159 44M137 74L130 86" strokeWidth="4.8" />
          <path className={s.shade} d="M149 34L169 33L170 44L150 45Z" />
        </g>
        <path className={s.bolt} d="M160 31L155 20L163 17L157 3M171 36L180 32L179 26L188 22" strokeWidth="2.6" />
        {/* 활을 당기는 사람 */}
        <g className={s.dark}>
          <path className={s.shade} d="M179 77L191 77L189 94L181 94ZM190 68A4.8 4.8 0 1 1 180.4 68A4.8 4.8 0 1 1 190 68Z" />
          <path d="M183 93L178 111M187 93L192 111" strokeWidth="5" />
          <path d="M189 79L205 74M181 79L190 74" strokeWidth="3.6" />
          <path d="M202 56C212 64 213 82 206 93M202 56L191 75L206 93" strokeWidth="1.9" />
        </g>
        {/* 하늘을 나는 갑옷 */}
        <g className={s.hover}>
          <path className={s.bolt} d="M30 34L20 39M31 37L23 43" strokeWidth="2.8" />
          <g className={s.dark}>
            <path className={s.shade} d="M66 19A4.6 4.6 0 1 1 56.8 19A4.6 4.6 0 1 1 66 19Z" />
            <path d="M55 23L45 28" strokeWidth="7.5" />
            <path d="M45 28L33 33M46 30L35 37M55 24L62 32M53 21L44 18" strokeWidth="3.6" />
          </g>
        </g>
      </>
    ),
  },
  {
    name: '고층 빌딩에 매달린 큰 고릴라',
    scene: (
      <>
        <path className={tones.ochre} d={SCREEN} opacity="0.55" />
        <path d="M22 30q14 -6 30 -1M160 46q14 -5 32 0M36 62q10 -4 22 0" strokeWidth={LINE * 0.45} opacity="0.55" />
        <path className={tones.clay} d="M0 129L0 100L14 100L14 88L30 88L30 104L46 104L46 94L62 94L62 108L84 108L150 108L150 98L164 98L164 84L180 84L180 104L196 104L196 92L217 92L217 128Z" opacity="0.8" />
        <g className={s.dark}>
          <path className={s.shade} d="M82 129L82 102L92 102L92 82L101 82L101 66L139 66L139 82L148 82L148 102L158 102L158 129Z" />
          <path d="M129 66L129 26M129 26L129 8" strokeWidth="5" />
          <path className={s.shade} d="M121 66L123 42L135 42L137 66Z" />
        </g>
        <path className={tones.ochre} d="M108 74h4v5h-4ZM118 74h4v5h-4ZM128 74h4v5h-4ZM102 90h4v6h-4ZM114 90h4v6h-4ZM126 90h4v6h-4ZM138 90h4v6h-4ZM94 110h4v6h-4ZM108 110h4v6h-4ZM122 110h4v6h-4ZM136 110h4v6h-4ZM148 110h4v6h-4Z" />
        <g className={s.dark}>
          <path className={s.shade} d="M97 65C86 52 88 35 104 32C122 28 136 37 131 52L126 67Z" />
          <path className={s.shade} d="M99 37C95 32 98 26 100 21C101 13 105 10 110 10C115 10 119 13 120 21C122 26 125 32 121 37Z" />
          <path className={tones.clay} d="M103 22C103 18 108 18 110 20C112 18 117 18 117 22C118 26 119 29 117 32C113 35 106 35 103 32C101 29 102 26 103 22Z" />
          <path d="M103 20q7 -3 14 0" strokeWidth="2.6" />
          <path d="M106.5 24v.5M113.5 24v.5M105.5 30.5q4.5 -2 9.5 0" strokeWidth="2.2" />
          <path d="M103 59L98 67M118 59L121 67" strokeWidth="9" />
          <path d="M119 39L133 35L130 23" strokeWidth="7.5" />
          <g className={s.swat}>
            <path d="M102 40L87 33L80 17" strokeWidth="8" />
            <path d="M80 17L75 11M80 16L80 9M81 17L86 11" strokeWidth="3.4" />
          </g>
        </g>
        <g className={s.plane}>
          <g className={s.dark}>
            <path d="M-14 0L12 1" strokeWidth="5" />
            <path d="M-4 -9L11 -8M-5 6L12 7M-1 -9L0 6M8 -8L8 6M-14 0L-18 -7M14 -5L14 7" strokeWidth="2.4" />
          </g>
        </g>
        <g className={clsx(s.plane, s.planeBack)}>
          <g className={s.dark} transform="scale(-0.7 0.7)">
            <path d="M-14 0L12 1" strokeWidth="5" />
            <path d="M-4 -9L11 -8M-5 6L12 7M-1 -9L0 6M8 -8L8 6M-14 0L-18 -7M14 -5L14 7" strokeWidth="2.6" />
          </g>
        </g>
      </>
    ),
  },
  {
    name: '검은 구멍 곁을 도는 우주선',
    scene: (
      <>
        <path className={s.shade} d={SCREEN} />
        <path className={tones.lavender} d={SCREEN} opacity="0.3" />
        <path className={s.star} d={plus([[24, 24], [66, 14], [192, 20], [200, 104], [96, 112], [20, 66]])} strokeWidth={LINE * 0.4} />
        <g transform="translate(130 60) rotate(-9)">
          <path className={tones.ochre} d="M35 0A35 35 0 1 1 -35 0A35 35 0 1 1 35 0Z" />
          <path className={s.shade} d="M25 0A25 25 0 1 1 -25 0A25 25 0 1 1 25 0Z" />
          <path className={tones.ochre} d="M-76 1C-50 -8 50 -8 76 1C50 10 -50 10 -76 1Z" />
          <path className={s.disk} d="M-72 1C-46 -5 46 -5 72 1M-60 4C-30 8 30 8 60 4" strokeWidth={LINE * 0.45} />
        </g>
        <g className={s.drift}>
          <g className={s.spin}>
            <path d="M12 0A12 12 0 1 1 -12 0A12 12 0 1 1 12 0ZM-12 0H12M0 -12V12" strokeWidth={LINE * 0.6} />
            <path className={tones.paper} d="M-15 -3h6v6h-6ZM9 -3h6v6h-6ZM-3 -15h6v6h-6ZM-3 9h6v6h-6Z" />
          </g>
        </g>
      </>
    ),
  },
];

/** Sitter 와 같은, 목덜미까지 짧게 다듬은 머리 */
const HAIR = 'M34 -84C29 -90 24 -96 22 -104C18 -122 32 -139 56 -139C80 -139 94 -122 90 -104C88 -96 83 -90 78 -84C70 -79 42 -79 34 -84Z';
/** 머리와 몸의 크기는 옆모습으로 앉은 Sitter 의 비율(머리 너비가 몸 높이의 절반 남짓)에 맞춥니다. */
const HEAD = 'translate(56 -80) scale(0.72) translate(-56 80)';
const BODY = 'translate(56 0) scale(0.88 1) translate(-56 0)';
const FRAME = 'translate(97 -188)';

function Layer({ className, onAnimationEnd, children }: { className?: string; onAnimationEnd?: (e: AnimationEvent) => void; children: ReactNode }) {
  return (
    <svg className={clsx(s.layer, className)} viewBox="-10 -198 332 206" onAnimationEnd={onAnimationEnd} aria-hidden="true">
      <g filter="url(#pencil)">{children}</g>
    </svg>
  );
}

export default function FilmNight() {
  const [cut, setCut] = useState(0);
  const clip = useId();
  const next = () => setCut((c) => (c + 1) % CUTS.length);
  return (
    <button type="button" className={clsx(tones.sheet, s.film)} onClick={next} aria-label={`상영 중인 장면은 ${CUTS[cut].name}, 누르면 다음 장면`}>
      <Layer>
        <Stroke d="M-4 1C60 -2 130 3 200 0S290 1 316 -1" w={0.7} className={s.ground} />
        <Stroke d="M205 -58L205 -16M205 -24L180 -1M205 -24L231 -1" w={0.8} />
        <path className={tones.paper} transform={FRAME} d={SCREEN} />
      </Layer>
      {/* 자식 장면의 애니메이션이 끝난 것과 섞이지 않게, 컷 전체(reel)가 끝났을 때만 넘깁니다. */}
      <Layer key={cut} className={s.reel} onAnimationEnd={(e) => e.target === e.currentTarget && next()}>
        <g transform={FRAME}>
          <clipPath id={clip}>
            <path d={SCREEN} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            {CUTS[cut].scene}
            <path className={clsx(tones.paper, s.flicker)} d={SCREEN} />
            <path className={s.scratch} d="M52 0L53 128M171 0L170 128" strokeWidth={LINE * 0.3} />
            {/* 컷이 바뀔 때 잠깐 비치는 필름의 첫 칸 */}
            <g className={s.leader}>
              <path className={tones.paper} d={SCREEN} />
              <path d="M146 64A38 38 0 1 1 70 64A38 38 0 1 1 146 64ZM138 64A30 30 0 1 1 78 64A30 30 0 1 1 138 64ZM0 64H217M108 0V128" strokeWidth={LINE * 0.5} />
            </g>
          </g>
          <path d={SCREEN} strokeWidth={LINE} />
        </g>
      </Layer>
      <Layer>
        {[120, 129, 138].map((x, i) => (
          <g key={x} className={s.corn} style={vars({ '--k': i })}>
            <Stroke d={`M${x + 5} ${i === 1 ? -34 : -31}a5 5 0 1 1 -10 0a5 5 0 1 1 10 0Z`} w={0.6} fill="ochre" />
          </g>
        ))}
        <Stroke d="M112 -27L146 -28L140 -1L118 -1Z" w={0.85} fill="paper" />
        <path className={tones.clay} d="M121 -27L128 -27L127 -1L123 -1ZM134 -27L141 -27L137 -1L132 -1Z" />
      </Layer>
      <Layer className={s.back}>
        <g transform={BODY}>
          <Stroke d="M40 -72C22 -64 14 -42 12 -16C2 -16 -2 -4 7 -1L105 -1C114 -4 110 -16 100 -16C98 -42 90 -64 73 -72Z" fill="paper" />
          <Stroke d="M27 -44C24 -34 24 -26 25 -16M85 -44C88 -34 88 -26 87 -16" w={0.75} />
        </g>
      </Layer>
      <Layer className={s.head}>
        <g transform={HEAD}>
          <path className={s.hair} d={HAIR} strokeWidth={LINE} />
          <path className={tones.light} d="M36 -124C31 -117 30 -109 32 -101M46 -127C43 -121 42 -114 43 -108" strokeWidth={LINE * 0.9} />
        </g>
      </Layer>
      <Layer className={s.back}>
        <g transform={BODY}>
          <Stroke d="M61 -66L76 -68C80 -56 80 -46 78 -34L65 -34C67 -46 65 -56 61 -66Z" w={0.9} fill="ochre" />
          <path className={tones.light} d="M67.5 -48L78 -48.5M67 -42.5L77.5 -43" strokeWidth={LINE * 0.55} />
          <Stroke d="M34 -85C46 -77 68 -77 79 -85C85 -80 84 -70 78 -67C66 -62 46 -62 35 -67C29 -71 29 -80 34 -85Z" w={1} fill="ochre" />
        </g>
      </Layer>
    </button>
  );
}
