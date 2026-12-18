import OwnerEdit from '@/components/OwnerEdit';
import type { Metadata } from 'next';
import PostsBrowser from '@/components/PostsBrowser';
import { getPublished, toSummary } from '@/lib/content';

export const metadata: Metadata = {
  title: '글',
  description: '만들며 부딪히고 파고든 이야기와, 그 시간을 지나며 오래 남은 마음을 모아 둔 곳입니다.',
};

export default function PostsPage() {
  return (
    <>
      <OwnerEdit write={{ category: 'article', label: '새 글' }} />
      <PostsBrowser posts={getPublished().map(toSummary)} />
    </>
  );
}
