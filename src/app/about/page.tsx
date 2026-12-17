import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/data/site';

/** 소개는 첫 화면 아래로 옮겼습니다. 예전 주소로 들어온 사람을 그곳으로 보냅니다. */
export const metadata: Metadata = {
  title: '소개',
  description: SITE.description,
  alternates: { canonical: '/' },
  robots: { index: false },
};

export default function AboutRedirect() {
  return (
    <div className="wrap" style={{ padding: '120px 0' }}>
      <meta httpEquiv="refresh" content="0; url=/#about" />
      <script dangerouslySetInnerHTML={{ __html: "location.replace('/#about')" }} />
      <p className="muted">
        소개는 첫 화면 아래로 옮겼습니다.{' '}
        <Link href="/#about" className="arrow-link">
          바로 가기 <span className="arrow">→</span>
        </Link>
      </p>
    </div>
  );
}
