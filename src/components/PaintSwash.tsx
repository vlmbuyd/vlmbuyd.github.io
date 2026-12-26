/**
 * 마른 붓으로 도화지를 쓱쓱 칠한 자국. 붓을 네 번 겹쳐 긋고, 붓마다 시작과 끝이 들쭉날쭉합니다.
 * 붓 하나는 붓털 여러 가닥이라, 가운데는 꽉 차고 양 끝은 물감이 모자란 듯 갈라집니다. 붓자국이 겹친 자리만 아주 조금 짙습니다.
 * 양 끝이 갈라지는 폭은 너비의 1할 안쪽입니다. 글자와 그림은 그보다 안쪽에 두어, 물감이 끝나는 자리에 걸치지 않게 합니다.
 * 색은 부르는 쪽에서 --swash 로 정합니다. seed 가 같으면 늘 같은 모양입니다.
 */
import clsx from 'clsx';
import { vars } from '@/lib/css';
import { rng } from '@ds/visuals/hash';
import s from './PaintSwash.module.css';

const LONG = 1200;
const H = 220;
const PASSES = 4;
const BRISTLES = 22;

function paint(seed: string, W: number) {
  const r = rng('swash:' + seed);
  const j = (a: number) => (r() - 0.5) * 2 * a;
  const n = (v: number) => v.toFixed(1);
  const step = (H - 30) / PASSES;
  return Array.from({ length: PASSES }, (_, p) => {
    // 한 번 그은 붓자국. 위아래 붓과 조금 겹치고, 기울기와 시작과 끝이 서로 어긋납니다.
    const top = 15 + p * step - 7;
    const tall = step + 14;
    const left = 12 + r() * 18;
    const right = W - 26 - r() * 38;
    const tilt = j(6);
    const bow = j(6);
    let body = '';
    let dry = '';
    // 붓털은 몇 가닥씩 뭉쳐서 함께 길거나 짧습니다. 한 가닥씩 제멋대로면 빗자루처럼 보입니다.
    let clumpL = 0;
    let clumpR = 0;
    for (let i = 0; i < BRISTLES; i++) {
      if (i === 0 || r() < 0.34) {
        clumpL = j(9);
        clumpR = j(17);
      }
      const at = i / (BRISTLES - 1);
      const y = top + at * tall;
      const round = Math.abs(at * 2 - 1) ** 3;
      const x0 = left + round * 10 + clumpL + j(3);
      const x1 = right - round * 18 + clumpR + j(7);
      const yAt = (x: number) => y + tilt * (x / W - 0.5) + j(0.5);
      const line = (a: number, b: number) =>
        `M${n(a)} ${n(yAt(a))}C${n(a + (b - a) * 0.3)} ${n(yAt(a) - bow * ((b - a) / W))} ${n(a + (b - a) * 0.7)} ${n(yAt(b) + bow * ((b - a) / W))} ${n(b)} ${n(yAt(b))}`;
      body += line(x0, x1);
      // 물감이 떨어져 갈 즈음 끊기며 끌려 나간 자국
      if (r() < 0.42) {
        const from = x1 + 5 + r() * 9;
        dry += line(x1 - 8, from + r() * 16);
        if (r() < 0.5) dry += line(from + 22, from + 28 + r() * 26);
      }
      if (r() < 0.2) dry += line(x0 - 6 - r() * 12, x0 + 6);
    }
    return { body, dry };
  });
}

/**
 * 칠하는 동안 앞서 가는 붓끝. 왼쪽은 물감이 꽉 차 있고 오른쪽으로 갈수록 붓털이 갈라지며 옅어지는 가림막(mask)입니다.
 * 이 그림 한 장이 왼쪽에서 오른쪽으로 지나가면 물감이 붓을 따라 묻어 나오는 것처럼 보입니다. 지나간 뒤에는 꽉 찬 부분만 남아 모두 드러납니다.
 */
const HEAD = (() => {
  const r = rng('swash:head');
  const n = (v: number) => v.toFixed(0);
  /** 붓털 끝을 부드럽게 이은 가장자리. reach 는 앞으로 나간 정도, rough 는 들쭉날쭉한 정도입니다. */
  const edge = (reach: number, rough: number, count: number) => {
    let d = `M0 -20L${n(reach)} -20`;
    let clump = 0;
    for (let i = 0; i <= count; i++) {
      if (r() < 0.4) clump = (r() - 0.5) * rough;
      const y = (i / count) * 240 - 10;
      // 가운데가 조금 앞서 가고, 위아래 붓털은 뒤따라옵니다.
      const x = reach - Math.abs(i / count - 0.42) * 70 + clump + (r() - 0.5) * rough * 0.4;
      d += `L${n(x - 26)} ${n(y - 4)}Q${n(x + 8)} ${n(y)} ${n(x - 26)} ${n(y + 4)}`;
    }
    return d + 'L0 240Z';
  };
  const layers = [edge(810, 60, 18), edge(860, 90, 24), edge(915, 110, 30)];
  const paths = layers.map((d, i) => `<path d='${d}' fill-opacity='${[1, 0.5, 0.35][i]}'/>`).join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 220' preserveAspectRatio='none'><filter id='b' x='-5%' y='-5%' width='110%' height='110%'><feGaussianBlur stdDeviation='5 1.2'/></filter><g filter='url(#b)'>${paths}</g><path d='M0 0H730V220H0Z'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();

/** length 는 붓자국의 길이입니다. 낱말 밑처럼 짧게 칠할 때는 줄여야 붓끝이 눌리지 않고 제대로 갈라집니다. */
export default function PaintSwash({ seed, length = LONG, className }: { seed: string; length?: number; className?: string }) {
  return (
    <span className={clsx(s.brush, className)} style={vars({ '--head': HEAD })} aria-hidden="true">
      <svg className={s.swash} viewBox={`0 0 ${length} ${H}`} preserveAspectRatio="none">
        {paint(seed, length).map((pass, i) => (
          <g key={i} className={s.pass}>
            <path d={pass.body} strokeWidth={4.6} />
            <path d={pass.dry} strokeWidth={2.4} />
          </g>
        ))}
      </svg>
    </span>
  );
}
