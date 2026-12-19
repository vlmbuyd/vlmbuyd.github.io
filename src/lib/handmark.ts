/**
 * 손으로 그은 밑줄과 동그라미.
 * 글에서 ==이렇게== 쓰면 삐뚤빼뚤한 밑줄이, ((이렇게)) 쓰면 연필로 두른 동그라미가 그려집니다.
 * 같은 문장에는 늘 같은 선이 나오도록 글자로 씨앗을 정해, 새로 고쳐도 모양이 바뀌지 않습니다.
 */
import { rng } from '@ds/visuals/hash';

export type HandMarkKind = 'under' | 'circle';

const f = (n: number) => Math.round(n * 10) / 10;

/** 100 x 12 안에 그리는 밑줄. 가끔은 끝에서 되돌아오는 두 번째 획을 덧긋습니다. */
export function underlinePath(seed: string) {
  const r = rng(`u:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  const y0 = 6.5 + j(2);
  let d = `M${f(1 + r() * 2)} ${f(y0)} C${f(22 + j(6))} ${f(4.4 + j(2.4))} ${f(44 + j(6))} ${f(8.6 + j(2.4))} ${f(62 + j(4))} ${f(6.2 + j(2))} S${f(90 + j(4))} ${f(4.8 + j(2))} ${f(98 + j(1.5))} ${f(6.8 + j(2.4))}`;
  if (r() > 0.45) {
    d += ` M${f(96 + j(2))} ${f(8.4 + j(1.5))} C${f(70 + j(6))} ${f(10.6 + j(1.5))} ${f(40 + j(6))} ${f(9 + j(2))} ${f(14 + r() * 10)} ${f(10.4 + j(2))}`;
  }
  return d;
}

/** 120 x 60 안에 두르는 동그라미. 시작과 끝이 살짝 겹치도록 한 바퀴 조금 넘게 돕니다. */
export function circlePath(seed: string) {
  const r = rng(`c:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  return `M${f(74 + j(10))} ${f(5 + j(3))} C${f(36 + j(6))} ${f(1 + j(3))} ${f(4 + j(4))} ${f(14 + j(4))} ${f(5 + j(3))} ${f(32 + j(4))} C${f(6 + j(4))} ${f(54 + j(4))} ${f(44 + j(6))} ${f(59 + j(2))} ${f(74 + j(6))} ${f(56 + j(3))} C${f(104 + j(6))} ${f(53 + j(3))} ${f(118 + j(2))} ${f(42 + j(4))} ${f(115 + j(3))} ${f(26 + j(4))} C${f(111 + j(4))} ${f(10 + j(4))} ${f(82 + j(6))} ${f(3 + j(2))} ${f(48 + j(8))} ${f(9 + j(3))}`;
}

/** 마크다운에서 쓰는 HTML 조각. inner 는 이미 HTML로 바뀐 글자입니다. */
export function handMarkHtml(kind: HandMarkKind, inner: string, seed: string) {
  const d = kind === 'under' ? underlinePath(seed) : circlePath(seed);
  const box = kind === 'under' ? '0 0 100 12' : '0 0 120 60';
  return `<span class="hand-mark hand-mark--${kind}" data-draw><span class="hand-mark-text">${inner}</span><svg class="hand-mark-line" viewBox="${box}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="draw" pathLength="1" d="${d}"/></svg></span>`;
}

/** 여러 줄에 걸친 강조는 줄마다 같은 연필선을 그립니다. */
function strokeImage(path: string, box: string, width: number) {
  const ink = encodeURIComponent(path);
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='${box}' preserveAspectRatio='none'%3E%3Cpath fill='none' stroke='%23738fe3' stroke-width='${width}' stroke-linecap='round' d='${ink}'/%3E%3C/svg%3E")`;
}

export function underlineImage(seed: string) {
  return strokeImage(underlinePath(seed), '0 0 100 12', 3);
}

export function circleImage(seed: string) {
  return strokeImage(circlePath(seed), '3 0 114 60', 2);
}
