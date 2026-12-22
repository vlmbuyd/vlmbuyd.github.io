import type { Metadata } from 'next';
import Link from 'next/link';

/** 활동은 첫 화면의 걸어온 길로 합쳤습니다. 예전 주소로 들어온 사람을 그곳으로 보냅니다. 활동 하나하나의 페이지는 그대로 있습니다. */
export const metadata: Metadata = {
  title: '걸어온 길',
  description: '활동 기록은 첫 화면의 걸어온 길에 있습니다.',
  alternates: { canonical: '/' },
  robots: { index: false },
};

export default function ActivitiesRedirect() {
  return (
    <div className="wrap" style={{ padding: '120px 0' }}>
      <meta httpEquiv="refresh" content="0; url=/#path" />
      <script dangerouslySetInnerHTML={{ __html: "location.replace('/#path')" }} />
      <p className="muted">
        활동 기록은 첫 화면의 걸어온 길로 옮겼습니다.{' '}
        <Link href="/#path" className="arrow-link">
          바로 가기 <span className="arrow">→</span>
        </Link>
      </p>
    </div>
  );
}
