import { SITE } from '@/data/site';
import { getPublished } from '@/lib/content';

export const dynamic = 'force-static';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function GET() {
  const items = getPublished()
    .map((p) => {
      const link = `${SITE.url}/posts/${p.id}/`;
      return `<item><title>${esc(p.data.title)}</title><link>${link}</link><guid>${link}</guid><description>${esc(p.data.description ?? '')}</description><pubDate>${new Date(p.data.date).toUTCString()}</pubDate>${(p.data.tags ?? []).map((t: string) => `<category>${esc(t)}</category>`).join('')}</item>`;
    })
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(SITE.title)}</title><link>${SITE.url}</link><description>${esc(SITE.description)}</description><language>ko</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
