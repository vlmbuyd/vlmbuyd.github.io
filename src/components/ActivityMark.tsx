/**
 * 활동마다 붙이는 작은 그림. 우아한테크코스는 행성, 멋쟁이사자처럼은 사자,
 * 나머지는 연필 낙서로 같은 톤을 맞춥니다.
 */
import Doodle from './Doodle';
import Lion from './Lion';
import Planet from './Planet';

export default function ActivityMark({ slug, motif, weight = 5, boil = 'none', draw = false, className }: { slug?: string; motif?: string; weight?: number; boil?: 'none' | 'always'; draw?: boolean; className?: string }) {
  if (slug === 'woowacourse') return <Planet id="sidestar" width="100%" ink="var(--graphite)" fill="var(--surface-2)" className={className} />;
  if (slug === 'likelion') return <Lion className={className} />;
  return <Doodle name={motif ?? 'star'} ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={weight} boil={boil} draw={draw} className={className} />;
}
