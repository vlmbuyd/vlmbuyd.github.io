import type { Metadata } from 'next';
import KnotPortfolio from './KnotPortfolio';

export const metadata: Metadata = {
  title: '포트폴리오',
  description: '프론트엔드에 집중하는 프로덕트 엔지니어 김예안이 회의 기록 서비스 knot을 기획하고 개발하며 풀어 온 문제와 검증 과정을 소개합니다.',
};

export default function PortfolioPage() {
  return <KnotPortfolio />;
}
