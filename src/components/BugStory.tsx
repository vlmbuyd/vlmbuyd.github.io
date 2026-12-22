/**
 * 404 화면의 버그 이야기. 종이 위를 기어가던 작은 벌레가 멈추면 둘레에 붉은 낙서가 터지고,
 * 위에서 전구가 반짝 켜지면 종이에 확인 표시가 그어지며 벌레는 종이 밖으로 걸어 나갑니다.
 * 바닥글의 노트북 사람(Sitter)과 같은 연필 획과 붉은 버그 색을 씁니다. 움직임은 BugStory.module.css 에 있습니다.
 * 움직임 줄이기 설정에서는 멈춘 벌레, 켜진 전구, 확인 표시만 그대로 보여 줍니다.
 */
import clsx from 'clsx';
import { LINE, Stroke, tones } from './sketch/PencilStroke';
import s from './BugStory.module.css';

const PAPER = 'M40 74L170 66L177 182L47 188Z';
const LINES = ['M60 98L150 93', 'M60 115L141 111', 'M60 132L156 127', 'M60 149L118 147'];

/** 머리를 위로 둔 작은 벌레. 몸 가운데가 (0, 0) 입니다. */
function Bug() {
  return (
    <>
      <Stroke d="M-8 -4L-15 -9M-9 2L-16 2M-8 7L-14 13M8 -4L15 -9M9 2L16 2M8 7L14 13" w={0.55} />
      <Stroke d="M-2 -16L-6 -23M2 -16L6 -23" w={0.5} />
      <Stroke d="M-4 -13a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z" w={0.6} fill="paper" />
      <Stroke d="M-9 0C-9 -7 -4 -10 0 -10C4 -10 9 -7 9 0C9 7 4 11 0 11C-4 11 -9 7 -9 0Z" w={0.7} fill="clay" />
      <Stroke d="M0 -9L0 10" w={0.45} />
    </>
  );
}

export default function BugStory({ className }: { className?: string }) {
  return (
    <span className={clsx(tones.sheet, s.story, className)} aria-hidden="true">
      <svg viewBox="0 -4 220 198">
        <g filter="url(#pencil)">
          <g className={s.page}>
            {/* 넓은 종이 면은 바탕에 묻히지 않게 한 단계 밝은 종이색으로 칠합니다. */}
            <path className={s.sheet} d={PAPER} transform="translate(3 2)" />
            <Stroke d={PAPER} w={0.9} />
            <Stroke d="M150 67.5L170 66L171 88Z" w={0.6} fill="ochre" />
            {LINES.map((d) => (
              <Stroke key={d} d={d} w={0.45} className={s.line} />
            ))}
          </g>
          <path className={s.check} pathLength={1} d="M110 150L119 160L140 136" strokeWidth={LINE * 0.85} />
          <g className={s.burst}>
            <path d="M125 92L125 83M143 101L150 95M107 101L100 95M147 119L156 119M103 119L94 119" strokeWidth={LINE * 0.8} />
          </g>
          <g className={s.walker}>
            <g className={s.wobble}>
              <Bug />
            </g>
          </g>
          <g className={s.bulb}>
            <g transform="translate(62 202)">
              <Stroke d="M41 -157C41 -163 33 -166 33 -175C33 -184 40 -190 48 -190C56 -190 63 -184 63 -175C63 -166 55 -163 55 -157Z" w={0.8} fill="ochre" />
              <Stroke d="M42 -152L54 -152M45 -147L51 -147" w={0.7} />
              <path className={s.shine} d="M26 -191L20 -196M22 -175L14 -175M70 -191L76 -196M74 -175L82 -175M48 -197L48 -203" strokeWidth={LINE * 0.7} />
            </g>
          </g>
        </g>
      </svg>
    </span>
  );
}
