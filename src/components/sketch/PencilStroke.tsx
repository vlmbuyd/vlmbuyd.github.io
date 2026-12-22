/**
 * 카드 낙서(Doodle)와 같은 굵기, 같은 색연필로 긋는 획. 여러 겹으로 나눠 움직이는 그림(FeedScene, Sitter)이 함께 씁니다.
 * 그림 좌표 2 가 화면 1px 일 때 카드 낙서와 굵기가 같습니다. 감싸는 요소에 tones.sheet 를 달아야 칠한 색이 테마를 따릅니다.
 */
import tones from './PencilStroke.module.css';

export { tones };
export const LINE = 4.4;
export const n = (v: number) => v.toFixed(1);

export type Tone = 'paper' | 'ochre' | 'sage' | 'clay' | 'blue' | 'lavender' | 'ink';
type Props = { d: string; w?: number; fill?: Tone; className?: string };

/** 획 하나. 칠한 면은 카드 낙서처럼 선에서 살짝 어긋나게 찍습니다. */
export function Stroke({ d, w = 1, fill, className }: Props) {
  return (
    <>
      {fill && <path className={tones[fill]} d={d} transform="translate(3 2)" />}
      <path className={className} d={d} strokeWidth={n(LINE * w)} />
    </>
  );
}

/** 네 갈래로 반짝이는 별 */
export function sparkle(x: number, y: number, r: number) {
  const c = r * 0.16;
  return `M${n(x)} ${n(y - r)}Q${n(x + c)} ${n(y - c)} ${n(x + r)} ${n(y)}Q${n(x + c)} ${n(y + c)} ${n(x)} ${n(y + r)}Q${n(x - c)} ${n(y + c)} ${n(x - r)} ${n(y)}Q${n(x - c)} ${n(y - c)} ${n(x)} ${n(y - r)}Z`;
}
