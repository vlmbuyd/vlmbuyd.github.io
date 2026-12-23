/**
 * 표지의 큰 글자에서 고양이가 올라설 자리를 찾습니다. 글자마다 한 번씩 그려 보고 윗선과 안쪽 바닥, 'o' 의 빈 속을 잽니다.
 * 자리는 낙서 칸의 좌표(바닥이 0, 위쪽이 음수)로 돌려주므로 화면 폭이 달라져도 글자에 딱 맞습니다.
 */
import { clamp, type Box } from './painter';

/** 올라설 자리. n 은 몇 번째 글자인지, l..r 은 발을 디딜 수 있는 폭, at 은 그 자리의 윗선입니다. */
export type Ledge = { n: number; x: number; y: number; l: number; r: number; at: (x: number) => number };
/** 'o' 의 빈 속. span 은 높이마다 왼쪽과 오른쪽 끝이고, foot 은 글자가 바닥에 닿는 점, rim 은 글자 바깥의 반폭입니다. */
export type Hole = { n: number; x: number; top: number; low: number; foot: number; rim: number; span: (y: number) => [number, number] };
export type Letters = { tops: Ledge[]; bowls: Ledge[]; hole?: Hole };
/** left 와 base 는 표지 왼쪽 위에서 잰 글자의 시작점과 밑선이고, size 는 글자 크기입니다. */
export type Glyph = { ch: string; left: number; base: number; size: number };

const S = 400;
const [W, H, OX, OY] = [420, 560, 60, 440];

export function readLetters(glyphs: Glyph[], font: string, box: Box): Letters | null {
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = cv.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  c.font = `400 ${S}px ${font}`;
  const all: Letters = { tops: [], bowls: [] };
  let small = OY - S * 0.45; // 소문자의 윗선
  glyphs.forEach(({ ch, left, base, size }, n) => {
    if (!'out'.includes(ch)) return;
    c.clearRect(0, 0, W, H);
    c.fillText(ch, OX, OY);
    const { data } = c.getImageData(0, 0, W, H);
    const ink = (x: number, y: number) => data[(y * W + x) * 4 + 3] > 120;
    const down = (x: number, from: number) => {
      for (let y = from; y < H; y++) if (ink(x, y)) return y;
      return H;
    };
    const X = (x: number) => (left + ((x - OX) / S) * size - box.x) / box.k;
    const Y = (y: number) => (base + ((y - OY) / S) * size - box.y) / box.k;
    const back = (x: number) => Math.round(clamp(((x * box.k + box.x - left) / size) * S + OX, 0, W - 1));
    const tops = Array.from({ length: W }, (_, x) => down(x, 0));
    const high = ch === 't' ? small : (small = Math.min(...tops)); // t 는 기둥이 더 솟으므로 앞 글자의 높이로 가로획을 찾습니다
    const level = tops.map((y) => Math.abs(y - high) < S * (ch === 'o' ? 0.035 : 0.022));
    for (let a = 0; a < W; a++) {
      if (!level[a]) continue;
      let b = a;
      while (b + 1 < W && level[b + 1]) b++;
      if (b - a > S * 0.04) {
        const mid = Math.round((a + b) / 2);
        all.tops.push({ n, x: X(mid), y: Y(tops[mid]), l: X(a), r: X(b), at: (x) => Y(tops[clamp(back(x), a, b)]) });
      }
      a = b;
    }
    if (ch === 't') return;
    // 안쪽 바닥. 가운데에서 아래로 내려가 처음 닿는 곳입니다.
    const inside = OY - Math.round(S * 0.22);
    const cols = Array.from({ length: W }, (_, x) => x);
    const solid = cols.filter((x) => ink(x, inside));
    const mid = Math.round((solid[0] + solid[solid.length - 1]) / 2);
    if (!solid.length || ink(mid, inside)) return;
    const floor = down(mid, inside);
    const line = floor - Math.round(S * 0.08);
    let [l, r] = [mid, mid];
    while (l > 0 && !ink(l - 1, line)) l--;
    while (r < W - 1 && !ink(r + 1, line)) r++;
    if (ch === 'o') {
      let top = inside;
      while (top > 0 && !ink(mid, top - 1)) top--;
      const rows = Array.from({ length: floor - top }, (_, i): [number, number] => {
        let [a, b] = [mid, mid];
        while (a > 0 && !ink(a - 1, top + i)) a--;
        while (b < W - 1 && !ink(b + 1, top + i)) b++;
        return [X(a), X(b + 1)];
      });
      let foot = H - 1;
      while (foot > floor && !ink(mid, foot)) foot--;
      const row = (y: number) => rows[clamp(Math.round(((y * box.k + box.y - base) / size) * S + OY) - top, 0, rows.length - 1)];
      all.hole = { n, x: X(mid), top: Y(top), low: Y(floor), foot: Y(foot), rim: (X(solid[solid.length - 1]) - X(solid[0])) / 2, span: row };
    }
    all.bowls.push({ n, x: X((l + r) / 2), y: Y(floor), l: X(l), r: X(r), at: (x) => Y(down(clamp(back(x), l, r), inside)) });
  });
  return all.tops.length ? all : null;
}
