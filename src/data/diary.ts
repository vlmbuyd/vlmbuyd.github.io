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
    title: '군복 안에서 찾은 내 속도',
    note: '군복을 입고 보낸 한 해였다. 감정을 숨기지 않는 법과 열등감이 보내는 신호를 오래 들여다봤고, 남들보다 느린 걸음도 결국 나만의 속도라는 걸 조금씩 받아들이기 시작했다.',
    pencil: 'sage',
    motif: 'diaryhelmet',
    photo: '/photos/diary-2021.webp',
  },
  2022: {
    title: '가까울수록 어려웠던 거리',
    note: '전역을 앞두고 가까운 사람과의 거리를 자주 생각했다. 혼자 서운해하던 마음을 조금씩 말로 꺼내 보기 시작했고, 여름에 군복을 벗은 뒤로는 어른이 된다는 것에 대한 글이 늘었다.',
    pencil: 'ochre',
    motif: 'diarydogtags',
    photo: '/photos/diary-2022.webp',
  },
  2023: {
    title: '흘려보내지 않기로 한 하루들',
    note: '다시 학교로 돌아와 기숙사에서 시험 기간과 축제를 보내며, 그냥 지나치던 작은 행복들을 자주 적었다. 프론트엔드가 나와 맞을지 확신은 없었지만, 고른 길을 정답으로 만들어 보자며 가을에는 1~2년쯤 한 가지에 깊이 빠져 보기로 마음먹었다.',
    pencil: 'rose',
    motif: 'diarybrowser',
    photo: '/photos/diary-2023.webp',
  },
  2024: {
    title: '작아진 날에도 남긴 커밋',
    note: '방학 내내 하루도 빠짐없이 커밋하며 개발 공부를 시작했고, 봄에는 생애 첫 면접을 봤다. 자기소개서 앞에서 한없이 작아졌지만, 피하기보다 부딪혀 보는 쪽을 택했다.',
    pencil: 'clay',
    motif: 'diarycommits',
    photo: '/photos/diary-2024.webp',
  },
  2026: {
    title: '함께 자라기',
    note: '우아한테크코스 8기로 보낸 한 해였다. 상반기에는 페어와 미션을 하며 직접 스터디를 꾸렸다. 하반기에는 팀원들과 knot를 만들며 회의하고 배포하고, 사용자가 어디서 멈추는지 들여다봤다.',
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
