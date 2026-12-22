import copy from '@/data/page-copy.json';
import { SITE } from '@/data/site';
import Libra from '../Libra';
import { lineBreaks } from '../Lines';
import SocialLinks from '../SocialLinks';
import Room from './Room';
import s from './room.module.css';

/**
 * 첫 화면. 왼쪽은 페이지 바탕에 자기소개를 두고, 오른쪽으로 갈수록 새벽 작업실이 스며 나옵니다.
 * 화면을 다 채우지 않아 아래 이야기가 조금 비치고, 글 밑의 단추가 그리로 데려갑니다. 천칭자리는 창밖 하늘에 있습니다.
 */
export default function Hero() {
  const home = copy['/'];
  return (
    <section className={s.hero} aria-labelledby="intro-title" data-libra-zone>
      <Room>
        <div className={s.sky}>
          <Libra />
        </div>
      </Room>
      <div className={`wrap ${s.hello}`}>
        <figure className={s.photo}>
          <img width="960" height="1200" alt="창가에서 삼색 고양이와 나란히 앉은 김예안" src="/photos/yean-and-cat.webp" />
        </figure>
        <div className={s.words}>
          <p className={s.hi} data-page-field="인사">{lineBreaks(home['인사'])}</p>
          <h1 id="intro-title">
            <span data-page-field="자기소개">{lineBreaks(home['자기소개'])}</span>
            <br />
            {SITE.name}입니다.
          </h1>
          <p className={s.focus} data-page-field="집중하는 분야">{lineBreaks(SITE.focus)}</p>
          <p className={s.line} data-page-field="소개 문장">{lineBreaks(home['소개 문장'])}</p>
          <SocialLinks ids={['github', 'velog', 'email']} size={38} className={s.quick} />
        </div>
        <a href="#story" className={s.down} data-ph="home_story_jump">
          <span>{home['이야기 제목']}</span>
          <svg viewBox="0 0 24 40" aria-hidden="true">
            <path d="M12 2q-3 16 0 33M3 26l9 10 9-10" />
          </svg>
        </a>
      </div>
    </section>
  );
}
