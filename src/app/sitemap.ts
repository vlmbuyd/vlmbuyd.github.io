import type { MetadataRoute } from 'next';
import { SITE, SITEMAP } from '@/data/site';
import { getPosts, getProjects, getActivities } from '@/lib/content';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string) => `${SITE.url}${p === '/' ? '/' : p + '/'}`;
  const fixed = SITEMAP.filter((s) => !s.href.includes('#')).map((s) => ({ url: u(s.href) }));
  const posts = getPosts().map((p) => ({ url: u(`/posts/${p.id}`), lastModified: new Date(p.data.date) }));
  const projects = getProjects().map((p) => ({ url: u(`/projects/${p.id}`) }));
  const acts = getActivities().map((a) => ({ url: u(`/activities/${a.id}`) }));
  return [...fixed, ...posts, ...projects, ...acts];
}
