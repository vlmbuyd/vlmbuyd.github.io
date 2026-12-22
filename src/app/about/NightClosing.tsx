import BrandIcon from '@/components/BrandIcon';
import CopyMail from '@/components/CopyMail';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import SocialLinks from '@/components/SocialLinks';
import copy from '@/data/page-copy.json';
import { SITE } from '@/data/site';
import NightHill from './NightHill';
import NightSky from './NightSky';
import s from './night.module.css';

const text = copy['/about'];

/**
 * 읽어 주셔서 감사하다는 인사와 연락처, 그 아래로 이어지는 밤 언덕. 소개 페이지와 첫 화면이 같은 끝으로 만납니다.
 * 글은 소개 페이지의 문구 하나를 함께 쓰므로 글 고치기 표시(data-page-field)는 소개 페이지에만 답니다.
 * 위아래는 선으로 자르지 않습니다. 첫 화면에서는 바탕이 그대로 밤하늘로 스며들고, 종이 구역 다음(from="paper")에서는 해가 지듯 종이색이 어두워집니다.
 * 아래쪽 풀밭은 바닥글의 바탕으로 천천히 녹습니다.
 */
export default function NightClosing({ from, shared }: { from?: 'paper'; shared?: boolean }) {
  const field = (key: '맺음 인사' | '맺음') => <span data-page-field={shared ? undefined : key}>{lineBreaks(text[key])}</span>;
  return (
    <section className={s.night} id="contact" aria-label="맺음말" data-from={from}>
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
    </section>
  );
}
