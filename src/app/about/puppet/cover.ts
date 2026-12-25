/**
 * 표지에서 벌어지는 일. 나와 고양이가 저마다 다른 대본을 골라 이어 가고, 가끔 둘이 함께 움직입니다.
 * 두드리기를 가장 오래 하고, 그 사이에 졸기, 기지개, 양반다리, 한 모금, 머리 긁기, 떠올리기가 섞입니다.
 * 안경을 쓸 때, 헤드폰을 쓸 때, 둘 다 벗을 때가 3분의 1쯤씩 돌아갑니다. 헤드폰은 잠깐 노래를 듣다가 그대로 집중해서 두드립니다.
 * 종이비행기, 비눗방울, 고양이 사진은 첫 화면(components/room)과 함께 쓰는 장면입니다(acts.ts). 순서는 들어올 때마다 섞입니다.
 * leave 를 부르면 노트북을 덮어 가방에 넣고 일어나 달려 나가고, 고양이가 뒤따라갑니다.
 */
import { Bubbles, Plane, Snap, type Act } from './acts';
import { Cat, type CatPoseName } from './cat';
import { AT, HALF, Knead } from './knead';
import type { Ledge, Letters } from './letters';
import { Stuck } from './stuck';
import { Player, Springs, clamp, during, ease, lerp, pick, rand, type Box, type Painter, type Pt, type Script, type Tint } from './painter';
import { Person, SIT, STAND, lapOf, laptop, onKeys, spark, zzz, type Pose } from './person';

export const LEGS: Partial<Pose> = { rx: SIT.rx, ry: SIT.ry, ax: SIT.ax, ay: SIT.ay, aa: 0, bx: SIT.bx, by: SIT.by, ba: 0, thigh: SIT.thigh, shin: SIT.shin, far: SIT.far, fold: 0 };
export const TYPE: Partial<Pose> = { tilt: SIT.tilt, curve: SIT.curve, head: 0, neck: 0, eye: 1, smile: 0, yawn: 0, up: 0, gx: 0, gy: 0 };
export const CROSS: Partial<Pose> = { rx: 13, ry: -14, ax: 62.2, ay: -14, aa: 0, bx: 80, by: -7.6, ba: 0, thigh: 52, shin: 36, far: 1.14, fold: 1 };
/** 두 자세에서 노트북이 놓이는 무릎과 자판 위의 손 */
const KEYS = [LEGS, CROSS].map((legs) => onKeys(lapOf({ ...SIT, ...legs })));
/** 벽에 등을 기대고 다리를 뻗은 자세 */
export const LEAN: Partial<Pose> = { hx: 41, hy: -1, tilt: -11, curve: 7, rx: 12, ry: -11, ax: 142, ay: -9, aa: 0, bx: 152, by: -9, ba: 0, thigh: 59, shin: 38, far: 1.08, fold: 0 };
const WALL = 6; // 등이 닿는 벽의 자리
export const LAP: Pt = [85, -32]; // 다리를 뻗고 앉았을 때 고양이가 눕는 무릎
const ASIDE = { x: 124, y: 3 }; // 덮은 노트북을 내려 두는 자리
const CUP = -8;
const SITUP = { ha: 0, pitch: 0, yaw: 27, eye: 1 };
export const HOME = 150; // 고양이가 앉는 자리

/** 글자 하나를 흔듭니다. at 은 낙서 칸에서 본 회전축이고, dx 와 dy 는 옮긴 거리입니다. */
export type Sway = (letter: number, deg: number, at: Pt, dx: number, dy: number) => void;
/** 노트북을 치우고 고양이와 한 장면을 통째로 쓰는 일과, 잠깐씩 하는 일. 번갈아 나옵니다. */
const LONG = ['lean', 'plane', 'bubbles', 'snap'];
const SHORT = ['doze', 'stretch', 'cross', 'sip', 'aha', 'think', 'scratch', 'hum', 'pet'];
const PLAY = ['climb', 'stuck', 'hunt', 'pounce'];
const CALM = ['knead', 'groom', 'nap', 'tumble', 'peek', 'stretch'];
const mixed = (names: string[]) => names.map((n) => [Math.random(), n] as const).sort((a, b) => a[0] - b[0]).map(([, n]) => n);
/** 섞되, 지난번 방문에 처음으로 본 것은 맨 앞에 오지 않게 합니다. */
function opening(key: string, names: string[]) {
  const order = mixed(names);
  try {
    if (order[0] === localStorage.getItem(key)) order.push(order.shift()!);
    localStorage.setItem(key, order[0]);
  } catch {}
  return order;
}

export class Cover {
  me = new Person({ head: 'head', scarf: true });
  cat = new Cat();
  gone = false;
  protected mine = new Player();
  protected its = new Player();
  /** 노트북은 무릎에 얹혀 다리를 따라갑니다. free 1이면 무릎을 떠나 (x, y)로 갑니다. */
  protected lap = new Springs({ x: 101, y: -59, deg: 0, lid: 1, k: 1, free: 0 });
  protected bag = new Springs({ x: 30, y: 0, deg: 0, k: 0.9 });
  protected bagAt: 'none' | 'behind' | 'front' = 'none';
  protected packed = false;
  protected crossed = false;
  protected cupIn: 'ground' | 'hand' = 'ground';
  protected t = 0;
  protected sleepy = -1;
  protected flash = { at: -9, x: 0, y: 0 };
  protected notes = -1;
  petting = false;
  protected wallUp = new Springs({ on: 0 }); // 기댈 때만 그려지는 벽
  protected aside = false; // 노트북을 바닥에 내려 두었습니다
  onLap = false; // 고양이가 무릎 위에 있습니다
  protected musing = -1;
  leaving = false;
  protected slip = -1; // 다 떠난 뒤 남은 컵과 바닥 선이 쓸려 나가는 정도
  protected queue: string[] = [];
  /** 안경, 헤드폰, 맨얼굴로 지낸 시간. 셋이 고르게 3분의 1씩 돌아가도록 가장 덜 쓴 쪽으로 바꿔 씁니다. */
  protected worn = { none: 0, glasses: 0, phones: 0 };
  protected wearUntil = rand(7, 11);
  protected last = '';
  protected catQueue: string[] = [];
  /** 글자 'o' 에 끼는 장면. 고양이가 나온 뒤에도 글자가 멎을 때까지 남습니다. */
  private den: Stuck | null = null;
  /** 꾹꾹 누르는 방석(knead.ts). 고양이가 일어난 뒤에도 솜이 꺼질 때까지 남습니다. */
  protected cushion: Knead | null = null;
  protected moth = new Springs({ x: 0, y: 0, on: 0 });
  protected look = 0;
  protected edge = 400;
  /** 고양이가 올라가 놀 글자와, 화면의 왼쪽과 오른쪽 끝 */
  letters: Letters | null = null;
  protected wall = -20;
  right = 999;
  protected darts = 0; // 나비가 놀라 파닥이는 정도

  constructor(protected on: { sweep?: () => void; gone?: () => void; touch?: (letter: number, force: number) => void; sway?: Sway } = {}) {
    this.cat.x = HOME;
    this.me.type = 1;
    this.me.lap = (p) => {
      if (this.onLap) this.cat.draw(p); // 쓰다듬는 손보다 뒤에 놓입니다
      if (!this.aside) this.book(p);
      this.layer(p, 'lap');
    };
    this.mine.run(this.typing(4.5));
    this.catRun(this.rest(3));
  }
  protected book(p: Painter) {
    if (this.packed) return;
    const { lid, deg, k, free, x, y } = this.lap.v;
    const { rest } = this.me;
    laptop(p, { x: lerp(rest.x, x, free), y: lerp(rest.y, y, free), slope: lerp(rest.slope, 4, free), deg, k, lid, glow: lid * (0.8 + 0.2 * Math.sin(this.t * 1.15)) });
  }

  // ── 나 ──
  protected get keys() {
    return KEYS[+this.crossed];
  }
  settle(sec = 0.7) {
    const { me } = this;
    me.to({ ...TYPE, ...this.keys }, sec);
    me.hand = me.farHand = 'hand-type'; // 두 손 모두 손가락을 펴 자판 위에 올립니다
    me.type = 1;
  }
  protected *typing(sec: number): Script {
    this.settle();
    yield sec;
  }
  protected next() {
    const all: Record<string, () => Script> = { doze: () => this.doze(), stretch: () => this.stretch(), cross: () => this.cross(), sip: () => this.sip(), lean: () => this.lean(), aha: () => this.aha(), think: () => this.think(), scratch: () => this.scratch(), hum: () => this.hum(), pet: () => this.pet(), swap: () => this.swap() };
    if (!this.queue.length) this.queue = this.lineup();
    let name = 'swap';
    if (this.t < this.wearUntil) {
      // 고양이가 놀러 나가 있으면 쓰다듬기는 다음으로 미룹니다
      const at = this.queue.findIndex((n) => !(n === 'pet' && (this.crossed || this.playing)));
      name = this.queue.splice(Math.max(0, at), 1)[0];
      if (at < 0) name = 'think';
    }
    this.last = name;
    const act = all[name] ?? (() => this.together(name));
    const self = this;
    return (function* (): Script {
      if (name === 'doze' && self.me.v.specs > 0.5) yield* self.glasses(); // 졸리면 안경부터 벗습니다
      yield* act();
      yield* self.typing(rand(5, 9));
    })();
  }

  /** 모든 일을 한 번씩 섞어 늘어놓습니다. 짧은 일 두엇 사이에 긴 장면이 하나씩 들어가고, 다 나온 뒤에야 다시 섞습니다. */
  private lineup() {
    const first = this.last ? mixed(LONG) : opening('about-opened', LONG);
    const short = mixed(SHORT.filter((n) => n !== this.last));
    const lead = this.last || Math.random() < 0.5 ? 1 : 0;
    return [...short.splice(0, lead), ...first.flatMap((n) => [n, ...short.splice(0, 2)]), ...short];
  }

  protected *doze(): Script {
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
    me.to({ mx: 60, my: -82, ma: -115, up: 0, eye: 0, head: 6 }, 0.4);
    yield 0.45;
    for (let i = 0; i < 4; i++) {
      me.to({ mx: 58 + (i % 2) * 5, my: -84 + (i % 2) * 3 }, 0.16);
      yield 0.17;
    }
    me.to({ head: -4, eye: 1 }, 0.3);
    yield 0.2;
  }

  protected *stretch(): Script {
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
    if (Math.random() < 0.6 && !this.petting && !this.playing) this.catRun(this.catStretch()); // 하품은 옮습니다
  }

  /** 양반다리로 고쳐 앉거나, 다시 무릎을 세웁니다. */
  protected *cross(): Script {
    const { me } = this;
    me.type = 0;
    this.crossed = !this.crossed;
    me.to({ head: 9, tilt: 3 }, 0.4);
    yield 0.2;
    const held = { x: 100, y: -62, slope: 4 }; // 노트북을 들고
    this.lap.set({ x: this.me.rest.x, y: this.me.rest.y });
    this.lap.to({ free: 1 }, 0.25);
    this.lap.to({ x: held.x, y: held.y }, 0.42);
    me.to({ ...onKeys(held), tilt: -1 }, 0.42);
    yield 0.36;
    if (this.crossed) {
      // 먼 다리부터 접고, 가까운 다리를 그 위로 당겨 옵니다.
      me.to({ bx: CROSS.bx, by: -16, far: CROSS.far }, 0.55);
      yield 0.26;
      me.to({ by: CROSS.by }, 0.4);
      me.to({ ax: 86, ay: -14, aa: 14, fold: 0.5, thigh: CROSS.thigh, shin: CROSS.shin }, 0.4);
      yield 0.24;
      me.to(CROSS, 0.5, 0.1);
      yield 0.3;
    } else {
      me.to({ ax: 92, ay: -20, aa: -10, fold: 0.4 }, 0.36);
      yield 0.22;
      me.to(LEGS, 0.55, 0.1);
      me.to({ by: -17 }, 0.3);
      yield 0.24;
      me.to({ by: LEGS.by }, 0.3, 0.1);
      yield 0.2;
    }
    this.lap.to({ free: 0 }, 0.5); // 다시 내려놓습니다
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

  protected *sip(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ head: -4, up: 1, gx: -1, gy: 1 }, 0.35);
    yield 0.35;
    me.to({ mx: CUP + 14.6, my: -16, ma: 130, mk: 1, tilt: -9, curve: 14, head: 10, up: 0 }, 0.75);
    yield 0.8;
    this.cupIn = 'hand';
    me.hand = 'hand-fist';
    me.hold = (p) => p.group(12, -1, -me.wrist - 27 * clamp(me.v.gx), 1, 1, () => p.sprite('cup', -9, 5));
    me.to({ mx: 72, my: -58, ma: -50, tilt: 2, head: -2 }, 0.9);
    yield 0.9;
    me.to({ mx: 65, my: -80, ma: -72, gx: 1, head: -13, tilt: -2, eye: 0 }, 0.55);
    yield 1.7;
    me.to({ mx: 74, my: -56, ma: -45, gx: 0, head: 2, eye: 0.6, smile: 0.9 }, 0.6);
    yield 1.2;
    me.to({ mx: CUP + 14.6, my: -16, ma: 130, tilt: -9, head: 9, smile: 0 }, 0.85);
    yield 0.92;
    this.cupIn = 'ground';
    me.hold = null;
    me.hand = 'hand-type';
  }

  protected *aha(): Script {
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

  protected *think(): Script {
    const { me } = this;
    me.type = 0;
    me.hand = 'hand-fist';
    me.to({ mx: 60, my: -66, ma: -82, tilt: 12, head: -5, up: 1, gx: 0.7, gy: -1 }, 0.8); // 턱을 괴고
    yield 1.7;
    me.to({ gx: -0.6, head: -9 }, 0.5);
    yield 1.5;
    me.to({ gx: 0.4, head: -2, tilt: 14 }, 0.8);
    yield 1.2;
    me.to({ up: 0, head: 9 }, 0.5);
    yield 1;
    me.hand = 'hand-type';
  }

  /** 품에서 안경을 꺼내 쓰고, 다음 차례에는 벗어 다시 품에 넣습니다. */
  protected *glasses(): Script {
    const { me } = this;
    const on = me.v.specs > 0.5;
    const [pocket, face] = [{ mx: 58, my: -50, ma: -80 }, { mx: 69, my: -78, ma: -112 }];
    me.type = 0;
    if (on) {
      me.to({ ...face, head: 3 }, 0.6);
      yield 0.62;
      me.s.set({ carry: 1 });
      me.to({ specs: 0, eye: 0, head: -2 }, 0.3, 0);
      me.to({ mx: 74, my: -64, ma: -95 }, 0.42);
      yield 0.6;
      me.to({ eye: 1, up: 1 }, 0.3); // 눈을 한 번 꼭 감았다 뜹니다
      yield 0.5;
      me.to({ ...pocket, up: 0, head: 5 }, 0.7);
      yield 0.42;
      me.to({ carry: 0 }, 0.3, 0);
      yield 0.45;
    } else {
      me.to({ ...pocket, head: 6 }, 0.6);
      yield 0.65;
      me.to({ carry: 1 }, 0.3, 0);
      me.to({ mx: 74, my: -62, ma: -95, up: 1, head: 2 }, 0.6);
      yield 0.7;
      me.to({ ...face, head: 5 }, 0.42);
      yield 0.22;
      me.to({ specs: 1 }, 0.3, 0);
      yield 0.42;
      me.to({ my: -80, head: -3 }, 0.2); // 코에 맞게 살짝 밀어 올립니다
      yield 0.4;
      me.to({ carry: 0 }, 0.3, 0);
      me.wink();
      yield 0.2;
    }
    me.to({ head: 0, up: 0 }, 0.4);
  }

  protected *scratch(): Script {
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

  /** 뒤로 기댄 자세. 여기서는 두 손으로 바닥을 짚고, 첫 화면에서는 베개에 등을 맡깁니다(room/home.ts). */
  protected readonly back_: Partial<Pose> & { tilt: number } = { mx: 14, my: -12.5, ma: 100, mk: 1, nx: 24, ny: -10, tilt: -15 };
  protected readonly laze: Partial<Pose> = LEAN;
  /** 뒤로 기대어 흥얼거립니다. */
  protected *hum(): Script {
    const { me } = this;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-fist', 'hand-fist'];
    const { tilt } = this.back_;
    me.to({ curve: 8, ...this.back_, head: -13, eye: 0, smile: 0.7 }, 0.95);
    yield 1;
    this.notes = this.t;
    for (let i = 0; i < 10; i++) {
      const a = i % 2;
      me.to({ head: a ? -7 : -18, tilt: tilt + (a ? 2 : -1), aa: a && !this.crossed ? -17 : 0 }, 0.42);
      yield 0.42;
    }
    this.notes = -1;
    me.to({ hx: SIT.hx, aa: this.crossed ? 8 : 0, eye: 1 }, 0.3);
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
  }

  /** 지금 쓰고 있는 것 */
  protected get wearing(): keyof Cover['worn'] {
    const v = this.me.v;
    return v.phones > 0.5 ? 'phones' : v.specs > 0.5 ? 'glasses' : 'none';
  }
  /** 쓰던 것을 벗고, 그동안 가장 덜 쓴 것으로 바꿉니다. 맨얼굴이 차례면 벗기만 합니다. */
  protected *swap(): Script {
    const now = this.wearing;
    const to = (['none', 'glasses', 'phones'] as const).filter((m) => m !== now).sort((a, b) => this.worn[a] - this.worn[b])[0];
    if (now === 'glasses') yield* this.glasses();
    if (now === 'phones') yield* this.headphones(0);
    if (to === 'glasses') yield* this.glasses();
    if (to === 'phones') yield* this.jam();
    this.wearUntil = this.t + rand(24, 34);
  }
  /** 두 손으로 헤드폰을 머리에 씌우거나 벗깁니다. */
  protected *headphones(on: 0 | 1): Script {
    const { me } = this;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-open', 'hand-open'];
    me.to({ mx: 22, my: -114, ma: -66, mk: -1, nx: 30, ny: -118, na: -70, head: -4, eye: 1, up: 0 }, 0.55);
    yield 0.55;
    me.to({ phones: on }, 0.5, on ? 0.18 : 0);
    yield 0.55;
    if (!on) {
      me.to({ ...this.keys, mx: 58, my: -50, ma: -80 }, 0.5); // 옆에 내려놓고
      yield 0.5;
    }
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    this.settle(0.5);
    me.to({ smile: 0 }, 0.3);
    yield 0.4;
  }
  /** 헤드폰을 쓰고, 잠깐 눈을 감고 노래를 듣다가, 그대로 노래를 들으며 집중해서 신나게 두드립니다. */
  protected *jam(): Script {
    const { me } = this;
    yield* this.headphones(1);
    me.type = 0;
    [me.hand, me.farHand] = ['hand-fist', 'hand-fist'];
    const tilt = this.back_.tilt + 6;
    me.to({ ...this.back_, tilt, curve: 12, head: -10, eye: 0, smile: 0.7 }, 0.8);
    yield 0.8;
    this.notes = this.t;
    for (let i = 0; i < 8; i++) {
      me.to({ head: i % 2 ? -5 : -14, tilt: tilt + (i % 2 ? 1 : -1.5) }, 0.42); // 눈 감고 박자를 탑니다
      yield 0.42;
    }
    // 그대로 노래를 들으며 몸을 노트북 쪽으로 당겨 집중합니다.
    this.settle(0.5);
    me.to({ hx: SIT.hx, tilt: SIT.tilt + 4, head: 6, eye: 1, smile: 0.3 }, 0.5);
    yield 0.5;
    for (let i = 0; i < 26; i++) {
      me.to({ head: 6 + (i % 2) * 2.4, tilt: SIT.tilt + 4 + (i % 2) * 0.8, smile: i % 8 < 4 ? 0.3 : 0.6 }, 0.2);
      yield 0.3;
    }
    this.notes = -1;
    me.to({ tilt: SIT.tilt, head: 0, smile: 0 }, 0.5);
  }

  /** 한 번쯤은 노트북을 덮어 옆에 두고 벽에 기댑니다. 고양이가 무릎에 올라와 눈을 감으면, 쓰다듬으며 이런저런 생각을 합니다. */
  protected *lean(): Script {
    const { me, lap } = this;
    if (this.crossed) yield* this.cross();
    me.type = 0;
    const knee = lapOf(me.v);
    lap.set({ x: knee.x, y: knee.y });
    me.to({ mx: knee.x + 2, my: knee.y - 42, ma: -10, head: 5 }, 0.45); // 뚜껑을 잡아
    yield 0.45;
    lap.to({ lid: 0 }, 0.5); // 덮고
    me.to({ mx: knee.x - 26, my: knee.y - 10, ma: 8 }, 0.5);
    yield 0.55;
    lap.to({ free: 1 }, 0.2);
    lap.to({ x: 112, y: -54 }, 0.45);
    me.to({ mx: 80, my: -60, ma: 6, tilt: 14, head: 8 }, 0.45);
    yield 0.4;
    this.aside = true;
    lap.to({ x: 122, y: 5 }, 0.55); // 옆에 내려놓습니다
    me.to({ mx: 90, my: -20, ma: 30, tilt: 30, curve: 28, nx: 74, ny: -40 }, 0.55);
    yield 0.65;
    // 기지개를 켜듯 물러앉으면 벽이 톡 생깁니다.
    this.wallUp.to({ on: 1 }, 0.5, 0.1);
    me.to({ ...this.laze, mx: 62, my: -40, ma: 40, nx: 70, ny: -38, na: 30, head: -4, tall: 80 }, 0.9, 0.12);
    yield 0.62;
    this.pop(WALL - 4, -112);
    me.to({ eye: 0, head: -14, smile: 0.6 }, 0.6); // 후
    yield 0.9;
    this.petting = true;
    while (this.playing) yield 0.1; // 놀던 고양이를 기다립니다
    this.catRun(this.nestle());
    me.to({ eye: 1, up: 1, gx: 1, gy: 0.6, head: 4 }, 0.5);
    while (!this.onLap) yield 0.05;
    me.to({ mx: 60, my: -70, nx: 66, ny: -70, na: -20 }, 0.25);
    yield 0.6;
    me.overLap = false;
    me.to({ nx: 72, ny: -34, na: 20, up: 0, eye: 1, smile: 0.8, head: 10, gx: 0 }, 0.7);
    // 등을 천천히 쓸어내리다가, 문득 위를 올려다봅니다.
    for (let i = 0; i < 9; i++) {
      if (i === 3) {
        me.to({ up: 1, gx: 0.5, gy: -1, head: -12, smile: 0 }, 1);
        this.musing = this.t;
      }
      if (i === 7) {
        this.musing = -1;
        me.to({ up: 0, eye: 0, head: -8, smile: 0.7 }, 0.9);
      }
      me.to({ mx: 70, my: -59, ma: 12 }, 0.55, 0);
      yield 0.6;
      me.to({ mx: 60, my: -50, ma: 34 }, 0.95, 0);
      yield 1;
    }
    // 고양이를 깨우고 다시 일을 시작합니다.
    me.to({ up: 1, gx: 1, gy: 0.8, eye: 1, head: 6, mx: 62, my: -74, ma: -10, nx: 66, ny: -72 }, 0.6);
    this.petting = false;
    while (this.onLap) yield 0.05;
    me.overLap = true;
    me.hand = me.farHand = 'hand-type';
    this.wallUp.to({ on: 0 }, 0.5, 0);
    me.to({ ...LEGS, hx: SIT.hx, hy: SIT.hy, tall: SIT.tall, tilt: 28, curve: 28, head: 6, mx: 90, my: -20, ma: 30, up: 0, gx: 0, gy: 0, smile: 0 }, 0.8);
    yield 0.8;
    const back = lapOf({ ...SIT, ...LEGS } as Pose);
    lap.to({ x: 112, y: -54 }, 0.5);
    me.to({ mx: 82, my: -62, ma: 4, tilt: 12, curve: SIT.curve }, 0.5);
    yield 0.42;
    this.aside = false;
    lap.to({ x: back.x, y: back.y }, 0.4);
    me.to({ mx: back.x - 26, my: back.y - 8, ma: 4, tilt: 8 }, 0.4);
    yield 0.45;
    lap.to({ free: 0, lid: 1 }, 0.6);
    me.to({ mx: back.x + 2, my: back.y - 40, ma: -20 }, 0.5);
    yield 0.6;
  }
  /** 무릎으로 뛰어올라 몸을 말고 눈을 감습니다. petting 이 끝나면 내려옵니다. */
  protected *nestle(): Script {
    const { cat } = this;
    yield* this.walk(LAP[0] + 62, 40);
    if (cat.face > 0) {
      cat.to({ yaw: 4 }, 0.2);
      yield 0.15;
      cat.face = -1;
      cat.to({ yaw: 27 }, 0.35);
      yield 0.3;
    }
    cat.to('crouch', 0.35);
    cat.to({ pitch: -1.2 }, 0.3);
    yield 0.5;
    cat.press(-3);
    cat.to('leap', 0.16);
    const sec = cat.leap(LAP[0], LAP[1], 14);
    yield sec * 0.35;
    cat.to('tuck', sec * 0.42);
    yield sec * 0.65;
    this.onLap = true;
    cat.press(2.4);
    cat.to('stand', 0.25);
    yield 0.7;
    cat.to({ yaw: 4 }, 0.2);
    yield 0.15;
    cat.face = 1;
    cat.to({ yaw: 27 }, 0.35);
    yield 0.35;
    for (let i = 0; i < 4; i++) {
      cat.to(i % 2 ? { ax: 10, ay: 0, bx: 6, by: -3 } : { ax: 10, ay: -3, bx: 6, by: 0 }, 0.2); // 자리를 고르듯 꾹꾹 밟고
      yield 0.24;
    }
    cat.to('loaf', 0.7);
    cat.wag = 0.5;
    yield 1.4;
    cat.to('sleep', 1.3);
    while (this.petting) {
      cat.to({ hy: -1.4, happy: 1 }, 0.8);
      yield 0.8;
      cat.to({ hy: 0.2 }, 0.9);
      yield 0.8;
    }
    cat.wag = 1;
    cat.to('stretch', 0.6);
    yield 0.9;
    cat.to('crouch', 0.3);
    yield 0.35;
    this.onLap = false;
    cat.face = 1;
    cat.to('leap', 0.16);
    const down = cat.leap(HOME, 0, 8);
    yield down * 0.4;
    cat.to('reach', 0.2);
    yield down * 0.6;
    cat.press(2.6);
    cat.to('crouch', 0.16);
    yield 0.3;
  }

  /** 고양이가 다가오면 쓰다듬어 줍니다. */
  protected *pet(): Script {
    const { me, cat } = this;
    this.petting = true;
    this.catRun(this.come());
    me.to({ head: 2, up: 1, gx: 0.8, gy: 1 }, 0.4);
    me.type = 0.4;
    yield 2.1;
    me.type = 0;
    me.hand = 'hand-open';
    me.to({ tilt: 27, curve: 26, head: 2, mx: 121, my: -51, ma: 32, smile: 1, up: 0, nx: 84, ny: -60 }, 0.85);
    yield 0.9;
    for (let i = 0; i < 6; i++) {
      me.to(i % 2 ? { mx: 118, my: -52, ma: 26 } : { mx: 126, my: -45, ma: 46 }, 0.46);
      cat.to({ hy: i % 2 ? -5 : -3, ha: i % 2 ? -9 : 5, happy: 1, eye: 0, ears: i % 2 ? 0.2 : 0.7, pitch: -0.8 }, 0.42);
      yield 0.46;
    }
    me.to({ mx: 104, my: -70, ma: 0, tilt: 10, smile: 0.6 }, 0.5);
    yield 0.4;
    me.hand = 'hand-type';
    this.petting = false;
  }

  // ── 노트북 ──
  /** 노트북을 덮어 앞에 내려 둡니다. */
  *shut(): Script {
    const { me, lap } = this;
    if (this.crossed) yield* this.cross();
    me.type = 0;
    const knee = lapOf(me.v);
    lap.set({ x: knee.x, y: knee.y });
    me.to({ mx: knee.x + 2, my: knee.y - 42, ma: -10, head: 5 }, 0.6);
    yield 0.6;
    lap.to({ lid: 0 }, 0.6);
    me.to({ mx: knee.x - 26, my: knee.y - 10, ma: 8 }, 0.6);
    yield 0.65;
    lap.to({ free: 1 }, 0.25);
    lap.to({ x: 112, y: -54 }, 0.55);
    me.to({ mx: 80, my: -60, ma: 6, tilt: 14, head: 8 }, 0.55);
    yield 0.5;
    this.aside = true;
    lap.to(ASIDE, 0.7);
    me.to({ mx: 90, my: -20, ma: 30, tilt: 28, curve: 27, nx: 74, ny: -40 }, 0.7);
    yield 0.8;
  }
  *open(): Script {
    const { me, lap } = this;
    me.hand = me.farHand = 'hand-type';
    me.to({ ...LEGS, hx: SIT.hx, hy: SIT.hy, tall: SIT.tall, tilt: 28, curve: 27, head: 6, eye: 1, mx: 90, my: -20, ma: 30, nx: 74, ny: -44, up: 0, gx: 0, gy: 0, smile: 0 }, 0.9);
    yield 0.9;
    const back = lapOf({ ...SIT, ...LEGS } as Pose);
    lap.to({ x: 112, y: -54 }, 0.6);
    me.to({ mx: 82, my: -62, ma: 4, tilt: 12, curve: SIT.curve }, 0.6);
    yield 0.5;
    this.aside = false;
    lap.to({ x: back.x, y: back.y }, 0.5);
    me.to({ mx: back.x - 26, my: back.y - 8, ma: 4, tilt: 8 }, 0.5);
    yield 0.55;
    lap.to({ free: 0, lid: 1 }, 0.7);
    me.to({ mx: back.x + 2, my: back.y - 40, ma: -20 }, 0.6);
    yield 0.7;
  }

  // ── 작은 이야기 ──
  /** 한 장면을 통째로 쓰는 이야기(acts.ts). 끝난 뒤에도 고양이가 쓴 모자처럼 남은 것은 fading 이 되면 옅어지며 사라집니다. */
  protected plays: Record<string, new (h: never) => Act> = { plane: Plane, bubbles: Bubbles, snap: Snap };
  protected scene: Act | null = null;
  protected left = 1;
  protected fading = false;
  /** 허공에 긋는 선의 색. 종이 위에서는 먹 그대로 씁니다. */
  readonly chalk: Tint | undefined = undefined;
  /** 다 나온 사진을 걸어 두는 자리. 소개 표지에서는 글자 끝에 겁니다. */
  get hook(): Pt {
    const at = this.letters?.tops.find((l) => l.n === 3);
    return at ? [at.x, at.y + 4] : [150, -150];
  }
  protected *stage(name: string): Script {
    this.scene = new this.plays[name](this as never);
    [this.left, this.fading] = [1, false];
    yield* this.scene.play();
  }
  protected layer(p: Painter, name: 'back' | 'lap' | 'front') {
    if (!this.scene || this.left < 0.01) return;
    const old = p.fade;
    p.fade = old * this.left;
    this.scene[name](p);
    p.fade = old;
  }
  /** 놀던 고양이가 제자리에 돌아오기를 기다렸다가 함께 장면을 시작합니다. */
  protected *together(name: string): Script {
    this.engaged = true;
    while (this.playing) yield 0.2;
    this.calm();
    this.catRun(this.rest(9));
    yield* this.stage(name);
    this.fading = true;
    this.engaged = false;
  }
  protected engaged = false; // 고양이와 함께하는 장면을 기다리거나 하는 동안

  // ── 고양이 ──
  protected perched = false; // 나비가 코에 앉은 동안
  *pose(name: CatPoseName, sec: number, hold: number): Script {
    this.cat.to(name, sec);
    yield hold;
  }
  protected *rest(sec: number): Script {
    const { cat } = this;
    cat.face = 1;
    cat.wag = 1;
    if (Math.random() < 0.35) {
      yield* this.pose('wrap', 0.8, sec * 0.5); // 꼬리를 발 앞에 두르고
      cat.greet();
      yield sec * 0.5;
    } else yield* this.pose('back', 0.75, sec);
  }
  /** 목적지에 가까워지면 천천히 멈춥니다. */
  *walk(to: number, pace = 34): Script {
    const { cat } = this;
    cat.to('stand', 0.5);
    yield 0.3;
    const face = to > cat.x ? 1 : -1;
    if (face !== cat.face) {
      cat.to({ yaw: 4 }, 0.3); // 고개부터 돌리고
      yield 0.2;
      cat.face = face;
      cat.to({ yaw: 27 }, 0.5);
      yield 0.3;
    }
    while ((to - cat.x) * face > 0.6) {
      cat.pace = Math.min(pace, (to - cat.x) * face * 3 + 4);
      yield 0.02;
    }
    cat.pace = 0;
    yield 0.25;
  }
  /** 글자를 톡 건드립니다. */
  touch(letter: number, force: number) {
    this.on.touch?.(letter, force);
  }
  sway(...by: Parameters<Sway>) {
    this.on.sway?.(...by);
  }
  protected get playing() {
    const { cat } = this;
    return cat.flying || cat.y < -1 || (!!this.cushion && !this.cushion.over) || !!cat.prey || this.moth.v.on > 0.1 || Math.abs(cat.x - HOME) > 12;
  }
  /** 화면 폭이 바뀌면 글자의 자리도 바뀝니다. 올라가 있던 고양이는 제자리로 돌아옵니다. */
  place(letters: Letters | null, wall: number, right = 999) {
    const tops = letters?.tops.filter((l) => l.x < right - 26) ?? []; // 화면 밖으로 몸이 나가는 자리는 뺍니다
    this.letters = letters && tops.length ? { ...letters, tops } : null;
    [this.wall, this.right] = [wall, right];
    if (this.leaving || this.cat.y > -1) return;
    this.calm();
    this.cat.to('leap', 0.16); // 앉은 채 미끄러져 보이지 않도록 뛰는 자세로 내려옵니다
    this.cat.leap(HOME, 0, 14);
    this.catRun(this.rest(3));
  }
  protected calm() {
    const { cat } = this;
    this.cushion?.drop();
    this.den?.drop();
    this.den = null;
    cat.prey = cat.track = null;
    cat.lick = cat.wiggle = cat.pace = 0;
    cat.wag = 1;
    this.moth.to({ on: 0 }, 0.3);
  }
  /** 고양이에게 새 대본을 줍니다. 걷던 중에 바뀌어도 앉은 채 미끄러지지 않도록 걸음부터 멈춥니다. */
  catRun(script: Script) {
    this.cat.pace = 0;
    this.cushion?.drop();
    this.its.run(script);
  }
  /** 고개부터 돌리고 몸이 따라 돕니다. */
  *turn(to: number): Script {
    const { cat } = this;
    const face = to > cat.x ? 1 : -1;
    if (face === cat.face) return;
    cat.to({ yaw: 4 }, 0.2);
    yield 0.12;
    cat.face = face;
    cat.to({ yaw: 27 }, 0.35);
    yield 0.2;
  }
  /** 웅크렸다가 뛰어 내려앉습니다. 몸을 펴고, 모으고, 앞발부터 딛는 순서가 뛰는 시간에 맞춰 이어집니다. */
  *hop(x: number, y: number, { over = 12, ready = 0.3, letter = -1, g = 760 } = {}): Script {
    const { cat } = this;
    if (Math.abs(x - cat.x) > 4) yield* this.turn(x);
    cat.track = null;
    cat.to('crouch', ready);
    cat.to({ pitch: y < cat.y - 8 ? -1.5 : 0.9 }, ready * 0.7);
    yield ready;
    cat.press(2.2);
    yield 0.09;
    cat.press(-3);
    cat.to('leap', 0.17);
    const sec = cat.leap(x, y, over, g);
    yield sec * 0.44;
    cat.to('tuck', sec * 0.42);
    yield sec * 0.26;
    cat.to('reach', 0.2);
    yield sec * 0.3 + 0.01;
    cat.press(2.8);
    cat.to('crouch', 0.17, 0.12);
    if (letter >= 0) this.on.touch?.(letter, 1);
    yield 0.2;
  }
  /** 앞발로 허공을 휙 할큅니다. */
  *swat(n: number, letter = -1): Script {
    const { cat } = this;
    cat.to('bat', 0.28);
    yield 0.26;
    for (let i = 0; i < n; i++) {
      cat.to(i % 2 ? { ax: 9, ay: -20, bx: 15, by: -36, cx: 3.4 } : { ax: 18, ay: -22, bx: 8, by: -24, cx: 4.4 }, 0.13);
      this.darts = 1;
      if (letter >= 0) this.on.touch?.(letter, 0.4);
      yield 0.15;
      cat.to({ ax: 13, ay: -38, bx: 9, by: -26, cx: 2 }, 0.2);
      yield 0.24;
    }
  }
  protected *home(): Script {
    const { cat } = this;
    if (cat.y < -1) {
      yield* this.turn(HOME);
      cat.to('stand', 0.35);
      cat.to({ pitch: 1.2, ha: 9, cy: -16.5, hy: -3 }, 0.4); // 아래를 내려다보고
      yield 0.6;
      cat.to({ ax: 14, ay: 2 }, 0.25); // 앞발을 슬쩍 뻗어 본 뒤
      yield 0.35;
      yield* this.hop(HOME, 0, { over: 7, ready: 0.24 });
    }
    yield* this.walk(HOME, 30);
  }
  /** 글자 안에 쏙 들어가 앉았다가, 글자 끝에 매달려 기어오르고, 꼭대기에서 꼬리를 늘어뜨립니다. */
  protected *climb(): Script {
    const { cat, letters } = this;
    if (!letters) return;
    const bowl = letters.bowls.find((b) => b.r - b.l > 20);
    const tops = letters.tops;
    yield* this.pose('sit', 0.5, 0.5);
    cat.prey = [(bowl ?? tops[0]).x, (bowl ?? tops[0]).y - 30]; // 저기 올라가 볼까
    yield 0.9;
    cat.flick();
    yield 0.4;
    cat.prey = null;
    cat.to('crouch', 0.4);
    cat.to({ pitch: -1.4 }, 0.3);
    yield 0.4;
    cat.wiggle = 0.9;
    yield 0.8;
    cat.wiggle = 0;
    if (bowl) {
      const x = bowl.x - 1.5;
      yield* this.hop(x, bowl.y, { over: 16, ready: 0.12, letter: bowl.n });
      yield* this.pose('sit', 0.5, 0.8);
      cat.to({ yaw: -30 }, 0.5); // 글자 틀 사이로 이쪽저쪽 내다봅니다
      yield 0.9;
      cat.to({ yaw: 30, ha: -6 }, 0.45);
      yield 0.6;
      yield* this.swat(3, bowl.n);
      yield* this.pose('wrap', 0.6, 0.8);
      cat.greet();
      yield 1.4;
    }
    const at = bowl ? tops.filter((l) => l.n > bowl.n) : tops.slice(0, 1);
    const top = at[0] ?? tops[0];
    yield* this.hang(top);
    yield* this.pose('sit', 0.5, 0.7);
    cat.to({ ha: 12, eye: 0.6 }, 0.4);
    yield 0.5;
    cat.to({ ha: 0, eye: 1 }, 0.3);
    const rest = tops[tops.length - 1];
    if (rest !== top) yield* this.across(tops.slice(tops.indexOf(top) + 1));
    yield* this.lounge();
    yield* this.home();
  }
  /** 조금 모자라게 뛰어 앞발로 매달렸다가, 뒷발을 버둥거리며 올라섭니다. */
  protected *hang(to: Ledge): Script {
    const { cat } = this;
    yield* this.turn(to.x);
    cat.to('crouch', 0.3);
    cat.to({ pitch: -1.6 }, 0.25);
    yield 0.34;
    cat.press(2.4);
    yield 0.09;
    cat.press(-3);
    cat.to('leap', 0.15);
    const sec = cat.leap(to.x - 5 * cat.face, to.y + 41, 3);
    yield sec * 0.55;
    cat.to('hang', 0.24);
    yield sec * 0.45 + 0.01;
    this.on.touch?.(to.n, 1.3);
    cat.press(-2.2);
    for (let i = 0; i < 5; i++) {
      cat.to(i % 2 ? { ex: 5, ey: 4, fx: -9, fy: 10, rx: -6.5 } : { ex: -7, ey: 10, fx: 2, fy: 5, rx: -3 }, 0.2);
      yield 0.2;
    }
    cat.press(1.4);
    cat.to({ cy: -29, ry: -13, ex: 4, ey: -2, fx: -1, fy: 0 }, 0.2);
    yield 0.18;
    cat.to('tuck', 0.3);
    cat.leap(to.x, to.y, 5, 420);
    yield 0.5;
    cat.to('crouch', 0.2);
    cat.press(1.8);
    this.on.touch?.(to.n, 0.7);
    yield 0.34;
  }
  /** 글자 꼭대기를 징검다리처럼 건넙니다. */
  protected *across(steps: Ledge[], quick = false): Script {
    const { cat } = this;
    for (const to of steps) {
      if (to.r - to.l > 26 && !quick) {
        yield* this.hop(lerp(to.l, to.r, 0.3), to.at(lerp(to.l, to.r, 0.3)), { over: 12, ready: 0.22, letter: to.n });
        cat.track = to.at;
        yield* this.walk(lerp(to.l, to.r, 0.62), 24);
        cat.track = null;
      } else yield* this.hop(to.x, to.y, { over: quick ? 9 : 13, ready: quick ? 0.1 : 0.26, letter: to.n });
    }
  }
  /** 꼭대기에 엎드려 꼬리를 아래로 늘어뜨리고 까딱입니다. */
  protected *lounge(): Script {
    const { cat } = this;
    cat.to('loaf', 0.7);
    cat.to({ ta: 98, tc: 34, tl: 36, legs: 0.36 }, 0.8);
    yield 0.8;
    yield* this.yawn();
    cat.wag = 1.7;
    cat.greet();
    yield 1.6;
    cat.to({ ha: 12, hy: -3.4, eye: 0.35 }, 1);
    yield 2.2;
    cat.flick();
    cat.to({ ha: -6, hy: -6.4, eye: 1, yaw: -24 }, 0.35);
    yield 0.9;
    cat.wag = 1;
  }
  protected follow() {
    const { cat, moth } = this;
    cat.prey = [moth.v.x, moth.v.y];
  }
  protected *watch(sec: number): Script {
    for (let t = 0; t < sec; t += 0.03) {
      this.follow();
      yield 0.03;
    }
  }
  /** 나비가 날아갈 곳. 좁은 화면에서도 밖으로 나가지 않게 합니다. */
  protected drift(x: number, y: number, sec: number) {
    this.moth.to({ x: clamp(x, this.wall + 14, this.right - 16), y }, sec);
  }
  /** 전속력으로 달리다가 앞발로 버티며 미끄러져 멈춥니다. */
  protected *dash(to: number, pace = 230): Script {
    const { cat } = this;
    yield* this.turn(to);
    cat.to('stand', 0.16);
    cat.press(1.2);
    const side = cat.face;
    while ((to - cat.x) * side > 18) {
      cat.pace = Math.min(pace, cat.pace + 14);
      this.follow();
      yield 0.03;
    }
    cat.to('crouch', 0.16);
    cat.to({ ax: 21, bx: 17, rx: -13, ears: 0.5 }, 0.16);
    cat.pace = 0;
    yield 0.32;
  }
  /** 갑자기 날아든 나비를 쫓아 바닥과 글자 위를 뛰어다닙니다. */
  protected *hunt(): Script {
    const { cat, moth, letters } = this;
    const tops = letters?.tops ?? [];
    moth.set({ x: HOME + 130, y: -150, on: 0 });
    moth.to({ on: 1 }, 0.4);
    this.drift(HOME + 34, -74, 2);
    yield* this.pose('sit', 0.6, 0.7);
    cat.flick(0);
    cat.flick(1);
    cat.to({ eye: 1.35 }, 0.2);
    this.pop(cat.x + 4, -50);
    this.glance();
    yield* this.watch(0.8);
    for (const [x, y] of [[20, -58], [-8, -62], [26, -52]]) {
      this.drift(HOME + x, y, 0.8);
      yield* this.watch(0.55);
    }
    cat.prey = null;
    yield* this.swat(3);
    // 바닥에서 덮치기
    this.drift(HOME + 34, -44, 0.7);
    cat.to('crouch', 0.35);
    yield* this.watch(0.45);
    cat.wiggle = 1;
    yield* this.watch(0.7);
    cat.wiggle = 0;
    cat.prey = null;
    this.drift(HOME - 40, -104, 0.8);
    this.darts = 1;
    yield* this.hop(Math.min(HOME + 20, this.right - 30), 0, { over: 34, ready: 0.06 });
    yield* this.watch(0.35);
    // 내 앞을 가로질러 끝까지 달려갔다가
    const far = Math.max(this.wall + 16, -26);
    this.drift(far + 6, -66, 1.5);
    yield* this.dash(far + 14);
    cat.prey = null;
    this.drift(far + 40, -112, 0.7);
    this.darts = 1;
    yield* this.hop(far + 24, 0, { over: 44, ready: 0.08 });
    yield* this.watch(0.4);
    if (tops.length > 1) {
      // 글자 위까지 따라 올라갑니다.
      const first = tops[0];
      this.drift(first.x + 4, first.y - 34, 1.6);
      yield* this.dash(clamp(first.x - 26, far + 30, HOME + 10));
      yield* this.watch(0.3);
      cat.prey = null;
      yield* this.hop(first.x, first.y, { over: 18, ready: 0.16, letter: first.n });
      for (const [i, to] of tops.slice(1).entries()) {
        this.drift(to.x + 12, to.y - 40 - (i % 2) * 8, 0.7);
        yield* this.watch(0.16);
        cat.prey = null;
        yield* this.hop(to.x, to.y, { over: 16, ready: 0.12, letter: to.n });
      }
      const last = tops[tops.length - 1];
      this.drift(last.x + 8, last.y - 58, 0.6);
      yield* this.watch(0.35);
      cat.prey = null;
      yield* this.swat(4, last.n);
      this.darts = 1;
      const back = tops[Math.max(0, tops.length - 3)];
      this.drift(back.x + 6, back.y - 52, 1);
      yield* this.across(tops.slice(Math.max(0, tops.length - 3), -1).reverse(), true);
    } else {
      this.drift(HOME, -70, 1.4);
      yield* this.dash(HOME - 6);
    }
    // 지쳐 앉으면 나비가 코끝에 내려앉습니다.
    cat.to('sit', 0.45);
    yield* this.watch(0.8);
    cat.prey = null;
    cat.to({ pitch: 0.2, ha: 0, yaw: 24, eye: 1 }, 0.4);
    for (let t = 0; t < 1.1; t += 0.03) {
      this.drift(cat.nose[0] + 1, cat.nose[1] - 3, 0.8);
      yield 0.03;
    }
    this.perched = true;
    cat.wag = 0.3;
    cat.to({ eye: 1.3, pitch: 0.5, yaw: 12 }, 0.3);
    yield 1.5;
    cat.to({ eye: 0.3, ha: -10, pitch: -0.9, ears: 0.5 }, 0.45); // 에
    yield 0.55;
    this.perched = false;
    this.darts = 1;
    moth.set({ x: cat.nose[0], y: cat.nose[1] - 4 });
    this.drift(cat.x + 40, cat.y - 70, 0.5);
    cat.press(2.6);
    cat.to({ eye: 0, ha: 17, hy: -2.4, pitch: 1.1, ears: 1 }, 0.09, 0.25); // 취
    this.pop(cat.x + 16 * cat.face, cat.y - 22);
    yield 0.4;
    cat.to({ eye: 1, ha: 0, hy: -5, ears: 0, pitch: 0 }, 0.35);
    cat.wag = 1;
    yield* this.watch(0.5);
    moth.to({ x: cat.x + 150, y: cat.y - 130 }, 2.6);
    yield* this.watch(1.7);
    moth.to({ on: 0 }, 0.6);
    cat.prey = null;
    cat.to({ ...SITUP }, 0.4);
    yield 0.5;
    cat.to({ ax: 15, ay: -20, ha: 9, pitch: 1.2, eye: 0, happy: 1 }, 0.4); // 아무 일 없었다는 듯
    yield 0.4;
    cat.lick = 1;
    yield 1.5;
    cat.lick = 0;
    yield* this.pose('sit', 0.4, 0.4);
    yield* this.home();
  }
  /** 두드리던 손을 멈추고 나비 쪽을 올려다봅니다. */
  glance() {
    this.gaze(-13, 0.8, -0.7);
  }
  protected *come(): Script {
    const { cat } = this;
    yield* this.walk(134);
    cat.wag = 0.6;
    cat.to('sit', 0.6);
    cat.face = -1;
    yield 5;
    cat.greet();
    cat.to({ happy: 0, eye: 1, ha: 0, hy: -5, ears: 0 }, 0.4);
    yield 1;
    yield* this.walk(HOME);
  }
  protected *yawn(): Script {
    const { cat } = this;
    cat.to({ yawn: 1, eye: 0, ha: -10, pitch: -0.6 }, 0.5);
    yield 1;
    cat.to({ yawn: 0, eye: 1, ha: 0, pitch: 0 }, 0.4);
    yield 0.5;
  }
  protected *catStretch(): Script {
    const { cat } = this;
    yield 0.3;
    yield* this.pose('stand', 0.55, 0.5);
    cat.to('stretch', 0.95);
    yield 1.1;
    for (let i = 0; i < 2; i++) {
      cat.to({ ax: 29 - i * 3, ry: -23, cy: -8 }, 0.35); // 앞발을 번갈아 뻗습니다
      cat.to({ bx: 23 + i * 5 }, 0.35);
      yield 0.4;
    }
    cat.to({ yawn: 1 }, 0.4);
    yield 0.7;
    yield* this.pose('stand', 0.6, 0.5);
    cat.to({ rx: -9, cx: 13, cy: -20.5, ex: -16, fx: -21 }, 0.6); // 이번엔 뒷다리까지 쭉
    yield 0.7;
    yield* this.pose('stand', 0.5, 0.4);
  }
  protected *groom(): Script {
    const { cat } = this;
    yield* this.pose('sit', 0.75, 0.9);
    cat.to({ ax: 15, ay: -20, bx: 8, ha: 9, pitch: 1.2, eye: 0, happy: 1, yaw: 34 }, 0.5);
    yield 0.45;
    cat.lick = 1;
    yield 2.4;
    cat.lick = 0;
    for (let i = 0; i < 4; i++) {
      cat.to({ ax: 15, ay: -38, ha: -6, hy: -4 }, 0.34); // 귀 뒤까지 넘겼다가 얼굴로 쓸어내립니다
      yield 0.32;
      cat.to({ ax: 17, ay: -25, ha: 12, hy: -3, ears: 0.5 }, 0.34);
      yield 0.32;
    }
    cat.to({ ears: 0 }, 0.3);
    yield* this.pose('sit', 0.45, 0.7);
    cat.greet();
    yield 1.2;
  }
  protected *nap(): Script {
    const { cat } = this;
    yield* this.pose('stand', 0.55, 0.4);
    yield* this.walk(HOME - 7, 22); // 눕기 전에 제자리를 한 바퀴 돕니다
    yield* this.walk(HOME, 22);
    cat.to('loaf', 0.8);
    yield 0.4;
    cat.press(1.1);
    yield 1.3;
    yield* this.yawn();
    cat.greet();
    yield 1.6;
    cat.wag = 0.2;
    yield* this.pose('sleep', 1.7, rand(6, 10));
    cat.flick();
    cat.to({ ears: 0.3 }, 0.2);
    yield 0.8;
    cat.wag = 1;
    yield* this.pose('loaf', 0.9, 1);
    yield* this.catStretch();
  }
  protected *tumble(): Script {
    const { cat } = this;
    yield* this.pose('stand', 0.5, 0.35);
    yield* this.pose('loaf', 0.5, 0.45);
    cat.to('roll', 0.75, 0.16);
    yield 0.34;
    cat.press(1.2);
    yield 0.5;
    for (let i = 0; i < 9; i++) {
      const a = i % 2;
      cat.to(a ? { ax: 5, ay: -26, bx: 17, by: -19, ha: 134, ex: -9, ey: -26, rx: -11, cx: 9 } : { ax: 12, ay: -22, bx: 11, by: -25, ha: 152, ex: -4, ey: -23, rx: -9, cx: 7 }, 0.46);
      yield 0.4;
    }
    cat.to({ eye: 1, happy: 0 }, 0.3);
    yield 0.6;
    yield* this.pose('loaf', 0.7, 0.8);
    cat.greet();
    yield 1;
  }
  /** 나비를 눈으로 쫓다가 엉덩이를 씰룩이고 폴짝 뛰어오릅니다. */
  protected *pounce(): Script {
    const { cat, moth } = this;
    moth.set({ x: cat.x + 64, y: -84, on: 0 });
    moth.to({ on: 1 }, 0.4);
    moth.to({ x: cat.x + 26, y: -58 }, 1.6);
    yield* this.pose('sit', 0.6, 0.8);
    cat.to({ pitch: -1.5, ha: -10, eye: 1.3 }, 0.35);
    for (const [x, y] of [[8, -70], [30, -62], [22, -48]]) {
      moth.to({ x: cat.x + x, y }, 1);
      cat.to({ yaw: x < 15 ? 4 : 30 }, 0.5);
      yield 0.75;
    }
    cat.to('crouch', 0.5);
    cat.to({ pitch: -1.2 }, 0.3);
    yield 0.7;
    cat.wiggle = 1;
    yield 1;
    cat.wiggle = 0;
    cat.press(2.4);
    yield 0.1;
    // 뒷발로 차고 올라 몸을 쭉 폅니다.
    cat.to({ arch: 6, rx: -12, ry: -17, cx: 7, cy: -27, hx: 8, hy: -7, ax: 23, ay: -36, bx: 19, by: -31, ex: -20, ey: -3, fx: -24, fy: -1, ta: 150, tc: -20 }, 0.24);
    const from = cat.x;
    moth.to({ x: from + 44, y: -96 }, 0.5);
    for (let u = 0; u < 1; u += 0.036) {
      cat.y = -4 * u * (1 - u) * 25;
      cat.x = from + 11 * u;
      if (u > 0.55 && u < 0.6) cat.to({ ax: 15, ay: 0, bx: 11, by: 0, ex: -9, ey: -8, fx: -13, fy: -7, cy: -15, ry: -20 }, 0.2);
      yield 0.02;
    }
    cat.y = 0;
    cat.to('crouch', 0.24, 0.2);
    cat.press(3);
    moth.to({ x: from + 90, y: -150, on: 0 }, 1.8);
    yield 0.5;
    cat.to({ pitch: -1.6, yaw: 30 }, 0.4);
    yield 1;
    yield* this.pose('sit', 0.6, 0.7); // 아무 일 없었다는 듯
    cat.to({ ax: 15, ay: -20, ha: 9, pitch: 1.2, eye: 0, happy: 1 }, 0.4);
    yield 0.4;
    cat.lick = 1;
    yield 1.4;
    cat.lick = 0;
    yield* this.pose('sit', 0.4, 0.3);
    yield* this.walk(HOME, 26);
  }
  protected *peek(): Script {
    const { cat } = this;
    yield* this.pose('wrap', 0.7, 1.4);
    cat.to({ ha: 15, yaw: 10 }, 0.4, 0.2); // 갸웃
    yield 1.1;
    cat.to({ ha: -10, yaw: -22, pitch: -0.8 }, 0.5); // 무얼 하나 올려다보고
    yield 1.6;
    cat.greet();
    cat.to({ ha: 0, yaw: 27, pitch: 0 }, 0.5);
    yield 1.6;
  }
  /** 방석을 꾹꾹 누르다가 베고 좁니다. */
  protected *knead(): Script {
    yield* this.walk(Math.min(HOME, this.right - AT - HALF - 5), 26); // 좁은 화면에서는 방석이 잘리지 않을 만큼 물러섭니다
    this.cushion = new Knead(this);
    yield* this.cushion.play();
    if (Math.abs(this.cat.x - HOME) > 4) yield* this.walk(HOME, 26);
  }
  private lastCat = '';
  /** 글자 'o' 의 빈 속에 쏙 들어갔다가 끼어서 버둥거립니다(stuck.ts). */
  protected *stuck(): Script {
    const hole = this.letters?.hole;
    if (!hole) return yield* this.climb();
    this.den = new Stuck(this, hole);
    yield* this.den.play();
    yield* this.home();
  }
  protected nextCat() {
    const all: Record<string, () => Script> = { climb: () => this.climb(), stuck: () => this.stuck(), hunt: () => this.hunt(), knead: () => this.knead(), groom: () => this.groom(), nap: () => this.nap(), tumble: () => this.tumble(), pounce: () => this.pounce(), peek: () => this.peek(), stretch: () => this.catStretch() };
    if (!this.catQueue.length) {
      // 놀기와 쉬기를 번갈아 합니다. 들어올 때마다 순서가 다릅니다.
      const calm = mixed(CALM);
      const play = this.lastCat ? mixed(PLAY) : opening('about-played', PLAY);
      if (play[0] === this.lastCat) play.push(play.shift()!);
      this.catQueue = play.flatMap((n, i) => [n, calm[i]]);
    }
    const name = this.catQueue.shift()!;
    if (PLAY.includes(name)) this.lastCat = name;
    const self = this;
    return (function* (): Script {
      yield* all[name]();
      yield* self.rest(rand(3, 6));
    })();
  }

  // ── 떠나기 ──
  leave(edge: number) {
    if (this.leaving) return;
    this.leaving = true;
    this.edge = edge;
    this.sleepy = this.notes = this.musing = -1;
    this.me.to({ phones: 0 }, 0.4);
    this.petting = false;
    this.me.hold = null;
    this.cupIn = 'ground';
    this.perched = this.engaged = false;
    this.fading = true;
    this.me.overLap = true;
    this.me.to({ brow: 0, wow: 0, yawn: 0 }, 0.3);
    this.calm();
    this.mine.run(this.pack());
    const self = this;
    const far = this.cat.y < -1 || this.cat.flying || Math.abs(this.cat.x - HOME) > 24;
    this.catRun(
      (function* (): Script {
        while (self.cat.flying) yield 0.02;
        if (self.cat.y < -1) yield* self.hop(HOME, 0, { over: 7, ready: 0.12 }); // 글자가 쓸려 나가기 전에 내려옵니다
        else if (far) yield* self.dash(HOME);
        yield* self.chase();
      })(),
    );
  }
  protected *pack(): Script {
    const { me, lap, bag } = this;
    if (this.aside || this.wallUp.v.on > 0.1) {
      // 기대어 쉬던 중이면 먼저 노트북을 챙겨 바로 앉습니다.
      this.wallUp.to({ on: 0 }, 0.3, 0);
      this.aside = this.onLap = false;
      me.overLap = true;
      const seat = lapOf({ ...SIT, ...LEGS } as Pose);
      lap.to({ x: seat.x, y: seat.y }, 0.35);
      me.to({ ...LEGS, ...TYPE, hx: SIT.hx, hy: SIT.hy, tall: SIT.tall, mx: seat.x - 26, my: seat.y - 8, ma: 4 }, 0.35);
      yield 0.4;
    }
    const knee = lapOf(me.v);
    lap.set({ x: knee.x, y: knee.y });
    const low = 6;
    me.type = 0;
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    me.wink();
    me.to({ ...TYPE, up: 1, head: -11, gx: 1, gy: -0.6, smile: 1, tilt: 1, ...this.keys, tall: 79 }, 0.34);
    yield 0.42;
    me.to({ mx: knee.x - 1, my: knee.y - 40, ma: -30, up: 0, head: 3, tilt: 10 }, 0.26); // 뚜껑을 잡아
    yield 0.22;
    lap.to({ lid: 0 }, 0.34); // 덮고
    me.to({ mx: knee.x - 32, my: knee.y - 2, ma: 8, tilt: 7 }, 0.32);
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
    lap.to({ free: 1 }, 0.2);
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
    me.to({ ax: 72, ay: -9, aa: 0, bx: 88, by: -9, ba: 0, fold: 0, thigh: 44, shin: 38, far: 1, tilt: 30, curve: 26, head: -14, up: 1, gx: 1, gy: 0, mx: 82, my: -74, ma: 20 }, 0.3);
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
  protected *chase(): Script {
    const { me, cat } = this;
    cat.to('sit', 0.45);
    cat.face = -1;
    yield 1.5;
    cat.to({ ha: -12, pitch: -1.6 }, 0.4); // 일어서는 나를 올려다보고
    while (me.x + 80 < cat.x + 14) yield 0.03;
    cat.face = 1;
    cat.to({ ha: 4 }, 0.2);
    yield 0.2;
    this.pop(cat.x + 10, -48);
    cat.press(-1.6);
    cat.to({ ha: -8, eye: 1.35 }, 0.14, 0.3);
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

  pop(x: number, y: number) {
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
    if (PLAY.includes(name) || (CALM.includes(name) && !SHORT.includes(name))) {
      this.catQueue = [name];
      this.catRun(this.nextCat());
      return;
    }
    this.queue = [name];
    this.mine.run(this.next());
  }

  step(dt: number) {
    this.t += dt;
    if (!this.leaving) this.worn[this.wearing] += dt;
    if (this.slip >= 0) this.slip += dt;
    if (this.look > 0 && (this.look -= dt) <= 0) {
      this.look = 0;
      if (!this.leaving) this.settle(0.6);
    }
    if (!this.look) this.mine.step(dt);
    this.its.step(dt);
    if (!this.leaving) {
      if (!this.mine.busy) this.mine.run(this.next());
      if (!this.its.busy) this.catRun(this.engaged ? this.rest(3) : this.nextCat());
    }
    this.den?.step(dt);
    this.cushion?.step(dt);
    if (this.cushion?.gone) this.cushion = null;
    this.scene?.step(dt);
    if (this.fading && this.scene && (this.left -= dt / (this.leaving ? 0.3 : 1.1)) <= 0) this.scene = null;
    this.darts = Math.max(0, this.darts - dt * 1.4);
    for (const s of [this.lap, this.bag, this.moth, this.wallUp, this.me, this.cat]) s.step(dt);
  }

  protected carry(p: Painter) {
    const { x, y, deg, k } = this.bag.v;
    p.group(x, y, deg, k, k, () => {
      p.sprite('bag', 0, 0);
    });
  }
  draw(p: Painter) {
    const { me, cat, t } = this;
    const far = this.slip > 0 ? 2600 * Math.max(0, this.slip - 0.25) ** 2.4 : 0;
    p.sprite('ground', far * 0.8, 0);
    this.wall_(p);
    this.layer(p, 'back');
    this.den?.draw(p); // 글자처럼 나보다 뒤에 놓입니다
    if (this.cupIn === 'ground') {
      p.sprite('cup', CUP + far, -1, Math.min(24, far * 0.4));
      for (let i = 0; i < 2; i++) {
        const u = (t / 3.4 + i / 2) % 1;
        p.ink(Array.from({ length: 6 }, (_, j) => [CUP - 1 + far + i * 3 + Math.sin(j * 1.1 + t * 1.6 + i) * 1.3, -14 - u * 9 - j * 1.8]), 0.36, { alpha: during(u, 0, 1, 0.4) * 0.6 });
      }
    }
    if (this.bagAt === 'behind') this.carry(p);
    me.draw(p);
    if (this.aside) this.book(p);
    if (this.bagAt === 'front') this.carry(p);
    if (!this.onLap && !this.den?.inside) this.puss(p);
    this.layer(p, 'front');
    if (this.moth.v.on > 0.08) this.flutter(p);
    if (this.sleepy > 0) zzz(p, 70, -132, t - this.sleepy);
    if (this.notes > 0) this.tune(p, t - this.notes);
    if (this.musing > 0) this.muse(p, t - this.musing);
    spark(p, this.flash.x, this.flash.y, (t - this.flash.at) / 0.6);
  }
  /** 고양이와 고양이가 누르는 방석. 발은 방석의 뒷자락과 앞자락 사이에 놓입니다. */
  protected puss(p: Painter) {
    this.cushion?.back(p);
    this.cat.draw(p);
    this.cushion?.front(p);
  }
  /** 기댄 자리에만 슥슥 그려지는 벽. 세로선 하나에 벽돌 몇 장과 빗금뿐입니다. */
  protected wall_(p: Painter) {
    const on = this.wallUp.v.on;
    if (on < 0.02) return;
    const grow = (a: number, b: number) => ease((on - a) / (b - a));
    const line = (from: Pt, to: Pt, a: number, b: number, w: number, alpha = 1) => {
      const u = grow(a, b);
      if (u < 0.02) return;
      p.ink(Array.from({ length: 12 }, (_, i): Pt => [lerp(from[0], to[0], (i / 11) * u) + Math.sin(i * 1.7 + from[1]) * 0.35, lerp(from[1], to[1], (i / 11) * u) + Math.sin(i * 2.3 + from[0]) * 0.3]), w, { taper: 0.25, alpha });
    };
    line([WALL, 0], [WALL - 1, -158], 0, 0.6, 0.95);
    line([WALL + 1.6, -6], [WALL + 0.4, -150], 0.1, 0.7, 0.45, 0.6);
    line([WALL, -158], [WALL - 20, -156], 0.5, 0.75, 0.7);
    // 벽돌 몇 장
    for (const [x, y, w] of [[-1, -140, 12], [-1, -128, 8], [-6, -100, 11], [-1, -88, 13], [-2, -56, 9], [-1, -44, 13]]) line([x, y], [x - w, y + 0.6], 0.55, 0.9, 0.5, 0.75);
    for (const [x, y] of [[-8, -140], [-5, -100], [-10, -88], [-7, -56]]) line([x, y], [x - 0.4, y + 12], 0.65, 0.95, 0.45, 0.7);
  }
  /** 머리 위로 피어오르는 생각 */
  protected muse(p: Painter, t: number) {
    for (let i = 0; i < 3; i++) {
      const u = ease((t - i * 0.35) / 0.5);
      const [x, y, k] = [[60, -146, 1.5], [68, -155, 2.5], [81, -166, 4.2]][i];
      const bob = Math.sin(t * 1.6 - i * 0.7) * 1.2;
      if (u > 0.02) p.ink(Array.from({ length: 17 }, (_, j): Pt => [x + Math.cos((j / 15) * 6.4) * k * u, y + bob + Math.sin((j / 15) * 6.4) * k * 0.86 * u]), 0.5, { taper: 0.2 });
    }
  }
  protected flutter(p: Painter) {
    const { x, y, on } = this.moth.v;
    const { t, darts, perched } = this;
    // 날 때는 빠르게 치다 잠깐 미끄러지고, 앉으면 천천히 접었다 폅니다.
    const beat = perched ? 0.5 + 0.5 * Math.sin(t * 3.4) : 0.5 + 0.5 * Math.sin(t * (17 + darts * 9) + Math.sin(t * 1.7) * 2);
    const flap = lerp(0.16, 1, perched ? beat * 0.8 : beat);
    const [ox, oy] = perched ? [0, 0] : [Math.sin(t * 2.3) * 5 + Math.sin(t * 5.1) * 2, Math.sin(t * 3.7) * 4 - beat * 2.4];
    const [nx, ny] = perched ? [this.cat.nose[0] + 1, this.cat.nose[1] - 1.6] : [x, y];
    const k = (perched ? 0.52 : 0.62) * on;
    p.group(nx + ox, ny + oy, perched ? -8 : Math.sin(t * 1.9) * 20 + 12, k, k, () => {
      p.sprite('wing', 0.4, 0, -6 * (1 - beat), -flap, 1);
      p.sprite('wing', 0, 0, 6 * (1 - beat), flap, 1);
      p.dot(0, 0.6, 1.15, 4.8);
      for (const side of [-1, 1]) p.ink([[side * 0.3, -3.6], [side * 1.4, -6.4], [side * 3, -8]], 0.42, { taper: 0.3 });
    });
  }
  protected tune(p: Painter, t: number) {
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
