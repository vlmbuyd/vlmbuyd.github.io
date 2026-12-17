'use client';

import { useState } from 'react';
import { STORY_PAGES } from '@/data/resume';
import { SITE } from '@/data/site';
import { underlinePath } from '@/lib/handmark';
import ViewTrigger from './ViewTrigger';
import StoryBook from './StoryBook';
import s from './StoryBook.module.css';

export default function HeroStory() {
  const [index, setIndex] = useState(0);
  const { title, text } = STORY_PAGES[index];
  return (
    <div className={`wrap ${s.hero}`}>
      <div className={s.copy}>
        <div className={s.greet}>
          <ViewTrigger
            uid="yean"
            className={s.portrait}
            title="김예안"
            view={{ type: 'image', src: '/photos/yean-and-cat.webp', alt: '창가에서 삼색 고양이와 나란히 앉은 김예안' }}
          >
            <img width="960" height="1200" alt="김예안과 삼색 고양이 사진 크게 보기" src="/photos/yean-and-cat.webp" />
          </ViewTrigger>
          <p>
            안녕하세요.
            <br />
            제품을 아끼는 프론트엔드 개발자,
            <br />
            {SITE.name}입니다.
          </p>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div key={index} className={s.words}>
            <h1>
              <span>
                {title[0]}
                <svg aria-hidden="true" viewBox="0 0 100 12" preserveAspectRatio="none">
                  <path d={underlinePath(title[0])} pathLength="1" />
                </svg>
              </span>
              {title[1]}
              <br />
              {title[2]}
            </h1>
            <p>{text}</p>
          </div>
        </div>
      </div>
      <StoryBook index={index} onIndex={setIndex} />
      <a className={s.skip} href="#work">
        프로젝트
        <svg width="35" height="40" viewBox="0 0 35 40" aria-hidden="true">
          <path d="M8 4C29 10 8 20 17 35m-9-6 9 6 6-10" />
        </svg>
      </a>
    </div>
  );
}
