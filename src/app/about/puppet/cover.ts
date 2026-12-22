/**
 * 표지에서 벌어지는 일. 나와 고양이가 저마다 다른 대본을 골라 이어 가고, 가끔 둘이 함께 움직입니다.
 * 두드리기를 가장 오래 하고, 그 사이에 졸기, 기지개, 양반다리, 한 모금, 머리 긁기, 떠올리기가 섞입니다.
 * leave 를 부르면 노트북을 덮어 가방에 넣고 일어나 달려 나가고, 고양이가 뒤따라갑니다.
 */
import { Cat, type CatPoseName } from './cat';
import { Player, Springs, clamp, during, pick, rand, type Box, type Painter, type Script } from './painter';
import { Person, SIT, STAND, laptop, spark, zzz, type Pose } from './person';

const LEGS: Partial<Pose> = { ax: SIT.ax, ay: SIT.ay, aa: 0, bx: SIT.bx, by: SIT.by, ba: 0, thigh: SIT.thigh, shin: SIT.shin, far: SIT.far };
const TYPE: Partial<Pose> = { tilt: SIT.tilt, curve: SIT.curve, head: 0, neck: 0, mx: SIT.mx, my: SIT.my, ma: SIT.ma, mk: 1, nx: SIT.nx, ny: SIT.ny, eye: 1, smile: 0, yawn: 0, up: 0, gx: 0, gy: 0 };
const CROSS: Partial<Pose> = { ax: 71, ay: -7, aa: 4, bx: 88, by: -6, ba: -3, thigh: 53, shin: 28, far: 1.12 };
const CUP = -8;

export class Cover {
  me = new Person({ head: 'head', scarf: true });
  cat = new Cat();
  gone = false;
  private mine = new Player();
  private its = new Player();
  private lap = new Springs({ x: 101, y: -59, deg: 0, lid: 1, k: 1 });
  private bag = new Springs({ x: 30, y: 0, deg: 0, k: 0.9 });
  private bagAt: 'none' | 'behind' | 'front' = 'none';
  private packed = false;
  private crossed = false;
  private cupIn: 'ground' | 'hand' = 'ground';
  private t = 0;
  private sleepy = -1;
  private flash = { at: -9, x: 0, y: 0 };
  private notes = -1;
  private petting = false;
  leaving = false;
  private slip = -1; // 다 떠난 뒤 남은 컵과 바닥 선이 쓸려 나가는 정도
  private queue: string[] = ['stretch', 'doze', 'cross', 'aha'];
  private last = '';
  private catLast = '';
  private look = 0;
  private edge = 400;

  constructor(private on: { sweep?: () => void; gone?: () => void } = {}) {
    this.cat.x = 148;
    this.me.type = 1;
    this.me.lap = (p) => {
      if (!this.packed) laptop(p, { ...this.lap.v, glow: this.lap.v.lid * (0.8 + 0.2 * Math.sin(this.t * 1.15)) });
    };
    this.mine.run(this.typing(4.5));
    this.its.run(this.rest(3));
  }

  // ── 나 ──
  private settle(sec = 0.7) {
    const { me } = this;
    me.to({ ...TYPE, ...(this.crossed ? { my: -36, mx: 84, ny: -39, nx: 76 } : {}) }, sec);
    me.hand = 'hand-type';
    me.type = 1;
  }
  private *typing(sec: number): Script {
    this.settle();
    yield sec;
  }
  private next() {
    const all: Record<string, () => Script> = { doze: () => this.doze(), stretch: () => this.stretch(), cross: () => this.cross(), sip: () => this.sip(), aha: () => this.aha(), think: () => this.think(), scratch: () => this.scratch(), hum: () => this.hum(), pet: () => this.pet() };
    let name = this.queue.shift();
    if (!name) {
      const names = Object.keys(all).filter((n) => n !== this.last && !(n === 'pet' && this.crossed));
      name = pick(names);
      this.queue = names.filter((n) => n !== name).sort(() => Math.random() - 0.5).slice(0, 4);
    }
    this.last = name;
    const act = all[name];
    const self = this;
    return (function* (): Script {
      yield* act();
      yield* self.typing(rand(5, 9));
    })();
  }

  private *doze(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ eye: 0.35, head: 7 }, 1);
    yield 1;
    me.to({ head: 17, tilt: 10, eye: 0.1 }, 1.7); // 꾸벅
    yield 1.5;
    me.to({ head: -3, tilt: 6, eye: 0.7 }, 0.45, 0.3);
    yield 0.9;
    me.to({ head: 20, tilt: 12, eye: 0 }, 1.9);
    yield 1.7;
    me.to({ head: 6, eye: 0.3 }, 0.5, 0.3);
    yield 0.7;
    me.to({ head: 27, tilt: 15, curve: 30, eye: 0, neck: 2 }, 2.1);
    yield 1.6;
    this.sleepy = this.t;
    for (let i = 0; i < 3; i++) {
      me.to({ head: 31, tilt: 16.5 }, 1.3);
      yield 1.25;
      me.to({ head: 27, tilt: 14.5 }, 1.3);
      yield 1.25;
    }
    me.to({ head: 40, tilt: 20 }, 0.5); // 툭 떨어지다 화들짝
    yield 0.34;
    this.sleepy = -1;
    this.pop(62, -138);
    this.cat.flick();
    me.to({ head: -15, tilt: -1, curve: 12, eye: 1, up: 1, neck: -2 }, 0.2, 0.3);
    yield 0.75;
    me.to({ gx: -1, head: -11 }, 0.25);
    yield 0.45;
    me.to({ gx: 1, head: -13 }, 0.25);
    yield 0.6;
    me.hand = 'hand-fist'; // 눈을 비빕니다
    me.to({ mx: 63, my: -92, ma: -120, up: 0, eye: 0, head: 6 }, 0.4);
    yield 0.45;
    for (let i = 0; i < 4; i++) {
      me.to({ mx: 60 + (i % 2) * 5, my: -94 + (i % 2) * 3 }, 0.16);
      yield 0.17;
    }
    me.to({ head: -4, eye: 1 }, 0.3);
    yield 0.2;
  }

  private *stretch(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ mx: 72, my: -74, nx: 78, ny: -72, tilt: 11, head: 5, eye: 0.4 }, 0.5);
    yield 0.45;
    [me.hand, me.farHand] = ['hand-fist', 'hand-fist'];
    me.to({ mx: 70, my: -121, ma: -66, mk: 1, nx: 84, ny: -116, na: -58, tilt: -7, curve: 2, tall: 82, head: -17, eye: 0, yawn: 1, neck: -1 }, 0.95);
    yield 1;
    for (let i = 0; i < 3; i++) {
      me.to({ tilt: -9 - i, mx: 67 - i * 2, my: -123 }, 0.35);
      yield 0.34;
    }
    me.to({ yawn: 0 }, 0.4);
    yield 0.3;
    me.to({ mx: 96, my: -78, ma: 20, nx: 94, ny: -76, tilt: 4, curve: 18, tall: 79, head: 3 }, 0.6);
    yield 0.42;
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    me.to({ eye: 1 }, 0.3);
    if (Math.random() < 0.6 && !this.petting) this.its.run(this.catStretch()); // 하품은 옮습니다
  }

  /** 양반다리로 고쳐 앉거나, 다시 무릎을 세웁니다. */
  private *cross(): Script {
    const { me } = this;
    me.type = 0;
    this.crossed = !this.crossed;
    me.to({ head: 9, mx: 88, my: -62, nx: 92, ny: -64, tilt: 3 }, 0.4);
    yield 0.35;
    this.lap.to({ y: -72, x: 99 }, 0.4); // 노트북을 들고
    me.to({ mx: 82, my: -72, nx: 86, ny: -74 }, 0.4);
    yield 0.35;
    if (this.crossed) {
      me.to({ bx: CROSS.bx, by: CROSS.by, ba: CROSS.ba, far: CROSS.far }, 0.62);
      yield 0.28;
      me.to({ ax: CROSS.ax, ay: -15, aa: 20, thigh: CROSS.thigh, shin: CROSS.shin }, 0.5);
      yield 0.3;
      me.to(CROSS, 0.35, 0.2);
      this.lap.to({ x: 105, y: -37, deg: 1 }, 0.55, 0.1);
    } else {
      me.to({ ax: SIT.ax, ay: -17, aa: -10, thigh: SIT.thigh, shin: SIT.shin }, 0.5);
      yield 0.26;
      me.to(LEGS, 0.5, 0.15);
      this.lap.to({ x: 101, y: -59, deg: 0 }, 0.6, 0.1);
    }
    this.settle(0.55);
    me.type = 0;
    yield 0.5;
    me.to({ tilt: 2 }, 0.3); // 엉덩이를 한 번 들썩입니다
    me.hop = 0;
    for (const h of [2.4, 0]) {
      me.to({ hy: SIT.hy - h }, 0.16);
      yield 0.15;
    }
  }

  private *sip(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ head: -4, up: 1, gx: -1, gy: 1 }, 0.35);
    yield 0.35;
    me.to({ mx: CUP + 21, my: -9, ma: 178, mk: 1, tilt: -9, curve: 14, head: 10, up: 0 }, 0.75);
    yield 0.8;
    this.cupIn = 'hand';
    me.hold = (p) => p.group(20, -1, -me.v.ma - 27 * clamp(me.v.gx), 1, 1, () => p.sprite('cup', 0, 9));
    me.to({ mx: 82, my: -64, ma: 232, tilt: 2, head: -2 }, 0.9);
    yield 0.9;
    me.to({ mx: 77, my: -80, ma: 226, gx: 1, head: -13, tilt: -2, eye: 0 }, 0.55);
    yield 1.7;
    me.to({ mx: 84, my: -66, ma: 222, gx: 0, head: 2, eye: 0.6, smile: 0.9 }, 0.6);
    yield 1.2;
    me.to({ mx: CUP + 21, my: -9, ma: 178, tilt: -9, head: 9, smile: 0 }, 0.85);
    yield 0.92;
    this.cupIn = 'ground';
    me.hold = null;
  }

  private *aha(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ tilt: 15, head: 5, neck: -1, eye: 0.9 }, 0.8); // 화면으로 바짝
    yield 1.3;
    this.pop(66, -140);
    me.to({ tilt: 1, head: -9, up: 1, eye: 1.1, gx: 0.6 }, 0.26, 0.35);
    yield 0.8;
    me.to({ up: 0, eye: 1, tilt: 11, head: 3, gx: 0 }, 0.4);
    me.type = 1.6;
    yield 2.4;
    me.type = 0;
    me.to({ mx: 84, my: -66, ma: -40, tilt: 9, smile: 1 }, 0.24);
    yield 0.24;
    me.hand = 'hand-fist';
    me.to({ mx: 72, my: -114, ma: -80, tilt: -4, head: -13, tall: 82 }, 0.3, 0.3);
    yield 0.5;
    for (let i = 0; i < 2; i++) {
      me.to({ mx: 73, my: -96, tilt: 0 }, 0.18);
      yield 0.17;
      me.to({ mx: 71, my: -115, tilt: -4 }, 0.18, 0.2);
      yield 0.2;
    }
    yield 0.6;
    me.to({ tall: 79 }, 0.4);
  }

  private *think(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ mx: 63, my: -77, ma: -76, tilt: 12, head: -5, up: 1, gx: 0.7, gy: -1 }, 0.8); // 턱을 괴고
    yield 1.7;
    me.to({ gx: -0.6, head: -9 }, 0.5);
    yield 1.5;
    me.to({ gx: 0.4, head: -2, tilt: 14 }, 0.8);
    yield 1.2;
    me.to({ up: 0, head: 9 }, 0.5);
    yield 1;
  }

  private *scratch(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ mx: 21, my: -112, ma: -62, mk: -1, tilt: 3, head: 9, eye: 0.8 }, 0.7);
    yield 0.65;
    for (let i = 0; i < 9; i++) {
      me.to({ mx: 21 + (i % 2) * 5, my: -112 - (i % 2) * 4, head: 9 - (i % 2) * 2.5 }, 0.15);
      yield i === 4 ? 0.5 : 0.14;
    }
    me.to({ head: 3 }, 0.4);
  }

  /** 뒤로 기대어 흥얼거립니다. */
  private *hum(): Script {
    const { me } = this;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-fist', 'hand-fist'];
    me.to({ mx: 14, my: -9, ma: 100, mk: 1, nx: 24, ny: -6, tilt: -15, curve: 8, head: -13, eye: 0, smile: 0.7 }, 0.95);
    yield 1;
    this.notes = this.t;
    for (let i = 0; i < 10; i++) {
      const a = i % 2;
      me.to({ head: a ? -7 : -18, tilt: a ? -13 : -16, aa: a && !this.crossed ? -17 : 0 }, 0.42);
      yield 0.42;
    }
    this.notes = -1;
    me.to({ aa: this.crossed ? 8 : 0, eye: 1 }, 0.3);
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
  }

  /** 고양이가 다가오면 쓰다듬어 줍니다. */
  private *pet(): Script {
    const { me, cat } = this;
    this.petting = true;
    this.its.run(this.come());
    me.to({ head: 2, up: 1, gx: 0.8, gy: 1 }, 0.4);
    me.type = 0.4;
    yield 2.1;
    me.type = 0;
    me.hand = 'hand-open';
    me.to({ tilt: 27, curve: 26, head: 2, mx: 121, my: -51, ma: 32, smile: 1, up: 0, nx: 84, ny: -60 }, 0.85);
    yield 0.9;
    for (let i = 0; i < 6; i++) {
      me.to(i % 2 ? { mx: 118, my: -52, ma: 26 } : { mx: 126, my: -45, ma: 46 }, 0.46);
      cat.to({ hy: i % 2 ? -1 : 1.2, ha: i % 2 ? -7 : 4, happy: 1, eye: 0 }, 0.4);
      yield 0.46;
    }
    me.to({ mx: 104, my: -70, ma: 0, tilt: 10, smile: 0.6 }, 0.5);
    yield 0.4;
    me.hand = 'hand-type';
    this.petting = false;
  }

  // ── 고양이 ──
  private *pose(name: CatPoseName, sec: number, hold: number): Script {
    this.cat.to(name, sec);
    yield hold;
  }
  private *rest(sec: number): Script {
    this.cat.face = 1;
    this.cat.wag = 1;
    yield* this.pose('back', 0.6, sec);
  }
  private *walk(to: number, pace = 34): Script {
    const { cat } = this;
    cat.to('stand', 0.4);
    yield 0.36;
    cat.face = to > cat.x ? 1 : -1;
    yield 0.16;
    cat.pace = pace;
    while (Math.abs(cat.x - to) > 1.4 && Math.sign(to - cat.x) === cat.face) yield 0.02;
    cat.pace = 0;
    yield 0.2;
  }
  private *come(): Script {
    const { cat } = this;
    yield* this.walk(127);
    cat.wag = 0.6;
    cat.to('sit', 0.5);
    cat.face = -1;
    yield 5.2;
    cat.to({ happy: 0, eye: 1, ha: 0, hy: -1 }, 0.4);
    yield 0.8;
    cat.face = 1;
    yield* this.walk(148);
  }
  private *catStretch(): Script {
    const { cat } = this;
    yield 0.4;
    yield* this.pose('stand', 0.5, 0.6);
    cat.to('stretch', 0.9);
    yield 1.6;
    cat.to({ ax: 28, ha: -22, cy: -7 }, 0.5);
    yield 0.6;
    yield* this.pose('stand', 0.6, 0.6);
  }
  private *groom(): Script {
    const { cat } = this;
    yield* this.pose('sit', 0.6, 0.9);
    cat.to({ ax: 12, ay: -21, ha: 10, hy: 2, eye: 0, happy: 1 }, 0.5);
    yield 0.45;
    cat.lick = 1;
    yield 2.6;
    cat.to({ ax: 7, ay: -30, ha: -8, hx: 2 }, 0.4); // 귀까지 쓸어내립니다
    yield 1.7;
    cat.lick = 0;
    yield* this.pose('sit', 0.4, 1.6);
  }
  private *nap(): Script {
    const { cat } = this;
    yield* this.pose('stand', 0.5, 0.5);
    yield* this.pose('loaf', 0.7, 2.4);
    cat.to({ eye: 0 }, 0.8);
    yield 1.2;
    cat.wag = 0.25;
    yield* this.pose('sleep', 1.4, rand(6, 10));
    cat.flick();
    yield* this.pose('loaf', 0.7, 0.9);
    if (Math.random() < 0.6) yield* this.catStretch();
  }
  private *tumble(): Script {
    const { cat } = this;
    yield* this.pose('stand', 0.4, 0.4);
    yield* this.pose('loaf', 0.45, 0.5);
    cat.to('roll', 0.65, 0.2);
    yield 0.7;
    for (let i = 0; i < 8; i++) {
      cat.to(i % 2 ? { ax: 5, ay: -26, bx: 15, by: -20, ha: 148, ex: -11, ey: -24 } : { ax: 11, ay: -22, bx: 9, by: -25, ha: 170, ex: -6, ey: -21 }, 0.36);
      yield 0.34;
    }
    yield* this.pose('loaf', 0.6, 1.2);
  }
  /** 꼬리를 노리다 폴짝 뛰어오르고, 아무 일 없었다는 듯 앉습니다. */
  private *pounce(): Script {
    const { cat } = this;
    yield* this.pose('stand', 0.4, 0.3);
    cat.to('crouch', 0.5);
    yield 0.6;
    cat.wiggle = 1;
    yield 0.9;
    cat.wiggle = 0;
    cat.to({ arch: -34, ax: 20, ay: -10, bx: 17, by: -8, ex: -20, ey: -3, fx: -23, fy: -2, cy: -24, ry: -19, ta: -140 }, 0.2);
    const from = cat.x;
    for (let u = 0; u < 1; u += 0.045) {
      cat.y = -Math.sin(u * Math.PI) * 24;
      cat.x = from + 9 * u;
      yield 0.02;
    }
    cat.y = 0;
    cat.to('crouch', 0.16, 0.3);
    yield 0.35;
    yield* this.pose('sit', 0.5, 0.8);
    cat.face = -1;
    yield 1.3;
    cat.face = 1;
    yield 0.6;
    yield* this.walk(148, 26);
  }
  private *peek(): Script {
    const { cat } = this;
    yield* this.pose('sit', 0.55, 1.6);
    cat.to({ ha: 13 }, 0.4);
    yield 1.1;
    cat.to({ ha: -9 }, 0.5);
    yield 1.2;
    cat.to({ ha: 0 }, 0.4);
    yield 0.8;
  }
  private nextCat() {
    const all: Record<string, () => Script> = { groom: () => this.groom(), nap: () => this.nap(), tumble: () => this.tumble(), pounce: () => this.pounce(), peek: () => this.peek(), stretch: () => this.catStretch() };
    const name = this.catLast ? pick(Object.keys(all).filter((n) => n !== this.catLast)) : 'groom';
    this.catLast = name;
    const self = this;
    return (function* (): Script {
      yield* all[name]();
      yield* self.rest(rand(3.5, 7));
    })();
  }

  // ── 떠나기 ──
  leave(edge: number) {
    if (this.leaving) return;
    this.leaving = true;
    this.edge = edge;
    this.sleepy = this.notes = -1;
    this.petting = false;
    this.me.hold = null;
    this.cupIn = 'ground';
    this.cat.lick = this.cat.wiggle = this.cat.pace = this.cat.y = 0;
    this.cat.wag = 1;
    this.mine.run(this.pack());
    this.its.run(this.chase());
  }
  private *pack(): Script {
    const { me, lap, bag } = this;
    const low = this.crossed ? 17 : 0;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    me.wink();
    me.to({ ...TYPE, up: 1, head: -11, gx: 1, gy: -0.6, smile: 1, tilt: 1, mx: 82, my: -59 + low, tall: 79 }, 0.34);
    yield 0.42;
    me.to({ mx: 104, my: -100 + low, ma: -30, up: 0, head: 3, tilt: 10 }, 0.26); // 뚜껑을 잡아
    yield 0.22;
    lap.to({ lid: 0 }, 0.34); // 덮고
    me.to({ mx: 72, my: -72 + low, ma: 8, tilt: 7 }, 0.32);
    bag.set({ x: 22, y: -48 });
    this.bagAt = 'behind';
    yield 0.26;
    me.farHand = 'hand-fist';
    bag.to({ x: -9, y: -52, deg: -20 }, 0.28); // 등 뒤에서 가방을 꺼내
    me.to({ nx: -8, ny: -64, na: 180, nk: 1, tilt: 0, head: -4 }, 0.26);
    yield 0.24;
    this.bagAt = 'front';
    bag.to({ x: 84, y: -50 + low, deg: 8 }, 0.42, 0.12);
    me.to({ nx: 86, ny: -84 + low, na: 10, tilt: 8, head: 6 }, 0.38);
    lap.to({ x: 82, y: -84 + low, deg: 84, k: 0.86 }, 0.34);
    me.to({ mx: 74, my: -104 + low, ma: -10 }, 0.32);
    yield 0.36;
    lap.to({ x: 86, y: -24 + low, deg: 88, k: 0.78 }, 0.3); // 노트북을 쏙
    me.to({ mx: 78, my: -72 + low, ma: 40 }, 0.28);
    yield 0.3;
    this.packed = true;
    bag.to({ y: -47 + low, deg: 0 }, 0.2, 0.4);
    me.hand = 'hand-fist';
    // 한 번 웅크렸다가 일어섭니다.
    me.to({ ax: 72, ay: -9, aa: 0, bx: 88, by: -9, ba: 0, thigh: 46, shin: 40, far: 1, tilt: 30, curve: 26, head: -14, up: 1, gx: 1, gy: 0, mx: 82, my: -74, ma: 20 }, 0.3);
    yield 0.26;
    me.to({ hx: 76, hy: -26, rx: 4, ry: -4, tilt: 33 }, 0.26);
    bag.to({ x: 104, y: -46, deg: 18 }, 0.24);
    yield 0.17;
    me.to({ over: 1 }, 0.1);
    me.to({ ...STAND, over: 1, hx: 80, ax: 74, bx: 88, mx: 92, my: -92, ma: -30, nx: 96, ny: -84, tilt: -5, head: -8, smile: 1 }, 0.42, 0.18);
    bag.to({ x: 78, y: -118, deg: -60 }, 0.3); // 어깨 위로 넘겨 멥니다
    yield 0.24;
    this.bagAt = 'behind';
    bag.to({ x: 56, y: -92, deg: -4 }, 0.2);
    yield 0.15;
    this.bagAt = 'none';
    me.bag = 1;
    me.to({ mx: 90, my: -116, ma: -110, tilt: 3 }, 0.22);
    yield 0.2;
    me.to({ mx: 76, my: -66, ma: 60, nx: 94, ny: -70 }, 0.25);
    me.pace = 70; // 두어 걸음 걷다가 달립니다
    yield 0.34;
    for (const v of [130, 190, 240]) {
      me.pace = v;
      yield 0.14;
    }
    let swept = false;
    while (me.x < this.edge + 30) {
      if (!swept && me.x > this.edge * 0.42) {
        swept = true;
        this.slip = 0;
        this.on.sweep?.();
      }
      me.pace = Math.min(340, me.pace + 6);
      yield 0.03;
    }
    me.pace = 0;
  }
  private *chase(): Script {
    const { me, cat } = this;
    cat.to('sit', 0.45);
    cat.face = -1;
    yield 1.5;
    cat.to({ ha: -12, hy: -3 }, 0.4); // 일어서는 나를 올려다보고
    while (me.x + 80 < cat.x + 14) yield 0.03;
    cat.face = 1;
    cat.to({ ha: 4 }, 0.2);
    yield 0.2;
    this.pop(cat.x + 10, -48);
    cat.to({ ha: -8, hy: -4 }, 0.14, 0.3);
    yield 0.3;
    cat.to('crouch', 0.18);
    yield 0.16;
    cat.to('stand', 0.18);
    cat.pace = 120;
    yield 0.1;
    while (cat.x < this.edge + 40) {
      cat.pace = Math.min(430, cat.pace + 22);
      yield 0.03;
    }
    cat.pace = 0;
    this.gone = true;
    this.on.gone?.();
  }

  private pop(x: number, y: number) {
    this.flash = { at: this.t, x, y };
  }
  /** 마우스가 움직이면 눈이 먼저 가고 고개가 따라갑니다. 다른 일을 하는 중이면 못 본 체합니다. */
  gaze(deg: number, gx: number, gy: number) {
    if (this.leaving || (!this.look && this.me.type !== 1)) return;
    if (!this.look) this.me.wink();
    this.look = 1.5;
    this.me.type = 0;
    this.me.to({ up: 1, gx, gy }, 0.16);
    this.me.to({ head: deg, tilt: SIT.tilt + deg * 0.16 }, 0.6);
  }
  /** 정해 둔 장면을 바로 틉니다. 멈춘 그림을 뽑거나 확인할 때 씁니다. */
  cue(name: string) {
    this.queue = [name];
    this.mine.run(this.next());
  }

  step(dt: number) {
    this.t += dt;
    if (this.slip >= 0) this.slip += dt;
    if (this.look > 0 && (this.look -= dt) <= 0) {
      this.look = 0;
      if (!this.leaving) this.settle(0.6);
    }
    if (!this.look) this.mine.step(dt);
    this.its.step(dt);
    if (!this.leaving) {
      if (!this.mine.busy) this.mine.run(this.next());
      if (!this.its.busy) this.its.run(this.nextCat());
    }
    for (const s of [this.lap, this.bag, this.me, this.cat]) s.step(dt);
  }

  private carry(p: Painter) {
    const { x, y, deg, k } = this.bag.v;
    p.group(x, y, deg, k, k, () => {
      p.sprite('bag', 0, 0);
    });
  }
  draw(p: Painter) {
    const { me, cat, t } = this;
    const far = this.slip > 0 ? 2600 * Math.max(0, this.slip - 0.25) ** 2.4 : 0;
    p.sprite('ground', far * 0.8, 0);
    if (this.cupIn === 'ground') {
      p.sprite('cup', CUP + far, -1, Math.min(24, far * 0.4));
      for (let i = 0; i < 2; i++) {
        const u = (t / 3.4 + i / 2) % 1;
        p.ink(Array.from({ length: 6 }, (_, j) => [CUP - 1 + far + i * 3 + Math.sin(j * 1.1 + t * 1.6 + i) * 1.3, -14 - u * 9 - j * 1.8]), 0.36, { alpha: during(u, 0, 1, 0.4) * 0.6 });
      }
    }
    if (this.bagAt === 'behind') this.carry(p);
    me.draw(p);
    if (this.bagAt === 'front') this.carry(p);
    cat.draw(p);
    if (this.sleepy > 0) zzz(p, 70, -132, t - this.sleepy);
    if (this.notes > 0) this.tune(p, t - this.notes);
    spark(p, this.flash.x, this.flash.y, (t - this.flash.at) / 0.6);
  }
  private tune(p: Painter, t: number) {
    for (let i = 0; i < 2; i++) {
      const u = (t / 2.4 + i / 2) % 1;
      const alpha = during(u, 0, 1, 0.3);
      const [x, y] = [58 + u * 24 + Math.sin(u * 8 + i * 2) * 4, -138 - u * 14 + i * 5];
      p.dot(x, y, 2.4, 1.8, { alpha });
      p.ink([[x + 2, y], [x + 2, y - 9], [x + 6, y - 6.5]], 0.5, { alpha, taper: 0.1 });
    }
  }
}

/** 화면 상자(.ink)를 낙서 칸에 맞춥니다. 표지 그림은 1080 x 920 이고 한 칸이 6입니다. */
export const coverBox = (left: number, top: number, width: number): Box => ({ x: left + (width * 36) / 1080, y: top + (width * 880) / 1080, k: (width * 6) / 1080 });
