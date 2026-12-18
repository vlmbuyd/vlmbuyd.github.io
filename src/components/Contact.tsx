/**
 * 연락 수단. 면접관도 보는 자리라 움직임은 차분하게 둡니다.
 * 손으로 그린 봉투가 펜으로 그려지듯 나타나고, 마우스를 올리면 꿈틀거립니다.
 * 메일 아이콘은 바로 메일 쓰기 창을 엽니다.
 */
import clsx from 'clsx';
import Doodle from './Doodle';
import SocialLinks from './SocialLinks';
import { SITE } from '@/data/site';
import '@/styles/contact.css';

export default function Contact({ size = 'page', id = 'contact' }: { size?: 'page' | 'compact'; id?: string }) {
  return (
    <section className={clsx('contact', 'wrap', `contact--${size}`)} id={id} aria-labelledby={`${id}-title`}>
      <a className="postcard dance-on-hover boil-on-hover" href={`mailto:${SITE.links.email}`} aria-label="메일 보내기" data-ph="contact_email" data-draw="">
        <Doodle name="letter" ink="var(--graphite)" paper="var(--paper-raised)" tint="var(--accent)" weight={4} draw boil="hover" className="dancer" />
      </a>
      <div className="channels" data-reveal="">
        <h2 id={`${id}-title`} className="hand">
          읽어 주셔서 감사합니다.
        </h2>
        <div className="networks">
          <SocialLinks ids={['email', 'github', 'velog', 'linkedin']} size={32} />
        </div>
      </div>
    </section>
  );
}
