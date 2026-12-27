import type { Metadata } from 'next';
import Portfolios from './Portfolios';

// 사이트 주인이 회사별로 낸 포트폴리오를 관리하는 곳입니다. 검색, 메뉴, 사이트맵에 나오지 않습니다.
// 회사 목록은 빌드한 파일에 담지 않고, 토큰을 확인한 뒤에 브라우저가 저장소에서 읽습니다.
export const metadata: Metadata = { title: '포트폴리오 관리', robots: { index: false, follow: false } };

export default function PortfoliosPage() {
  return <Portfolios />;
}
