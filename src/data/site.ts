/**
 * 사이트 전반의 기본 정보.
 * 이름이나 링크를 바꾸고 싶다면 이 파일만 고치면 됩니다.
 */
export const SITE = {
  /** 화면에 보이는 이름. 실명을 쓰고 싶다면 여기를 바꿔 주세요. */
  name: '김예안',
  /** 우아한테크코스에서 쓰는 이름 */
  nickname: '유월',
  /** 직함. 첫 화면, 바닥글, 포트폴리오에 함께 쓰입니다. */
  role: '프로덕트 엔지니어',
  /** 직함 아래에 작게 덧붙이는 말 */
  focus: '그중에서도 프론트엔드에 집중하고 있습니다.',
  handle: 'vlmbuyd',
  title: '김예안',
  description:
    '만드는 게 좋아서, 같이 만드는 게 더 좋아진 프로덕트 엔지니어 김예안의 작업과 기록을 모았습니다.',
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

export const DEFAULT_OPEN_GRAPH = {
  type: 'website' as const,
  siteName: SITE.title,
  locale: SITE.locale,
  url: './',
  images: [{
    url: '/brand/blog-signature-v3.jpg',
    type: 'image/jpeg',
    width: 1200,
    height: 630,
    alt: '노트북 화면을 바라보는 고양이와 파란 밑줄을 그은 손글씨 Blog 로고',
  }],
};

/**
 * knot 포트폴리오를 사이트에 보여 줄지. 다시 다듬는 동안에는 개발 서버(npm run dev)에서만 전부 보이고,
 * 배포한 사이트에서는 같은 자리에 "다듬는 중" 안내만 둡니다. 코드는 그대로 남겨 두었다가 다 고치면 true 로 엽니다.
 */
export const PORTFOLIO_OPEN = process.env.NODE_ENV === 'development';

/** 상단 메뉴는 네 칸까지만 둡니다. also 는 같은 칸으로 표시할 다른 경로입니다. */
export const NAV = [
  { href: '/projects', label: '프로젝트', also: ['/portfolio'] as string[] },
  { href: '/activities', label: '활동', also: [] as string[] },
  { href: '/posts', label: '글', also: [] as string[] },
  { href: '/shelf', label: '서재', also: ['/maps', '/diary'] as string[] },
] as const;

/** 바닥글에서 보여 줄 전체 길 */
export const SITEMAP = [
  { href: '/', label: '처음' },
  { href: '/projects', label: '프로젝트' },
  { href: '/activities', label: '활동' },
  { href: '/posts', label: '글' },
  { href: '/shelf', label: '서재' },
  { href: '/#about', label: '소개' },
] as const;

/** 개발 이야기를 주제로 나눕니다. 위에서부터 태그가 하나라도 맞는 첫 주제에 들어갑니다. */
export const ARTICLE_TOPICS = [
  { key: 'design', title: '설계', hint: '코드를 어디에 두고 어떻게 나눌지', tags: ['아키텍처', '객체지향', '커스텀 훅', '관심사 분리', '함수형 프로그래밍', 'FSD'] },
  { key: 'product', title: '제품과 팀', hint: 'knot를 만들며 사용자와 팀에게서 배운 것', tags: ['knot', '팀 협업', '서비스 기획', 'AI 워크플로우'] },
  { key: 'basics', title: '원리와 구현', hint: '동작 원리를 끝까지 따라가 본 기록', tags: [] as string[] },
] as const;

/** 회고는 우아한테크코스에서 쓴 회고와, 그 밖에 떠도는 생각들로 나눕니다. */
export const JOURNAL_TOPICS = [
  { key: 'woowa', title: '우아한테크코스', hint: '레벨과 원정대를 하나씩 마칠 때마다 돌아본 기록', tags: ['우아한테크코스'] },
  { key: 'else', title: '떠도는 생각들', hint: '개발 밖에서 오래 곱씹은 생각', tags: [] as string[] },
] as const;

export const CATEGORY_META = {
  article: {
    label: '개발',
    hint: '만들다 부딪히고, 끝까지 파고들며 알게 된 것들',
  },
  study: {
    label: '학습 노트',
    hint: '책 한 권이나 주제 하나를 정해 두고 차례로 공부하며 정리한 글',
  },
  journal: {
    label: '회고',
    hint: '한 시기를 마칠 때마다, 그리고 오래 남은 생각을 정리한 글',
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
  { id: 'linkedin', label: 'LinkedIn', href: SITE.links.linkedin },
  { id: 'github', label: 'GitHub', href: SITE.links.github },
  { id: 'velog', label: 'velog', href: SITE.links.velog },
] as const;
