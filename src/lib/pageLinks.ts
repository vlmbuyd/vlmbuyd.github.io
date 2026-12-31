/**
 * 글 속에서 내 블로그의 다른 페이지(글, 컨셉 맵, 시리즈, 프로젝트, 활동)로 가는 링크를 카드로 보여 줍니다.
 *
 * 마크다운에는 보통 링크 바로 뒤에 주석 하나를 붙여 적고, 한 문단에 링크만 둡니다.
 *   [글 제목](/posts/{주소}/)<!--link:small-->   그림이 작게 놓인 한 줄 카드
 *   [글 제목](/posts/{주소}/)<!--link:big-->     그림이 크게 놓인 카드
 *   [지도 제목](/maps/{주소}/)<!--link:map-->    그 자리에서 움직여 보는 컨셉 맵
 * 주석을 모르는 곳에서도 보통 링크로 보이고, 글 주소나 제목을 바꾸면 다른 링크와 똑같이 함께 고쳐집니다(postRefs.ts).
 *
 * 설명과 그림은 글에 옮겨 적지 않고 그릴 때 페이지 목록에서 찾습니다. 서버는 lib/pages.ts, 브라우저는 lib/pageIndex.ts 가 목록을 줍니다.
 * 블로그 렌더러와 글쓰기 편집기가 이 파일의 함수로 같은 카드를 그립니다.
 */
import type { Token, Tokens } from 'marked';

export type PageLook = 'small' | 'big' | 'map';
export type PageLinkAttrs = { href: string; title: string; look: PageLook };

export type PageInfo = {
  /** 이 블로그 안의 주소. /posts/{주소}/ */
  href: string;
  kind: 'post' | 'map' | 'series' | 'project' | 'activity' | 'open-source';
  /** 카드에 적는 종류의 이름 */
  label: string;
  title: string;
  description: string;
  date?: string;
  /** 바탕이 비치는 작은 그림 (PNG) */
  art: string;
  /** 큰 카드의 그림 */
  cover: string;
  /** 컨셉 맵이면 지도 내용이 있는 자리와 지도 칸의 비율 */
  map?: { src: string; ratio: number };
};

const SITE_URL = 'https://vlmbuyd.github.io';
const LOOK = /^<!--link:(small|big|map)-->$/;
export const lookMark = (look: PageLook) => `<!--link:${look}-->`;

/** 이 블로그 안의 주소를 비교하기 좋게 다듬습니다. 다른 사이트의 주소면 빈 글자입니다. */
export function pagePath(href: string) {
  try {
    const url = new URL(href, SITE_URL);
    if (url.origin !== SITE_URL) return '';
    const path = decodeURIComponent(url.pathname).normalize('NFC').replace(/\/+$/, '');
    return path || '/';
  } catch {
    return '';
  }
}

export const isMapPath = (href: string) => /^\/maps\/[^/]+$/.test(pagePath(href));

const blank = (t: Token) => t.type === 'br' || (t.type === 'text' && !t.raw.trim());

/** 문단이 카드로 보일 링크만으로 되어 있으면 그 링크들. 문장 속의 링크는 카드가 되지 않습니다. */
export function readPageLinks(tokens: Token[] | undefined): PageLinkAttrs[] | null {
  const out: PageLinkAttrs[] = [];
  const list = (tokens ?? []).filter((t) => !blank(t));
  for (let i = 0; i < list.length; i += 2) {
    const link = list[i] as Tokens.Link;
    const look = list[i + 1]?.type === 'html' && LOOK.exec(list[i + 1].raw.trim())?.[1];
    if (link.type !== 'link' || !look || !pagePath(link.href)) return null;
    out.push({ href: link.href, title: plain(link.tokens) || link.text, look: look as PageLook });
  }
  return out.length ? out : null;
}

const plain = (tokens: Token[] = []): string => tokens.map((t) => ('tokens' in t && t.tokens ? plain(t.tokens) : 'text' in t ? String(t.text) : '')).join('');

const NAMED: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const esc = (s: string) => s.replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => NAMED[e]).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8.5 5.6C12 6.2 15 6.2 18.4 5.7c-.5 3.4-.5 6.4.1 9.8"/></svg>';

/** 카드 하나의 HTML. 목록에 없는 페이지(방금 올려 아직 배포되지 않은 글)는 제목만 있는 카드로 그립니다. */
export function pageLinkHtml({ href, title, look }: PageLinkAttrs, page?: PageInfo) {
  const to = esc(href);
  const name = esc(title || page?.title || href);
  if (look === 'map' && page?.map) {
    return (
      `<figure class="concept-map" data-page-link="map" data-map-src="${esc(page.map.src)}" data-map-href="${to}" data-map-title="${name}" style="--map-ratio:${page.map.ratio}">` +
      `<div class="concept-map-view"><img class="concept-map-sketch" src="${esc(page.cover)}" alt="" loading="lazy" decoding="async" /></div>` +
      `<figcaption>${name}<a href="${to}">지도 페이지로 가기${OPEN}</a></figcaption></figure>\n`
    );
  }
  const big = look !== 'small';
  const picture = page && (big ? page.cover : page.art);
  const meta = page ? [page.label, page.date].filter(Boolean).join(', ') : '';
  const drawing = page?.kind === 'map' && big ? ' data-drawn-map' : '';
  return (
    `<a class="page-card" data-page-link="${big ? 'big' : 'small'}" href="${to}">` +
    (picture ? `<span class="page-card-art"${drawing}><img src="${esc(picture)}" alt="" loading="lazy" decoding="async" /></span>` : '') +
    `<span class="page-card-text">` +
    (meta ? `<span class="page-card-meta">${esc(meta)}</span>` : '') +
    `<span class="page-card-title">${name}</span>` +
    (page?.description ? `<span class="page-card-desc">${esc(page.description)}</span>` : '') +
    `</span></a>\n`
  );
}

/** 주소로 페이지를 찾습니다. */
export function pageFinder(pages: PageInfo[]) {
  const by = new Map(pages.map((p) => [pagePath(p.href), p]));
  return (href: string) => by.get(pagePath(href));
}
