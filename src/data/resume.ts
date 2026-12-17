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
  /** 활동 페이지가 있으면 src/content/activities 의 파일 이름 */
  slug?: string;
};

export const INTRO = {
  greeting: '안녕하세요!',
  /** 첫 화면 제목. 공책 줄 한 줄에 한 줄씩 얹힙니다. 마지막 줄의 circled 에 동그라미를 칩니다. */
  headline: ['만드는 게 좋아서,', '같이 만드는 게'],
  lastLine: { before: '더 ', circled: '좋아진', after: ' 사람.' },
  lead: '원래는 원리를 끝까지 파고드는 일이 제일 즐거웠습니다. AI와 함께 만드는 지금은 그 기본기 위에서 무엇을 왜 만드는지를 먼저 묻습니다. 제가 만든 제품을 오래 아끼고, 쓰는 사람이 처음 들어와 떠나기까지를 끝까지 봅니다.',
  story: [
    '어릴 때는 종이에 게임판을 그려 친구들과 놀았습니다. 내가 만든 것으로 누군가 즐거워하는 순간이 좋아서, 지금도 무언가를 만드는 일이 제일 재밌습니다. 혼자보다 여럿이 같이 만들 때 더 그렇습니다.',
    '처음에는 원리를 파고드는 쪽에 마음이 갔습니다. 실행 컨텍스트, 타입 추론, 렌더링 과정처럼 바닥에 깔린 것을 끝까지 따라가 보는 공부가 즐거웠고, 그 기본기가 지금 내리는 판단의 근거가 됐습니다.',
    'AI가 구현을 거들어 주는 지금은 무엇을 왜 만드는지를 먼저 고민합니다. 사용 기록에서 사람들이 떠나는 지점을 찾고, 가설을 세워 고친 뒤 데이터로 확인합니다. 좋은 제품 감각은 결국 제품을 아끼는 마음에서 나온다고 믿습니다.',
    '우아한테크코스 8기에서는 유월로 활동했습니다. 스터디 네 개를 이끌고 여섯 번 발표했고, 팀원 누구나 기획부터 개발까지 맡을 수 있도록 일하는 방식을 함께 바꿨습니다.',
  ],
};

/** 첫 화면의 그림책. 한 장에 한 시기씩, 어릴 적부터 앞으로 하고 싶은 일까지 이어집니다. */
export const STORY_PAGES = [
  {
    art: 'game',
    when: '어릴 적',
    title: '종이에 그린 게임판',
    text: '종이에 게임판을 그려 친구들과 놀았습니다. 내가 만든 것으로 누군가 즐거워하는 순간이 좋아서, 무언가를 만드는 일이 제일 재밌었습니다.',
  },
  {
    art: 'likelion',
    when: '대학생 때',
    title: '혼자보다 같이',
    text: '멋쟁이사자처럼과 UMC에서 여럿이 함께 서비스를 만들었습니다. 혼자 만들 때보다 같이 만들 때 더 즐겁다는 것을 알게 됐습니다.',
  },
  {
    art: 'magnifier',
    when: '파고들 때',
    title: '바닥까지 따라가기',
    text: '실행 컨텍스트, 타입 추론, 렌더링 과정처럼 바닥에 깔린 것을 끝까지 따라가 보는 공부를 좋아했고, 그 기본기가 지금 내리는 판단의 근거가 됐습니다.',
  },
  {
    art: 'knot',
    when: '지금',
    title: '무엇을 왜 만들지',
    text: '우아한테크코스 8기에서 knot을 만들고 있습니다. AI가 구현을 거들어 주는 지금은, 사용자가 떠나는 지점을 찾고 가설을 세워 고치는 일을 먼저 합니다.',
  },
  {
    art: 'summit',
    when: '앞으로',
    title: '오래 아끼는 개발자',
    text: '제가 만든 제품을 오래 아끼고, 쓰는 사람이 처음 들어와 떠나기까지를 끝까지 지켜보는 개발자가 되려고 합니다.',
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

/** knot 팀원들이 회고에서 꼽아 준 강점. 원문은 옮기지 않고 요지만 남깁니다. */
export const FEEDBACK = [
  {
    strength: '결정 기준을 세우고 팀이 바로 움직이게 했습니다',
    when: '레벨4 스프린트 1',
  },
  {
    strength: '이해될 때까지 묻고 기술 토론을 이끌었습니다',
    when: '레벨3 5주차',
  },
  {
    strength: '팀원이 기획부터 개발까지 맡도록 일하는 방식을 바꿨습니다',
    when: '레벨4 스프린트 3',
  },
  {
    strength: '문서와 QA 기준으로 서비스 품질을 지켰습니다',
    when: '레벨4 스프린트 2',
  },
  {
    strength: '사용 기록으로 제품을 판단했습니다',
    when: '레벨4 스프린트 3',
  },
  {
    strength: '회고와 피드백 시간을 먼저 제안했습니다',
    when: '레벨3 8주차',
  },
];

export const TIMELINE: TimelineItem[] = [
  { period: '2026.02 ~ 2026.12', title: '우아한테크코스 8기', detail: '웹 프론트엔드 (유월)', kind: 'program' , slug: 'woowacourse' },
  { period: '2025.01 ~ 2025.12', title: 'SW중심대학사업단 창업 부문', detail: '프로젝트 2건 선정, OUCH!와 프록스', kind: 'activity' , slug: 'sw-univ' },
  { period: '2024.06 ~ 2025.06', title: '산학협력 캡스톤디자인 (가비아)', detail: 'Open API 기반 웹 서비스 기획과 개발', kind: 'activity' , slug: 'capstone' },
  { period: '2024.03 ~ 2025.08', title: 'UMC 6 ~ 8기 Web 파트', detail: '대학생 개발 연합 동아리, 7기와 8기 Web 파트장', kind: 'activity' , slug: 'umc' },
  { period: '2024.03 ~ 2024.12', title: '멋쟁이사자처럼 12기', detail: '프론트엔드', kind: 'activity' , slug: 'likelion' },
  { period: '2020.03 ~ 2026.02', title: '한양대학교 ERICA', detail: 'ICT융합학부 미디어테크놀로지 전공', kind: 'education' },
];

export const SKILLS = [
  { group: '주로 쓰는 것', items: ['TypeScript', 'React', 'TanStack Query', 'Zustand', 'Vitest', 'Playwright'] },
  { group: '함께 다뤄 본 것', items: ['Next.js', 'Emotion', 'Webpack', 'Vite', 'Storybook', 'MSW', 'Electron', 'PWA'] },
  { group: '일하는 방식', items: ['Claude Code', 'Figma', 'GitHub', 'Jira', 'Notion'] },
];
