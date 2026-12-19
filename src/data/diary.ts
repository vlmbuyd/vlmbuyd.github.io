import type { PencilName } from '@ds/tokens';

export type DiaryCover = {
  title: string;
  note: string;
  pencil: PencilName;
  motif: string;
  photo?: string;
};

/** 그해 일기에서 가져온 장면과 마음. 사진이 오면 표지에 쓰고, 손그림은 첫 장에도 남깁니다. */
export const DIARY_YEARS: Record<number, DiaryCover> = {
  2021: {
    title: '물 한 모금에도 눈치를 보는 참새',
    note: '근무를 서다가 물을 한 모금 마실 때마다 주위를 살피는 참새를 봤다. 꼭 나 같았다. 나도 한 번쯤은 남 눈치 안 보고 내가 하고 싶은 걸 마음 편히 해 보고 싶었다.',
    pencil: 'ochre',
    motif: 'diary2021',
  },
  2022: {
    title: '전역을 앞두고 떠오른 후임의 말',
    note: '전쟁이 나면 나를 따라오겠다고 했다. 그러면 왠지 살 수 있을 것 같다고. 군 생활을 하며 들은 말 중에 제일 뿌듯했는데, 나는 정말 그만큼 믿을 만한 사람일까.',
    pencil: 'sage',
    motif: 'diary2022',
  },
  2023: {
    title: '겹벚꽃의 꽃말은 중간고사',
    note: '내가 고른 길이 맞나 싶어 머릿속이 복잡했다. 그러면서도 밥 먹고 기숙사로 돌아가는 길엔 자꾸 꽃 사진을 찍었다. 나무 사이를 걸으며 숨을 한껏 들이마시는 것도 참 좋았다.',
    pencil: 'rose',
    motif: 'diary2023',
  },
  2024: {
    title: '나는 무슨 색깔의 사람일까',
    note: '한 달 내내 하루 한 커밋을 해냈는데 막상 자기소개서에 적을 말이 없었다. 남들 열심히 사는 동안 나는 뭘 했나 싶었다. 첫 면접에선 나를 색으로 소개해 보라는데, 앞사람이 이미 말한 흰색밖에 안 떠올랐다.',
    pencil: 'clay',
    motif: 'diary2024',
  },
  2025: {
    title: '2025년의 기록',
    note: '',
    pencil: 'oat',
    motif: 'diary2025',
  },
  2026: {
    title: '아, 더 잘하고 싶다',
    note: '개발이 더는 재미없다던 내가 우테코에 와서는 미션에 스터디까지 잔뜩 벌였다. 팀원들과 첫 배포를 하고 데모데이 발표까지 마쳤는데도 또 욕심이 났다. 한편으론 스물아홉이 되는 내년을 어떻게 보낼지가 무서웠다.',
    pencil: 'blue',
    motif: 'diary2026',
  },
};
