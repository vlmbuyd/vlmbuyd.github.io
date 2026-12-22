/**
 * 마른 붓으로 도화지를 쓱쓱 칠한 자국. 붓을 네 번 겹쳐 긋고, 붓마다 시작과 끝이 들쭉날쭉합니다.
 * 붓 하나는 붓털 여러 가닥이라, 가운데는 꽉 차고 양 끝은 물감이 모자란 듯 갈라집니다. 붓자국이 겹친 자리만 아주 조금 짙습니다.
 * 색은 부르는 쪽에서 --swash 로 정합니다. seed 가 같으면 늘 같은 모양입니다.
 */
import clsx from 'clsx';
import { vars } from '@/lib/css';
import { rng } from '@ds/visuals/hash';
import s from './PaintSwash.module.css';

const W = 1200;
const H = 220;
const PASSES = 4;
const BRISTLES = 22;

function paint(seed: string) {
  const r = rng('swash:' + seed);
  const j = (a: number) => (r() - 0.5) * 2 * a;
  const n = (v: number) => v.toFixed(1);
  const step = (H - 30) / PASSES;
  return Array.from({ length: PASSES }, (_, p) => {
    // 한 번 그은 붓자국. 위아래 붓과 조금 겹치고, 기울기와 시작과 끝이 서로 어긋납니다.
    const top = 15 + p * step - 7;
    const tall = step + 14;
    const left = 10 + r() * 34;
    const right = W - 22 - r() * 84;
    const tilt = j(6);
    const bow = j(6);
    let body = '';
    let dry = '';
    // 붓털은 몇 가닥씩 뭉쳐서 함께 길거나 짧습니다. 한 가닥씩 제멋대로면 빗자루처럼 보입니다.
    let clumpL = 0;
    let clumpR = 0;
    for (let i = 0; i < BRISTLES; i++) {
      if (i === 0 || r() < 0.34) {
        clumpL = j(12);
        clumpR = j(30);
      }
      const at = i / (BRISTLES - 1);
      const y = top + at * tall;
      const round = Math.abs(at * 2 - 1) ** 3;
      const x0 = left + round * 14 + clumpL + j(3);
      const x1 = right - round * 34 + clumpR + j(7);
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

export default function PaintSwash({ seed, className }: { seed: string; className?: string }) {
  return (
    <svg className={clsx(s.swash, className)} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {paint(seed).map((pass, i) => (
        <g key={i} className={s.pass} style={vars({ '--i': i })}>
          <path d={pass.body} strokeWidth={4.6} />
          <path d={pass.dry} strokeWidth={2.4} />
        </g>
      ))}
    </svg>
  );
}
