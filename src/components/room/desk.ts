/**
 * 첫 화면의 작업실에서 벌어지는 일. 나는 헤드폰을 쓴 채 등을 보이고 앉아 코드를 가장 오래 칩니다.
 * 그러다 노래에 고개를 가만히 끄덕이고, 커피를 마시고, 건반을 눌러 보고, 졸고, 막힌 오류를 고칩니다. 가끔은 자리에서 일어나
 * 기둥에 기대어 생각하고, 서성이고, 고양이 밥을 주고, 등불 아래 앉아 책을 읽고, 낚싯대로 고양이와 놀고, 화분에 물을 줍니다.
 * - 앉은 몸은 뒷모습(me.ts), 일어난 몸은 소개 표지의 사람(puppet/person.ts)입니다. 돌아서는 순간에 둘을 바꿉니다.
 * - 움직임은 조용해야 합니다. 반동을 거의 주지 않고, 한 동작이 다음 동작으로 천천히 넘어가게 0.7초 넘게 잡습니다.
 * - 고양이는 모니터와 책상과 바닥을 스스로 오가고, 내려와서 나 대신 자판을 두드리기도 합니다.
 * 상황이 바뀌면 mood 로 알려 방 전체의 빛깔이 함께 바뀝니다.
 */
import { CAT, Cat, type CatPose, type CatPoseName } from '@/app/about/puppet/cat';
import { Player, Springs, clamp, during, ease, lerp, rand, span, type Painter, type Pt, type Script, type Tint } from '@/app/about/puppet/painter';
import { Person, SIT, STAND, spark, zzz, type Pose } from '@/app/about/puppet/person';
import { DESK, Me, SEAT, UP } from './me';
import { props } from './props';
import { Screens, at, blue, lavender, ochre, rose } from './screens';

export type Mood = 'calm' | 'bug' | 'win' | 'music' | 'sleep';
const SITTING = ['music', 'sip', 'debug', 'piano', 'cat', 'stretch', 'think', 'gaze', 'doze'] as const;
const STANDING = ['lean', 'feed', 'read', 'pace', 'play', 'water'] as const;
export type Act = 'hello' | (typeof SITTING)[number] | (typeof STANDING)[number];

const NEAR = 49; // 책상 앞 마루의 앞줄. 의자가 선 줄보다 이만큼 아래(앞)입니다
const PILLAR = 316; // 기대는 기둥의 왼쪽 면
const PLANT = -196; // 화분에 물을 줄 때 서는 자리
const BOWL: Pt = [-172, NEAR];
const MUG: Pt = at(1042, 1004);
const PALE: Tint = [8.4, 8, 7.4];

// 어두운 방의 빛. 왼쪽 화면의 하늘빛과 오른쪽 화면의 장밋빛이 둘레에 걸립니다.
const DARK: Tint = [0.72, 0.69, 0.94];
const LAMPLIT: Tint = [0.94, 0.78, 0.74];
const [TEAL, PINK, VIOLET, AMBER]: Tint[] = [[0.24, 0.66, 0.96], [0.95, 0.36, 0.66], [0.56, 0.48, 0.95], [1, 0.72, 0.4]];
const mixed = (a: Tint, b: Tint, t: number): Tint => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** 고양이가 딛는 곳. 윗선의 두 끝과 이웃 */
type Spot = 'big' | 'main' | 'page' | 'tube' | 'desk' | 'floor';
const LEDGE: Record<Spot, { a: Pt; b: Pt; near: Spot[] }> = {
  big: { a: at(782, 585), b: at(1018, 585), near: ['main', 'page'] },
  main: { a: at(612, 751), b: at(822, 768), near: ['big', 'page', 'desk', 'tube'] },
  page: { a: at(978, 768), b: at(1188, 751), near: ['big', 'main', 'desk'] },
  tube: { a: at(412, 785), b: at(536, 775), near: ['main'] },
  desk: { a: at(600, 1000), b: at(1190, 1000), near: ['main', 'page', 'floor'] },
  floor: { a: [-240, 0], b: [250, 0], near: ['desk'] },
};
const edgeOf = (s: Spot) => ({ a: [a, y], b: [b, z] }: { a: Pt; b: Pt } = LEDGE[s]) => (x: number) => lerp(y, z, clamp((x - a) / (b - a)));

/** 이쪽을 보고 앉은 고양이 */
const FRONT: Partial<CatPose> = { ...CAT.back, yaw: 0, legs: 1, ax: 4.4, ay: 0, bx: -4.4, by: 0, ex: 9, ey: 0, fx: -9, fy: 0, ta: 20, tc: -112 };
const EATING: Partial<CatPose> = { rx: -10, ry: -15, cx: 7, cy: -10, arch: -6, hx: 8.4, hy: 1.6, pitch: 1.5, ha: 16, yaw: 26, eye: 0.3, legs: 1, ax: 11, ay: 0, bx: 7, by: 0, ex: -9, ey: 0, fx: -13, fy: 0, ta: 150, tc: 30 };

// 일어선 몸의 자세. 오른쪽을 보고 있고 바닥이 0입니다.
const HERE: Partial<Pose> = { ...STAND, phones: 1, eye: 1, smile: 0, up: 1, gx: 0.3, gy: 0.2 };
const CHIN: Partial<Pose> = { mx: 15, my: -136, ma: -78, mk: 1, nx: 12, ny: -112, na: -4, nk: 1 };
const ARMS: Partial<Pose> = { mx: -4, my: -74, ma: 78, nx: 14, ny: -76, na: 80 };
const LEANING: Partial<Pose> = { hx: 8, hy: -73, tilt: -10, curve: 7, ax: 24, ay: -9, aa: 0, bx: 38, by: -9, ba: 0 };
const CROUCH: Partial<Pose> = { hx: -4, hy: -31, tilt: 27, curve: 24, hem: 5, rx: 2, ry: 0, ax: 5, ay: -9, bx: 20, by: -9, thigh: 36, shin: 33, head: 6, wb: 20, wm: 19 };
/** 기둥에 등을 대고 바닥에 앉은 자세. 엉덩이가 선 자리에 그대로 옵니다. */
const FLOOR: Partial<Pose> = { ...SIT, hx: 0, tilt: -5, curve: 18, ax: 85, bx: 96, phones: 1, over: 0 };
const READING: Partial<Pose> = { ...FLOOR, mx: 43, my: -62, ma: -40, nx: 58, ny: -63, na: -40, head: 13, eye: 0.62, up: 0 };

export class Desk {
  me = new Me();
  cat = new Cat();
  screens = new Screens();
  /** 일어난 나 */
  body = new Person({ head: 'head', scarf: true }, 1, HERE);
  /** 지금 등을 보이고 앉아 있는지, 일어나 있는지 */
  mode: 'desk' | 'floor' = 'desk';
  private depth = new Springs({ y: 0 }); // 선 자리가 앞으로 나온 정도
  private its = new Player();
  private my = new Player();
  private t = 0;
  private queue: Act[] = ['music', 'lean', 'sip', 'feed', 'debug', 'read', 'cat', 'pace', 'piano', 'play'];
  private key = 0;
  private side: 0 | 1 = 0;
  private notes = -1;
  private sleepy = -1;
  private musing = -1;
  private mugIn: 'desk' | 'hand' = 'desk';
  private flash = { at: -9, x: 0, y: 0 };
  private played: { u: number; at: number }[] = [];
  private food = 0; // 그릇에 담긴 밥
  private pour = 0;
  private drops = 0;
  private toy: Springs<{ x: number; y: number; on: number }> = new Springs({ x: 0, y: 0, on: 0 });
  private book = new Springs({ on: 0, page: 0 });
  // 고양이
  spot: Spot = 'big';
  private visiting = false; // 나와 함께하는 장면이라 제 뜻대로 움직이지 않습니다
  private arrived = false;
  private free = false; // 함께하던 장면이 끝났습니다
  private seen = 0;

  constructor(private on: { mood?: (m: Mood) => void } = {}) {
    const { cat } = this;
    cat.k = 0.86;
    cat.x = at(872, 0)[0];
    cat.y = edgeOf('big')()(cat.x);
    cat.s.set({ ...cat.s.v, ...FRONT } as CatPose);
    this.my.run(this.typing(6));
    this.its.run(this.rest(7));
    this.me.type = 1;
  }

  // ── 앉은 나 ──
  /** 두 손을 자판 위에 되돌리고 다시 두드립니다. */
  private settle(sec = 0.9, type = 1) {
    const { me } = this;
    me.over.l = me.over.r = false;
    me.foot = 0;
    me.to({ ...DESK }, sec);
    me.type = type;
  }
  private *typing(sec: number): Script {
    const { me } = this;
    this.settle();
    for (let left = sec; left > 0; ) {
      const now = rand(2, 3.6);
      yield now;
      left -= now + 1.6;
      if (left <= 0) break;
      const r = Math.random();
      if (r < 0.3) me.to({ ha: 4, hx: 2.4, nod: -0.1 }, 1.1); // 오른쪽 화면을 확인하고
      else if (r < 0.56) me.to({ ha: -4, hx: -2.6 }, 1.1);
      else if (r < 0.76) me.to({ nod: 0.7 }, 0.9); // 자판을 내려다봅니다
      else {
        me.type = 0; // 숨을 고르고 허리를 폅니다
        me.to({ rise: 2.2, nod: -0.4, hunch: 1.2 }, 1.1);
        yield 1.2;
        me.type = 1;
      }
      yield 1.6;
      me.to({ ...DESK }, 1.1);
    }
  }
  private next() {
    let name = this.queue.shift();
    if (!name) {
      // 앉아서 하는 일 둘에 일어나서 하는 일 하나쯤
      const mix = (list: readonly Act[]) => [...list].sort(() => Math.random() - 0.5);
      const [sit, stand] = [mix(SITTING), mix(STANDING)];
      this.queue = sit.flatMap((n, i) => (i % 3 === 1 ? [n, stand[(i - 1) / 3]] : i % 3 === 2 ? [n, stand[3 + (i - 2) / 3]] : [n]));
      name = this.queue.shift()!;
    }
    const act = name === 'cat' ? this.catCall() : (this[name] as () => Script)();
    const self = this;
    return (function* (): Script {
      yield* act;
      yield* self.typing(rand(8, 13));
    })();
  }
  /** 정해 둔 장면을 바로 틉니다. 하던 일의 뒷정리부터 합니다. 일어나 있거나 고양이와 함께할 때는 끝까지 봅니다. */
  cue(name: Act) {
    if (this.mode === 'floor') {
      if (name === 'hello') this.body.wink();
      return;
    }
    if (this.visiting || this.me.v.up > 1) return;
    this.tidy();
    this.queue = [name, ...this.queue.filter((n) => n !== name)];
    this.my.run(this.next());
  }
  private tidy() {
    const { me, screens } = this;
    this.notes = this.sleepy = this.musing = -1;
    screens.bugOn = screens.musicOn = screens.mash = false;
    this.mugIn = 'desk';
    me.hold = null;
    me.hand = 'hand-open';
    me.type = me.foot = 0;
    me.over.l = me.over.r = false;
    me.at.to({ x: 0, chair: 0 }, 1.2);
    this.on.mood?.('calm');
  }

  /** 등을 보인 채 한 손을 들어 가볍게 흔듭니다. */
  private *hello(): Script {
    const { me } = this;
    me.type = 0.6;
    me.to({ ha: 5, hx: 2, lean: 1.4 }, 0.7);
    me.to({ rex: 42, rey: -70, rx: 46, ry: -100, ra: -88 }, 0.8);
    yield 0.8;
    for (let i = 0; i < 4; i++) {
      me.to(i % 2 ? { rx: 50, ry: -99, ra: -72 } : { rx: 42, ry: -101, ra: -102 }, 0.5);
      yield 0.44;
    }
    me.to({ ...DESK }, 1);
    yield 0.8;
  }

  /** 헤드폰을 한 번 고쳐 쓰고, 노래에 고개를 가만히 끄덕이며 계속 두드립니다. */
  private *music(): Script {
    const { me, screens } = this;
    me.type = 0;
    me.over.r = true;
    me.to({ rex: 47, rey: -72, rx: 36, ry: -98, ra: -128, ha: 3 }, 1);
    yield 1.2;
    this.on.mood?.('music');
    screens.musicOn = true;
    this.notes = this.t;
    me.to({ nod: 0.4, ha: 2 }, 0.9);
    yield 1.4;
    me.over.r = false;
    this.settle(1.1);
    for (let i = 0; i < 18; i++) {
      const down = i % 2;
      me.to({ nod: down ? 0.42 : 0.06, ha: Math.sin(i * 0.5) * 1.6 }, 0.95);
      me.foot = down;
      yield 0.62;
    }
    me.foot = 0;
    this.notes = -1;
    screens.musicOn = false;
    this.on.mood?.('calm');
  }

  private *sip(): Script {
    const { me } = this;
    const mug: Pt = [MUG[0] - 7, MUG[1] + SEAT - 3];
    me.type = 0;
    me.to({ ha: 5, hx: 3, lean: 2.4, nod: 0.3 }, 0.8);
    me.to({ rx: mug[0], ry: mug[1], rex: 46, rey: -62, ra: -8 }, 1);
    yield 1.05;
    this.mugIn = 'hand';
    me.hand = 'hand-fist';
    me.hold = (p) => p.group(8, 1, -me.v.ra, 0.95, 0.95, () => p.sprite('cup', 1, 5));
    me.to({ rx: 40, ry: -76, rex: 44, rey: -50, ra: -36, lean: 0.6, ha: 0, hx: 0, nod: 0 }, 1.1);
    yield 1.4;
    for (let i = 0; i < 2; i++) {
      me.to({ rx: 21, ry: -90, rex: 44, rey: -62, ra: -120, nod: -0.6, hunch: 1 }, 1); // 한 모금
      yield 1.9;
      me.to({ rx: 40, ry: -77, rex: 45, rey: -51, ra: -36, nod: 0, hunch: 0, rise: 1.2 }, 1.1);
      yield 1.6;
      me.to({ ha: i ? 0 : -4, rise: 0 }, 1.2); // 화면을 천천히 훑어보고
      yield 1.2;
    }
    me.to({ rx: mug[0], ry: mug[1], rex: 46, rey: -62, ra: -8, lean: 2.4, ha: 4, hx: 3 }, 1.1);
    yield 1.15;
    this.mugIn = 'desk';
    me.hold = null;
    me.hand = 'hand-open';
  }

  private *stretch(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ nod: 0.4, hunch: 1.4 }, 0.7);
    yield 0.6;
    me.hand = 'hand-fist';
    me.to({ lex: -46, ley: -88, lx: -36, ly: -124, la: -72, rex: 46, rey: -88, rx: 36, ry: -124, ra: -108, rise: 3.4, hunch: 3, nod: -0.7, back: 2 }, 1.5);
    yield 1.9;
    me.to({ lean: -2.6, ha: -2 }, 1.3); // 옆구리도 살짝 늘리고
    yield 1.3;
    me.to({ lean: 2.6, ha: 2 }, 1.7);
    yield 1.7;
    me.to({ ...DESK, lx: -26, ly: -52, rx: 26, ry: -52 }, 1.3);
    yield 0.8;
    me.hand = 'hand-open';
    for (const ha of [-8, 8, 0]) {
      me.to({ ha, hx: ha * 0.35 }, 1.1); // 목을 천천히 돌립니다
      yield 1;
    }
  }

  /** 오류를 만나 멈칫하고, 뒤통수를 짚고 들여다보다 고칩니다. 배포되면 코드 몇 줄이 조용히 떠오릅니다. */
  private *debug(): Script {
    const { me, screens } = this;
    this.settle(0.7, 1.3);
    yield 2;
    me.type = 0;
    screens.bugOn = true;
    this.on.mood?.('bug');
    me.to({ rise: 1.6, hunch: 1.6, nod: -0.4 }, 0.6);
    yield 1.3;
    me.over.l = true;
    me.to({ lex: -48, ley: -76, lx: -27, ly: -104, la: -46, nod: 0.5, rise: -0.6, hunch: 1, ha: -4 }, 1); // 뒤통수를 짚고
    yield 2.2;
    me.to({ ha: 3, hx: 2 }, 1.2);
    yield 1.6;
    me.over.l = false;
    me.to({ ...DESK, nod: 0.3, hunch: 1.6, lean: -1.4, hx: -3 }, 1); // 화면에 다가가
    yield 1;
    me.type = 1.5;
    yield 3.2;
    me.type = 0;
    screens.bugOn = false;
    me.to({ ry: -77, rey: -45 }, 0.4);
    yield 0.4;
    me.to({ ry: -71, rey: -42 }, 0.24); // 마지막 글쇠
    yield 0.6;
    screens.won = this.t;
    screens.commit();
    this.on.mood?.('win');
    for (const name of ['main', 'big', 'left', 'right', 'mid-l', 'mid-r'] as const) screens.float(name, rand(6, 9));
    if (!this.visiting) this.cat.flick();
    me.hand = 'hand-fist';
    me.to({ ...DESK, rex: 45, rey: -72, rx: 40, ry: -104, ra: -96, rise: 2.4, nod: -0.5 }, 0.8); // 주먹을 가볍게 쥐어 올리고
    yield 1.3;
    me.to({ ...DESK, back: 2.6, nod: -0.7, rise: -0.8, lx: -30, ly: -34, la: 60, rx: 30, ry: -34, ra: 120 }, 1.3); // 의자에 기대어 숨을 내쉽니다
    yield 0.6;
    me.hand = 'hand-open';
    yield 2.4;
    this.on.mood?.('calm');
  }

  /** 뒤통수를 긁적이다 문득 떠올립니다. */
  private *think(): Script {
    const { me } = this;
    me.type = 0;
    me.over.l = true;
    me.to({ lex: -48, ley: -76, lx: -27, ly: -112, la: -42, ha: -5, hx: -2, nod: 0.3 }, 1);
    yield 1.1;
    for (let i = 0; i < 4; i++) {
      me.to({ lx: i % 2 ? -25 : -29, ly: i % 2 ? -109 : -113 }, 0.34);
      yield 0.34;
    }
    me.to({ ha: 5, nod: -0.5 }, 1.4);
    yield 2.2;
    this.pop(0, -196);
    me.over.l = false;
    me.to({ ...DESK, rise: 2, nod: -0.2 }, 0.8);
    yield 0.9;
    this.settle(0.7, 1.5);
    yield 3;
  }

  /** 의자에 기대어 창밖 도시를 봅니다. */
  private *gaze(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ nod: -0.9, back: 2.8, rise: -1.2, lex: -36, ley: -44, lx: -26, ly: -28, la: 70, rex: 36, rey: -44, rx: 26, ry: -28, ra: 110 }, 1.7);
    yield 2.6;
    me.to({ ha: -4, hx: -2.6 }, 2.4);
    yield 3;
    me.to({ ha: 4, hx: 2.6 }, 3);
    yield 3.4;
    me.to({ ha: 0, hx: 0 }, 1.4);
    yield 0.8;
  }

  /** 꾸벅꾸벅 졸다 책상에 엎드립니다. 방도 함께 어두워집니다. */
  private *doze(): Script {
    const { me } = this;
    me.type = 0.3;
    for (const [nod, hy, ha] of [[0.7, 2, 2], [1.1, 5, -4]]) {
      me.to({ nod, hy, ha }, 2);
      yield 2.1;
      me.type = 0;
      me.to({ nod: 0, hy: 0, ha: 0, rise: 1 }, 0.8);
      yield 1.1;
    }
    this.on.mood?.('sleep');
    me.to({ nod: 1.4, hy: 15, ha: -9, hx: -4, rise: -5, lex: -38, ley: -56, lx: -14, ly: -66, rex: 38, rey: -56, rx: 14, ry: -66 }, 2.2);
    yield 2.4;
    this.sleepy = this.t;
    for (let i = 0; i < 5; i++) {
      me.to({ rise: i % 2 ? -5 : -3.6 }, 2);
      yield 1.9;
    }
    this.sleepy = -1;
    this.on.mood?.('calm');
    me.to({ ...DESK, rise: 2.4, nod: -0.4 }, 1.2);
    yield 1.3;
    for (const ha of [-5, 5, 0]) {
      me.to({ ha, rise: 0 }, 0.8);
      yield 0.7;
    }
  }

  /** 의자를 굴려 옆 건반으로 가서 몇 마디를 천천히 눌러 봅니다. */
  private *piano(): Script {
    const { me, screens } = this;
    me.type = 0;
    me.to({ ...DESK, lx: -28, ly: -38, la: 60, rx: 34, ry: -50, rex: 38, rey: -44, ra: 0, lean: 1.4 }, 0.9);
    yield 0.6;
    me.at.to({ x: 104, chair: 104 }, 1.9);
    yield 1.5;
    me.to({ lean: 4, ha: 8, hx: 4, nod: 0.5, rex: 50, rey: -52, rx: 70, ry: -50, ra: 20 }, 1.1);
    yield 1.2;
    this.on.mood?.('music');
    screens.musicOn = true;
    this.notes = this.t;
    const tune = [0.72, 0.5, 0.6, 0.34, 0.5, 0.26, 0.42, 0.6, 0.72, 0.5, 0.84, 0.6, 0.5, 0.34];
    for (const [i, u] of tune.entries()) {
      me.to({ rx: 66 + u * 13, ry: -62 + u * 22 }, 0.5);
      yield i % 4 === 3 ? 0.66 : 0.36;
      this.played.push({ u, at: this.t });
      if (this.played.length > 6) this.played.shift();
      me.to({ ry: -59 + u * 22, nod: i % 2 ? 0.62 : 0.42 }, 0.28);
      yield 0.26;
    }
    yield 0.8;
    this.notes = -1;
    screens.musicOn = false;
    this.on.mood?.('calm');
    me.to({ ...DESK, lx: -28, ly: -40, rx: 28, ry: -40 }, 1.1);
    yield 0.5;
    me.at.to({ x: 0, chair: 0 }, 1.9);
    yield 1.7;
  }

  /** 고양이가 내려오면 의자를 밀어 자리를 비켜 주고, 고양이가 나 대신 자판을 두드립니다. */
  private *catCall(): Script {
    const { me, screens } = this;
    if (!(yield* this.invite(this.keysVisit()))) return;
    while (!this.arrived) yield 0.05;
    me.type = 0;
    me.to({ ha: -5, hx: -2, nod: 0.2, lx: -28, ly: -48, rx: 28, ry: -48 }, 0.9);
    yield 0.8;
    me.at.to({ x: 84, chair: 84 }, 1.8); // 발로 살짝 밀어 옆으로 굴러갑니다
    yield 1.7;
    me.to({ ...DESK, lx: -26, ly: -34, la: 50, rx: 26, ry: -34, ra: 130, ha: -7, hx: -3 }, 1);
    while (!screens.mash) yield 0.05;
    yield 3.4;
    me.to({ nod: 0.4, hunch: 1.6 }, 0.6); // 소리 없이 웃고
    yield 0.9;
    me.to({ hunch: 0, nod: 0.1 }, 0.8);
    yield 2;
    me.to({ lean: -5, ha: -6, hx: -5, lex: -48, ley: -58, lx: -66, ly: -92, la: -150 }, 1.2);
    yield 1.3;
    for (let i = 0; i < 6; i++) {
      me.to(i % 2 ? { lx: -65, ly: -93, la: -154 } : { lx: -72, ly: -89, la: -140 }, 0.8);
      this.cat.to({ ha: i % 2 ? -5 : 4, hy: i % 2 ? -4 : -3, happy: 1, eye: 0, ears: i % 2 ? 0.2 : 0.6 }, 0.7);
      yield 0.72;
    }
    screens.mash = false;
    this.free = true;
    me.to({ ...DESK, lx: -26, ly: -34, la: 50, rx: 26, ry: -34, ra: 130, ha: -4, nod: -0.2 }, 1.2);
    while (this.arrived) yield 0.05;
    me.at.to({ x: 0, chair: 0 }, 1.9);
    yield 1.6;
  }

  // ── 일어난 나 ──
  /** 자리에서 일어나 의자를 비키고, 앞쪽 마루로 걸어 나옵니다. side 는 나가는 쪽입니다. */
  private *out(side: 1 | -1): Script {
    const { me } = this;
    me.type = 0;
    me.to({ ...DESK, lx: -27, ly: -40, la: 40, lex: -36, ley: -42, rx: 27, ry: -40, ra: 140, rex: 36, rey: -42, nod: 0.5 }, 0.9);
    yield 0.75;
    me.to({ nod: 0.9, hy: 3 }, 0.6); // 몸을 앞으로 실었다가
    yield 0.35;
    me.to({ ...UP }, 1.25);
    me.at.to({ chair: -side * 40 }, 1.7);
    yield 1.35;
    yield* this.spin(side);
    this.depth.set({ y: 0 });
    yield 0.12;
    yield* this.go(side * 62, 14);
  }
  /** 등을 보인 몸과 옆모습을 바꿉니다. 돌아서느라 가장 좁아 보이는 순간이라 이음매가 보이지 않습니다. */
  private *spin(side: 1 | -1): Script {
    const { me, body } = this;
    me.to({ ha: side * 7, hx: side * 3 }, 0.3);
    yield 0.16;
    for (let u = 0; u < 1; u += 0.09) {
      me.turn = lerp(1, 0.62, ease(u));
      yield 0.016;
    }
    body.s.set({ ...HERE });
    body.x = me.at.v.x;
    body.pace = body.load = 0;
    body.hand = body.farHand = 'hand-fist';
    body.face = side;
    body.turned = side * 0.3;
    this.mode = 'floor';
  }
  /** 걸어갑니다. 닿을 때쯤 천천히 멈춥니다. */
  private *go(x: number, y = this.depth.v.y, pace = 42): Script {
    const { body } = this;
    const face = x > body.x ? 1 : -1;
    if (face !== body.face) {
      body.face = face;
      yield 0.25;
    }
    this.depth.to({ y }, Math.max(0.9, (Math.abs(x - body.x) / pace) * 0.9));
    while ((x - body.x) * face > 0.8) {
      body.pace = Math.min(pace, body.pace + 2.4, (x - body.x) * face * 2.4 + 5);
      yield 0.02;
    }
    body.pace = 0;
    yield 0.4;
  }
  /** 책상으로 돌아와 앉습니다. */
  private *back(): Script {
    const { me, body } = this;
    const from = body.x < 0 ? -1 : 1;
    body.load = 0;
    body.to({ ...HERE }, 0.8);
    me.at.to({ chair: -from * 40 }, 0.8);
    yield* this.go(from * 74, NEAR * 0.55);
    yield* this.go(0, 0, 36);
    body.face = body.face * 0.5; // 등을 돌립니다
    yield 0.16;
    this.mode = 'desk';
    me.s.set({ ...UP });
    me.at.set({ x: 0 });
    for (let u = 0; u < 1; u += 0.09) {
      me.turn = lerp(0.62, 1, ease(u));
      yield 0.016;
    }
    me.turn = 1;
    me.at.to({ chair: 0 }, 1.3);
    yield 0.8;
    me.to({ ...DESK, lx: -27, ly: -40, la: 40, rx: 27, ry: -40, ra: 140, nod: 0.6 }, 1.25);
    yield 1.1;
    me.to({ hy: 1.6 }, 0.3); // 의자가 폭 꺼졌다가
    yield 0.25;
    me.to({ hy: 0, nod: 0 }, 0.7);
    yield 0.4;
  }

  /** 문득 일어나 기둥에 기대어 생각합니다. 창밖을 보다가 떠오르면 서둘러 돌아갑니다. */
  private *lean(): Script {
    const { body } = this;
    yield* this.out(1);
    body.to(CHIN, 1);
    body.load = 1;
    yield* this.go(PILLAR - 40, NEAR, 38);
    body.load = 0;
    body.face = -1; // 돌아서서 등을 기댑니다
    yield 0.35;
    body.to({ ...LEANING, ...CHIN, mx: 4, my: -140, nx: 12, ny: -112, head: -4, up: 1, gx: 0.6, gy: -0.5 }, 1.2);
    for (let i = 0; i < 24; i++) {
      body.x += 0.62; // 등이 닿을 만큼 물러섭니다
      yield 0.03;
    }
    yield 1;
    this.musing = this.t;
    yield 2.6;
    body.to({ head: -12, gy: -1 }, 1.8); // 창밖 하늘을 올려다보고
    yield 3;
    body.to({ mx: 18, my: -106, ma: -6, nx: 24, ny: -108, na: -2, head: 4, gy: 0.4 }, 1.4); // 팔짱을 끼고 바닥을 봅니다
    yield 2.8;
    body.to({ head: -3, gy: -0.3, ...CHIN, mx: 4, my: -140, nx: 12, ny: -112 }, 1.3);
    yield 2;
    this.musing = -1;
    this.pop(body.x - 6, NEAR - 222);
    body.to({ head: -8, eye: 1.1, smile: 0.5, ...ARMS, mx: 8, my: -84 }, 0.7);
    yield 1.1;
    body.to({ ...HERE, smile: 0.5 }, 0.8);
    yield 0.35;
    yield* this.go(80, NEAR * 0.6, 62);
    yield* this.back();
    this.settle(0.7, 1.6);
    yield 3.4;
  }

  /** 턱을 만지며 이쪽저쪽 서성입니다. 고양이가 눈으로 따라옵니다. */
  private *pace(): Script {
    const { body } = this;
    yield* this.out(-1);
    body.to({ ...CHIN, head: 6, up: 1, gx: 0.5, gy: 0.6 }, 1.1);
    body.load = 1;
    yield* this.go(-96, NEAR, 34);
    this.musing = this.t;
    for (const x of [150, -84, 128]) {
      body.to({ head: 7, gy: 0.6 }, 1);
      yield* this.go(x, NEAR, 34);
      body.to({ head: -5, gy: -0.7 }, 1.1); // 걸음을 멈추고 잠깐 허공을 봅니다
      yield rand(1, 1.8);
    }
    this.musing = -1;
    this.pop(body.x + 6, NEAR - 222);
    body.to({ head: -4, smile: 0.5, mx: 30, my: -128, ma: -76 }, 0.8);
    yield 1.4;
    body.load = 0;
    yield* this.back();
    this.settle(0.7, 1.5);
    yield 3;
  }

  /** 고양이 밥을 챙겨 줍니다. 쭈그려 앉아 그릇을 채우면 고양이가 내려와 먹고, 나는 등을 쓰다듬습니다. */
  private *feed(): Script {
    const { body } = this;
    yield* this.out(-1);
    const invited = yield* this.invite(this.dinner());
    body.hold = (p) => p.group(9, 2, -body.wrist + 70 * this.pour, 1, 1, () => p.sprite('tin', 0, 2));
    body.to({ mx: 24, my: -92, ma: -10 }, 0.9);
    body.load = 1;
    yield* this.go(BOWL[0] + 60, NEAR, 40);
    body.to({ ...CROUCH, tilt: 31, mx: 44, my: -42, ma: 0, nx: 22, ny: -30, na: 40, head: 10, up: 1, gx: 0.4, gy: 1 }, 1.4);
    yield 1.4;
    this.arrived = false;
    this.calling = true;
    for (let u = 0; u < 1; u += 0.02) {
      this.pour = during(u, 0, 1, 0.28); // 통을 기울여
      this.food = Math.max(this.food, span(u, 0.25, 0.85));
      yield 0.04;
    }
    this.pour = 0;
    body.to({ mx: 6, my: -34, ma: 60, head: -8, gy: -1, smile: 0.5 }, 1); // 위를 보며 고양이를 부릅니다
    yield 0.6;
    body.hold = null;
    if (invited) {
      while (!this.arrived) yield 0.1;
      body.to({ head: 10, gy: 1, smile: 0.8 }, 1);
      yield 2.4;
      body.hand = 'hand-open';
      body.to({ mx: 60, my: -34, ma: 24, tilt: 36 }, 1.2);
      yield 1.3;
      for (let i = 0; i < 5; i++) {
        body.to(i % 2 ? { mx: 60, my: -34, ma: 18 } : { mx: 70, my: -30, ma: 32 }, 0.9);
        yield 0.85;
      }
      body.to({ mx: 10, my: -36, ma: 50, tilt: 27, head: 4 }, 1.1);
      yield 1.6;
      body.hand = 'hand-fist';
    } else yield 1.4;
    this.calling = false;
    this.free = true;
    body.to({ ...HERE, smile: 0.4 }, 1.3);
    yield 1.4;
    yield* this.back();
  }
  private calling = false;

  /** 등불 아래 기둥에 등을 대고 쭈그려 앉아 책을 읽습니다. 고양이가 와서 곁에 엎드립니다. */
  private *read(): Script {
    const { body, book } = this;
    yield* this.out(1);
    const invited = yield* this.invite(this.beside());
    yield* this.go(186, NEAR, 40);
    // 쌓아 둔 책에서 한 권을 집어 들고
    body.to({ ...CROUCH, hy: -44, tilt: 30, mx: 50, my: -52, ma: 20, head: 10 }, 1.2);
    yield 1.2;
    book.set({ on: 0 });
    book.to({ on: 1 }, 0.5);
    body.hold = (p) => p.group(12, 0, -body.wrist, book.v.on, book.v.on, () => p.sprite('book', 0, 6, 0, 0.62, 0.9));
    body.to({ ...HERE, mx: 26, my: -100, ma: -20 }, 1.2);
    body.load = 1;
    yield 1.1;
    yield* this.go(PILLAR - 28, NEAR, 34);
    body.face = -1;
    yield 0.4;
    body.to({ ...CROUCH, tilt: 16, mx: 30, my: -60, ma: -20, nx: 34, ny: -58 }, 1.2); // 천천히 내려앉아
    yield 0.85;
    body.to({ over: 0 }, 0.5);
    body.to(READING, 1.3);
    this.calling = true;
    yield 1.1;
    body.hold = null;
    body.hand = body.farHand = 'hand-open';
    body.lap = (p) => {
      p.group(66, -62, -22, 1.32, 1.32, () => {
        p.sprite('book', 0, 0);
        const u = book.v.page;
        if (u > 0.02 && u < 0.98) p.sprite('page', 0, -1, 0, Math.cos(u * Math.PI) || 0.01, 1 + Math.sin(u * Math.PI) * 0.12);
      });
    };
    for (let i = 0; i < 4; i++) {
      body.to({ head: 14, gx: 0.6 }, 1.6);
      yield rand(2.4, 3.4);
      body.to({ nx: 62, ny: -72, na: -60 }, 0.7); // 책장을 넘깁니다
      yield 0.5;
      book.set({ page: 0 });
      book.to({ page: 1 }, 1);
      body.to({ nx: 50, ny: -72 }, 0.8);
      yield 0.8;
      body.to({ nx: 58, ny: -63, na: -40 }, 0.8);
      if (i === 1) {
        body.to({ head: 2, eye: 1, up: 1, gx: 1, gy: 0.8, smile: 0.8 }, 1.1); // 곁의 고양이를 한 번 보고
        yield 2;
        body.to({ head: 13, eye: 0.62, up: 0, smile: 0.2 }, 1.1);
      }
    }
    body.to({ head: -10, eye: 0 }, 1.3); // 잠깐 눈을 감았다가
    yield 1.6;
    body.lap = null;
    body.hold = (p) => p.group(12, 0, -body.wrist, 1, 1, () => p.sprite('book', 0, 6, 0, 0.62, 0.9));
    body.hand = body.farHand = 'hand-fist';
    body.to({ ...CROUCH, eye: 1, tilt: 34, mx: 34, my: -40, ma: 20, nx: 10, ny: -30, over: 0 }, 1);
    yield 0.8;
    body.to({ over: 1 }, 0.4);
    yield 0.3;
    this.calling = false;
    if (invited) this.free = true;
    body.to({ ...HERE, mx: 26, my: -100, ma: -20 }, 1.2);
    yield 1.2;
    book.to({ on: 0 }, 0.5);
    yield 0.5;
    body.hold = null;
    yield* this.back();
  }

  /** 낚싯대를 흔들어 고양이와 놉니다. */
  private *play(): Script {
    const { body, toy } = this;
    yield* this.out(1);
    const invited = yield* this.invite(this.chase());
    yield* this.go(118, NEAR, 40);
    body.face = -1;
    yield 0.3;
    body.to({ ...CROUCH, mx: 40, my: -66, ma: -20, nx: 14, ny: -34, na: 60, head: 0, smile: 0.4 }, 1.3);
    toy.set({ x: body.x - 60, y: -16, on: 0 });
    toy.to({ on: 1 }, 0.6);
    this.calling = true;
    for (let i = 0; i < 6 && invited && !this.arrived; i++) {
      toy.to({ x: 30 + (i % 2) * 16, y: -20 }, 1);
      yield 1;
    }
    for (let i = 0; i < 9; i++) {
      const [x, y] = [[24, -46], [52, -30], [16, -58], [44, -22], [12, -34], [50, -62], [22, -26], [40, -52], [30, -20]][i];
      toy.to({ x, y }, 1.1);
      body.to({ mx: 40 + (y + 40) * -0.12, my: -66 + (y + 40) * 0.2, ma: -20 + (x - 30) * 0.5, head: (y + 30) * 0.22 }, 1);
      yield 1.15;
    }
    toy.to({ x: 34, y: -8 }, 0.9); // 마지막에는 잡혀 줍니다
    this.free = true;
    yield 1.8;
    body.to({ smile: 1, head: 6 }, 0.8);
    yield 1.4;
    toy.to({ on: 0 }, 0.7);
    this.calling = false;
    body.to({ ...HERE, smile: 0.5 }, 1.3);
    yield 1.5;
    yield* this.back();
  }

  /** 창가에서 키우던 큰 화분에 물을 줍니다. */
  private *water(): Script {
    const { body } = this;
    yield* this.out(-1);
    body.hold = (p) => p.group(10, 1, -body.wrist + 26 * this.pour, 1, 1, () => p.sprite('can', 0, 14));
    body.to({ mx: 22, my: -82, ma: 6 }, 0.9);
    body.load = 1;
    yield* this.go(PLANT, NEAR, 38);
    body.to({ mx: 42, my: -112, ma: -4, nx: 38, ny: -104, na: 0, tilt: 7, head: 8, up: 1, gx: 0.8, gy: 0.6 }, 1.3);
    yield 1.4;
    for (let n = 0; n < 2; n++) {
      for (let u = 0; u < 1; u += 0.012) {
        this.pour = during(u, 0, 1, 0.24);
        this.drops = during(u, 0.18, 0.9, 0.12);
        yield 0.034;
      }
      this.pour = this.drops = 0;
      body.to({ mx: n ? 30 : 48, head: n ? 2 : 12, smile: 0.5 }, 1.1);
      yield 0.8;
    }
    body.to({ ...HERE, smile: 0.4, mx: 22, my: -82 }, 1.2);
    yield 1.2;
    yield* this.back();
    body.hold = null;
  }

  // ── 고양이 ──
  /** 나와 함께하는 장면에 고양이를 부릅니다. 뛰는 중이면 내려앉을 때까지 기다립니다. */
  private *invite(script: Script): Generator<number, boolean, void> {
    if (this.visiting) return false;
    while (this.cat.flying) yield 0.05;
    this.visiting = true;
    this.arrived = this.free = false;
    this.catRun(script);
    return true;
  }
  private catRun(script: Script) {
    const { cat } = this;
    cat.pace = cat.lick = cat.wiggle = 0;
    cat.prey = null;
    cat.wag = 0.8;
    this.its.run(script);
  }
  private *pose(name: CatPoseName, sec: number, hold: number): Script {
    this.cat.to(name, sec);
    yield hold;
  }
  private *rest(sec: number): Script {
    const { cat } = this;
    if (Math.random() < 0.6) {
      yield* this.front();
      yield sec * 0.4;
      cat.greet();
      cat.to({ ha: 7 }, 0.8); // 갸웃
      yield sec * 0.3;
      cat.to({ ha: -3 }, 0.9);
      yield sec * 0.3;
    } else {
      yield* this.pose('loaf', 1, 0.6);
      cat.to({ yaw: rand(-4, 8), ta: 100, tc: 20, tl: 38 }, 1); // 꼬리를 모니터 아래로 늘어뜨립니다
      yield sec;
    }
  }
  /** 돌아서서 이쪽을 보고 앉습니다. */
  private *front(sec = 0.7): Script {
    const { cat } = this;
    cat.to('sit', 0.4);
    yield 0.3;
    cat.to(FRONT, sec);
    yield sec;
  }
  private *turn(to: number): Script {
    const { cat } = this;
    const face = to > cat.x ? 1 : -1;
    if (cat.s.v.bk > 0.4) {
      cat.face = face;
      cat.to('stand', 0.5);
      yield 0.45;
    }
    if (face === cat.face) return;
    cat.to({ yaw: 4 }, 0.25);
    yield 0.15;
    cat.face = face;
    cat.to({ yaw: 27 }, 0.4);
    yield 0.22;
  }
  private *walk(to: number, pace = 24): Script {
    const { cat } = this;
    if (Math.abs(to - cat.x) < 1) return;
    cat.to('stand', 0.5);
    yield 0.32;
    yield* this.turn(to);
    cat.track = edgeOf(this.spot)();
    const side = cat.face;
    while ((to - cat.x) * side > 0.6) {
      cat.pace = Math.min(pace, (to - cat.x) * side * 3 + 4);
      yield 0.02;
    }
    cat.pace = 0;
    cat.track = null;
    yield 0.24;
  }
  /** 몸을 웅크려 엉덩이를 흔들다 이웃한 자리로 뜁니다. */
  private *hop(to: Spot, x: number, over = 9): Script {
    const { cat } = this;
    if (Math.abs(x - cat.x) > 4) yield* this.turn(x);
    const [was, now] = [this.base, to === 'floor' ? NEAR : 0];
    const y = edgeOf(to)()(x);
    cat.track = null;
    cat.to('crouch', 0.4);
    cat.to({ pitch: y + now < cat.y + was - 8 ? -1.5 : 1.1 }, 0.35);
    yield 0.5 * this.haste;
    cat.wiggle = 0.6;
    yield 0.5 * this.haste;
    cat.wiggle = 0;
    cat.press(1.8);
    yield 0.1;
    // 바닥은 앞줄이라 칸의 0이 다릅니다. 뛰는 순간에 자리를 바꿔 적습니다.
    cat.y += was - now;
    this.base = now;
    this.spot = to;
    cat.press(-2.4);
    cat.to('leap', 0.2);
    const sec = cat.leap(x, y, over, 620);
    yield sec * 0.44;
    cat.to('tuck', sec * 0.4);
    yield sec * 0.26;
    cat.to('reach', 0.2);
    yield sec * 0.3 + 0.01;
    cat.press(2.2);
    cat.to('crouch', 0.22, 0.06);
    yield 0.3;
  }
  private base = 0; // 고양이가 선 바닥의 높이
  private haste = 1; // 부르면 덜 망설이고 옵니다

  /** 이웃을 따라 to 까지 갑니다. */
  private *travel(to: Spot, x?: number, pace = 26): Script {
    this.haste = pace > 34 ? 0.55 : 1;
    const from: Partial<Record<Spot, Spot>> = {};
    const line: Spot[] = [this.spot];
    for (const s of line) for (const n of LEDGE[s].near) if (!(n in from) && n !== this.spot) line.push(((from[n] = s), n));
    const path: Spot[] = [];
    for (let s: Spot | undefined = to; s && s !== this.spot; s = from[s]) path.unshift(s);
    for (const [i, step] of path.entries()) {
      const { a, b } = LEDGE[step];
      const goal = i === path.length - 1 && x !== undefined ? x : null;
      const near = clamp(this.cat.x, a[0] + 4, b[0] - 4);
      const land = goal !== null ? clamp(goal, near - 34, near + 34) : near;
      const jump = { a: LEDGE[this.spot].a[0] + 4, b: LEDGE[this.spot].b[0] - 4 };
      yield* this.walk(clamp(land, jump.a, jump.b), pace);
      yield* this.hop(step, land);
    }
    if (x !== undefined) yield* this.walk(x, pace + (to === 'floor' ? 10 : 0));
    this.haste = 1;
  }

  /** 자판 앞에 앉아 나 대신 두드립니다. */
  private *keysVisit(): Script {
    const { cat, screens } = this;
    yield* this.travel('desk', this.cat.x < 0 ? -34 : 34);
    this.arrived = true;
    yield 2.4;
    yield* this.walk(0, 22);
    yield* this.front(0.7);
    cat.to({ pitch: 0.8, hy: 1.4 }, 0.5);
    screens.mash = true;
    for (let i = 0; i < 30; i++) {
      const tap = i % 2 ? { ay: 1.4, by: -5.5 } : { ay: -5.5, by: 1.4 }; // 두 앞발로 톡톡
      cat.to({ ...tap, ha: i % 10 < 5 ? 4 : -4 }, 0.2);
      for (let j = 0; j < 2; j++) {
        screens.type();
        yield 0.1;
      }
      if (i === 14) {
        cat.to({ ...FRONT, pitch: -0.4, ha: 7 }, 0.6); // 어때, 하고 이쪽을 봅니다
        yield 1.1;
        cat.greet();
        yield 1;
      }
    }
    cat.to({ ...FRONT, pitch: 0 }, 0.6);
    while (!this.free) yield 0.1;
    cat.to({ happy: 0, eye: 1, ears: 0, ha: 0, hy: 0 }, 0.5);
    yield 0.7;
    yield* this.walk(-60, 28);
    yield* this.hop('main', -62);
    this.arrived = false;
    this.visiting = false;
    yield* this.rest(5);
  }
  /** 그릇 앞으로 와서 밥을 먹습니다. */
  private *dinner(): Script {
    const { cat } = this;
    yield* this.pose('sit', 0.7, 0.4);
    while (!this.calling) {
      this.look(this.body.x, NEAR - 120);
      yield 0.1;
    }
    cat.prey = null;
    cat.flick();
    yield* this.travel('floor', BOWL[0] - 27, 52);
    yield* this.turn(BOWL[0]);
    this.arrived = true;
    cat.to(EATING, 0.8);
    yield 0.8;
    for (let i = 0; i < 26; i++) {
      cat.to({ hy: i % 2 ? 0.6 : 2, ha: i % 2 ? 13 : 17, happy: this.free ? 0 : 1 }, 0.26); // 오독오독
      this.food = Math.max(0, this.food - 0.036);
      yield 0.3;
    }
    this.food = 0;
    yield* this.pose('sit', 0.8, 0.8);
    cat.to({ ax: 15, ay: -20, ha: 9, pitch: 1.2, eye: 0, happy: 1 }, 0.6);
    yield 0.5;
    cat.lick = 1;
    yield 2.4;
    cat.lick = 0;
    cat.to('sit', 0.6);
    while (!this.free || this.mode === 'floor') yield 0.1;
    yield 0.6;
    yield* this.travel('big', at(rand(850, 950), 0)[0], 30);
    this.visiting = false;
    yield* this.rest(6);
  }
  /** 책 읽는 내 발치에 엎드려 잡니다. */
  private *beside(): Script {
    const { cat } = this;
    yield 3;
    yield* this.travel('floor', PILLAR - 172, 40);
    yield* this.turn(PILLAR);
    this.arrived = true;
    yield* this.pose('sit', 0.8, 1.2);
    while (!this.calling) yield 0.1;
    cat.greet();
    yield 1;
    yield* this.pose('loaf', 1, 2.4);
    cat.wag = 0.25;
    yield* this.pose('sleep', 1.8, 1);
    while (!this.free) yield 0.2;
    cat.flick();
    yield 1.4;
    cat.wag = 0.8;
    yield* this.pose('stand', 0.8, 0.6);
    yield* this.pose('stretch', 1, 1.5);
    yield* this.pose('stand', 0.8, 0.4);
    yield* this.travel('big', at(rand(850, 950), 0)[0], 30);
    this.visiting = false;
    yield* this.rest(6);
  }
  /** 낚싯대 끝 깃털을 좇습니다. */
  private *chase(): Script {
    const { cat, toy } = this;
    yield 1.4;
    const track = function* (sec: number): Script {
      for (let s = 0; s < sec; s += 0.05) {
        cat.prey = [toy.v.x, toy.v.y];
        yield 0.05;
      }
    };
    yield* this.travel('floor', -10, 50);
    this.arrived = true;
    cat.to('sit', 0.6);
    while (!this.calling) yield 0.1;
    yield* track(0.9);
    for (let n = 0; !this.free && n < 7; n++) {
      yield* this.turn(toy.v.x);
      if (n % 3 === 2) {
        // 폴짝 뛰어 덮칩니다
        cat.to('crouch', 0.5);
        yield* track(0.5);
        cat.wiggle = 0.8;
        yield* track(0.6);
        cat.wiggle = 0;
        cat.press(-2.2);
        cat.to('leap', 0.2);
        const sec = cat.leap(clamp(toy.v.x - 8 * cat.face, -40, 40), 0, 26, 560);
        yield sec * 0.5;
        cat.to('reach', 0.24);
        yield sec * 0.5;
        cat.press(1.8);
        cat.to('crouch', 0.24);
        yield* track(0.5);
      } else {
        cat.to('bat', 0.4);
        yield* track(0.4);
        for (let i = 0; i < 3; i++) {
          cat.to(i % 2 ? { ax: 9, ay: -24, bx: 15, by: -36 } : { ax: 17, ay: -30, bx: 8, by: -24 }, 0.24);
          yield* track(0.26);
        }
      }
    }
    yield* this.turn(34);
    cat.prey = null;
    cat.to('crouch', 0.5);
    yield* this.walk(24, 40);
    cat.to('loaf', 0.8);
    cat.to({ happy: 1, eye: 0, pitch: 1 }, 0.8); // 앞발로 꼭 눌러 잡았습니다
    yield 2.6;
    cat.to('sit', 0.8);
    while (this.mode === 'floor') yield 0.2;
    yield 1;
    yield* this.travel('big', at(rand(850, 950), 0)[0], 30);
    this.visiting = false;
    yield* this.rest(6);
  }

  private order = [0, 2, 1, 3, 4, 5];
  private nextCat() {
    const { cat } = this;
    const self = this;
    const all: (() => Script)[] = [
      function* () { // 앞발을 핥아 얼굴을 닦습니다
        yield* self.pose('sit', 0.9, 0.9);
        cat.to({ ax: 15, ay: -20, bx: 8, ha: 9, pitch: 1.2, eye: 0, happy: 1, yaw: 20 }, 0.6);
        yield 0.5;
        cat.lick = 1;
        yield 2.8;
        cat.lick = 0;
        for (let i = 0; i < 3; i++) {
          cat.to({ ax: 15, ay: -36, ha: -4, hy: -4 }, 0.5);
          yield 0.48;
          cat.to({ ax: 17, ay: -25, ha: 10, hy: -3, ears: 0.4 }, 0.5);
          yield 0.48;
        }
        cat.to({ happy: 0, eye: 1, ears: 0 }, 0.5);
      },
      function* () { // 창밖 도시를 내다봅니다
        yield* self.travel('big', at(rand(860, 960), 0)[0]);
        yield* self.pose('back', 1, 1.6);
        cat.to({ yaw: 180, ha: -4 }, 0.9);
        yield 3;
        cat.to({ ha: 5 }, 1.2);
        cat.flick();
        yield 2.6;
        cat.to({ yaw: 24, ha: 0 }, 0.8); // 어깨 너머로 이쪽을 돌아봅니다
        yield 1.8;
      },
      function* () { // 내 머리 위 두 화면 사이를 건넙니다
        const left = cat.x < 0;
        yield* self.travel(left ? 'main' : 'page', at(left ? 800 : 1000, 0)[0]);
        cat.to({ pitch: 0.9, ha: 6 }, 0.6); // 나를 내려다보고
        yield 1.4;
        yield* self.hop(left ? 'page' : 'main', at(left ? 1008 : 792, 0)[0], 12);
        yield* self.walk(at(left ? 1100 : 700, 0)[0], 20);
      },
      function* () { // 낮잠
        yield* self.travel('big', at(rand(850, 950), 0)[0]);
        yield* self.pose('loaf', 1, 1.2);
        cat.to({ yawn: 1, pitch: -0.8, ears: 0.5, eye: 0 }, 0.7);
        yield 1.1;
        cat.to({ yawn: 0, pitch: 0.2, ears: 0 }, 0.6);
        yield 0.8;
        cat.wag = 0.2;
        yield* self.pose('sleep', 1.9, 9);
        cat.flick();
        yield 0.6;
        cat.wag = 0.8;
        yield* self.pose('stand', 0.8, 0.6);
        yield* self.pose('stretch', 1, 1.4);
        yield* self.pose('stand', 0.8, 0.4);
      },
      function* () { // 브라운관 위에서 달리는 공룡을 내려다봅니다
        yield* self.travel('tube', at(474, 0)[0]);
        yield* self.pose('loaf', 1, 0.8);
        cat.to({ ta: 104, tc: 14, tl: 40, yaw: 8, pitch: 0.8 }, 1);
        yield 3;
        self.screens.jump();
        cat.flick();
        yield 4;
      },
      function* () { // 책상까지 내려와 내 곁에 잠깐 앉습니다
        yield* self.travel('desk', cat.x < 0 ? -66 : 78);
        yield* self.pose('wrap', 0.9, 2.4);
        cat.to({ pitch: -0.8, ha: -6 }, 0.8);
        yield 3;
        yield* self.travel('big', at(rand(850, 950), 0)[0]);
      },
    ];
    const n = this.order.shift() ?? 0;
    this.order.push(n);
    return (function* (): Script {
      yield* all[n]();
      yield* self.rest(rand(7, 11));
    })();
  }

  private pop(x: number, y: number) {
    this.flash = { at: this.t, x, y };
  }
  private look = (x: number, y: number) => {
    this.cat.prey = [x, y - this.base];
  };
  /** 마우스가 움직이면 고양이가 눈으로 좇습니다. (x, y)는 그림 속 자리입니다. */
  watch(x: number, y: number) {
    const { cat } = this;
    if (this.visiting || cat.flying || cat.pace || cat.s.v.eye < 0.6 || cat.lick > 0.5 || cat.s.v.bk > 0.4) return;
    this.look(x, y);
    this.seen = 1.4;
  }
  /** 내가 지금 있는 자리(가운데)와 고양이의 자리. 단추가 따라다닙니다. */
  get where(): { me: Pt; cat: Pt } {
    const { cat, me, body } = this;
    return { me: this.mode === 'desk' ? [me.at.v.x, -96 - me.v.up] : [body.x, this.depth.v.y - 104], cat: [cat.x, cat.y + this.base - 18] };
  }

  step(dt: number) {
    this.t += dt;
    const { me, cat, screens, body } = this;
    if (this.seen > 0 && (this.seen -= dt) <= 0) cat.prey = null;
    this.my.step(dt);
    this.its.step(dt);
    if (!this.my.busy) this.my.run(this.next());
    if (!this.its.busy && !this.visiting) this.catRun(this.nextCat());
    if (me.type > 0 && this.mode === 'desk') {
      this.key += dt * me.type * 6;
      if (this.key > 1) {
        this.key = Math.random() < 0.07 ? -3 : -rand(0, 0.6); // 가끔 생각하느라 멈칫합니다
        this.side = Math.random() < 0.7 ? ((1 - this.side) as 0 | 1) : this.side;
        me.press(this.side);
        screens.type();
      }
    }
    screens.dim += ((this.sleepy > 0 ? 1 : 0) - screens.dim) * (1 - Math.exp(-dt * 1.2));
    screens.step(dt);
    me.step(dt);
    cat.step(dt);
    for (const s of [this.depth, this.toy, this.book]) s.step(dt);
    if (this.mode === 'floor') {
      body.k = 1 + (this.depth.v.y / NEAR) * 0.06;
      body.step(dt);
      if (!this.visiting && !cat.flying && !cat.pace && cat.s.v.bk < 0.4 && cat.s.v.eye > 0.6 && cat.lick < 0.5) {
        this.look(body.x, this.depth.v.y - 110); // 일어난 나를 눈으로 따라옵니다
        this.seen = 0.4;
      }
    }
  }

  // ── 그리기 ──
  draw(p: Painter) {
    const { me, screens, t } = this;
    screens.draw(p);
    this.keysLit(p);
    props(p, t, screens);
    const onFloor = this.spot === 'floor';
    const front = this.depth.v.y > 9;
    if (this.mugIn === 'desk') {
      this.shade(p, MUG[0], MUG[1] + 1, 12, 3, 0.6);
      p.wash = [0.6, 0.56, 0.78];
      p.sprite('cup', MUG[0], MUG[1]);
      p.wash = [1, 1, 1];
      this.steam(p, MUG[0] - 1, MUG[1] - 14);
    }
    if (!onFloor) this.drawCat(p);
    if (this.mode === 'floor' && !front) this.walker(p);
    this.shade(p, me.at.v.chair, 2, 44, 7, 0.75);
    // 의자와 몸은 따로 빛을 둘러 서로 갈라져 보입니다.
    this.lit(p, 0, () => me.chair(p, false), 0.7);
    if (this.mode === 'desk') {
      this.lit(p, 0, () => me.body(p), 1.25);
      this.shade(p, me.at.v.chair, -SEAT - 16, 30, 24, 0.85 * (1 - clamp(me.v.up / 30)));
    }
    this.lit(p, 0, () => me.chair(p, true), 0.8);
    this.bowl(p);
    if (this.mode === 'floor' && front) this.walker(p);
    if (onFloor) this.drawCat(p);
    this.wand(p);
    const x = me.at.v.x;
    if (this.sleepy > 0) zzz(p, x + 34, -128, t - this.sleepy, PALE);
    if (this.notes > 0) this.tune(p, x, t - this.notes);
    if (this.musing > 0) this.muse(p, t - this.musing);
    spark(p, this.flash.x, this.flash.y, (t - this.flash.at) / 0.9, 5, 9, { tint: PALE });
    screens.adrift(p);
  }
  /** 어둠에 잠긴 몸과 둘레의 빛. x 가 등불에 가까우면 따뜻하게 밝아집니다. */
  private lit(p: Painter, x: number, draw: () => void, thin = 1, lift = true) {
    const warm = span(x, 110, 290);
    p.halo(
      [
        [-1.15 * thin, -0.2, mixed(TEAL, AMBER, warm * 0.2), 0.9],
        [1.15 * thin, -0.2, mixed(PINK, AMBER, warm), 0.9],
        [0, -1.1 * thin, mixed(VIOLET, AMBER, warm * 0.7), 0.8],
      ],
      () => {
        p.wash = mixed(DARK, LAMPLIT, warm);
        p.lift = lift;
        draw();
        p.lift = false;
        p.wash = [1, 1, 1];
      },
    );
  }
  private shade(p: Painter, x: number, y: number, rx: number, ry: number, alpha: number) {
    p.sprite('soft', x, y, 0, rx / 10, ry / 10, { tint: [0.02, 0.015, 0.05], alpha });
  }
  private walker(p: Painter) {
    const { body } = this;
    const { y } = this.depth.v;
    const low = 1 - clamp((-body.v.hy - 20) / 50);
    this.shade(p, body.x + body.face * low * 34, y + 1, lerp(28, 62, low), 6, 0.8);
    p.group(0, y, 0, 1, 1, () => this.lit(p, body.x, () => body.draw(p)));
    if (this.drops > 0.02) this.rain(p);
  }
  private drawCat(p: Painter) {
    const { cat } = this;
    if (!cat.flying) this.shade(p, cat.x, cat.y + this.base + 0.5, 22, this.spot === 'floor' || this.spot === 'desk' ? 4 : 1.6, 0.7);
    p.group(0, this.base, 0, 1, 1, () => this.lit(p, cat.x, () => cat.draw(p), 0.8, false));
  }
  private bowl(p: Painter) {
    const [x, y] = BOWL;
    this.shade(p, x, y + 1, 20, 4, 0.7);
    this.lit(p, x, () => {
      p.sprite('bowl', x, y);
      if (this.food > 0.02) p.sprite('food', x, y - 7.4, 0, lerp(0.7, 1, this.food), this.food);
    }, 0.7);
    if (this.pour > 0.3) {
      const hand = this.body;
      const [sx, sy] = [hand.x + hand.face * 57, NEAR - 42];
      for (let i = 0; i < 6; i++) {
        const u = (this.t * 1.7 + i / 6) % 1;
        if (this.mode === 'floor' && !this.drops) p.dot(lerp(sx, x + ((i * 5) % 7) - 3, u), lerp(sy, y - 8, u * u), 0.9, 0.8, { tint: [4.6, 3.2, 2], alpha: this.pour * +(Math.abs(hand.x - x) < 80) });
      }
    }
  }
  /** 물뿌리개에서 떨어지는 물 */
  private rain(p: Painter) {
    const { body } = this;
    const [x, y] = [body.x + body.face * 78, this.depth.v.y - 108];
    for (let i = 0; i < 16; i++) {
      const u = (this.t * 1.15 + i * 0.137) % 1;
      const [dx, dy] = [x + body.face * (u * 17 + (i % 4) * 1.6), y + u * u * 46 + (i % 3)];
      p.ink([[dx, dy], [dx + body.face * 0.5, dy + 3.2]], 0.42, { tint: [2.6, 6, 8], alpha: this.drops * during(u, 0, 1, 0.2) * 0.8 });
    }
  }
  /** 낚싯대와 깃털. 줄은 늘어진 만큼 휩니다. */
  private wand(p: Painter) {
    const { x, y, on } = this.toy.v;
    if (on < 0.03 || this.mode !== 'floor') return;
    const { body, t } = this;
    const v = body.v;
    const [hx, hy] = [body.x + body.face * (v.mx + 6) * body.k, NEAR + (v.my - 3) * body.k];
    const tip: Pt = [lerp(hx, x, 0.5), hy - 34];
    const end: Pt = [x + Math.sin(t * 2.3) * 1.6, NEAR + y + Math.sin(t * 1.9) * 1.2];
    for (const q of [end, tip]) [q[0], q[1]] = [lerp(hx, q[0], on), lerp(hy, q[1], on)]; // 꺼내고 넣을 때는 손에서 자라나고 줄어듭니다
    p.ink([[hx, hy], [lerp(hx, tip[0], 0.55), lerp(hy, tip[1], 0.62)], tip], 0.85 * on, { tint: [5, 3.8, 2.6], taper: 0.2 });
    p.ink([tip, [lerp(tip[0], end[0], 0.4), lerp(tip[1], end[1], 0.6)], end], 0.32, { tint: PALE, alpha: 0.8, taper: 0 });
    p.wash = [0.86, 0.8, 0.98];
    p.sprite('feather', end[0], end[1], 64 + Math.sin(t * 3.1) * 16, 0.9 * on, 0.9 * on);
    p.wash = [1, 1, 1];
  }
  /** 누른 건반이 잠깐 밝아집니다. 자리는 방 그림의 건반(KEYS)과 같습니다. */
  private keysLit(p: Painter) {
    const [a, b, c, d] = [at(1240, 992), at(1285, 980), at(1412, 1138), at(1362, 1152)];
    p.shine = true;
    for (const { u, at: born } of this.played) {
      const lit = 1 - ease((this.t - born) / 1.1);
      if (lit < 0.02) continue;
      const k = (v: number, side: 0 | 1): Pt => (side ? [lerp(b[0], c[0], v), lerp(b[1], c[1], v)] : [lerp(a[0], d[0], v), lerp(a[1], d[1], v)]);
      p.flat([k(u, 0), k(u, 1), k(u + 0.034, 1), k(u + 0.034, 0)], [0.55, 0.7, 1], lit * 0.8);
      const [x, y] = k(u, 0);
      p.sprite('soft', x + 6, y, 0, 2.6, 1.6, { tint: [0.3, 0.36, 0.8], alpha: lit * 0.6 });
    }
    p.shine = false;
  }
  private steam(p: Painter, x: number, y: number) {
    for (let i = 0; i < 2; i++) {
      const u = (this.t / 4.2 + i / 2) % 1;
      const pts = Array.from({ length: 7 }, (_, j): Pt => [x + i * 3.4 - 1.6 + Math.sin(j * 0.9 + this.t * 1.1 + i * 2) * (0.5 + j * 0.3), y - u * 9 - j * 2.3]);
      p.ink(pts, 0.7, { alpha: during(u, 0, 1, 0.4) * 0.36, tint: PALE });
    }
  }
  /** 머리 위로 피어오르는 생각 */
  private muse(p: Painter, s: number) {
    const { body } = this;
    for (let i = 0; i < 3; i++) {
      const u = ease((s - i * 0.5) / 0.8);
      if (u < 0.02) continue;
      const [x, y, k] = [[22, -214, 1.5], [29, -222, 2.5], [40, -233, 4.2]][i];
      const bob = Math.sin(this.t * 1.2 - i * 0.7) * 1.2;
      p.ink(Array.from({ length: 17 }, (_, j): Pt => [body.x + body.face * x + Math.cos((j / 15) * 6.4) * k * u, this.depth.v.y + y + bob + Math.sin((j / 15) * 6.4) * k * 0.86 * u]), 0.55, { taper: 0.2, tint: PALE, alpha: 0.9 });
    }
  }
  private tune(p: Painter, x: number, s: number) {
    for (let i = 0; i < 3; i++) {
      const u = (s / 4.6 + i / 3) % 1;
      if (s < i * 1.5) continue;
      const side = i % 2 ? 1 : -1;
      const alpha = during(u, 0, 1, 0.3) * 0.85;
      p.sprite('note', x + side * (36 + u * 15 + Math.sin(u * 6 + i * 2) * 3), -150 - u * 32, Math.sin(u * 4 + i) * 9, 0.9, 0.9, { alpha, tint: [lavender, rose, ochre, blue][i] });
    }
  }
}
