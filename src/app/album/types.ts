export type AlbumPlace = { id: string; name: string; country: string; at: [lat: number, lon: number] };
export type AlbumPhoto = {
  src: string;
  thumb: string;
  /** 밀착 인화지(public/album/mini-번호.webp)에서의 자리: 번호, 왼쪽, 위, 너비, 높이 */
  mini: [number, number, number, number, number];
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

/** 밀착 인화지 한 변(px). scripts/album-photos.mjs 와 같아야 합니다. */
export const MINI = 1536;

export const VIEWS = ['map', 'time', 'flip', 'grid'] as const;
export type View = (typeof VIEWS)[number];

/** 모두 보기에서 사진을 나누는 기준 */
export const GROUPS = ['time', 'country', 'place'] as const;
export type GroupBy = (typeof GROUPS)[number];

/** 모두 보기에서 사진을 놓는 크기 */
export type Density = 'big' | 'small';

/** 펼쳐 놓은 한 묶음: 어느 달, 어느 곳, 어느 해, 어느 나라 */
export type Room = { kind: 'month' | 'place' | 'time' | 'country'; key: string; name: string; sub: string; photos: number[]; /** 이어서 볼 다음 묶음의 이름 */ next?: string };

/** 숫자만으로 짧게 적는 날. 고정폭 글꼴로 적습니다. */
export const dateMark = (date: string) => date.replaceAll('-', '.');

export function dateLabel(date?: string) {
  if (!date) return '';
  const [y, m, d] = date.split('-').map(Number);
  return [`${y}년`, m && `${m}월`, d && `${d}일`].filter(Boolean).join(' ');
}
