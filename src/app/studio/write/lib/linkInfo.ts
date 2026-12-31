/**
 * 붙여 넣은 주소의 제목, 설명, 그림을 읽습니다.
 * 내 블로그 글은 글 목록에서, 다른 사이트는 Mac 앱이 그 페이지를 받아 읽습니다. 웹 편집기에서는 브라우저가 다른 사이트를 읽지 못하게 막습니다.
 */
import type { JSONContent } from '@tiptap/core';
import { CATEGORY_META, SITE } from '@/data/site';
import { desktop } from '@/lib/desktop';
import { knownPages } from '@/lib/pageIndex';
import { pageFinder, pagePath, type PageInfo } from '@/lib/pageLinks';
import type { PostIndex } from '../Writer';

export type LinkInfo = { href: string; title: string; description: string; site: string; own?: boolean; photo?: string; image?: File };

/** 글이 주소 하나뿐이면 그 주소 */
export function oneUrl(text: string) {
  const raw = text.trim();
  if (!/^https?:\/\/[^\s<>"]+$/i.test(raw)) return '';
  try {
    const url = new URL(raw);
    return url.hostname.includes('.') || url.hostname === 'localhost' ? raw : '';
  } catch {
    return '';
  }
}

export function ownPost(url: string, posts: PostIndex[]) {
  let u: URL;
  try {
    u = new URL(url, SITE.url);
    if (u.origin !== new URL(SITE.url).origin) return;
    const slug = /^\/posts\/([^/]+)\/?$/.exec(decodeURIComponent(u.pathname).normalize('NFC'))?.[1];
    return posts.find((p) => p.slug === slug && p.path.startsWith('content/posts/'));
  } catch {}
}

/** 링크로 걸 수 있는 내 페이지. 배포된 목록에 방금 올린 글을 더하고, 지금 쓰는 글과 지운 글은 뺍니다. */
export function ownPages(posts: PostIndex[], pages = knownPages()): PageInfo[] {
  const find = pageFinder(pages);
  const mine = posts.filter((p) => p.path.startsWith('content/posts/') && p.title).map((p): PageInfo => {
    const href = `/posts/${p.slug}/`;
    const page = find(href);
    return page ? { ...page, title: p.title } : { href, kind: 'post', label: CATEGORY_META[p.category as keyof typeof CATEGORY_META]?.label ?? '글', title: p.title, description: '', date: p.date.slice(0, 10).replaceAll('-', '.'), art: '', cover: '' };
  });
  return [...(posts.length ? mine : pages.filter((p) => p.kind === 'post')), ...pages.filter((p) => p.kind !== 'post')];
}

export function ownPage(url: string, pages: PageInfo[]) {
  const path = pagePath(url);
  return path ? pages.find((p) => pagePath(p.href) === path) : undefined;
}

const bare = (text: string) => text.toLowerCase().replace(/\s+/g, '');
/** 제목, 주소, 종류의 이름으로 찾습니다. */
export function findPages(query: string, pages: PageInfo[], limit = 40) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return pages.filter((p) => { const all = bare(p.title + p.label + pagePath(p.href)); return words.every((w) => all.includes(w)); }).slice(0, limit);
}

/** 저장해 둔 글을 바꾸지 않도록 필요한 순간에만 읽는 함수를 넘겨받습니다. */
export async function linkInfo(url: string, posts: PostIndex[], read: (path: string) => Promise<{ description: string; photo?: string }>, withImage = false): Promise<LinkInfo> {
  const post = ownPost(url, posts);
  if (post) {
    const more = withImage ? await read(post.path).catch(() => undefined) : undefined;
    return { href: `/posts/${post.slug}/`, title: post.title, description: more?.description ?? '', site: '', own: true, photo: more?.photo };
  }
  if (!desktop) throw new Error('다른 사이트의 제목은 Mac 앱에서만 읽을 수 있어요. 주소는 그대로 남겨 뒀어요.');
  const found = await window.studio.link(url, withImage);
  if ('error' in found) throw new Error(found.error);
  const clean = (text: string) => {
    // 받은 글자는 그리지 않고 글자로만 풀어 씁니다.
    const el = document.createElement('textarea');
    el.innerHTML = text;
    return el.value.replace(/\s+/g, ' ').trim();
  };
  const title = clean(found.title).slice(0, 160);
  if (!title) throw new Error('이 페이지에는 제목이 없어요. 주소는 그대로 남겨 뒀어요.');
  const { image } = found;
  return {
    href: url,
    title,
    description: clean(found.description).slice(0, 140),
    site: clean(found.site).slice(0, 60) || new URL(url).hostname.replace(/^www\./, ''),
    image: image && new File([image.bytes as BlobPart], 'link', { type: image.type }),
  };
}

/** 링크 카드. 블로그가 이미 그릴 줄 아는 인용 상자 안에 그림, 제목 링크, 설명을 차례로 넣습니다. */
export function linkCard({ href, title, description, site }: LinkInfo, src?: string): JSONContent {
  const link = { type: 'link', attrs: { href } };
  const lines: JSONContent[] = [{ type: 'text', text: title, marks: [link] }];
  for (const text of [description, site]) if (text) lines.push({ type: 'hardBreak' }, { type: 'text', text });
  return {
    type: 'blockquote',
    content: [
      ...(src ? [{ type: 'paragraph', content: [{ type: 'image', attrs: { src, alt: `${title} 미리보기`, photo: { width: 60, align: 'left' } } }] }] : []),
      { type: 'paragraph', content: lines },
    ],
  };
}
