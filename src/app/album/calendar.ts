/**
 * 넘겨보는 달력 한 장을 그립니다. 위에는 그달의 대표 사진, 아래에는 날짜가 있고 사진을 찍은 날에는 가는 고리를 두릅니다. 그날을 누르면 그날의 사진이 열립니다.
 * 다 그린 종이는 그대로 WebGL 의 종이 한 장이 되어 말려 올라갑니다.
 */
import { INK, PENCILS, PHOTO } from '@ds/tokens';
import { monthShape, type CalendarPage } from './formation';
import type { AlbumPhoto } from './types';

export const PAGE = { w: 900, h: 1220 } as const;
/** 종이 안에서 사진이 놓이는 자리 */
export const slotOf = (page: CalendarPage) => ({ x: 40, y: 40, w: 820, h: page.month ? 620 : 940 });

/** 글꼴은 쓰는 글자만 골라 받으므로, 그리기 전에 이 달력에 들어갈 글자를 먼저 받아 둡니다. */
export async function calendarFonts(photos: readonly AlbumPhoto[]) {
  const css = getComputedStyle(document.documentElement);
  const [title, sans, mono] = ['--font-title', '--font-sans', '--font-figure'].map((v) => css.getPropertyValue(v));
  const words = photos.map((p) => p.note ?? '').join('') + '0123456789';
  await Promise.all([document.fonts.load(`200 40px ${title}`, words), document.fonts.load(`300 26px ${title}`, words), document.fonts.load(`400 26px ${mono}`, '0123456789'), document.fonts.load(`500 22px ${sans}`, '일월화수목금토')]).catch(() => {});
  return { title, sans, mono };
}
type Fonts = Awaited<ReturnType<typeof calendarFonts>>;

/** 날짜가 놓이는 자리. 첫 칸의 가운데와 칸 사이, 고리의 반지름입니다. */
const GRID = { x: 72, y: 938, w: 126, r: 23 };
const rowOf = (page: CalendarPage) => { const { first, days } = monthShape(page.year, page.month!); return { first, days, h: Math.min(52, 264 / Math.ceil((first + days) / 7)) }; };
/** 사진을 찍은 날마다 그날의 첫 사진 */
const marksOf = (page: CalendarPage, photos: readonly AlbumPhoto[]) => {
  const out = new Map<number, number>();
  for (const i of page.photos) { const d = Number(photos[i].date!.split('-')[2] ?? 0); if (d && !out.has(d)) out.set(d, i); }
  return out;
};
/** 종이 위의 (x, y) 에 사진을 찍은 날이 있으면 그날의 사진과 고리의 자리를 돌려줍니다. */
export function dayAt(page: CalendarPage, photos: readonly AlbumPhoto[], x: number, y: number) {
  if (!page.month) return undefined;
  const { first, h } = rowOf(page);
  for (const [d, photo] of marksOf(page, photos)) {
    const n = first + d - 1;
    const [cx, cy] = [GRID.x + (n % 7) * GRID.w, GRID.y + Math.floor(n / 7) * h];
    if (Math.abs(x - cx) < GRID.w * 0.42 && Math.abs(y - cy) < h * 0.56) return { day: d, photo, x: cx, y: cy, r: GRID.r };
  }
  return undefined;
}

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
  const set = (font: string, spacing = '0px') => { c.font = font; c.letterSpacing = spacing; };
  /** 코멘트는 가는 줄 하나를 사이에 두고 숫자 오른쪽에 앉습니다. */
  const write = (text: string, x: number, y: number, width: number) => {
    set(`300 25px ${fonts.title}`, '-0.6px');
    const out: string[] = [''];
    for (const word of text.split(' ')) {
      const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
      if (c.measureText(next).width > width && out.at(-1)) out.push(word);
      else out[out.length - 1] = next;
    }
    out.slice(0, 3).forEach((l, i) => c.fillText(l, x, y + i * 38));
  };

  if (!page.month) {
    set(`200 150px ${fonts.title}`, '-9px');
    c.fillText(String(page.year), 38, 1140);
    c.fillStyle = PHOTO.ink2;
    write(note, 480, 1066, 370);
    return canvas;
  }
  set(`200 164px ${fonts.title}`, '-9px');
  c.fillText(String(page.month), 34, 832);
  const wide = c.measureText(String(page.month)).width;
  set(`400 25px ${fonts.mono}`, '-0.5px');
  c.fillStyle = PHOTO.ink2;
  c.fillText(String(page.year), 58 + wide, 831);
  write(note, 390, 748, 464);

  const { first, days, h } = rowOf(page);
  const marked = marksOf(page, photos);
  c.textAlign = 'center';
  set(`500 19px ${fonts.sans}`);
  '일월화수목금토'.split('').forEach((d, i) => c.fillText(d, GRID.x + i * GRID.w, 892));
  c.fillStyle = PHOTO.ink3;
  c.globalAlpha = 0.4;
  c.fillRect(40, 860, 820, 1.5);
  c.globalAlpha = 1;
  c.textBaseline = 'middle';
  for (let d = 1; d <= days; d++) {
    const n = first + d - 1;
    const [x, y] = [GRID.x + (n % 7) * GRID.w, GRID.y + Math.floor(n / 7) * h];
    const on = marked.has(d);
    if (on) {
      c.strokeStyle = PENCILS.clay;
      c.fillStyle = PENCILS.clay;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, GRID.r, 0, 7);
      c.globalAlpha = 0.16;
      c.fill();
      c.globalAlpha = 1;
      c.stroke();
    }
    set(`${on ? 600 : 400} 23px ${fonts.mono}`, '-0.5px');
    c.fillStyle = on ? INK : PHOTO.ink3;
    c.fillText(String(d), x, y + 1.5);
  }
  return canvas;
}
