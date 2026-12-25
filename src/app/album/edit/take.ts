/** 고른 사진 한 장을 사진첩에 놓을 모양으로 바꿉니다. 찍은 때와 곳을 먼저 읽고, 그 정보를 뺀 새 그림을 만듭니다. */
import { shrink, extOf } from '@/app/studio/write/lib/images';
import { readMeta, type Meta } from '@/lib/albumEdit';

/** 사진첩에 놓는 사진의 긴 변(px) */
const LONG = 1800;

export async function take(file: File): Promise<{ meta: Meta; src: string; blob: Blob; w: number; h: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const meta = readMeta(bytes);
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-1', bytes))].slice(0, 4).map((b) => b.toString(16).padStart(2, '0')).join('');
  let made;
  try {
    made = await shrink(file, LONG);
  } catch (e) {
    // 아이폰의 HEIC 사진은 사파리만 바로 열 수 있어, 다른 브라우저에서는 푸는 도구를 그때만 받아 옵니다.
    if (!/ftyp(hei|hev|mif|msf)/.test(String.fromCharCode(...bytes.subarray(4, 12)))) throw e;
    const { heicTo } = await import('heic-to/next');
    made = await shrink(await heicTo({ blob: file, type: 'image/jpeg', quality: 0.95 }), LONG);
  }
  const src = `/photos/album/${[meta.taken?.slice(0, 10), hash].filter(Boolean).join('-')}.${extOf(made.blob.type)}`;
  return { meta, src, blob: made.blob, w: made.width, h: made.height };
}

/** 이 화면에서 올린 사진 파일인지. 다른 글에서도 쓰는 사진은 사진첩에서 빼더라도 파일을 지우지 않습니다. */
export const madeHere = (src: string) => /^\/photos\/album\/(\d{4}-\d\d-\d\d-)?[0-9a-f]{8}\.(webp|jpg)$/.test(src);
