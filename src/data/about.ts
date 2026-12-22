/**
 * 소개 페이지의 짜임. 글은 src/data/page-copy.json 의 '/about' 에 있고, 여기에는 장마다 실리는 칸과 이어 볼 곳만 적습니다.
 */
type Door = { label: string; href: string };

/** 이야기 여덟 장. cut 은 첫 화면의 그림책에 실리는 칸(src/app/about/toon/panels.ts), key 는 제목에서 연필로 밑줄을 긋는 말입니다. */
export const CHAPTERS: { cut: 'classroom' | 'laundry' | 'watch' | 'festival' | 'leading' | 'script' | 'puzzle' | 'bridge'; key: string; links: Door[] }[] = [
  { cut: 'classroom', key: '게임', links: [{ label: '화면 위에 그림을 그리는 일', href: '/posts/ai-시대에-이렇게-죽을-순-없어' }] },
  { cut: 'laundry', key: '세탁실', links: [{ label: '세탁실에서 공부하던 이야기', href: '/posts/이-정도는-다-하는-거지' }] },
  { cut: 'watch', key: '그림', links: [{ label: '워치페이스를 만든 이야기', href: '/posts/processing-watch-face-디자인' }] },
  { cut: 'festival', key: '2,600명', links: [{ label: '멋쟁이사자처럼에서 보낸 해', href: '/activities/likelion' }] },
  { cut: 'leading', key: '돕는 자리', links: [{ label: 'UMC에서 보낸 세 기수', href: '/activities/umc' }] },
  { cut: 'script', key: '나누기', links: [{ label: '용기 내어 해 본 발표', href: '/posts/우아한테크코스-8기-레벨13-4주차-회고-나만의-뾰족한-송곳-만들기' }] },
  { cut: 'puzzle', key: '같이', links: [{ label: '우아한테크코스에서 보낸 해', href: '/activities/woowacourse' }] },
  { cut: 'bridge', key: '애정', links: [{ label: '사용자의 84%는 어디서 떠났을까', href: '/posts/사용자의-84는-어디서-떠났을까' }, { label: 'knot', href: '/projects/knot' }] },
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
