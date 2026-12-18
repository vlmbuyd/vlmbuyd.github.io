import Doodle, { NIGHT_PENCIL } from './Doodle';
import { DOODLES } from '@/lib/doodles';
import { PENCILS, STROKE, type PencilName } from '@ds/tokens';

/**
 * 시리즈 장 카드의 오른쪽 아래에 놓는 그림.
 * 사이트의 다른 그림과 같은 손그림 낙서를 바탕 없이 카드 위에 바로 올립니다.
 * 칠한 면은 시리즈 색, 비워 둔 면은 카드 바탕색이라 그림만 오려 붙인 것처럼 보입니다.
 */
const CARD = '#262421';

export default function ChapterArt({ name, color }: { name: string; color?: string }) {
  const tint = PENCILS[(color as PencilName) ?? 'blue'] ?? PENCILS.blue;
  return (
    <Doodle
      name={DOODLES[name] ? name : 'openbook'}
      ink={NIGHT_PENCIL.ink}
      paper={CARD}
      tint={tint}
      accent={tint}
      weight={STROKE.chapter}
      offset={STROKE.offset.chapter}
      boil="hover"
    />
  );
}
