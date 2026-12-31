import { desktop } from '@/lib/desktop';
import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/nanum-pen-script/400.css';
import '@fontsource/gaegu/400.css';
import '@fontsource/gowun-batang/400.css';
import '@fontsource-variable/jetbrains-mono';
import '@ds/tokens.css';
import '@/styles/global.css';
import '@/styles/photo-previews.css';
import '@/styles/torn-paper.css';
import '@/styles/prose.css';
import '@/styles/photo-reader.css';
import '@/styles/viewer.css';
import '@/styles/concept-map.css';
import '@/styles/page-link.css';
import PencilDefs from '@/components/PencilDefs';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Viewer from '@/components/Viewer';
import ConceptMaps from '@/components/ConceptMaps';
import SiteEffects from '@/components/SiteEffects';
import ScrollMemory from '@/components/ScrollMemory';
import SkyVisitors from '@/components/SkyVisitors';
import QuickNote from '@/components/QuickNote';
import NavProgress from '@/components/NavProgress';
import Toaster from '@/components/Toast';
import { DEFAULT_OPEN_GRAPH, SITE } from '@/data/site';
import { THEMES } from '@ds/tokens';
import { ASSET_FALLBACK_STYLE, ASSET_RECOVERY_SCRIPT } from '@/lib/asset-recovery';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.title} | 프로덕트 엔지니어의 작업과 기록`, template: `${SITE.title} | %s` },
  description: SITE.description,
  icons: {
    icon: [
      { url: '/favicon.ico?v=juneloop-clear', sizes: '16x16 32x32 48x48' },
      { url: '/favicon.svg?v=juneloop-clear', type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: { url: '/apple-touch-icon.png?v=juneloop-clear', sizes: '180x180' },
  },
  alternates: { types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: DEFAULT_OPEN_GRAPH,
  twitter: { card: 'summary_large_image' },
};

/**
 * 고른 테마를 그리기 전에 먼저 적용해, 페이지를 옮기거나 새로 불러와도 깜빡이지 않게 합니다.
 * 처음 오는 사람은 늘 먹빛(dark)이고, 남색(navy)을 고른 뒤부터 그 선택을 기억합니다. 예전에 밝은 화면(light)을 고른 기록은 남색으로 잇습니다.
 */
const THEME_SCRIPT = `(function(){var d=document.documentElement;d.classList.remove('no-js');try{var t=localStorage.getItem('theme');if(t==='navy'||t==='light')d.dataset.theme='navy';}catch(e){}})();`;

export const viewport: Viewport = { themeColor: THEMES.dark.bg };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  if (desktop) {
    return (
      <html lang="ko" data-theme="dark" style={{ '--header-h': '0px' } as React.CSSProperties}>
        <body>
          <PencilDefs />
          <main id="main">{children}</main>
          <Viewer />
          <ConceptMaps />
        </body>
      </html>
    );
  }
  return (
    <html lang="ko" data-theme="dark" className="no-js" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <style dangerouslySetInnerHTML={{ __html: ASSET_FALLBACK_STYLE }} />
        <script dangerouslySetInnerHTML={{ __html: ASSET_RECOVERY_SCRIPT }} />
      </head>
      <body>
        <PencilDefs />
        <NavProgress />
        <a className="skip" href="#main">
          본문으로 건너뛰기
        </a>
        <Header />
        <QuickNote>
          <main id="main">{children}</main>
        </QuickNote>
        <Footer />
        <Viewer />
        <ConceptMaps />
        <SiteEffects />
        <ScrollMemory />
        <SkyVisitors />
        <Toaster />
      </body>
    </html>
  );
}
