import type { Metadata } from 'next';
import PostsBrowser from '@/components/PostsBrowser';
import { crossListed, getPosts, getPublished, toSummary } from '@/lib/content';

export const metadata: Metadata = {
  title: '글',
  description: '만들며 부딪히고 파고든 이야기와, 그 시간을 지나며 오래 남은 마음을 모아 둔 곳입니다.',
};

export default function PostsPage() {
  // 서재의 감상평처럼 글 목록에 없는 글도, 회고에 함께 꽂아 두기로 한 것(alsoIn)은 카드로 더합니다.
  return (
    <>
      <PostsBrowser posts={[...getPublished().map(toSummary), ...crossListed(getPosts())]} />
    </>
  );
}
