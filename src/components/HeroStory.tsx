'use client';

import { useState } from 'react';
import Link from 'next/link';
import { STORY_PAGES } from '@/data/resume';
import { SITE } from '@/data/site';
import { underlinePath } from '@/lib/handmark';
import StoryBook from './StoryBook';
import s from './StoryBook.module.css';

/** 첫 화면 위쪽의 자기소개. 사진과 인사, 한 줄 소개, 바로 가는 링크를 둡니다. */
function Intro() {
  const links = [
    { href: SITE.links.github, label: 'GitHub', external: true },
    { href: SITE.links.velog, label: 'velog 블로그', external: true },
    { href: `mailto:${SITE.links.email}`, label: SITE.links.email, external: true },
    { href: '/projects/knot', label: 'knot 프로젝트', external: false },
  ];
  return (
    <section className={s.intro} aria-labelledby="intro-title">
      <figure className={s.portrait}>
        <img width="960" height="1200" alt="창가에서 삼색 고양이와 나란히 앉은 김예안" src="/photos/yean-and-cat.webp" />
      </figure>
      <div className={s.hello}>
        <p className={s.hi}>안녕하세요,</p>
        <h1 id="intro-title">
          제품을 아끼는 프론트엔드 개발자,
          <br />
          {SITE.name}입니다.
        </h1>
        <p className={s.line}>탄탄한 기본기 위에서, 쓰는 사람에게 무엇이 필요한지 먼저 묻고 만듭니다.</p>
        <ul className={s.quick}>
          {links.map(({ href, label, external }) => (
            <li key={href}>
              {external ? (
                <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>
                  {label}
                </a>
              ) : (
                <Link href={href}>{label}</Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function HeroStory() {
  const [index, setIndex] = useState(0);
  const { title, text, link } = STORY_PAGES[index];
  return (
    <div className={`wrap ${s.top}`}>
      <Intro />
      <section className={s.hero} aria-labelledby="story-title">
        <div className={s.copy}>
          <p className={s.eyebrow} id="story-title">
            만드는 사람이 되기까지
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
              <p>{text}</p>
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
