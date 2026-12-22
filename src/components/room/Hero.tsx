import copy from '@/data/page-copy.json';
import { SITE } from '@/data/site';
import Torn, { tornClip } from '@/app/about/Torn';
import Libra from '../Libra';
import { lineBreaks } from '../Lines';
import SocialLinks from '../SocialLinks';
import Room from './Room';
import s from './room.module.css';

/** 첫 화면에 들어서자마자 보이는 밤 작업실과 자기소개. 사진은 벽에, 천칭자리는 창밖 하늘에 있습니다. */
export default function Hero() {
  return (
    <section className={s.hero} aria-labelledby="intro-title" data-libra-zone style={tornClip(undefined, 17)}>
      <Room>
        <div className={s.sky}>
          <Libra />
        </div>
        <figure className={s.photo}>
          <img width="960" height="1200" alt="창가에서 삼색 고양이와 나란히 앉은 김예안" src="/photos/yean-and-cat.webp" />
        </figure>
      </Room>
      <div className={s.shade} aria-hidden="true" />
      <div className={`wrap ${s.hello}`}>
        <p className={s.hi} data-page-field="인사">{lineBreaks(copy['/']['인사'])}</p>
        <h1 id="intro-title">
          <span data-page-field="자기소개">{lineBreaks(copy['/']['자기소개'])}</span>
          <br />
          {SITE.name}입니다.
        </h1>
        <p className={s.focus} data-page-field="집중하는 분야">{lineBreaks(SITE.focus)}</p>
        <p className={s.line} data-page-field="소개 문장">{lineBreaks(copy['/']['소개 문장'])}</p>
        <SocialLinks ids={['github', 'velog', 'email']} size={38} className={s.quick} />
      </div>
      <Torn seed={17} side="bottom" />
    </section>
  );
}
