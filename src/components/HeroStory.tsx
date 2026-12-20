'use client';

import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import { useState } from 'react';
import Link from 'next/link';
import { STORY_PAGES } from '@/data/resume';
import { SITE } from '@/data/site';
import { underlinePath } from '@/lib/handmark';
import StoryBook from './StoryBook';
import SocialLinks from './SocialLinks';
import Libra from './Libra';
import s from './StoryBook.module.css';

/** 첫 화면 위쪽의 자기소개. 사진과 인사, 한 줄 소개, 연락처 아이콘을 둡니다. */
function Intro() {
  return (
    <section className={s.intro} aria-labelledby="intro-title" data-libra-zone>
      <figure className={s.portrait}>
        <img width="960" height="1200" alt="창가에서 삼색 고양이와 나란히 앉은 김예안" src="/photos/yean-and-cat.webp" />
      </figure>
      <div className={s.hello}>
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
      <Libra />
    </section>
  );
}

export default function HeroStory() {
  const [index, setIndex] = useState(0);
  const { title, text, link } = STORY_PAGES[index];
  return (
    <div className={`wrap ${s.top}`}>
      <Intro />
      <hr className="pencil-divider" />
      <section className={s.hero} aria-labelledby="story-title">
        <div className={s.copy}>
          <p className={s.eyebrow} id="story-title" data-page-field="이야기 제목">
            {lineBreaks(copy['/']['이야기 제목'])}
          </p>
          <div aria-live="polite" aria-atomic="true">
            <div key={index} className={s.words}>
              <h2>
                <span>
                  {title[0]}
                  <svg aria-hidden="true" viewBox="0 0 100 12" preserveAspectRatio="none">
                    <path d={underlinePath(title[0])} pathLength="1" />
                  </svg>
                </span>
                {title[1]}
                <br />
                {title[2]}
              </h2>
              <p data-page-field={'만드는 사람이 되기까지 ' + (index + 1)}>{lineBreaks(text)}</p>
              {link && (
                <Link className={s.more} href={link.href}>
                  {link.label} <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </div>
        </div>
        <StoryBook index={index} onIndex={setIndex} />
      </section>
      <a className={s.skip} href="#work">
        프로젝트
        <svg width="35" height="40" viewBox="0 0 35 40" aria-hidden="true">
          <path d="M8 4C29 10 8 20 17 35m-9-6 9 6 6-10" />
        </svg>
      </a>
    </div>
  );
}
