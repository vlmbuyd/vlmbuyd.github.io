import type { Metadata } from 'next';
import Portfolios from './Portfolios';

// 사이트 주인이 회사별로 낸 포트폴리오를 관리하는 곳입니다. 검색, 메뉴, 사이트맵에 나오지 않습니다.
// 회사 목록은 빌드한 파일에 담지 않고, 토큰을 확인한 뒤에 브라우저가 저장소에서 읽습니다.
// 토큰이 없는 사람은 첫 화면으로 보냅니다. 탭에 이 페이지의 이름이 보이지 않도록 제목은 블로그 기본 제목을 그대로 씁니다.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PortfoliosPage() {
  return <Portfolios />;
}
