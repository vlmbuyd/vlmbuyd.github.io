import '@fontsource-variable/hahmlet';
import '@fontsource-variable/chivo-mono';
import type { Metadata } from 'next';
import copy from '@/data/page-copy.json';
import { getAlbum } from '@/lib/album';
import Album from './Album';

const text = copy['/album'];

export const metadata: Metadata = {
  title: '사진첩',
  description: text['소개'],
  alternates: { canonical: '/album/' },
};

export default function AlbumPage() {
  return (
    <>
      {/* 블로그와 따로 선 화면입니다. 머리말과 바닥글을 두지 않고, 스크롤은 사진을 넘기는 데 씁니다. 스크립트가 꺼진 곳에서는 블로그 틀 그대로 둡니다. */}
      <style>{`html:not(.no-js) body>:is(header,footer),html:not(.no-js) [data-quick-dock]{display:none}html:not(.no-js),html:not(.no-js) body{overflow:hidden;overscroll-behavior:none}`}</style>
      <Album data={getAlbum()} text={text} />
    </>
  );
}
