'use client';
/**
 * 연락 수단. 면접관도 보는 자리라 움직임은 차분하게 둡니다.
 * 손으로 그린 봉투가 펜으로 그려지듯 나타나고, 마우스를 올리면 꿈틀거립니다.
 */
import { useState } from 'react';
import clsx from 'clsx';
import Doodle from './Doodle';
import PluckLine from './PluckLine';
import BrandIcon from './BrandIcon';
import { CONTACTS, SITE } from '@/data/site';
import { vars } from '@/lib/css';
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
      <div className="intro">
        <span className="eyebrow" data-reveal="">
          Contact
        </span>
        <h2 id={`${id}-title`} data-reveal="" style={vars({ '--d': 1 })}>
          <span className="serif">
            Say <em>hello,</em>
          </span>
          <span className="ko">어떤 이야기든 반갑습니다.</span>
        </h2>
        <p className="muted lead" data-reveal="" style={vars({ '--d': 2 })}>
          함께 일하는 이야기, 글에 대한 의견, 작은 질문까지 편하게 연락 주세요. 가장 빠른 길은 메일입니다.
        </p>
        <div className="art dance-on-hover" data-draw="" aria-hidden="true">
          <Doodle name="letter" ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={4} draw boil="always" className="dancer" />
        </div>
      </div>

      <ul className="list">
        {CONTACTS.map((c, i) => (
          <li key={c.id} data-reveal="" style={vars({ '--d': i })}>
            <PluckLine tone="quiet" />
            <div className="row">
              <a className="channel" href={c.href} {...(c.id === 'email' ? {} : { target: '_blank', rel: 'noopener me' })} data-ph={`contact_${c.id}`}>
                <span className="glyph">
                  <BrandIcon id={c.id as 'email'} size={24} />
                </span>
                <span className="label mono">{c.label}</span>
                <span className="value">{c.value}</span>
                <span className="note">{c.note}</span>
                <span className="arrow" aria-hidden="true">
                  {c.id === 'email' ? '→' : '↗'}
                </span>
              </a>
              {c.id === 'email' && (
                <button type="button" className={clsx('copy', copied && 'is-done')} onClick={copy} aria-label="메일 주소 복사">
                  <span className="copy-idle">복사</span>
                  <span className="copy-done hand">복사했어요!</span>
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
