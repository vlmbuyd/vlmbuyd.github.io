/** "여기를 눌러 보세요"를 글 대신 알리는 연필 화살표. 펜으로 긋듯 한 번 그려지고, 한 번 눌러 본 뒤에는 쓰지 않습니다. */
import clsx from 'clsx';
import s from './head.module.css';

const PATHS = {
  left: { box: '0 0 62 34', line: 'M59 5Q47 27 27 23T5 19', head: 'M14 11L4 19L16 27' },
  down: { box: '0 0 24 30', line: 'M13 2Q9 13 12 27', head: 'M4 19L12 28L20 18' },
};

export default function Nudge({ to, className }: { to: keyof typeof PATHS; className?: string }) {
  const { box, line, head } = PATHS[to];
  return (
    <svg className={clsx(s.nudge, className)} viewBox={box} aria-hidden="true">
      <path d={line} pathLength={1} />
      <path d={head} pathLength={1} />
    </svg>
  );
}
