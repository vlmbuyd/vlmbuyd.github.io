import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/nanum-pen-script/400.css';
import '@fontsource/gowun-batang/400.css';
import '@fontsource-variable/jetbrains-mono';
import '@ds/tokens.css';
import '@/styles/global.css';
import '@/styles/prose.css';
import '@/styles/viewer.css';
import PencilDefs from '@/components/PencilDefs';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Viewer from '@/components/Viewer';
import SiteEffects from '@/components/SiteEffects';
import ScrollMemory from '@/components/ScrollMemory';
import { SITE } from '@/data/site';
import { THEMES } from '@ds/tokens';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.title} | 프로덕트 엔지니어의 작업과 기록`, template: `${SITE.title} | %s` },
  description: SITE.description,
  icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.png' },
  alternates: { types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: { type: 'website', locale: SITE.locale, siteName: SITE.title },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: THEMES.dark.bg };

/** 저장해 둔 화면 밝기를 그리기 전에 먼저 적용해 깜빡임을 막습니다. */
const themeScript = `(() => {
  const saved = localStorage.getItem('theme');
  document.documentElement.dataset.theme = saved === 'light' ? 'light' : 'dark';
  document.documentElement.classList.remove('no-js');
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="dark" className="no-js" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <PencilDefs />
        <a className="skip" href="#main">
          본문으로 건너뛰기
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Viewer />
        <SiteEffects />
        <ScrollMemory />
      </body>
    </html>
  );
}
