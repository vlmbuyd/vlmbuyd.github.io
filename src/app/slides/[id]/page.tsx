import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDecks, inkSlide } from '@/lib/slides';
import { renderMarkdown } from '@/lib/markdown';
import { isNote, makeLinkResolver } from '@/lib/content';
import { sharePreview } from '@/data/site';
import Deck from '../Deck';

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => getDecks().map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const deck = getDecks().find((d) => d.id === id);
  // 검색에는 슬라이드 대신 글이 나오게 합니다.
  const title = deck ? `${deck.post.data.title} 발표` : undefined;
  return deck && title ? { title, alternates: { canonical: `/posts/${deck.post.id}/` }, robots: { index: false }, ...sharePreview(title) } : {};
}

export default async function SlidesPage({ params }: Props) {
  const { id } = await params;
  const deck = getDecks().find((d) => d.id === id);
  if (!deck) notFound();
  const resolve = makeLinkResolver();
  const { html } = await renderMarkdown(deck.post.body, { breaks: true, parts: isNote(deck.post), resolveLink: (href) => resolve(href).href ?? href });
  return (
    <>
      {/* 발표하는 동안에는 블로그의 머리말과 바닥글, 떠다니는 단추를 모두 치웁니다. */}
      <style>{'body>:is(header,footer),[data-quick-dock]{display:none}html,body{overflow:hidden;overscroll-behavior:none}'}</style>
      <Deck
        id={id}
        title={deck.post.data.title}
        back={`/posts/${deck.post.id}`}
        slides={await Promise.all(deck.slides.map(inkSlide))}
        note={<div className="prose study-parts" dangerouslySetInnerHTML={{ __html: html }} />}
      />
    </>
  );
}
