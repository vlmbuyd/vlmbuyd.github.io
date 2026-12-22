/**
 * 이야기의 모든 칸을 그리는 한 벌의 붓. 화면에 없는 WebGL 종이 한 장에 인물을 찍어 칸마다의 캔버스로 옮깁니다.
 * - 칸을 켜면(on) 붓이 지나간 자리부터 그림이 드러나고, 정한 시간 동안 이야기(u)가 0에서 1로 흐르며 카메라가 움직입니다.
 * - 끄면(off) 마지막 모습으로 멈춥니다. 다시 켜면 처음부터 시작합니다.
 */
import { loadImage } from '@/lib/loadImage';
import { DUSK_PAPER, INK, PAPER } from '@ds/tokens';
import { Painter, clamp, ease, type Pt } from '../puppet/painter';
import type { Scene, Target } from '../puppet/scenes';
import { BLACK, SET, deep, grain, lit, loadBits, loadFans, loadRide, seed, type Duo, type Spec } from './set';

/** 캔버스가 칸 밖으로 더 나온 폭. story.module.css 의 --bleed 와 같습니다. */
export const BLEED = 28;
const PAINT = 1.15; // 붓으로 드러나는 데 걸리는 시간

type Cell = {
  spec: Spec;
  name: string;
  box: HTMLElement;
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: Scene | null;
  set: HTMLCanvasElement | null;
  on: boolean;
  secs: number;
  u: number;
  born: number;
  live: boolean;
  mask: HTMLCanvasElement | null;
  /** 낙서 칸을 화면 자리로 옮기는 값 */
  k: number;
  x: number;
  y: number;
  /** 만질 자리와 그 곁의 안내 글(data-cue). 둘은 늘 같은 순간에 나오고 사라집니다. */
  cue: HTMLElement | null;
  spot: Target | null;
  cued: number;
  /** 같은 화면의 다음 칸이 나왔는지. 지나온 칸은 더 부르지 않습니다. */
  past: boolean;
  glow: number;
  edge: { w: number; h: number; clip: Path2D; line: Path2D } | null;
};

/** 붓으로 한 번에 그은 듯한 네모. 변마다 굵기가 다르고 귀퉁이가 살짝 어긋납니다. */
function brushed(w: number, h: number, n: number) {
  const [clip, line] = [new Path2D(), new Path2D()];
  const jog = (i: number, v: number) => (seed(n * 7 + i, v) - 0.5) * 2;
  const c = [[jog(1, 1) * 2.4, jog(1, 2) * 2.4], [w + jog(2, 1) * 2.4, jog(2, 2) * 2.4], [w + jog(3, 1) * 2.4, h + jog(3, 2) * 2.4], [jog(4, 1) * 2.4, h + jog(4, 2) * 2.4]];
  c.forEach(([x, y], i) => (i ? clip.lineTo(x, y) : clip.moveTo(x, y)));
  clip.closePath();
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const over = 3 + seed(n + i, 5) * 5;
    const steps = Math.max(8, Math.round(len / 14));
    const base = Math.min(3.2, 1.9 + len / 900);
    const side = (s: 1 | -1) =>
      Array.from({ length: steps + 1 }, (_, j) => {
        const q = s > 0 ? j / steps : 1 - j / steps;
        const d = -over + (len + over * 2) * q;
        const thick = base * (0.7 + 0.5 * Math.sin(q * 3.1 + n + i) ** 2 + 0.34 * (seed(j + i * 60 + n * 9, s + 3) - 0.5)) * Math.min(1, Math.min(q, 1 - q) * 26 + 0.25);
        const off = Math.sin(q * 5 + i * 2 + n) * 0.8 + (s * thick) / 2;
        return [a[0] + ux * d - uy * off, a[1] + uy * d + ux * off];
      });
    [...side(1), ...side(-1)].forEach(([x, y], j) => (j ? line.lineTo(x, y) : line.moveTo(x, y)));
    line.closePath();
  });
  return { w, h, clip, line };
}

/** 붓이 왼쪽 위부터 갈지자로 내려오며 칠한 자리. 갈래마다 조금씩 늦게 닿아 끝이 거칩니다. */
function brushMask(cv: HTMLCanvasElement, u: number, n: number) {
  const c = cv.getContext('2d')!;
  const [w, h] = [cv.width, cv.height];
  const rows = Math.max(4, Math.round((h / w) * 6));
  c.clearRect(0, 0, w, h);
  c.lineCap = 'round';
  const [tall, slant] = [h / rows, w * 0.09];
  for (let r = 0; r < rows; r++) {
    const start = (r / rows) * 0.62;
    const go = ease((u - start) / 0.38);
    if (go <= 0) continue;
    for (let b = 0; b < 9; b++) {
      const y = (r + (b + 0.5) / 9) * tall * 1.04 - tall * 0.1;
      const reach = go * 1.3 - seed(b + r * 9 + n, 2) * 0.3 * (1 - go);
      if (reach <= 0) continue;
      const [x0, x1] = r % 2 ? [w * 1.06, w * (1.06 - 1.2 * reach)] : [-w * 0.06, w * (-0.06 + 1.2 * reach)];
      const f = (x: number) => y + slant * (0.5 - x / w) + Math.sin(x / 26 + b) * 1.4;
      c.lineWidth = (tall / 9) * (1.5 + seed(b + r, n) * 0.9);
      c.beginPath();
      c.moveTo(x0, f(x0));
      c.lineTo((x0 + x1) / 2, f((x0 + x1) / 2));
      c.lineTo(x1, f(x1));
      c.stroke();
    }
  }
}

export type Stage = {
  /** 붓과 그림을 받습니다. WebGL 이 없으면 false 이고, 멈춘 그림이 그대로 보입니다. */
  ready: () => Promise<boolean>;
  warm: (...names: string[]) => void;
  on: (name: string, secs: number) => void;
  off: (name: string) => void;
  hold: (still: boolean) => void;
  done: (name: string) => boolean;
  target: (name: string) => boolean;
  /** 장면 소리의 크기 */
  air: (name: string) => number;
  stop: () => void;
};

/** 문지르거나 그을 자리. 연필 자국이 그 길을 천천히 오가며 손짓을 보여 줍니다. */
function beckon(c: CanvasRenderingContext2D, path: Pt[], t: number, k: number, ink: string, glow: number) {
  const at = (n: number): Pt => {
    const q = clamp(n) * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(q));
    return [path[i][0] + (path[i + 1][0] - path[i][0]) * (q - i), path[i][1] + (path[i + 1][1] - path[i][1]) * (q - i)];
  };
  const q = (t % 2.6) / 2.6;
  const head = ease(clamp(q / 0.62));
  const a = clamp(q * 9) * clamp((1 - q) * 4) * glow;
  const w = 1 / Math.max(k, 0.8);
  c.save();
  c.strokeStyle = c.fillStyle = ink;
  c.lineCap = c.lineJoin = 'round';
  for (let j = 0; j < 3; j++) {
    c.globalAlpha = a * (0.62 - j * 0.16);
    c.lineWidth = (4.4 - j) * w;
    c.beginPath();
    for (let n = 0; n <= head + 0.001; n += 0.02) {
      const [x, y] = at(n);
      c.lineTo(x + Math.sin(n * 40 + j * 2) * w * 1.6, y + (j - 1) * 3 * w + Math.cos(n * 31 + j) * w);
    }
    c.stroke();
  }
  const [x, y] = at(head);
  c.globalAlpha = a * 0.9;
  c.beginPath();
  c.ellipse(x, y, 9 * w, 8.2 * w, 0.4, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = a * 0.5;
  c.lineWidth = 2 * w;
  c.beginPath();
  c.arc(x, y, (15 + 3 * Math.sin(t * 7)) * w, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

/** touched 는 독자가 칸을 만질 때마다 불립니다. far 는 문질러서 무언가 바뀐 거리(화면 픽셀)이고, 누른 것이면 0 입니다. */
export function mount(root: HTMLElement, specs: Record<string, Spec>, touched: (name: string, far: number) => void): Stage {
  const paper = document.createElement('canvas');
  let painter: Painter | null = null;
  let opening: Promise<boolean> | null = null;
  let dead = false;
  let shot = false;
  let held = false;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let scale = 1;
  const cells: Cell[] = [...root.querySelectorAll<HTMLElement>('[data-panel]')].map((box) => {
    const cv = box.querySelector('canvas')!;
    const cue = box.querySelector<HTMLElement>('[data-cue]');
    return { cue, spot: null, cued: 0, past: false, glow: 0, spec: specs[box.dataset.panel!], name: box.dataset.panel!, box, cv, ctx: cv.getContext('2d')!, scene: null, set: null, on: false, secs: 1, u: 0, born: -1, live: false, mask: null, k: 1, x: 0, y: 0, edge: null };
  });
  const find = (name: string) => cells.find((c) => c.name === name);

  const ready = () =>
    (opening ??= Promise.all([Painter.open(paper), loadBits().catch(() => {}), loadFans(), loadRide()]).then(([p]) => {
      if (dead || !p) return false;
      painter = p;
      wake();
      return true;
    }));

  /** 안내 글을 만질 자리 바로 아래에 붙입니다. 자리가 없으면 위로 올리고, 칸 밖으로 나가지 않게 당깁니다. */
  function label(c: Cell, k: number, x: number, y: number, w: number, h: number) {
    if (!c.cue) return;
    c.cue.style.opacity = c.glow.toFixed(2);
    if (!c.spot) return;
    const { path } = c.spot;
    const [xs, ys] = path ? [path.map((q) => q[0]), path.map((q) => q[1])] : [[c.spot.x], [c.spot.y - c.spot.r, c.spot.y + c.spot.r]];
    const [half, tall] = [c.cue.offsetWidth / 2, c.cue.offsetHeight];
    const cx = ((Math.min(...xs) + Math.max(...xs)) / 2) * k + x;
    const under = Math.max(...ys) * k + y + (path ? 18 : 14);
    const over = Math.min(...ys) * k + y - tall - (path ? 18 : 14);
    const fits = !c.spot.above && under + tall <= h + (c.spec.open ? 36 : -4);
    const top = fits ? under : over >= 10 ? over : Math.min(under, h - tall + 8); // 위에도 자리가 없으면 칸 아래쪽에 걸칩니다
    c.cue.style.transform = `translate(${(clamp((cx - half - 10) / Math.max(1, w - half * 2 - 20)) * Math.max(0, w - half * 2 - 20) + 10).toFixed(1)}px, ${top.toFixed(1)}px)`;
  }

  function render(c: Cell, dt: number) {
    const { spec, ctx, cv, box } = c;
    if (!painter) return;
    if (spec.set && !c.set) return;
    c.scene ??= Object.assign(spec.make(), { bare: true });
    const s = c.scene;
    c.u = clamp(c.u + dt / c.secs);
    s.u = c.u;
    for (let left = dt; left > 0.0001; left -= 1 / 120) s.step(Math.min(left, 1 / 120));

    const [w, h] = [box.clientWidth, box.clientHeight];
    const [fw, fh] = [w + BLEED * 2, h + BLEED * 2];
    const ratio = Math.min(devicePixelRatio || 1, 2, 2000 / fw) * scale;
    const [W, H] = [Math.round(fw * ratio), Math.round(fh * ratio)];
    if (cv.width !== W || cv.height !== H) [cv.width, cv.height] = [W, H];
    if (c.edge?.w !== w || c.edge.h !== h) c.edge = brushed(w, h, c.name.length + (w % 7));
    const full = w >= innerWidth - 2; // 화면을 다 채우는 칸은 테두리를 두르지 않습니다

    // 카메라. 꼭 보여야 하는 네모를 담고, 무대 그림의 바깥이 비치지 않게 당깁니다.
    const cam = spec.cam(c.u);
    let k = Math.min(w / cam.w, h / cam.h);
    const place = spec.place ?? { x: SET.x, y: SET.y, k: 1 };
    const set = { x: place.x, y: place.y, w: SET.w * place.k, h: SET.h * place.k };
    // 글이 그림 위에 얹히는 칸은 그림을 반대쪽으로 비킵니다.
    const mid = w * (0.5 + (full ? Number(box.dataset.shift ?? 0) : 0));
    let [x, y] = [mid - cam.x * k, h / 2 - cam.y * k];
    if (spec.set && !spec.place) {
      k = Math.max(k, w / (set.w - 8), h / (set.h - 8));
      x = clamp(mid - cam.x * k, w - (set.x + set.w - 4) * k, -(set.x + 4) * k);
      y = clamp(h / 2 - cam.y * k, h - (set.y + set.h - 4) * k, -(set.y + 4) * k);
    }
    [c.k, c.x, c.y] = [k, x, y];
    s.clear = mid < w / 2 ? (w * 0.65 - x) / k : Infinity;
    const world = () => ctx.setTransform(ratio * k, 0, 0, ratio * k, ratio * (x + BLEED), ratio * (y + BLEED));
    const frame = () => ctx.setTransform(ratio, 0, 0, ratio, ratio * BLEED, ratio * BLEED);

    const sky: Duo = (typeof spec.sky === 'function' ? spec.sky(s) : spec.sky) ?? [DUSK_PAPER.bg, DUSK_PAPER.bg];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    frame();
    if (!spec.open) {
      if (!full) ctx.clip(c.edge.clip);
      const [a, b] = sky;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(-9, -9, w + 18, h + 18);
    }
    world();
    s.under?.(ctx);
    if (c.set) {
      // 무대 그림이 모자란 양옆은 뒤집은 그림을 이어 붙입니다.
      if (x + set.x * k > 0 || x + (set.x + set.w) * k < w)
        for (const edge of [set.x, set.x + set.w]) {
          ctx.save();
          ctx.translate(edge * 2, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(c.set, set.x, set.y, set.w, set.h);
          ctx.restore();
        }
      ctx.drawImage(c.set, set.x, set.y, set.w, set.h);
    }
    s.light?.(ctx);
    painter.begin({ x: x + BLEED, y: y + BLEED, k }, { w: fw, h: fh, ratio });
    painter.lit = lit(sky, spec.open ? { dim: 0.1, warm: 0, edge: 0, dark: 0.16, cast: [0.12, 0.4], ...spec.light } : spec.light);
    s.draw(painter, 0);
    painter.end(Math.min(1.3, Math.max(0.6, k / 2)));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(paper, 0, paper.height - H, W, H, 0, 0, W, H);
    world();
    // 붓결을 인물 위까지 한 겹 덮어, 배경과 사람이 한 장에 그려진 듯 보이게 합니다.
    if (!spec.open) grain(ctx, { x: -x / k - 20, y: -y / k - 20, w: fw / k + 40, h: fh / k + 40 }, spec.brush ?? 0.06);
    s.over?.(ctx);
    const target: Target | null = shot || c.past ? null : (s.target?.() ?? null);
    if (target && !c.spot) c.cued = s.t; // 손짓은 늘 첫 획부터 보여 줍니다
    c.glow = clamp(c.glow + (target ? dt / 0.35 : -dt / 0.25));
    const spot = (c.spot = target ?? (c.glow ? c.spot : null));
    label(c, k, x, y, w, h);
    ctx.globalAlpha = c.glow;
    if (spot?.path) beckon(ctx, spot.path, s.t - c.cued, k, spec.open ? INK : PAPER, c.glow);
    else if (spot) {
      // 누를 자리. 점선이 천천히 돕니다.
      ctx.strokeStyle = spec.open ? INK : PAPER;
      ctx.lineCap = 'round';
      ctx.lineWidth = 3 / Math.max(k, 0.8);
      const r = spot.r * (1 + Math.sin(s.t * 3) * 0.045);
      ctx.setLineDash([r * 0.3, r * 0.224]);
      ctx.lineDashOffset = -s.t * r * 0.26;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    if (!spec.open && !full) {
      frame();
      ctx.fillStyle = BLACK;
      ctx.fill(c.edge.line);
    }
    // 처음 보일 때는 붓이 지나간 자리만 남깁니다.
    if (c.born === -1) c.born = s.t;
    const born = (s.t - c.born) / PAINT;
    if (born < 1) {
      c.mask ??= Object.assign(document.createElement('canvas'), { width: 520, height: Math.round((520 * fh) / fw) });
      brushMask(c.mask, born, c.name.length);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(c.mask, 0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    } else c.mask = null;
    if (!c.live) {
      c.live = true;
      box.dataset.live = '';
    }
  }

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const gap = last ? now - last : 16;
    last = now;
    const dt = Math.min(gap / 1000, 0.08);
    if (!painter) return;
    // 한동안 초당 40장에 못 미치면 해상도를 한 단계 낮춥니다.
    slow = Math.max(0, gap < 200 ? slow + (gap > 25 ? 1 : -1.5) : slow);
    if (slow > 45 && scale > 0.6) {
      scale *= 0.82;
      slow = 0;
    }
    for (const c of cells) if (c.on) render(c, dt);
  };
  const wake = () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (!dead && !document.hidden && !held && painter && cells.some((c) => c.on)) raf = requestAnimationFrame(tick);
  };

  /** 무대의 검은 선을 하늘색이 밴 짙은 색으로 풉니다. 그래야 뒤로 물러나고, 인물의 또렷한 선이 앞에 섭니다. */
  const soften = (im: HTMLImageElement, spec: Spec, s: Scene) => {
    const cv = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height });
    const c = cv.getContext('2d')!;
    c.drawImage(im, 0, 0);
    c.globalCompositeOperation = 'lighten';
    c.fillStyle = deep(typeof spec.sky === 'function' ? spec.sky(s) : spec.sky!, 0.3);
    c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(im, 0, 0);
    return cv;
  };
  /** 무대 그림은 차례가 오기 전에 받아 둡니다. */
  const warm = (...names: string[]) => {
    for (const name of names) {
      const c = find(name);
      if (c?.spec.set && !c.set) loadImage(`/about/toon/set-${c.spec.set}.webp`).then((im) => (c.set = soften(im, c.spec, c.spec.make()))).catch(() => {});
    }
  };
  const on = (name: string, secs: number) => {
    const c = find(name);
    if (!c) return;
    warm(name);
    for (const o of cells) if (o !== c) o.past = true;
    Object.assign(c, { on: true, past: false, secs, u: 0, born: -1, scene: null, spot: null, glow: 0 });
    wake();
  };
  const off = (name: string) => {
    const c = find(name);
    if (c) c.on = false;
  };

  const cellOf = (e: Event) => cells.find((c) => c.box === (e.target as HTMLElement).closest?.('[data-panel]'));
  const spotOf = (c: Cell, e: MouseEvent): [number, number] => {
    const r = c.box.getBoundingClientRect();
    return [(e.clientX - r.left - c.x) / c.k, (e.clientY - r.top - c.y) / c.k];
  };
  let finger: { id: number; x: number; y: number; far: number } | null = null; // 문지르는 손끝
  const click = (e: MouseEvent) => {
    const c = cellOf(e);
    const dragged = (finger?.far ?? 0) > 14;
    finger = null;
    if (!c?.on || !c.scene?.tap || (dragged && c.scene.rub)) return; // 문지르고 뗀 것은 누른 것으로 치지 않습니다
    if (e.detail) c.scene.tap(...spotOf(c, e));
    else c.scene.tap(); // 키보드로 누르면 자리가 없습니다
    touched(c.name, 0);
  };
  const down = (e: PointerEvent) => {
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
  };
  const move = (e: PointerEvent) => {
    const c = cellOf(e);
    const was = finger?.id === e.pointerId ? finger : { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    const [dx, dy] = [e.clientX - was.x, e.clientY - was.y];
    const far = Math.hypot(dx, dy);
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, far: was.far + (e.buttons ? far : 0) };
    if (!c?.on || !c.scene?.rub || !far) return;
    // 빠르게 움직여도 지나간 자리가 끊기지 않게 잘게 나눠 건넵니다.
    const [x, y] = spotOf(c, e);
    const n = Math.min(12, Math.ceil(far / 14));
    let did = false;
    for (let i = 1; i <= n; i++) {
      const left = (1 - i / n) / c.k;
      did = c.scene.rub(x - dx * left, y - dy * left, dx / n / c.k, dy / n / c.k, !!e.buttons) || did;
    }
    if (did) touched(c.name, far);
  };
  root.addEventListener('pointerdown', down, { passive: true });
  root.addEventListener('click', click);
  root.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('visibilitychange', wake);

  /* 멈춘 그림을 뽑을 때(scripts/ink/stills.mjs) 쓰는 창구. 정한 만큼 흘려보낸 뒤 한 장을 돌려줍니다. */
  const still = async (e: Event) => {
    const c = cells.find((q) => q.cv === e.target);
    const { u, seconds, done } = (e as CustomEvent<{ u: number; seconds: number; done: (url: string) => void }>).detail;
    held = true;
    cancelAnimationFrame(raf);
    if (c) warm(c.name);
    for (let i = 0; i < 200 && (!painter || (c?.spec.set && !c.set)); i++) await new Promise((ok) => setTimeout(ok, 50));
    if (!c || !painter) return done('');
    [scale, held, shot] = [1, true, true]; // 손짓 안내는 멈춘 그림에 넣지 않습니다
    c.scene = null;
    c.secs = 1e9;
    c.u = 0;
    render(c, 0.001);
    for (let t = 0; t < seconds; t += 1 / 120) {
      c.scene!.u = c.u = u * clamp(t / seconds);
      c.scene!.step(1 / 120);
    }
    c.born = -99;
    render(c, 0.001);
    shot = false;
    done(c.cv.toDataURL('image/png'));
  };
  root.addEventListener('ink-still', still, true);

  return {
    ready,
    warm,
    on,
    off,
    hold: (v) => {
      held = v;
      wake();
    },
    done: (name) => !!find(name)?.scene?.done?.(),
    target: (name) => !!find(name)?.scene?.target?.(),
    air: (name) => find(name)?.scene?.air?.() ?? 1,
    stop: () => {
      dead = true;
      cancelAnimationFrame(raf);
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('click', click);
      root.removeEventListener('pointermove', move);
      root.removeEventListener('ink-still', still, true);
      document.removeEventListener('visibilitychange', wake);
      for (const c of cells) delete c.box.dataset.live;
    },
  };
}
