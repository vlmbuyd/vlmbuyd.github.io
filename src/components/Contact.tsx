'use client';
/**
 * 연락 수단. 면접관도 보는 자리라 움직임은 차분하게 둡니다.
 * 손으로 그린 봉투가 펜으로 그려지듯 나타나고, 마우스를 올리면 꿈틀거립니다.
 */
import { useState } from 'react';
import clsx from 'clsx';
import Doodle from './Doodle';
import BrandIcon from './BrandIcon';
import { CONTACTS, SITE } from '@/data/site';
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
            <a href={`mailto:${SITE.links.email}`} data-ph="contact_email">
              <BrandIcon id="email" size={20} /> Email
            </a>
            <button type="button" onClick={copy} title={SITE.links.email} aria-label="메일 주소 복사">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {copied ? (
                  <path d="m4 13 5 5L21 5" />
                ) : (
                  <>
                    <rect x="8" y="8" width="13" height="13" rx="2" />
                    <path d="M15 5q0-2-2-2H5q-2 0-2 2v9q0 2 2 2" />
                  </>
                )}
              </svg>
              <span role="status" className="hand">
                {copied ? '복사했습니다.' : ''}
              </span>
            </button>
          </div>
          {CONTACTS.filter((c) => c.href).map((c) => (
            <a key={c.id} href={c.href} target="_blank" rel="noopener me" data-ph={`contact_${c.id}`}>
              <BrandIcon id={c.id} size={20} /> {c.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
