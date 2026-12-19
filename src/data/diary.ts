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
    title: '군 생활을 하면서 또래보다 늦은 건 아닌지 자주 생각했다.',
    note: '나보다 일을 잘하는 사람이 있으면 한발 물러서곤 했다. 나도 일에 익숙해져서 후임에게 하나씩 알려 주다 보니 조금은 자신감이 생겼다.',
    pencil: 'ochre',
    motif: 'retronote',
    photo: '/photos/diary-2021.webp',
  },
  2022: {
    title: '전역 전후로 인간관계에 대한 고민이 많았다.',
    note: '가까운 사람한테 혼자 기대했다가 혼자 서운해하곤 했다. 내 생각을 얘기할 때도 남들 눈치를 많이 봐서, 틀리더라도 일단 말해 보기로 했다.',
    pencil: 'sage',
    motif: 'diary2022',
    photo: '/photos/diary-2022.webp',
  },
  2023: {
    title: '학교에 다니면서 프론트엔드에 관심이 생겼다.',
    note: '프로그래밍이 적성에 맞을지, 몇십 년 뒤에도 이 일을 하고 있을지 고민이 많았다. 일단 제대로 공부해 보고 나서 판단하기로 했다.',
    pencil: 'rose',
    motif: 'diary2023',
    photo: '/photos/diary-2023.webp',
  },
  2024: {
    title: '개발 공부를 본격적으로 시작하고 첫 면접을 봤다.',
    note: '방학에는 한 달 동안 하루도 빠짐없이 커밋했다. 나름 열심히 했다고 생각했는데 막상 자기소개서를 쓰려니 적을 말이 별로 없었다.',
    pencil: 'clay',
    motif: 'diary2024',
    photo: '/photos/diary-2024.webp',
  },
  2026: {
    title: '우아한테크코스에서 한 해를 보냈다.',
    note: '상반기에는 페어와 미션을 하고 직접 스터디도 꾸렸다. 하반기에는 팀원들과 knot를 만들면서 사용자 데이터를 보고 다음에 뭘 만들지 고민하는 게 재밌었다.',
    pencil: 'blue',
    motif: 'diary2026',
    photo: '/photos/diary-2026.webp',
  },
};
