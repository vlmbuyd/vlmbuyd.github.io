import type { MetadataRoute } from 'next';
import { getBooks } from '@/lib/books';
import { SITE, SITEMAP } from '@/data/site';
import { getPosts, getProjects, getActivities, getOpenSource, getSeries } from '@/lib/content';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string) => `${SITE.url}${p === '/' ? '/' : p + '/'}`;
  const fixed = SITEMAP.filter((s) => !s.href.includes('#')).map((s) => ({ url: u(s.href) }));
  const posts = getPosts().map((p) => ({ url: u(`/posts/${p.id}`), lastModified: new Date(p.data.date) }));
  const projects = getProjects().map((p) => ({ url: u(`/projects/${p.id}`) }));
  const acts = getActivities().map((a) => ({ url: u(`/activities/${a.id}`) }));
  const openSource = getOpenSource().filter((o) => o.data.status !== 'review').map((o) => ({ url: u(`/open-source/${o.id}`), lastModified: o.data.date }));
  const series = getSeries().flatMap(({ id, data }) => [{ url: u(`/shelf/${id}`) }, ...data.maps.map((m) => ({ url: u(`/maps/${m.id}`) }))]);
  const books = getBooks().map(({ id }) => ({ url: u(`/shelf/books/${id}`) }));
  return [...fixed, ...posts, ...projects, ...acts, ...openSource, ...series, ...books];
}
