import { yields } from '@/lib/pace';
import { Painter, type Box, type Kit, type Tint } from './painter';

export type Show = { step(dt: number): void; draw(p: Painter): void };
type Setup = { canvas: HTMLCanvasElement; frame: () => Box | null; show: () => Show | null; ready?: () => void; lost?: () => void; paper?: Tint; ring?: number; fall?: number; kit?: Kit };

/**
 * 장면을 화면 주사율에 맞춰 돌립니다. 화면 밖이거나 탭이 가려지면 쉬고, 느린 기기에서는 그림을 조금 성기게 그리고 스크롤하는 동안 쉬어 매끄러움을 지킵니다.
 * 그림은 캔버스가 처음 보일 때 받습니다. open 을 부르면 미리 받아 둡니다.
 */
export function play({ canvas, frame, show, ready, lost, ...look }: Setup) {
  let raf = 0;
  let last = 0;
  let seen = false;
  let dead = false;
  let slow = 0;
  let painter: Painter | null = null;
  let opening: Promise<void> | null = null;

  let shown = false;
  const paint = (s: Show, box: Box) => {
    painter!.begin(box);
    s.draw(painter!);
    painter!.end(Math.min(1.25, Math.max(0.55, box.k / 3)));
    // 첫 장이 그려진 뒤에야 멈춘 그림을 치웁니다. 그 전에 알리면 사람이 사라졌다가 나타납니다.
    if (!shown) ready?.();
    shown = true;
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const [s, box] = [show(), frame()];
    if (!s || !box || !painter) return;
    const gap = last ? now - last : 16;
    last = now;
    if (yields(now)) return;
    // 한동안 초당 40장에 못 미치면 해상도를 한 단계 낮춥니다.
    slow = gap < 200 ? slow + (gap > 25 ? gap / 25 : -1.5) : slow;
    slow = Math.max(0, slow);
    if (slow > 45 && painter.scale > 0.6) {
      painter.scale *= 0.8;
      slow = 0;
    }
    const dt = Math.min(gap / 1000, 0.08);
    for (let left = dt; left > 0.0001; left -= 1 / 120) s.step(Math.min(left, 1 / 120));
    paint(s, box);
  };
  const wake = () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (painter && seen && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const open = () =>
    (opening ??= Painter.open(canvas, look).then((p) => {
      if (dead || !p) return;
      painter = p;
      const [s, box] = [show(), frame()];
      if (s && box) paint(s, box);
      wake();
    }));
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) open();
    wake();
  });
  /* 멈춘 그림을 뽑을 때(scripts/ink/stills.mjs) 쓰는 창구. 정한 만큼 시간을 흘려보내고 한 장을 돌려줍니다. */
  const still = (e: Event) => {
    const [s, box] = [show(), frame()];
    if (!s || !box || !painter) return;
    const { seconds, done } = (e as CustomEvent<{ seconds: number; done: (url: string, box: Box) => void }>).detail;
    cancelAnimationFrame(raf);
    for (let t = 0; t < seconds; t += 1 / 120) s.step(1 / 120);
    paint(s, box);
    done(canvas.toDataURL('image/png'), box);
  };
  const drop = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    painter = null;
    shown = false;
    lost?.();
  };
  canvas.addEventListener('ink-still', still);
  canvas.addEventListener('webglcontextlost', drop);
  document.addEventListener('visibilitychange', wake);
  io.observe(canvas);
  const stop = () => {
    dead = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    document.removeEventListener('visibilitychange', wake);
    canvas.removeEventListener('ink-still', still);
    canvas.removeEventListener('webglcontextlost', drop);
  };
  return { open, stop };
}
