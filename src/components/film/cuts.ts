/**
 * 오래 사랑받은 영화의 한 장면을 떠올리게 하는 낙서 컷. 포스터나 화면을 베끼지 않고 구도만 빌려 새로 그렸습니다.
 * 첫 화면의 영화 보는 밤(room/reel.ts)과 서재 감상평의 상영관(FilmNight.tsx)이 이 그림을 함께 씁니다. 여기서 고치면 두 곳이 같이 바뀝니다.
 * 새 컷은 CUTS 에 더하면 상영관에 바로 걸립니다. 첫 화면에서 뺄 컷은 reel.ts 에 적습니다.
 * 좌표는 왼쪽 위가 (0, 0), 오른쪽 아래가 (216, 128)이고 한 컷이 7초입니다.
 */
import { clamp, during, ease, lerp, span } from '@/app/about/puppet/painter';

export const CUT = 7; // 한 컷의 길이(초)
const LINE = 4.4;
const FULL = 'M-4 -6H222V134H-4Z';
/** 메인 화면 스크린의 색. 셰이더가 결을 입혀 어두워지므로 연필 색보다 한 톤 밝습니다. 상영관은 화면 색에서 읽어 씁니다. */
export const TONES = { dark: 'rgb(26 25 24)', base: 'rgb(38 36 34)', text: 'rgb(226 218 202)', ochre: 'rgb(203 169 110)', clay: 'rgb(184 134 109)', blue: 'rgb(128 148 210)', lavender: 'rgb(162 149 194)', sage: 'rgb(143 172 134)', red: 'rgb(222 96 82)', green: 'rgb(150 226 150)' };
type Tone = keyof typeof TONES;
export type Palette = Record<Tone, string>;
type Move = { x?: number; y?: number; deg?: number; k?: number; ky?: number; at?: [number, number] };

const paths = new Map<string, Path2D>();
const path = (d: string) => paths.get(d) ?? (paths.set(d, new Path2D(d)), paths.get(d)!);
/** 0 과 1 사이를 부드럽게 오갑니다. sec 는 한쪽 끝에서 다른 쪽 끝까지 가는 시간입니다. */
const swing = (t: number, sec: number) => 0.5 - 0.5 * Math.cos((t / sec) * Math.PI);
const plus = (points: number[][]) => points.map(([x, y]) => `M${x - 4} ${y}h8M${x} ${y - 4}v8`).join('');
const disc = (x: number, y: number, r: number, ry = r) => `M${x + r} ${y}A${r} ${ry} 0 1 1 ${x - r} ${y}A${r} ${ry} 0 1 1 ${x + r} ${y}Z`;
const ripple = (x: number, y: number, n: number) => `M${x} ${y}q8 -5 16 0${'t16 0'.repeat(n)}`;

class Pen {
  constructor(
    private c: CanvasRenderingContext2D,
    public tones: Palette,
  ) {}
  fill(d: string, tone: Tone, alpha = 1) {
    this.c.globalAlpha = alpha;
    this.c.fillStyle = this.tones[tone];
    this.c.fill(path(d));
  }
  line(d: string, w: number, tone: Tone = 'text', alpha = 1) {
    this.c.globalAlpha = alpha;
    this.c.lineWidth = w;
    this.c.strokeStyle = this.tones[tone];
    this.c.stroke(path(d));
  }
  /** 끊긴 선. off 를 늘리면 선을 따라 흐릅니다. */
  dash(gap: number[], off: number, draw: () => void) {
    this.c.setLineDash(gap);
    this.c.lineDashOffset = off;
    draw();
    this.c.setLineDash([]);
  }
  /** 움직이는 획은 자리가 매번 달라지므로 점을 바로 잇습니다. */
  limb(pts: readonly (readonly [number, number])[], w: number, tone: Tone = 'dark', alpha = 1, fill = false) {
    const { c } = this;
    c.globalAlpha = alpha;
    c.lineWidth = w;
    c.strokeStyle = c.fillStyle = this.tones[tone];
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (fill) {
      c.closePath();
      c.fill();
    }
    if (w) c.stroke();
  }
  dot(x: number, y: number, r: number, tone: Tone = 'dark', alpha = 1, ry = r) {
    const { c } = this;
    c.globalAlpha = alpha;
    c.fillStyle = this.tones[tone];
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  move({ x = 0, y = 0, deg = 0, k = 1, ky = k, at = [0, 0] }: Move, draw: () => void) {
    const { c } = this;
    c.save();
    c.translate(x + at[0], y + at[1]);
    c.rotate((deg * Math.PI) / 180);
    c.scale(k, ky);
    c.translate(-at[0], -at[1]);
    draw();
    c.restore();
  }
}

/** 관절로 움직이는 그림자 사람. 각도는 오른쪽이 0, 아래가 90입니다. */
type Body = { x: number; y: number; k?: number; back: number; arms: [number, number][]; legs: [number, number][]; w?: number };
const polar = ([x, y]: readonly [number, number], deg: number, r: number): [number, number] => [x + Math.cos((deg * Math.PI) / 180) * r, y + Math.sin((deg * Math.PI) / 180) * r];
function person(p: Pen, { x, y, k = 1, back, arms, legs, w = 1 }: Body, over?: (at: { neck: [number, number]; hands: [number, number][]; hip: [number, number] }) => void) {
  const hip: [number, number] = [x, y];
  const neck = polar(hip, back, 21 * k);
  for (const [a, b] of legs) {
    const knee = polar(hip, a, 14.5 * k);
    p.limb([hip, knee, polar(knee, b, 15 * k)], 4.6 * k * w);
  }
  p.limb([hip, polar(hip, back, 19 * k)], 8 * k * w);
  const hands = arms.map(([a, b]) => {
    const from = polar(hip, back, 19 * k);
    const elbow = polar(from, a, 10.5 * k);
    const hand = polar(elbow, b, 11 * k);
    p.limb([from, elbow, hand], 3.4 * k * w);
    return hand;
  });
  over?.({ neck, hands, hip });
  p.dot(...polar(neck, back, 5.6 * k), 5.2 * k);
}
const rain = (p: Pen, t: number, alpha = 0.7) =>
  p.move({ x: 6 * (1 - ((t / 0.48) % 1)), y: -24 * (1 - ((t / 0.48) % 1)) }, () => p.line(DROPS, LINE * 0.35, 'text', alpha));
const DROPS = Array.from({ length: 40 }, (_, i) => `M${(i * 47) % 224} ${((i * 29) % 6) * 24 - 24 + ((i * 7) % 17)}l-3 11`).join('');

function bike(p: Pen, t: number) {
  p.fill(FULL, 'lavender', 0.6);
  p.fill('M171 56A40 40 0 1 1 91 56A40 40 0 1 1 171 56Z', 'ochre');
  p.line('M168 54A40 40 0 1 1 88 54A40 40 0 1 1 168 54Z', LINE * 0.6);
  p.line('M106 40q7 -5 13 0M136 70q8 -6 15 0M112 72q4 -3 8 0', LINE * 0.4, 'text', 0.5);
  p.line(plus([[28, 26], [62, 52], [194, 30], [188, 78]]), LINE * 0.4, 'text', 0.8);
  const u = t / CUT;
  p.move({ x: lerp(-24, 236, u), y: lerp(104, 28, u), deg: -14 }, () => {
    p.line('M-6 1A8 8 0 1 1 -22 1A8 8 0 1 1 -6 1ZM22 1A8 8 0 1 1 6 1A8 8 0 1 1 22 1Z', 3, 'dark');
    p.line('M-14 1L-5 -13L10 -14L14 1M-5 -13L0 1L10 -14M10 -14L9 -20L14 -21', 2.8, 'dark');
    p.line('M-5 -15L2 -30', 8, 'dark');
    p.line('M1 -27L11 -20M-4 -14L5 -8L1 2', 3.6, 'dark');
    p.fill('M9 -36A5.5 5.5 0 1 1 -2 -36A5.5 5.5 0 1 1 9 -36ZM12 -23L26 -25L24 -14L14 -13ZM23 -26A4 4 0 1 1 15 -26A4 4 0 1 1 23 -26Z', 'dark');
  });
  p.fill('M-4 134L0 108L9 90L17 106L27 94L37 112L58 108L70 92L80 110L112 114L128 106L138 90L149 109L178 111L192 94L203 109L222 100V134Z', 'dark');
}
function bow(p: Pen, t: number) {
  p.fill(FULL, 'clay', 0.7);
  p.fill('M83 86A29 29 0 1 1 25 86A29 29 0 1 1 83 86Z', 'ochre');
  p.line('M80 84A29 29 0 1 1 22 84A29 29 0 1 1 80 84Z', LINE * 0.6);
  p.line('M96 24q14 -6 30 -1M20 32q12 -5 26 -1M160 30q12 -4 24 0', LINE * 0.45, 'text', 0.6);
  p.fill('M-4 88L222 86V134H-4Z', 'blue');
  p.move({ x: -32 * ((t / 2.4) % 1) }, () => p.line(ripple(-24, 100, 9) + ripple(-16, 114, 9), LINE * 0.45, 'text', 0.75));
  p.move({ deg: lerp(-1.6, 2, swing(t, 2.8)), at: [216, 128] }, () => {
    p.fill('M94 72L226 57L226 140L134 140Z', 'dark');
    p.line('M90 60L226 44M101 70L99 59M130 67L128 56M160 63L158 52M190 60L188 49', 2.6, 'dark');
    p.fill('M94 70L103 41L114 69ZM114 36L127 35L131 67L115 69ZM108 33A5 5 0 1 1 98 33A5 5 0 1 1 108 33ZM126 25A5.5 5.5 0 1 1 115 25A5.5 5.5 0 1 1 126 25Z', 'dark');
    p.line('M103 45L80 38M106 45L118 42L138 36M107 30q5 0 8 4', 3.4, 'dark');
  });
}
function lamp(p: Pen, t: number) {
  p.fill(FULL, 'blue', 0.62);
  p.line('M150 112L150 62L182 60L182 112M182 78L217 76M160 74h8M160 90h8M192 90h9M18 112L18 52L52 50L52 112M28 66h9M28 84h9', LINE * 0.4, 'text', 0.45);
  p.dot(78, 22, 25, 'ochre', (t / 2.3) % 1 > 0.52 && (t / 2.3) % 1 < 0.6 ? 0.25 : 0.4);
  p.line('M78 114L78 32M70 114L86 114M71 32L85 32', 4, 'dark');
  p.fill('M74 33L71 16L91 16L88 33Z', 'ochre');
  p.line('M71 31L68 14L88 14L85 31ZM68 14L78 6L88 14', LINE * 0.6);
  p.move({ deg: lerp(-5, 8, swing(t, 1.7)), at: [80, 90] }, () => {
    p.line('M80 110L97 88M88 112L98 88', 4.5, 'dark');
    p.line('M98 88L109 63', 9, 'dark');
    p.line('M108 66L79 60M109 66L132 70', 3.8, 'dark');
    p.fill('M119 53A6 6 0 1 1 107 53A6 6 0 1 1 119 53ZM103 47L124 51L123 48L119 47L120 41L110 39L109 45L104 44Z', 'dark');
    p.line('M130 76L148 46', 2.4, 'dark');
    p.fill(UMBRELLA, 'clay');
    p.line(UMBRELLA, 2.4, 'dark');
  });
  p.line('M0 115L217 113M40 122h22M112 122h30M176 121h18', LINE * 0.5, 'text', 0.7);
  rain(p, t);
}
const UMBRELLA = 'M126 36C136 22 162 30 170 58C163 52 157 53 154 57C152 47 146 44 139 48C139 40 133 36 126 36Z';
function shark(p: Pen, t: number) {
  const u = t / CUT;
  p.fill(FULL, 'ochre', 0.5);
  p.fill('M-4 30C30 27 60 32 96 29S180 31 222 28V134H-4Z', 'blue');
  p.move({ x: -32 * ((t / 2.4) % 1) }, () => p.line(ripple(-24, 30, 17), LINE * 0.5));
  p.move({ x: lerp(3, -4, swing(t, 1.8)), y: lerp(1.5, -1, swing(t, 1.8)) }, () => {
    p.fill('M97 25A5 5 0 1 1 87 25A5 5 0 1 1 97 25Z', 'dark');
    p.line('M99 29L122 31', 7, 'dark');
    p.line('M101 28L93 16L82 21M122 31L138 28M122 32L139 35', 3.6, 'dark');
  });
  const y = u < 0.25 ? lerp(66, 40, u / 0.25) : u < 0.5 ? lerp(40, 20, (u - 0.25) / 0.25) : lerp(20, 2, clamp((u - 0.5) / 0.25));
  p.move({ x: 3 * Math.sin(u * 12) * (1 - span(u, 0.6, 0.75)), y }, () => {
    p.fill('M54 150C58 112 78 74 107 54C137 74 157 112 161 150Z', 'dark');
    p.move({ y: -14 }, () => {
      p.fill('M76 176C72 116 90 97 108 95C126 97 142 116 138 176Z', 'clay');
      p.fill('M80 128L90 124L82 114ZM83 113L94 113L89 102ZM90 102L99 106L98 96ZM99 97L107 106L111 96ZM112 96L118 106L124 101ZM125 102L123 113L132 111ZM133 113L127 124L136 127Z', 'text');
    });
    p.line('M84 77L90 74M125 74L131 77', 3.4);
    p.line('M64 122l7 3M62 132l7 2M152 122l-7 3M154 132l-7 2', LINE * 0.4, 'text', 0.6);
  });
  const b = (t / 2.6) % 1;
  p.move({ y: lerp(14, -30, b) }, () => p.line(disc(41, 70, 3) + disc(34, 92, 2) + disc(177, 78, 3) + disc(188, 100, 2), LINE * 0.4, 'text', 0.8 * (1 - b)));
}

/** 빛의 문 앞에 모인 영웅들 */
function heroes(p: Pen, t: number) {
  p.fill(FULL, 'lavender', 0.55);
  for (const [x, y, r] of [[34, 70, 27], [108, 54, 40], [184, 70, 27]]) {
    p.dot(x, y, r, 'ochre', 0.35);
    const ring = (d: string, w: number) => {
      p.line(d, w, 'ochre');
      p.line(d, w, 'text', 0.25);
    };
    ring(disc(x, y, r), 4.5);
    p.dash([7, 11], -36 * ((t / 1.1) % 1), () => ring(disc(x, y, r + 5), 2.4));
  }
  p.fill('M-4 134V113L30 110L62 113L104 109L150 113L188 110L222 113V134Z', 'dark');
  // 덩치 큰 사람
  p.fill('M22 90C18 76 25 66 38 66C51 66 58 76 54 90L50 101L27 101ZM45 63A7 7 0 1 1 31 63A7 7 0 1 1 45 63Z', 'dark');
  p.line('M23 76L14 89L17 101M53 76L62 89L59 101', 8.5, 'dark');
  p.line('M32 98L30 111M45 98L47 111', 9, 'dark');
  // 둥근 방패를 든 사람
  p.fill('M94 71L117 71L112 92L99 92ZM111 61A5.5 5.5 0 1 1 100 61A5.5 5.5 0 1 1 111 61Z', 'dark');
  p.line('M103 91L97 111M109 91L115 111', 6.5, 'dark');
  p.line('M115 74L123 84L121 94M96 74L88 82', 5, 'dark');
  p.dot(84, 84, 12, 'clay');
  p.dot(84, 84, 8.5, 'base');
  p.dot(84, 84, 5, 'blue');
  p.line(disc(84, 84, 12), 1.8, 'dark');
  // 망치를 치켜든 사람
  p.fill('M138 70L152 70L160 109L134 111Z', 'clay');
  p.fill('M135 70L154 70L150 92L139 92ZM150 60A5.5 5.5 0 1 1 139 60A5.5 5.5 0 1 1 150 60Z', 'dark');
  p.line('M142 91L139 111M148 91L151 111', 6, 'dark');
  p.line('M152 73L160 60L159 44M137 74L130 86', 4.8, 'dark');
  p.fill('M149 34L169 33L170 44L150 45Z', 'dark');
  const blink = (t / 1.3) % 1;
  const bolt = (blink > 0.22 && blink < 0.34) || (blink > 0.46 && blink < 0.6) ? 0.15 : 1;
  p.line('M160 31L155 20L163 17L157 3M171 36L180 32L179 26L188 22', 2.6, 'text', bolt);
  // 활을 당기는 사람
  p.fill('M179 77L191 77L189 94L181 94ZM190 68A4.8 4.8 0 1 1 180.4 68A4.8 4.8 0 1 1 190 68Z', 'dark');
  p.line('M183 93L178 111M187 93L192 111', 5, 'dark');
  p.line('M189 79L205 74M181 79L190 74', 3.6, 'dark');
  p.line('M202 56C212 64 213 82 206 93M202 56L191 75L206 93', 1.9, 'dark');
  // 하늘을 나는 갑옷
  const u = swing(t, 2.2);
  p.move({ x: lerp(-3, 5, u), y: lerp(4, -2, u) }, () => {
    p.line('M30 34L20 39M31 37L23 43', 2.8, 'text', bolt);
    p.dot(61.4, 19, 4.6);
    p.line('M55 23L45 28', 7.5, 'dark');
    p.line('M45 28L33 33M46 30L35 37M55 24L62 32M53 21L44 18', 3.6, 'dark');
  });
}
/** 고층 빌딩에 매달려 비행기를 향해 팔을 휘두르는 큰 고릴라 */
function gorilla(p: Pen, t: number) {
  p.fill(FULL, 'ochre', 0.55);
  p.line('M22 30q14 -6 30 -1M160 46q14 -5 32 0M36 62q10 -4 22 0', LINE * 0.45, 'text', 0.55);
  p.fill('M-4 134L-4 100L14 100L14 88L30 88L30 104L46 104L46 94L62 94L62 108L84 108L150 108L150 98L164 98L164 84L180 84L180 104L196 104L196 92L222 92L222 134Z', 'clay', 0.8);
  p.fill('M82 134L82 102L92 102L92 82L101 82L101 66L139 66L139 82L148 82L148 102L158 102L158 134ZM121 66L123 42L135 42L137 66Z', 'dark');
  p.line('M129 66L129 8', 5, 'dark');
  p.fill('M108 74h4v5h-4ZM118 74h4v5h-4ZM128 74h4v5h-4ZM102 90h4v6h-4ZM114 90h4v6h-4ZM126 90h4v6h-4ZM138 90h4v6h-4ZM94 110h4v6h-4ZM108 110h4v6h-4ZM122 110h4v6h-4ZM136 110h4v6h-4ZM148 110h4v6h-4Z', 'ochre');
  p.fill('M97 65C86 52 88 35 104 32C122 28 136 37 131 52L126 67Z', 'dark');
  p.fill('M99 37C95 32 98 26 100 21C101 13 105 10 110 10C115 10 119 13 120 21C122 26 125 32 121 37Z', 'dark');
  p.fill('M103 22C103 18 108 18 110 20C112 18 117 18 117 22C118 26 119 29 117 32C113 35 106 35 103 32C101 29 102 26 103 22Z', 'clay');
  p.line('M103 20q7 -3 14 0', 2.6, 'dark');
  p.line('M106.5 24v.5M113.5 24v.5M105.5 30.5q4.5 -2 9.5 0', 2.2, 'dark');
  p.line('M103 59L98 67M118 59L121 67', 9, 'dark');
  p.line('M119 39L133 35L130 23', 7.5, 'dark');
  p.move({ deg: lerp(-14, 12, swing(t, 1.5)), at: [102, 40] }, () => {
    p.line('M102 40L87 33L80 17', 8, 'dark');
    p.line('M80 17L75 11M80 16L80 9M81 17L86 11', 3.4, 'dark');
  });
  const plane = () => {
    p.line('M-14 0L12 1', 5, 'dark');
    p.line('M-4 -9L11 -8M-5 6L12 7M-1 -9L0 6M8 -8L8 6M-14 0L-18 -7M14 -5L14 7', 2.4, 'dark');
  };
  const u = clamp(t / 5.6);
  const [a, b] = [clamp(u / 0.6), clamp((u - 0.6) / 0.4)];
  p.move({ x: lerp(lerp(-24, 56, a), 108, b), y: lerp(lerp(58, 44, a), -24, b), deg: lerp(lerp(-8, -6, a), -52, ease(b)) }, plane);
  p.move({ x: lerp(238, 150, t / CUT), y: lerp(16, 34, t / CUT), k: -0.7, ky: 0.7 }, plane);
}
/** 검은 구멍 곁을 도는 우주선 */
function hole(p: Pen, t: number) {
  p.fill(FULL, 'dark');
  p.fill(FULL, 'lavender', 0.3);
  const blink = (t / 3.1) % 1;
  p.line(plus([[24, 24], [66, 14], [192, 20], [200, 104], [96, 112], [20, 66]]), LINE * 0.4, 'text', blink > 0.52 && blink < 0.6 ? 0.25 : 1);
  p.move({ x: 130, y: 60, deg: -9 }, () => {
    p.dot(0, 0, 35, 'ochre');
    p.dot(0, 0, 25);
    p.fill('M-76 1C-50 -8 50 -8 76 1C50 10 -50 10 -76 1Z', 'ochre');
    p.dash([16, 9], -25 * ((t / 1.6) % 1), () => p.line('M-72 1C-46 -5 46 -5 72 1M-60 4C-30 8 30 8 60 4', LINE * 0.45));
  });
  const u = t / CUT;
  p.move({ x: lerp(18, 92, u), y: lerp(112, 62, u), k: lerp(1.15, 0.7, u), deg: t * 72 }, () => {
    p.line('M12 0A12 12 0 1 1 -12 0A12 12 0 1 1 12 0ZM-12 0H12M0 -12V12', LINE * 0.6);
    p.fill('M-15 -3h6v6h-6ZM9 -3h6v6h-6ZM-3 -15h6v6h-6ZM-3 9h6v6h-6Z', 'base');
  });
}
/** 풍선 수백 개에 매달려 떠오르는 집 */
const BALLOONS = Array.from({ length: 46 }, (_, i) => {
  const [a, r] = [i * 2.39996, Math.sqrt((i + 0.5) / 46)];
  const y = Math.sin(a) * r;
  return { x: Math.cos(a) * r * lerp(29, 21, clamp(y * 0.5 + 0.5)), y: y * 27, r: 5.4 + ((i * 7) % 5) * 0.45, tone: (['ochre', 'clay', 'blue', 'lavender', 'sage'] as const)[(i * 3) % 5] };
}).sort((a, b) => a.y - b.y);
function balloons(p: Pen, t: number) {
  p.fill(FULL, 'blue', 0.72);
  const up = ease(t / 7.6);
  for (const [x, y, w, v] of [[26, 26, 30, 10], [170, 18, 34, 14], [186, 66, 24, 22], [14, 78, 26, 18]])
    p.move({ x: x - t * 1.6, y: y + up * v * 2.4 }, () => p.line(`M0 0q${w * 0.2} -9 ${w * 0.42} -3q${w * 0.2} -9 ${w * 0.36} 1q7 -2 ${w * 0.22} 5H-2`, LINE * 0.45, 'text', 0.75));
  // 멀어지는 동네
  p.move({ y: up * 34 }, () => {
    p.fill('M-4 134V102L12 102L12 92L22 84L32 92L32 104L48 104L48 96L58 88L68 96L68 106L150 106L150 94L160 86L170 94L170 104L184 104L184 90L195 82L206 90L206 102L222 102V200H-4Z', 'dark');
    p.fill('M18 95h4v5h-4ZM26 95h3v5h-3ZM55 98h4v5h-4ZM157 97h4v5h-4ZM192 94h4v5h-4Z', 'ochre', 0.85);
  });
  p.move({ x: 108 + lerp(-8, 10, up) + Math.sin(t * 0.8) * 2, y: lerp(116, 84, up) + Math.sin(t * 1.3) * 1.5, deg: Math.sin(t * 0.9) * 2.6 }, () => {
    const lag = Math.sin(t * 0.9 - 0.7) * 3;
    for (const b of BALLOONS) if (b.y > -12) p.limb([[2, -18], [b.x + lag, b.y - 53]], 0.7, 'text', 0.55);
    BALLOONS.forEach((b, i) => {
      const [x, y] = [b.x + lag + Math.sin(t * 1.7 + i) * 0.7, b.y - 55 + Math.cos(t * 1.5 + i * 2) * 0.6];
      p.dot(x, y, b.r, 'dark', 0.45, b.r * 1.12);
      p.dot(x - 0.4, y - 0.4, b.r - 0.7, b.tone, 1, b.r * 1.12 - 0.7);
      p.limb([[x - b.r * 0.45, y - b.r * 0.1], [x - b.r * 0.2, y - b.r * 0.6]], 1, 'text', 0.7);
    });
    p.fill('M-15 -6H15V12H-15Z', 'lavender');
    p.fill('M-20 -5L-9 -18H9L20 -5Z', 'clay');
    p.fill('M0 -22h5v7h-5Z', 'clay');
    p.fill('M-11 -2h6v6h-6ZM5 -2h6v6h-6Z', 'ochre');
    p.fill('M-3 1h6v11h-6Z', 'dark');
    p.line('M-15 -6V12H15V-6M-20 -5L-9 -18H9L20 -5ZM0 -18v-4h5v4M-11 -2h6v6h-6ZM5 -2h6v6h-6ZM-18 12H18M-8 -2v6M8 -2v6', 1.7, 'dark');
    p.line('M-8 13l-2 6M4 13l1 8M11 13l3 5', 1.4, 'dark'); // 뜯겨 나온 배관
  });
}
/** 비 오는 밤 정류장에서 나란히 버스를 기다리는 아이와 커다란 숲의 친구 */
function stop(p: Pen, t: number) {
  p.fill(FULL, 'blue', 0.42);
  p.fill('M-4 -6H222V20C204 34 190 22 176 34C160 44 148 26 128 32C104 40 92 20 70 30C48 40 34 24 16 34C8 38 2 32 -4 34Z', 'sage', 0.32);
  p.line('M12 114V22M40 114V34M186 114V30M206 114V20', 7, 'dark', 0.55);
  const bus = ease((t - 5.1) / 1.5); // 멀리서 다가오는 두 눈
  if (bus > 0) for (const x of [160, 178]) {
    p.dot(x + (1 - bus) * 26, 90, 15 * bus, 'ochre', 0.28 * bus);
    p.dot(x + (1 - bus) * 26, 90, 4.6 * bus, 'ochre', bus);
  }
  p.fill('M-4 113L222 111V134H-4Z', 'dark');
  p.line('M30 121h24M88 122h34M150 120h30', LINE * 0.4, 'text', 0.35);
  // 정류장 푯말
  p.line('M47 113V50', 3, 'dark');
  p.dot(47, 45, 9.4, 'text', 0.9);
  p.dot(47, 45, 7.4, 'clay');
  p.fill('M39 62H55V78H39Z', 'text', 0.75);
  p.line('M42 67h10M42 71h10M42 75h6', 1.1, 'dark');
  // 우산을 든 아이
  p.line('M74 113V101M80 113V101', 4, 'dark');
  p.fill('M70 103L73 84H82L85 103Z', 'ochre');
  p.dot(77.5, 78, 5.8);
  p.line('M72 78l-5 3M83 78l5 3', 2.6, 'dark');
  p.line('M80 90L85 84L85 62', 2, 'dark');
  p.fill('M61 66C64 50 104 50 107 66C101 62 96 63 92 66C88 62 81 62 77 66C73 62 67 62 61 66Z', 'clay');
  p.line('M61 66C64 50 104 50 107 66C101 62 96 63 92 66C88 62 81 62 77 66C73 62 67 62 61 66ZM84 54v-4', 1.8, 'dark');
  // 숲의 친구. 우산에 떨어진 물방울 소리에 눈을 크게 뜨고, 신나서 한 번 뜁니다
  const hop = Math.sin(clamp((t - 3) / 0.55) * Math.PI) * 9;
  const flat = during(t, 2.72, 3, 0.12) * 0.06 + during(t, 3.52, 3.86, 0.14) * 0.08;
  p.move({ y: -hop, k: 1 + flat, ky: 1 - flat, at: [131, 113] }, () => {
    const body = 'M104 112C98 92 100 72 113 60C111 52 112 44 117 40C120 45 121 50 121 55C127 53 135 53 141 55C141 50 142 45 145 40C150 44 151 52 149 60C162 72 164 92 158 112C146 116 116 116 104 112Z';
    p.fill(body, 'dark');
    p.fill(body, 'lavender', 0.62);
    p.fill('M111 111C108 96 113 84 131 83C149 84 154 96 151 111C141 114 121 114 111 111Z', 'text', 0.85);
    p.line(body, 2, 'dark');
    p.line('M121 90q3 -4 6 0M129 90q3 -4 6 0M137 90q3 -4 6 0M125 97q3 -4 6 0M133 97q3 -4 6 0', 1.8, 'dark', 0.7);
    const awake = 1 + 0.35 * during(t, 2.2, 3.6, 0.2);
    const lid = (t + 0.7) % 2.9 < 0.13 ? 0.15 : 1;
    for (const x of [120, 142]) {
      p.dot(x, 65, 3.5 * awake, 'text', 1, 3.5 * awake * lid);
      p.dot(x, 65, 1.5, 'dark', 1, 1.5 * lid);
    }
    p.line('M128 69h6', 2.6, 'dark');
    p.line('M110 70l-9 -2M110 73l-9 1M152 70l9 -2M152 73l9 1', 1, 'text', 0.7);
    const grin = ease((t - 2.5) / 0.4);
    if (grin > 0.05) {
      p.move({ x: 131, y: 75, k: grin }, () => {
        p.fill('M-11 -2C-6 1 6 1 11 -2C9 6 -9 6 -11 -2Z', 'text');
        p.line('M-11 -2C-6 1 6 1 11 -2C9 6 -9 6 -11 -2ZM-6 0v4M-2 0.5v5M2 0.5v5M6 0v4', 1.1, 'dark');
      });
    }
    p.line('M156 88L163 80L163 46', 2.4, 'dark');
    p.fill('M136 50C140 30 186 30 190 50C183 45 178 46 173 50C168 45 159 45 154 50C149 45 142 45 136 50Z', 'dark');
    p.line('M137 49C142 32 184 32 189 49', 1.2, 'text', 0.6);
  });
  rain(p, t, 0.55);
  // 쿵 뛰자 나뭇잎에 고인 물이 한꺼번에 쏟아집니다
  const pour = (t - 3.6) / 0.9;
  if (pour > 0 && pour < 1) for (let i = 0; i < 26; i++) {
    const [x, y] = [58 + ((i * 53) % 134), -24 - ((i * 31) % 40) + pour * 190];
    p.limb([[x, y], [x - 1, y + 11]], 2.4, 'text', 0.85);
  }
}
/** 해 질 녘 언덕의 가로등 옆에서 발을 맞추는 두 사람 */
function dance(p: Pen, t: number) {
  p.fill(FULL, 'lavender', 0.72);
  p.fill('M-4 62C50 56 160 58 222 54V134H-4Z', 'clay', 0.55);
  p.fill('M-4 80C60 76 150 78 222 74V134H-4Z', 'ochre', 0.4);
  p.line(plus([[22, 18], [70, 30], [128, 14], [150, 40]]), LINE * 0.35, 'text', 0.7);
  p.fill('M-4 92L20 84L48 90L84 80L120 89L160 82L222 90V134H-4Z', 'dark', 0.5);
  for (let i = 0; i < 26; i++) p.dot(4 + ((i * 41) % 212), 94 + ((i * 17) % 11), 0.95, 'ochre', 0.45 + 0.5 * Math.abs(Math.sin(t * 1.4 + i * 2.1)));
  p.fill('M-4 116C50 104 150 104 222 112V134H-4Z', 'dark');
  p.dot(186, 38, 24, 'ochre', 0.22 + 0.03 * Math.sin(t * 3));
  p.line('M186 110V44M180 110h12M180 45h12', 3.2, 'dark');
  p.fill('M181 44L179 32H193L191 44Z', 'ochre');
  p.line('M181 44L179 32H193L191 44ZM179 32L186 26L193 32', 1.8, 'dark');
  // 여덟 박자에 한 바퀴. 옆으로 밟고, 차고, 팔을 펼치고, 돕니다
  const beat = t / 0.62;
  const side = Math.sin((beat * Math.PI) / 2);
  const kick = Math.max(0, Math.sin(beat * Math.PI));
  const open = swing(t - 0.6, 1.24);
  const lift = Math.abs(Math.sin(beat * Math.PI)) * 2.2;
  const who = (x: number, girl: boolean) => {
    const y = 80 - lift;
    const s = girl ? side : side * 0.96;
    person(p, {
      x: x + side * 5, y, k: 1.05, back: -90 + s * 9, w: 0.95,
      arms: [[lerp(150, 196, open) + s * 8, lerp(110, 218, open)], [lerp(30, -16, open) + s * 8, lerp(70, -38, open)]],
      legs: s > 0 ? [[96, 92], [90 - kick * 52, 92 - kick * 34]] : [[90 + kick * 52, 88 + kick * 34], [84, 88]],
    }, ({ hip, neck }) => {
      if (!girl) return;
      const sway = -Math.cos((beat * Math.PI) / 2) * 7;
      p.limb([[neck[0] - 4, neck[1] + 2], [neck[0] + 4, neck[1] + 2], [hip[0] + 4, hip[1] - 3], [hip[0] + 14 + sway, hip[1] + 15 - kick * 2], [hip[0] - 14 + sway, hip[1] + 15 - kick * 2], [hip[0] - 4, hip[1] - 3]], 1.2, 'ochre', 1, true);
      p.limb([[neck[0] - s * 2, neck[1] - 9], [neck[0] - 4 - s * 3 + sway * 0.4, neck[1] + 1]], 3.6);
    });
  };
  who(78, true);
  who(122, false);
}
/** 초록 글자가 비처럼 쏟아지는 옥상에서 몸을 젖혀 총알을 피하는 사람 */
const CODE = ['M0 0h4M2 0v5', 'M0 0v5h4', 'M0 2h4M4 0v5', 'M0 0h4v5', 'M0 5L4 0', 'M0 0v5M4 0v5M0 2h4', 'M0 0h4M0 5h4'];
function dodge(p: Pen, t: number) {
  p.fill(FULL, 'dark');
  p.fill(FULL, 'sage', 0.3);
  for (let i = 0; i < 24; i++) {
    const v = 26 + ((i * 37) % 30);
    const head = ((t * v + i * 61) % 190) - 20;
    for (let j = 0; j < 9; j++) p.move({ x: 3 + i * 9.1, y: head - j * 8.4, k: 0.95 }, () => p.line(CODE[(i * 5 + j + Math.floor(t * 5 + i)) % CODE.length], 1.4, 'green', j ? 0.6 * (1 - j / 9) : 1));
  }
  p.fill('M-4 108H222V134H-4Z', 'dark');
  p.line('M0 108H217M0 116H217M30 108L16 128M92 108L88 128M150 108L156 128M196 108L212 128', LINE * 0.35, 'sage', 0.7);
  const down = ease((t - 0.7) / 1.3) * (1 - ease((t - 5.5) / 1));
  p.move({ k: 1.3, at: [112, 109] }, () => {
    const back = lerp(-90, -170, down);
    const [x, y] = [lerp(106, 116, down), 77];
    const spine = (d: number, off = 0) => polar([x, y], back + off * down, d);
    const shoulder = spine(27);
    const wave = Math.sin(t * 2.6) * 9 * down;
    const flap = Math.sin(t * 3.4) * 3;
    for (const r of [1, 0.84, 0.68, 0.52, 0.36]) p.dot(lerp(106, 98, down), 78, 66 * r, 'green', 0.075, 44 * r);
    /** 어두운 바탕에서도 보이도록 옅은 테두리를 두른 획 */
    const limb = (pts: [number, number][], w: number) => {
      p.limb(pts, w + 1.7, 'sage', 0.75);
      p.limb(pts, w);
    };
    const leg = (knee: [number, number], foot: [number, number]) => limb([[x, y], knee, foot, [foot[0] + 5, foot[1]]], 7);
    leg([lerp(103, 128, down), lerp(93, 88, down)], [lerp(101, 112, down), 108]);
    // 뒤로 펄럭이는 긴 외투
    const coat: [number, number][] = [spine(26, 6), [lerp(94, shoulder[0] - 3, down) + flap * 0.4, lerp(90, 92, down)], [lerp(90, shoulder[0] + 1, down) + flap, lerp(104, 103, down)], [lerp(104, 102, down) + flap, lerp(105, 101, down)], [lerp(112, 111, down) + flap * 0.6, lerp(103, 104, down)], [x + 4, y + 3]];
    p.limb(coat, 3.4, 'sage', 0.75, true);
    p.limb(coat, 1.7, 'dark', 1, true);
    leg([lerp(111, 134, down), lerp(93, 82, down)], [lerp(111, 131, down), 109]);
    const arm = (a: number, b: number) => {
      const elbow = polar(shoulder, a, 13);
      limb([shoulder, elbow, polar(elbow, b, 13)], 4.6);
    };
    arm(lerp(104, 152, down) + wave, lerp(96, 112, down) + wave);
    limb([[x, y], spine(14, 7), shoulder], 10.5);
    arm(lerp(76, -112, down) - wave, lerp(84, -146, down) - wave * 1.4);
    const head = spine(38, -3);
    limb([shoulder, head], 4);
    p.dot(...head, 7.2, 'sage', 0.75);
    p.dot(...head, 6.3);
    const eyes = back + 90;
    p.limb([polar(polar(head, back, 1.5), eyes, 0.5), polar(polar(head, back, 1.5), eyes, 6)], 2.6, 'text', 0.85);
  });
  // 느리게 지나가는 총알과 공기의 물결
  for (const [i, oy] of [[0, 44], [1, 54], [2, 34]]) {
    const u = (t - 1.5 - i * 0.55) / 3.1;
    if (u < 0 || u > 1) continue;
    const bx = lerp(232, -30, u);
    for (let r = 0; r < 5; r++) p.move({ x: bx + 9 + r * 10, y: oy, k: 0.6 + r * 0.17 }, () => p.line(disc(0, 0, 2.2, 5.4), 1.3, 'green', 0.75 - r * 0.14));
    p.limb([[bx - 3, oy], [bx + 4, oy]], 3.4, 'text');
  }
}
/** 별이 보이는 창 앞에서 맞부딪히는 두 자루의 빛나는 검 */
const HITS = [1.25, 2.15, 2.95, 3.85];
function duel(p: Pen, t: number) {
  p.fill(FULL, 'lavender', 0.34);
  p.fill('M30 12H186L200 96H16Z', 'dark', 0.85);
  p.line(plus([[52, 30], [84, 58], [120, 26], [150, 66], [172, 34], [66, 78]]), LINE * 0.35, 'text', 0.7);
  p.fill(disc(140, 40, 15), 'blue', 0.55);
  p.line('M126 44q14 6 28 -1M129 34q10 4 22 0', 1.4, 'text', 0.5);
  p.line('M30 12H186L200 96H16ZM82 12L74 96M134 12L142 96M24 52H192', LINE * 0.6, 'lavender');
  p.fill('M-4 104H222V134H-4Z', 'dark');
  p.line('M0 104H217', LINE * 0.4, 'text', 0.5);
  // 물러섰다가 부딪히기를 되풀이하고, 마지막에는 검을 맞댄 채 버팁니다
  const next = HITS.find((h) => t < h + 0.12);
  const lock = ease((t - 3.7) / 0.2) * (1 - ease((t - 5.9) / 0.5));
  const hit = Math.max(lock, ...HITS.map((h) => Math.exp(-(((t - h) / 0.17) ** 2))));
  const near = Math.max(lock, 1 - 0.55 * Math.min(1, Math.abs((next ?? 9) - t) / 0.45));
  const n = next === undefined ? 4 : HITS.indexOf(next);
  const high = n % 2 ? 1 : 0;
  const push = Math.sin(t * 13) * 0.7 * lock;
  const mid = 108 + push * 2;
  const cy = lerp(56, 74, high);
  const glow = (a: [number, number], b: [number, number], tone: Tone) => {
    for (const [w, k] of [[13, 0.13], [8.5, 0.24], [5, 0.6]]) p.limb([a, b], w, tone, k);
    p.limb([a, b], 2.2, 'text');
  };
  const side = (s: 1 | -1, tone: Tone, cape: boolean) => {
    const x = mid - s * lerp(42, 34, near);
    const lean = s * lerp(-4, 9, near);
    const hip: [number, number] = [x, 80];
    const neck = polar(hip, -90 + lean, 23);
    const grip: [number, number] = [x + s * 17, lerp(66, 62, hit) + high * 4];
    if (cape) p.limb([[neck[0], neck[1] + 1], [x - s * (16 + 3 * Math.sin(t * 2.2)), 105], [x + s * 4, 105]], 4, 'dark', 1, true);
    else p.limb([[neck[0] - 4, neck[1] + 2], [neck[0] + 4, neck[1] + 2], [x + 9, 100], [x - 9 - 2 * Math.sin(t * 2.4), 100]], 2, 'dark', 1, true);
    p.limb([hip, [x + s * 9, 92], [x + s * 11, 106]], 7);
    p.limb([hip, [x - s * 6, 93], [x - s * 14, 106]], 7);
    p.limb([hip, polar(hip, -90 + lean, 20)], 12);
    const head = polar(neck, -90 + lean, 5);
    p.dot(...head, 6);
    if (cape) p.limb([[head[0] - 8, head[1] + 6], [head[0] - 6, head[1] - 4], [head[0], head[1] - 8], [head[0] + 6, head[1] - 4], [head[0] + 8, head[1] + 6]], 1.5, 'dark', 1, true);
    const rest = polar(grip, s > 0 ? -72 + 30 * Math.sin(t * 3) * (1 - hit) : -108 - 30 * Math.sin(t * 3 + 1) * (1 - hit), 44);
    const meet: [number, number] = [grip[0] + (mid - grip[0]) * 2.05, grip[1] + (cy - grip[1]) * 2.05];
    glow(grip, [lerp(rest[0], meet[0], hit), lerp(rest[1], meet[1], hit)], tone);
    p.limb([polar(hip, -90 + lean, 18), [x + s * 7, 71], grip], 5);
    p.limb([[grip[0] - s * 3, grip[1] + 4], grip], 3.2, 'text', 0.9);
  };
  side(1, 'blue', false);
  side(-1, 'red', true);
  if (hit > 0.35) {
    p.dot(mid, cy, 15 * hit + 2 * Math.sin(t * 31), 'ochre', 0.25 * hit);
    p.dot(mid, cy, 5 * hit, 'text', 0.9 * hit);
    for (let i = 0; i < 9; i++) {
      const [a, u] = [i * 41 + Math.floor(t * 12) * 23, (t * 3.1 + i * 0.37) % 1];
      p.limb([polar([mid, cy], a, 6 + u * 15), polar([mid, cy], a, 10 + u * 17)], 1.5, 'ochre', hit * (1 - u));
    }
  }
}
/** 해 뜨는 초원의 바위 끝에서 아기 사자를 들어 올리는 순간 */
function rock(p: Pen, t: number) {
  const up = ease(t / 6);
  p.fill(FULL, 'clay', 0.85);
  p.fill('M-4 70C60 64 150 66 222 62V134H-4Z', 'ochre', 0.55);
  p.move({ x: 84, y: lerp(96, 66, up) }, () => {
    for (let i = 0; i < 16; i++) p.move({ deg: i * 22.5 + t * 2.4 }, () => p.line('M50 0H72', 2, 'ochre', 0.75 * ease((t - 1.6) / 2)));
    p.dot(0, 0, 41, 'ochre');
    p.line(disc(0, 0, 41), LINE * 0.6, 'text', 0.9);
    p.line('M-20 -12q8 -5 16 0M4 14q8 -5 16 0', LINE * 0.4, 'text', 0.5);
  });
  for (let i = 0; i < 6; i++) {
    const [x, y, f] = [-20 + t * 24 + i * 11 - (i % 2) * 4, 34 - t * 1.6 + ((i * 13) % 17), Math.sin(t * 8 + i * 1.9) * 2.4];
    p.limb([[x - 5, y - f], [x, y], [x + 5, y - f]], 1.8);
  }
  // 바위 아래에 모인 동물들
  p.fill('M-4 112C40 106 90 110 130 108L222 112V134H-4Z', 'dark');
  const nod = (i: number) => Math.sin(t * 1.4 + i * 1.7) * 3 - 5 * ease((t - 3) / 1.2);
  for (const [i, x, k] of [[0, 22, 1], [1, 48, 0.8]]) p.move({ x, y: 112, k }, () => {
    p.line('M-8 0V-14M-3 0V-14M4 0V-14M8 0V-14', 2.4, 'dark');
    p.fill('M-12 -12C-10 -22 8 -24 11 -18L11 -12Z', 'dark');
    p.move({ deg: nod(i) * 0.7, at: [9, -18] }, () => {
      p.line('M8 -18L16 -46', 4.4, 'dark');
      p.line('M15 -46L24 -43M15 -48l-1 -5M18 -48l0 -5', 2.6, 'dark');
      p.line('M16 -46L23 -43', 5, 'dark');
    });
  });
  p.move({ x: 92, y: 113 }, () => {
    p.line('M-9 0V-9M-3 0V-9M5 0V-9M10 0V-9', 5, 'dark');
    p.fill('M-14 -7C-15 -25 10 -27 14 -13L13 -6Z', 'dark');
    p.move({ deg: nod(2) * 2.2, at: [12, -17] }, () => {
      p.dot(15, -17, 7);
      p.line('M20 -15C27 -14 28 -22 32 -26', 3.4, 'dark');
      p.line('M18 -11l7 1', 1.5, 'text', 0.8);
    });
  });
  // 비탈져 솟은 바위
  p.fill('M222 134V62L204 60L186 66L150 58L112 54L108 59L126 70L142 84L150 104L156 134Z', 'dark');
  p.line('M112 56L150 60L186 68L204 62M134 74L152 78M150 98L172 92', 1.3, 'ochre', 0.45);
  // 두 손으로 아기 사자를 번쩍
  const raise = ease((t - 1.1) / 1.5);
  const bob = Math.sin(t * 2.2) * 0.8 * raise;
  const cub: [number, number] = [lerp(133, 127, raise), lerp(38, 13, raise) + bob];
  p.line('M135 58L137 46M143 59L142 46', 4.4, 'dark');
  p.limb([[140, 48], [lerp(138, 139, raise), 31]], 10);
  p.dot(lerp(137, 138, raise), 24, 5.6);
  p.line('M134 21l-5 -3M143 21l5 -2M136 29l-3 5', 2, 'dark');
  for (const o of [-1, 5]) p.limb([[139, 33], [lerp(130, 129 + o, raise), lerp(40, 27, raise)], [cub[0] + o * 0.6, cub[1] + 6]], 3.2);
  p.move({ x: cub[0], y: cub[1], deg: lerp(20, 0, raise) }, () => {
    p.fill(disc(2, 3, 5, 6), 'ochre');
    p.line(disc(2, 3, 5, 6), 1.6, 'dark');
    p.line('M0 8l-2 6M5 8l1 6M-3 2l-4 3M7 2l3 4', 2.4, 'dark');
    p.fill(disc(0, -5, 5.4, 5), 'ochre');
    p.line(disc(0, -5, 5.4, 5) + 'M-4 -9l-2 -3l5 1M4 -9l3 -2l-1 5', 1.6, 'dark');
    p.line('M-3 -5.4v.2M1 -5.6v.2', 1.8, 'dark');
    p.limb([[6, 7], [10, 9.5 + Math.sin(t * 5)], [11, 16 + Math.sin(t * 5) * 2]], 1.8);
  });
}

/** 이름은 화면 읽기 프로그램에, still 은 움직임을 줄인 화면에 멈춰 둘 순간(초)입니다. */
export const CUTS = {
  bike: { draw: bike, name: '달 앞을 나는 자전거', still: 3.9 },
  bow: { draw: bow, name: '뱃머리에서 팔 벌린 두 사람', still: 1.4 },
  lamp: { draw: lamp, name: '비 오는 가로등에 매달린 사람', still: 1 },
  shark: { draw: shark, name: '헤엄치는 사람 밑에서 솟는 상어', still: 5.4 },
  heroes: { draw: heroes, name: '빛의 문 앞에 모인 영웅들', still: 1 },
  gorilla: { draw: gorilla, name: '고층 빌딩에 매달린 큰 고릴라', still: 3 },
  hole: { draw: hole, name: '검은 구멍 곁을 도는 우주선', still: 2.4 },
  balloons: { draw: balloons, name: '풍선에 매달려 떠오르는 집', still: 4.6 },
  stop: { draw: stop, name: '비 오는 정류장에서 버스를 기다리는 아이와 숲의 친구', still: 4.8 },
  dance: { draw: dance, name: '해 질 녘 언덕에서 발을 맞추는 두 사람', still: 1.7 },
  dodge: { draw: dodge, name: '몸을 젖혀 총알을 피하는 사람', still: 3 },
  duel: { draw: duel, name: '맞부딪히는 두 자루의 빛나는 검', still: 3.85 },
  rock: { draw: rock, name: '해 뜨는 바위 끝에서 들어 올린 아기 사자', still: 4.4 },
};
export type CutName = keyof typeof CUTS;

/** 섞인 순서로 하나씩 꺼냅니다. 다 꺼낼 때까지 같은 것이 다시 나오지 않고, 새로 섞어도 방금 본 것이 곧바로 이어지지 않습니다. */
export class Bag<T> {
  private left: T[] = [];
  private last?: T;
  constructor(private all: readonly T[]) {}
  next(): T {
    if (!this.left.length) {
      this.left = this.all.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      if (this.left[0] === this.last) this.left.push(this.left.shift()!);
    }
    return (this.last = this.left.shift()!);
  }
}

/** 컷을 한 칸씩 그리는 영사기. 필름의 긁힌 자국과, 컷이 바뀔 때 비치는 첫 칸도 함께 그립니다. */
export class Projector {
  private pen: Pen | null = null;
  /** k 는 그림 좌표 1 을 몇 픽셀로 그릴지입니다. */
  constructor(
    readonly canvas: HTMLCanvasElement,
    k: number,
    tones: Palette = TONES,
  ) {
    [canvas.width, canvas.height] = [217 * k, 129 * k];
    const c = canvas.getContext('2d');
    if (!c) return;
    c.lineCap = c.lineJoin = 'round';
    c.setTransform(k, 0, 0, k, 0, k);
    this.pen = new Pen(c, tones);
  }
  set tones(tones: Palette) {
    if (this.pen) this.pen.tones = tones;
  }
  draw(name: CutName, t: number) {
    const p = this.pen;
    if (!p) return;
    p.fill(FULL, 'base');
    CUTS[name].draw(p, t);
    const mark = (t * 0.345 + 0.2) % 1;
    if (mark > 0.3 && mark < 0.34) p.line('M52 0L53 128', LINE * 0.3, 'text', 0.4);
    if (mark > 0.72 && mark < 0.76) p.line('M137 0L136 128', LINE * 0.3, 'text', 0.3);
    if (t < 0.42) {
      p.fill(FULL, 'base', t < 0.16 || t > 0.26 ? 1 : 0.75);
      p.line(disc(108, 64, 38) + disc(108, 64, 30) + 'M0 64H217M108 0V128', LINE * 0.5);
    }
  }
}
