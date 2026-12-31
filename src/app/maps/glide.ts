import type { Camera, CanvasViewHandle } from './atlas/atlas-renderer';

type View = { width: number; height: number };

/** 이 점이 화면 가운데에 오는 카메라 */
export const look = (view: View, p: { x: number; y: number }, k: number): Camera => ({ k, x: view.width / 2 - p.x * k, y: view.height / 2 - p.y * k });

/** 카메라를 부드럽게 옮깁니다. running 에 담긴 차례를 취소하면 바로 멈춥니다. */
export function glideCamera(handle: CanvasViewHandle, to: Camera, running: { current: number }, far = false) {
  cancelAnimationFrame(running.current);
  const v = handle.view();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return handle.setCamera(to);
  const from = handle.camera();
  // 화면 가운데가 가리키는 지도 위의 점과 배율을 따로 옮겨야 흔들리지 않습니다.
  const at = (c: Camera) => ({ x: (v.width / 2 - c.x) / c.k, y: (v.height / 2 - c.y) / c.k });
  const a = at(from);
  const b = at(to);
  const start = performance.now();
  const time = far ? 850 : 380;
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, now - start) / time);
    const e = far ? (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2) : 1 - (1 - t) ** 3;
    // 멀리 갈 때는 살짝 물러났다가 다가가, 어디에서 어디로 가는지 보이게 합니다.
    const k = from.k * (to.k / from.k) ** e * (far ? 1 - 0.22 * Math.sin(Math.PI * e) : 1);
    handle.setCamera(t === 1 ? to : look(v, { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }, k));
    if (t < 1) running.current = requestAnimationFrame(tick);
  };
  running.current = requestAnimationFrame(tick);
}
