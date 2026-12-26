import '@fontsource-variable/hahmlet';
import '@fontsource-variable/chivo-mono';
import type { Metadata } from 'next';
import { getAlbum } from '@/lib/album';
import Editor from './Editor';

// 사이트 주인이 사진첩에 사진을 더하고 고치는 곳입니다. 검색에 나오지 않고, 연결한 사람에게만 사진첩에서 가는 길이 보입니다.
export const metadata: Metadata = { title: '사진첩 편집', robots: { index: false, follow: false } };

export default function AlbumEditPage() {
  const thumbs = Object.fromEntries(getAlbum().photos.map((p) => [p.src, { url: p.thumb, w: p.w, h: p.h }]));
  return (
    <>
      <style>{`html:not(.no-js) body>:is(header,footer),html:not(.no-js) [data-quick-dock]{display:none}`}</style>
      <Editor thumbs={thumbs} />
    </>
  );
}
