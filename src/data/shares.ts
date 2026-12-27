/**
 * 회사별 페이지의 사례 아래에 두는 프로젝트 카드, 발표, 공부한 주제.
 * 회사 파일의 more 와 shares 에는 여기 있는 이름만 골라 적습니다. 공고에 맞춰 달리 말할 때만 회사 파일에 what 과 did 를 적습니다.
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
  /** 발표를 준비하며 쓴 서재의 공부 노트 */
  note?: { label: string; href: string };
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
    note: { label: '함수형 프로그래밍 노트', href: '/shelf/functional/' },
  },
} satisfies Record<string, ShareTalk>;

/**
 * 사례로 풀지 않고 카드 한 장으로 보여 주는 프로젝트. 이력서에도 같은 문장을 씁니다.
 * 무엇인지 한 줄, 사용자와 한 일 한 문장, 숫자 하나만 둡니다. 더 긴 소개는 프로젝트 페이지에 있습니다. **굵게** 를 쓸 수 있습니다.
 */
export type ShareProject = { what: string; did: string; number?: { value: string; label: string } };

export const SHARE_PROJECTS: Record<string, ShareProject> = {
  hanjari: {
    what: '교내 동아리를 찾는 플랫폼',
    did: '운영진이 정보를 직접 관리하는 화면을 만들고, **의견 창을 열어 사용자의 불편을 듣고 개선**했습니다.',
    number: { value: '3,216명', label: '6개월 누적 사용자' },
  },
  ouch: {
    what: '외국인을 위한 의료 통역 앱',
    did: '**유학생을 직접 인터뷰**해 병원에서 겪는 어려움을 듣고, 버튼을 누르지 않아도 이어지는 통역을 만들었습니다.',
    number: { value: '96명', label: '설문에 답한 유학생' },
  },
  falling: {
    what: '축제 부스를 찾는 모바일 웹',
    did: '**걸으면서 한 손으로 검색하는 상황**을 생각해, 이름을 다 입력하지 않아도 부스를 찾게 했습니다.',
    number: { value: '2,600명', label: '축제 기간 누적 사용자' },
  },
};

/** 사례 뒤에 오는 구역의 이름. 목차와 큰 제목, PDF 가 같은 말을 씁니다. */
export const SECTIONS = { talks: '고민과 결정', shares: '발표', notes: '공부' } as const;
/** 회사별 페이지에서는 위의 셋을 이 이름 하나로 묶습니다. 목차에도 이 이름 하나만 나옵니다. */
export const RECORDS = { title: '함께 고민하고 나눈 기록', lead: '팀에서 비교하고 결정한 일과 동료들에게 발표한 이야기, 함께 토론하며 공부한 주제입니다.' } as const;

/** 공부한 주제 옆에 작은 그림으로 함께 두는 컨셉맵 하나. 그 지도가 든 노트에만 붙습니다. 그림은 실제 화면에서 작아도 글자가 읽히는 곳만 잘랐습니다. */
export const SHARE_MAP = {
  id: 'execution-steps',
  photo: { dark: '/archive/study/call-stack-dark.webp', navy: '/archive/study/call-stack-navy.webp', width: 405, height: 243 },
  alt: '컨셉맵에서 콜 스택에 Global, getUser, fetchData가 쌓인 부분',
};

export const SHARE_NOTES = {
  body: '자주 쓰는 기술이 왜 그렇게 동작하는지 제 말로 설명하려고, 동료들과 토론하며 공부하고 노트로 남겼습니다.',
  /**
   * 이름은 content/series 의 파일 이름입니다. line 에는 무엇을 주로 공부했는지 한 문장으로 적습니다.
   * 노트 전체로 가는 길은 저절로 붙습니다. 학습 노트 한 편으로는 바로 잇지 않고, 실력을 보여 줄 만한 직접 쓴 글만 post 에 적습니다.
   */
  lines: {
    javascript: {
      name: 'JavaScript',
      line: '스코프와 클로저에서 이벤트 루프와 async/await까지, 코드가 어떤 순서로 실행되는지 공부했습니다.',
    },
    network: {
      name: 'HTTP와 네트워크',
      line: 'DNS와 TCP로 서버에 연결되는 과정부터, 응답이 없을 때 다시 보내도 되는 요청과 브라우저가 먼저 보내는 preflight까지 공부하고 있습니다.',
    },
    'react-async': {
      name: 'React의 에러와 로딩',
      line: '같은 화면을 다섯 가지 방식으로 다시 짜며, try/catch가 놓치는 에러를 ErrorBoundary와 Suspense가 어떻게 다루는지 비교했습니다.',
    },
    typescript: {
      name: 'TypeScript',
      line: '타입이 추론되고 좁혀지는 과정과, 타입 검사가 지켜 주지 못하는 곳을 토론하며 공부했습니다.',
    },
    'object-oriented': {
      name: '객체지향 설계',
      line: '응집도와 결합도를 공부하고, 그 기준으로 knot의 훅과 폴더 구조를 다시 살펴봤습니다.',
      post: '/posts/스스로-일하고-함께-일하는-훅/',
    },
  } satisfies Record<string, { name: string; line: string; post?: string }>,
};

export type ShareTalkId = keyof typeof SHARE_TALKS;
export type ShareNoteId = keyof typeof SHARE_NOTES.lines;
