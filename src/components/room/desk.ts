/**
 * 첫 화면의 작업실에서 벌어지는 일. 나는 늘 헤드폰을 쓴 채 등을 보이고 앉아 있고, 이쪽을 보는 것은 고양이뿐입니다.
 * 나는 코드를 가장 오래 두드리고, 그 사이에 음악에 맞춰 까딱이고, 커피를 마시고, 기지개를 켜고, 오류와 씨름하다 배포하고, 창밖을 보고, 꾸벅꾸벅 좁니다.
 * 고양이는 모니터 위를 돌아다니다 내 머리 위로 뛰어넘고, 가끔 책상으로 내려와 나 대신 자판을 두드립니다.
 * 상황이 바뀌면 mood 로 알려 방 전체의 빛깔이 함께 바뀝니다.
 */
import { CAT, Cat, type CatPose, type CatPoseName } from '@/app/about/puppet/cat';
import { Player, clamp, during, ease, lerp, rand, span, type Painter, type Pt, type Script, type Tint } from '@/app/about/puppet/painter';
import { DESK, Me } from './me';
import { SCREENS, Screens, at, blue, lavender, ochre, rose, sage } from './screens';

export type Mood = 'calm' | 'bug' | 'win' | 'music' | 'sleep';
export type Act = 'hello' | 'debug' | 'music' | 'sip' | 'doze' | 'stretch' | 'think' | 'note' | 'gaze' | 'cat';

/** 내가 앉은 자리와 크기. 조각(scripts/paint/me.py)의 한 칸이 이 세계의 몇 칸인지입니다. */
const SEAT: Pt = at(1320, 1042);
const FIG = 1.15 / 2.6;
/** 방 그림 속 자리를 내 몸의 칸으로 */
const mine = (x: number, y: number): Pt => [(x - 1320) / 1.15, (y - 1042) / 1.15];
const MUG = mine(1566, 934);
const NOTE = mine(1040, 936);
const PALE: Tint = [8.4, 8, 7.4];
const RIM: Tint = [5.6, 5.4, 9.6]; // 고양이 둘레에 어리는 창빛

/** 고양이가 딛는 윗선 */
const line = (a: Pt, b: Pt) => (x: number) => lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
const MAIN = line(at(874, 624), at(1195, 652));
const SIDE = line(at(1452, 652), at(1773, 626));
const TUBE = line(at(1795, 672), at(1960, 669));
const DOWN = () => at(0, 948)[1]; // 책상 위
const px = (x: number) => at(x, 0)[0];

/** 이쪽을 보고 앉은 고양이 */
const FRONT: Partial<CatPose> = { ...CAT.back, yaw: 0, legs: 1, ax: 4.4, ay: 0, bx: -4.4, by: 0, ex: 9, ey: 0, fx: -9, fy: 0, ta: 20, tc: -112 };

export class Desk {
  me = new Me();
  cat = new Cat();
  screens = new Screens();
  private its = new Player();
  private my = new Player();
  private t = 0;
  private queue: Act[] = ['music', 'sip', 'cat', 'debug'];
  private last: Act | null = null;
  private key = 0;
  private side: 0 | 1 = 0;
  private notes = -1;
  private sleepy = -1;
  private mugIn: 'desk' | 'hand' = 'desk';
  private flash = { at: -9, x: 0, y: 0 };
  private visiting = false;
  private onDesk = false;
  private petted = false;
  private bump = { main: 0, side: 0, tube: 0 };
  private bumpSpeed = { main: 0, side: 0, tube: 0 };
  private busyLook = 0;

  constructor(private on: { mood?: (m: Mood) => void } = {}) {
    const { cat } = this;
    cat.k = 1.02;
    cat.x = px(1010);
    cat.y = MAIN(cat.x);
    cat.s.set({ ...cat.s.v, ...FRONT } as CatPose);
    this.my.run(this.typing(4.5));
    this.its.run(this.rest(5));
    this.me.type = 1.25;
  }

  // ── 나 ──
  /** 두 손을 자판 위에 되돌리고 다시 두드립니다. */
  private settle(sec = 0.7, type = 1.25) {
    const { me } = this;
    me.over.l = me.over.r = false;
    me.to({ ...DESK }, sec);
    me.type = type;
  }
  private *typing(sec: number): Script {
    const { me } = this;
    this.settle();
    for (let left = sec; left > 0; ) {
      const now = Math.min(left, rand(1.2, 2.6));
      yield now;
      left -= now;
      if (left <= 0) break;
      const r = Math.random();
      if (r < 0.3) me.to({ ha: 5, hx: 9, lean: 1.4, nod: -0.2 }, 0.6); // 오른쪽 화면을 확인하고
      else if (r < 0.5) me.to({ ha: -6, hx: -10, lean: -1.4 }, 0.6);
      else if (r < 0.7) me.to({ nod: 1, hy: 2 }, 0.45); // 자판을 내려다봅니다
      else if (r < 0.88) {
        // 숨을 고르고 허리를 폅니다
        me.type = 0;
        me.to({ rise: 5, nod: -0.5, hunch: 3 }, 0.7);
        yield 0.9;
        me.to({ rise: 0, hunch: 0 }, 0.6);
        me.type = 1.5;
      } else {
        me.type = 2; // 신나게
        me.to({ nod: 0.4, hunch: 4, lean: 0.8 }, 0.5);
        yield 1.2;
        left -= 1.2;
        me.type = 1.25;
      }
      yield Math.min(1, left);
      left -= 1;
      me.to({ ...DESK }, 0.7);
    }
  }
  private next() {
    let name = this.queue.shift();
    if (!name) {
      const names = (['debug', 'music', 'sip', 'doze', 'stretch', 'think', 'note', 'gaze', 'cat'] as Act[]).filter((n) => n !== this.last);
      this.queue = names.sort(() => Math.random() - 0.5);
      name = this.queue.shift()!;
    }
    this.last = name;
    const act = name === 'cat' ? this.catCall() : this[name]();
    const self = this;
    return (function* (): Script {
      yield* act;
      yield* self.typing(rand(5, 9));
    })();
  }
  /** 정해 둔 장면을 바로 틉니다. 하던 일의 뒷정리부터 합니다. */
  cue(name: Act) {
    if (this.visiting) return; // 고양이가 내려와 있을 때는 끝까지 봅니다
    this.tidy();
    this.queue = [name, ...this.queue.filter((n) => n !== name)];
    this.my.run(this.next());
  }
  private tidy() {
    const { me, screens } = this;
    this.notes = this.sleepy = -1;
    screens.bugOn = screens.musicOn = screens.mash = false;
    this.mugIn = 'desk';
    me.hold = null;
    me.type = 0;
    me.over.l = me.over.r = false;
    me.chair.to({ x: 0 }, 0.6);
    this.on.mood?.('calm');
  }

  /** 등을 보인 채 손만 들어 흔듭니다. */
  private *hello(): Script {
    const { me } = this;
    me.type = 0.7;
    me.to({ ha: 6, hx: 5, lean: 2.4, nod: -0.4 }, 0.4);
    yield 0.35;
    me.to({ rex: 138, rey: -188, rx: 134, ry: -276, ra: -84 }, 0.6, 0.14);
    yield 0.55;
    for (let i = 0; i < 6; i++) {
      me.to(i % 2 ? { rx: 146, ry: -272, ra: -62, ha: 4 } : { rx: 120, ry: -278, ra: -108, ha: 8 }, 0.27);
      yield 0.26;
    }
    me.to({ ...DESK }, 0.7);
    yield 0.6;
  }

  /** 헤드폰 속 노래에 맞춰 까딱이며 두드립니다. */
  private *music(): Script {
    const { me, screens } = this;
    me.type = 0;
    me.over.r = true;
    me.to({ rex: 146, rey: -176, rx: 92, ry: -232, ra: -138, ha: 4, nod: 0.2 }, 0.65); // 한 손으로 헤드폰을 누르고
    yield 0.9;
    this.on.mood?.('music');
    screens.musicOn = true;
    this.notes = this.t;
    const beat = 0.46;
    for (let i = 0; i < 6; i++) {
      me.to({ nod: i % 2 ? 0.9 : -0.1, ha: i % 2 ? 6 : 1 }, beat * 0.8);
      yield beat;
    }
    me.over.r = false;
    this.settle(0.6, 1.5);
    for (let i = 0; i < 30; i++) {
      const a = i % 2;
      me.to({ nod: a ? 0.75 : -0.15, lean: [2.6, 0, -2.6, 0][i % 4], ha: [4, 0, -4, 0][i % 4], hunch: a ? 3 : 0 }, beat * 0.95);
      yield beat;
    }
    this.notes = -1;
    screens.musicOn = false;
    this.on.mood?.('calm');
  }

  private *sip(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ ha: 9, hx: 12, lean: 5, nod: 0.3 }, 0.5);
    yield 0.25;
    me.to({ rx: MUG[0] - 22, ry: MUG[1] + 2, rex: 154, rey: -106, ra: 2 }, 0.75);
    yield 0.8;
    this.mugIn = 'hand';
    me.hold = (p) => p.group(24, 0, -me.s.v.ra, 1, 1, () => p.sprite('me-mug', 0, 0, me.s.v.nod * 12));
    me.to({ rx: 96, ry: -168, rex: 142, rey: -112, ra: -40, lean: 1, ha: 0, hx: 0, nod: 0 }, 0.8);
    yield 0.95;
    for (let i = 0; i < 2; i++) {
      me.to({ rx: 42, ry: -218, rex: 134, rey: -168, ra: -140, nod: -0.9, hunch: 3 }, 0.7); // 한 모금
      yield 1.4;
      me.to({ rx: 98, ry: -166, rex: 146, rey: -112, ra: -36, nod: 0, hunch: 0, rise: 3 }, 0.8); // 후
      yield 1.1;
    }
    me.to({ rx: MUG[0] - 22, ry: MUG[1] + 2, rex: 154, rey: -106, ra: 2, lean: 5, ha: 8, hx: 10, rise: 0 }, 0.85);
    yield 0.9;
    this.mugIn = 'desk';
    me.hold = null;
  }

  private *stretch(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ nod: 0.6, hunch: 5 }, 0.4);
    yield 0.4;
    me.to({ lex: -124, ley: -286, lx: -58, ly: -398, la: -70, rex: 124, rey: -286, rx: 58, ry: -398, ra: -110, rise: 12, hunch: 9, nod: -1.2, back: -3 }, 1.1);
    yield 1.3;
    me.to({ lean: -7, ha: -4 }, 0.9); // 옆구리도 늘리고
    yield 0.95;
    me.to({ lean: 7, ha: 4 }, 1.1);
    yield 1.15;
    me.to({ lean: 0, ha: 0, lex: -150, ley: -190, lx: -168, ly: -262, la: -110, rex: 150, rey: -190, rx: 168, ry: -262, ra: -70 }, 0.6);
    yield 0.6;
    me.to({ ...DESK, nod: 0.5 }, 0.7);
    yield 0.65;
    for (const ha of [-13, 13, -8, 0]) {
      me.to({ ha, hx: ha * 0.7 }, 0.45); // 목을 풀고
      yield 0.42;
    }
  }

  /** 오류를 만나 머리를 감싸 쥐고, 고치고, 배포되면 두 팔을 번쩍 듭니다. */
  private *debug(): Script {
    const { me, screens, cat } = this;
    this.settle(0.4, 1.7);
    yield 1.5;
    me.type = 0;
    screens.bugOn = true;
    this.on.mood?.('bug');
    this.pop(0, -330);
    me.to({ rise: 9, hunch: 9, nod: -0.7, lx: -78, ly: -122, rx: 78, ry: -122 }, 0.24, 0.25);
    yield 1;
    me.over.l = me.over.r = true;
    me.to({ lex: -146, ley: -208, lx: -58, ly: -276, la: -40, rex: 146, rey: -208, rx: 58, ry: -276, ra: -140, nod: 1.3, hunch: 6, rise: -5 }, 0.6);
    yield 0.75;
    for (let i = 0; i < 5; i++) {
      me.to({ ha: i % 2 ? 5 : -5, hx: i % 2 ? 4 : -4 }, 0.24);
      yield 0.24;
    }
    me.over.l = me.over.r = false;
    me.to({ ...DESK, ha: 0, nod: 0.3, hy: 5, hunch: 7, lean: -3, hx: -14 }, 0.6); // 화면에 바짝 다가가
    yield 1.2;
    me.type = 1.9;
    yield 2.3;
    me.type = 0;
    screens.bugOn = false;
    me.to({ ry: -128, ra: -96 }, 0.24);
    yield 0.26;
    me.to({ ry: -92 }, 0.09);
    yield 0.34;
    screens.won = this.t;
    screens.commit();
    this.on.mood?.('win');
    if (!this.visiting) {
      cat.press(-3);
      cat.flick();
    }
    const cheer = { lex: -140, ley: -232, lx: -126, ly: -330, la: -98, rex: 140, rey: -232, rx: 126, ry: -330, ra: -82, rise: 12, hunch: 6, nod: -0.8, lean: 0, hx: 0, hy: 0, back: -2 };
    me.to(cheer, 0.36, 0.22);
    yield 0.5;
    for (let i = 0; i < 6; i++) {
      me.to(i % 2 ? { ly: -330, ry: -330, rise: 12 } : { ly: -312, ry: -312, rise: 4 }, 0.18);
      yield 0.19;
    }
    yield 0.5;
    me.to({ ...DESK }, 0.8);
    yield 1.1;
    this.on.mood?.('calm');
  }

  /** 뒤통수를 긁적이다 문득 떠올립니다. */
  private *think(): Script {
    const { me } = this;
    me.type = 0;
    me.over.l = true;
    me.to({ lex: -152, ley: -196, lx: -64, ly: -262, la: -34, ha: -7, hx: -5, nod: 0.3 }, 0.7);
    yield 0.75;
    for (let i = 0; i < 6; i++) {
      me.to({ lx: i % 2 ? -58 : -68, ly: i % 2 ? -256 : -268 }, 0.17);
      yield 0.17;
    }
    me.to({ ha: 7, nod: -0.7 }, 0.9);
    yield 1.3;
    this.pop(0, -330);
    me.over.l = false;
    me.to({ ...DESK, rise: 7, nod: -0.4 }, 0.34, 0.2);
    yield 0.5;
    this.settle(0.4, 2);
    yield 2.4;
  }

  /** 왼쪽 공책에 적습니다. */
  private *note(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ lean: -5, ha: -9, hx: -14, nod: 1.1, lex: -158, ley: -108, lx: NOTE[0] + 40, ly: NOTE[1] + 2, la: -148 }, 0.8);
    yield 0.85;
    for (let i = 0; i < 26; i++) {
      const u = (i % 9) / 8;
      me.to({ lx: NOTE[0] + 26 + u * 40, ly: NOTE[1] - 4 + Math.floor(i / 9) * 5 + (i % 2) * 3 }, 0.13);
      yield 0.13;
      if (i === 12) {
        me.to({ nod: -0.2, ha: -3 }, 0.5); // 화면을 한 번 보고
        yield 0.9;
        me.to({ nod: 1.1, ha: -9 }, 0.4);
        yield 0.3;
      }
    }
    yield 0.3;
  }

  /** 의자에 기대어 창밖을 봅니다. */
  private *gaze(): Script {
    const { me } = this;
    me.type = 0;
    me.to({ nod: -1.3, back: -5, rise: -3, hy: 6, lex: -116, ley: -88, lx: -84, ly: -54, la: 60, rex: 116, rey: -88, rx: 84, ry: -54, ra: 120 }, 1.2);
    yield 1.8;
    me.to({ ha: -6, hx: -10 }, 1.6);
    yield 2.2;
    me.to({ ha: 7, hx: 11 }, 2.2);
    yield 2.6;
    me.to({ ha: 0, hx: 0 }, 0.8);
    yield 0.4;
  }

  /** 꾸벅꾸벅 졸다 책상에 엎드립니다. 방도 함께 어두워집니다. */
  private *doze(): Script {
    const { me } = this;
    me.type = 0.4;
    for (const [nod, hy, ha] of [[1, 6, 3], [1.6, 13, -5]]) {
      me.to({ nod, hy, ha }, 1.4);
      yield 1.5;
      me.type = 0;
      me.to({ nod: -0.3, hy: 0, ha: 0, rise: 4 }, 0.25, 0.2); // 아차
      yield 0.8;
    }
    this.on.mood?.('sleep');
    me.to({ nod: 2, hy: 46, ha: -13, hx: -12, rise: -16, hunch: -4, lex: -138, ley: -108, lx: -52, ly: -112, la: -20, rex: 138, rey: -108, rx: 52, ry: -112, ra: -160 }, 1.5);
    yield 1.7;
    this.sleepy = this.t;
    for (let i = 0; i < 5; i++) {
      me.to({ rise: i % 2 ? -16 : -11 }, 1.5);
      yield 1.45;
    }
    this.sleepy = -1;
    this.pop(0, -300);
    this.on.mood?.('calm');
    me.to({ ...DESK, rise: 9, nod: -0.8, hunch: 6 }, 0.28, 0.25);
    yield 0.9;
    for (const ha of [-9, 9, 0]) {
      me.to({ ha, rise: 0, hunch: 0 }, 0.3);
      yield 0.28;
    }
  }

  /** 고양이가 내려오면 의자를 밀어 자리를 비켜 주고, 고양이가 나 대신 자판을 두드립니다. */
  private *catCall(): Script {
    const { me, screens } = this;
    this.visiting = true;
    this.petted = false;
    this.catRun(this.visit());
    while (!this.onDesk) yield 0.05;
    me.type = 0;
    me.to({ ha: -8, hx: -8, nod: 0.3 }, 0.4);
    yield 0.35;
    me.to({ lx: -140, ly: -214, lex: -146, ley: -138, la: -98, rx: 140, ry: -214, rex: 146, rey: -138, ra: -82, rise: 5, hunch: 8 }, 0.35, 0.2); // 어어
    yield 0.4;
    me.chair.to({ x: 262 }, 1.15); // 발로 밀어 옆으로 굴러갑니다
    yield 1.1;
    me.to({ ...DESK, lx: -70, ly: -70, lex: -118, ley: -96, la: 20, rx: 70, ry: -70, rex: 118, rey: -96, ra: 160, ha: -10, hx: -12, lean: -2 }, 0.7);
    while (!screens.mash) yield 0.05;
    yield 2.2;
    me.to({ nod: 0.8, hunch: 6 }, 0.2); // 웃고
    yield 0.2;
    for (let i = 0; i < 4; i++) {
      me.to({ hunch: i % 2 ? 6 : 0 }, 0.17);
      yield 0.17;
    }
    me.to({ lean: -9, ha: -9, hx: -18, nod: 0.3, lx: -196, ly: -172, lex: -168, ley: -120, la: -150 }, 0.75);
    yield 0.75;
    for (let i = 0; i < 7; i++) {
      me.to(i % 2 ? { lx: -196, ly: -174, la: -156 } : { lx: -214, ly: -166, la: -136 }, 0.46);
      this.cat.to({ ha: i % 2 ? -8 : 6, hy: i % 2 ? -4.4 : -2.6, happy: 1, eye: 0, ears: i % 2 ? 0.2 : 0.7 }, 0.42);
      yield 0.46;
    }
    this.petted = true;
    screens.mash = false;
    me.to({ ...DESK, lx: -70, ly: -70, lex: -118, ley: -96, la: 20, rx: 70, ry: -70, rex: 118, rey: -96, ra: 160, ha: -7, nod: -0.4 }, 0.7);
    while (this.onDesk) yield 0.05;
    me.chair.to({ x: 0 }, 1.2);
    yield 1;
  }

  // ── 고양이 ──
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
  private *rest(sec: number): Script {
    const { cat } = this;
    if (Math.random() < 0.6) {
      yield* this.front();
      yield sec * 0.4;
      cat.greet();
      cat.to({ ha: 9 }, 0.5); // 갸웃
      yield sec * 0.3;
      cat.to({ ha: -5 }, 0.6);
      yield sec * 0.3;
    } else {
      yield* this.pose('loaf', 0.8, 0.4);
      cat.to({ yaw: rand(-4, 8), ta: 100, tc: 20, tl: 38 }, 0.8); // 꼬리를 모니터 아래로 늘어뜨립니다
      yield sec;
    }
  }
  /** 돌아서서 이쪽을 보고 앉습니다. */
  private *front(sec = 0.6): Script {
    const { cat } = this;
    cat.to('sit', 0.3);
    yield 0.25;
    cat.to(FRONT, sec);
    yield sec;
  }
  private *turn(to: number): Script {
    const { cat } = this;
    const face = to > cat.x ? 1 : -1;
    if (cat.s.v.bk > 0.4) {
      cat.face = face;
      cat.to('stand', 0.45);
      yield 0.4;
    }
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
  /** 몸을 웅크려 엉덩이를 흔들다 뛰고, 내려앉으며 화면을 조금 흔듭니다. */
  private *hop(x: number, y: number, over = 10, lands?: keyof Desk['bump']): Script {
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
    if (lands) this.bumpSpeed[lands] += 30;
    yield 0.22;
  }
  /** 책상으로 내려와 자판 앞에 앉아 나 대신 두드립니다. */
  private *visit(): Script {
    const { cat, screens } = this;
    const [kx, ky] = at(1322, 962);
    if (cat.x > 0) yield* this.over(-1);
    yield* this.walk(px(1150), MAIN);
    cat.to({ pitch: 1.2, ha: 10, hy: -3 }, 0.4); // 아래를 내려다보고
    yield 0.6;
    this.onDesk = true;
    yield* this.hop(px(1206), DOWN(), 6);
    yield 0.8;
    yield* this.walk(kx, (x) => lerp(DOWN(), ky, clamp((x - px(1206)) / (kx - px(1206)))), 24);
    yield* this.front(0.5);
    cat.to({ pitch: 0.9, hy: 2 }, 0.3);
    screens.mash = true;
    for (let i = 0; i < 26; i++) {
      const tap = i % 2 ? { ay: 1.5, by: -7 } : { ay: -7, by: 1.5 }; // 두 앞발로 톡톡톡
      cat.to({ ...tap, ha: i % 8 < 4 ? 5 : -5 }, 0.13);
      cat.press(0.5);
      for (let j = 0; j < 2; j++) {
        screens.type();
        yield 0.065;
      }
      if (i === 13) {
        cat.to({ ...FRONT, pitch: -0.5, ha: 8 }, 0.35); // 어때, 하고 이쪽을 봅니다
        yield 0.8;
        cat.greet();
        yield 0.7;
      }
    }
    cat.to({ ...FRONT, pitch: 0 }, 0.4);
    while (!this.petted) {
      if (Math.random() < 0.3) screens.type();
      yield 0.08;
    }
    cat.to({ happy: 0, eye: 1, ears: 0, ha: 0, hy: 0 }, 0.3);
    yield 0.5;
    yield* this.walk(px(1206), (x) => lerp(DOWN(), ky, clamp((x - px(1206)) / (kx - px(1206)))), 34);
    yield* this.hop(px(1120), MAIN(px(1120)), 9, 'main');
    this.onDesk = false;
    this.visiting = false;
    yield* this.walk(px(1000), MAIN, 22);
    yield* this.rest(4);
  }
  /** 내 머리 위로 훌쩍 건너뛰어 맞은편 모니터로 갑니다. */
  private *over(side: 1 | -1): Script {
    const { cat, me } = this;
    if (side > 0) yield* this.walk(px(1166), MAIN);
    else yield* this.walk(px(1482), SIDE);
    cat.to({ pitch: -1, ha: -6 }, 0.4);
    yield 0.6;
    const x = px(side > 0 ? 1520 : 1130);
    const jump = this.hop(x, (side > 0 ? SIDE : MAIN)(x), 17, side > 0 ? 'side' : 'main');
    // 웅크렸다 뛰는 순간 나도 움찔합니다.
    let wait = 0;
    for (const sec of jump) {
      yield sec;
      if (++wait === 5 && this.busyLook <= 0) me.to({ hunch: 7, nod: 0.5, hy: 3 }, 0.16, 0.1);
    }
    if (this.busyLook <= 0) me.to({ hunch: 0, nod: 0, hy: 0 }, 0.7);
  }
  private nextCat() {
    const { cat } = this;
    const self = this;
    const left = cat.x < 0;
    const home = left ? px(rand(930, 1060)) : px(rand(1570, 1700));
    const along = left ? MAIN : SIDE;
    const all: (() => Script)[] = [
      function* () { // 건너편 모니터로 뛰어갑니다
        yield* self.over(left ? 1 : -1);
        yield* self.walk(px(left ? rand(1580, 1680) : rand(950, 1050)), left ? SIDE : MAIN);
      },
      function* () { // 앞발을 핥아 얼굴을 닦습니다
        yield* self.walk(home, along);
        yield* self.pose('sit', 0.75, 0.8);
        cat.to({ ax: 15, ay: -20, bx: 8, ha: 9, pitch: 1.2, eye: 0, happy: 1, yaw: 20 }, 0.5);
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
        cat.to({ happy: 0, eye: 1 }, 0.3);
      },
      function* () { // 창밖을 내다봅니다
        yield* self.walk(home, along);
        yield* self.pose('back', 0.8, 1.4);
        cat.to({ yaw: 180, ha: -5 }, 0.6);
        yield 2.2;
        cat.to({ ha: 6 }, 0.8);
        cat.flick();
        yield 1.8;
        cat.to({ yaw: 24, ha: 0 }, 0.6); // 어깨 너머로 이쪽을 돌아봅니다
        yield 1.6;
      },
      function* () { // 낮잠
        yield* self.walk(home, along);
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
      function* () { // 브라운관 위로 옮겨 가 달리는 공룡을 내려다봅니다
        if (left) {
          yield* self.over(1);
        }
        yield* self.walk(px(1740), SIDE);
        yield* self.hop(px(1874), TUBE(px(1874)), 8, 'tube');
        yield* self.pose('loaf', 0.8, 0.6);
        cat.to({ ta: 104, tc: 14, tl: 40, yaw: 8 }, 0.8);
        yield 2.5;
        self.screens.jump();
        cat.flick();
        yield 3.5;
        yield* self.hop(px(1700), SIDE(px(1700)), 8, 'side');
        yield* self.walk(px(1620), SIDE, 20);
      },
    ];
    const n = this.order.shift() ?? 0;
    this.order.push(n);
    return (function* (): Script {
      yield* all[n]();
      yield* self.rest(rand(5, 8));
    })();
  }
  private order = [1, 0, 3, 4, 2];

  private pop(x: number, y: number) {
    this.flash = { at: this.t, x, y };
  }
  /** 마우스가 움직이면 고양이가 눈으로 좇습니다. (x, y)는 그림 속 자리입니다. */
  watch(x: number, y: number) {
    const { cat } = this;
    if (this.visiting || cat.flying || cat.pace || cat.s.v.eye < 0.6 || cat.lick > 0.5 || cat.s.v.bk > 0.4) return;
    cat.prey = [x, y];
    this.seen = 1.4;
  }
  private seen = 0;

  step(dt: number) {
    this.t += dt;
    const { me, cat, screens } = this;
    if (this.seen > 0 && (this.seen -= dt) <= 0) cat.prey = null;
    this.my.step(dt);
    this.its.step(dt);
    if (!this.my.busy) this.my.run(this.next());
    if (!this.its.busy) this.catRun(this.nextCat());
    if (me.type > 0 && !this.onDesk) {
      this.key += dt * me.type * 6.5;
      if (this.key > 1) {
        this.key = Math.random() < 0.06 ? -2.4 : -rand(0, 0.5); // 가끔 생각하느라 멈칫합니다
        this.side = Math.random() < 0.7 ? ((1 - this.side) as 0 | 1) : this.side;
        me.press(this.side);
        if (!screens.bugOn || Math.random() < 0.5) screens.type();
      }
    }
    screens.dim += ((this.sleepy > 0 ? 1 : 0) - screens.dim) * (1 - Math.exp(-dt * 1.6));
    for (const k of ['main', 'side', 'tube'] as const) {
      this.bumpSpeed[k] += (-this.bump[k] * 240 - this.bumpSpeed[k] * 11) * dt;
      this.bump[k] += this.bumpSpeed[k] * dt;
    }
    screens.step(dt);
    me.step(dt);
    cat.step(dt);
  }

  // ── 그리기 ──
  draw(p: Painter) {
    const { me, cat, screens, t, bump } = this;
    for (const name of ['tall', 'low', 'main', 'side', 'tube'] as const) {
      const b = name === 'main' || name === 'side' || name === 'tube' ? bump[name] : 0;
      p.group(0, b * 0.8, 0, 1, 1, () => screens.draw(p, name));
    }
    this.confetti(p, t - screens.won);
    if (this.mugIn === 'desk') p.group(...SEAT, 0, FIG, FIG, () => {
      p.sprite('me-mug', ...MUG);
      this.steam(p, MUG[0] - 2, MUG[1] - 24);
    });
    if (!this.onDesk) cat.draw(p);
    else {
      p.sprite('soft', cat.x, cat.y + 0.5, 0, 0.42, 0.12, { alpha: 0.75 * +!cat.flying });
      cat.draw(p);
    }
    p.group(SEAT[0] + me.chair.v.x * FIG, SEAT[1], 0, FIG, FIG, () => {
      me.draw(p);
      if (this.sleepy > 0) this.zzz(p, 78, -210, t - this.sleepy);
      if (this.notes > 0) this.tune(p, t - this.notes);
      this.spark(p, this.flash.x, this.flash.y, (t - this.flash.at) / 0.6);
    });
  }
  private steam(p: Painter, x: number, y: number) {
    for (let i = 0; i < 2; i++) {
      const u = (this.t / 3.6 + i / 2) % 1;
      const pts = Array.from({ length: 7 }, (_, j): Pt => [x + i * 8 - 4 + Math.sin(j * 0.9 + this.t * 1.5 + i * 2) * (1 + j * 0.6), y - u * 20 - j * 5]);
      p.ink(pts, 1.7, { alpha: during(u, 0, 1, 0.4) * 0.42, tint: PALE });
    }
  }
  private spark(p: Painter, x: number, y: number, u: number) {
    if (u < 0 || u > 1) return;
    for (let i = 0; i < 5; i++) {
      const a = ((-90 + (i - 2) * 31) * Math.PI) / 180;
      const [r0, r1] = [lerp(16, 34, ease(u)), lerp(24, 54, ease(u * 1.4))];
      p.ink([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], 2.4, { alpha: 1 - u ** 2, taper: 0.25, tint: PALE });
    }
  }
  private zzz(p: Painter, x: number, y: number, s: number) {
    for (let i = 0; i < 3; i++) {
      const u = (s / 3.6 + i / 3) % 1;
      if (s < i * 1.2) continue;
      const [cx, cy, k] = [x + u * 34 + Math.sin(u * 7) * 5, y - u * 62, 5 + u * 8];
      p.ink([[cx - k, cy - k], [cx + k, cy - k], [cx - k, cy + k], [cx + k, cy + k]], 2.2, { alpha: during(u, 0, 1, 0.3), taper: 0.08, tint: PALE });
    }
  }
  private confetti(p: Painter, s: number) {
    if (s < 0 || s > 3.6) return;
    for (let i = 0; i < 34; i++) {
      const [a, v] = [-Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 2.3, 170 + ((i * 47) % 100)];
      const drag = (1 - Math.exp(-s * 1.7)) / 1.7;
      const x = Math.cos(a) * v * drag * 1.4 + Math.sin(s * 3 + i) * 5;
      const y = -190 + Math.sin(a) * v * drag * 0.9 + 26 * s * s;
      const turn = s * 6 + i;
      const [dx, dy] = [Math.cos(turn) * 2.6, Math.sin(turn) * 2.6];
      p.ribbon('paper', [[x - dx, y - dy], [x + dx, y + dy]], 1.7 * clamp(s * 8) * (0.4 + 0.6 * Math.abs(Math.cos(s * 7 + i))), { tint: [rose, ochre, sage, blue, lavender][i % 5], alpha: 1 - ease((s - 2.6) / 1) });
    }
  }
  private tune(p: Painter, t: number) {
    for (let i = 0; i < 4; i++) {
      const u = (t / 3 + i / 4) % 1;
      const s = i % 2 ? 1 : -1;
      const alpha = during(u, 0, 1, 0.25) * span(t, 0, 0.6);
      p.sprite('note', s * (94 + u * 40 + Math.sin(u * 8 + i * 2) * 8), -290 - u * 66, Math.sin(u * 6 + i) * 14, 0.95, 0.95, { alpha, tint: [lavender, rose, ochre, blue][i] });
    }
  }
}
