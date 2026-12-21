import type { Metadata } from 'next';
import PostsLibrary from '@/components/PostsLibrary';
import copy from '@/data/page-copy.json';
import { crossListed, getPosts, getPublished, toSummary } from '@/lib/content';

export const metadata: Metadata = {
  title: '글 서랍',
  description: '그동안 쓴 개발 글과 회고를 한 화면에 모두 펼쳐 두었어요. 태그, 최근 글, 많이 읽힌 글로 골라 읽을 수 있습니다.',
};

/** 글 탭의 더 보기가 여는 넓은 페이지. 글 탭과 같은 글을 같은 묶음으로 나눠, 왼쪽 목차 없이 화면 전체에 펼칩니다. */
export default function AllPostsPage() {
  const posts = [...getPublished().map(toSummary), ...crossListed(getPosts())].filter((post) => post.category === 'article' || post.category === 'journal');
  return <PostsLibrary posts={posts} copy={copy['/posts/all']} />;
}
