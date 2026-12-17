'use client';
/**
 * 첫 화면. 왼쪽의 소개 문단은 오른쪽 그림책이 넘어가는 장과 함께 바뀝니다.
 * 장의 상태를 여기서 쥐고 있다가 두 쪽에 나눠 줍니다.
 */
import { useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import StoryBook from './StoryBook';
import { INTRO, STORY_PAGES } from '@/data/resume';
import { vars } from '@/lib/css';

export default function HeroStory() {
  const [i, setI] = useState(0);
  const page = STORY_PAGES[i];
  return (
    <div className="wrap hero-grid">
      <div className="hero-copy">
        <p className="greet hand" data-reveal="">
          {INTRO.greeting}
        </p>
        <h1 className="headline" data-reveal="" style={vars({ '--d': 1 })}>
          {INTRO.headline.map((line) => (
            <span key={line} className="hl-line">
              {line}
            </span>
          ))}
          <span className="hl-line">
            {INTRO.lastLine.before}
            <span className="circled">
              {INTRO.lastLine.circled}
              <svg viewBox="0 0 120 70" preserveAspectRatio="none" aria-hidden="true" data-draw="">
                <path className="draw" style={vars({ '--i': 6 })} pathLength={1} d="M70 6 C34 2 6 16 7 36 C8 58 46 66 76 62 C104 58 118 44 114 28 C110 12 84 4 52 9" />
              </svg>
            </span>
            {INTRO.lastLine.after}
          </span>
        </h1>
        <p className="hero-who" data-reveal="" style={vars({ '--d': 2 })}>
          <strong>{INTRO.who.name}</strong> {INTRO.who.line}
        </p>

        <div className="story-copy" data-reveal="" style={vars({ '--d': 2 })} aria-live="polite">
          <div key={i} className={clsx('story-swap')}>
            <p className="story-when">
              <span className="story-no">{String(i + 1).padStart(2, '0')}</span>
              {page.when}
            </p>
            <p className="story-title">{page.title}</p>
            <p className="story-text">{page.text}</p>
          </div>
        </div>

        <div className="cta" data-reveal="" style={vars({ '--d': 3 })}>
          <Link href="/portfolio" className="btn btn--solid">
            포트폴리오 보기
          </Link>
          <Link href="/#about" className="btn">
            소개 읽기
          </Link>
        </div>
      </div>
      <div className="hero-art" data-reveal="" style={vars({ '--d': 2 })}>
        <StoryBook index={i} onIndex={setI} />
      </div>
    </div>
  );
}
