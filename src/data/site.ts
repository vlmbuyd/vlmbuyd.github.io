/**
 * 사이트 전반의 기본 정보.
 * 이름이나 링크를 바꾸고 싶다면 이 파일만 고치면 됩니다.
 */
export const SITE = {
  /** 화면에 보이는 이름. 실명을 쓰고 싶다면 여기를 바꿔 주세요. */
  name: '김예안',
  /** 우아한테크코스에서 쓰는 이름 */
  nickname: '유월',
  role: 'Product Engineer',
  handle: 'vlmbuyd',
  title: '김예안',
  description:
    '만드는 게 좋아서, 같이 만드는 게 더 좋아진 프론트엔드 개발자 김예안의 작업과 기록을 모았습니다.',
  url: 'https://vlmbuyd.github.io',
  locale: 'ko_KR',
  links: {
    github: 'https://github.com/vlmbuyd',
    velog: 'https://velog.io/@vlmbuyd',
    linkedin: 'https://www.linkedin.com/in/%EC%98%88%EC%95%88-%EA%B9%80-9742bb2b5/',
    /** 비워 두면 화면에 나오지 않습니다. */
    email: 'kjan0929@naver.com',
  },
};

/** 상단 메뉴. 공책 인덱스 탭처럼 위에서 매달려 있습니다. also 는 같은 탭으로 표시할 다른 경로입니다. */
export const NAV = [
  { href: '/projects', label: '작업', en: 'Work', color: '#8FA6EC', also: [] as string[] },
  { href: '/activities', label: '활동', en: 'Path', color: '#A2BC9C', also: [] as string[] },
  { href: '/posts', label: '글', en: 'Notes', color: '#DDB877', also: ['/shelf'] },
  { href: '/about', label: '소개', en: 'Me', color: '#D9A0A4', also: [] as string[] },
] as const;

/** 바닥글에서 보여 줄 전체 길 */
export const SITEMAP = [
  { href: '/', label: '처음' },
  { href: '/projects', label: '작업' },
  { href: '/activities', label: '활동' },
  { href: '/posts', label: '글' },
  { href: '/shelf', label: '서재' },
  { href: '/about', label: '소개' },
] as const;

export const CATEGORY_META = {
  article: {
    label: '만들며 배운 것',
    hint: '만들다 부딪히고, 끝까지 파고들어 알게 된 것들',
  },
  study: {
    label: '공부 노트',
    hint: '공부하며 옆에 적어 둔 것들',
  },
  journal: {
    label: '머물다 간 마음',
    hint: '지나간 하루 중에 오래 남은 생각들',
  },
  review: {
    label: '보고 난 뒤',
    hint: '영화, 애니메이션, 책을 보고 난 뒤의 마음',
  },
} as const;

export const REVIEW_KIND_LABEL = {
  movie: '영화',
  anime: '애니메이션',
  book: '책',
  drama: '드라마',
  etc: '기타',
} as const;

/** 연락 수단. 소개 페이지, 홈 화면 끝, 바닥글에 함께 쓰입니다. */
export const CONTACTS = [
  { id: 'email', label: 'Email', value: SITE.links.email, href: SITE.links.email ? `mailto:${SITE.links.email}` : '', note: '편하게 메일 주세요' },
  { id: 'linkedin', label: 'LinkedIn', value: '김예안', href: SITE.links.linkedin, note: '이력과 경력' },
  { id: 'github', label: 'GitHub', value: '@vlmbuyd', href: SITE.links.github, note: '코드와 프로젝트' },
  { id: 'velog', label: 'velog', value: '@vlmbuyd', href: SITE.links.velog, note: '원래 글을 쓰던 곳' },
].filter((c) => c.href);
