import type { ReactNode } from 'react';
import BrandIcon from '@/components/BrandIcon';
import CopyMail from '@/components/CopyMail';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import SocialLinks from '@/components/SocialLinks';
import copy from '@/data/page-copy.json';
import { SITE } from '@/data/site';
import NightHill from './NightHill';
import NightSky from './NightSky';
import Torn, { tornClip } from './Torn';
import s from './night.module.css';

const text = copy['/about'];

/**
 * 읽어 주셔서 감사하다는 인사와 연락처, 그 아래로 이어지는 밤 언덕. 소개 페이지와 첫 화면이 같은 끝으로 만납니다.
 * 글은 소개 페이지의 문구 하나를 함께 쓰므로 글 고치기 표시(data-page-field)는 소개 페이지에만 답니다.
 * children 은 위 구역과 만나는 찢은 종이 끝입니다. top 을 주면 이 구역의 위쪽도 찢긴 모양으로 오려 냅니다.
 */
export default function NightClosing({ children, top, shared }: { children?: ReactNode; top?: number; shared?: boolean }) {
  const field = (key: '맺음 인사' | '맺음') => <span data-page-field={shared ? undefined : key}>{lineBreaks(text[key])}</span>;
  return (
    <section className={s.night} id="contact" aria-label="맺음말" style={tornClip(top, 64)}>
      {children}
      <NightSky />
      <div className={s.closing} data-reveal="">
        <h2>{field('맺음 인사')}</h2>
        <p>{field('맺음')}</p>
        <CopyMail className={s.mail} data-ph="contact_email">
          <SketchFrame seed="about:mail" radius={16} className={s.mailFrame} />
          <BrandIcon id="email" size={26} />
          {SITE.links.email}
        </CopyMail>
        <SocialLinks ids={['github', 'velog', 'linkedin']} size={28} className={s.channels} />
      </div>
      <NightHill />
      <Torn seed={64} side="bottom" />
    </section>
  );
}
