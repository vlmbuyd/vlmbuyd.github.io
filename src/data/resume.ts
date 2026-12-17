/**
 * 이력 데이터.
 * 나중에 모아(moa-career)에서 관리하는 이력과 맞출 수 있도록 화면과 분리해 두었습니다.
 * 이 파일을 갱신하면 소개 페이지와 홈 화면에 함께 반영됩니다.
 */

export type TimelineItem = {
  period: string;
  title: string;
  detail?: string;
  kind: 'education' | 'program' | 'activity' | 'work';
  mark?: 'hanyang';
  /** 활동 페이지가 있으면 src/content/activities 의 파일 이름 */
  slug?: string;
};

export const INTRO = {
  greeting: '안녕하세요!',
  /** 첫 화면 제목. 공책 줄 한 줄에 한 줄씩 얹힙니다. 마지막 줄의 circled 에 동그라미를 칩니다. */
  headline: ['만드는 게 좋아서,', '같이 만드는 게'],
  lastLine: { before: '더 ', circled: '좋아진', after: ' 사람.' },
  /** 제목 바로 아래, 누구인지 밝히는 한두 문장 */
  who: { name: '프론트엔드 개발자 김예안입니다.', line: '원리를 끝까지 파고든 기본기 위에서 무엇을 왜 만들지 먼저 묻고, 쓰는 사람이 처음 들어와 떠나기까지를 끝까지 지켜봅니다.' },
  lead: '원래는 원리를 끝까지 파고드는 일이 제일 즐거웠습니다. AI와 함께 만드는 지금은 그 기본기 위에서 무엇을 왜 만드는지를 먼저 묻습니다. 제가 만든 제품을 오래 아끼고, 쓰는 사람이 처음 들어와 떠나기까지를 끝까지 봅니다.',
  story: [
    '어릴 때는 종이에 게임판을 그려 친구들과 놀았습니다. 내가 만든 것으로 누군가 즐거워하는 순간이 좋아서, 지금도 무언가를 만드는 일이 제일 재밌습니다. 혼자보다 여럿이 같이 만들 때 더 그렇습니다.',
    '처음에는 원리를 파고드는 쪽에 마음이 갔습니다. 실행 컨텍스트, 타입 추론, 렌더링 과정처럼 바닥에 깔린 것을 끝까지 따라가 보는 공부가 즐거웠고, 그 기본기가 지금 내리는 판단의 근거가 됐습니다.',
    'AI가 구현을 거들어 주는 지금은 무엇을 왜 만드는지를 먼저 고민합니다. 사용 기록에서 사람들이 떠나는 지점을 찾고, 가설을 세워 고친 뒤 데이터로 확인합니다. 좋은 제품 감각은 결국 제품을 아끼는 마음에서 나온다고 믿습니다.',
    '우아한테크코스 8기에서는 유월로 활동했습니다. 스터디 네 개를 이끌고 여섯 번 발표했고, 팀원 누구나 기획부터 개발까지 맡을 수 있도록 일하는 방식을 함께 바꿨습니다.',
  ],
};

/** 그림책 한 장마다 제목의 한 구절에 연필로 표시합니다. */
export const STORY_PAGES = [
  {
    art: 'board',
    title: ['종이 한 장', '에', '게임을 그렸습니다.'],
    text: '어릴 적엔 종이에 게임판을 그려 친구들에게 건넸습니다. 제가 만든 판 위에서 친구들이 한참을 노는 모습이 좋았습니다. 그때부터 만든 것을 누군가에게 건네는 일에 마음이 갔습니다.',
  },
  {
    art: 'together',
    title: ['같이', ' 만드는 게', '더 좋아졌습니다.'],
    text: '대학에서 동료들과 처음 서비스를 만들었습니다. 혼자 긋던 선을 여럿이 이어 그리니 훨씬 재밌었습니다.',
  },
  {
    art: 'street',
    title: ['직접', ' 들고 나가', '건네 봤습니다.'],
    text: '만든 서비스를 들고 밖으로 나가 한 사람씩 직접 소개했습니다. 눈앞에서 써 보는 표정을 보고 나니, 누가 어떻게 쓰는지가 더 궁금해졌습니다.',
  },
  {
    art: 'study',
    title: ['잘 짠 코드', '가', '궁금해졌습니다.'],
    text: '오래 쓰일 서비스를 만들다 보니 좋은 코드가 무엇인지 알고 싶어졌습니다. 실행 컨텍스트, 타입 추론, 렌더링처럼 바닥에 깔린 원리를 끝까지 파고들며 기본기를 다졌습니다.',
  },
  {
    art: 'knot',
    title: ['쓰는 사람', '을', '먼저 봅니다.'],
    text: 'AI가 구현을 거드는 지금은 무엇을 왜 만들지를 먼저 묻습니다. knot을 만들며 사람들이 어디서 떠나는지 찾고, 가설을 세워 고친 뒤 데이터로 확인합니다.',
  },
  {
    art: 'mountain',
    title: ['제품', '을 오래', '아끼고 싶습니다.'],
    text: '제가 만든 제품에 애정을 갖고, 쓰는 사람이 처음 들어와 떠나기까지를 끝까지 지켜보는 프로덕트 엔지니어를 지향합니다.',
  },
] as const;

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

export const STATS = [
  { value: '4', unit: '개', label: '주도한 스터디', detail: 'JavaScript, 이펙티브 타입스크립트, 오브젝트, 함수형' },
  { value: '6', unit: '회', label: '우아한테크코스 발표', detail: '테코톡 1번, 데모데이 3번, 테크살롱 2번' },
  { value: '8', unit: '편', label: '기술 블로그 글', detail: '우아한테크코스 기간에 쓴 글' },
  { value: '13', unit: '편', label: '회고 글', detail: '레벨별, 주차별 회고와 프로젝트 회고' },
];

export const TIMELINE: TimelineItem[] = [
  { period: '2026.02 ~ 2026.12', title: '우아한테크코스 8기', detail: '웹 프론트엔드 (유월)', kind: 'program' , slug: 'woowacourse' },
  { period: '2025.01 ~ 2025.12', title: 'SW중심대학사업단 창업 부문', detail: 'OUCH! 팀장으로 기획과 디자인, 프론트엔드 개발 담당', kind: 'activity' , slug: 'sw-univ' },
  { period: '2024.06 ~ 2025.06', title: '산학협력 캡스톤디자인 (가비아)', detail: 'Open API 기반 웹 서비스 기획과 개발', kind: 'activity' , slug: 'capstone' },
  { period: '2024.03 ~ 2025.08', title: 'UMC 6 ~ 8기 Web 파트', detail: '6기 팀매니저 개발, 7기와 8기 Web 파트장', kind: 'activity' , slug: 'umc' },
  { period: '2024.03 ~ 2024.12', title: '멋쟁이사자처럼 12기', detail: '우아톤과 중앙 해커톤, 축제 웹앱과 동아리 홈페이지 개발', kind: 'activity' , slug: 'likelion' },
  { period: '2020.03 ~ 2026.02', title: '한양대학교 ERICA', detail: 'ICT융합학부 미디어테크놀로지 전공', kind: 'education', mark: 'hanyang' },
];

export const SKILLS = [
  { group: '주로 쓰는 것', items: ['TypeScript', 'React', 'TanStack Query', 'Zustand', 'Vitest', 'Playwright'] },
  { group: '함께 다뤄 본 것', items: ['Next.js', 'Emotion', 'Webpack', 'Vite', 'Storybook', 'MSW', 'Electron', 'PWA'] },
  { group: '일하는 방식', items: ['Claude Code', 'Figma', 'GitHub', 'Jira', 'Notion'] },
];
