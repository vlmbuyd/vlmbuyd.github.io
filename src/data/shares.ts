/**
 * 회사별 페이지 맨 아래에 두는 발표와 공부 노트. 회사 파일의 shares 에는 여기 있는 이름만 골라 적습니다.
 * 발표는 카드 안에서 슬라이드와 영상, 코드랩을 바로 볼 수 있고, 노트는 서재의 학습 노트 표지를 그대로 씁니다.
 */
export type ShareTalk = {
  kind: string;
  title: string;
  body: string;
  photo: { src: string; alt: string };
  /** 슬라이드 묶음(Presentation) 이나 유튜브 영상 가운데 하나 */
  deck?: 'functional';
  youtube?: string;
  /** 새 창으로 옮기지 않고 이 자리에서 펼치는 자료 */
  lab?: { label: string; href: string };
  /** 함께 읽을 블로그 글 주소. 제목은 글에서 가져옵니다. */
  post?: string;
};

export const SHARE_TALKS = {
  'ai-workflow': {
    kind: '테코톡',
    title: 'AI는 더 잘 쓰고, 사람은 더 믿어보기로 했습니다',
    body: '저에게 몰린 결정을 팀원과 나누고, 팀 AI 워크플로우를 만든 이야기입니다.',
    photo: { src: '/talks/ai-workflow.webp', alt: '' },
    youtube: '8iYymePD_sg',
    post: '/posts/팀-ai-워크플로우를-만들고-결정권을-나누기까지/',
  },
  functional: {
    kind: '테크살롱',
    title: '함수형 프로그래밍 맛보기',
    body: '대본 없이 발표하고, 직접 만든 코드랩으로 동료들과 함께 실습했습니다.',
    photo: { src: '/photos/functional-talk.webp', alt: '' },
    deck: 'functional',
    lab: { label: '코드랩', href: 'https://functional-expedition.netlify.app/' },
  },
} satisfies Record<string, ShareTalk>;

export const SHARE_NOTES = {
  title: '공부하며 쓴 노트',
  body: '책을 읽고 동료들과 토론하며, 제가 이해한 말로 정리했습니다.',
  /** 이름은 content/series 의 파일 이름입니다. */
  lines: {
    javascript: { name: 'JavaScript', line: '코드가 실행되는 순서를 그려 가며 정리했습니다.' },
    typescript: { name: 'TypeScript', line: '타입이 어디까지 지켜 주는지 토론했습니다.' },
    functional: { name: '함수형 프로그래밍', line: '같은 코드를 세 페어가 함께 고쳐 봤습니다.' },
    'object-oriented': { name: '객체지향', line: '책에서 배운 기준으로 knot의 훅을 다시 봤습니다.' },
    'react-async': { name: 'React의 비동기', line: '직접 만든 스터디에서 같은 화면을 여러 방식으로 짜 봤습니다.' },
  },
};

export type ShareTalkId = keyof typeof SHARE_TALKS;
export type ShareNoteId = keyof typeof SHARE_NOTES.lines;
