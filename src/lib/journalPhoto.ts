import { vars } from './css';

// 같은 사진도 글 목록에서는 가로로, 접힌 서재에서는 가느다란 세로 띠로 보입니다.
const photos: Record<string, { focus: string; strip: string; width?: number }> = {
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

export function journalPhotoStyle(src: string) {
  const photo = photos[src];
  return vars({
    '--photo-focus': photo?.focus,
    '--strip-focus': photo?.strip,
    '--photo-width': photo?.width ? `${photo.width}px` : undefined,
  });
}
