/**
 * 활동마다 붙이는 작은 그림. 우아한테크코스는 행성, 멋쟁이사자처럼과 UMC는 공식 로고를 연필 톤으로 다시 그린 것,
 * 나머지는 연필 낙서로 같은 톤을 맞춥니다.
 */
import Doodle from './Doodle';
import { LikelionMark, UmcMark } from './OrgMarks';
import Planet from './Planet';

export default function ActivityMark({ slug, motif, weight = 5, boil = 'none', draw = false, className }: { slug?: string; motif?: string; weight?: number; boil?: 'none' | 'always'; draw?: boolean; className?: string }) {
  if (slug === 'woowacourse') return <Planet id="sidestar" width="100%" ink="var(--graphite)" fill="var(--surface-2)" className={className} />;
  if (slug === 'likelion') return <LikelionMark className={className} />;
  if (slug === 'umc') return <UmcMark className={className} />;
  return <Doodle name={motif ?? 'star'} ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={weight} boil={boil} draw={draw} className={className} />;
}
