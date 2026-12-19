/** 한 해를 여는 그림. 낙서가 기본이고, 행성이가 정해진 해는 행성이를 둡니다. */
import { PENCILS } from '@ds/tokens';
import Doodle from '@/components/Doodle';
import Planet from '@/components/Planet';
import type { DiaryCover } from '@/data/diary';

export default function CoverArt({ cover, ink, paper, className }: { cover: DiaryCover; ink: string; paper: string; className?: string }) {
  const tint = PENCILS[cover.pencil];
  if (cover.planet) return <Planet id={cover.planet} width="100%" ink={ink} fill={tint} sketch className={className} />;
  return <Doodle name={cover.motif} ink={ink} paper={paper} tint={tint} className={className} />;
}
