/**
 * 바람에 날리는 목도리. 손그림 만화처럼 FRAMES 장면을 차례로 보여 줍니다. 물결은 목에서 끝으로 흘러갑니다.
 */
type Pt = [number, number];
export const FRAMES = 12;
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
  return {
    ribbon: `${smooth(top, 'M')}${smooth([...bottom].reverse(), 'L')}Z`,
    fold: smooth(top.slice(2, 9).map(([tx, ty], i): Pt => [(tx + bottom[i + 2][0]) / 2, (ty + bottom[i + 2][1]) / 2]), 'M'),
    fringe: [0.06, 0.3, 0.72, 0.94].map((k) => `M${n(at(k)[0])} ${n(at(k)[1])}l10 ${n(2 + 2 * Math.sin(phase + k * 4))}`).join(''),
  };
}
export const WAVE = Array.from({ length: FRAMES }, (_, i) => frame((i / FRAMES) * Math.PI * 2));
