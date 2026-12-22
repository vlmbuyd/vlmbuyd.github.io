/**
 * 첫 화면의 작업실에서 벌어지는 일. 소개 표지의 나와 고양이(puppet/person.ts, cat.ts)가 책상 앞에 앉아 저마다 다른 대본을 이어 갑니다.
 * 나는 코드를 가장 오래 두드리고, 그 사이에 돌아앉아 손을 흔들고, 오류와 씨름하다 배포에 성공하고, 음악을 듣고, 커피를 마시고, 졸고, 적다 만 종이를 구겨 던집니다.
 * 고양이는 모니터 위에서 지내다가 가끔 자판까지 내려와 일을 방해합니다.
 * 상황이 바뀌면 mood 로 알려 방 전체의 빛깔이 함께 바뀝니다.
 */
import { Cat, type CatPoseName } from '@/app/about/puppet/cat';
import { Player, Springs, clamp, during, ease, lerp, rand, span, type Painter, type Pt, type Script, type Tint } from '@/app/about/puppet/painter';
import { Person, spark, zzz, type Pose } from '@/app/about/puppet/person';
import { SCREENS, Screens } from './screens';

export type Mood = 'calm' | 'bug' | 'win' | 'music' | 'sleep';
export type Act = 'hello' | 'debug' | 'music' | 'sip' | 'doze' | 'stretch' | 'think' | 'toss' | 'cat' | 'spin';

/** 의자에 앉은 몸. 엉덩이는 좌판 위, 발은 바닥에 있습니다. */
const SEAT: Partial<Pose> = { hx: 0, hy: -48, tall: 70, wb: 20, wm: 20, wt: 19, hem: 0, rx: 7, ry: -2, thigh: 46, shin: 40, far: 1.02, ax: 48, ay: -9, aa: 0, ak: 1, bx: 60, by: -9, ba: 0, bk: 1, over: 0, fold: 0 };
/** 화면을 보는 상체 */
const CALM: Partial<Pose> = { tilt: 9, curve: 24, tall: 70, head: 0, neck: 0, eye: 1, smile: 0, yawn: 0, up: 1, gx: 1, gy: 0 };
/** 자판 위의 두 손 */
const KEYS: Partial<Pose> = { mx: 47, my: -81, ma: 4, mk: 1, nx: 57, ny: -86, na: 2, nk: 1 };
const LIGHT: Tint = [9, 8.2, 6.4]; // 어두운 벽 위에 밝게 긋는 선
const MUG: Pt = [104, -72];
const BIN: Pt = [-68, 0];
const HOME = 138; // 고양이가 앉는 모니터 위

/** 모니터 윗선. 고양이가 딛고 섭니다. */
const ledge = (name: 'main' | 'top') => {
  const [a, b] = SCREENS[name];
  return (x: number) => lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])) - 2.8;
};
const MAIN = ledge('main');
const TOP = ledge('top');

export class Desk {
  me = new Person({ head: 'head', scarf: true }, 1, { ...SEAT, ...CALM, ...KEYS });
  cat = new Cat();
  screens = new Screens();
  private mine = new Player();
  private its = new Player();
  private chair = new Springs({ x: 0, lean: 0, sink: 0 });
  private shake = { main: 0, top: 0 }; // 고양이가 뛰어내려 모니터가 흔들리는 정도
  private shakeV = { main: 0, top: 0 };
  private t = 0;
  private flash = { at: -9, x: 0, y: 0 };
  private notes = -1;
  private sleepy = -1;
  private fan = 0;
  private mugIn: 'desk' | 'hand' = 'desk';
  private paper = { on: 0, lines: 0 }; // 책상 위에 적는 종이
  private ball: { at: number; from: Pt; miss: boolean } | null = null;
  private litter = -99; // 빗나간 종이가 바닥에 떨어진 때
  private catOnDesk = false;
  private visiting = false; // 고양이가 자판까지 내려와 있는 동안
  private petted = false;
  private look = 0;
  private queue: Act[] = ['hello', 'debug', 'cat', 'music', 'toss', 'sip', 'stretch', 'doze', 'think', 'spin'];
  private last: Act | '' = '';

  constructor(private on: { mood?: (m: Mood) => void } = {}) {
    const { me, cat } = this;
    me.type = 1;
    me.struck = () => this.look <= 0 && this.screens.type();
    me.lap = (p) => {
      // 책상은 다리보다 앞, 손보다 뒤에 놓입니다. 의자가 구르거나 돌아도 책상은 제자리에 있습니다.
      const flip = Math.sign(me.turned || 1) * Math.max(0.16, Math.abs(me.turned));
      p.group(-me.x / flip, 0, 0, 1 / flip, 1, () => this.desk(p));
    };
    [cat.x, cat.y] = [HOME, MAIN(HOME)];
    cat.s.set({ ...this.catSit });
    this.mine.run(this.typing(2.6));
    this.its.run(this.catRest(4));
  }

  // ── 나 ──
  private settle(sec = 0.6, fast = 1) {
    const { me } = this;
    me.to({ ...CALM, ...KEYS, ax: SEAT.ax, ay: SEAT.ay, aa: 0, bx: SEAT.bx, by: SEAT.by, ba: 0 }, sec);
    me.hand = me.farHand = 'hand-type';
    me.type = fast;
  }
  /** 두드리는 동안에도 가만있지 않습니다. 화면에 다가가고, 다른 모니터를 힐끗 보고, 발을 바꿉니다. */
  private *typing(sec: number): Script {
    const { me } = this;
    this.settle();
    for (let left = sec; left > 0; ) {
      const now = Math.min(left, rand(1.3, 2.4));
      yield now;
      left -= now;
      if (left <= 0) break;
      const r = Math.random();
      if (r < 0.34) me.to({ tilt: 14, head: 3, neck: -1 }, 0.7);
      else if (r < 0.6) me.to({ tilt: 7, head: -9, gy: -1 }, 0.5); // 위 화면을 힐끗
      else if (r < 0.8) me.to({ ax: 56, bx: 52, tilt: 10, head: 1, gy: 0 }, 0.6);
      else me.to({ up: 0, head: 8, tilt: 11 }, 0.4); // 자판을 내려다봅니다
      yield Math.min(1.1, left);
      left -= 1.1;
      me.to({ ...CALM, ax: SEAT.ax, bx: SEAT.bx }, 0.6);
    }
  }
  private next() {
    let name = this.queue.shift();
    if (!name) {
      const names = (['debug', 'music', 'sip', 'doze', 'stretch', 'think', 'toss', 'cat', 'spin', 'hello'] as Act[]).filter((n) => n !== this.last);
      this.queue = names.sort(() => Math.random() - 0.5);
      name = this.queue.shift()!;
    }
    this.last = name;
    const act = this.acts[name];
    const self = this;
    return (function* (): Script {
      yield* act();
      yield* self.typing(rand(4, 7));
    })();
  }
  private acts: Record<Act, () => Script> = {
    hello: () => this.hello(),
    debug: () => this.debug(),
    music: () => this.music(),
    sip: () => this.sip(),
    doze: () => this.doze(),
    stretch: () => this.stretch(),
    think: () => this.think(),
    toss: () => this.toss(),
    cat: () => this.catCall(),
    spin: () => this.spin(),
  };
  /** 정해 둔 장면을 바로 틉니다. 하던 일의 뒷정리부터 합니다. */
  cue(name: Act) {
    if (this.visiting) return; // 고양이가 내려와 있을 때는 끝까지 봅니다
    this.tidy();
    this.queue = [name, ...this.queue.filter((n) => n !== name)];
    this.mine.run(this.next());
  }
  private tidy() {
    const { me, screens } = this;
    this.notes = this.sleepy = -1;
    screens.bugOn = screens.musicOn = screens.mash = false;
    this.mugIn = 'desk';
    this.paper.on = 0;
    me.hold = null;
    me.face = 1;
    me.type = 0;
    me.to({ phones: 0 }, 0.4);
    this.chair.to({ x: 0, lean: 0 }, 0.6);
    this.on.mood?.('calm');
  }

  /** 발로 바닥을 밀어 의자를 굴립니다. 발은 바닥에 붙은 채 몸만 물러납니다. */
  private *push(x: number, sec = 0.7): Script {
    const { me, chair } = this;
    const gone = x - chair.v.x;
    chair.to({ x }, sec);
    me.to({ ax: clamp(SEAT.ax! - gone, 26, 74), bx: clamp(SEAT.bx! - gone, 34, 84), tilt: gone < 0 ? 2 : 15 }, sec);
    yield sec * 0.75;
    me.to({ ax: SEAT.ax, bx: SEAT.bx, tilt: 7 }, 0.5);
    yield 0.25;
  }

  /** 이쪽으로 돌아앉아 손을 흔듭니다. */
  private *hello(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ head: -8, gx: -0.6, smile: 0.2 }, 0.35); // 누가 왔나
    yield 0.5;
    yield* this.push(-16, 0.55);
    me.to({ mx: 30, my: -72, ma: 30, nx: 38, ny: -74, ax: 40, bx: 48, ay: -13, by: -12, head: 0 }, 0.35);
    yield 0.18;
    me.face = -1;
    yield 0.42;
    me.to({ ay: SEAT.ay, by: SEAT.by, up: 1, gx: 0.9, gy: 0.1, smile: 1, head: -7, tilt: 3 }, 0.4);
    me.hand = 'hand-open';
    me.to({ mx: 42, my: -138, ma: -70, mk: 1, nx: 34, ny: -66, na: 30 }, 0.5, 0.18);
    yield 0.5;
    for (let i = 0; i < 7; i++) {
      me.to({ mx: i % 2 ? 52 : 37, my: i % 2 ? -136 : -140, ma: i % 2 ? -48 : -92, head: i % 2 ? -4 : -9 }, 0.26);
      yield 0.25;
    }
    me.to({ mx: 30, my: -72, ma: 30 }, 0.45);
    yield 0.5;
    me.wink();
    yield 0.35;
    me.hand = 'hand-type';
    me.to({ ay: -13, by: -12, smile: 0.5, head: 0 }, 0.3);
    me.face = 1;
    yield 0.45;
    me.to({ ay: SEAT.ay, by: SEAT.by }, 0.3);
    yield* this.push(0, 0.55);
    me.to({ smile: 0 }, 0.8);
  }

  /** 두드리다 오류를 만나 머리를 감싸 쥐고, 다시 달려들어 고치고, 배포되면 두 팔을 번쩍 듭니다. */
  private *debug(): Script {
    const { me, screens, cat } = this;
    this.settle(0.4, 1.7);
    me.to({ tilt: 14, head: 2 }, 0.5);
    yield 1.6;
    me.type = 0;
    screens.bugOn = true;
    this.on.mood?.('bug');
    this.pop(40, -176);
    me.to({ tilt: -3, curve: 14, head: -10, eye: 1.15, neck: -1, mx: 40, my: -92, nx: 48, ny: -96 }, 0.24, 0.3);
    this.chair.to({ lean: -5 }, 0.3, 0.2);
    yield 1;
    [me.hand, me.farHand] = ['hand-open', 'hand-open'];
    me.to({ mx: -5, my: -146, ma: -58, mk: -1, nx: 10, ny: -152, na: -70, nk: 1, tilt: 13, curve: 28, head: 15, up: 0, eye: 0.7, gx: 0 }, 0.55); // 머리를 감싸 쥐고
    this.chair.to({ lean: 0 }, 0.5);
    yield 0.7;
    for (let i = 0; i < 6; i++) {
      me.to({ head: i % 2 ? 11 : 18, mx: i % 2 ? -8 : -3 }, 0.2);
      yield 0.2;
    }
    yield 0.5;
    [me.hand, me.farHand] = ['hand-fist', 'hand-type'];
    me.to({ mx: 30, my: -104, ma: -82, mk: 1, nx: 57, ny: -84, na: 4, tilt: 17, head: -4, up: 1, gx: 1, gy: 0.2, eye: 1 }, 0.6); // 화면에 바짝 다가가 읽어 내려갑니다
    yield 0.9;
    for (const [gy, h] of [[-1, -7], [0, -3], [1, 1]]) {
      me.to({ gy, head: h }, 0.5);
      yield 0.55;
    }
    this.pop(48, -172);
    me.to({ tilt: 5, head: -6, eye: 1.15 }, 0.22, 0.35);
    yield 0.6;
    this.settle(0.4, 2);
    me.to({ tilt: 15, head: 3 }, 0.4);
    yield 2.3;
    me.type = 0;
    screens.bugOn = false;
    me.hand = 'hand-fist';
    me.to({ mx: 56, my: -100, ma: 30, tilt: 8, head: -4 }, 0.26);
    yield 0.3;
    me.to({ mx: 58, my: -80, ma: 14, tilt: 13 }, 0.1); // 엔터를 힘껏
    this.shakeV.main += 9;
    yield 0.35;
    screens.won = this.t;
    screens.commit();
    this.on.mood?.('win');
    if (!this.visiting) {
      cat.press(-3);
      cat.flick();
    }
    [me.hand, me.farHand] = ['hand-open', 'hand-open'];
    me.to({ mx: 20, my: -172, ma: -98, mk: 1, nx: 44, ny: -170, na: -78, nk: 1, tilt: -5, curve: 8, head: -15, up: 0, eye: 0, smile: 1, tall: 73 }, 0.34, 0.25);
    this.chair.to({ lean: -7 }, 0.4, 0.2);
    yield 0.55;
    for (let i = 0; i < 5; i++) {
      me.to({ my: i % 2 ? -172 : -160, ny: i % 2 ? -170 : -158, hy: i % 2 ? -52 : -47, tilt: i % 2 ? -6 : -2 }, 0.17);
      yield 0.18;
    }
    me.to({ hy: SEAT.hy }, 0.2);
    yield 0.5;
    [me.hand, me.farHand] = ['hand-fist', 'hand-type'];
    me.to({ ...CALM, up: 0, eye: 0, smile: 1, head: -6, mx: 40, my: -112, ma: -76, nx: 40, ny: -76, na: 30 }, 0.5);
    this.chair.to({ lean: 0 }, 0.5);
    yield 1;
    this.on.mood?.('calm');
  }

  /** 헤드폰을 쓰고 박자를 타며 두드립니다. */
  private *music(): Script {
    const { me, screens } = this;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-open', 'hand-open'];
    me.to({ mx: -9, my: -150, ma: -66, mk: -1, nx: 4, ny: -154, na: -70, head: -3, up: 0, tilt: 5 }, 0.6);
    yield 0.6;
    me.to({ phones: 1 }, 0.5, 0.18);
    yield 0.6;
    this.on.mood?.('music');
    screens.musicOn = true;
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    me.to({ mx: 30, my: -74, ma: 24, mk: 1, nx: 42, ny: -80, na: 14, tilt: -2, curve: 16, eye: 0, smile: 0.8, head: -9 }, 0.8);
    this.chair.to({ lean: -5 }, 0.8);
    yield 0.8;
    this.notes = this.t;
    const beat = 0.44;
    for (let i = 0; i < 10; i++) {
      const a = i % 2;
      me.to({ head: a ? -4 : -14, tilt: a ? 0 : -3, aa: a ? -16 : 0, mx: a ? 33 : 28 }, beat); // 눈을 감고 발로 박자를 맞춥니다
      yield beat;
    }
    this.settle(0.5, 1.6);
    this.chair.to({ lean: 0 }, 0.6);
    me.to({ smile: 0.6 }, 0.4);
    yield 0.3;
    for (let i = 0; i < 26; i++) {
      const a = i % 2;
      me.to({ head: a ? 4 : -4, tilt: a ? 12 : 9.5, aa: a ? -14 : 0, smile: i % 8 < 5 ? 0.6 : 0.2 }, beat * 0.7);
      yield beat * 0.75;
    }
    this.notes = -1;
    screens.musicOn = false;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-open', 'hand-open'];
    me.to({ mx: -9, my: -150, ma: -66, mk: -1, nx: 4, ny: -154, na: -70, up: 0, aa: 0 }, 0.5);
    yield 0.5;
    me.to({ phones: 0 }, 0.5);
    this.on.mood?.('calm');
    yield 0.5;
  }

  private *sip(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ gx: 1, gy: 1, head: 4 }, 0.35);
    yield 0.3;
    me.to({ mx: MUG[0] - 23, my: MUG[1] - 5, ma: 4, tilt: 27, curve: 26, head: -4, arm: 1.16 }, 0.7); // 모니터 앞의 잔에 손을 뻗어
    yield 0.75;
    me.hand = 'hand-fist';
    this.mugIn = 'hand';
    me.hold = (p) => p.group(17, 1, -me.wrist - 34 * clamp(me.v.neck), 1, 1, () => p.sprite('mug', 0, 6));
    me.to({ mx: 46, my: -104, ma: -24, tilt: 6, curve: 22, head: 0, arm: 1 }, 0.8);
    yield 0.85;
    me.to({ up: 0, eye: 0, head: -4 }, 0.4); // 후 하고 식히고
    yield 0.8;
    me.to({ mx: 21, my: -113, ma: -40, head: -11, tilt: 2, neck: 1 }, 0.55);
    yield 1.5;
    me.to({ mx: 44, my: -100, ma: -20, head: 1, eye: 0, smile: 1, neck: 0 }, 0.6);
    yield 1.3;
    me.to({ mx: MUG[0] - 23, my: MUG[1] - 5, ma: 4, tilt: 27, curve: 26, head: -2, smile: 0.3, up: 1, eye: 1, arm: 1.16 }, 0.85);
    yield 0.9;
    this.mugIn = 'desk';
    me.hold = null;
    me.hand = 'hand-type';
    me.to({ arm: 1 }, 0.5);
  }

  /** 턱을 괴고 버티다 결국 책상에 엎드립니다. 방도 함께 어두워집니다. */
  private *doze(): Script {
    const { me, screens } = this;
    me.type = 0;
    me.hand = 'hand-fist';
    me.to({ mx: 32, my: -105, ma: -84, mk: 1, tilt: 15, head: 3, up: 0, eye: 0.35, nx: 54, ny: -80, na: 6 }, 0.8);
    yield 1.4;
    me.to({ head: 12, eye: 0.05, tilt: 18, my: -102 }, 1.4);
    yield 1.4;
    me.to({ head: -4, eye: 0.7, tilt: 12, my: -106 }, 0.35, 0.3); // 아차
    yield 0.8;
    me.to({ head: 10, eye: 0 }, 1.3);
    yield 1.2;
    this.on.mood?.('sleep');
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    me.to({ mx: 60, my: -78, ma: 6, nx: 70, ny: -82, na: 0, tilt: 40, curve: 46, head: 26, eye: 0, hx: -4 }, 1.6);
    yield 1.7;
    this.sleepy = this.t;
    for (let i = 0; i < 5; i++) {
      me.to({ tilt: i % 2 ? 40 : 38.4, head: i % 2 ? 26 : 25 }, 1.4);
      yield 1.35;
    }
    this.sleepy = -1;
    this.pop(70, -158);
    screens.commit();
    this.on.mood?.('calm');
    me.to({ hx: SEAT.hx, tilt: -2, curve: 12, head: -13, eye: 1.1, up: 1, gx: 1, mx: 44, my: -84, nx: 52, ny: -86 }, 0.24, 0.3);
    yield 0.8;
    me.hand = 'hand-fist'; // 눈을 비빕니다
    me.to({ mx: 30, my: -119, ma: -112, up: 0, eye: 0, head: 5, tilt: 7, curve: 24 }, 0.45);
    yield 0.45;
    for (let i = 0; i < 5; i++) {
      me.to({ mx: 28 + (i % 2) * 4, my: -121 + (i % 2) * 3 }, 0.17);
      yield 0.17;
    }
  }

  private *stretch(): Script {
    const { me, chair } = this;
    me.type = 0;
    yield* this.push(-26, 0.75);
    [me.hand, me.farHand] = ['hand-fist', 'hand-fist'];
    me.to({ mx: 34, my: -100, nx: 42, ny: -98, tilt: 12, head: 6, up: 0, eye: 0.4 }, 0.4);
    yield 0.4;
    me.to({ mx: 30, my: -170, ma: -80, mk: 1, nx: 44, ny: -167, na: -72, tilt: -12, curve: 0, tall: 74, head: -17, eye: 0, yawn: 1, neck: -1, ax: 66, aa: -24, bx: 76, ba: -22 }, 1);
    chair.to({ lean: -13 }, 1);
    yield 1.1;
    for (let i = 0; i < 4; i++) {
      me.to({ tilt: -13 - i * 0.8, mx: 27 - i * 2, nx: 41 - i * 2 }, 0.36);
      yield 0.36;
    }
    me.to({ yawn: 0 }, 0.4);
    yield 0.3;
    me.to({ mx: 34, my: -70, ma: 40, nx: 42, ny: -72, na: 34, tilt: 6, curve: 22, tall: 70, head: 2, neck: 0, ax: SEAT.ax, aa: 0, bx: SEAT.bx, ba: 0 }, 0.7);
    chair.to({ lean: 0 }, 0.7, 0.15);
    yield 0.65;
    for (const h of [-9, 9, -6]) {
      me.to({ head: h }, 0.34); // 목을 풀고
      yield 0.34;
    }
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    yield* this.push(0, 0.65);
  }

  private *think(): Script {
    const { me } = this;
    me.type = 0;
    me.hand = 'hand-fist';
    me.to({ mx: 29, my: -104, ma: -82, tilt: 5, curve: 18, head: -9, up: 1, gx: 0.4, gy: -1, nx: 56, ny: -81, na: 6 }, 0.8);
    this.chair.to({ lean: -5 }, 0.8);
    yield 1.6;
    me.to({ gx: -0.7, head: -13 }, 0.5);
    yield 1.4;
    me.to({ gx: 0.5, head: -5, tilt: 7 }, 0.7);
    yield 1.2;
    this.pop(50, -178);
    this.chair.to({ lean: 0 }, 0.4);
    me.to({ tilt: 4, head: -10, eye: 1.15, gx: 1, gy: 0, mx: 42, my: -146, ma: -78 }, 0.28, 0.3); // 떠올랐다
    yield 0.8;
    this.settle(0.4, 2);
    me.to({ tilt: 14, head: 2, smile: 0.5 }, 0.4);
    yield 2.6;
  }

  /** 종이에 끄적이다 고개를 젓고, 구겨서 뒤쪽 휴지통으로 던집니다. 세 번에 한 번은 빗나갑니다. */
  private *toss(): Script {
    const { me, paper } = this;
    me.type = 0;
    paper.on = 1;
    paper.lines = 0;
    me.hold = (p) => p.sprite('pencil', 9, 4, 24, 0.95);
    me.to({ up: 0, head: 11, tilt: 15, nx: 42, ny: -78, na: 12 }, 0.5);
    for (let i = 0; i < 24; i++) {
      me.to({ mx: 46 + Math.abs(((i * 0.37) % 2) - 1) * 12, my: -79 - (i % 2) * 1.6, ma: 24 }, 0.13);
      paper.lines = i / 24;
      yield 0.12;
    }
    me.to({ tilt: 6, head: -4 }, 0.5);
    yield 0.7;
    for (const h of [3, -7, 3, -5]) {
      me.to({ head: h }, 0.24); // 이게 아닌데
      yield 0.22;
    }
    me.hold = null;
    [me.hand, me.farHand] = ['hand-fist', 'hand-fist'];
    me.to({ mx: 46, my: -84, ma: 0, nx: 54, ny: -84, head: 8, tilt: 11 }, 0.3);
    yield 0.3;
    paper.on = 0;
    me.hold = (p) => p.sprite('ball', 13, 0, this.t * 40, 1.2);
    for (let i = 0; i < 5; i++) {
      me.to({ mx: i % 2 ? 44 : 49, my: -98 + (i % 2) * 3, nx: i % 2 ? 58 : 53, ny: -98, na: i % 2 ? 150 : 170 }, 0.14); // 꼭꼭 뭉쳐서
      yield 0.14;
    }
    me.to({ mx: 48, my: -116, ma: -50, mk: 1, nx: 56, ny: -81, na: 6, tilt: 13, head: 2, up: 1, gx: 0 }, 0.36);
    yield 0.42;
    me.to({ mx: -8, my: -156, ma: -140, mk: 1, tilt: -4, head: -8, gx: -1 }, 0.26); // 어깨 너머로
    this.chair.to({ lean: -5 }, 0.25);
    yield 0.2;
    const miss = Math.random() < 0.34;
    this.ball = { at: this.t, from: [me.x - 18, -166], miss };
    me.hold = null;
    me.hand = 'hand-open';
    yield 0.3;
    this.chair.to({ lean: 0 }, 0.4);
    me.to({ mx: 30, my: -76, ma: 30, nx: 38, ny: -76, ay: -13, by: -12, tilt: 5, head: 0 }, 0.4);
    me.face = -1; // 들어갔나 돌아봅니다
    yield 0.5;
    if (miss) {
      this.litter = this.t;
      me.to({ ay: SEAT.ay, by: SEAT.by, head: 13, tilt: 13, curve: 32, up: 0, eye: 0.6 }, 0.6);
      yield 1.1;
    } else {
      this.pop(BIN[0], -50);
      me.hand = 'hand-fist';
      me.to({ ay: SEAT.ay, by: SEAT.by, mx: 40, my: -120, ma: -78, smile: 1, head: -8, tilt: 1 }, 0.3, 0.3);
      yield 0.3;
      me.to({ my: -106 }, 0.16);
      yield 0.17;
      me.to({ my: -120 }, 0.16, 0.2);
      yield 0.7;
    }
    me.hand = me.farHand = 'hand-type';
    me.to({ mx: 30, my: -76, ma: 30, ay: -13, by: -12, up: 1 }, 0.35);
    yield 0.2;
    me.face = 1;
    yield 0.5;
  }

  /** 의자를 밀고 한 바퀴 돕니다. */
  private *spin(): Script {
    const { me } = this;
    me.type = 0;
    yield* this.push(-24, 0.6);
    me.to({ mx: 26, my: -66, ma: 36, nx: 36, ny: -68, na: 34, ax: 38, ay: -20, aa: 14, bx: 46, by: -18, ba: 14, up: 0, eye: 0, smile: 1, head: -12, tilt: -2, curve: 14 }, 0.4);
    yield 0.3;
    for (let i = 0; i < 4; i++) {
      me.face *= -1;
      me.to({ head: i % 2 ? -15 : -9 }, 0.3);
      yield 0.3 + i * 0.05;
    }
    me.to({ ax: SEAT.ax, ay: SEAT.ay, aa: 0, bx: SEAT.bx, by: SEAT.by, ba: 0, tilt: 9, head: 7 }, 0.4);
    yield 0.4;
    for (const h of [-7, 8, -3]) {
      me.to({ head: h, tilt: 9 + h * 0.3 }, 0.36); // 어질
      yield 0.34;
    }
    yield* this.push(0, 0.6);
  }

  /** 고양이가 자판까지 내려와 엉뚱한 글자를 찍습니다. 두 손을 들어 비켜 주고, 쓰다듬어 돌려보냅니다. */
  private *catCall(): Script {
    const { me, screens } = this;
    this.visiting = true;
    this.petted = false;
    this.catRun(this.visit());
    me.to({ gy: -0.8, head: -7 }, 0.4);
    me.type = 0.6;
    while (!this.catOnDesk) yield 0.05;
    me.to({ gy: 0.4, head: 0 }, 0.4);
    while (this.cat.x > 104) yield 0.05;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-open', 'hand-open'];
    me.to({ mx: 33, my: -108, ma: -66, nx: 44, ny: -112, na: -64, tilt: 0, curve: 14, head: -3, gy: 0.8, eye: 1.1 }, 0.4, 0.2); // 어어
    this.chair.to({ lean: -4 }, 0.4);
    while (!screens.mash) yield 0.05;
    yield 1.9;
    me.to({ up: 0, eye: 0, head: 9, smile: 0.4, tilt: 5 }, 0.5); // 후 웃고
    yield 0.8;
    this.chair.to({ lean: 0 }, 0.5);
    me.farHand = 'hand-type';
    me.to({ mx: 60, my: -124, ma: 14, nx: 34, ny: -76, na: 30, tilt: 13, curve: 24, head: 3, smile: 1 }, 0.6);
    yield 0.6;
    for (let i = 0; i < 7; i++) {
      me.to(i % 2 ? { mx: 60, my: -124, ma: 8 } : { mx: 66, my: -118, ma: 34 }, 0.48);
      this.cat.to({ ha: i % 2 ? -9 : 5, hy: i % 2 ? -5 : -3, happy: 1, eye: 0, ears: i % 2 ? 0.2 : 0.7, pitch: -0.8 }, 0.44);
      yield 0.48;
    }
    this.petted = true;
    screens.mash = false;
    me.to({ mx: 40, my: -96, ma: -20, tilt: 7, up: 1, eye: 1, gy: -0.6, gx: 1, smile: 0.7 }, 0.5);
    while (this.visiting) yield 0.05;
    me.to({ smile: 0 }, 0.6);
  }

  // ── 고양이 ──
  private catSit = { bk: 0, yaw: 0, pitch: 0.2, ears: 0, eye: 1, happy: 0, yawn: 0, ha: 0, tl: 32, rx: -5, ry: -9.6, cx: 4.6, cy: -21, arch: -9, wr: 9.8, wm: 9.2, wc: 6.6, th: 8, tx: 1.5, ty: 1.6, hx: 2.6, hy: -5, legs: 1, ax: 9.5, ay: 0, bx: 6.5, by: 0, ex: 5, ey: 0, fx: 0, fy: 0, ta: -192, tc: 74 };
  private catRun(script: Script) {
    this.cat.pace = 0;
    this.cat.prey = null;
    this.cat.lick = 0;
    this.cat.wag = 1;
    this.its.run(script);
  }
  private *pose(name: CatPoseName, sec: number, hold: number): Script {
    this.cat.to(name, sec);
    yield hold;
  }
  private *catRest(sec: number): Script {
    const { cat } = this;
    if (Math.random() < 0.5) {
      yield* this.pose('sit', 0.7, 0.3);
      cat.to({ yaw: rand(-10, 8) }, 0.6); // 이쪽을 봅니다
      yield sec * 0.6;
      cat.greet();
      yield sec * 0.4;
    } else {
      yield* this.pose('loaf', 0.8, 0.4);
      cat.to({ yaw: rand(-6, 10), ta: 100, tc: 20, tl: 38 }, 0.8); // 꼬리를 모니터 아래로 늘어뜨립니다
      yield sec;
    }
  }
  private *turn(to: number): Script {
    const { cat } = this;
    const face = to > cat.x ? 1 : -1;
    if (face === cat.face) return;
    cat.to({ yaw: 4 }, 0.2);
    yield 0.12;
    cat.face = face;
    cat.to({ yaw: 27 }, 0.35);
    yield 0.2;
  }
  private *walk(to: number, along: ((x: number) => number) | null, pace = 26): Script {
    const { cat } = this;
    cat.to('stand', 0.45);
    yield 0.3;
    yield* this.turn(to);
    cat.track = along;
    const side = cat.face;
    while ((to - cat.x) * side > 0.6) {
      cat.pace = Math.min(pace, (to - cat.x) * side * 3 + 4);
      yield 0.02;
    }
    cat.pace = 0;
    yield 0.2;
  }
  private *hop(x: number, y: number, over = 10, lands?: 'main' | 'top'): Script {
    const { cat } = this;
    if (Math.abs(x - cat.x) > 4) yield* this.turn(x);
    cat.track = null;
    cat.to('crouch', 0.32);
    cat.to({ pitch: y < cat.y - 8 ? -1.5 : 1 }, 0.25);
    yield 0.34;
    cat.wiggle = 0.8;
    yield 0.5;
    cat.wiggle = 0;
    cat.press(2.2);
    yield 0.09;
    cat.press(-3);
    cat.to('leap', 0.17);
    const sec = cat.leap(x, y, over);
    yield sec * 0.44;
    cat.to('tuck', sec * 0.4);
    yield sec * 0.26;
    cat.to('reach', 0.18);
    yield sec * 0.3 + 0.01;
    cat.press(2.8);
    cat.to('crouch', 0.17, 0.12);
    if (lands) this.shakeV[lands] += 26;
    yield 0.22;
  }
  /** 모니터에서 책상으로 내려와 자판 위로 걸어옵니다. */
  private *visit(): Script {
    const { cat, screens } = this;
    if (cat.y < -170) yield* this.hop(HOME, MAIN(HOME), 6, 'main');
    yield* this.walk(116, MAIN);
    cat.to({ pitch: 1.2, ha: 10, cy: -16.5, hy: -3 }, 0.4); // 아래를 내려다보고
    yield 0.7;
    this.catOnDesk = true;
    yield* this.hop(112, -73, 6);
    yield* this.walk(84, () => -76, 22);
    screens.mash = true;
    for (let i = 0; i < 9; i++) {
      cat.to(i % 2 ? { ax: 10, ay: 0, bx: 6, by: -4 } : { ax: 10, ay: -4, bx: 6, by: 0 }, 0.16); // 자판을 꾹꾹 밟습니다
      for (let j = 0; j < 3; j++) {
        screens.type();
        yield 0.07;
      }
    }
    cat.to('sit', 0.6);
    cat.to({ yaw: 10, pitch: -0.6 }, 0.5); // 뭐, 하고 올려다봅니다
    while (!this.petted) yield 0.05;
    cat.to({ happy: 0, eye: 1, ears: 0 }, 0.3);
    yield 0.4;
    yield* this.walk(104, () => -74, 34);
    yield* this.hop(128, MAIN(128), 8, 'main');
    this.catOnDesk = false;
    this.visiting = false;
    yield* this.walk(HOME, MAIN, 22);
    yield* this.catRest(3);
  }
  private nextCat() {
    const { cat } = this;
    const self = this;
    const all: (() => Script)[] = [
      function* () { // 화면 속에서 깜박이는 커서를 노립니다
        yield* self.walk(124, MAIN);
        cat.to('crouch', 0.5);
        for (let t = 0; t < 1.2; t += 0.04) {
          cat.prey = self.screens.caret;
          yield 0.04;
        }
        for (let i = 0; i < 5; i++) {
          cat.to(i % 2 ? { ax: 17, ay: 4 } : { ax: 21, ay: 22, cx: 9 }, 0.14);
          yield i % 2 ? 0.34 : 0.18;
        }
        cat.prey = null;
        cat.to('sit', 0.6);
        cat.to({ ha: 13 }, 0.4);
        yield 1.2;
        yield* self.walk(HOME, MAIN);
      },
      function* () { // 앞발을 핥아 얼굴을 닦습니다
        yield* self.pose('sit', 0.75, 0.8);
        cat.to({ ax: 15, ay: -20, bx: 8, ha: 9, pitch: 1.2, eye: 0, happy: 1, yaw: 34 }, 0.5);
        yield 0.45;
        cat.lick = 1;
        yield 2.4;
        cat.lick = 0;
        for (let i = 0; i < 4; i++) {
          cat.to({ ax: 15, ay: -38, ha: -6, hy: -4 }, 0.34);
          yield 0.32;
          cat.to({ ax: 17, ay: -25, ha: 12, hy: -3, ears: 0.5 }, 0.34);
          yield 0.32;
        }
      },
      function* () { // 위 모니터까지 올라가 방을 내려다봅니다
        yield* self.walk(158, MAIN);
        cat.to({ pitch: -1.6, ha: -10 }, 0.4);
        yield 0.7;
        yield* self.hop(224, TOP(224), 12, 'top');
        yield* self.walk(240, TOP, 18);
        yield* self.pose('sit', 0.6, 0.8);
        cat.to({ yaw: -20, pitch: 1 }, 0.6);
        yield 1.4;
        cat.to('loaf', 0.8);
        cat.to({ ta: 100, tc: 16, tl: 38 }, 0.8);
        yield 5;
        yield* self.walk(216, TOP, 18);
        cat.to({ pitch: 1.2, ha: 10 }, 0.4);
        yield 0.5;
        yield* self.hop(150, MAIN(150), 6, 'main');
        yield* self.walk(HOME, MAIN, 18);
      },
      function* () { // 낮잠
        yield* self.pose('loaf', 0.8, 1);
        cat.to({ yawn: 1, pitch: -1, ears: 0.6, eye: 0 }, 0.5);
        yield 0.9;
        cat.to({ yawn: 0, pitch: 0.2, ears: 0 }, 0.4);
        yield 0.6;
        cat.wag = 0.2;
        yield* self.pose('sleep', 1.7, 7);
        cat.flick();
        yield 0.5;
        cat.wag = 1;
        yield* self.pose('stand', 0.6, 0.5);
        yield* self.pose('stretch', 0.8, 1.2);
        yield* self.pose('stand', 0.6, 0.3);
      },
    ];
    const n = this.order.shift() ?? 0;
    this.order.push(n);
    return (function* (): Script {
      yield* all[n]();
      yield* self.catRest(rand(4, 7));
    })();
  }
  private order = [0, 1, 2, 3];

  private pop(x: number, y: number) {
    this.flash = { at: this.t, x, y };
  }
  /** 마우스가 움직이면 고양이가 눈으로 좇고, 나도 하던 일을 잠깐 멈추고 그쪽을 봅니다. (x, y)는 그림 속 자리입니다. */
  watch(x: number, y: number) {
    const { me, cat } = this;
    if (!this.visiting && !cat.flying && !cat.pace && cat.s.v.eye > 0.6 && cat.lick < 0.5) {
      cat.prey = [x, y];
      this.seen = 1.4;
    }
    if (!this.look && me.type !== 1) return;
    if (x < 40) return; // 등 뒤는 돌아보지 않습니다
    if (!this.look) me.wink();
    this.look = 1.2;
    me.type = 0;
    const [dx, dy] = [x - 36, y + 132];
    const far = Math.hypot(dx, dy) || 1;
    me.to({ up: 1, gx: dx / far, gy: dy / far }, 0.16);
    me.to({ head: clamp((Math.atan2(dy, dx + 60) * 180) / Math.PI * 0.36 - 2, -17, 9) }, 0.6);
  }
  private seen = 0;

  step(dt: number) {
    this.t += dt;
    const { me, cat, screens, chair } = this;
    if (this.look > 0 && (this.look -= dt) <= 0) {
      this.look = 0;
      this.settle(0.6);
    }
    if (this.seen > 0 && (this.seen -= dt) <= 0) cat.prey = null;
    if (!this.look) this.mine.step(dt);
    this.its.step(dt);
    if (!this.mine.busy) this.mine.run(this.next());
    if (!this.its.busy) this.catRun(this.nextCat());
    chair.step(dt);
    me.x = chair.v.x;
    screens.dim += ((this.sleepy > 0 ? 1 : 0) - screens.dim) * (1 - Math.exp(-dt * 1.6));
    for (const k of ['main', 'top'] as const) {
      this.shakeV[k] += (-this.shake[k] * 240 - this.shakeV[k] * 9) * dt;
      this.shake[k] += this.shakeV[k] * dt;
    }
    this.fan += dt * (me.type > 1.2 ? 620 : 260);
    screens.step(dt);
    me.step(dt);
    cat.step(dt);
  }

  // ── 그리기 ──
  draw(p: Painter) {
    const { me, cat, t, chair } = this;
    this.lamplight(p);
    p.sprite('bin-back', ...BIN);
    this.flying(p);
    p.sprite('bin', ...BIN);
    if (t - this.litter < 40) p.sprite('ball', BIN[0] + 26, -4, 20, 1.2 * (1 - span(t - this.litter, 38, 40)) * +(t > this.litter + 0.1));
    const flip = Math.sign(me.turned || 1) * Math.max(0.3, Math.abs(me.turned));
    p.sprite('chair-base', me.x, 0);
    p.group(me.x, -36 + (me.v.hy + 48) * 0.3, 0, flip, 1, () => {
      p.sprite('chair-back', -21, 0, chair.v.lean - 3);
      p.sprite('chair-seat', 1, 1);
    });
    me.draw(p);
    if (!this.catOnDesk) cat.draw(p);
    if (this.sleepy > 0) p.group(74, -138, 0, 1.2, 1.2, () => zzz(p, 0, 0, t - this.sleepy, LIGHT));
    if (this.notes > 0) this.tune(p, t - this.notes);
    this.confetti(p, t - this.screens.won);
    spark(p, this.flash.x + me.x, this.flash.y, (t - this.flash.at) / 0.6, 5, 10, { tint: LIGHT, w: 1.1 });
  }
  /** 책상과 그 위의 물건. 사람의 다리와 팔 사이에 그립니다. */
  private desk(p: Painter) {
    const { t, shake, screens, me } = this;
    p.sprite('tower', 0, 0);
    p.sprite('blade', 144, -20, this.fan % 360, 0.92);
    p.sprite('lamp', 0, 0);
    p.group(244, -192, shake.top * 0.5, 1, 1, () => p.group(-244, 192, 0, 1, 1, () => {
      p.sprite('mon-top', 0, 0);
      screens.draw(p, 'top');
    }));
    p.sprite('desk', 0, 0);
    p.sprite('speaker', 0, 0, 0, 1 + screens.music * 0.012 * Math.sin(t * 14));
    p.sprite('mon-side', 0, 0);
    screens.draw(p, 'side');
    p.group(137, -78, shake.main * 0.6, 1, 1, () => p.group(-137, 78, 0, 1, 1, () => {
      p.sprite('mon-main', 0, 0);
      screens.draw(p, 'main');
      p.sprite('post', 182, -93, 4);
    }));
    p.sprite('keyboard', 0, me.type > 0.5 ? Math.sin(t * 40) * 0.12 : 0);
    if (this.paper.on) {
      p.sprite('note', 62, -73.5, 0, 1.5);
      const n = this.paper.lines;
      for (let i = 0; i < 3; i++) if (n > i / 3) p.ink([[52 + i * 2, -78 + i * 2.6], [52 + i * 2 + 16 * clamp(n * 3 - i), -78 + i * 2.6]], 0.6, { taper: 0.2 });
    }
    if (this.mugIn === 'desk') {
      p.sprite('mug', ...MUG);
      for (let i = 0; i < 2; i++) {
        const u = (t / 3.4 + i / 2) % 1;
        p.ink(Array.from({ length: 6 }, (_, j): Pt => [MUG[0] - 1 + i * 3 + Math.sin(j * 1.1 + t * 1.6 + i) * 1.3, MUG[1] - 15 - u * 9 - j * 1.8]), 0.5, { alpha: during(u, 0, 1, 0.4) * 0.7, tint: LIGHT });
      }
    }
    if (this.catOnDesk) this.cat.draw(p);
  }
  /** 스탠드가 자판과 얼굴에 떨어뜨리는 빛 */
  private lamplight(p: Painter) {
    const on = 1 - this.screens.dim * 0.7;
    const warm: Tint = [1, 0.86, 0.58];
    for (const [w, a] of [[0, 0.09], [16, 0.07], [34, 0.05]]) p.flat([[60, -187], [80, -190], [112 + w, -72], [14 - w, -72]], warm, a * on);
    p.sprite('glow', 69, -186, 0, 4.4, 4.4, { alpha: 0.22 * on, tint: warm });
  }
  private flying(p: Painter) {
    const b = this.ball;
    if (!b) return;
    const u = (this.t - b.at) / 0.74;
    if (u > 1) {
      this.ball = null;
      return;
    }
    const to: Pt = [BIN[0] + (b.miss ? 26 : 0), b.miss ? -4 : -28];
    p.sprite('ball', lerp(b.from[0], to[0], u), lerp(b.from[1], to[1], u * u) - Math.sin(u * Math.PI) * 26, u * 540, 1.2);
  }
  private confetti(p: Painter, s: number) {
    if (s < 0 || s > 3.6) return;
    for (let i = 0; i < 30; i++) {
      const [a, v] = [-Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 2.1, 150 + ((i * 47) % 90)];
      const drag = (1 - Math.exp(-s * 1.7)) / 1.7;
      const x = 128 + Math.cos(a) * v * drag * 1.25 + Math.sin(s * 3 + i) * 5;
      const y = -164 + Math.sin(a) * v * drag * 0.9 + 26 * s * s;
      p.sprite((['bit-0', 'bit-1', 'bit-2', 'bit-3'] as const)[i % 4], x, y, s * (260 + (i % 5) * 60) + i * 40, 1.15 * clamp(s * 8), 1.15 * Math.cos(s * 7 + i), { alpha: 1 - ease((s - 2.6) / 1) });
    }
  }
  private tune(p: Painter, t: number) {
    for (let i = 0; i < 3; i++) {
      const u = (t / 2.6 + i / 3) % 1;
      const alpha = during(u, 0, 1, 0.3);
      const [x, y] = [38 + u * 34 + Math.sin(u * 8 + i * 2) * 5, -172 - u * 24 + (i % 2) * 6];
      p.dot(x, y, 3, 2.3, { alpha, tint: LIGHT });
      p.ink([[x + 2.6, y], [x + 2.6, y - 11], [x + 7.5, y - 8]], 0.75, { alpha, taper: 0.1, tint: LIGHT });
    }
  }
}
