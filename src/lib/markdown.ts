/**
 * 빌드할 때 서버에서 쓰는 마크다운 렌더러입니다.
 * 실제 코드는 글쓰기 편집기의 미리보기와 함께 쓰려고 markdown-shared.ts 에 둡니다.
 */
import 'server-only';
import sizes from '@/data/photo-sizes.json';
import { renderMarkdown as render } from './markdown-shared';

export * from './markdown-shared';

/** 컴포넌트가 직접 그리는 사진의 너비와 높이. 모르는 사진이면 아무것도 적지 않습니다. */
export function photoSize(src: string): { width?: number; height?: number } {
  const size = (sizes as unknown as Record<string, [number, number]>)[src];
  return size ? { width: size[0], height: size[1] } : {};
}

/** 사진이 뜨기 전에도 제 크기만큼 자리를 비워 두어, 글이 밀려 내려가지 않게 크기를 적습니다(prose.css 의 data-size). */
function reserve(html: string) {
  return html.replace(/<img src="([^"]+)"/g, (tag, src: string) => {
    const size = (sizes as unknown as Record<string, [number, number]>)[decodeURI(src)];
    return size ? `${tag} data-size style="--w:${size[0]};--h:${size[1]}"` : tag;
  });
}

export const renderMarkdown: typeof render = async (...args) => {
  const out = await render(...args);
  return { ...out, html: reserve(out.html) };
};
