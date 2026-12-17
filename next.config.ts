import type { NextConfig } from 'next';

/** GitHub Pages에 올릴 정적 사이트로 빌드합니다. 결과물은 out 폴더에 생깁니다. */
const config: NextConfig = {
  // 개발 서버가 한글 경로를 인코딩 상태로 대조하지 않도록 정적 내보내기는 빌드에만 적용한다.
  output: process.env.NODE_ENV === 'development' ? undefined : 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
