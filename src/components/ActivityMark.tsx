/**
 * 활동마다 붙이는 작은 그림. 우아한테크코스는 행성, 멋쟁이사자처럼과 UMC는 공식 로고를 연필 톤으로 다시 그린 것,
 * 나머지는 연필 낙서로 같은 톤을 맞춥니다.
 */
import { STROKE } from '@ds/tokens';
import { activityPaint } from '@ds/visuals/thumbnail';
import Doodle from './Doodle';
import ProjectLogo from './ProjectLogo';
import { HanyangMark, LikelionMark, UmcMark, OrbitMark } from './OrgMarks';

/** 활동 그림의 색과 굵기. design-system 의 활동 그림 틀(activitySvg)과 같은 값입니다. */
const PAINT = activityPaint('site');

export default function ActivityMark({ slug, motif, weight = STROKE.activity, boil = 'none', draw = false, className }: { slug?: string; motif?: string; weight?: number; boil?: 'none' | 'always'; draw?: boolean; className?: string }) {
  if (slug === 'woowacourse') return <OrbitMark className={className} />;
  if (slug === 'likelion') return <LikelionMark className={className} />;
  if (slug === 'umc') return <UmcMark className={className} />;
  if (slug === 'capstone') return <ProjectLogo id="ouch" className={className} boil={boil === 'always'} />;
  if (slug === 'hanyang' || slug === 'sw-univ') return <HanyangMark className={className} />;
  return <Doodle name={motif ?? 'star'} ink={PAINT.ink} paper={PAINT.paper} tint={PAINT.tint} offset={PAINT.offset} weight={weight} boil={boil} draw={draw} className={className} />;
}
