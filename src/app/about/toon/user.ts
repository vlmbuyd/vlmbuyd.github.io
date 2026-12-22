/**
 * 사용자와 마주 앉은 자리. 한 화면의 두 칸이 이어집니다.
 * - beside: 휴대폰을 들고 헤매는 사람과, 적던 것을 멈추고 지켜보는 나.
 * - reach: 그 휴대폰 화면. 예쁘지만 단추가 손에 닿지 않습니다. 단추를 엄지 곁으로 옮기면 눌리고, 옆 칸의 얼굴이 환해집니다.
 */
import { PAPER, PENCILS } from '@ds/tokens';
import { Cat } from '../puppet/cat';
import { DEG, clamp, ease, lerp, span, type Painter, type Pt, type Script, type Tint } from '../puppet/painter';
import { type Pose } from '../puppet/person';
import { BENCH, LIGHT, OUTFIT, Scene, burst, doodle, friend, pop, wave } from '../puppet/scenes';
import { BLACK, LAMP, alpha, bit, glow, mix, rider, seed } from './set';

type Ctx = CanvasRenderingContext2D;
/** 옆 칸에서 단추가 눌렸는지. 두 칸이 이 값 하나로 이어집니다. */
const pressed = { yet: false };

const [USER, ME, TOP] = [112, 338, -84]; // 두 사람의 자리와 탁자 윗면
const LOOK: Partial<Pose> = { ...BENCH, tilt: 10, mx: 50, my: -104, ma: -28, nx: 57, ny: -96, na: -6, head: 11, up: 0, eye: 1 };
const NOTE: Partial<Pose> = { ...BENCH, tilt: 15, mx: 66, my: -80, ma: 16, nx: 84, ny: -79, na: 4, head: 13, up: 0, eye: 1 };

export class Beside extends Scene {
  private user = this.add(friend('head-curl', 'lav', { legs: 'slacks' }), USER, 1.16, LOOK);
  private me = this.add(OUTFIT.beside, ME, 1.18, NOTE, -1);
  private lost = -9; // 헤매기 시작한 때
  private glad = -9; // 환해진 때
  constructor() {
    super();
    pressed.yet = false;
    this.user.hold = (p) => p.sprite('mini-phone', 7, -9, 12, 1.5, 2.1);
    this.me.hold = (p) => p.sprite('pencil', 9, 4, 28, 1);
    this.cat = new Cat();
    [this.cat.x, this.cat.k, this.cat.face, this.cat.turned] = [222, 0.78, -1, -1];
    this.play(this.fumbles(), this.watches(), this.waits());
  }
  /** 옆 칸 없이 이 칸만 흐를 때(멈춘 그림)에도 끝까지 이어지게 합니다. */
  private *waits(): Script {
    while (!pressed.yet && this.t < 20) yield 0.1;
    yield 0.35;
    this.glad = this.t;
  }
  private *fumbles(): Script {
    const { user } = this;
    user.to({ ...LOOK, smile: 0.4 }, 0.1);
    yield 1.5;
    this.lost = this.t;
    for (let i = 0; this.glad < 0; i++) {
      // 눌러 보고, 들여다보고, 고개를 갸웃합니다.
      if (i % 3 === 0) {
        for (let j = 0; j < 5 && this.glad < 0; j++) {
          user.to({ ...LOOK, smile: 0, brow: 0.6, mx: 50 + (j % 2) * 3, my: -104 - (j % 2) * 3, ma: -28 - (j % 2) * 7 }, 0.14);
          yield 0.17;
        }
      } else if (i % 3 === 1) user.to({ ...LOOK, smile: 0, brow: 0.7, tilt: 17, head: 20, mx: 44, my: -108, nx: 52, ny: -100 }, 0.5);
      else user.to({ ...LOOK, smile: 0, brow: 0.7, tilt: 3, head: -7, mx: 60, my: -112, nx: 66, ny: -104 }, 0.55);
      for (let s = 0; s < 1 && this.glad < 0; s += 0.1) yield 0.1;
    }
    user.to({ ...LOOK, smile: 1, brow: -0.5, tilt: 4, head: 0, my: -108 }, 0.25, 0.25);
    yield 0.5;
    user.farHand = 'hand-open';
    user.to({ up: 1, gx: 1, gy: 0, head: -8, nx: 40, ny: -150, na: -80 }, 0.3, 0.25);
    for (let j = 0; j < 2; j++) {
      for (let q = 0; q < 1; q += 0.12) {
        user.hop = Math.sin(q * Math.PI) * 9;
        yield 0.03;
      }
      user.hop = 0;
      yield 0.1;
    }
    yield 0.9;
    user.farHand = 'hand-type';
    user.to({ ...LOOK, smile: 1, up: 1, gx: 1, gy: 0, head: 0, tilt: 6 }, 0.6);
    for (let i = 0; ; i++) {
      yield 1.5;
      user.to({ up: i % 2, head: i % 2 ? 0 : 10 }, 0.6);
    }
  }
  private *watches(): Script {
    const { me } = this;
    for (let i = 0; this.lost < 0 || this.t - this.lost < 0.9; i++) {
      doodle(me, 66, -80, 9, i);
      yield 0.13;
    }
    // 적던 손을 멈추고 고개를 듭니다. 그러고는 몸을 기울여 같은 화면을 들여다봅니다.
    me.to({ ...NOTE, up: 1, gx: 1, gy: 0, head: 0, tilt: 11, brow: 0.3 }, 0.45, 0.15);
    yield 1.1;
    while (this.glad < 0) {
      me.to({ ...NOTE, up: 1, gx: 1, gy: -0.1, tilt: 24, head: 4 + wave(this.t, 3.4) * 4, brow: 0.4, mx: 72, my: -84, nx: 88, ny: -82 }, 0.7);
      yield 0.4;
    }
    yield 0.4;
    me.to({ ...NOTE, up: 1, gx: 1, gy: 0, head: -3, tilt: 8, smile: 1, brow: -0.3 }, 0.4, 0.2);
    yield 1.9;
    for (let i = 0; ; i++) {
      if (i % 40 < 24) {
        me.to({ up: 0, head: 12, smile: 0.8, tilt: 15 }, 0.5);
        doodle(me, 66, -80, 9, i);
      } else me.to({ up: 1, gx: 1, gy: 0, head: 0, smile: 1, tilt: 10 }, 0.5);
      yield 0.13;
    }
  }
  light(c: Ctx) {
    glow(c, 200, -250, 250, LAMP, 0.3 + 0.3 * span(this.t - this.glad, 0, 1) * +(this.glad > 0));
  }
  /** 두 사람 사이의 작은 탁자. 찻잔과, 내가 적던 공책이 놓여 있습니다. */
  private desk(p: Painter) {
    const [a, b] = [166, 290];
    const wood: Tint = [0.72, 0.5, 0.38];
    for (const x of [a + 14, b - 14]) {
      const leg: Pt[] = [[x, TOP + 6], [x + 0.6, TOP / 2], [x, -1]];
      p.ribbon('edge', leg, 3, { grow: 1.2 });
      p.ribbon('paper', leg, 3, { tint: wood });
    }
    const top: Pt[] = [[a, TOP], [b, TOP], [b - 1, TOP + 9], [a + 1, TOP + 9]];
    p.flat(top, wood);
    p.ribbon('line', [...top, top[0]], 1.5);
    const cup: Pt[] = [[182, TOP - 17], [201, TOP - 17], [198, TOP - 0.5], [185, TOP - 0.5]];
    p.flat(cup, [0.98, 0.95, 0.88]);
    p.ribbon('line', [...cup, cup[0]], 1.2);
    p.ribbon('line', [[182, TOP - 14], [176, TOP - 13], [177, TOP - 6], [184, TOP - 5]], 1.2);
    for (let i = 0; i < 2; i++) {
      const y = TOP - 24 - i * 3;
      p.ribbon('line', Array.from({ length: 8 }, (_, j): Pt => [187 + i * 8 + Math.sin(this.t * 1.6 + j * 0.7 + i) * 2.4, y - j * 2.6]), 0.8, { alpha: 0.34, tint: [7, 7, 7] });
    }
    const book: Pt[] = [[226, TOP - 5], [252, TOP - 2.5], [279, TOP - 5], [279, TOP - 0.5], [226, TOP - 0.5]];
    p.flat(book, [0.98, 0.96, 0.9]);
    p.ribbon('line', [...book, book[0]], 1.1);
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.cat!.draw(p);
    for (const x of [USER, ME]) this.put(p, 'stool', x, -38.5, 0, 1, 1, 0.64);
    this.user.draw(p);
    this.desk(p);
    this.me.draw(p);
    const s = t - this.lost;
    if (this.lost > 0) this.put(p, 'bubble-ask', USER + 42, -226 + wave(t, 1.6) * 2, 4, pop(s, 0.5, 0.35) * (this.glad > 0 ? 1 - span(t - this.glad, 0, 0.2) : 1) * 1.2);
    burst(p, USER + 8, -232, (t - this.glad) / 0.8, 6, 16, LIGHT);
  }
}

// ── 휴대폰 화면 ──
const HOME: Pt = [5, 14]; // 엄지가 닿는 자리
const FAR: Pt = [22, -69]; // 단추가 처음 놓인 자리
const ROOT: Pt = [-39, 51]; // 엄지가 손에 붙은 자리
const FLOWERS: [number, number, number][] = [[-14, -44, 1], [3, -55, 1.16], [18, -40, 0.9]];

export class Reach extends Scene {
  private at: Pt = [...FAR];
  private moved = -9; // 마지막으로 끌어 준 때
  private go = false;
  private there = -9;
  private hit = -9;
  private thumb = { deg: 12, k: 0.86, down: 0 };
  /** 단추가 엄지에 가까워진 정도 */
  private get near() {
    return 1 - clamp(Math.hypot(this.at[0] - HOME[0], this.at[1] - HOME[1]) / 84);
  }
  /** 문지르다 뗀 것은 누른 것으로 치지 않습니다(engine.ts). */
  tap = () => {
    this.go = true;
  };
  rub = (x: number, y: number, dx: number, dy: number, held: boolean) => {
    if (!held || this.go || Math.hypot(x - dx - this.at[0], y - dy - this.at[1]) > 24) return false;
    this.at = [clamp(this.at[0] + dx, -24, 24), clamp(this.at[1] + dy, -70, 50)];
    this.moved = this.t;
    if (this.near > 0.8) this.go = true;
    return true;
  };
  target = () => (this.go || this.moved > 0 || this.t < 1.5 ? null : { x: FAR[0], y: FAR[1], r: 16, path: [FAR, [24, -40], [18, -10], HOME] as Pt[] });
  protected tick(dt: number) {
    const { t, thumb } = this;
    if (!this.go && (t > 7.4 || (this.moved > 0 && t - this.moved > 1.6)) && (this.moved < 0 || t - this.moved > 1.6)) this.go = true;
    if (this.go && this.hit < 0) {
      const f = 1 - Math.exp(-dt * 6.5);
      this.at = [lerp(this.at[0], HOME[0], f), lerp(this.at[1], HOME[1], f)];
      if (this.there < 0 && Math.hypot(this.at[0] - HOME[0], this.at[1] - HOME[1]) < 2) this.there = t;
      if (this.there > 0 && t - this.there > 0.42) {
        this.hit = t;
        pressed.yet = true;
      }
    }
    // 엄지는 단추 쪽으로 힘껏 뻗어 보지만, 짧아서 닿지 않습니다.
    const aim = Math.atan2(this.at[0] - ROOT[0], ROOT[1] - this.at[1]) / DEG;
    const want = this.there > 0 ? { deg: aim, k: 0.93, down: t - this.there > 0.24 && (this.hit < 0 || t - this.hit < 0.2) ? 1 : 0 } : { deg: lerp(14, aim, 0.5 + 0.5 * Math.sin(t * 2.3)), k: 0.92 + 0.16 * Math.max(0, Math.sin(t * 2.3)), down: 0 };
    if (this.hit > 0 && t - this.hit > 0.5) [want.deg, want.k] = [6, 0.86];
    const g = 1 - Math.exp(-dt * 11);
    for (const q of ['deg', 'k', 'down'] as const) thumb[q] += (want[q] - thumb[q]) * g;
  }
  private flower(c: Ctx, x: number, y: number, k: number, i: number) {
    const lean = wave(this.t, 3.6, i * 0.3) * 2.6;
    c.strokeStyle = mix(PENCILS.sage, BLACK, 0.3);
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(1 + i * 1.5 - 1.5, -14);
    c.quadraticCurveTo(x * 0.6, (y - 14) / 2, x + lean, y);
    c.stroke();
    rider(c, `bloom-${i as 0 | 1 | 2}`, x + lean, y, k * 1.04, lean * 3);
  }
  /** 예쁘게 꾸민 화면 */
  private page(c: Ctx) {
    c.fillStyle = alpha(PENCILS.rose, 0.32);
    c.fillRect(-34, -82, 68, 78);
    c.fillStyle = alpha(PENCILS.ochre, 0.3);
    c.beginPath();
    c.arc(-14, -58, 21, 0, Math.PI * 2);
    c.fill();
    FLOWERS.forEach(([x, y, k], i) => this.flower(c, x, y, k, i));
    rider(c, 'pot', 0, -4, 1);
    for (let i = 0; i < 6; i++) bit(c, i % 2 ? 'star-0' : 'star-2', -26 + seed(i, 2) * 52, -74 + seed(i, 3) * 48, 0.55 + 0.25 * Math.sin(this.t * 2.6 + i * 2), i * 30, 0.9);
    c.strokeStyle = alpha(BLACK, 0.4);
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-33, -3.4);
    c.lineTo(33, -3);
    c.stroke();
    c.lineCap = 'round';
    c.lineWidth = 2.4;
    c.strokeStyle = alpha(BLACK, 0.3);
    for (const [y, w] of [[36, 44], [43, 36], [50, 22]]) {
      c.beginPath();
      c.moveTo(-8, y);
      c.lineTo(-8 + w * 0.8, y + 0.6);
      c.stroke();
    }
  }
  private button(c: Ctx) {
    const s = this.t - this.hit;
    const k = lerp(0.62, 1.3, ease(this.near)) * (1 - 0.14 * this.thumb.down) * (this.there > 0 || this.go ? 1 : 1 + 0.05 * wave(this.t, 1.3));
    rider(c, this.hit > 0 ? 'btn-on' : 'btn', ...this.at, k);
    if (this.hit > 0 && s < 0.7) {
      c.strokeStyle = alpha(PENCILS.sage, 1 - s / 0.7);
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(...HOME, 14 + ease(s / 0.7) * 34, 0, Math.PI * 2);
      c.stroke();
    }
  }
  /** 눌리면 화면 가득 웃는 얼굴이 뜹니다. */
  private smile(c: Ctx) {
    const s = this.t - this.hit;
    if (this.hit < 0 || s < 0.25) return;
    const u = ease((s - 0.25) / 0.5);
    c.save();
    c.beginPath();
    c.arc(...HOME, u * 120, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = mix(PENCILS.sage, PAPER, 0.25);
    c.fillRect(-36, -84, 72, 150);
    c.restore();
    const k = pop(s, 0.5, 0.5);
    if (k < 0.02) return;
    rider(c, 'smile', 1, -22 + wave(this.t, 2.6) * 1.2, k, wave(this.t, 3.2) * 2.4);
    for (let i = 0; i < 8; i++) {
      const [a, r] = [(i / 8) * Math.PI * 2 + 0.3, lerp(26, 37, ease((s - 0.6) / 0.5))];
      bit(c, i % 2 ? 'star-0' : 'star-1', 1 + Math.cos(a) * r * 0.84, -22 + Math.sin(a) * r, 0.7 * pop(s, 0.6 + i * 0.03, 0.4), i * 40 + this.t * 12);
    }
  }
  light(c: Ctx) {
    glow(c, 0, -20, 130, LAMP, 0.5);
    c.save();
    c.translate(0, wave(this.t, 3.4) * 1.2);
    rider(c, 'held', 0, 0, 1);
    c.save();
    c.beginPath();
    c.rect(-32, -79, 64, 138);
    c.clip();
    this.page(c);
    this.smile(c);
    // 엄지가 닿는 넓이. 단추를 옮겨 놓을 자리가 점선으로 비칩니다.
    if (this.there < 0) {
      c.strokeStyle = alpha(BLACK, 0.5 * span(this.t, 0.8, 1.6));
      c.lineWidth = 1.3;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.ellipse(...HOME, 16.5, 11.5, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
    }
    if (this.hit < 0 || this.t - this.hit < 0.5) this.button(c);
    c.restore();
    const { deg, k, down } = this.thumb;
    c.save();
    c.translate(ROOT[0], ROOT[1]);
    c.rotate(deg * DEG);
    c.scale(1, k * (1 - down * 0.04)); // 굵기는 그대로 두고 길이만 늘입니다
    rider(c, 'thumb', 0, 0, 1);
    c.restore();
    rider(c, 'heel', 0, 0, 1);
    c.restore();
  }
  protected paint() {}
}
