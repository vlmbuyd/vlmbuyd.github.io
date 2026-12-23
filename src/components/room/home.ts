/**
 * 첫 화면에서 벌어지는 일. 소개 표지의 나와 고양이(puppet/cover.ts)가 이번에는 침대 위에 있습니다.
 * 상황(PLAN)이 바뀔 때마다 뒤의 배경(scenery.ts)이 지워지고 새로 그려지며, 그 앞에서 어울리는 일을 합니다.
 * 두드리기가 기본이고, 그 사이에 기타, 책, 영화, 꾸벅 졸기, 창밖 보기, 고양이와 놀기가 하나씩 섞입니다.
 * 종이비행기, 그림자놀이, 꿈처럼 한 장면을 통째로 쓰는 이야기는 acts.ts 에 있습니다. 순서는 들어올 때마다 섞입니다.
 * 기타나 책 같은 것은 등 뒤에서 꺼내고, 다 쓰면 다시 등 뒤로 넣습니다.
 */
import { CROSS, Cover, HOME, LEGS } from '@/app/about/puppet/cover';
import { DEG, Springs, clamp, during, ease, lerp, rand, type Name, type Painter, type Pt, type Script } from '@/app/about/puppet/painter';
import { SIT, lapOf, spark, zzz, type Hand, type Pose } from '@/app/about/puppet/person';
import { ACTS, GRIP, ROD, type Act } from './acts';
import type { Scenery, SceneName, View } from './scenery';

/** [배경, 창밖, 차례로 할 일] */
const PLAN: [SceneName, View | undefined, ...string[]][] = [
  ['window', 'night', 'code', 'sip', 'aha', 'focus'],
  ['music', undefined, 'guitar'],
  ['window', 'rain', 'code', 'gaze', 'focus'],
  ['book', undefined, 'read'],
  ['window', 'sunset', 'code', 'helper', 'stretch'],
  ['tree', undefined, 'code', 'carol'],
  ['film', undefined, 'film'],
  ['window', 'dawn', 'code', 'wand', 'cross'],
  ['moon', undefined, 'code', 'doze'],
  ['window', 'snow', 'code', 'cuddle', 'focus'],
  ['window', 'day', 'code', 'think', 'hum'],
  ['clouds', undefined, 'plane'],
  ['beam', undefined, 'shadow'],
  ['moon', undefined, 'fishing', 'climb'],
  ['sketches', undefined, 'whale'],
  ['washing', undefined, 'bubbles'],
  ['kitchen', undefined, 'noodles', 'climb'],
  ['snaps', undefined, 'snap'],
  ['hearth', undefined, 'knit', 'climb'],
  ['kitchen', undefined, 'mischief'],
  ['bare', undefined, 'dream'],
  ['music', undefined, 'focus'],
  ['window', 'day', 'code', 'fishbowl'],
];
/** 몸짓을 바로 부를 때(?act=) 어울리는 배경 */
const WHERE: Record<string, number> = Object.fromEntries(PLAN.flatMap(([, , ...acts], i) => acts.filter((a) => a !== 'code').map((a) => [a, i])));
/** 고양이가 올라앉는 자리. moods 는 위에서 하는 일, grab 은 앞발로 매달렸다가 올라서는 높은 자리입니다. */
type Mood = 'view' | 'lounge' | 'nap' | 'me';
const PERCH: Partial<Record<SceneName, { x: number; y: number; moods: Mood[]; grab?: boolean; g?: number }>> = {
  window: { x: 153, y: -59, moods: ['view', 'lounge', 'nap', 'me'] },
  book: { x: 116, y: -173, moods: ['lounge', 'nap', 'me'], grab: true },
  hearth: { x: 184, y: -109, moods: ['lounge', 'nap', 'me'], grab: true },
  kitchen: { x: 174, y: -188, moods: ['lounge', 'me'] },
  moon: { x: 186, y: -154, moods: ['lounge', 'nap'], g: 300 }, // 달까지는 천천히 떠오릅니다
};
/** 고양이가 곁에 있어야 하는 일. 올라가 있으면 먼저 내려옵니다. */
const TOGETHER = new Set(['pet', 'cuddle', 'helper', 'wand', 'carol', 'film', ...Object.keys(ACTS)]);
/** 헤드폰을 쓰고 있는 상황. 여기 적은 일이 든 상황에서는 몸짓은 그대로 두고 헤드폰만 씌웁니다. */
const LISTEN = new Set(['focus', 'sip', 'gaze', 'read', 'doze', 'hum', 'whale', 'knit']);
const BEAT = 0.62; // 헤드폰에서 나오는 노래의 한 박(초)
const BITS: Name[] = ['bit-tag', 'bit-brace', 'bit-paren', 'bit-arrow', 'bit-semi'] as Name[];
const ASIDE = { x: 124, y: 3 }; // 덮은 노트북을 내려 두는 자리
const PAWS = 122; // 고양이가 대신 칠 때 앉는 자리

/**
 * 무릎에 기댄 책. 옆에서 보므로 이쪽 표지의 바깥과 저쪽 책장의 글줄이 함께 보입니다.
 * 책등은 SPOT 에서 TALL 쪽으로 뻗고, 책장은 책등을 축으로 이쪽(OUT)에서 얼굴 쪽(UP)을 지나 저쪽으로 돕니다.
 */
const SPOT: Pt = [86, -45];
const [LW, LH] = [26, 34]; // 책장의 너비와 키
const [TALL, UP, OUT]: Pt[] = [[0.74, -0.67], [-0.67, -0.74], [0.05, 0.42]];
const WIDE = 0.62; // 펼친 책이 바닥에서 들린 각도(라디안)
const FLIP = 1.45; // 한 장 넘기는 시간(초)
/** 책장 위의 자리(책등에서 x, 아래에서 -y)를 화면으로 옮깁니다. turn 은 책장의 각도, curl 은 종이가 휜 정도입니다. */
const bend = (turn: number, curl = 0, big = 1) => (x: number, y: number): Pt => {
  let [px, py] = [TALL[0] * -y * big, TALL[1] * -y * big];
  const twist = curl * 0.35 * (0.5 + y / LH); // 집은 아래쪽이 먼저 갑니다
  for (let i = 0; i < 6; i++) {
    const a = turn + twist + curl * ((i + 0.5) / 6 - 0.5);
    px += ((x * big) / 6) * (Math.cos(a) * OUT[0] + Math.sin(a) * UP[0]);
    py += ((x * big) / 6) * (Math.cos(a) * OUT[1] + Math.sin(a) * UP[1]);
  }
  return [px, py];
};
/** 넘어가는 책장. 처음에는 집은 끝이 앞서고, 내려앉을 때는 끝이 뒤따릅니다. */
const leaf = (q: number) => bend(lerp(WIDE + 0.1, Math.PI - WIDE - 0.1, q), 1.5 * Math.sin(q * Math.PI * 2) * (q < 0.5 ? 1 : 0.8) + lerp(0.5, -0.5, q));
const HOLD = 0.3; // 책장을 집는 높이(아래에서부터)

export class Home extends Cover {
  private step_ = -1; // 지금 상황
  private deck: number[] = []; // 아직 나오지 않은 상황
  private acts: string[] = [];
  private asked: string | null = null;
  /** 손에 든 것이 나타난 정도와 자리. 등 뒤에서 나와 등 뒤로 들어갑니다. */
  private guitar = new Springs({ on: 0, x: 20, y: -40, deg: -70, grip: 32, held: 0 }); // grip 은 왼손이 짚은 자리, held 는 목을 쥔 정도
  private novel = new Springs({ on: 0, hand: 0 }); // hand 는 책장을 집은 정도
  private flip = -9; // 책장을 넘기기 시작한 때
  private corn = new Springs({ on: 0, x: 24, y: -20 });
  private toy = new Springs({ on: 0, x: 150, y: -40 });
  private kernel = 0; // 손에 든 팝콘
  private strum = -9;
  private chord = 0;
  private frets = [0, 0, 0, 0]; // 손가락마다 줄을 짚은 자리
  private tunes: { at: number; x: number; y: number }[] = [];
  private bits: { at: number; x: number; n: number }[] = [];
  private nextBit = 2;
  private song = rand(4, 12); // 노래가 새어 나오기까지 남은 시간. 0보다 작으면 새어 나오는 중입니다
  private heard = 0; // 새어 나오는 노래가 보이는 정도
  private typist = false; // 고양이가 대신 두드리는 동안
  /** 누를 수 있는 자리 */
  where: { me: Pt; cat: Pt } = { me: [46, -70], cat: [HOME, -22] };

  /** 고양이가 내 등 뒤로 지나가는 동안. 다리와 몸이 고양이를 가립니다. */
  behind = false;
  /** 고양이가 어항에 담긴 동안. 몸이 어항 모양이라 acts.ts 의 장면이 대신 그립니다. */
  poured = false;

  constructor(readonly back: Scenery) {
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
    const first = this.step_ < 0;
    this.step_ = this.deal();
    const [scene, view, ...rest] = PLAN[this.step_];
    const own = rest.filter((a) => a !== 'code').sort(() => Math.random() - 0.5);
    // 잠깐 들른 사람도 바로 볼 수 있게, 처음에는 두드리기를 짧게 하고 그 상황의 일을 먼저 합니다
    const acts = first ? own : ['code', ...own];
    if (this.t > 1) yield* this.change(scene, view);
    else this.back.set(scene, view);
    yield* this.dress(own.some((a) => LISTEN.has(a)));
    this.acts = this.asked ? [this.asked] : [...acts];
    this.asked = null;
    while (this.acts.length) {
      const act = this.acts.shift()!;
      if (TOGETHER.has(act)) yield* this.down();
      yield* this.act(act);
      this.settle();
      yield act === 'code' ? 0.2 : rand(2.4, 4);
    }
  }
  /** 상황에 맞춰 헤드폰을 씁니다. 나머지 상황에서는 때가 되면 안경, 헤드폰, 맨얼굴을 돌아가며 바꿉니다. */
  private *dress(listen: boolean): Script {
    if (!listen) {
      if (this.t > this.wearUntil) yield* this.swap();
      return;
    }
    if (this.t < 1) this.me.s.set({ phones: 1 });
    else if (this.wearing !== 'phones') {
      if (this.wearing === 'glasses') yield* this.glasses();
      yield* this.headphones(1);
    }
    this.wearUntil = this.t + rand(16, 24);
  }
  /** 다음 상황을 무작위로 고릅니다. 한 번 나온 상황은 나머지가 다 나온 뒤에 다시 나옵니다. */
  private deal() {
    if (this.asked) return WHERE[this.asked] ?? 0;
    const all = PLAN.map((_, i) => i);
    const pick = (from: number[]) => from[Math.floor(Math.random() * from.length)];
    if (this.step_ < 0) {
      // 요즘 처음으로 본 상황은 빼서, 다시 들어와도 다른 장면에서 시작합니다
      let past: number[] = [];
      try {
        past = JSON.parse(localStorage.getItem('home-opened') ?? '[]');
      } catch {}
      const at = pick(all.filter((i) => !past.includes(i)));
      try {
        localStorage.setItem('home-opened', JSON.stringify([at, ...past].slice(0, 7)));
      } catch {}
      this.deck = all.filter((i) => i !== at);
      return at;
    }
    if (!this.deck.length) this.deck = all.filter((i) => i !== this.step_);
    // 창가는 여러 번 나오므로 잇달아 나오지 않게 하고, 끝에 몰릴 만큼 남으면 먼저 뽑습니다
    const pane = (i: number) => PLAN[i][0] === 'window';
    const [panes, others] = [this.deck.filter(pane), this.deck.filter((i) => !pane(i))];
    const at = pick(pane(this.step_) ? (others.length ? others : panes) : panes.length >= others.length ? panes : this.deck);
    this.deck = this.deck.filter((i) => i !== at);
    return at;
  }
  protected next() {
    return this.program();
  }
  private *change(scene: SceneName, view?: View): Script {
    const fresh = this.back.scene !== scene;
    this.moving = true;
    if (fresh) yield* this.down();
    this.leaving_ = true;
    this.back.set(scene, view);
    this.moving = false;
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
      code: () => (this.wearing === 'phones' ? this.focus(rand(9, 13)) : this.typing(rand(9, 13))),
      focus: () => this.focus(rand(17, 22)),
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
      climb: () => this.climbing(),
    };
    return ACTS[name] ? this.stage(name) : (all[name] ?? all.code)();
  }
  /** 작은 이야기(acts.ts) 하나. 끝난 뒤에도 고양이가 쓴 모자처럼 남은 것은 다음 상황으로 넘어갈 때 옅어지며 사라집니다. */
  private scene: Act | null = null;
  private left = 1;
  private leaving_ = false;
  private *stage(name: string): Script {
    this.scene = new ACTS[name](this);
    [this.left, this.leaving_] = [1, false];
    yield* this.scene.play();
  }
  private layer(p: Painter, name: 'back' | 'lap' | 'front') {
    if (!this.scene || this.left < 0.01) return;
    const old = p.fade;
    p.fade = old * this.left;
    this.scene[name](p);
    p.fade = old;
  }
  /** 정해 둔 몸짓을 그 배경과 함께 바로 봅니다. */
  cue(name: string) {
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
  /** 헤드폰을 쓴 채 화면에 집중해 두드립니다. 눈은 화면에 두고, 고개만 박자에 맞춰 아주 조금 끄덕입니다. */
  private *focus(sec: number): Script {
    const { me } = this;
    const eyes = { eye: 1, up: 1, gx: 0.6, gy: 0.9 }; // 뜬 눈으로 화면을 내려다봅니다
    this.settle(0.8);
    me.to({ ...eyes, tilt: SIT.tilt + 3, head: 4, brow: -0.5, smile: 0.15 }, 0.9);
    yield 0.9;
    const beats = Math.round(sec / BEAT);
    for (let i = 0; i < beats; i++) {
      me.to({ head: i % 2 ? 6 : 3.6, smile: i % 16 < 11 ? 0.15 : 0.5 }, BEAT * 0.8);
      yield BEAT;
    }
    me.to({ tilt: SIT.tilt, head: 0, brow: 0, smile: 0, up: 0, gx: 0, gy: 0 }, 0.7);
  }
  /** 바꿔 쓸 차례에 헤드폰이 오면, 쓰자마자 그대로 두드리는 일로 돌아갑니다. */
  protected *jam(): Script {
    yield* this.headphones(1);
    yield* this.focus(12);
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
    const HELD = { x: 68, y: -40, deg: -24 };
    guitar.set({ x: 4, y: -44, deg: -78 });
    me.to({ ...CROSS, tilt: -2, curve: 16, head: -4, mx: 8, my: -52, ma: 150, nx: 30, ny: -60 }, 0.9);
    yield 0.75;
    guitar.to({ on: 1 }, 0.35);
    [me.hand, me.farHand] = ['hand-pick' as Hand, 'hand-cup' as Hand];
    me.overLap = false; // 왼팔은 기타 뒤로 지나가 목을 아래에서 감쌉니다
    guitar.set({ grip: 32 });
    yield 0.3;
    guitar.to(HELD, 1);
    guitar.to({ held: 1 }, 0.9);
    me.to({ mx: 56, my: -54, ma: 40, tilt: 5, curve: 20, head: 6, arm: 0.86 }, 1);
    yield 1.1;
    if (this.free) this.catRun(this.listen());
    me.to({ eye: 0.55, smile: 0.35 }, 0.8);
    const chords = [32, 38, 29, 35];
    for (let i = 0; i < 30; i++) {
      const down = i % 2 === 0;
      if (i % 8 === 0) {
        guitar.to({ grip: chords[(i / 8) % 4] }, 0.42);
        this.chord = i / 8;
      }
      // 손목이 내려오며 줄을 쓸고, 가볍게 되돌아옵니다
      me.to(down ? { mx: 58, my: -49, ma: 74 } : { mx: 55.5, my: -55, ma: 36 }, down ? 0.34 : 0.42, 0.05);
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
    me.to({ eye: 1, up: 0, smile: 0.3, head: 0, mx: 57, my: -52, ma: 48 }, 0.9);
    yield 1.6; // 마지막 소리가 잦아들기를 기다립니다
    guitar.to({ x: 4, y: -44, deg: -78 }, 1);
    guitar.to({ held: 0 }, 0.8);
    me.to({ arm: 1, mx: 10, my: -52, ma: 150, tilt: -3, head: -4 }, 1);
    yield 0.85;
    guitar.to({ on: 0 }, 0.3);
    yield 0.35;
    me.overLap = true;
    me.s.set({ nx: me.v.nx, ny: me.v.ny, na: me.v.na });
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
    me.hand = 'hand-hold' as Hand;
    me.farHand = 'hand-open';
    me.overLap = false; // 먼 손은 책 뒤를 받칩니다
    this.flip = -9;
    novel.set({ hand: 0 });
    novel.to({ on: 1 }, 0.8);
    const HELD = { mx: 69, my: -44, ma: -26, nx: 82, ny: -58, na: -40, tilt: 5, curve: 22, head: 11, eye: 0.8, up: 1, gx: 0.2, gy: 1, smile: 0 };
    me.to(HELD, 1);
    yield 1.2;
    for (let i = 0; i < 4; i++) {
      // 줄을 따라 눈이 오가고, 아래로 갈수록 고개를 조금 더 숙입니다
      for (const h of [10, 12, 14]) {
        me.to({ head: h, gx: 0.8 }, 1.1);
        yield rand(0.8, 1.1);
        me.to({ gx: -0.4 }, 0.3);
        yield 0.25;
      }
      // 책장 끝을 집어 넘기고, 다시 표지를 받칩니다
      novel.to({ hand: 1 }, 0.5);
      yield 0.22;
      me.hand = 'hand-pinch' as Hand;
      yield 0.3;
      this.flip = this.t;
      me.to({ head: 8, gx: -0.2 }, FLIP);
      yield FLIP + 0.05;
      novel.to({ hand: 0 }, 0.6);
      yield 0.25;
      me.hand = 'hand-hold' as Hand;
      yield 0.3;
      if (i === 1) {
        me.to({ head: -8, gx: 0.7, gy: -1, eye: 1 }, 1);
        this.musing = this.t;
        yield 3.4;
        this.musing = -1;
        me.to({ ...HELD, smile: 0.6 }, 1);
        yield 1;
      }
    }
    me.to({ up: 0, eye: 0, head: -4, smile: 0.5 }, 1);
    yield 1.5;
    novel.to({ on: 0 }, 0.7);
    me.to({ eye: 1, mx: 10, my: -50, ma: 150, tilt: 0 }, 0.8);
    yield 0.8;
    me.overLap = true;
    yield* this.open();
  }
  /** 왼손은 기타 목을 따라다니며, 코드가 바뀌면 손가락이 하나씩 자리를 옮깁니다. */
  private fret(dt: number) {
    const { me, guitar } = this;
    const { x, y, deg, grip, held, on } = guitar.v;
    const shapes = [[-1.4, 1, -0.2, 2.4], [0.6, -1.2, 1.4, 0], [1.6, 0.4, -1.4, 2.2], [-0.4, 1.8, 0.4, -1.2]];
    this.frets = this.frets.map((v, i) => v + (shapes[this.chord % 4][i] - v) * (1 - Math.exp(-dt * (15 - i * 2.4))));
    if (on < 0.05 || held < 0.01) return;
    const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const [u, v] = [grip + 0.6, 13];
    const at = { nx: x + u * c - v * s, ny: y + u * s + v * c, na: -68 };
    const k = ease(held);
    me.s.set({ nx: lerp(30, at.nx, k), ny: lerp(-60, at.ny, k), na: lerp(-24, at.na, k) });
  }
  /** 책장을 집은 손은 책장의 끝을 따라갑니다. */
  private get turned() {
    return ease((this.t - this.flip) / FLIP);
  }
  private pinch() {
    const { me, novel } = this;
    const k = novel.v.hand;
    if (k < 0.01 || novel.v.on < 0.9) return;
    const q = this.t - this.flip < FLIP + 0.7 ? this.turned : 0;
    const [x, y] = leaf(q)(LW, -LH * HOLD);
    const a = lerp(-34, -62, q);
    const [c, s] = [Math.cos((me.wrist * Math.PI) / 180), Math.sin((me.wrist * Math.PI) / 180)];
    const to = { mx: SPOT[0] + x - (18 * c + 4 * s), my: SPOT[1] + y - (18 * s - 4 * c), ma: a };
    me.s.set({ mx: lerp(69, to.mx, k), my: lerp(-44, to.my, k), ma: lerp(-26, to.ma, k) });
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
    // 여섯 컷쯤 보는 동안 팝콘을 집어 먹다가, 상어가 솟는 순간에는 고양이와 함께 놀랍니다
    const { reel } = this.back;
    const end = this.t + 40;
    let scared = false;
    while (this.t < end) {
      if (reel.name === 'shark' && !scared) {
        if (reel.at < 3.3) {
          me.to({ tilt: -2, head: -9, eye: 1.1 }, 1.4); // 저도 모르게 몸을 내밉니다
          yield 0.1;
          continue;
        }
        scared = true;
        this.pop(70, -140);
        me.to({ tilt: -9, head: -15, eye: 1.25, brow: 1, wow: 0.8, neck: -1 }, 0.2, 0.25);
        this.cat.press(-1.5);
        this.cat.flick();
        yield 1.5;
        me.to({ ...WATCH, brow: 0, wow: 0, neck: 0, smile: 0.8 }, 0.8);
        yield 1.4;
        me.to({ smile: 0.2 }, 0.6);
      }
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
      for (let left = rand(1.6, 3); left > 0 && (reel.name !== 'shark' || scared); left -= 0.1) yield 0.1;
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
    me.hand = 'hand-wand' as Hand;
    me.hold = (p) => this.stick(p);
    toy.set({ x: 118, y: -70, on: 0 });
    toy.to({ on: 1 }, 0.4);
    me.to({ mx: 82, my: -84, ma: 0, tilt: 9, head: 4, smile: 0.6, up: 0.7, gx: 1, gy: 0.4 }, 0.9);
    yield 0.8;
    this.catRun(this.chase_());
    for (const [x, y] of [[158, -30], [172, -54], [150, -40], [166, -72], [146, -28], [176, -46], [156, -80], [168, -34], [150, -56], [160, -24]]) {
      toy.to({ x, y }, 0.95);
      me.to({ mx: 82 + (x - 160) * 0.3, my: -84 + (y + 48) * 0.18, ma: (y + 48) * 0.5, head: 2 + (y + 48) * 0.12 }, 0.85);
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
    me.hold = null;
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
    yield* this.walk(HOME, 24);
    yield* this.turn(400);
    yield* this.pose('sit', 0.6, 0.3);
    yield* this.track(0, 1.3);
    // 조심스럽게 한 번 대 보고, 흔들리는 것을 눈으로 좇다가 조금 더 세게
    yield* this.tap(0, 170);
    yield* this.track(0, 1.7);
    cat.to({ ha: 12 }, 0.4);
    yield* this.tap(0, 280);
    yield* this.track(0, 1.2);
    // 신이 나서 잇따라 툭툭 치다가, 크게 되돌아온 방울에 놀랍니다
    yield* this.tap(0, 220, 0.1);
    yield* this.tap(0, 330, 0.1);
    yield* this.track(0, 0.42);
    cat.press(2.2);
    cat.flick();
    cat.to({ ears: 0.9, eye: 1.45, cx: 2.4, cy: -19, hx: 0.6, hy: -3.6 }, 0.14);
    yield* this.track(0, 1.3);
    cat.to('sit', 0.6);
    yield* this.track(0, 1.2);
    // 이번에는 아래쪽 방울
    yield* this.track(1, 0.8);
    yield* this.tap(1, 200);
    yield* this.track(1, 1);
    yield* this.tap(1, 280);
    yield* this.track(1, 1.6);
    cat.prey = null;
    yield* this.pose('wrap', 0.8, 1.4);
    cat.greet();
    yield 4;
  }
  /** 흔들리는 방울을 눈과 고개로 좇습니다. */
  private *track(i: number, sec: number): Script {
    for (let s = 0; s < sec; s += 0.04) {
      this.cat.prey = this.back.ball(i);
      yield 0.04;
    }
  }
  /** 트리의 방울을 앞발로 툭 칩니다. 발끝이 닿는 순간에 방울이 흔들립니다. */
  private *tap(i: number, force: number, ready = 0.26): Script {
    const { cat, back } = this;
    const reach = (dx: number, dy: number) => {
      const [x, y] = back.ball(i);
      return { ax: (x + dx - cat.x) / cat.k, ay: (y + dy - cat.y) / cat.k };
    };
    cat.to(i ? { cx: 5, cy: -21.4, hx: 1 } : { cx: 7.6, cy: -23.4, hx: -2.4, hy: -5.6 }, ready + 0.06); // 고개는 조금 뒤로 빼고
    cat.to(reach(i ? -5 : -6, i ? -5 : 9), ready);
    yield* this.track(i, ready + 0.04);
    cat.to(reach(-2.5, 0.5), 0.09);
    yield 0.07;
    back.knock(i, force);
    cat.to(reach(0.5, -1), 0.09);
    yield* this.track(i, 0.1);
    cat.to({ ax: i ? 12 : 20, ay: i ? -8 : -18 }, 0.24);
    yield* this.track(i, 0.22);
    if (ready > 0.2) cat.to({ ax: 9.5, ay: 0, cx: 4.6, cy: -21, hx: 2.6, hy: -5 }, 0.4);
  }
  /** 트리 곁에 있을 때 심심풀이로 한두 번 툭툭 칩니다. */
  private *dab(): Script {
    const { cat } = this;
    yield* this.walk(HOME, 24);
    yield* this.turn(400);
    yield* this.pose('sit', 0.6, 0.3);
    const i = Math.random() < 0.65 ? 0 : 1;
    yield* this.track(i, 0.9);
    for (let n = Math.random() < 0.5 ? 1 : 2; n > 0; n--) {
      yield* this.tap(i, rand(180, 300));
      yield* this.track(i, rand(1.1, 1.8));
    }
    cat.prey = null;
    yield* this.pose('wrap', 0.8, 1);
  }

  // ── 고양이 ──
  private get free() {
    return !this.petting && !this.onLap && !this.cat.flying && !this.above;
  }
  /** 창턱이나 선반 위에 있는 동안 */
  private get above() {
    return this.cat.y < -30;
  }
  private climbed = -1; // 고양이가 올라가 본 상황
  private up = false; // 올라가려고 웅크릴 때부터 다시 내려올 때까지
  private moving = false; // 배경을 바꾸려고 고양이가 내려오기를 기다리는 동안
  /** 올라가 있던 고양이를 기다립니다. 딛고 있던 것이 지워지기 전에 내려옵니다. */
  private *down(): Script {
    const { cat } = this;
    if (this.up && cat.y > -1 && !cat.flying) this.catRun(this.rest(3)); // 막 뛰려던 참이면 그만둡니다
    this.up = false;
    while (cat.flying) yield 0.05;
    if (cat.y > -1 && !this.behind) return;
    this.calm();
    this.catRun(this.home());
    while (cat.y < -1 || cat.flying || this.behind) yield 0.05;
    yield 0.5;
  }
  /** 다 그려진 배경에 올라갈 자리가 있고, 곧 함께할 일이 없을 때 */
  private get canClimb() {
    return !!PERCH[this.back.scene] && this.back.drawn && this.climbed !== this.step_ && !this.moving && this.free && !this.acts.some((a) => TOGETHER.has(a));
  }
  /** 올라갈 만한 것이 있으면 뛰어올라, 한두 가지 일을 하며 머물다가 내려옵니다. */
  private *perch(): Script {
    const { cat } = this;
    const { x, y, moods, grab, g } = PERCH[this.back.scene]!;
    this.climbed = this.step_;
    this.up = true;
    yield* this.pose('sit', 0.6, 0.6);
    yield* this.turn(x);
    cat.prey = [x, y - 16]; // 저기 올라가 볼까
    yield 1.3;
    cat.flick();
    yield 0.5;
    cat.prey = null;
    if (Math.abs(x - cat.x) > 30) yield* this.walk(x + (x > cat.x ? -24 : 24), 26);
    cat.to('crouch', 0.45);
    cat.to({ pitch: -1.5 }, 0.3);
    yield 0.45;
    cat.wiggle = 0.8;
    yield 0.9;
    cat.wiggle = 0;
    if (grab) yield* this.hang({ n: -1, x, y, l: x - 20, r: x + 20, at: () => y });
    else yield* this.hop(x, y, { over: 9, ready: 0.12, g });
    yield* this.pose(y < -165 ? 'loaf' : 'sit', 0.6, 1.2); // 천장 가까이에서는 몸을 낮춥니다
    const all: Record<Mood, () => Script> = { view: () => this.view(), lounge: () => this.lounge(), nap: () => this.drowse(), me: () => this.overlook() };
    const picks = [...moods].sort(() => Math.random() - 0.5).slice(0, 2);
    if (moods[0] === 'view' && !picks.includes('view')) picks[0] = 'view';
    for (const m of picks.sort((a, b) => moods.indexOf(a) - moods.indexOf(b))) {
      yield* all[m]();
      yield 0.6;
    }
    yield* this.home();
    this.up = false;
  }
  /** 고양이가 올라가 노는 동안 나는 하던 일을 합니다. */
  private *climbing(): Script {
    if (this.free && PERCH[this.back.scene] && this.climbed !== this.step_) this.catRun(this.perch());
    yield* this.wearing === 'phones' ? this.focus(20) : this.typing(20);
  }
  /** 창턱에 등을 보이고 앉아 창밖을 봅니다. */
  private *view(): Script {
    const { cat } = this;
    cat.wag = 0.7;
    yield* this.pose('back', 0.9, 2.2);
    for (const ha of [7, -6, 3]) {
      cat.to({ ha }, 1.4);
      yield 2.7;
      if (ha === -6) cat.flick();
    }
    cat.wag = 1;
  }
  /** 몸을 말고 꼬리를 늘어뜨린 채 잠깐 좁니다. */
  private *drowse(): Script {
    const { cat } = this;
    yield* this.pose('loaf', 0.8, 0.9);
    yield* this.yawn();
    cat.wag = 0.3;
    cat.to('sleep', 1.6);
    cat.to({ ta: 98, tc: 30, tl: 36 }, 1.4);
    yield rand(6, 9);
    cat.flick();
    yield 0.7;
    cat.wag = 1;
    yield* this.pose('sit', 0.9, 0.9);
  }
  /** 위에서 나를 물끄러미 내려다보다가 눈을 천천히 깜박입니다. */
  private *overlook(): Script {
    const { cat } = this;
    yield* this.turn(0);
    yield* this.pose('loaf', 0.8, 0.5);
    cat.to({ ta: 98, tc: 34, tl: 36 }, 0.8);
    cat.prey = [58, -104];
    yield 2.6;
    cat.greet();
    yield 2.4;
    cat.flick();
    yield 1.6;
    cat.prey = null;
  }
  protected nextCat() {
    const all: Record<string, () => Script> = { groom: () => this.groom(), nap: () => this.nap(), tumble: () => this.tumble(), pounce: () => this.pounce(), peek: () => this.peek(), stretch: () => this.catStretch() };
    if (!this.catQueue.length) this.catQueue = Object.keys(all).sort(() => Math.random() - 0.5);
    const self = this;
    if (this.canClimb && Math.random() < (this.climbed < 0 ? 0.6 : 0.8))
      return (function* (): Script {
        yield* self.perch();
        yield* self.rest(rand(4, 7));
      })();
    const tree = this.back.scene === 'tree' && this.back.drawn && this.free && Math.random() < 0.75;
    const name = tree ? '' : this.catQueue.shift()!;
    return (function* (): Script {
      yield* tree ? self.dab() : all[name]();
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
    this.layer(p, 'lap');
    const { guitar, novel, corn, t } = this;
    if (guitar.v.on > 0.02) {
      const { x, y, deg, on } = guitar.v;
      const hum = Math.max(0, 1 - (t - this.strum) / 0.5);
      p.group(x, y + Math.sin(t * 60) * 0.25 * hum, deg, on, on, () => {
        const { grip, held } = guitar.v;
        if (held > 0.5) p.sprite('thumb' as Name, grip + 4, -1.6, -14, 0.8 * ease(held * 2 - 1)); // 목 너머로 넘어온 엄지
        p.sprite('guitar', 0, 0);
        if (held < 0.5) return;
        // 아래에서 감아 올라와 줄을 짚은 손가락 넷
        for (const i of [3, 2, 1, 0]) {
          const x = grip + 0.4 + i * 3.5;
          const tip = lerp(3, this.frets[i], ease(held * 2 - 1));
          const pts: Pt[] = [[x + 0.9, 7.6], [x + 1.5, 4.6], [x + 0.9, 1.6 + tip * 0.5], [x - 0.3, tip]];
          p.ribbon('edge', pts, (s) => 1.75 - 0.25 * s, { grow: 0.78 });
          p.blob('edge', x - 0.3, tip, 1.55, 1.5, { grow: 0.78 });
          p.ribbon('paper', pts, (s) => 1.75 - 0.25 * s);
          p.blob('paper', x - 0.3, tip, 1.55, 1.5);
        }
      });
    }
    if (novel.v.on > 0.02) p.group(lerp(14, SPOT[0], novel.v.on), lerp(-46, SPOT[1], novel.v.on), (1 - novel.v.on) * -30, novel.v.on, novel.v.on, () => this.pages(p));
    if (corn.v.on > 0.02) p.group(corn.v.x, corn.v.y, 0, corn.v.on * 1.25, corn.v.on * 1.25, () => p.sprite('popcorn', 0, 0));
  }
  /** 펼친 책. 저쪽 표지와 책장, 넘어가는 한 장, 이쪽 책장과 표지의 차례로 쌓습니다. */
  private pages(p: Painter) {
    const sheet = (name: 'jacket' | 'leaf', at: (x: number, y: number) => Pt, light: number, w = 0.66) => {
      p.plate(name as Name, [1, 0, 0, 1, 0, 0], { warp: at, tint: [light, light * 0.99, light * 0.965] });
      const run = (n: number, f: (u: number) => Pt) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
      p.ink([...run(8, (u) => at(LW * u, 0)), ...run(8, (u) => at(LW, -LH * u)).slice(1), ...run(8, (u) => at(LW * (1 - u), -LH)).slice(1)], w, { taper: 0.2 });
    };
    const far = Math.PI - WIDE;
    sheet('jacket', bend(far + 0.06, 0, 1.06), 0.8, 0.78);
    for (const i of [0, 1]) sheet('leaf', bend(far - 0.04 - i * 0.07, -0.5), 0.9 + i * 0.06);
    const q = this.turned;
    if (q > 0.002 && q < 0.998) sheet('leaf', leaf(q), lerp(0.9, 0.96, q) + 0.05 * Math.sin(q * Math.PI));
    p.sprite('thumb' as Name, ...bend(far - 0.1, -0.5)(LW * 0.6, 0), 24, 0.8);
    for (const i of [1, 0]) sheet('leaf', bend(WIDE + 0.05 + i * 0.07, 0.5), 0.9);
    sheet('jacket', bend(WIDE - 0.06, 0, 1.06), 1, 0.78);
    p.ink([bend(WIDE, 0, 1.06)(0, 0), bend(WIDE, 0, 1.06)(0, -LH)], 0.9, { taper: 0.1 });
  }
  step(dt: number) {
    super.step(dt);
    if (this.look > 0) this.seen = this.seen > 2.4 ? 9 : this.seen + dt;
    else this.seen = Math.max(0, this.seen - dt); // 6초 남짓 지나면 다시 좇습니다
    for (const s of [this.guitar, this.novel, this.corn, this.toy]) s.step(dt);
    // 헤드폰 속의 노래는 쓰고 있는 내내가 아니라, 두드리는 사이에 간간이 잠깐만 새어 나옵니다
    const plays = this.me.v.phones > 0.9 && this.notes < 0;
    if (plays && (this.song > 0 ? this.me.type >= 1 : true)) this.song -= dt;
    if (this.song < -6) this.song = rand(16, 30);
    this.heard = clamp(this.heard + (plays && this.song < 0 ? dt : -dt) / 0.8);
    this.pinch();
    this.fret(dt);
    this.scene?.step(dt);
    if (this.behind && this.cat.x > HOME - 2 && this.cat.face > 0) this.behind = false;
    if (this.leaving_ && this.scene && (this.left -= dt / 1.1) <= 0) this.scene = null;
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
    this.layer(p, 'back');
    if (this.behind) cat.draw(p);
    if (this.cupIn === 'ground') this.cup(p);
    me.draw(p);
    if (this.aside) this.book(p);
    if (this.kernel && me.hand === 'hand-type') p.sprite('kernel', me.v.mx + 7, me.v.my - 7, 20, 0.8);
    if (!this.onLap && !this.behind && !this.poured) cat.draw(p);
    this.layer(p, 'front');
    if (toy.v.on > 0.02) this.feather(p);
    if (this.moth.v.on > 0.08) this.flutter(p);
    if (this.sleepy > 0) zzz(p, 70, -132, t - this.sleepy);
    if (this.heard > 0.01) this.leak(p, this.heard);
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
  /** 헤드폰 속의 노래. 가끔 덮개 뒤로 울림이 박자마자 번지고, 작은 음표가 머리 뒤로 떠오릅니다. */
  private leak(p: Painter, on: number) {
    const { me, t } = this;
    const [x, y, turn] = me.ear;
    for (let i = 0; i < 2; i++) {
      const u = (t / (BEAT * 2) + i / 2) % 1;
      const r = 12 + u * 9;
      p.ribbon('paper', Array.from({ length: 9 }, (_, j): Pt => {
        const a = (180 + turn + (j - 4) * 9) * DEG;
        return [x + Math.cos(a) * r, y + Math.sin(a) * r * 1.15];
      }), (s) => 0.25 + 0.5 * Math.sin(s * Math.PI), { alpha: during(u, 0, 1, 0.35) * 0.85 * on });
    }
    for (let i = 0; i < 3; i++) {
      const life = t / (BEAT * 7) + i / 3;
      const u = life % 1;
      const n = Math.floor(life) * 3 + i; // 음표마다 조금씩 다른 길
      p.sprite('note', x - 16 - ease(u) * 20 + Math.sin(u * 7 + n) * 3.5, y - 8 - u * 50 - (n % 2) * 6, Math.sin(u * 5 + n * 2) * 13, lerp(0.45, 0.72, ease(u * 2)), undefined, { alpha: during(u, 0, 1, 0.28) * 0.95 * on });
    }
  }
  private cup(p: Painter) {
    p.sprite('cup', -8, 0);
    for (let i = 0; i < 2; i++) {
      const u = (this.t / 3.4 + i / 2) % 1;
      p.ink(Array.from({ length: 6 }, (_, j): Pt => [-9 + i * 3 + Math.sin(j * 1.1 + this.t * 1.6 + i) * 1.3, -13 - u * 9 - j * 1.8]), 0.36, { alpha: during(u, 0, 1, 0.4) * 0.6 });
    }
  }
  /** 막대. 손 뒤에 그려 엄지와 검지 사이로 나옵니다. */
  private stick(p: Painter) {
    const old = p.fade;
    p.fade = old * this.toy.v.on;
    const [c, s] = [Math.cos(ROD * DEG), Math.sin(ROD * DEG)];
    p.ribbon('edge', Array.from({ length: 8 }, (_, i): Pt => [GRIP[0] + c * lerp(-14, 52, i / 7), GRIP[1] + s * lerp(-14, 52, i / 7)]), (q) => lerp(1.35, 0.6, q));
    p.fade = old;
  }
  /** 막대 끝에 매달린 실과 깃털 */
  private feather(p: Painter) {
    const { x, y, on } = this.toy.v;
    const { me } = this;
    const [c, s] = [Math.cos(me.wrist * DEG), Math.sin(me.wrist * DEG)];
    const [tx, ty] = [GRIP[0] + Math.cos(ROD * DEG) * 52, GRIP[1] + Math.sin(ROD * DEG) * 52];
    const tip: Pt = [me.v.mx + c * tx - s * ty, me.v.my + s * tx + c * ty];
    const old = p.fade;
    p.fade = old * on;
    const sag = 10 + 4 * Math.sin(this.t * 2);
    p.ink(Array.from({ length: 9 }, (_, i): Pt => {
      const u = i / 8;
      return [lerp(tip[0], x, u) + Math.sin(u * Math.PI) * 5, lerp(tip[1], y, u) + Math.sin(u * Math.PI) * sag * (1 - u * 0.4)];
    }), 0.34, { taper: 0 });
    p.sprite('feather', x, y, 60 + Math.sin(this.t * 3.1) * 22, 0.9);
    p.fade = old;
  }
}
