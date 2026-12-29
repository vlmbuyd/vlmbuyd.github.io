/** 앱 사이드바의 작은 선 그림. 블로그의 아이콘처럼 끝이 둥근 연필선 하나로 그립니다. */
const PATHS = {
  search: 'M10.8 4.2a6.4 6.4 0 1 0 .1 0M15.6 15.4l4.6 4.7',
  plus: 'M12 5.2v13.7M5.2 12.1h13.6',
  home: 'M4 11.3 12 4.4l8 6.9M6.3 10v9.4h11.5V10',
  star: 'm12 4 2.4 5 5.5.7-4 3.9 1 5.5-4.9-2.7-4.9 2.7 1-5.5-4-3.9 5.5-.7z',
  pen: 'M5.4 18.7l1-4.2L16.2 4.7l3.2 3.2L9.6 17.7zM14 7l3.2 3.2',
  page: 'M6.6 3.9h7.2l3.9 4v12.2H6.6zM13.6 4.1v4h4M9.4 12.4h5.6M9.4 15.7h4',
  chevron: 'm9.4 6.4 5.4 5.6-5.4 5.6',
  dots: 'M5.6 12h.1M12 12h.1M18.4 12h.1',
  globe: 'M12 3.9a8.1 8.1 0 1 0 .1 0M4.2 12h15.6M12 4c-5 4.7-5 11.3 0 16M12 4c5 4.7 5 11.3 0 16',
  gear: 'M4.4 7.7h8.2M16.8 7.7h2.8M4.4 16.3h2.8M11.4 16.3h8.2M14.7 5.6a2.1 2.1 0 1 0 .1 0M9.3 14.2a2.1 2.1 0 1 0 .1 0',
  sidebar: 'M4.2 5.4h15.6v13.3H4.2zM9.7 5.6v13',
  inbox: 'M12 4.1v9.3M8.4 10l3.6 3.6 3.6-3.6M4.7 14.4v4.9h14.6v-4.9',
  refresh: 'M19 12a7 7 0 1 1-2.2-5.1M17.3 3.6v3.6h-3.6',
  chat: 'M12 4.6c4.7 0 8 2.9 8 6.6s-3.3 6.6-8 6.6c-.9 0-1.8-.1-2.6-.3l-4 2.2.8-3.7C4.8 14.8 4 13.1 4 11.2c0-3.7 3.3-6.6 8-6.6z',
  back: 'M14.6 6.4 9 12l5.6 5.6',
  close: 'm6.6 6.5 10.9 11M17.4 6.6 6.5 17.4',
  split: 'M4.2 5.4h15.6v13.3H4.2zM12 5.6v13',
  folder: 'M4 7.1h5.7l1.7 2.1H20v9.4H4z',
  out: 'M9 6.2H5.4v12.4h12.4V15M12.9 5.2h5.9v5.9M18.4 5.6l-7.6 7.6',
} as const;
export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 17, fill }: { name: IconName; size?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'dots' ? 2.8 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
