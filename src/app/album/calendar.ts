/**
 * 넘겨보는 달력 한 장을 그립니다. 위에는 그달의 대표 사진, 아래에는 날짜가 있고 사진을 찍은 날에 연필로 동그라미를 칩니다.
 * 다 그린 종이는 그대로 WebGL 의 종이 한 장이 되어 말려 올라갑니다.
 */
import { INK, PENCILS, PHOTO } from '@ds/tokens';
import { circlePath } from '@/lib/handmark';
import { monthShape, type CalendarPage } from './formation';
import type { AlbumPhoto } from './types';

export const PAGE = { w: 900, h: 1220 } as const;
/** 종이 안에서 사진이 놓이는 자리 */
export const slotOf = (page: CalendarPage) => ({ x: 40, y: 40, w: 820, h: page.month ? 620 : 940 });

/** 글꼴은 쓰는 글자만 골라 받으므로, 그리기 전에 이 달력에 들어갈 글자를 먼저 받아 둡니다. */
export async function calendarFonts(photos: readonly AlbumPhoto[]) {
  const css = getComputedStyle(document.documentElement);
  const hand = css.getPropertyValue('--font-hand');
  const serif = css.getPropertyValue('--font-serif');
  const sans = css.getPropertyValue('--font-sans');
  const words = photos.map((p) => p.note ?? '').join('') + '0123456789일월화수목금토년';
  await Promise.all([document.fonts.load(`40px ${hand}`, words), document.fonts.load(`40px ${serif}`, '0123456789'), document.fonts.load(`500 22px ${sans}`, '일월화수목금토')]).catch(() => {});
  return { hand, serif, sans };
}
type Fonts = Awaited<ReturnType<typeof calendarFonts>>;

export function drawPage(page: CalendarPage, photos: readonly AlbumPhoto[], image: ImageBitmap | undefined, fonts: Fonts) {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE.w;
  canvas.height = PAGE.h;
  const c = canvas.getContext('2d')!;
  c.fillStyle = PHOTO.paper;
  c.fillRect(0, 0, PAGE.w, PAGE.h);
  const slot = slotOf(page);
  const cover = photos[page.cover];
  c.fillStyle = `rgb(${cover.color.join(',')})`;
  c.fillRect(slot.x, slot.y, slot.w, slot.h);
  if (image) {
    const k = Math.max(slot.w / image.width, slot.h / image.height);
    const [w, h] = [slot.w / k, slot.h / k];
    c.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, slot.x, slot.y, slot.w, slot.h);
  }

  c.fillStyle = INK;
  c.textBaseline = 'alphabetic';
  const note = photos[page.cover].note ?? '';
  const write = (text: string, x: number, y: number, width: number, size: number, lines = 2) => {
    c.font = `${size}px ${fonts.hand}`;
    const out: string[] = [''];
    for (const word of text.split(' ')) {
      const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
      if (c.measureText(next).width > width && out.at(-1)) out.push(word);
      else out[out.length - 1] = next;
    }
    out.slice(0, lines).forEach((l, i) => c.fillText(l, x, y + i * size * 1.06));
  };

  if (!page.month) {
    c.font = `170px ${fonts.serif}`;
    c.fillText(String(page.year), 44, 1146);
    c.fillStyle = PHOTO.ink2;
    write(note, 420, 1078, 430, 40);
    return canvas;
  }
  c.font = `206px ${fonts.serif}`;
  c.fillText(String(page.month), 36, 838);
  const wide = c.measureText(String(page.month)).width;
  c.font = `46px ${fonts.serif}`;
  c.fillStyle = PHOTO.ink2;
  c.fillText(String(page.year), 60 + wide, 836);
  write(note, 350, 754, 504, 40);

  const { first, days } = monthShape(page.year, page.month);
  const marked = new Set(page.photos.map((i) => Number(photos[i].date!.split('-')[2] ?? 0)));
  const [gx, gy, cw, ch] = [72, 912, 126, 52];
  const rows = Math.ceil((first + days) / 7);
  const rh = Math.min(ch, 268 / rows);
  c.textAlign = 'center';
  c.font = `500 22px ${fonts.sans}`;
  '일월화수목금토'.split('').forEach((d, i) => c.fillText(d, gx + i * cw, gy - 26));
  c.strokeStyle = PHOTO.ink3;
  c.lineWidth = 1.5;
  c.globalAlpha = 0.4;
  c.beginPath();
  c.moveTo(40, gy - 12);
  c.lineTo(860, gy - 12);
  c.stroke();
  c.globalAlpha = 1;
  for (let d = 1; d <= days; d++) {
    const n = first + d - 1;
    const [x, y] = [gx + (n % 7) * cw, gy + 34 + Math.floor(n / 7) * rh];
    c.font = `38px ${fonts.serif}`;
    c.fillStyle = marked.has(d) ? INK : PHOTO.ink3;
    c.fillText(String(d), x, y);
    if (!marked.has(d)) continue;
    c.save();
    c.translate(x - 37, y - 33);
    c.scale(74 / 120, 44 / 60);
    c.strokeStyle = PENCILS.clay;
    c.lineWidth = 5;
    c.stroke(new Path2D(circlePath(`${page.key}-${d}`)));
    c.restore();
  }
  c.textAlign = 'left';
  return canvas;
}
