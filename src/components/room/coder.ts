/**
 * 밤에 코딩하는 뒷모습. 몸은 부위마다 스프링으로 끌고, 순서는 실제 사람이 움직이는 순서를 따릅니다.
 * - 숨: 1분에 열네 번쯤. 들이쉬는 쪽이 짧고, 어깨가 먼저 오르고 머리는 조금 늦게 따라 오릅니다.
 * - 타자: 고르게 치지 않습니다. 낱말 안에서는 빠르게, 띄어 쓸 때와 줄이 끝날 때는 쉬고, 가끔 멈춰 읽습니다.
 * - 손을 뻗을 때는 눈(고개)이 먼저 가고 어깨, 팔꿈치, 손이 차례로 따라갑니다. 손은 곧게 가지 않고 살짝 떠서 호를 그립니다.
 * 자리는 모두 그림(2400 x 1350) 좌표입니다. scripts/paint/room.py 와 맞춥니다.
 */
import { DEG, Player, Springs, cap, clamp, ease, even, lerp, rand, type Painter, type Pt, type Script } from '@/app/about/puppet/painter';

export const CX = 1506;
const NECK = 770;
const SIZE = 0.87;
/** 어깨, 자판 위의 손목, 그때의 팔꿈치. 오른쪽 기준이고 왼쪽은 뒤집습니다. */
const SHOULDER: Pt = [126, 158];
const HOME: Pt = [212, 1010 - NECK];
const ELBOW: Pt = [262, 1106 - NECK];
const MOUSE: Pt = [1880, 934];
const MUG: Pt = [2004, 946];

const POSE = {
  x: 0, y: 0, lean: 0, grow: 1, // 몸통
  hx: 0, hy: 0, tilt: 0, turn: 0, // 고개
  shl: 0, shr: 0, // 어깨 으쓱
  lx: -HOME[0], ly: HOME[1], lex: -ELBOW[0], ley: ELBOW[1], lf: 0, // 왼손, 왼팔꿈치, 책상에서 떨어진 정도
  rx: HOME[0], ry: HOME[1], rex: ELBOW[0], rey: ELBOW[1], rf: 0,
  grip: 0, fist: 0, // 마우스를 쥔 정도, 주먹을 쥔 정도
  mx: MOUSE[0], my: MOUSE[1],
};
type Pose = typeof POSE;
export type Act = 'work' | 'read' | 'mouse' | 'sip' | 'stretch' | 'pet' | 'nod';
type Hooks = { key: () => void; line: () => void; click: () => void; pet: (on: boolean) => void };

export function makeCoder(on: Hooks) {
  const s = new Springs<Pose>(POSE);
  const { v } = s;
  // 손가락 여덟. 눌린 깊이와 되돌아오는 속도입니다.
  const press = Array(8).fill(0) as number[];
  const tail = { a: [0, 0, 0, 0, 0], w: [0, 0, 0, 0, 0] };
  let t = rand(0, 9);
  let nod = 0;
  let beat = 0;
  let cup: Pt = [...MUG];
  let held = 0;
  let wasX = 0;

  const homeL = (sec = 0.5) => s.to({ lx: -HOME[0], ly: HOME[1], lex: -ELBOW[0], ley: ELBOW[1], lf: 0 }, sec);
  const homeR = (sec = 0.5) => s.to({ rx: HOME[0], ry: HOME[1], rex: ELBOW[0], rey: ELBOW[1], rf: 0, grip: 0 }, sec);
  const rest = (sec = 0.8) => s.to({ x: 0, y: 0, lean: 0, grow: 1, hx: 0, hy: 0, tilt: 0, turn: 0, shl: 0, shr: 0, fist: 0 }, sec);

  function* burst(n: number): Script {
    let side = 0;
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.72) side = 1 - side;
      const f = side * 4 + Math.floor(Math.random() * 4);
      press[f] = 1;
      // 손은 누르는 글쇠 쪽으로 조금씩 옮겨 다닙니다.
      if (side) s.to({ rx: HOME[0] + rand(-11, 9), ry: HOME[1] + rand(-9, 5) }, 0.2);
      else s.to({ lx: -HOME[0] + rand(-9, 11), ly: HOME[1] + rand(-9, 5) }, 0.2);
      on.key();
      yield 0.082 + Math.exp(rand(-1, 0.5)) * 0.055 + (Math.random() < 0.17 ? rand(0.09, 0.24) : 0);
    }
  }
  function* read(): Script {
    s.to({ hy: 5, tilt: rand(-4, 4), hx: rand(-10, 12), turn: rand(-0.5, 0.5), grow: 1.006 }, 0.7);
    yield rand(0.9, 1.6);
    s.to({ tilt: rand(-3, 3), turn: rand(-0.7, 0.3), hx: rand(-14, 6) }, 0.8);
    yield rand(0.7, 1.4);
    rest();
    yield 0.25;
  }
  function* mouse(): Script {
    s.to({ turn: 0.5, hx: 9, tilt: 2.5 }, 0.5);
    yield 0.14;
    s.to({ lean: 9, shr: -5, rex: 348, rey: ELBOW[1] - 14 }, 0.62);
    yield 0.08;
    s.to({ rf: 0.35, rx: 320, ry: HOME[1] - 34 }, 0.4);
    yield 0.2;
    s.to({ rx: MOUSE[0] - CX + 6, ry: MOUSE[1] - NECK + 62 }, 0.36);
    yield 0.26;
    s.to({ grip: 1, rf: 0 }, 0.18);
    yield 0.3;
    for (let i = 0; i < 4; i++) {
      const [x, y] = [rand(-26, 26), rand(-13, 15)];
      s.to({ mx: MOUSE[0] + x, my: MOUSE[1] + y, rx: MOUSE[0] - CX + 6 + x, ry: MOUSE[1] - NECK + 62 + y, rex: 348 + x * 0.4 }, rand(0.3, 0.5));
      yield rand(0.36, 0.7);
      if (i % 2) {
        press[6] = 1;
        on.click();
        yield rand(0.3, 0.6);
      }
    }
    rest();
    s.to({ grip: 0, rf: 0.3, ry: HOME[1] - 30 }, 0.3);
    yield 0.16;
    homeR(0.55);
    yield 0.5;
  }
  function* sip(): Script {
    s.to({ turn: 0.8, hx: 13, tilt: 4 }, 0.5);
    yield 0.2;
    s.to({ lean: 20, shr: -8, rex: 420, rey: ELBOW[1] - 70, rf: 0.6 }, 0.7);
    s.to({ rx: MUG[0] - CX - 20, ry: MUG[1] - NECK - 40 }, 0.66);
    yield 0.4;
    s.to({ rx: MUG[0] - CX + 40, ry: MUG[1] - NECK + 10, fist: 1 }, 0.3);
    yield 0.42;
    held = 1;
    // 잔을 들어 입으로. 팔꿈치가 먼저 들리고, 고개는 마중을 나갑니다.
    s.to({ rex: 372, rey: 176, shr: -14, lean: 4 }, 0.8);
    s.to({ rx: 262, ry: 60 }, 0.8);
    yield 0.45;
    s.to({ rx: 166, ry: 12, turn: 0.35, hx: 7, tilt: 1 }, 0.6);
    yield 0.62;
    s.to({ hy: -9, tilt: -3, rx: 160, ry: -6, y: -3 }, 0.55);
    yield 1.35;
    s.to({ hy: 0, tilt: 0, y: 0 }, 0.5);
    yield 0.3;
    s.to({ lean: 18, turn: 0.7, hx: 11, rex: 420, rey: ELBOW[1] - 80, rx: 330, ry: 96 }, 0.8);
    yield 0.42;
    s.to({ rx: MUG[0] - CX + 40, ry: MUG[1] - NECK + 8 }, 0.55);
    yield 0.66;
    held = 0;
    cup = [...MUG];
    s.to({ fist: 0 }, 0.2);
    yield 0.22;
    rest(0.9);
    s.to({ rf: 0.4, rx: 330, ry: HOME[1] - 46 }, 0.5);
    yield 0.24;
    homeR(0.55);
    yield 0.5;
  }
  function* stretch(): Script {
    // 손을 거두어 깍지를 끼고, 팔꿈치부터 들어 머리 위로 뻗습니다.
    s.to({ hy: 4, lf: 0.6, rf: 0.6, lx: -150, rx: 150, ly: 176, ry: 176, fist: 1 }, 0.55);
    yield 0.36;
    s.to({ lex: -300, rex: 300, ley: 84, rey: 84, shl: -10, shr: -10 }, 0.8);
    yield 0.16;
    s.to({ lx: -178, rx: 178, ly: -76, ry: -76, lf: 1, rf: 1 }, 0.75);
    yield 0.4;
    s.to({ lex: -226, rex: 226, ley: -92, rey: -92, shl: -30, shr: -30, y: -13, grow: 1.02, hy: -5 }, 0.95);
    s.to({ lx: -44, rx: 44, ly: -318, ry: -318 }, 0.95);
    yield 0.85;
    s.to({ lean: -15, tilt: -6, hx: -5 }, 1);
    yield 0.95;
    s.to({ lean: 14, tilt: 6, hx: 5 }, 1.15);
    yield 1.1;
    s.to({ lean: 0, tilt: 0, hx: 0, y: 5, shl: 5, shr: 5, hy: 7, grow: 0.997 }, 0.9);
    s.to({ lex: -318, rex: 318, ley: 60, rey: 60 }, 0.7);
    s.to({ lx: -262, rx: 262, ly: -84, ry: -84 }, 0.62);
    yield 0.4;
    s.to({ fist: 0, lx: -258, rx: 258, ly: 190, ry: 190, lf: 0.4, rf: 0.4, lex: -300, rex: 300, ley: 300, rey: 300 }, 0.72);
    yield 0.46;
    rest(1);
    homeL(0.6);
    homeR(0.66);
    yield 0.8;
  }
  function* pet(): Script {
    // 고양이를 쓰다듬습니다. 올려다보고, 손을 얹고, 세 번 쓸어 줍니다.
    s.to({ turn: 0.7, hx: 12, hy: -8, tilt: 7 }, 0.55);
    yield 0.26;
    s.to({ rex: 342, rey: 66, rf: 1, shr: -18, lean: 7 }, 0.75);
    yield 0.12;
    s.to({ rx: 290, ry: -120 }, 0.65);
    yield 0.44;
    s.to({ rx: 292, ry: -376, rex: 372, rey: -120, y: -5 }, 0.7);
    yield 0.62;
    on.pet(true);
    for (let i = 0; i < 3; i++) {
      s.to({ rx: 326, ry: -340, rex: 384 }, 0.55);
      yield 0.48;
      s.to({ rx: 284, ry: -378, rex: 368 }, 0.5);
      yield 0.44;
    }
    on.pet(false);
    s.to({ rex: 346, rey: 100, rx: 292, ry: -90 }, 0.75);
    yield 0.46;
    rest(0.9);
    homeR(0.8);
    yield 0.8;
  }
  function* bob(): Script {
    nod = 1;
    yield* burst(18);
    yield 0.5;
    yield* burst(14);
    nod = 0;
    yield 0.4;
  }
  const acts: Record<Exclude<Act, 'work'>, () => Script> = { read, mouse, sip, stretch, pet, nod: bob };
  function* work(): Script {
    const order: Act[] = ['read', 'mouse', 'nod', 'sip', 'read', 'stretch', 'nod', 'mouse', 'read', 'pet'];
    for (let i = 0; ; i++) {
      for (let k = 0; k < 2; k++) {
        yield* burst(Math.round(rand(12, 30)));
        yield rand(0.12, 0.3);
        press[7] = 1; // 새끼손가락으로 줄을 바꿉니다
        on.line();
        yield rand(0.3, 0.85);
      }
      const act = order[i % order.length];
      if (act !== 'work') yield* acts[act]();
    }
  }
  const player = new Player(work());

  return {
    get mug() {
      return held < 0.5 ? cup : null;
    },
    get mouse(): Pt {
      return [v.mx, v.my];
    },
    /** 하던 일을 놓고 부른 몸짓을 먼저 한 뒤 다시 일로 돌아갑니다. 손에 든 것이 있으면 마저 내려놓고 합니다. */
    cue(act: Exclude<Act, 'work'>) {
      if (held || Math.abs(v.rx - HOME[0]) > 40) return false;
      player.run(
        (function* () {
          yield* acts[act]();
          yield* work();
        })(),
      );
      return true;
    },
    step(dt: number) {
      t += dt;
      player.step(dt);
      s.step(dt);
      if (held) cup = [CX + v.x + v.lean + v.rx - 34, NECK + v.ry + 2];
      for (let i = 0; i < 8; i++) press[i] = Math.max(0, press[i] - dt * 9.5);
      beat += nod ? dt : 0;
      // 등 뒤로 늘어진 목도리 자락. 몸이 기울면 매듭부터 끌려가고 끝은 늦게 따라옵니다.
      const x = v.x + v.lean + v.hx * 0.4;
      const speed = (x - wasX) / Math.max(dt, 0.001);
      wasX = x;
      for (let i = 0; i < 5; i++) {
        const to = -clamp(speed * 0.06, -14, 14) * (0.4 + i * 0.3) + (i ? tail.a[i - 1] * 0.6 : v.lean * 0.12) + Math.sin(t * 0.9 - i * 0.7) * 0.9;
        const w = 13 - i * 1.5;
        tail.w[i] += ((to - tail.a[i]) * w * w - 2 * 0.42 * w * tail.w[i]) * dt;
        tail.a[i] += tail.w[i] * dt;
      }
    },
    draw(p: Painter) {
      const c = (t / 4.3) % 1;
      const air = c < 0.42 ? ease(c / 0.42) : 1 - ease((c - 0.42) / 0.58);
      const late = ((t - 0.28) / 4.3) % 1;
      const lift = late < 0.42 ? ease(late / 0.42) : 1 - ease((late - 0.42) / 0.58);
      const jig = nod || beat % 1 ? Math.max(0, Math.sin(beat * Math.PI * 2 * 1.5)) ** 2 * (nod ? 1 : 0) : 0;
      const [bx, by] = [CX + v.x, NECK + v.y - air * 2.6 + jig * 1.5];
      const bump = press.reduce((a, b) => a + b, 0) * 0.35; // 글쇠를 누를 때 손목을 타고 어깨까지 옅게 전해집니다
      const top = v.lean; // 목 언저리가 기운 만큼
      const arm = (side: 1 | -1) => {
        const L = side < 0;
        const sh: Pt = [bx + side * SHOULDER[0] * v.grow + top * 0.75, by + SHOULDER[1] + (L ? v.shl : v.shr) - air * 1.6];
        const el: Pt = [bx + (L ? v.lex : v.rex) + top * 0.35, NECK + v.y * 0.5 + (L ? v.ley : v.rey) - air];
        const ha: Pt = [CX + v.x * 0.3 + (L ? v.lx : v.rx), NECK + (L ? v.ly : v.ry) + bump * (L ? 0.5 : 0.6)];
        const free = L ? v.lf : v.rf;
        // 손은 책상 위에서는 자판 쪽을 보고, 들면 팔뚝이 뻗는 쪽을 봅니다.
        const dir = Math.atan2(ha[0] - el[0], el[1] - ha[1]) / DEG;
        const grip = L ? 0 : v.grip;
        const deg = lerp(side * lerp(-11, -5, grip), dir, free);
        const [cs, sn] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
        if (free < 0.9) p.sprite('dark', ha[0] + 4, ha[1] - 26, 0, 0.95, 0.62, { alpha: 0.5 * (1 - free) });
        const fist = v.fist * free > 0.05 ? v.fist : 0;
        const open = (1 - fist) * (1 - grip);
        if (open > 0.02)
          for (let i = 0; i < 4; i++) {
            const k = L ? press[i] : press[4 + i];
            const [fx, fy] = [side * (-20 + i * 13.5), lerp(-50, -68, free) - [1, 5, 4, -1][i] + k * 5];
            p.sprite('finger', ha[0] + fx * cs - fy * sn, ha[1] + fx * sn + fy * cs, deg + side * (i - 1.8) * 6, 0.9, lerp(0.6, 0.8, free) - k * 0.14, { alpha: open });
          }
        if (open > 0.02) p.sprite('hand', ha[0], ha[1], deg, side * 0.88, lerp(0.74, 0.95, free), { alpha: open });
        if (grip > 0.02) p.sprite('hand-mouse', ha[0], ha[1] + press[6], deg, side * 0.9, 0.9, { alpha: grip });
        if (fist > 0.02) p.sprite('fist', ha[0], ha[1], deg, side * 0.9, 0.9, { alpha: fist });
        // 손목은 소매 속으로 조금 들어갑니다.
        const cuff: Pt = [ha[0] + sn * 20, ha[1] - cs * 20];
        // 아래팔은 몸보다 멀리 있어 먼저 놓고, 위팔을 그 위에 얹습니다. 팔꿈치는 두 마디가 같은 둥근 끝을 나눠 가져 어떤 각도로 접어도 꺾이지 않습니다.
        const bone = (a: Pt, b: Pt, w: (u: number) => number, from: number, to: number, bow: number) => {
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
          const mid: Pt = [(a[0] + b[0]) / 2 - dy * bow * side, (a[1] + b[1]) / 2 + dx * bow * side];
          return { pts: even([a, ...Array.from({ length: 9 }, (_, i): Pt => { const u = (i + 1) / 10; return [lerp(lerp(a[0], mid[0], u), lerp(mid[0], b[0], u), u), lerp(lerp(a[1], mid[1], u), lerp(mid[1], b[1], u), u)]; }), b], 22), w, from, to, len: Math.hypot(dx, dy) || 1 };
        };
        const over = (a: Pt, b: Pt, by: number): Pt => {
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [b[0] + ((b[0] - a[0]) / d) * by, b[1] + ((b[1] - a[1]) / d) * by];
        };
        const fore = bone(over(cuff, el, 40), cuff, (u) => lerp(46, 32, u), 0.42, 1, 0.03);
        const upper = bone(sh, over(sh, el, 38), (u) => lerp(56, 46, u), 0.05, 0.6, -0.05);
        const total = (q: typeof fore) => q.len;
        p.ribbon('sleeve', fore.pts, (u) => side * fore.w(u) * cap(u * total(fore), 45), { from: fore.from, to: fore.to });
        p.ribbon('sleeve', upper.pts, (u) => side * upper.w(u) * cap((1 - u) * total(upper), 45), { from: upper.from, to: upper.to });
      };
      arm(-1);
      if (!held) arm(1);
      else {
        p.sprite('mug', cup[0], cup[1] + 40, 0);
        arm(1);
      }

      // 등. 아래는 의자에 붙어 있고 위로 갈수록 많이 기웁니다.
      const swell = v.grow + air * 0.009;
      p.plate('torso', [SIZE, 0, 0, SIZE, bx, by + 32], {
        warp: (x, y) => {
          const u = clamp(1 - y / 720);
          const near = Math.exp(-(((y - 150) / 90) ** 2)) * clamp((Math.abs(x) - 60) / 110);
          return [x * lerp(1, swell, u) + (top / SIZE) * u ** 1.3, y + (near * (x < 0 ? v.shl : v.shr)) * 0.7];
        },
      });

      // 목도리 자락, 목에 감은 목도리, 머리
      const nx = bx + top;
      const strip: Pt[] = [[nx + 44, by + 96]];
      let a = 0;
      for (let i = 0; i < 5; i++) {
        a = tail.a[i] - 3 + i * 1.2;
        const [q] = strip.slice(-1);
        strip.push([q[0] + Math.sin(a * DEG) * 47, q[1] + Math.cos(a * DEG) * 47]);
      }
      p.sprite('dark', nx + 40, by + 128, 0, 1.6, 0.9, { alpha: 0.42 });
      p.ribbon('scarf', even(strip, 22), (u) => 27 + u * 6);
      p.sprite('wrap', nx, by + 19, v.tilt * 0.25 + v.lean * 0.05, SIZE * v.grow, SIZE);
      const roll = v.tilt + v.lean * 0.1;
      p.sprite('head', nx + v.hx, by + v.hy - lift * 1.6 + jig * 6 + 4, roll, SIZE * (1 - Math.abs(v.turn) * 0.035), SIZE * (1 - jig * 0.012), {
        warp: (x, y) => [x + v.turn * 9 * clamp(-y / 150), y],
      });
      p.sprite('chair', CX + v.x * 0.4 + v.lean * 0.12, 1572 + v.y * 0.3, 0, 1.02, 1);
    },
  };
}
export type Coder = ReturnType<typeof makeCoder>;
