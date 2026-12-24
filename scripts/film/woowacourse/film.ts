/**
 * 우테코 일기의 영상. 장면(scenes.ts)을 하나의 시간 위에 잇고, 카메라와 장면 사이의 이음새를 그립니다.
 * scripts/film/render.mjs 가 이 파일을 브라우저에 넣고 한 장씩 그리게 해 영상 파일로 묶습니다. 사이트에는 싣지 않습니다.
 */
import { INK, PAPER } from '@ds/tokens';
import { loadImage } from '@/lib/loadImage';
import { loadPlanets } from './planet';
import { Painter, clamp, ease, lerp } from '@/app/about/puppet/painter';
import type { Scene } from '@/app/about/puppet/scenes';
import { SET, alpha, deep, grain, lit, loadBits, loadFans, loadRide, seed, type Duo, type Light, type SetName } from '@/app/about/toon/set';
import type { Take } from './kit';
import { SHOTS, WORDS } from './scenes';

/** 화면 한가운데 (x, y), 화면 너비에 담기는 칸 w, 기울기 deg, 배경만 따로 당기는 배율 back(말문이 막힐 때의 줌 왜곡) */
export type Cam = { x: number; y: number; w: number; deg?: number; back?: number };
/** 카메라 바로 앞을 스치는 흐린 물건. par 가 클수록 카메라에 가깝습니다. */
export type Front = { x: number; y: number; w: number; h: number; par: number; draw: (c: CanvasRenderingContext2D) => void; dx?: (t: number) => number };
export type Join = { kind: 'cut' | 'iris' | 'whip' | 'fall' | 'through' | 'bloom' | 'fade'; secs: number; color?: string; from?: readonly [number, number]; to?: readonly [number, number]; way?: readonly [number, number] };
export type Shot = {
  name: string;
  secs: number;
  make: () => Scene;
  cam: (t: number, s: Scene) => Cam;
  set?: SetName;
  sky: Duo | ((s: Scene) => Duo);
  light?: Light;
  /** 앞 장면에서 넘어오는 방식. 두 장면이 secs 만큼 겹칩니다. */
  join?: Join;
  dust?: number;
  front?: Front[];
  /** 이 장면의 자막. 글은 page-copy.json 에 있고 여기에는 나오고 들어가는 때(장면이 시작한 뒤의 초)만 적습니다. */
  say?: [from: number, to: number][];
  /** 넘겨 볼 때 멈추는 자리의 이름. 없으면 앞 장면에 이어집니다. */
  when?: string;
};


export const W = 1920;
export const H = 1080;
/** 기울인 화면의 귀퉁이가 비지 않게 넉넉히 그리는 너비 */
const MAX = 2500;
type Live = { shot: Shot; at: number; scene: Scene; set: HTMLCanvasElement | null; far: HTMLCanvasElement | null; front: HTMLCanvasElement[]; cv: HTMLCanvasElement; view: HTMLCanvasElement; c: CanvasRenderingContext2D; dice: () => number };
/** 장면마다 따로 굴리는 주사위. 어디서부터 그려도 늘 같은 영상이 나옵니다. */
const dice = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const starts: number[] = [];
let end = 0;
for (const s of SHOTS) {
  const at = Math.max(0, end - (s.join?.secs ?? 0));
  starts.push(at);
  end = at + s.secs;
}
export const LENGTH = end;

const canvas = (w = W, h = H) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const paper = canvas();
const out = canvas();
const o = out.getContext('2d')!;
const spare = canvas();
let painter: Painter;
let live: Live[] = [];
let clock = 0;

async function open() {
  painter = (await Painter.open(paper))!;
  await Promise.all([loadBits(), loadFans(), loadRide(), loadPlanets(), document.fonts.load(`40px ${getComputedStyle(document.body).getPropertyValue('--font-hand')}`, WORDS)]);
}
const sky = (s: Shot, scene: Scene) => (typeof s.sky === 'function' ? s.sky(scene) : s.sky);
async function raise(i: number): Promise<Live> {
  const shot = SHOTS[i];
  const roll = dice(i * 977 + 5);
  Math.random = roll;
  const scene = Object.assign(shot.make(), { bare: true });
  let set: HTMLCanvasElement | null = null;
  if (shot.set) {
    const im = await loadImage(`/about/toon/set-${shot.set}.webp`);
    set = canvas(im.width, im.height);
    const c = set.getContext('2d')!;
    c.drawImage(im, 0, 0);
    c.globalCompositeOperation = 'lighten';
    c.fillStyle = deep(sky(shot, scene), 0.3);
    c.fillRect(0, 0, im.width, im.height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(im, 0, 0);
  }
  // 가까이 찍을 때 뒤로 물러나 흐려지는 배경과, 카메라 앞을 스치는 흐린 전경은 미리 만들어 둡니다.
  const blurred = (im: HTMLCanvasElement, px: number) => {
    const one = canvas(im.width, im.height);
    const q = one.getContext('2d')!;
    q.filter = `blur(${px}px)`;
    q.drawImage(im, 0, 0);
    return one;
  };
  const far = set && blurred(set, 7);
  if (far && set) {
    // 흐려지며 비친 가장자리를 메웁니다.
    const q = far.getContext('2d')!;
    q.globalCompositeOperation = 'destination-over';
    q.drawImage(set, 0, 0);
  }
  const front = (shot.front ?? []).map((f) => {
    const one = canvas(Math.round(f.w * 3) + 80, Math.round(f.h * 3) + 80);
    const q = one.getContext('2d')!;
    q.translate(40, 40);
    q.scale(3, 3);
    f.draw(q);
    return blurred(one, 11);
  });
  const cv = canvas(MAX, Math.round((MAX * H) / W));
  return { shot, at: starts[i], scene, set, far, front, view: canvas(), cv, c: cv.getContext('2d')!, dice: roll };
}

/** 장면 한 장. 카메라의 세로 가운데가 (x, y)이고 w 칸이 화면 너비에 담깁니다. */
function render(l: Live) {
  const { shot, scene: s, c } = l;
  const t = clock - l.at;
  const cam = shot.cam(t, s);
  // 손으로 든 듯 아주 느리게 흔들리는 카메라
  const loose = Math.min(1, cam.w / 480);
  const [x0, y0] = [cam.x + (Math.sin(t * 0.47 + l.at) * 1.6 + Math.sin(t * 0.21) * 1.8) * loose, cam.y + Math.sin(t * 0.39 + 2) * 1.3 * loose];
  const { jolt = 0, kick = 0 } = s as Partial<Take>;
  const deg = (cam.deg ?? 0) + Math.sin(t * 0.33 + l.at * 2) * 0.35 + Math.sin(t * 43) * jolt * 0.06;
  const turn = (deg * Math.PI) / 180;
  const more = Math.cos(turn) + (W / H) * Math.abs(Math.sin(turn)) + 0.004;
  const [RW, RH] = [Math.min(MAX, Math.ceil(W * more)), Math.min(l.cv.height, Math.ceil(H * more))];
  const k = W / (cam.w * (1 - kick));
  const [x, y] = [RW / 2 - (x0 + Math.sin(t * 71) * jolt) * k, RH / 2 - (y0 + Math.sin(t * 57 + 1) * jolt * 1.4) * k];
  const tone = sky(shot, s);
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, RH);
  g.addColorStop(0, tone[0]);
  g.addColorStop(1, tone[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, RW, RH);
  const world = () => c.setTransform(k, 0, 0, k, x, y);
  world();
  s.under?.(c);
  if (l.set) {
    c.imageSmoothingQuality = 'high';
    const z = cam.back ?? 1;
    if (z !== 1) (c.translate(x0, y0), c.scale(z, z), c.translate(-x0, -y0));
    const soft = clamp((470 - cam.w) / 190);
    for (const n of [-1, 0, 1]) {
      const from = SET.x + n * SET.w;
      if (x + (from + SET.w) * k < 0 || x + from * k > RW) continue;
      c.save();
      if (n) (c.translate((n < 0 ? SET.x : SET.x + SET.w) * 2, 0), c.scale(-1, 1));
      if (soft < 1) c.drawImage(l.set, SET.x, SET.y, SET.w, SET.h);
      c.globalAlpha = soft;
      if (soft > 0) c.drawImage(l.far!, SET.x, SET.y, SET.w, SET.h);
      c.restore();
    }
    // 무대 그림이 모자란 발밑은 맨 아랫줄을 늘여 잇습니다.
    for (const n of [-1, 0, 1]) c.drawImage(l.set, 0, l.set.height - 14, l.set.width, 4, SET.x + n * SET.w, SET.y + SET.h - 5, SET.w, 140);
    world();
  }
  s.light?.(c);
  painter.begin({ x, y, k }, { w: RW, h: RH, ratio: 1 });
  painter.lit = lit(tone, shot.light);
  s.draw(painter, 0);
  painter.end(Math.min(1.3, k / 2));
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(paper, 0, paper.height - RH, RW, RH, 0, 0, RW, RH);
  world();
  grain(c, { x: -x / k - 20, y: -y / k - 20, w: RW / k + 40, h: RH / k + 40 }, 0.06);
  s.over?.(c);
  // 빛 속을 떠다니는 먼지. 가까운 것은 크고 흐립니다.
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < (shot.dust ?? 26); i++) {
    const z = 0.4 + seed(i, 21) ** 3 * 2.6;
    const px = (((seed(i, 22) * W * 1.2 + t * (8 + z * 10) - x0 * k * 0.3 * z) % (W * 1.2)) + W * 1.2) % (W * 1.2) - W * 0.1;
    const py = (((seed(i, 23) * H * 1.2 - t * (5 + z * 7) + Math.sin(t * 0.6 + i) * 14) % (H * 1.2)) + H * 1.2) % (H * 1.2) - H * 0.1;
    c.fillStyle = alpha(PAPER, (0.22 / (0.6 + z)) * (0.6 + 0.4 * Math.sin(t * 0.8 + i * 2)));
    c.beginPath();
    c.arc(px, py, 2 + z * z * 2.2, 0, 7);
    c.fill();
  }
  // 카메라 앞을 스치는 전경
  shot.front?.forEach((f, i) => {
    const kk = k * f.par;
    const im = l.front[i];
    const px = RW / 2 + (f.x + (f.dx?.(t) ?? 0) - x0) * kk;
    if (px > RW || px + (im.width * kk) / 3 < 0) return;
    c.drawImage(im, px, RH / 2 + (f.y - y0) * kk, (im.width * kk) / 3, (im.height * kk) / 3);
  });
  // 기울인 만큼 돌려 화면 크기로 오려 냅니다.
  const v = l.view.getContext('2d')!;
  v.setTransform(1, 0, 0, 1, W / 2, H / 2);
  v.rotate(turn);
  v.drawImage(l.cv, 0, 0, RW, RH, -RW / 2, -RH / 2, RW, RH);
}

/** 찢은 종이처럼 거친 동그라미 */
function torn(c: CanvasRenderingContext2D, x: number, y: number, r: number, n: number) {
  c.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = ((i % 90) / 90) * Math.PI * 2;
    const q = r * (1 + 0.035 * Math.sin(a * 5 + n) + 0.02 * Math.sin(a * 11 + n * 2) + 0.012 * (seed(i % 90, n) - 0.5));
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}
const smear = (im: HTMLCanvasElement, dx: number, dy: number, far: number, wx: number, wy: number) => {
  const n = Math.min(24, 1 + Math.ceil(far / 12));
  for (let i = 0; i < n; i++) {
    const q = n > 1 ? i / (n - 1) - 0.5 : 0;
    o.globalAlpha = 1 / (i + 1);
    o.drawImage(im, dx + q * far * wx, dy + q * far * wy);
  }
  o.globalAlpha = 1;
};
const quint = (q: number) => (q < 0.5 ? 16 * q ** 5 : 1 - (-2 * q + 2) ** 5 / 2);

/** 앞 장면 a 에서 뒤 장면 b 로. q 는 0에서 1 */
function join(a: HTMLCanvasElement, b: HTMLCanvasElement, { kind, color = INK, from = [0.5, 0.5], to = [0.5, 0.5], way = [1, 0] }: Join, q: number) {
  if (kind === 'fade') {
    o.drawImage(a, 0, 0);
    o.globalAlpha = ease(q);
    o.drawImage(b, 0, 0);
    o.globalAlpha = 1;
  } else if (kind === 'iris') {
    // 한 점에서 번진 색이 화면을 덮고, 그 속에서 다음 장면이 열립니다.
    o.drawImage(a, 0, 0);
    const grow = clamp(q / 0.62);
    const show = clamp((q - 0.38) / 0.62);
    const far = 1240;
    for (const [i, l] of [0, 0.1, 0.2].entries()) {
      const e = quint(clamp((grow - l) / (1 - l)) * 0.5 + 0) * 2;
      if (e <= 0) continue;
      torn(o, from[0] * W, from[1] * H, far * 1.5 * e, i + 2);
      o.fillStyle = i === 1 ? PAPER : color;
      o.fill();
    }
    if (show > 0) {
      o.save();
      torn(o, to[0] * W, to[1] * H, far * 1.5 * (1 - (1 - show) ** 3) * show, 7);
      o.clip();
      const z = 1 + 0.12 * (1 - ease(show));
      o.translate(to[0] * W, to[1] * H);
      o.scale(z, z);
      o.drawImage(b, -to[0] * W, -to[1] * H);
      o.restore();
    }
  } else if (kind === 'whip') {
    const e = quint(q);
    const v = Math.min(q, 1 - q) < 0.02 ? 0 : 5 * (1 - Math.abs(2 * q - 1)) ** 4;
    const [sx, sy] = [way[0] * W, way[1] * H];
    const far = v * 0.05 * Math.hypot(sx, sy);
    smear(a, -sx * e, -sy * e, far, Math.abs(way[0]), Math.abs(way[1]));
    smear(b, sx * (1 - e), sy * (1 - e), far, Math.abs(way[0]), Math.abs(way[1]));
  } else if (kind === 'through') {
    // 앞 장면의 한 점으로 파고들어 다음 장면으로 나옵니다.
    const e = q ** 2.6;
    const z = 1 + 9 * e;
    const show = ease((q - 0.36) / 0.44);
    const zb = lerp(1.32, 1, 1 - (1 - q) ** 3); // 늘 화면보다 커서 가장자리가 드러나지 않습니다
    o.save();
    o.translate(lerp(from[0], 0.5, ease(q)) * W, lerp(from[1], 0.5, ease(q)) * H);
    for (let i = 0; i < 4; i++) {
      o.globalAlpha = 1 / (i + 1);
      const zz = z * (1 + i * 0.03 * e * 4);
      o.drawImage(a, -from[0] * W * zz, -from[1] * H * zz, W * zz, H * zz);
    }
    o.restore();
    o.globalAlpha = 1;
    if (show > 0) {
      const p = spare.getContext('2d')!;
      p.globalCompositeOperation = 'source-over';
      p.clearRect(0, 0, W, H);
      p.drawImage(b, W * (1 - zb) * 0.5, H * (1 - zb) * 0.5, W * zb, H * zb);
      p.globalCompositeOperation = 'destination-in';
      const g = p.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.78 * show + 1);
      g.addColorStop(0, '#000');
      g.addColorStop(0.62, '#000');
      g.addColorStop(1, `rgba(0,0,0,${show ** 4})`);
      p.fillStyle = g;
      p.fillRect(0, 0, W, H);
      if (zb < 1) {
        o.globalAlpha = ease(show * 1.4);
      }
      o.drawImage(spare, 0, 0);
      o.globalAlpha = 1;
    }
  } else if (kind === 'fall') {
    // 커다란 돌덩이가 화면을 덮으며 떨어지고, 지나간 자리에 다음 장면이 있습니다.
    const e = q ** 1.7;
    const top = lerp(-H * 1.75, H * 1.12, e);
    o.drawImage(a, 0, Math.max(0, e - 0.35) * 60);
    const edge = (y: number, n: number) => Array.from({ length: 25 }, (_, i): [number, number] => [(i / 24) * W * 1.1 - W * 0.05, y + (seed(i, n) - 0.5) * 120 + Math.sin(i * 0.5 + n) * 60]);
    const body = [...edge(top, 3), ...edge(top + H * 1.55, 5).reverse()];
    o.save();
    o.beginPath();
    o.moveTo(0, -10);
    o.lineTo(W, -10);
    for (const p of edge(top + 40, 3).reverse()) o.lineTo(...p);
    o.clip();
    o.drawImage(b, 0, 0);
    o.restore();
    o.beginPath();
    for (const p of body) o.lineTo(...p);
    o.closePath();
    o.fillStyle = color;
    o.fill();
    o.strokeStyle = INK;
    o.lineWidth = 12;
    o.lineJoin = 'round';
    o.stroke();
    o.save();
    o.clip();
    for (let i = 0; i < 60; i++) {
      const [px, py] = [seed(i, 8) * W, top + seed(i, 9) * H * 1.5];
      o.strokeStyle = alpha(INK, 0.3);
      o.lineWidth = 5;
      o.beginPath();
      o.moveTo(px, py);
      o.lineTo(px + 60, py - 40);
      o.lineTo(px + 110, py - 28);
      o.stroke();
    }
    o.restore();
  } else if (kind === 'bloom') {
    // 빛이 화면을 가득 채웠다가 걷힙니다.
    o.drawImage(q < 0.5 ? a : b, 0, 0);
    const e = 1 - Math.abs(2 * q - 1);
    const p = q < 0.5 ? from : to;
    const g = o.createRadialGradient(p[0] * W, p[1] * H, 0, p[0] * W, p[1] * H, W * (0.2 + 1.5 * ease(e)));
    g.addColorStop(0, alpha(PAPER, ease(e * 1.5)));
    g.addColorStop(0.5, alpha(color, ease(e * 1.3)));
    g.addColorStop(1, alpha(color, ease(e * 1.6 - 0.6)));
    o.fillStyle = g;
    o.fillRect(0, 0, W, H);
  } else o.drawImage(b, 0, 0);
}

let vignette: CanvasGradient;
function compose() {
  o.setTransform(1, 0, 0, 1, 0, 0);
  for (const l of live) render(l);
  const [a, b] = live;
  if (b) join(a.view, b.view, b.shot.join!, clamp((clock - b.at) / b.shot.join!.secs));
  else if (a) o.drawImage(a.view, 0, 0);
  vignette ??= (() => {
    const g = o.createRadialGradient(W / 2, H * 0.46, H * 0.5, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, alpha(INK, 0));
    g.addColorStop(1, alpha(INK, 0.34));
    return g;
  })();
  o.fillStyle = vignette;
  o.fillRect(0, 0, W, H);
  // 첫머리와 끝은 어둠에서 나와 어둠으로
  const dark = Math.max(1 - clock / 1.2, (clock - LENGTH + 1.8) / 1.6);
  if (dark > 0) {
    o.fillStyle = alpha(INK, ease(dark));
    o.fillRect(0, 0, W, H);
  }
}

const STEP = 1 / 120;
/** 시계를 to 까지 옮깁니다. 지나간 장면은 치우고 새 장면을 세웁니다. */
async function go(to: number) {
  while (clock < to - 1e-6) {
    const next = Math.min(to, clock + STEP);
    for (let i = 0; i < SHOTS.length; i++) if (starts[i] <= next && starts[i] + SHOTS[i].secs > clock && !live.some((l) => l.shot === SHOTS[i])) live.push(await raise(i));
    live = live.filter((l) => l.at + l.shot.secs > next);
    for (const l of live) {
      const dt = Math.min(next - clock, next - l.at);
      l.scene.u = clamp((next - l.at) / l.shot.secs);
      Math.random = l.dice;
      if (dt > 0) l.scene.step(dt);
    }
    clock = next;
  }
}
/** 이 때부터 그리려면 어디서부터 흘려보내면 되는지 */
const before = (t: number) => starts.filter((at, i) => at <= t && at + SHOTS[i].secs > t).reduce((a, b) => Math.min(a, b), t);

Object.assign(window, {
  film: {
    LENGTH,
    marks: SHOTS.map((s, i) => ({ name: s.name, at: +starts[i].toFixed(2), secs: s.secs, when: s.when, say: (s.say ?? []).map(([a, b]) => [+(starts[i] + a).toFixed(2), +(starts[i] + b).toFixed(2)]) })),
    open,
    async seek(t: number) {
      live = [];
      clock = Math.max(0, before(t) - 1e-4);
      await go(t);
      compose();
    },
    async frame(t: number, type = 'image/jpeg', quality = 0.96) {
      await go(t);
      compose();
      return new Promise<Blob>((ok) => out.toBlob((b) => ok(b!), type, quality));
    },
  },
});
