/**
 * 창밖 도시의 움직임. 불이 하나씩 켜지고 꺼지고, 간판이 깜박이고, 별이 반짝이고, 하늘길로 차가 지나갑니다. 가끔 별똥별이 떨어집니다.
 * 자리는 scripts/paint/city.py 가 그림을 칠하며 적어 둔 life.json 을 읽습니다. 멀리 있는 풍경이라 1초에 열두 장만 그려도 자연스럽습니다.
 */
import life from './life.json';

export const CITY = { x: 350, y: -14, w: 1100, h: 820 };
type Box = [number, number, number, number, string];
const windows = life.windows as unknown as Box[];
const signs = life.signs as unknown as Box[];
const stars = life.stars as unknown as [number, number, number][];
/** 하늘길을 지나는 차. 높이, 빠르기, 간격, 빛 */
const LANES: [number, number, number, string][] = [
  [404, 30, 330, '255,214,150'],
  [452, -23, 420, '255,110,130'],
  [352, 15, 560, '150,230,255'],
];
const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

export function lights(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  return (t: number) => {
    const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio));
    if (!w) return;
    const k = w / CITY.w;
    if (canvas.width !== w) {
      canvas.width = w;
      canvas.height = Math.round(CITY.h * k);
    }
    c.setTransform(k, 0, 0, k, -CITY.x * k, -CITY.y * k);
    c.clearRect(CITY.x, CITY.y, CITY.w, CITY.h);
    c.globalCompositeOperation = 'source-over';
    windows.forEach(([x, y, a, b, rgb], i) => {
      // 불이 켜진 채로 있다가 가끔 꺼졌다 켜집니다. 저마다 때가 다릅니다.
      const phase = (t / (9 + rnd(i) * 16) + rnd(i + 99)) % 1;
      const on = Math.min(1, Math.max(0, (Math.abs(phase - 0.5) - 0.12) * 14));
      c.fillStyle = `rgba(24,20,58,${(0.72 * (1 - on)).toFixed(3)})`;
      c.fillRect(x - 0.5, y - 0.5, a + 1, b + 1);
      if (on > 0.5) {
        c.fillStyle = `rgba(${rgb},${(0.16 + 0.14 * Math.sin(t * 1.3 + i)).toFixed(3)})`;
        c.fillRect(x - 1.5, y - 1.5, a + 3, b + 3);
      }
    });
    c.globalCompositeOperation = 'lighter';
    signs.forEach(([x, y, a, b, rgb], i) => {
      const beat = 0.5 + 0.5 * Math.sin(t * (0.8 + i * 0.23) + i * 2);
      const blink = i === 0 && (t % 7) < 0.5 ? Math.round(rnd(Math.floor(t * 14))) : 1;
      const [cx, cy, r] = [x + a / 2, y + b / 2, Math.max(a, b) * 1.1];
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(${rgb},${((0.1 + 0.2 * beat) * blink).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.fillRect(cx - r, cy - r, r * 2, r * 2);
    });
    LANES.forEach(([y, speed, gap, rgb], i) => {
      for (let n = 0; n < Math.ceil(CITY.w / gap) + 1; n++) {
        const span = CITY.w + gap;
        const x = CITY.x + ((((t * speed + n * gap + i * 137) % span) + span) % span) - gap / 2;
        const tail = Math.sign(speed) * -16;
        const g = c.createLinearGradient(x + tail, 0, x, 0);
        g.addColorStop(0, `rgba(${rgb},0)`);
        g.addColorStop(1, `rgba(${rgb},0.85)`);
        c.fillStyle = g;
        c.fillRect(Math.min(x, x + tail), y + Math.sin(x / 90 + i) * 3, 16, 1.7);
      }
    });
    stars.forEach(([x, y, r], i) => {
      const a = 0.5 + 0.5 * Math.sin(t * (0.9 + rnd(i) * 1.6) + i * 1.7);
      const g = c.createRadialGradient(x, y, 0, x, y, r * 4);
      g.addColorStop(0, `rgba(235,235,255,${(0.75 * a).toFixed(3)})`);
      g.addColorStop(0.25, `rgba(210,215,255,${(0.3 * a).toFixed(3)})`);
      g.addColorStop(1, 'rgba(200,205,255,0)');
      c.fillStyle = g;
      c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    });
    // 별똥별
    const s = (t % 19) - 6;
    if (s > 0 && s < 0.9) {
      const n = Math.floor(t / 19);
      const u = s / 0.9;
      const [x, y] = [CITY.x + 420 + rnd(n) * 90 + u * 150, CITY.y + 120 + rnd(n + 5) * 50 + u * 58];
      const g = c.createLinearGradient(x - 90, y - 35, x, y);
      g.addColorStop(0, 'rgba(230,232,255,0)');
      g.addColorStop(1, `rgba(240,240,255,${(Math.sin(u * Math.PI) * 0.9).toFixed(3)})`);
      c.strokeStyle = g;
      c.lineWidth = 1.8;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - 90, y - 35);
      c.lineTo(x, y);
      c.stroke();
    }
  };
}
