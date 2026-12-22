import type { Metadata } from 'next';
import Link from 'next/link';
import Doodle from '@/components/Doodle';
import s from '../not-found.module.css';

/**
 * 임시 조치: 소개 페이지를 새로 만드는 동안 배포한 사이트에서는 준비 중 안내만 보여 줍니다.
 * 원래 화면을 이루던 InkPortrait, NightHill, about.module.css, src/data/about.ts 는 그대로 두었습니다.
 * 새 소개 페이지가 올라오면 이 파일이 통째로 바뀝니다.
 */
export const metadata: Metadata = {
  title: '소개',
  description: '소개 페이지를 새로 다듬고 있습니다.',
  alternates: { canonical: '/about/' },
  // 준비 중인 동안에는 검색에 걸리지 않게 둡니다.
  robots: { index: false, follow: true },
};

export default function AboutPage() {
  return (
    <section className={`wrap ${s.nf}`} data-draw="">
      <Doodle name="pencil" ink="var(--graphite)" paper="var(--paper-raised)" tint="var(--pencil-ochre)" accent="var(--accent)" draw boil="always" className={s.doodle} />
      <p className={`hand ${s.note}`}>소개 페이지를 연필로 다시 그리고 있습니다.</p>
      <h1 className={`serif ${s.small}`}>준비 중입니다</h1>
      <p className={s.desc}>
        조금 더 다듬은 뒤에 이 자리에 다시 열어 두겠습니다.
        <br />
        그동안 처음 화면에서 다른 이야기를 둘러봐 주세요.
      </p>
      <Link href="/" className="arrow-link">
        처음으로 돌아가기 <span className="arrow">→</span>
      </Link>
    </section>
  );
}
