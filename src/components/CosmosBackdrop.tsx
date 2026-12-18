/**
 * 인터랙션이 없는 페이지 머리 뒤에 깔아 두는 아주 옅은 우주. 희미한 행성 하나가 천천히 떠 있고,
 * 먼지 별이 몇 개 흩어져 있으며, 별똥별이 COSMOS.skyCycle 마다 한 번 짧게 지나갑니다. 이스터에그 정도로만 보이게 둡니다.
 * 움직임 줄이기 설정이면 별똥별은 나오지 않고 행성도 멈춰 있습니다.
 */
import Doodle from './Doodle';
import s from './CosmosBackdrop.module.css';

export default function CosmosBackdrop({ planet = 'ringplanet' }: { planet?: 'ringplanet' | 'orbitmoon' }) {
  return (
    <div className={s.backdrop} aria-hidden="true">
      <span className={s.dust} />
      <span className={s.planet}>
        <Doodle name={planet} ink="var(--graphite)" paper="var(--paper-raised)" tint="var(--pencil-lavender)" accent="var(--accent)" className={s.doodle} />
      </span>
      <span className={s.meteor} />
    </div>
  );
}
