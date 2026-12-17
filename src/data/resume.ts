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
  /** 첫 화면 제목. 공책 줄 한 줄에 한 줄씩 얹힙니다. */
  headline: ['종이 위에 게임을', '그리던 아이가,', '지금은 화면 위에'],
  lead: '사용자가 떠나는 단계를 찾아 가설을 세우고, 개선한 결과를 데이터로 검증하는 프론트엔드 개발자 김예안입니다. 기획과 디자인부터 최종 결정까지 직접 맡으며 제품 전체를 고민합니다.',
  story: [
    '어릴 적에는 종이 위에 직접 게임을 그려 친구들과 놀았습니다. 그때 내가 만든 것이 누군가에게 의미 있게 다가가는 순간의 설렘을 처음 느꼈습니다.',
    '지금은 종이 대신 화면 위에 그립니다. 좋은 제품 감각은 제품에 대한 애정에서 나온다고 믿기 때문에, 기능 하나가 아니라 사용자가 처음 들어와 떠나기까지의 전체 경험을 봅니다.',
    '우아한테크코스 8기에서는 유월로 활동했습니다. 스터디 네 개를 이끌고, 여섯 번 발표하고, 팀원 누구나 기획부터 개발까지 맡을 수 있도록 일하는 방식을 바꿨습니다.',
  ],
};

export const NOW = [
  { label: '우아한테크코스 8기', detail: '웹 프론트엔드 과정을 마무리하고 있습니다.' },
  { label: 'knot', detail: '회의 녹음을 주제별 문서로 정리하는 팀 지식 서비스의 기획과 프론트엔드를 맡고 있습니다.' },
  { label: '이 블로그', detail: '흩어져 있던 학습 노트와 회고를 한곳에 옮겨 정리하고 있습니다.' },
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

export const STATS = [
  { value: '4', unit: '개', label: '주도한 스터디', detail: 'JavaScript, 이펙티브 타입스크립트, 오브젝트, 함수형' },
  { value: '6', unit: '회', label: '우아한테크코스 발표', detail: '테코톡 1번, 데모데이 3번, 테크살롱 2번' },
  { value: '8', unit: '편', label: '기술 블로그 글', detail: '우아한테크코스 기간에 쓴 글' },
  { value: '13', unit: '편', label: '회고 글', detail: '레벨별, 주차별 회고와 프로젝트 회고' },
];

/** 팀원 피드백 원문이 모여 있는 공개 페이지 */
export const FEEDBACK_SOURCE = 'https://ajar-relish-001.notion.site/419b43517522800f8893f9401cfb357f';

/** knot 팀원 네 명에게 레벨3부터 레벨5까지 받은 피드백 원문 */
export const FEEDBACK = [
  {
    strength: '결정 기준을 세우고 팀이 바로 움직이게 했습니다',
    quote: '의사결정권자로서 혼자 정할 수 있는 일은 최대한 정해 줬기 때문에, 팀은 굳이 모두 모여 논의하지 않아도 되는 일에 시간을 쓰지 않고 바로 움직일 수 있었다.',
    when: '레벨4 스프린트 1',
  },
  {
    strength: '이해될 때까지 묻고 기술 토론을 이끌었습니다',
    quote: "'이 정도면 받아들일 수 있어'가 아니라 이해가 될 때까지 물어보는 자세 덕분에 프론트엔드 팀 전체적으로 봤을 때 작은 것 하나라도 얼렁뚱땅 넘어가지 않을 수 있었다.",
    when: '레벨3 5주차',
  },
  {
    strength: '팀원이 기획부터 개발까지 맡도록 일하는 방식을 바꿨습니다',
    quote: '함께 논의하고, 기획까지 주도성을 팀원에게 준 것 덕분에 정말 많이 성장할 수 있었다.',
    when: '레벨4 스프린트 3',
  },
  {
    strength: '문서와 QA 기준으로 서비스 품질을 지켰습니다',
    quote: '꼼꼼한 문서화가 차근차근 쌓이다보니 QA를 진행할 때에도 꼼꼼한 QA리스트가 나왔고, 덕분에 정말 안정적인 소프트웨어를 만들어 갈 수 있었음.',
    when: '레벨4 스프린트 2',
  },
  {
    strength: '사용 기록으로 제품을 판단했습니다',
    quote: '퍼널 기반으로 사용자의 행동을 탐색하는 방향이 너무 좋았다. 개발자가 어떤 식으로 생각해야 하는지 깨달은 느낌',
    when: '레벨4 스프린트 3',
  },
  {
    strength: '회고와 피드백 시간을 먼저 제안했습니다',
    quote: '자칫 잊을 수 있는 정기적인 피드백시간을 가질 수 있도록 말해주어 현재 서로 나아가는 방향이 잘 맞는지 확인할 수 있었고 더 좋은 방법이 있을지 논의할 수 있도록 만들어 줌',
    when: '레벨3 8주차',
  },
];

export const TIMELINE: TimelineItem[] = [
  { period: '2026.02 ~ 2026.12', title: '우아한테크코스 8기', detail: '웹 프론트엔드 (유월)', kind: 'program' , slug: 'woowacourse' },
  { period: '2025.01 ~ 2025.12', title: 'SW중심대학사업단 창업 부문', detail: '프로젝트 2건 선정 및 수행', kind: 'activity' , slug: 'sw-univ' },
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
