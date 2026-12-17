import type { NextConfig } from 'next';

/** GitHub Pages에 올릴 정적 사이트로 빌드합니다. 결과물은 out 폴더에 생깁니다. */
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
