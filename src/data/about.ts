/**
 * 소개 페이지의 짜임. 글은 src/data/page-copy.json 의 '/about' 에 있고, 여기에는 장면마다 깔리는 배경과 이어 볼 곳만 적습니다.
 */
type Door = { label: string; href: string };

/** 이야기 여덟 장. bg 는 public/about/bg-이름.webp (scripts/paint/scenes.py) 입니다. */
export const CHAPTERS: { bg: string; links: Door[] }[] = [
  { bg: 'classroom', links: [{ label: '화면 위에 그림을 그리는 일', href: '/posts/ai-시대에-이렇게-죽을-순-없어' }] },
  { bg: 'dorm', links: [{ label: '세탁실에서 공부하던 이야기', href: '/posts/이-정도는-다-하는-거지' }] },
  { bg: 'sunset', links: [{ label: '워치페이스를 만든 이야기', href: '/posts/processing-watch-face-디자인' }] },
  { bg: 'festival', links: [{ label: '멋쟁이사자처럼에서 보낸 해', href: '/activities/likelion' }] },
  { bg: 'tree', links: [{ label: 'UMC에서 보낸 세 기수', href: '/activities/umc' }] },
  { bg: 'hall', links: [{ label: '용기 내어 해 본 발표', href: '/posts/우아한테크코스-8기-레벨13-4주차-회고-나만의-뾰족한-송곳-만들기' }] },
  { bg: 'starry', links: [{ label: '우아한테크코스에서 보낸 해', href: '/activities/woowacourse' }] },
  { bg: 'dawn', links: [{ label: '사용자의 84%는 어디서 떠났을까', href: '/posts/사용자의-84는-어디서-떠났을까' }, { label: 'knot', href: '/projects/knot' }] },
];

/** 직접 쓴 글과 일기에서 가져온 줄. 쪽지로 빨랫줄에 겁니다. 원문 그대로 적고 줄만 나눕니다. 글에서 그 줄이 고쳐지거나 사라지면 쪽지도 걸리지 않습니다. */
export const SAID: { post?: string; diary?: string; line: string }[] = [
  { post: '이-정도는-다-하는-거지', line: '나는 무언가에 꽂히면\n다른 건 아무것도 안 보인다.' },
  { diary: '2026-03-26', line: '욕심이 생겨 버려서\n일을 너무 많이 벌여 버림..' },
  { post: '우리의-미래는-불확실하기에-더-아름답다', line: '짜잔.\n어때요, 멋지죠?\n그게 좋았다.' },
  { diary: '2026-03-05', line: '조금 느리더라도 명확하게\n전달하는 게 중요하다.' },
  { post: '참으로-시시한-모험이었어', line: '시간 가는 줄 모르고 치열하게\n논의를 주고받던 시간들.' },
  { diary: '2026-01-01', line: '그래도 어쩌겠어.\n다시 일어나서 다시 해야지.' },
];

/** '저는 이런 사람입니다' 에서 하나씩 이어 볼 곳. 앞의 넷은 크게, 뒤의 둘은 나란히 놓입니다. */
export const TRAITS: Record<1 | 2 | 3 | 4 | 5 | 6, Door[]> = {
  1: [{ label: 'knot', href: '/projects/knot' }],
  2: [{ label: '사용자의 84%는 어디서 떠났을까', href: '/posts/사용자의-84는-어디서-떠났을까' }],
  3: [
    { label: '디자이너도 기획자도 믿지 않는 아키텍처', href: '/posts/디자이너도-기획자도-믿지-않는-아키텍처' },
    { label: '끊긴 답변을 이어 받는 구조', href: '/projects/knot' },
  ],
  4: [{ label: '한자리', href: '/projects/hanjari' }, { label: 'OUCH!', href: '/projects/ouch' }],
  5: [{ label: '결정권을 나누기까지', href: '/posts/팀-ai-워크플로우를-만들고-결정권을-나누기까지' }],
  6: [{ label: '스터디와 발표 기록', href: '/activities/woowacourse' }],
};
