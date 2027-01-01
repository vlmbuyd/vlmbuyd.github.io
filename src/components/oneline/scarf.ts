/**
 * 바람에 날리는 목도리. 손그림 만화처럼 FRAMES 장면을 차례로 보여 줍니다. 물결은 목에서 끝으로 흘러갑니다.
 * 첫 화면에서는 끝에서 올 한 가닥이 풀려 늘 같은 자리(END)로 이어지고, 그 실이 그림이 됩니다(OneLine.tsx).
 */
type Pt = [number, number];
export const FRAMES = 12;
/** 풀린 올이 그림으로 넘어가는 자리 */
export const END: Pt = [178, -96];
const n = (v: number) => v.toFixed(1);

const smooth = (points: Pt[], start: 'M' | 'L') => {
  let d = `${start}${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [[x, y], [nx, ny]] = [points[i], points[i + 1]];
    d += `Q${n(x)} ${n(y)} ${n((x + nx) / 2)} ${n((y + ny) / 2)}`;
  }
  const last = points[points.length - 1];
  return `${d}L${n(last[0])} ${n(last[1])}`;
};

function frame(phase: number) {
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const y = -80 - 14 * u + 8 * u * u + (1.5 + 10 * u) * Math.sin(u * 5.4 - phase);
    const half = 7 + 4 * u;
    top.push([14 + 122 * u, y - half]);
    bottom.push([14 + 122 * u + 2 * Math.sin(u * 5 - phase), y + half]);
  }
  const [a, b] = [top[10], bottom[10]];
  const at = (k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const [x, y] = at(0.5);
  return {
    ribbon: `${smooth(top, 'M')}${smooth([...bottom].reverse(), 'L')}Z`,
    fold: smooth(top.slice(2, 9).map(([tx, ty], i): Pt => [(tx + bottom[i + 2][0]) / 2, (ty + bottom[i + 2][1]) / 2]), 'M'),
    fringe: [0.06, 0.3, 0.72, 0.94].map((k) => `M${n(at(k)[0])} ${n(at(k)[1])}l10 ${n(2 + 2 * Math.sin(phase + k * 4))}`).join(''),
    /** 풀린 올 한 가닥 */
    yarn: `M${n(x)} ${n(y)}C${n(x + 14)} ${n(y + 3)} ${END[0] - 16} ${END[1] + 2} ${END[0]} ${END[1]}`,
  };
}
export const WAVE = Array.from({ length: FRAMES }, (_, i) => frame((i / FRAMES) * Math.PI * 2));
