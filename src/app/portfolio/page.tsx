import type { Metadata } from 'next';
import KnotPortfolio from './KnotPortfolio';
import PortfolioSoon from './PortfolioSoon';
import { PORTFOLIO_OPEN } from '@/data/site';

export const metadata: Metadata = {
  title: '포트폴리오',
  description: '제품을 아끼는 프로덕트 엔지니어 김예안이 회의 기록 서비스 knot를 기획하고 개발하며 풀어 온 문제와 검증 과정을 소개합니다.',
  // 다시 다듬는 동안에는 검색에 걸리지 않게 둡니다.
  ...(PORTFOLIO_OPEN ? {} : { robots: { index: false, follow: true } }),
};

/** 다시 다듬는 동안 배포한 사이트에서는 안내만 보이고, 개발 서버에서는 본문이 그대로 보입니다. */
export default function PortfolioPage() {
  if (!PORTFOLIO_OPEN) {
    return (
      <div className="wrap" style={{ paddingBlock: 'clamp(64px, 10vw, 128px)' }}>
        <h1 className="sr-only">포트폴리오</h1>
        <PortfolioSoon />
      </div>
    );
  }
  return <KnotPortfolio />;
}
