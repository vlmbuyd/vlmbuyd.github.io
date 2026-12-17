'use client';
/**
 * 연락 수단. 면접관도 보는 자리라 움직임은 차분하게 둡니다.
 * 손으로 그린 봉투가 펜으로 그려지듯 나타나고, 마우스를 올리면 꿈틀거립니다.
 */
import { useState } from 'react';
import clsx from 'clsx';
import Doodle from './Doodle';
import SocialLinks from './SocialLinks';
import { SITE } from '@/data/site';
import { track } from '@/scripts/analytics';
import '@/styles/contact.css';

export default function Contact({ size = 'page', id = 'contact' }: { size?: 'page' | 'compact'; id?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE.links.email);
      setCopied(true);
      track('email_copied');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${SITE.links.email}`;
    }
  };
  return (
    <section className={clsx('contact', 'wrap', `contact--${size}`)} id={id} aria-labelledby={`${id}-title`}>
      <a className="postcard dance-on-hover boil-on-hover" href={`mailto:${SITE.links.email}`} aria-label="메일 보내기" data-ph="contact_email" data-draw="">
        <Doodle name="letter" ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={4} draw boil="hover" className="dancer" />
      </a>
      <div className="channels" data-reveal="">
        <h2 id={`${id}-title`} className="hand">
          글을 읽다가 떠오른 질문도 반갑습니다.
        </h2>
        <div className="networks">
          <div className="mail">
            <SocialLinks ids={['email']} size={32} />
            <button type="button" onClick={copy} title={SITE.links.email} aria-label="메일 주소 복사">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: 'visible' }}>
                <g filter="url(#pencil-mark)">
                  {copied ? (
                    <path d="M4.2 12.6 Q7 15.4 9.2 18 Q14 10.4 20.6 5.2" />
                  ) : (
                    <>
                      <path d="M8.4 8.2 L20.4 7.8 L20.8 20.4 L8.6 20.8 Z" />
                      <path d="M15.6 4.8 L15.4 3.4 L3.4 3.6 L3.6 15.6 L5 15.4" />
                    </>
                  )}
                </g>
              </svg>
              <span role="status" className="hand">
                {copied ? '복사했습니다.' : ''}
              </span>
            </button>
          </div>
          <SocialLinks ids={['github', 'velog', 'linkedin']} size={32} />
        </div>
      </div>
    </section>
  );
}
