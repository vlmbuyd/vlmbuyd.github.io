import { pages } from '@/lib/pages';
import { coverArt, smallArt } from './draw';

export const dynamic = 'force-static';

const name = (src: string) => src.split('/').pop()!;
export const generateStaticParams = () => pages().flatMap((p) => [{ file: name(p.art) }, { file: name(p.cover) }]);

/** 링크 카드의 그림. 글마다 작은 PNG 와 큰 WebP 가 한 장씩 있습니다. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const page = pages().find((p) => name(p.art) === file || name(p.cover) === file);
  if (!page) return new Response(null, { status: 404 });
  const small = name(page.art) === file;
  const image = await (small ? smallArt(page.drawing) : coverArt(page.drawing));
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': small ? 'image/png' : 'image/webp' } });
}
