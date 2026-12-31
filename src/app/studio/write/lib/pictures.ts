/** 글에 든 그림을 AI에게 보여 주고, AI가 고친 그림을 새 그림으로 담아 둡니다. 원래 그림은 지우지 않습니다. */
import type { Picture, SeenLine } from '@/lib/desktop';
import type { Shown } from './blockPlan';
import { decode, DRAFT_IMAGE, toBlob } from './images';
import { retouch, type PictureOp } from './retouch';
import { getImage, newId, putImage } from './store';

/** 그 이상은 AI가 어차피 줄여서 봅니다. */
const MAX = 1568;
export const MOST_PICTURES = 8;

export type SeenPicture = Shown & { width: number; height: number; lines: SeenLine[] | null };

async function fetchBlob(src: string) {
  if (src.startsWith(DRAFT_IMAGE)) {
    const found = await getImage(src.slice(DRAFT_IMAGE.length));
    if (!found) throw new Error('이 Mac에 없는 그림이에요.');
    return found.blob;
  }
  const res = await fetch(src).catch(() => null);
  if (!res?.ok) throw new Error('바깥에 있는 그림이라 불러오지 못했어요. 글에 직접 넣으면 고칠 수 있어요.');
  return res.blob();
}

function draw(image: Awaited<ReturnType<typeof decode>>, most = Infinity) {
  const w = 'naturalWidth' in image ? image.naturalWidth : image.width;
  const h = 'naturalHeight' in image ? image.naturalHeight : image.height;
  const scale = Math.min(1, most / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
const bytesOf = async (canvas: HTMLCanvasElement, type: string, quality = 1) => new Uint8Array(await (await toBlob(canvas, type, quality))!.arrayBuffer());
/** 이 Mac의 글자 인식. 그림은 앱 밖으로 나가지 않습니다. */
const look = async (canvas: HTMLCanvasElement) => window.studio.look(await bytesOf(canvas, 'image/png')).catch(() => null);

/** 그림을 불러와 AI에게 보낼 사진과, 그 안의 글자를 함께 준비합니다. 불러오지 못한 그림은 뺍니다. */
export async function lookAtPictures(list: Shown[], signal?: AbortSignal) {
  const seen: SeenPicture[] = [];
  const files: Picture[] = [];
  for (const p of list.slice(0, MOST_PICTURES)) {
    signal?.throwIfAborted();
    try {
      const whole = draw(await decode(await fetchBlob(p.src)));
      seen.push({ ...p, width: whole.width, height: whole.height, lines: await look(whole) });
      const small = draw(whole as never, MAX);
      const paper = document.createElement('canvas');
      paper.width = small.width;
      paper.height = small.height;
      const ctx = paper.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, paper.width, paper.height);
      ctx.drawImage(small, 0, 0);
      files.push({ id: p.id, type: 'image/jpeg', bytes: await bytesOf(paper, 'image/jpeg', 0.92) });
    } catch (e) {
      if (signal?.aborted) throw e;
    }
  }
  return { seen, files };
}

export type PictureResult = { from: string; to: string; reshaped: boolean; missed: string[]; left: string[]; rough: boolean };

export async function editPicture(p: Shown, ops: PictureOp[], draftId: string, known?: SeenPicture): Promise<PictureResult> {
  const blob = await fetchBlob(p.src);
  if (/gif|svg/.test(blob.type)) throw new Error('움직이는 그림이나 벡터 그림은 고칠 수 없어요.');
  const image = draw(await decode(blob));
  const { canvas, ...rest } = await retouch(image, ops, known ? known.lines : await look(image), look);
  // 가릴 곳을 하나도 찾지 못했으면 같은 그림을 새로 만들지 않습니다.
  if (rest.missed.length >= ops.length) throw new Error(`${rest.missed.join(', ')}의 자리를 찾지 못했어요. 그림의 어디쯤인지 알려 주면 다시 해 볼게요.`);
  const saved = (await toBlob(canvas, 'image/webp', 0.92)) ?? (await toBlob(canvas, 'image/png', 1));
  if (!saved) throw new Error('고친 그림을 저장하지 못했어요.');
  const id = newId();
  await putImage({ id, draftId, name: `${p.alt || 'image'}.webp`, blob: saved, width: canvas.width, height: canvas.height });
  return { from: p.src, to: DRAFT_IMAGE + id, ...rest };
}
