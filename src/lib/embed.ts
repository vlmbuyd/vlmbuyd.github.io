/**
 * 외부 자료를 이 페이지 안에서 바로 볼 수 있는 주소로 바꿉니다.
 * 바꿀 수 없는 주소면 undefined를 돌려주고, 그때는 새 탭 링크만 둡니다.
 */
export type View =
  | { type: 'youtube'; id: string }
  | { type: 'figma' }
  | { type: 'drive' }
  | { type: 'iframe'; src?: string }
  | { type: 'doc'; file: string; lang?: string }
  | { type: 'pdf'; src?: string }
  | { type: 'image'; src: string; alt?: string };

export function youtubeId(href: string) {
  const m = href.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  return m?.[1];
}

export function embedSrc(view: View, href = ''): { src: string; ratio: string } | undefined {
  switch (view.type) {
    case 'youtube':
      return { src: `https://www.youtube-nocookie.com/embed/${view.id}?autoplay=1&rel=0&modestbranding=1`, ratio: '16 / 9' };
    case 'figma':
      return { src: `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(href)}`, ratio: '16 / 10' };
    case 'drive': {
      const file = href.match(/file\/d\/([\w-]+)/)?.[1];
      if (file) return { src: `https://drive.google.com/file/d/${file}/preview`, ratio: '4 / 3' };
      const id = href.match(/folders\/([\w-]+)/)?.[1];
      return id ? { src: `https://drive.google.com/embeddedfolderview?id=${id}#grid`, ratio: '16 / 10' } : undefined;
    }
    case 'pdf': {
      const src = view.src ?? href;
      const file = src.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
      return { src: file ? `https://drive.google.com/file/d/${file}/preview` : `${src}#view=FitH`, ratio: '4 / 3' };
    }
    case 'iframe':
      return { src: view.src ?? href, ratio: '16 / 10' };
    default:
      return undefined;
  }
}
