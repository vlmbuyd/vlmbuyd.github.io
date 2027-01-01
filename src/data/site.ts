import type { Metadata } from 'next';
import copy from '@/data/page-copy.json';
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
  focus: copy['/']['집중하는 분야'],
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

/** 자기소개 곁에 놓는 내 사진. 처음 화면과 지원 포트폴리오가 함께 씁니다. */
export const ME = { src: '/photos/yean-and-cat.webp', width: 960, height: 1200, alt: '창가에서 삼색 고양이와 나란히 앉은 김예안' };

export const DEFAULT_OPEN_GRAPH = {
  type: 'website' as const,
  siteName: SITE.title,
  locale: SITE.locale,
  url: './',
  images: [{
    url: '/brand/blog-signature-v9.jpg',
    type: 'image/jpeg',
    width: 1200,
    height: 630,
    alt: '별이 뜬 언덕에 나란히 앉은, 헤드폰을 쓰고 긴 목도리를 날리는 사람과 까만 고양이의 뒷모습을 분필 선으로 그린 그림과 김예안, 프로덕트 엔지니어, 프론트엔드에 집중이라는 글씨',
  }],
};

/**
 * 링크를 공유할 때 보이는 제목.
 * 루트 레이아웃의 '김예안 | %s' 는 브라우저 탭에만 남기고, og:title 과 twitter:title 에는 글 제목만 둡니다.
 * 페이지에서 openGraph 나 twitter 를 적으면 루트 값이 통째로 바뀌므로, 사이트 이름과 기본 그림과 카드 종류를 여기서 다시 붙입니다.
 */
export function sharePreview(title: string | undefined, openGraph?: Metadata['openGraph']): Pick<Metadata, 'openGraph' | 'twitter'> {
  if (!title) return {};
  return {
    openGraph: { ...DEFAULT_OPEN_GRAPH, ...openGraph, title },
    twitter: { card: 'summary_large_image', title },
  };
}


/** 상단 메뉴는 영어로, 네 칸까지만 둡니다. About 은 더 알고 싶은 사람이 찾는 자리라 맨 끝에 둡니다. also 는 같은 칸으로 표시할 다른 경로입니다. */
export const NAV = [
  { href: '/projects', label: 'Projects', also: ['/portfolio'] as string[] },
  { href: '/posts', label: 'Posts', also: [] as string[] },
  { href: '/shelf', label: 'Shelf', also: ['/maps', '/diary'] as string[] },
  { href: '/about', label: 'About', also: ['/album'] as string[] },
] as const;

/** 바닥글에서 보여 줄 전체 길 */
export const SITEMAP = [
  { href: '/', label: '처음' },
  { href: '/projects', label: '프로젝트' },
  { href: '/posts', label: '글' },
  { href: '/shelf', label: '서재' },
  { href: '/about', label: '소개' },
  { href: '/album', label: '사진첩' },
] as const;

/**
 * 개발 이야기를 주제로 나눕니다. 위에서부터 태그가 하나라도 맞는 첫 주제에 들어갑니다.
 * color 와 motif 는 전체 글에서 그 묶음을 열었을 때 나오는 표지의 색연필 색과 낙서입니다.
 */
export const ARTICLE_TOPICS = [
  { key: 'design', title: '설계', hint: copy['/posts']['설계'], color: 'lavender', motif: 'topicplan', tags: ['아키텍처', '객체지향', '커스텀 훅', '관심사 분리', '함수형 프로그래밍', 'FSD'] },
  { key: 'product', title: '제품과 팀', hint: copy['/posts']['제품과 팀'], color: 'clay', motif: 'topicboat', tags: ['knot', '팀 협업', '서비스 기획', 'AI 워크플로우'] },
  { key: 'basics', title: '원리와 구현', hint: copy['/posts']['원리와 구현'], color: 'sage', motif: 'topictrace', tags: [] as string[] },
] as const;

/**
 * 반응이 좋았던 글. 처음 화면의 "반응이 좋았던 글"과 글 전체 페이지의 "많이 읽힌 글"이 함께 씁니다.
 * 앞에 둘수록 먼저 보입니다. 글 아이디(파일 이름)로 적습니다.
 */
export const POPULAR_POSTS = ['사용자의-84는-어디서-떠났을까', '아무도-대신-치러줄-수-없는-시험', '디자이너도-기획자도-믿지-않는-아키텍처'];

/** 회고는 우아한테크코스에서 쓴 회고와, 그 밖에 떠도는 생각들로 나눕니다. planet 을 적으면 표지에 낙서 대신 그 행성이(src/components/Planet.tsx)를 놓습니다. */
export const JOURNAL_TOPICS = [
  { key: 'woowa', title: '우아한테크코스', hint: copy['/posts']['우아한테크코스'], color: 'ochre', motif: 'ringplanet', planet: 'laptop', tags: ['우아한테크코스'] },
  { key: 'else', title: '떠도는 생각들', hint: copy['/posts']['떠도는 생각들'], color: 'sky', motif: 'topicbottle', tags: [] as string[] },
] as const;

export const CATEGORY_META = {
  article: {
    label: '개발',
    hint: copy['/posts']['개발'],
  },
  study: {
    label: '학습 노트',
    hint: copy['/posts']['학습 노트'],
  },
  journal: {
    label: '회고',
    hint: copy['/posts']['회고'],
  },
  review: {
    label: '보고 난 뒤',
    hint: copy['/posts']['감상평'],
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

/** 지원 포트폴리오 맨 위의 링크 모음. 어디로 가는지 알 수 있게 한 줄씩 적습니다. */
export const PROFILES = [
  { id: 'github' as const, label: 'GitHub', note: 'knot와 개인 프로젝트의 코드', href: SITE.links.github },
  { id: 'linkedin' as const, label: 'LinkedIn', note: '경력과 활동', href: SITE.links.linkedin },
  { id: 'velog' as const, label: 'velog', note: '직접 쓴 개발 글과 회고', href: SITE.links.velog },
];
