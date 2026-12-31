/**
 * 붙여 넣거나 끌어다 놓은 그림을 블로그에 맞게 줄여 브라우저 안에 넣어 둡니다.
 * 긴 변을 1600px 로 맞추고 webp 로 바꿉니다. 움직이는 gif 와 svg 는 그대로 둡니다.
 */
import { newId, putImage } from './store';

const MAX = 1600;

export const DRAFT_IMAGE = 'draft-image:';

/** 이 기기에 담아 둔 그림이면 그 id. 발행한 뒤에는 주소(/images/글/id.webp)에 같은 id 가 남아 있습니다. */
export const keptId = (src = '') => src.startsWith(DRAFT_IMAGE) ? src.slice(DRAFT_IMAGE.length) : /^\/images\/[^/]+\/([0-9a-f]{12})\.\w+$/.exec(src)?.[1] ?? '';

export async function decode(file: Blob) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* 아래 방법으로 다시 해 봅니다. */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** 긴 변을 max 로 줄여 새 그림으로 다시 그립니다. 다시 그린 그림에는 찍은 곳 같은 촬영 정보가 남지 않습니다. */
export async function shrink(file: Blob, max = MAX) {
  const bmp = await decode(file);
  const w = 'naturalWidth' in bmp ? bmp.naturalWidth : bmp.width;
  const h = 'naturalHeight' in bmp ? bmp.naturalHeight : bmp.height;
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  if ('close' in bmp) bmp.close();
  // Safari 는 webp 로 못 만드는 판이 있어 jpeg 로 물러섭니다.
  let blob = await toBlob(canvas, 'image/webp', 0.84);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', 0.86);
  if (!blob) throw new Error('그림을 바꾸지 못했습니다.');
  return { blob, width: canvas.width, height: canvas.height };
}

export async function storeImage(file: File, draftId: string) {
  const id = newId();
  const keep = file.type === 'image/gif' || file.type === 'image/svg+xml';
  await putImage({ id, draftId, name: file.name, ...(keep ? { blob: file, width: 0, height: 0 } : await shrink(file)) });
  return { id, src: DRAFT_IMAGE + id };
}

export function extOf(type: string) {
  return type === 'image/webp' ? 'webp' : type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : type === 'image/gif' ? 'gif' : type === 'image/svg+xml' ? 'svg' : 'bin';
}

/** 본문에서 아직 올리지 않은 그림 id 를 모두 찾습니다. */
export function draftImageIds(markdown: string) {
  return [...new Set([...markdown.matchAll(/draft-image:([a-z0-9]+)/g)].map((m) => m[1]))];
}
