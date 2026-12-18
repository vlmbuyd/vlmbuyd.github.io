import { STROKE } from '@ds/tokens';
import Doodle from './Doodle';
import s from './Mascot.module.css';

/** 공유 이미지의 고양이와 노트북을 작은 화면에 맞게 단순화한 홈 로고입니다. */
export default function Mascot() {
  return (
    <svg className={`mascot ${s.mascot}`} width="50" height="40" viewBox="0 7 200 160" aria-hidden="true">
      <Doodle
        asGroup
        name="catsign"
        ink="var(--text)"
        paper="var(--bg)"
        tint="var(--accent)"
        accent="var(--accent)"
        weight={STROKE.themeIcon}
        offset={STROKE.offset.night}
      />
    </svg>
  );
}
