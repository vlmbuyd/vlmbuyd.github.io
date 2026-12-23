/**
 * 첫 화면에서 벌어지는 일. 소개 표지의 나와 고양이(puppet/cover.ts)가 이번에는 침대 위에 있습니다.
 * 상황(PLAN)이 바뀔 때마다 뒤의 배경(scenery.ts)이 지워지고 새로 그려지며, 그 앞에서 어울리는 일을 합니다.
 * 두드리기가 기본이고, 그 사이에 기타, 책, 영화, 꾸벅 졸기, 창밖 보기, 고양이와 놀기가 하나씩 섞입니다.
 * 기타나 책 같은 것은 등 뒤에서 꺼내고, 다 쓰면 다시 등 뒤로 넣습니다.
 */
import { CROSS, Cover, HOME, LEGS } from '@/app/about/puppet/cover';
import { Springs, clamp, during, ease, lerp, rand, type Name, type Painter, type Pt, type Script } from '@/app/about/puppet/painter';
import { SIT, lapOf, spark, zzz, type Pose } from '@/app/about/puppet/person';
import type { Scenery, SceneName, View } from './scenery';

/** [배경, 창밖, 차례로 할 일] */
const PLAN: [SceneName, View | undefined, ...string[]][] = [
  ['window', 'night', 'code', 'sip', 'aha'],
  ['music', undefined, 'guitar'],
  ['window', 'rain', 'code', 'gaze'],
  ['book', undefined, 'read'],
  ['window', 'sunset', 'code', 'helper', 'stretch'],
  ['tree', undefined, 'code', 'carol'],
  ['film', undefined, 'film'],
  ['window', 'dawn', 'code', 'wand', 'cross'],
  ['moon', undefined, 'code', 'doze'],
  ['window', 'snow', 'code', 'cuddle'],
  ['window', 'day', 'code', 'think', 'hum'],
];
/** 몸짓을 바로 부를 때(?act=) 어울리는 배경 */
const WHERE: Record<string, number> = Object.fromEntries(PLAN.flatMap(([, , ...acts], i) => acts.filter((a) => a !== 'code').map((a) => [a, i])));
const BITS: Name[] = ['bit-tag', 'bit-brace', 'bit-paren', 'bit-arrow', 'bit-semi'] as Name[];
const ASIDE = { x: 124, y: 3 }; // 덮은 노트북을 내려 두는 자리
const PAWS = 122; // 고양이가 대신 칠 때 앉는 자리

export class Home extends Cover {
  private step_ = -1;
  private acts: string[] = [];
  private asked: string | null = null;
  /** 손에 든 것이 나타난 정도와 자리. 등 뒤에서 나와 등 뒤로 들어갑니다. */
  private guitar = new Springs({ on: 0, x: 20, y: -40, deg: -70 });
  private novel = new Springs({ on: 0, page: 0 });
  private corn = new Springs({ on: 0, x: 24, y: -20 });
  private toy = new Springs({ on: 0, x: 150, y: -40 });
  private kernel = 0; // 손에 든 팝콘
  private strum = -9;
  private tunes: { at: number; x: number; y: number }[] = [];
  private bits: { at: number; x: number; n: number }[] = [];
  private nextBit = 2;
  private typist = false; // 고양이가 대신 두드리는 동안
  /** 누를 수 있는 자리 */
  where: { me: Pt; cat: Pt } = { me: [46, -70], cat: [HOME, -22] };

  constructor(private back: Scenery) {
    super();
    this.catQueue = ['peek', 'groom'];
    this.wearUntil = rand(16, 24);
    const book = this.me.lap!;
    this.me.lap = (p) => {
      book(p);
      this.held(p);
    };
    this.mine.run(this.program());
  }

  // ── 차례 ──
  /** 상황 하나를 처음부터 끝까지 이어 갑니다. */
  private *program(): Script {
    this.step_ = (this.step_ + 1) % PLAN.length;
    const [scene, view, ...acts] = PLAN[this.step_];
    if (this.t > 1) yield* this.change(scene, view);
    else this.back.set(scene, view);
    this.acts = this.asked ? [this.asked] : [...acts];
    this.asked = null;
    while (this.acts.length) {
      const act = this.acts.shift()!;
      yield* this.act(act);
      this.settle();
      yield act === 'code' ? 0.2 : rand(2.4, 4);
    }
    if (this.t > this.wearUntil) yield* this.swap();
  }
  protected next() {
    return this.program();
  }
  private *change(scene: SceneName, view?: View): Script {
    const fresh = this.back.scene !== scene;
    this.back.set(scene, view);
    if (!fresh) return;
    yield 1.6;
    // 새로 그려지는 쪽을 한 번 올려다봅니다
    this.me.type = 0;
    this.me.to({ up: 1, gx: 1, gy: -0.8, head: -9, tilt: SIT.tilt - 2 }, 0.9);
    if (this.free) this.cat.to({ pitch: -0.9 }, 0.7);
    yield 1.5;
    this.settle(0.9);
  }
  private act(name: string): Script {
    const all: Record<string, () => Script> = {
      code: () => this.typing(rand(9, 13)),
      sip: () => this.sip(),
      aha: () => this.aha(),
      stretch: () => this.stretch(),
      cross: () => this.cross(),
      think: () => this.think(),
      hum: () => this.hum(),
      doze: () => this.nod(),
      cuddle: () => this.lean(),
      pet: () => this.pet(),
      guitar: () => this.play_(),
      read: () => this.read(),
      film: () => this.film(),
      gaze: () => this.lookOut(),
      helper: () => this.helper(),
      wand: () => this.wand(),
      carol: () => this.carol(),
      hello: () => this.hello(),
    };
    return (all[name] ?? all.code)();
  }
  /** 정해 둔 몸짓을 그 배경과 함께 바로 봅니다. */
  cue(name: string) {
    this.step_ = (WHERE[name] ?? 0) - 1;
    this.asked = name;
    this.mine.run(this.program());
  }
  /** 하던 일이 두드리기일 때만 끼어듭니다. 물건을 든 채로 자세가 튀지 않게 합니다. */
  private get idle() {
    return (this.me.type === 1 || this.look > 0) && !this.aside;
  }
  private seen = 0; // 마우스를 좇아 본 시간. 한참 보았으면 다시 하던 일로 돌아갑니다
  gaze(deg: number, gx: number, gy: number) {
    if (this.seen < 2.4) super.gaze(deg, gx, gy);
  }
  call(who: 'me' | 'cat') {
    if (!this.idle) {
      this.me.wink();
      if (who === 'cat') {
        this.cat.flick();
        this.cat.greet();
      } else this.me.to({ smile: 1 }, 0.4);
      return;
    }
    const self = this;
    const act = who === 'cat' && this.free ? 'pet' : 'hello';
    this.look = 0;
    if (who === 'cat') this.cat.flick();
    const rest = [...this.acts];
    this.mine.run(
      (function* (): Script {
        yield* self.act(act);
        self.settle();
        yield 2.5;
        self.acts = rest;
        while (self.acts.length) {
          yield* self.act(self.acts.shift()!);
          self.settle();
          yield 3;
        }
      })(),
    );
  }
  /** 다음 상황으로 넘깁니다. 하던 일이 있으면 마저 하고 넘어갑니다. */
  skip() {
    this.acts = [];
    if (!this.idle) return;
    this.look = 0;
    this.mine.run(this.program());
  }

  // ── 노트북 ──
  /** 노트북을 덮어 앞에 내려 둡니다. */
  private *shut(): Script {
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
  private *open(): Script {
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

  // ── 나 ──
  private *hello(): Script {
    const { me } = this;
    me.type = 0;
    me.hand = 'hand-open';
    me.to({ mx: 86, my: -108, ma: -80, mk: 1, tilt: 0, head: -4, smile: 1, up: 0.4, gx: 0.2 }, 0.6);
    yield 0.65;
    for (let i = 0; i < 5; i++) {
      me.to({ mx: i % 2 ? 92 : 82, ma: i % 2 ? -62 : -94, head: i % 2 ? -2 : -7 }, 0.36);
      yield 0.34;
    }
    me.wink();
    yield 0.4;
    me.to({ smile: 0.4 }, 0.5);
  }
  /** 졸기 전에 고양이부터 재웁니다. */
  private *nod(): Script {
    if (this.free) this.catRun(this.nap());
    yield* this.doze();
  }
  /** 기타를 꺼내 천천히 칩니다. 고양이는 엎드려 듣습니다. */
  private *play_(): Script {
    const { me, guitar } = this;
    yield* this.shut();
    const HELD = { x: 72, y: -43, deg: -20 };
    guitar.set({ x: 4, y: -44, deg: -78 });
    me.to({ ...CROSS, tilt: -2, curve: 16, head: -4, mx: 8, my: -52, ma: 150, nx: 30, ny: -60 }, 0.9);
    yield 0.75;
    guitar.to({ on: 1 }, 0.35);
    me.hand = me.farHand = 'hand-fist';
    yield 0.3;
    guitar.to(HELD, 1);
    me.overLap = true;
    me.to({ mx: 64, my: -52, ma: 40, nx: 104, ny: -58, na: -50, tilt: 5, curve: 20, head: 6 }, 1);
    yield 1.1;
    if (this.free) this.catRun(this.listen());
    me.to({ eye: 0.55, smile: 0.35 }, 0.8);
    const chords: [number, number][] = [[104, -58], [98, -56], [107, -59], [101, -57]];
    for (let i = 0; i < 30; i++) {
      const down = i % 2 === 0;
      if (i % 8 === 0) {
        const [nx, ny] = chords[(i / 8) % 4];
        me.to({ nx, ny }, 0.4);
      }
      // 손목이 내려오며 줄을 쓸고, 가볍게 되돌아옵니다
      me.to(down ? { mx: 70, my: -35, ma: 58 } : { mx: 65, my: -48, ma: 32 }, down ? 0.34 : 0.4, 0.05);
      me.to({ head: down ? 9 : 5.5, tilt: down ? 5 : 3.6 }, 0.55);
      yield 0.16;
      if (down) {
        this.strum = this.t;
        if (i % 4 === 0) this.tunes.push({ at: this.t, x: 74 + rand(-6, 10), y: -66 });
      }
      yield i % 8 === 7 ? 0.62 : 0.32;
      if (i === 13) me.to({ eye: 0, smile: 0.7 }, 0.9);
      if (i === 23) me.to({ eye: 0.8, up: 0.5, gx: 1, gy: 0.4, smile: 0.9 }, 0.8);
    }
    me.to({ eye: 1, up: 0, smile: 0.3, head: 0, mx: 62, my: -46, ma: 20 }, 0.9);
    yield 1.6; // 마지막 소리가 잦아들기를 기다립니다
    guitar.to({ x: 4, y: -44, deg: -78 }, 1);
    me.to({ mx: 10, my: -52, ma: 150, nx: 40, ny: -62, tilt: -3, head: -4 }, 1);
    yield 0.85;
    guitar.to({ on: 0 }, 0.3);
    yield 0.35;
    yield* this.open();
  }
  private *listen(): Script {
    const { cat } = this;
    yield* this.turn(0);
    yield* this.pose('sit', 0.7, 1.6);
    cat.to('loaf', 0.9);
    yield 2;
    for (let i = 0; i < 7; i++) {
      cat.to({ ha: i % 2 ? -6 : 7, happy: 1, eye: 0 }, 0.9);
      yield 1;
    }
    cat.to({ ha: 0, happy: 0, eye: 1 }, 0.5);
    cat.greet();
    yield 1.5;
    yield* this.turn(400);
  }
  /** 책을 꺼내 읽습니다. 몇 장 넘기다가 뒷이야기를 떠올립니다. */
  private *read(): Script {
    const { me, novel } = this;
    yield* this.shut();
    me.to({ tilt: 0, curve: 20, mx: 8, my: -50, ma: 150, nx: 58, ny: -62, na: -40, head: -3 }, 0.8);
    yield 0.7;
    me.hand = 'hand-open';
    novel.set({ page: 0 });
    novel.to({ on: 1 }, 0.8);
    const HELD = { mx: 66, my: -50, ma: -14, nx: 80, ny: -56, na: -24, tilt: 5, curve: 22, head: 12, eye: 0.66, up: 0, gx: 0, smile: 0 };
    me.to(HELD, 1);
    me.farHand = 'hand-open';
    yield 1.1;
    for (let i = 0; i < 4; i++) {
      for (const h of [12, 14.5]) {
        me.to({ head: h, gx: h > 13 ? 0.7 : -0.2 }, 1.5);
        yield rand(1.3, 1.9);
      }
      me.to({ nx: 98, ny: -76, na: -60 }, 0.55);
      yield 0.45;
      novel.set({ page: 0 });
      novel.to({ page: 1 }, 0.95);
      me.to({ nx: 74, ny: -80 }, 0.6);
      yield 0.6;
      me.to({ nx: HELD.nx, ny: HELD.ny, na: HELD.na }, 0.6);
      if (i === 1) {
        me.to({ head: -8, up: 1, gx: 0.7, gy: -1, eye: 1 }, 1);
        this.musing = this.t;
        yield 3.4;
        this.musing = -1;
        me.to({ ...HELD, smile: 0.6 }, 1);
        yield 1;
      }
    }
    me.to({ eye: 0, head: -4, smile: 0.5 }, 1);
    yield 1.5;
    novel.to({ on: 0 }, 0.7);
    me.to({ eye: 1, mx: 10, my: -50, ma: 150, tilt: 0 }, 0.8);
    yield 0.8;
    yield* this.open();
  }
  /** 불을 끄고 팝콘을 먹으며 영화를 봅니다. */
  private *film(): Script {
    const { me, corn } = this;
    yield* this.shut();
    corn.set({ x: 6, y: -30 });
    me.to({ ...CROSS, tilt: -4, curve: 14, mx: 8, my: -34, ma: 150, head: -5, nx: 60, ny: -40 }, 0.8);
    yield 0.75;
    corn.to({ on: 1 }, 0.4);
    corn.to({ x: 88, y: -43 }, 0.9);
    me.hand = 'hand-open';
    const LAP_ = { mx: 66, my: -34, ma: 14, nx: 76, ny: -40, na: 30 };
    const WATCH = { tilt: -5, curve: 15, head: -11, up: 1, gx: 1, gy: -0.7, eye: 1 };
    me.overLap = false; // 통이 먼 팔 앞에 옵니다
    me.to({ ...LAP_, ...WATCH }, 1);
    yield 1.2;
    if (this.free) this.catRun(this.watchFilm());
    for (let i = 0; i < 6; i++) {
      me.hand = 'hand-type';
      me.to({ mx: 82, my: -68, ma: 50 }, 0.55); // 한 알 집어서
      yield 0.6;
      this.kernel = 1;
      me.to({ mx: 68, my: -78, ma: -100, head: -7 }, 0.65);
      yield 0.62;
      this.kernel = 0;
      for (let j = 0; j < 5; j++) {
        me.to({ head: j % 2 ? -11 : -9, yawn: j % 2 ? 0 : 0.12 }, 0.16); // 오물오물
        yield 0.2;
      }
      me.to({ ...LAP_, yawn: 0, head: -11 }, 0.8);
      if (i === 2) {
        // 놀라는 장면
        yield 0.9;
        this.pop(70, -140);
        me.to({ tilt: -9, head: -15, eye: 1.25, brow: 1, wow: 0.8, neck: -1 }, 0.2, 0.25);
        this.cat.press(-1.5);
        this.cat.flick();
        yield 1.4;
        me.to({ ...WATCH, brow: 0, wow: 0, neck: 0, smile: 0.8 }, 0.8);
        yield 1.3;
        me.to({ smile: 0.2 }, 0.6);
      }
      yield rand(1.2, 2.2);
    }
    corn.to({ x: 6, y: -30 }, 0.9);
    me.to({ mx: 10, my: -36, ma: 150, up: 0, head: 0 }, 0.9);
    yield 0.75;
    corn.to({ on: 0 }, 0.3);
    yield 0.4;
    me.overLap = true;
    yield* this.open();
  }
  private *watchFilm(): Script {
    const { cat } = this;
    yield* this.turn(400);
    yield* this.pose('sit', 0.6, 0.8);
    for (let i = 0; i < 6; i++) {
      cat.to({ pitch: -1.3, ha: -9 + (i % 3) * 5, yaw: 30 - (i % 2) * 14 }, 0.9);
      yield 2.1;
    }
    cat.to('loaf', 0.9);
    yield 4;
  }
  /** 하던 일을 멈추고 고양이와 나란히 창밖을 멍하니 봅니다. */
  private *lookOut(): Script {
    const { me, cat } = this;
    me.type = 0;
    if (this.free) this.catRun(this.sill());
    me.to({ mx: 62, my: -50, ma: 14, nx: 70, ny: -52, na: 14, tilt: -4, curve: 15, head: -12, up: 1, gx: 1, gy: -0.7, eye: 0.9, smile: 0.25 }, 1.5);
    yield 4.5;
    me.wink();
    me.to({ head: -8, tilt: -5.5, gx: 0.8 }, 2);
    yield 4;
    me.to({ eye: 0, head: -14, smile: 0.4 }, 1.4); // 빗소리를 듣습니다
    yield 3;
    me.to({ eye: 0.9, head: -9 }, 1);
    yield 2;
    me.to({ gx: 1, gy: 0.9, head: 3 }, 1); // 곁을 한 번 보고
    cat.flick();
    yield 1.8;
    me.to({ gy: -0.6, head: -11 }, 1.3);
    yield 3.4;
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
  }
  private *sill(): Script {
    const { cat } = this;
    yield* this.walk(HOME - 4, 22);
    cat.to('back', 1);
    cat.wag = 0.7;
    yield 2;
    for (const ha of [6, -5, 8, 0]) {
      cat.to({ ha }, 1.4);
      yield 3.6;
      if (ha === -5) cat.flick();
    }
    cat.wag = 1;
  }
  /** 노트북을 고양이 앞에 놓아 주면, 고양이가 대신 두드립니다. */
  private *helper(): Script {
    const { me, lap, cat } = this;
    if (!this.free) return;
    if (!this.crossed) yield* this.cross();
    me.type = 0;
    this.catRun(this.typist_());
    this.petting = true;
    me.to({ head: 2, up: 1, gx: 1, gy: 0.8, smile: 0.5 }, 0.8);
    while (Math.abs(cat.x - PAWS) > 1.5) yield 0.05;
    yield 0.6;
    const knee = this.me.rest;
    lap.set({ x: knee.x, y: knee.y });
    lap.to({ free: 1 }, 0.3);
    lap.to({ x: 112, y: -78 }, 0.8);
    me.to({ mx: 84, my: -74, ma: 0, nx: 90, ny: -80, tilt: 12 }, 0.8);
    yield 0.7;
    lap.to({ x: 158, y: -62 }, 0.7);
    me.to({ mx: 102, my: -72, ma: 10, nx: 106, ny: -76, tilt: 24, curve: 26 }, 0.7);
    yield 0.6;
    this.aside = true;
    lap.to({ x: PAWS + 53, y: 0 }, 0.75);
    yield 0.6;
    me.to({ mx: 13, my: -12.5, ma: 100, nx: 24, ny: -10, tilt: -8, curve: 12, head: 1, up: 1, gx: 1, gy: 0.9, smile: 0.9 }, 1.1);
    [me.hand, me.farHand] = ['hand-fist', 'hand-fist'];
    yield 1;
    this.typist = true;
    yield 4;
    me.to({ head: -4, tilt: -10, eye: 0, smile: 1 }, 0.8);
    yield 1.6;
    me.to({ eye: 1, head: 2 }, 0.6);
    yield 3.4;
    this.pop(cat.x + 12, -50);
    yield 1.6;
    // 잘했다고 쓰다듬고 노트북을 돌려받습니다
    this.typist = false;
    me.hand = 'hand-open';
    me.to({ tilt: 20, curve: 24, mx: 104, my: -54, ma: 34, nx: 60, ny: -40, head: 4 }, 0.9);
    yield 0.95;
    for (let i = 0; i < 4; i++) {
      me.to(i % 2 ? { mx: 101, my: -55 } : { mx: 109, my: -49 }, 0.5);
      cat.to({ hy: i % 2 ? -5 : -3, ha: i % 2 ? -9 : 5, happy: 1, eye: 0, ears: i % 2 ? 0.2 : 0.7 }, 0.45);
      yield 0.5;
    }
    cat.to({ happy: 0, eye: 1, ears: 0, ha: 0, hy: -5 }, 0.4);
    [me.hand, me.farHand] = ['hand-type', 'hand-type'];
    lap.to({ x: 158, y: -62 }, 0.7);
    me.to({ mx: 102, my: -72, ma: 10, nx: 106, ny: -76, tilt: 24 }, 0.7);
    yield 0.65;
    lap.to({ x: 112, y: -74 }, 0.7);
    yield 0.6;
    this.aside = false;
    lap.to({ x: knee.x, y: knee.y }, 0.6);
    this.settle(0.8);
    me.type = 0;
    yield 0.6;
    lap.to({ free: 0 }, 0.3);
    this.petting = false;
    yield 0.4;
  }
  private *typist_(): Script {
    const { cat } = this;
    yield* this.walk(PAWS, 24);
    yield* this.turn(400);
    cat.to('sit', 0.6);
    while (!this.typist) yield 0.05;
    cat.to({ pitch: 0.7, hy: -4 }, 0.5);
    for (let i = 0; this.typist; i++) {
      cat.to({ ...(i % 2 ? { ax: 17, ay: -3.4, bx: 21, by: -11 } : { ax: 18, ay: -11, bx: 20, by: -3.4 }), ha: i % 12 < 6 ? 3 : -4 }, 0.17);
      if (i % 3 === 0) this.float(cat.x + 44, -44);
      yield 0.2;
      if (i === 15) {
        cat.to({ yaw: 0, pitch: -0.4, ha: 7, ax: 9.5, ay: 0, bx: 6.5, by: 0 }, 0.5); // 어때, 하고 이쪽을 봅니다
        yield 1.1;
        cat.greet();
        yield 0.9;
        cat.to({ yaw: 27, pitch: 0.7, ha: 0 }, 0.4);
        yield 0.3;
      }
    }
    cat.to('sit', 0.5);
    while (this.petting) yield 0.1;
    yield* this.walk(HOME, 24);
  }
  /** 깃털을 흔들어 고양이와 놉니다. */
  private *wand(): Script {
    const { me, toy, cat } = this;
    if (!this.free) return;
    me.type = 0;
    this.petting = true;
    me.to({ mx: 8, my: -50, ma: 150, tilt: 0, head: -3 }, 0.8);
    yield 0.75;
    me.hand = 'hand-fist';
    toy.set({ x: 118, y: -70, on: 0 });
    toy.to({ on: 1 }, 0.4);
    me.to({ mx: 84, my: -76, ma: -26, tilt: 9, head: 4, smile: 0.6, up: 0.7, gx: 1, gy: 0.4 }, 0.9);
    yield 0.8;
    this.catRun(this.chase_());
    for (const [x, y] of [[158, -30], [172, -54], [150, -40], [166, -72], [146, -28], [176, -46], [156, -80], [168, -34], [150, -56], [160, -24]]) {
      toy.to({ x, y }, 0.95);
      me.to({ mx: 84 + (x - 160) * 0.3, my: -76 + (y + 48) * 0.22, ma: -26 + (y + 48) * 0.5, head: 2 + (y + 48) * 0.12 }, 0.85);
      yield 1.05;
    }
    toy.to({ x: cat.x + 14, y: -7 }, 0.7); // 마지막에는 잡혀 줍니다
    yield 1.4;
    me.to({ smile: 1, head: 0, eye: 0 }, 0.6);
    yield 1.2;
    this.petting = false;
    toy.to({ x: 118, y: -70 }, 0.7);
    yield 0.5;
    toy.to({ on: 0 }, 0.4);
    me.to({ mx: 10, my: -50, ma: 150, tilt: 1, eye: 1, smile: 0.4, up: 0 }, 0.8);
    yield 0.8;
    me.hand = 'hand-type';
  }
  private *chase_(): Script {
    const { cat, toy } = this;
    const follow = function* (sec: number): Script {
      for (let s = 0; s < sec; s += 0.04) {
        cat.prey = [toy.v.x, toy.v.y];
        yield 0.04;
      }
    };
    cat.to('sit', 0.5);
    yield* follow(0.8);
    for (let n = 0; this.petting; n++) {
      if (n % 3 === 2) {
        cat.to('crouch', 0.4);
        yield* follow(0.4);
        cat.wiggle = 0.8;
        yield* follow(0.6);
        cat.wiggle = 0;
        cat.press(-2.2);
        cat.to('leap', 0.18);
        const sec = cat.leap(clamp(toy.v.x - 8, HOME - 16, HOME + 14), 0, 24, 560);
        yield sec * 0.5;
        cat.to('reach', 0.22);
        yield sec * 0.5;
        cat.press(1.8);
        cat.to('crouch', 0.22);
        yield* follow(0.5);
      } else {
        cat.to('bat', 0.35);
        yield* follow(0.35);
        for (let i = 0; i < 3 && this.petting; i++) {
          cat.to(i % 2 ? { ax: 9, ay: -24, bx: 15, by: -36 } : { ax: 17, ay: -30, bx: 8, by: -24 }, 0.22);
          yield* follow(0.25);
        }
      }
    }
    cat.prey = null;
    cat.to('sit', 0.6);
    cat.greet();
    yield 2;
    yield* this.walk(HOME, 24);
  }
  /** 트리 앞에서 캐럴을 흥얼거립니다. 고양이는 장식을 건드려 봅니다. */
  private *carol(): Script {
    const { me } = this;
    me.type = 0;
    if (this.free) this.catRun(this.bauble());
    me.to({ mx: 62, my: -50, ma: 14, nx: 70, ny: -52, na: 14, tilt: -5, curve: 14, head: -14, up: 1, gx: 1, gy: -0.8, smile: 0.6 }, 1.2);
    yield 2.4;
    this.notes = this.t;
    for (let i = 0; i < 16; i++) {
      me.to({ head: i % 2 ? -8 : -15, tilt: i % 2 ? -4 : -6, eye: i > 5 && i < 12 ? 0 : 1 }, 0.62);
      yield 0.62;
    }
    this.notes = -1;
    me.to({ gx: 1, gy: 0.8, head: 0, smile: 1 }, 0.8);
    yield 2;
  }
  private *bauble(): Script {
    const { cat } = this;
    yield* this.turn(400);
    yield* this.pose('sit', 0.6, 0.6);
    cat.prey = [165, -50];
    yield 1.6;
    yield* this.swat(4);
    cat.to('sit', 0.6);
    yield 1.4;
    yield* this.swat(3);
    cat.prey = null;
    yield* this.pose('wrap', 0.8, 1.4);
    cat.greet();
    yield 4;
  }

  // ── 고양이 ──
  private get free() {
    return !this.petting && !this.onLap && !this.cat.flying;
  }
  protected nextCat() {
    const all: Record<string, () => Script> = { groom: () => this.groom(), nap: () => this.nap(), tumble: () => this.tumble(), pounce: () => this.pounce(), peek: () => this.peek(), stretch: () => this.catStretch() };
    if (!this.catQueue.length) this.catQueue = Object.keys(all).sort(() => Math.random() - 0.5);
    const name = this.catQueue.shift()!;
    const self = this;
    return (function* (): Script {
      yield* all[name]();
      yield* self.rest(rand(5, 9));
    })();
  }

  // ── 그리기 ──
  private float(x: number, y: number) {
    this.bits.push({ at: this.t, x: x + rand(-5, 5), n: Math.floor(rand(0, BITS.length)) });
    this.bitY = y;
  }
  private bitY = -80;
  /** 무릎 위에서 다루는 물건. 가까운 팔보다 뒤, 몸보다 앞에 놓입니다. */
  private held(p: Painter) {
    const { guitar, novel, corn, t } = this;
    if (guitar.v.on > 0.02) {
      const { x, y, deg, on } = guitar.v;
      const hum = Math.max(0, 1 - (t - this.strum) / 0.5);
      p.group(x, y + Math.sin(t * 60) * 0.25 * hum, deg, on, on, () => p.sprite('guitar', 0, 0));
    }
    if (novel.v.on > 0.02) {
      const { on, page } = novel.v;
      p.group(lerp(14, 83, on), lerp(-46, -60, on), -16, 1.5 * on, 1.5 * on, () => {
        p.sprite('book', 0, 0);
        if (page > 0.02 && page < 0.98) p.sprite('page', 0, -1, 0, Math.cos(page * Math.PI) || 0.01, 1 + Math.sin(page * Math.PI) * 0.12);
      });
    }
    if (corn.v.on > 0.02) p.group(corn.v.x, corn.v.y, 0, corn.v.on * 1.25, corn.v.on * 1.25, () => p.sprite('popcorn', 0, 0));
  }
  step(dt: number) {
    super.step(dt);
    if (this.look > 0) this.seen = this.seen > 2.4 ? 9 : this.seen + dt;
    else this.seen = Math.max(0, this.seen - dt); // 6초 남짓 지나면 다시 좇습니다
    for (const s of [this.guitar, this.novel, this.corn, this.toy]) s.step(dt);
    const screen = this.lap.v;
    if (this.me.type >= 1 && !this.aside && (this.nextBit -= dt) <= 0) {
      this.nextBit = rand(1.1, 2.4);
      this.float(this.me.rest.x + 8, this.me.rest.y - 34 * screen.lid);
    }
    this.bits = this.bits.filter((b) => this.t - b.at < 4.6);
    this.tunes = this.tunes.filter((b) => this.t - b.at < 3.6);
    this.where = { me: [this.me.x + 46, -72], cat: this.onLap ? [85, -46] : [this.cat.x, this.cat.y - 24] };
  }
  draw(p: Painter) {
    const { me, cat, t, toy } = this;
    if (this.cupIn === 'ground') this.cup(p);
    me.draw(p);
    if (this.aside) this.book(p);
    if (this.kernel && me.hand === 'hand-type') p.sprite('kernel', me.v.mx + 7, me.v.my - 7, 20, 0.8);
    if (!this.onLap) cat.draw(p);
    if (toy.v.on > 0.02) this.stick(p);
    if (this.moth.v.on > 0.08) this.flutter(p);
    if (this.sleepy > 0) zzz(p, 70, -132, t - this.sleepy);
    if (this.notes > 0) this.tune(p, t - this.notes);
    if (this.musing > 0) this.muse(p, t - this.musing);
    // 두드린 글자가 화면에서 떠올라 흩어집니다
    for (const b of this.bits) {
      const u = (t - b.at) / 4.6;
      p.sprite(BITS[b.n], b.x + u * 16 + Math.sin(u * 7 + b.n) * 4, this.bitY - ease(u) * 46, Math.sin(u * 5 + b.n) * 14, lerp(0.42, 0.66, ease(u * 2)), undefined, { alpha: during(u, 0, 1, 0.3) * 0.9 });
    }
    for (const n of this.tunes) {
      const u = (t - n.at) / 3.6;
      p.sprite('note', n.x + u * 30 + Math.sin(u * 8 + n.x) * 4, n.y - ease(u) * 54, Math.sin(u * 6) * 14, 0.9, undefined, { alpha: during(u, 0, 1, 0.3) });
    }
    spark(p, this.flash.x, this.flash.y, (t - this.flash.at) / 0.6);
  }
  private cup(p: Painter) {
    p.sprite('cup', -8, 0);
    for (let i = 0; i < 2; i++) {
      const u = (this.t / 3.4 + i / 2) % 1;
      p.ink(Array.from({ length: 6 }, (_, j): Pt => [-9 + i * 3 + Math.sin(j * 1.1 + this.t * 1.6 + i) * 1.3, -13 - u * 9 - j * 1.8]), 0.36, { alpha: during(u, 0, 1, 0.4) * 0.6 });
    }
  }
  /** 낚싯대와 실, 그 끝의 깃털 */
  private stick(p: Painter) {
    const { x, y, on } = this.toy.v;
    const { mx, my } = this.me.v;
    const tip: Pt = [mx + 40, my - 34];
    const old = p.fade;
    p.fade = old * on;
    p.ink([[mx - 3, my + 4], [mx + 20, my - 17], tip], 1, { taper: 0.1 });
    const sag = 10 + 4 * Math.sin(this.t * 2);
    p.ink(Array.from({ length: 9 }, (_, i): Pt => {
      const u = i / 8;
      return [lerp(tip[0], x, u) + Math.sin(u * Math.PI) * 5, lerp(tip[1], y, u) + Math.sin(u * Math.PI) * sag * (1 - u * 0.4)];
    }), 0.34, { taper: 0 });
    p.sprite('feather', x, y, 60 + Math.sin(this.t * 3.1) * 22, 0.9);
    p.fade = old;
  }
}
