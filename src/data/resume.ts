import copy from '@/data/page-copy.json';
/**
 * 이력 데이터.
 * 나중에 모아(moa-career)에서 관리하는 이력과 맞출 수 있도록 화면과 분리해 두었습니다.
 * 이 파일을 갱신하면 소개 페이지와 첫 화면에 함께 반영됩니다.
 */

/** 걸어온 길 끝에 붙는 학력. 활동은 content/activities 에서 읽습니다. */
export const EDUCATION = { period: '2020.03 ~ 2026.02', title: '한양대학교 ERICA', detail: 'ICT융합학부 미디어테크놀로지 전공', mark: 'hanyang' } as const;

/** 그림책 한 장마다 제목의 한 구절에 연필로 표시합니다. link 가 있으면 본문 아래에 이어 읽을 글을 붙입니다. */
export const STORY_PAGES: readonly {
  art: 'paper' | 'watch' | 'code' | 'phone' | 'bug' | 'compass';
  title: readonly [string, string, string];
  text: string;
  link?: { href: string; label: string };
}[] = [
  {
    art: 'paper',
    title: ['종이 한 장', '에', '게임을 그렸습니다.'],
    text: copy['/']['만드는 사람이 되기까지 1'],
  },
  {
    art: 'watch',
    title: ['처음', '으로', '서비스를 만들었습니다.'],
    text: copy['/']['만드는 사람이 되기까지 2'],
    link: { href: '/posts/processing-watch-face-디자인/', label: '워치 페이스를 만든 이야기' },
  },
  {
    art: 'code',
    title: ['코드', '로', '만드는 재미를 알았습니다.'],
    text: copy['/']['만드는 사람이 되기까지 3'],
  },
  {
    art: 'phone',
    title: ['실제 사용자', '에게', '건네 봤습니다.'],
    text: copy['/']['만드는 사람이 되기까지 4'],
  },
  {
    art: 'bug',
    title: ['버그', '를 따라', '기본기를 파고들었습니다.'],
    text: copy['/']['만드는 사람이 되기까지 5'],
  },
  {
    art: 'compass',
    title: ['왜', ' 만드는지를', '먼저 묻습니다.'],
    text: copy['/']['만드는 사람이 되기까지 6'],
  },
];

export const PRINCIPLES = [
  {
    title: '문제를 정의하고 지표로 검증합니다',
    body: '사용 기록에서 사용자가 떠나는 단계를 찾아 가설을 세우고, 개선한 결과를 데이터로 확인합니다. 검증에 실패한 가설도 기록으로 남깁니다.',
    motif: 'magnifier',
  },
  {
    title: '근거를 설명할 수 있는 코드를 씁니다',
    body: '근본 원인을 찾아 고칩니다. 구현은 AI 에이전트에게 맡겨도, 대안의 트레이드오프를 비교한 판단과 테스트 검증은 직접 합니다.',
    motif: 'braces',
  },
  {
    title: '함께 잘하는 팀을 만듭니다',
    body: '팀원에게 결정권을 위임하고, 각자 기획부터 개발까지 맡을 수 있도록 AI 워크플로우를 만들었습니다. 배운 것을 나누는 자리를 먼저 만듭니다.',
    motif: 'bubble',
  },
];

export const SKILLS = [
  { group: '주로 쓰는 것', items: ['TypeScript', 'React', 'TanStack Query', 'Zustand', 'Vitest', 'Playwright'] },
  { group: '함께 다뤄 본 것', items: ['Next.js', 'Emotion', 'Webpack', 'Vite', 'Storybook', 'MSW', 'Electron', 'PWA'] },
  { group: '일하는 방식', items: ['Claude Code', 'Figma', 'GitHub', 'Jira', 'Notion'] },
];
