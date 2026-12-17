/**
 * 사이트 전반의 기본 정보.
 * 이름이나 링크를 바꾸고 싶다면 이 파일만 고치면 됩니다.
 */
export const SITE = {
  /** 화면에 보이는 이름. 실명을 쓰고 싶다면 여기를 바꿔 주세요. */
  name: 'vlmbuyd',
  handle: 'vlmbuyd',
  title: 'vlmbuyd',
  description:
    '종이 위에 게임을 그리던 아이가 지금은 화면 위에 경험을 그립니다. 프론트엔드 개발자 vlmbuyd의 작업과 기록을 모았습니다.',
  url: 'https://vlmbuyd.github.io',
  locale: 'ko_KR',
  links: {
    github: 'https://github.com/vlmbuyd',
    velog: 'https://velog.io/@vlmbuyd',
    /** 공개해도 괜찮은 연락처가 있다면 적어 주세요. 비워 두면 화면에 나오지 않습니다. */
    email: '',
  },
};

export const NAV = [
  { href: '/about', label: '소개' },
  { href: '/projects', label: '프로젝트' },
  { href: '/posts', label: '글' },
  { href: '/series', label: '책장' },
] as const;

export const CATEGORY_META = {
  article: {
    label: '아티클',
    hint: '공들여 다듬은 개발 이야기',
  },
  study: {
    label: '학습 노트',
    hint: '공부하며 남긴 정리',
  },
  journal: {
    label: '회고와 일기',
    hint: '지나온 시간을 돌아본 기록',
  },
  review: {
    label: '감상',
    hint: '영화, 애니메이션, 책을 보고 난 뒤',
  },
} as const;

export const REVIEW_KIND_LABEL = {
  movie: '영화',
  anime: '애니메이션',
  book: '책',
  drama: '드라마',
  etc: '기타',
} as const;
