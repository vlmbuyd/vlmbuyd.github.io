import type { PencilName } from '@ds/tokens';

export type DiaryCover = {
  title: string;
  note: string;
  pencil: PencilName;
  motif: string;
  photo?: string;
};

/** 서재와 연도별 첫 장에서 같은 소개를 씁니다. */
export const DIARY_YEARS: Record<number, DiaryCover> = {
  2021: {
    title: '제 속도를 찾아가던 해',
    note: '군복을 입고 보낸 한 해였다. 감정을 숨기지 않는 법과 열등감이 보내는 신호를 오래 들여다봤고, 겨울쯤에는 후임에게 일을 알려 주며 조금 단단해졌다.',
    pencil: 'sage',
    motif: 'diaryhelmet',
    photo: '/photos/diary-2021.webp',
  },
  2022: {
    title: '사람 사이의 온도를 배운 해',
    note: '전역을 앞두고 가까운 사람과의 거리를 자주 생각했다. 혼자 서운해하던 마음을 조금씩 말로 꺼내 보기 시작했고, 여름에 군복을 벗은 뒤로는 어른이 된다는 것에 대한 글이 늘었다.',
    pencil: 'ochre',
    motif: 'diarydogtags',
    photo: '/photos/diary-2022.webp',
  },
  2023: {
    title: '한번 미쳐 보기로 한 해',
    note: '기숙사에서 시험 기간과 봄 축제를 보내며 작은 행복을 자주 적었다. 프론트엔드가 나와 맞을지 확신은 없었지만, 가을에는 1~2년쯤 한 가지에 깊이 빠져 보기로 마음먹었다.',
    pencil: 'rose',
    motif: 'diarybrowser',
    photo: '/photos/diary-2023.webp',
  },
  2024: {
    title: '깨져 보는 쪽을 고른 해',
    note: '방학 내내 하루도 빠짐없이 커밋하며 개발 공부를 시작했고, 봄에는 생애 첫 면접을 봤다. 자기소개서 앞에서 한없이 작아졌지만, 피하기보다 부딪혀 보는 쪽을 택했다.',
    pencil: 'clay',
    motif: 'diary2024',
    photo: '/photos/diary-2024.webp',
  },
  2026: {
    title: '함께 만드는 법을 배운 해',
    note: '상반기에는 페어와 미션을 하며 직접 스터디를 꾸렸다. 하반기에는 팀원들과 knot를 만들며 회의하고 배포하고, 사용자가 어디서 멈추는지 들여다봤다.',
    pencil: 'blue',
    motif: 'diary2026',
    photo: '/photos/diary-2026.webp',
  },
};
