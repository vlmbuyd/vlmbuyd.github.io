export type AlbumPlace = { id: string; name: string; country: string; at: [lat: number, lon: number] };
export type AlbumPhoto = {
  src: string;
  thumb: string;
  w: number;
  h: number;
  color: [number, number, number];
  alt: string;
  place?: string;
  /** 2026-07-04, 2026-07, 2026 처럼 아는 만큼만 */
  date?: string;
  note?: string;
  link?: string;
  cover?: boolean;
  /** 진짜 사진이 오기 전에 자리를 맡아 둔 그림 */
  sketch?: boolean;
};
export type AlbumData = { places: AlbumPlace[]; photos: AlbumPhoto[] };

export const VIEWS = ['map', 'time', 'flip', 'grid'] as const;
export type View = (typeof VIEWS)[number];

export function dateLabel(date?: string) {
  if (!date) return '';
  const [y, m, d] = date.split('-').map(Number);
  return [`${y}년`, m && `${m}월`, d && `${d}일`].filter(Boolean).join(' ');
}
