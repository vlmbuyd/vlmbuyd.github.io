/**
 * 소개 페이지에 이어 붙이는 것들. 글은 src/data/page-copy.json 의 '/about' 에 있고, 여기에는 이야기마다 이어 볼 곳과 숫자만 적습니다.
 */
type Door = { label: string; href: string };

/** 이야기 여섯 장. x 는 넓은 화면에서 그 장의 별이 놓이는 자리(%)입니다. 별은 이웃한 별과 점선으로 이어집니다. */
export const CHAPTERS: { x: number; links: Door[] }[] = [
  { x: 47, links: [{ label: '화면 위에 그림을 그리는 일', href: '/posts/ai-시대에-이렇게-죽을-순-없어' }] },
  { x: 56, links: [{ label: '불확실해서 더 아름다운 미래', href: '/posts/우리의-미래는-불확실하기에-더-아름답다' }] },
  { x: 43, links: [{ label: '세탁실에서 공부하던 이야기', href: '/posts/이-정도는-다-하는-거지' }] },
  { x: 57, links: [{ label: '다이노 워치페이스', href: '/posts/processing-watch-face-디자인' }] },
  { x: 45, links: [{ label: '한자리', href: '/projects/hanjari' }, { label: 'OUCH!', href: '/projects/ouch' }, { label: '멋쟁이사자처럼', href: '/activities/likelion' }] },
  { x: 53, links: [{ label: 'knot', href: '/projects/knot' }, { label: '우아한테크코스', href: '/activities/woowacourse' }] },
];

/** 좋아하는 것. 이름은 page-copy.json 의 '/about' 항목 이름과 같습니다. */
export const LIKES: { name: '농구' | '춤' | '야구' | '책과 영화' | '글쓰기'; door?: Door }[] = [
  { name: '농구' },
  { name: '춤' },
  { name: '야구' },
  { name: '책과 영화', door: { label: '서재 구경하기', href: '/shelf' } },
  { name: '글쓰기', door: { label: '생각들 읽기', href: '/diary' } },
];

export const NUMBERS = [
  { value: '2,600', unit: '명', label: '축제 웹앱 FAll:ing 누적 사용자' },
  { value: '1,700', unit: '명', label: '한자리 월간 활성 사용자' },
  { value: '6', unit: '회', label: '우아한테크코스에서 한 발표' },
  { value: '5', unit: '개', label: '우아한테크코스에서 한 스터디' },
];
