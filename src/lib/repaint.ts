/**
 * 붓질로 배경을 갈아 칠하는 캔버스. 첫 화면의 이야기 맛보기와 소개 페이지의 웹툰 첫 칸이 함께 씁니다.
 * 칠하는 붓은 다음 그림을 물감 삼아 긋습니다.
 */
const images = new Map<string, Promise<HTMLImageElement>>();
/** 그림을 한 번만 받아 둡니다. */
export function loadImage(src: string) {
  if (!images.has(src))
    images.set(
      src,
      new Promise((ok, fail) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => {
          images.delete(src);
          fail(new Error(src));
        };
        im.src = src;
      }),
    );
  return images.get(src)!;
}

type Dab = { t: number; x: number; y: number; a: number; len: number; w: number; done: number };
export const WIPE = 560;
export const COVER = 1150;

/** 캔버스를 지우고 다음 그림으로 다시 칠합니다. blank 면 이미 빈 종이라 지우지 않고 바로 칠합니다. 멈추는 함수를 돌려줍니다. */
export function repaint(ctx: CanvasRenderingContext2D, next: HTMLCanvasElement, blank: boolean) {
  const { width: W, height: H } = ctx.canvas;
  const paint = ctx.createPattern(next, 'no-repeat')!;
  const rows = 5;
  const path = Array.from({ length: rows * 2 + 1 }, (_, i) => [i % 2 ? -W * 0.04 : W * 1.04, (H * (i * 0.5)) / rows] as const);
  const spread = Math.hypot(W, H);
  const dabs: Dab[] = [];
  for (const [count, size, late] of [[34, 0.17, 0], [60, 0.1, 0.22], [70, 0.055, 0.42]]) {
    for (let i = 0; i < count; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const order = (x / W) * 0.55 + (1 - y / H) * 0.25 + Math.random() * 0.2;
      dabs.push({ x, y, t: (late + order * 0.62) * COVER, a: -0.35 + (Math.random() - 0.5) * 0.7, len: spread * size * (1.4 + Math.random()), w: spread * size * 0.42, done: 0 });
    }
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let raf = 0;
  let wiped = blank ? 1 : 0;
  const t0 = performance.now() - (blank ? WIPE * 0.62 : 0);
  const at = (u: number) => {
    const k = Math.min(path.length - 1.001, u * (path.length - 1));
    const [a, b, f] = [path[Math.floor(k)], path[Math.floor(k) + 1], k % 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] as const;
  };
  const tick = (now: number) => {
    const t = Math.max(0, now - t0);
    if (wiped < 1) {
      const to = Math.min(1, t / WIPE);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = (H / rows) * 1.12;
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) ctx.lineTo(...at(wiped + ((to - wiped) * k) / 8));
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      wiped = to;
    }
    ctx.strokeStyle = paint;
    for (const d of dabs) {
      const u = Math.min(1, (t - WIPE * 0.62 - d.t) / 190);
      if (u <= d.done || d.done === 1) continue;
      const [c, sn] = [Math.cos(d.a), Math.sin(d.a)];
      for (let b = -2; b <= 2; b++) {
        // 붓털 다섯 갈래. 갈래마다 끝나는 자리가 달라 붓자국이 남습니다.
        const off = (b / 5) * d.w;
        const lag = 1 - Math.abs(Math.sin(b * 7.3 + d.x)) * 0.16;
        const [p, q] = [(d.done - 0.5) * d.len * lag, (u - 0.5) * d.len * lag];
        ctx.lineWidth = d.w / 3.2;
        ctx.beginPath();
        ctx.moveTo(d.x + c * p - sn * off, d.y + sn * p + c * off);
        ctx.lineTo(d.x + c * q - sn * off, d.y + sn * q + c * off);
        ctx.stroke();
      }
      d.done = u;
    }
    const end = (t - WIPE * 0.62 - COVER) / 420;
    if (end > 0) {
      ctx.globalAlpha = Math.min(1, 0.06 + end * 0.3);
      ctx.drawImage(next, 0, 0);
      ctx.globalAlpha = 1;
    }
    if (end < 1) raf = requestAnimationFrame(tick);
    else ctx.drawImage(next, 0, 0);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
