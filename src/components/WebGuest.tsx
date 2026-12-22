/**
 * 거미줄을 타고 들르는 이스터에그 손님 둘(스파이더맨 낙서).
 * - spiderhang: 위에서 거미줄을 타고 내려와 거꾸로 매달립니다. 두 발로 줄을 감아 쥐고 무릎은 양옆으로 벌리고, 팔은 접어 올려 줄을 붙잡습니다.
 * - spiderswing: 한 손으로 줄을 붙잡고 웹스윙으로 지나가다 잠깐 멈춥니다. 다른 손은 앞으로 뻗어 다음 줄을 쏩니다.
 * 다른 손님 낙서처럼 200 x 200 좌표에 연필 필터를 씌우고, 칠은 선에서 살짝 어긋나게 찍습니다.
 * 거미줄이 붙는 자리는 두 그림 모두 위쪽 가운데(x 100)라, 줄을 곧게 위로 이으면 그대로 매달린 모양이 됩니다.
 */
import { COSMOS, STROKE } from '@ds/tokens';
import { rng } from '@ds/visuals/hash';

type Part = { d: string; fill?: 'red' | 'blue' | 'paper'; w?: number };

const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${200 - Number(x)} ${y}`);
const pair = (p: Part): Part[] => [p, { ...p, d: mirror(p.d) }];

/** 거꾸로 매달린 모습을 몸, 두 팔, 머리로 나눠 둡니다. 서재의 감상평 탭에 사는 스파이더맨은 팔만 따로 움직입니다. */
const HANG_BODY: Part[] = [
  // 양 무릎을 넓게 벌린 다리: 허벅지(파랑) 위에 정강이(빨강)를 겹칩니다
  ...pair({ d: 'M36 46 C40 68 62 84 80 96 L100 86 C90 72 72 58 56 44 Z', fill: 'blue', w: 0.75 }),
  ...pair({ d: 'M90 10 C72 16 52 28 36 40 C35 48 44 51 55 45 C67 36 82 28 95 22 Z', fill: 'red', w: 0.75 }),
  // 거미줄을 감아 쥔 두 발
  { d: 'M89 8 C95 4 105 4 111 8 L109 22 C103 26 97 26 91 22 Z', fill: 'red', w: 0.75 },
  // 몸통과 옆구리의 파란 띠
  { d: 'M82 86 C94 80 106 80 118 86 C126 102 128 124 122 142 C108 152 92 152 78 142 C72 124 74 102 82 86 Z', fill: 'red', w: 0.85 },
  ...pair({ d: 'M80 94 C75 108 75 126 80 138 L86 138 C83 124 83 108 86 94 Z', fill: 'blue', w: 0.4 }),
  // 가슴의 작은 거미
  { d: 'M100 112 L100 124 M94 113 L106 123 M106 113 L94 123', w: 0.6 },
  // 발에서 손까지 이어진 거미줄
  { d: 'M100 24 L100 93', w: 0.45 },
];
// 접어 올려 거미줄을 붙잡은 두 팔. 화면 왼쪽 팔과 오른쪽 팔입니다.
const [HANG_ARM_L, HANG_ARM_R] = pair({ d: 'M80 140 C70 132 67 116 73 104 C78 95 88 91 97 91 L98 101 C91 101 85 105 83 111 C81 121 84 130 90 138 Z', fill: 'red', w: 0.75 });
/** 어깨 자리(200 좌표). 팔을 돌리는 축입니다. */
export const HANG_SHOULDER = { left: [85, 139], right: [115, 139] } as const;
const HANG_HEAD: Part[] = [
  // 거꾸로 매달린 머리. 커다란 흰 눈이 아래쪽에 놓입니다
  { d: 'M100 146 C116 146 123 158 122 169 C121 182 112 191 100 191 C88 191 79 182 78 169 C77 158 84 146 100 146 Z', fill: 'red', w: 0.85 },
  ...pair({ d: 'M82 170 C86 163 97 165 98 177 C92 184 84 181 82 170 Z', fill: 'paper', w: 0.65 }),
  { d: 'M100 148 L100 162 M86 156 C94 161 106 161 114 156', w: 0.3 },
];
const HANG: Part[] = [...HANG_BODY, HANG_ARM_L, HANG_ARM_R, ...HANG_HEAD];

const SWING: Part[] = [
  // 위로 뻗어 거미줄을 붙잡은 팔
  { d: 'M95 12 C98 8 104 8 106 12 L120 58 L106 64 Z', fill: 'red', w: 0.75 },
  // 뒷다리: 뒤로 길게 뻗습니다
  { d: 'M88 128 C80 142 70 154 60 162 L70 172 C82 162 92 150 100 138 Z', fill: 'blue', w: 0.75 },
  { d: 'M60 162 C54 170 48 178 40 184 L47 192 C57 188 66 180 70 172 Z', fill: 'red', w: 0.75 },
  // 몸통: 앞으로 살짝 기울었습니다
  { d: 'M98 80 C112 78 124 84 128 94 C128 112 120 128 110 138 C98 142 88 140 82 132 C82 114 86 94 98 80 Z', fill: 'red', w: 0.85 },
  { d: 'M84 102 C82 114 82 124 84 132 L90 134 C88 122 88 112 90 100 Z', fill: 'blue', w: 0.4 },
  { d: 'M106 100 L106 112 M100 101 L112 111 M112 101 L100 111', w: 0.6 },
  // 앞다리: 무릎을 접어 올립니다
  { d: 'M108 130 C122 130 136 126 148 120 L152 134 C140 140 122 144 104 142 Z', fill: 'blue', w: 0.75 },
  { d: 'M148 120 C156 134 154 150 146 164 L135 160 C140 150 142 140 139 130 Z', fill: 'red', w: 0.75 },
  // 다른 팔: 앞으로 뻗어 다음 거미줄을 쏩니다
  { d: 'M122 92 C136 90 148 84 160 74 L166 82 C154 96 140 104 124 106 Z', fill: 'red', w: 0.75 },
  { d: 'M167 74 L176 67 M169 80 L180 78', w: 0.5 },
  // 머리: 가는 쪽(오른쪽)을 봅니다
  { d: 'M98 40 C114 38 122 52 120 64 C118 78 108 84 96 82 C82 80 76 68 78 58 C80 46 88 41 98 40 Z', fill: 'red', w: 0.85 },
  { d: 'M103 56 C108 50 117 52 117 60 C112 66 104 65 103 56 Z', fill: 'paper', w: 0.65 },
  { d: 'M86 56 C90 50 98 52 98 61 C93 66 87 64 86 56 Z', fill: 'paper', w: 0.65 },
  { d: 'M97 42 L97 54 M82 70 C90 74 104 74 114 70', w: 0.3 },
];

export const WEB_GUESTS = { spiderhang: HANG, spiderswing: SWING } as const;
export type WebGuestName = keyof typeof WEB_GUESTS;
export const isWebGuest = (name: string): name is WebGuestName => name in WEB_GUESTS;
/** 줄이 그림에 닿는 높이(200 좌표). 화면에서는 그림 너비에 맞춰 줄입니다. */
export const WEB_TOP: Record<WebGuestName, number> = { spiderhang: 8, spiderswing: 10 };

/** 칠은 선에서 살짝 어긋나게 먼저 찍고, 그 위에 연필 선을 긋습니다. */
function Parts({ parts, ink, paper }: { parts: Part[]; ink: string; paper: string }) {
  const color = { red: COSMOS.visitor.suit.red, blue: COSMOS.visitor.suit.blue, paper };
  const o = STROKE.offset.doodle;
  return (
    <>
      <g transform={`translate(${o} ${o * 0.7})`}>{parts.map((p, i) => p.fill && <path key={i} d={p.d} fill={color[p.fill]} />)}</g>
      {parts.map((p, i) => (
        <path key={i} d={p.d} fill="none" stroke={ink} strokeWidth={STROKE.doodle * (p.w ?? 1)} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
}

export default function WebGuest({ name, ink, paper }: { name: WebGuestName; ink: string; paper: string }) {
  return (
    <svg className="doodle-svg" viewBox="0 0 200 200" aria-hidden="true" overflow="visible">
      <g filter="url(#pencil)">
        <Parts parts={WEB_GUESTS[name]} ink={ink} paper={paper} />
      </g>
    </svg>
  );
}

/** 손끝에서 팔이 가리키는 쪽으로 뻗어 나가는 거미줄과, 손에서 튀는 짧은 획 둘. 처음에는 숨겨 둡니다. */
function Shot({ ref, ink, flip }: { ref: React.Ref<SVGGElement>; ink: string; flip?: boolean }) {
  const d = (path: string) => (flip ? mirror(path) : path);
  return (
    <g ref={ref} opacity={0} fill="none" stroke={ink} strokeLinecap="round">
      <path data-line d={d('M103 93 C99 76 95 58 90 34')} pathLength={1} strokeDasharray="1" strokeDashoffset="1" strokeWidth={STROKE.doodle * 0.4} />
      <path d={d('M96 96 L88 92 M99 88 L95 81')} strokeWidth={STROKE.doodle * 0.3} />
    </g>
  );
}

/**
 * 거꾸로 매달린 스파이더맨을 팔이 따로 움직이게 나눠 그립니다. 오른팔에는 거미줄을 쏘는 선(웹 슈터)을 달아 두고,
 * 팔을 바깥으로 뻗을 때 그 선을 펜으로 긋듯 그립니다. 움직임은 부르는 쪽이 refs 로 붙입니다.
 */
export function HangingSpiderArt({
  ink,
  paper,
  armL,
  armR,
  shotL,
  shotR,
}: {
  ink: string;
  paper: string;
  armL: React.Ref<SVGGElement>;
  armR: React.Ref<SVGGElement>;
  shotL: React.Ref<SVGGElement>;
  shotR: React.Ref<SVGGElement>;
}) {
  const [lx, ly] = HANG_SHOULDER.left;
  const [rx, ry] = HANG_SHOULDER.right;
  return (
    <svg className="doodle-svg" viewBox="0 0 200 200" aria-hidden="true" overflow="visible">
      <g filter="url(#pencil)">
        <Parts parts={HANG_BODY} ink={ink} paper={paper} />
        <g ref={armL} style={{ transformBox: 'view-box', transformOrigin: `${lx}px ${ly}px` }}>
          <Parts parts={[HANG_ARM_L]} ink={ink} paper={paper} />
          <Shot ref={shotL} ink={ink} flip />
        </g>
        <g ref={armR} style={{ transformBox: 'view-box', transformOrigin: `${rx}px ${ry}px` }}>
          <Parts parts={[HANG_ARM_R]} ink={ink} paper={paper} />
          <Shot ref={shotR} ink={ink} />
        </g>
        <Parts parts={HANG_HEAD} ink={ink} paper={paper} />
      </g>
    </svg>
  );
}

/**
 * 거미줄. 자로 그은 곧은 선이 아니라 연필로 위에서 아래로 쭉 내리그은 줄입니다.
 * 마디마다 손이 떨린 만큼 살짝 휘고, 가는 줄을 한 번 더 덧그어 군데군데 어긋나게 겹치며,
 * 손발이 붙잡은 아래 끝에는 줄을 감은 짧은 자국을 남깁니다. 다른 손님 낙서와 같은 연필 필터를 씌웁니다.
 * 좌표는 화면 px 이고, 아래 끝(x 12, y len)이 그림에 닿는 자리입니다.
 */
export function WebLine({ len, seed, ink }: { len: number; seed: string; ink: string }) {
  const W = COSMOS.visitor.web;
  const r = rng('web:' + seed);
  const strand = (shift: number, wobble: number) => {
    const n = Math.max(3, Math.round(len / W.step));
    let d = `M${12 + shift} ${len}`;
    for (let i = 1; i <= n; i++) {
      const y = len - (len * i) / n;
      const x = 12 + shift + (i === n ? 0 : (r() - 0.5) * 2 * wobble);
      const cx = 12 + shift + (r() - 0.5) * 2 * wobble;
      d += ` Q${cx.toFixed(1)} ${(y + len / n / 2).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };
  const main = strand(0, W.wobble);
  const retrace = strand(0.9, W.wobble * 1.4);
  // 덧그은 줄은 처음부터 끝까지 잇지 않고 길게 끊어, 손으로 두 번 그은 자리만 겹쳐 보이게 합니다.
  const dash = `${Math.round(60 + r() * 80)} ${Math.round(24 + r() * 40)} ${Math.round(110 + r() * 90)} ${Math.round(30 + r() * 30)}`;
  const wrap = Array.from({ length: W.wrap }, (_, i) => {
    const y = len - 6 - i * 4.2;
    return `M${(9.2 + r()).toFixed(1)} ${(y + 1.6).toFixed(1)} L${(14.6 + r()).toFixed(1)} ${(y - 1.2).toFixed(1)}`;
  }).join(' ');
  return (
    <svg width="24" height={len} viewBox={`0 0 24 ${len}`} overflow="visible" aria-hidden="true">
      <g filter="url(#pencil-mark)" fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round">
        {/* 필터가 가는 선 둘레에서 잘리지 않도록 너비를 잡아 주는 빈 칸 */}
        <rect width="24" height={len} fill="transparent" stroke="none" />
        <path d={main} strokeWidth={W.width} />
        <path d={retrace} strokeWidth={W.retrace} strokeDasharray={dash} opacity={0.6} />
        <path d={wrap} strokeWidth={W.retrace} />
      </g>
    </svg>
  );
}
