import { vars } from './css';

// 같은 사진도 글 목록에서는 가로로, 접힌 서재에서는 가느다란 세로 띠로 보입니다.
const photos: Record<string, { focus: string; strip: string; width?: number; sheet?: number }> = {
  '/photos/diary-2025.webp': { focus: '50% 50%', strip: '39% 50%' },
  '/photos/exam.webp': { focus: '50% 55%', strip: '52% 55%' },
  '/photos/fog-road.webp': { focus: '64% 60%', strip: '68% 60%' },
  '/photos/stones.webp': { focus: '6% 50%', strip: '22% 50%' },
  '/photos/wtc-level1-w1.webp': { focus: '48% 28%', strip: '48% 28%' },
  '/photos/wtc-level1-w2.webp': { focus: '64% 44%', strip: '65% 44%', width: 342 },
  '/photos/wtc-level1-awl.webp': { focus: '90% 48%', strip: '93% 48%' },
  '/photos/wtc-level1-beach.webp': { focus: '52% 64%', strip: '50% 64%' },
  '/photos/wtc-level2-sharp.webp': { focus: '83% 55%', strip: '71% 55%' },
  '/photos/wtc-level2-bridge.webp': { focus: '100% 50%', strip: '98% 50%' },
  '/photos/wtc-level2-scale.webp': { focus: '70% 68%', strip: '87% 68%', width: 438 },
  '/photos/wtc-level3.webp': { focus: '35% 28%', strip: '25% 28%', width: 392 },
  '/photos/mongolia-ponchos.webp': { focus: '50% 70%', strip: '47% 80%' },
  '/photos/review/frieren-cover.webp': { focus: '50% 62%', strip: '45% 62%' },
  '/photos/review/suzume-cover.webp': { focus: '50% 40%', strip: '54% 40%' },
};

/** 찢은 종이 모양의 수. scripts/torn-paper.mjs 의 SHEETS 와 맞춥니다. */
const SHEETS = 6;
/** 사진 주소로 모양을 고릅니다. 같은 사진은 어느 페이지에서나 같은 모양으로 찢겨 있습니다. */
function sheetOf(src: string) {
  let h = 2166136261;
  for (const ch of src) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return ((h >>> 0) % SHEETS) + 1;
}

/**
 * 카드와 글 머리에 낙서 대신 놓을 썸네일 사진. 어느 화면이든 여기서 정합니다.
 * 벨로그에서 옮겨 온 개발 글의 표지(velogThumbnail)는 본문 첫머리에 두므로 썸네일로 세지 않습니다.
 */
export function thumbPhoto(d: { category: string; photo?: string; velogThumbnail?: string }) {
  return d.category === 'journal' || d.category === 'review' || d.photo !== d.velogThumbnail ? d.photo : undefined;
}

export function journalPhotoStyle(src: string) {
  const photo = photos[src];
  const sheet = photo?.sheet ?? sheetOf(src);
  return vars({
    '--torn-paper': `var(--torn-paper-${sheet})`,
    '--torn-print': `var(--torn-print-${sheet})`,
    '--photo-focus': photo?.focus,
    '--strip-focus': photo?.strip,
    '--photo-width': photo?.width ? `${photo.width}px` : undefined,
  });
}
