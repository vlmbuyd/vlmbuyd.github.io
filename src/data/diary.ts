import copy from './page-copy.json';
import type { PencilName } from '@ds/tokens';
import type { PlanetId } from '@/components/Planet';

export type DiaryCover = {
  title: string;
  note: string;
  pencil: PencilName;
  motif: string;
  /** 우아한테크코스와 이어지는 해는 낙서 대신 공식 캐릭터 행성이를 둡니다. */
  planet?: PlanetId;
  photo?: string;
};

/** 서재와 연도별 첫 장에서 같은 소개를 씁니다. */
export const DIARY_YEARS: Record<number, DiaryCover> = {
  2021: {
    title: copy['/diary']['2021년 제목'],
    note: copy['/diary']['2021년 소개'],
    pencil: 'sage',
    motif: 'diaryhelmet',
    photo: '/photos/diary-2021.webp',
  },
  2022: {
    title: copy['/diary']['2022년 제목'],
    note: copy['/diary']['2022년 소개'],
    pencil: 'ochre',
    motif: 'diarydogtags',
    photo: '/photos/diary-2022.webp',
  },
  2023: {
    title: copy['/diary']['2023년 제목'],
    note: copy['/diary']['2023년 소개'],
    pencil: 'rose',
    motif: 'diarybrowser',
    photo: '/photos/diary-2023.webp',
  },
  2024: {
    title: copy['/diary']['2024년 제목'],
    note: copy['/diary']['2024년 소개'],
    pencil: 'clay',
    motif: 'diarycommits',
    photo: '/photos/diary-2024.webp',
  },
  2025: {
    title: copy['/diary']['2025년 제목'],
    note: copy['/diary']['2025년 소개'],
    pencil: 'lavender',
    motif: 'diarywindup',
    photo: '/photos/diary-2025.webp',
  },
  2026: {
    title: copy['/diary']['2026년 제목'],
    note: copy['/diary']['2026년 소개'],
    pencil: 'blue',
    motif: 'diaryplanet',
    planet: 'team',
    photo: '/photos/diary-2026.webp',
  },
};

/** 그 날의 이야기와 꼭 맞는 몇 장에만 작은 그림을 곁들입니다. 한 해에 한 장 정도로 아껴 씁니다. */
export const DIARY_MARGIN: Record<string, string> = {
  '2021-06-20': 'diarysparrow',
  '2022-07-13': 'diaryboot',
  '2023-05-11': 'diarysisyphus',
  '2023-05-18': 'diaryfestival',
  '2024-03-07': 'diary2024',
  '2026-11-13': 'diary2026',
};
