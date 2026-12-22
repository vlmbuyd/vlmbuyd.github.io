/**
 * 목도리를 두른 작은 사람. 낙서 같은 연필 선 그대로, 자리마다 다른 일을 하며 앉아 있습니다.
 * - laptop: 노트북을 두드리다 고개를 들어 잠깐 생각합니다. (바닥글)
 * - read  : 책장을 두어 번 넘기고 고개를 들어 여운에 잠깁니다. (서재 서평)
 * - film  : 뒤돌아 앉아 작은 스크린을 봅니다. 장면이 바뀌고 이따금 어깨를 들썩입니다. (서재 감상평)
 * - write : 공책에 몇 줄 적다가 고개를 들면 생각 구름이 피어오릅니다. (서재 생각들)
 * 손을 올리면 다른 몸짓을 보여 줍니다. 감싼 요소 전체로 반응하게 하려면 그 요소에 sitter-host 클래스를 답니다.
 * 고개, 팔, 소품을 겹으로 나눠 움직이는 겹만 다시 칠합니다. 움직임은 Sitter.module.css 에 있습니다.
 */
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import { LINE, n, sparkle, Stroke, tones } from './sketch/PencilStroke';
import s from './Sitter.module.css';

export type Doing = 'laptop' | 'read' | 'film' | 'write';

const HAIR = 'M66 -110C60 -109 56 -112 54 -117C52 -110 47 -105 41 -103C40 -98 38 -94 34 -90C24 -92 19 -101 21 -111C23 -124 36 -133 50 -131C60 -130 67 -122 66 -110Z';
const HAIR_BACK = 'M29 -88C21 -98 21 -118 33 -128C46 -139 72 -138 83 -124C92 -112 91 -96 83 -88C76 -80 38 -79 29 -88Z';

const ARM = 'M25 -62C27 -45 36 -32 50 -31C62 -34 74 -45 85 -56L78 -65C69 -57 60 -51 53 -49C47 -52 44 -60 42 -67';
/** 자판까지 뻗은 팔 */
const ARM_LONG = 'M25 -62C27 -45 36 -32 50 -31C64 -34 80 -48 96 -62L89 -70C77 -60 63 -51 53 -49C47 -52 44 -60 42 -67';

/** 넘어가는 책장 한 장. 책등(0, 0)에서 deg 방향으로 뻗고 bow 만큼 휩니다. */
function page(deg: number, bow: number) {
  const a = (deg * Math.PI) / 180;
  const [x, y] = [Math.cos(a) * 25, Math.sin(a) * 25];
  const [mx, my] = [x * 0.5 - y * bow, y * 0.5 + x * bow];
  return `M0 0Q${n(mx)} ${n(my)} ${n(x)} ${n(y)}L${n(x + 10)} ${n(y - 8)}Q${n(mx + 10)} ${n(my - 8)} 10 -8Z`;
}
const TURN = [page(-48, -0.12), page(-68, -0.24), page(-90, -0.24), page(-112, -0.16), page(-130, 0.04)];

/** 앉은 바닥의 왼쪽 끝이 (0, 0)입니다. */
function Layer({ wide, className, children }: { wide?: boolean; className?: string; children: ReactNode }) {
  return (
    <svg className={clsx(s.layer, className)} viewBox={wide ? '-10 -176 290 184' : '-6 -146 160 154'}>
      <g filter="url(#pencil)">{children}</g>
    </svg>
  );
}

function Head() {
  return (
    <Layer className={s.head}>
      <Stroke d="M30 -100C30 -116 42 -124 54 -121C62 -119 66 -113 65 -106L70 -99L65 -96C65 -88 59 -83 50 -84C41 -85 32 -90 30 -100Z" w={0.9} fill="paper" />
      <path className={s.hair} d={HAIR} strokeWidth={LINE * 0.8} />
      <Stroke d="M22 -104L15 -101M25 -96L19 -91M46 -131L42 -138M52 -131L53 -137" w={0.7} />
      <Stroke d="M56 -100Q59 -98 62 -100" w={0.75} className={s.eyeDown} />
      <Stroke d="M57 -102L61 -103" w={0.75} className={s.eyeUp} />
    </Layer>
  );
}

const Book = () => (
  <>
    <g transform="translate(88 -64)">
      <Stroke d="M0 0L-19 -16L-9 -24L10 -8Z" w={0.8} fill="paper" />
      <Stroke d="M0 0L22 -14L32 -22L10 -8Z" w={0.8} fill="paper" />
    </g>
  </>
);
const Laptop = () => (
  <>
    <Stroke d="M78 -60L109 -61L131 -76L101 -76Z" w={0.85} fill="paper" />
    <Stroke d="M101 -71L118 -71M97 -67L111 -67" w={0.45} />
    <Stroke d="M109 -61L131 -76L143 -112C144 -116 141 -117 138 -115L122 -104C120 -102 119 -100 118 -97Z" w={0.85} fill="blue" />
  </>
);
const Notebook = () => (
  <>
    <Stroke d="M92 -60L66 -68L80 -82L107 -73Z" w={0.85} fill="paper" />
    <Stroke d="M80 -74L95 -69M84 -78L98 -73" w={0.45} />
  </>
);

/** 옆모습으로 무릎을 세우고 앉은 사람 */
function Side({ doing }: { doing: 'laptop' | 'read' | 'write' }) {
  return (
    <>
      <Layer>
        <Stroke d="M2 1C40 -2 80 3 112 0S140 1 150 -1" w={0.7} className={s.ground} />
        <Stroke d="M27 -80C13 -68 6 -38 8 -2L58 -2C62 -30 61 -60 53 -78Z" fill="paper" />
        <Stroke d="M34 -2C50 -20 70 -45 84 -56C92 -62 100 -57 102 -48L110 -10L94 -8C92 -20 90 -30 86 -37L56 -2Z" fill="paper" />
        <Stroke d="M93 -9L110 -11C117 -10 124 -7 125 -1L93 -1Z" w={0.9} fill="paper" />
      </Layer>
      <Head />
      <Layer>
        <Stroke d="M26 -84C32 -92 50 -92 60 -84C64 -78 60 -72 52 -72C42 -71 30 -73 26 -84Z" fill="ochre" />
        <Stroke d="M46 -73L58 -74C62 -64 63 -54 62 -45L51 -44C52 -54 50 -64 46 -73Z" w={0.9} fill="ochre" />
        {doing === 'read' ? <Book /> : doing === 'laptop' ? <Laptop /> : <Notebook />}
      </Layer>
      {doing === 'read' && (
        <Layer>
          <g transform="translate(88 -64)">
            {TURN.map((d, i) => (
              <path key={d} className={clsx(tones.paper, s.turn)} style={vars({ '--k': i })} d={d} strokeWidth={LINE * 0.7} />
            ))}
          </g>
        </Layer>
      )}
      {doing === 'laptop' && (
        <Layer>
          {['M117 -75L124 -80', 'M120 -84L132 -92', 'M123 -93L130 -98'].map((d, i) => (
            <path key={d} className={s.code} style={vars({ '--k': i })} d={d} strokeWidth={LINE * 0.6} />
          ))}
          {['M126 -115L120 -124', 'M138 -124L140 -134', 'M150 -118L158 -124'].map((d, i) => (
            <path key={d} className={s.idea} style={vars({ '--k': i })} d={d} strokeWidth={LINE * 0.85} />
          ))}
        </Layer>
      )}
      {doing === 'write' && (
        <Layer>
          <g className={s.puff} style={vars({ '--k': 0 })}>
            <Stroke d="M80 -118a4 4 0 1 1 -8 0a4 4 0 1 1 8 0Z" w={0.65} fill="paper" />
          </g>
          <g className={s.puff} style={vars({ '--k': 1 })}>
            <Stroke d="M97 -128a6 6 0 1 1 -12 0a6 6 0 1 1 12 0Z" w={0.7} fill="paper" />
          </g>
          <g className={s.puff} style={vars({ '--k': 2 })}>
            <Stroke d="M106 -134C94 -135 93 -150 105 -151C106 -162 121 -165 126 -157C136 -162 146 -154 143 -146C151 -142 147 -131 138 -133C131 -127 113 -127 106 -134Z" w={0.85} fill="paper" />
            <Stroke d={sparkle(123, -145, 9)} w={0.5} fill="ochre" />
          </g>
        </Layer>
      )}
      <Layer className={s.arm}>
        {doing === 'write' && <Stroke d="M80 -67L79 -73L91 -99C94 -101 98 -99 98 -96L85 -70Z" w={0.65} fill="blue" />}
        <Stroke d={doing === 'laptop' ? ARM_LONG : ARM} fill="paper" />
      </Layer>
    </>
  );
}

/** 스크린에 차례로 지나가는 장면 셋: 달 뜬 산, 바다 위의 배, 해 지는 길 */
const FRAME = 'M98 -160L262 -163L264 -57L97 -55Z';
const SCENES = [
  <>
    <path className={tones.lavender} d={FRAME} opacity="0.55" />
    <Stroke d="M104 -58L144 -110L166 -84L196 -128L256 -60" w={0.8} />
    <Stroke d="M236 -146C224 -144 220 -130 229 -122C234 -118 242 -119 246 -124C236 -125 231 -136 236 -146Z" w={0.6} fill="ochre" />
  </>,
  <>
    <path className={tones.blue} d={FRAME} opacity="0.55" />
    <Stroke d="M158 -92L222 -95L211 -78L168 -77Z" w={0.8} fill="clay" />
    <Stroke d="M188 -95L186 -142L214 -103M186 -138L166 -101" w={0.75} />
    <Stroke d="M108 -72q12 -8 24 0t24 0t24 0t24 0t24 0t22 0" w={0.7} />
  </>,
  <>
    <path className={tones.clay} d={FRAME} opacity="0.5" />
    <Stroke d="M156 -98C156 -130 206 -132 208 -99Z" w={0.7} fill="ochre" />
    <Stroke d="M104 -97L258 -100M172 -97L140 -58M192 -98L226 -60M182 -88L183 -80M183 -72L184 -62" w={0.7} />
  </>,
];

function Film() {
  return (
    <>
      <Layer wide>
        <Stroke d="M-4 1C60 -2 130 3 190 0S250 1 272 -1" w={0.7} className={s.ground} />
        <Stroke d="M181 -55L181 -16M181 -22L160 -1M181 -22L203 -1" w={0.8} />
        <Stroke d={FRAME} fill="paper" />
      </Layer>
      <Layer wide>
        {SCENES.map((scene, i) => (
          <g key={i} className={s.scene} style={vars({ '--k': i })}>
            {scene}
          </g>
        ))}
        <path d={FRAME} strokeWidth={LINE} />
      </Layer>
      <Layer wide>
        {[
          [120, -31],
          [129, -34],
          [138, -30],
        ].map(([x, y], i) => (
          <g key={x} className={s.corn} style={vars({ '--k': i })}>
            <Stroke d={`M${x + 5} ${y}a5 5 0 1 1 -10 0a5 5 0 1 1 10 0Z`} w={0.6} fill="ochre" />
          </g>
        ))}
        <Stroke d="M112 -27L146 -28L140 -1L118 -1Z" w={0.85} fill="paper" />
        <path className={tones.clay} d="M121 -27L128 -27L127 -1L123 -1ZM134 -27L141 -27L137 -1L132 -1Z" />
      </Layer>
      <Layer wide className={s.back}>
        <Stroke d="M40 -72C22 -64 14 -42 12 -16C2 -16 -2 -4 7 -1L105 -1C114 -4 110 -16 100 -16C98 -42 90 -64 73 -72Z" fill="paper" />
        <Stroke d="M27 -44C24 -34 24 -26 25 -16M85 -44C88 -34 88 -26 87 -16" w={0.7} />
      </Layer>
      <Layer wide className={s.headBack}>
        <path className={s.hair} d={HAIR_BACK} strokeWidth={LINE * 0.8} />
        <Stroke d="M27 -101L18 -99M29 -92L20 -87M52 -136L47 -144M60 -137L61 -145M87 -98L96 -95M85 -91L92 -85" w={0.7} />
      </Layer>
      <Layer wide className={s.back}>
        <Stroke d="M61 -66L76 -68C80 -56 80 -46 78 -34L65 -34C67 -46 65 -56 61 -66Z" w={0.9} fill="ochre" />
        <Stroke d="M34 -85C46 -77 68 -77 79 -85C85 -80 84 -70 78 -67C66 -62 46 -62 35 -67C29 -71 29 -80 34 -85Z" w={0.95} fill="ochre" />
      </Layer>
    </>
  );
}

export default function Sitter({ doing, className }: { doing: Doing; className?: string }) {
  return (
    <span className={clsx(tones.sheet, s.sitter, s[doing], className)} aria-hidden="true">
      {doing === 'film' ? <Film /> : <Side doing={doing} />}
    </span>
  );
}
