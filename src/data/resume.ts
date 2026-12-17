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
};

export const INTRO = {
  greeting: '안녕하세요!',
  /** 첫 화면 제목. 공책 줄 한 줄에 한 줄씩 얹힙니다. */
  headline: ['종이 위에 게임을', '그리던 아이가,', '지금은 화면 위에'],
  lead: '코드로 사용자에게 감각적이고 가치 있는 경험을 전달하고 싶은 프론트엔드 개발자입니다. 동작 원리를 끝까지 파고들고, 기능 너머의 인터랙션까지 고민합니다.',
  story: [
    '어릴 적에는 종이 위에 직접 게임을 그려 친구들과 놀았습니다. 그때 내가 만든 것이 누군가에게 의미 있게 다가가는 순간의 설렘을 처음 느꼈습니다.',
    '지금은 종이 대신 화면 위에 그립니다. 그때의 설렘을 기준 삼아, 누가 써도 자연스럽고 오래 기억에 남는 경험을 만들고 있습니다.',
  ],
};

export const NOW = [
  { label: '우아한테크코스 8기', detail: '웹 프론트엔드 과정을 마무리하고 있습니다.' },
  { label: 'knot', detail: '회의의 결정을 팀의 기억으로 남기는 서비스를 만들고 있습니다.' },
  { label: 'plop, 모아', detail: '내가 매일 쓰는 도구를 직접 만들어 쓰고 있습니다.' },
];

export const PRINCIPLES = [
  {
    title: '원리부터 이해합니다',
    body: '빠르게 변하는 기술 속에서도 동작 원리를 깊이 이해하려고 합니다. 설정 하나도 직접 쳐 보고, 일부러 깨뜨려 보며 배웁니다.',
    motif: 'magnifier',
  },
  {
    title: '읽히는 코드를 씁니다',
    body: '누가 읽어도 이해하기 쉽고 의도가 분명하게 드러나는 코드를 지향합니다. 다음 사람이 덜 헤매는 코드가 좋은 코드라고 생각합니다.',
    motif: 'braces',
  },
  {
    title: '손끝의 감각을 설계합니다',
    body: '기능이 동작하는 것에서 멈추지 않고, 누르고 기다리고 넘기는 순간의 감각까지 설계해 완성도 높은 경험을 만듭니다.',
    motif: 'pencil',
  },
];

export const TIMELINE: TimelineItem[] = [
  { period: '2026.02 ~ 2026.12', title: '우아한테크코스 8기', detail: '웹 프론트엔드', kind: 'program' },
  { period: '2025.01 ~ 2025.12', title: 'SW중심대학사업단 창업 부문', detail: '프로젝트 2건 선정 및 수행', kind: 'activity' },
  { period: '2024.09 ~ 2025.08', title: 'UMC 7, 8기 Web 파트장', detail: '웹 파트 운영과 스터디 진행', kind: 'activity' },
  { period: '2024.06 ~ 2025.06', title: '산학협력 캡스톤디자인 (가비아)', detail: 'Open API 기반 웹 서비스 기획과 개발', kind: 'activity' },
  { period: '2024.03 ~ 2024.12', title: '멋쟁이사자처럼 12기', detail: '프론트엔드 세션', kind: 'activity' },
  { period: '2024.03 ~ 2024.08', title: 'UMC 6기 Web 파트원', kind: 'activity' },
  { period: '2020.03 ~ 2026.02', title: '한양대학교 ERICA', detail: 'ICT융합학부 미디어테크놀로지 전공', kind: 'education' },
];

export const SKILLS = [
  { group: '주로 쓰는 것', items: ['TypeScript', 'React', 'JavaScript', 'HTML/CSS'] },
  { group: '함께 다뤄 본 것', items: ['Next.js', 'TanStack Query', 'Emotion', 'Webpack', 'Vite', 'Vitest', 'Playwright', 'Storybook', 'Electron', 'PWA'] },
  { group: '협업', items: ['Git', 'GitHub', 'Figma', 'Jira', 'Notion', 'Slack'] },
];
