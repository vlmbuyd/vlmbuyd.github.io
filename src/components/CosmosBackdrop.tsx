/**
 * 인터랙션이 없는 페이지 머리 뒤에 깔아 두는 옅은 우주 장면. 오른쪽 위 테마 버튼의 행성, 첫 화면의 천칭자리와 겹치지 않게 다른 모티프를 둡니다.
 * - rocket : 프로젝트. 만든 것을 쏘아 올리는 로켓.
 * - shelf  : 서재와 생각들. 우주에 뜬 선반에 기대어 꽂힌 책들과 책 버팀대가 된 고리 행성.
 * - sprout : 첫 화면의 걸어온 길. 소행성 위 유리 돔에서 자라는 새싹.
 * 평소에는 옅게 두둥실 떠 있고, 머리에 마우스를 올리면 진해지며 그림에 맞는 움직임이 살아납니다. 별똥별 두 개가 서로 다른 주기로 가끔 지나갑니다.
 * 마우스를 떼도 움직임이 끊기지 않도록 호버 변화는 모두 전환(transition)으로 되돌아갑니다. 움직임 줄이기 설정이면 멈춰 있습니다.
 */
import s from './CosmosBackdrop.module.css';

/** 프로젝트: 만든 것을 쏘아 올리는 손그림 로켓. 평소에는 불꽃이 작게 일렁이고, 마우스를 올리면 불꽃이 커지며 연기를 뿜고 조금 솟아오릅니다. */
function Rocket() {
  return (
    <svg viewBox="0 0 240 240" className={s.art}>
      <g filter="url(#pencil)" className={s.wobble}>
        <g className={s.smoke}>
          <circle cx="62" cy="196" r="13" />
          <circle cx="40" cy="214" r="9" />
          <circle cx="82" cy="216" r="10" />
          <circle cx="24" cy="230" r="6" />
        </g>
        <g className={s.rocket} transform="rotate(38 120 120)">
          <g className={s.flame}>
            <path d="M104 158 Q120 214 136 158 Q120 170 104 158 Z" className={s.flameOut} />
            <path d="M112 158 Q120 190 128 158 Q120 164 112 158 Z" className={s.flameIn} />
          </g>
          <path d="M96 128 L74 160 L98 154 Z M144 128 L166 160 L142 154 Z" className={s.fin} />
          <path d="M120 40 C142 60 150 92 146 146 Q120 156 94 146 C90 92 98 60 120 40 Z" className={s.hull} />
          <path d="M101 66 Q120 58 139 66" className={s.seam} />
          <circle cx="120" cy="96" r="13" className={s.port} />
          <path d="M113 90 Q116 86 121 86" className={s.glint} />
          <path d="M104 146 L136 146 L132 158 L108 158 Z" className={s.nozzle} />
        </g>
        <path d="M196 34 L196 46 M190 40 L202 40" className={s.spark} />
        <path d="M206 92 L206 100 M202 96 L210 96" className={s.spark} />
      </g>
    </svg>
  );
}

/** 걸어온 길: 작은 소행성 위 유리 돔 안에서 자라는 새싹. 마우스를 올리면 줄기가 자라고 잎이 펼쳐지며 끝에 별꽃이 핍니다. */
function Sprout() {
  return (
    <svg viewBox="0 0 240 240" className={s.art}>
      <g filter="url(#pencil)" className={s.wobble}>
        <path d="M44 162 C46 138 80 128 120 130 C160 128 194 140 196 162 C194 184 158 198 120 196 C80 198 46 186 44 162 Z" className={s.rock} />
        <circle cx="72" cy="168" r="7" className={s.crater} />
        <circle cx="164" cy="158" r="4" className={s.crater} />
        <circle cx="108" cy="186" r="3" className={s.crater} />
        <path d="M62 150 Q120 160 178 150" className={s.soil} />
        <g transform="translate(120 150) scale(0.86) translate(-120 -150)">
        <path d="M120 150 C116 132 124 116 120 98 C117 84 123 72 120 58" pathLength={1} className={s.stem} />
        <path d="M119 128 C104 126 94 116 92 104 C106 104 116 114 119 128 Z" className={s.leaf} />
        <path d="M121 120 C134 116 144 104 146 92 C132 94 123 106 121 120 Z" className={s.leaf} />
        <g className={s.grow}>
          <path d="M120 92 C108 86 102 76 102 66 C112 68 119 78 120 92 Z" className={s.leaf} />
          <path d="M121 84 C132 80 138 70 138 60 C128 62 122 72 121 84 Z" className={s.leaf} />
        </g>
        <path d="M120 40 L124 50 L135 50 L126 57 L130 68 L120 61 L110 68 L114 57 L105 50 L116 50 Z" className={s.bloom} />
        </g>
        <path d="M58 150 C56 18 184 18 182 150" className={s.dome} />
        <path d="M74 112 Q78 82 98 66" className={s.domeGlint} />
        <g className={s.motes}>
          <path d="M200 70 L200 80 M195 75 L205 75" />
          <path d="M36 96 L36 104 M32 100 L40 100" />
          <path d="M188 124 L188 130 M185 127 L191 127" />
        </g>
      </g>
    </svg>
  );
}

/** 서재: 선반에 꽂힌 책 네 권. 마우스를 올리면 가운데 책이 쏙 뽑혀 올라오고, 기대 있던 책이 몸을 세웁니다. */
function Bookshelf() {
  return (
    <svg viewBox="0 0 240 240" className={s.art}>
      <g filter="url(#pencil)" className={s.wobble}>
        <g className={s.book}>
          <path d="M48 98 L70 97 L71 171 L49 172 Z" fill="var(--pencil-blue)" />
          <path d="M49 112 L70 111 M49 118 L70 117" className={s.seam} />
        </g>
        <g className={`${s.book} ${s.pulled}`}>
          <path d="M74 76 L100 75 L101 171 L75 172 Z" fill="var(--pencil-ochre)" />
          <path d="M75 154 L101 153 M87 90 L87.5 116" className={s.seam} />
        </g>
        <g className={s.book}>
          <path d="M104 90 L123 90 L124 171 L105 171 Z" fill="var(--pencil-sage)" />
          <path d="M105 104 L123 104" className={s.seam} />
        </g>
        <g className={`${s.book} ${s.leaning}`}>
          <path d="M127 92 L148 91 L149 170 L128 171 Z" fill="var(--pencil-clay)" />
          <path d="M128 150 L149 149 M128 156 L149 155" className={s.seam} />
        </g>
        <g className={s.bookend}>
          <circle cx="186" cy="150" r="19" className={s.rock} />
          <path d="M168 157 C150 166 156 171 176 164 C198 157 222 141 214 135 C211 133 207 135 203 138" className={s.seam} />
          <circle cx="180" cy="143" r="3.5" className={s.crater} />
        </g>
        <path d="M30 173 C90 171 150 172 214 170 L214 181 C150 183 90 182 30 184 Z" className={s.nozzle} />
        <path d="M58 184 L58 204 L76 184 M184 182 L184 202 L166 183" className={s.seam} />
        <path d="M34 60 L34 72 M28 66 L40 66" className={s.spark} />
        <path d="M168 70 L168 78 M164 74 L172 74" className={s.spark} />
        <path d="M206 98 L206 108 M201 103 L211 103" className={s.spark} />
      </g>
    </svg>
  );
}

const SCENES = { rocket: <Rocket />, sprout: <Sprout />, shelf: <Bookshelf /> };

export default function CosmosBackdrop({ scene }: { scene: keyof typeof SCENES }) {
  return (
    <div className={s.backdrop} aria-hidden="true">
      <span className={s.dust} />
      <span className={s.scene} data-scene={scene}>
        <span className={s.float}>{SCENES[scene]}</span>
      </span>
      <span className={s.meteor} />
      <span className={s.meteor2} />
    </div>
  );
}
