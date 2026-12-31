/**
 * AI 없이 발행할 때 쓰는 썸네일 낙서. 글에 자주 나온 이야기 둘을 골라 사물로 바꾸고, 하나의 장면으로 엮습니다.
 * 같은 이야기를 다룬 글이라도 짝, 자리, 크기, 잇는 선이 달라 글마다 다른 그림이 됩니다. 나온 그림은 AI가 그린 것과 같은 검사(checkDoodle)를 거칩니다.
 * 사물은 자로 그은 듯한 밑그림이고, byHand 가 손으로 그은 선으로 바꿉니다. 아이콘 두 개를 화살표로 이은 그림이 되지 않게 한 바닥에 놓인 장면으로 엮습니다.
 * 사물은 이 파일에만 있는 새 그림입니다. 선끼리 비쳐 보이므로 한 사물 안에서 면을 겹치지 않습니다.
 */
import { checkDoodle, hash, rng, type DoodleDraft, type Stroke } from '@/lib/visuals';

type Look = Omit<Stroke, 'd'>;
type Piece = [d: string, look?: Look];
/** 가운데가 0, 0 이고 한 변이 100 인 칸에 그린 사물 */
type Thing = { name: string; about: string; words: RegExp; draw: Piece[] };

const P: Look = { fill: 'paper' };
const T: Look = { fill: 'tint' };
const A: Look = { accent: true };
const thin: Look = { w: 0.65 };
const dash: Look = { dash: true, w: 0.7 };

const ring = (x: number, y: number, r: number) => {
  const k = r * 0.56;
  return `M${x - r} ${y} C${x - r} ${y - k} ${x - k} ${y - r} ${x} ${y - r} C${x + k} ${y - r} ${x + r} ${y - k} ${x + r} ${y} C${x + r} ${y + k} ${x + k} ${y + r} ${x} ${y + r} C${x - k} ${y + r} ${x - r} ${y + k} ${x - r} ${y} Z`;
};
/** 조금 비뚤게 그은 네모 */
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y} L${x + w} ${y - 2} L${x + w + 2} ${y + h - 2} L${x + 1} ${y + h} Z`;

export const THINGS: Record<string, Thing> = {
  mic: { name: '마이크', about: '발표', words: /발표|데모데이|테코톡|강연|연사|컨퍼런스/g, draw: [
    ['M-14 -38 C-14 -52 14 -52 14 -38 L14 -14 C14 0 -14 0 -14 -14 Z', T], ['M-13 -33 L13 -34 M-13 -21 L13 -22', thin], ['M-25 -20 C-24 20 24 20 25 -21'], ['M0 10 L0 35'], ['M-22 45 L-16 36 L16 35 L22 44 Z', P]] },
  list: { name: '점검표', about: '테스트', words: /테스트|tdd|jest|검증|\bqa\b|playwright/gi, draw: [
    ['M-32 -34 L-13 -35 L-12 -30 L12 -32 L11 -37 L30 -38 L34 42 L-28 46 Z', P], ['M-13 -44 L10 -46 L11.5 -35 L-12 -33 Z', T], ['M-20 -12 L-15 -6 L-7 -17 M-19 10 L-14 16 L-6 5', A], ['M2 -12 L22 -14 M3 11 L23 9 M-18 32 L24 29', thin]] },
  cups: { name: '실 전화기', about: '네트워크', words: /네트워크|http|\btcp\b|\bdns\b|웹소켓|websocket|\bapi\b|요청과 응답|프로토콜/gi, draw: [
    ['M-48 -8 L-24 -16 L-17 14 L-39 21 Z', T], ['M24 -32 L48 -24 L39 6 L17 -2 Z', P], ['M-20 0 C-6 34 6 -34 20 -17', A], ['M-46 1 L-23 -6 M22 -22 L45 -14', thin]] },
  mold: { name: '꼭 맞는 틀', about: '타입', words: /typescript|타입|제네릭|인터페이스/gi, draw: [
    ['M-44 -4 L-15 -6 L-13 14 L13 12 L11 -8 L43 -10 L45 36 L-42 40 Z', P], ['M-13 -46 L11 -48 L12 -26 L-11 -24 Z', T], ['M0 -17 L0 4 M-6 -3 L0 4 L6 -4', A], ['M-30 27 L31 24', thin]] },
  crank: { name: '손잡이 달린 상자', about: '함수', words: /함수|function|javascript|자바스크립트|콜백|클로저/gi, draw: [
    ['M-24 -10 L26 -13 L29 26 L-22 29 Z', P], ['M-14 -11 L-22 -30 L20 -33 L12 -13'], ['M28 6 L41 4 L43 -13', { w: 0.9 }], [ring(0, -44, 5.5), { w: 0.8 }], ['M-23 14 L-43 24', { w: 0.8 }], [ring(-43, 37, 6.5), T], ['M-8 8 L10 7 M5 2 L10 7 L5 12', A]] },
  trio: { name: '실로 이은 상자들', about: '객체', words: /객체|\boop\b|오브젝트|캡슐|클래스|책임|결합도|응집도/gi, draw: [
    [box(-46, -34, 30, 28), T], [box(15, -40, 30, 28), P], [box(-16, 14, 32, 28), P], ['M-14 -20 C-4 -10 4 -14 14 -26', { w: 0.8 }], ['M-28 -4 C-28 8 -26 20 -17 26', { w: 0.8 }], ['M32 -11 C34 6 30 18 18 26', A]] },
  sheets: { name: '겹쳐 대어 본 화면', about: '화면 그리기', words: /react|리액트|렌더|컴포넌트|훅|상태 관리|\bstate\b/gi, draw: [
    ['M-14 13 L-37 15 L-41 -39 L15 -43 L16 -25', dash], ['M-16 -21 L38 -25 L42 37 L-12 41 Z', P], ['M-4 -8 L13 -9 L14 9 L-3 10 Z', T], ['M22 -8 L31 -9 M23 5 L32 4 M-1 25 L31 22', thin]] },
  watch: { name: '스톱워치', about: '성능', words: /성능|최적화|속도|캐시|캐싱|번들|lighthouse/gi, draw: [
    [ring(0, 8, 34), P], ['M-7 -42 L7 -43 L7 -31 L-7 -30 Z', T], ['M27 -21 L34 -29', { w: 1.1 }], ['M0 8 L15 -11', { ...A, w: 1.1 }], ['M0 -17 L0 -12 M25 8 L20 8 M0 33 L0 28 M-25 8 L-20 8', thin]] },
  torch: { name: '손전등', about: '원인 찾기', words: /디버깅|debug|버그|오류|에러|원인|sentry|트러블슈팅/gi, draw: [
    ['M-47 24 L-22 7 L-13 21 L-38 38 Z', P], ['M-22 7 L-10 -10 L8 19 L-13 21 Z', T], ['M-4 -15 L34 -44 M13 16 L50 10', dash], [ring(34, -14, 7), A]] },
  door: { name: '열린 문', about: '사용자 경험', words: /접근성|a11y|사용자|유저|\bux\b|퍼널/gi, draw: [
    ['M-14 38 L-14 -42 L30 -44 L31 36 Z', P], ['M-14 38 L-14 -42 L-40 -32 L-40 47 Z', T], [ring(-21, 5, 2.4), { fill: 'ink' }], ['M-2 44 L36 41', { w: 0.7 }], ['M8 2 L22 1 M17 -4 L22 1 L17 6', A]] },
  ruler: { name: '자와 붓', about: '디자인', words: /디자인|\bcss\b|\bui\b|레이아웃|figma|피그마|색감/gi, draw: [
    ['M-46 14 L28 -46 L38 -34 L-36 26 Z', P], ['M-31 13 L-27 18 M-19 3 L-15 8 M-7 -7 L-3 -2 M5 -17 L9 -12 M17 -27 L21 -22', thin], ['M6 25 L36 -1 L43 7 L13 33 Z', T], ['M6 25 L-6 40 L13 33', { w: 0.9 }], ['M-46 42 C-36 34 -24 48 -8 42', A]] },
  swing: { name: '흔들리는 추', about: '움직임', words: /애니메이션|인터랙션|모션|three\.?js|webgl|셰이더|animation/gi, draw: [
    ['M-34 -44 L34 -46', { w: 1.1 }], ['M0 -44 L-31 14', dash], [ring(-35, 22, 9), dash], ['M0 -44 L29 10'], [ring(34, 20, 11), T], ['M-22 40 C-8 48 8 47 21 39 M12.5 38 L21 39 L18 46', A], ['M-10 -52 L10 -53 L10 -46 L-10 -45 Z', P]] },
  book: { name: '펼친 책', about: '책', words: /독서|서평|소설|작가|문장들|책을|이 책|책의/g, draw: [
    ['M0 -14 C-14 -26 -32 -26 -46 -20 L-44 24 C-30 18 -12 20 0 30 Z', P], ['M0 -14 C5 -19 11 -22 18 -24 L19 4 L25 -2 L31 3 L30 -25 C36 -25 41 -23 46 -20 L44 24 C30 18 12 20 0 30 Z', P], ['M18 -24 L30 -25 L31 3 L25 -2 L19 4 Z', T], ['M-36 -8 C-26 -12 -18 -10 -9 -3 M-35 5 C-26 1 -18 3 -9 10', thin]] },
  film: { name: '영사기', about: '영화', words: /영화|애니|드라마|감독|관람|극장|장면들/g, draw: [
    ['M-36 -6 L16 -9 L18 25 L-34 28 Z', P], [ring(-23, -23, 14), P], [ring(8, -24, 12), T], ['M18 2 L30 -2 L31 15 L18 13 Z', { w: 0.9 }], ['M35 -4 L50 -14 M36 17 L50 26', dash], ['M-24 29 L-30 45 M7 27 L13 43']] },
  seats: { name: '마주 놓은 의자', about: '대화', words: /대화|소통|질문|피드백|토론|커피챗|원온원|이야기를 나/g, draw: [
    ['M-44 6 L-46 -34 M-44 14 L-46 40 M-22 13 L-21 39'], ['M-45 5 L-21 4 L-21 12 L-44 13 Z', T], ['M44 4 L46 -36 M44 12 L46 38 M22 12 L21 38'], ['M45 3 L21 4 L21 12 L44 11 Z', T], ['M-12 -4 L12 -5 L10 3 L-10 4 Z', P], ['M0 4 L0 38 M-7 39 L7 38', { w: 0.9 }]] },
  fire: { name: '모닥불', about: '함께하는 일', words: /팀원|팀 |협업|크루|동료|함께|스터디/g, draw: [
    ['M0 -46 C20 -22 26 -4 14 11 C4 19 -9 18 -16 9 C-26 -6 -6 -18 0 -46 Z', T], ['M1 -12 C8 -3 6 4 0 8', { w: 0.7 }], ['M-28 24 L30 40 M-30 40 L28 24', { w: 1.2 }], [ring(-42, 30, 7), P], [ring(42, 31, 7), P]] },
  water: { name: '물뿌리개와 새싹', about: '성장', words: /성장|배움|배운|학습|공부|습관|꾸준/g, draw: [
    ['M-8 -20 L28 -23 L31 13 L-5 16 Z', P], ['M-7 0 L-27 -20 L-36 -14', { w: 0.9 }], ['M30 -14 C48 -12 48 6 32 7', { w: 0.9 }], ['M-38 -4 L-40 3 M-31 -4 L-33 5', { ...A, w: 0.9 }], ['M-34 44 L-35 28', { w: 0.9 }], ['M-35 28 C-48 28 -50 18 -48 14 C-39 14 -35 20 -35 28 Z', T], ['M-48 45 L-18 44', thin]] },
  days: { name: '넘겨 온 달력', about: '회고', words: /회고|돌아보|되돌아|한 해|연말|지난 시간/g, draw: [
    ['M-34 -30 L32 -34 L35 16 L20 31 L-30 34 Z', P], ['M35 16 L22 17 L20 31 Z', T], ['M-20 -40 L-20 -26 M0 -42 L0 -28 M20 -43 L20 -29', { w: 1.1 }], ['M-32 -14 L33 -18 M-22 0 L-15 -1 M-4 -1 L3 -2 M14 -2 L21 -3 M-21 17 L-14 16', thin], [ring(0, 16, 8), A]] },
  climb: { name: '깃발까지 놓인 계단', about: '도전', words: /도전|목표|취업|면접|합격|시험|지원서|자소서/g, draw: [
    ['M-46 42 L-46 25 L-18 24 L-18 6 L10 5 L10 -13 L40 -15 L42 40 Z', P], ['M26 -14 L25 -48'], ['M25 -48 L46 -40 L25.5 -31 Z', T], ['M-34 14 C-30 2 -24 -4 -12 -6 M-20 -10 L-12 -6 L-18 0', A]] },
  bag: { name: '여행 가방', about: '여행', words: /여행|몽골|바다|비행기|등산|숙소|떠나/g, draw: [
    ['M-36 -14 L-22 -15 L-20 34 L-33 35 Z', P], ['M-22 -15 L-10 -15.5 L-8 33.5 L-20 34 Z', T], ['M-10 -15.5 L32 -17 L35 31 L-8 33.5 Z', P], ['M-8 -16 L-8 -34 L14 -35 L15 -17'], [ring(-22, 41, 4), { w: 0.9 }], [ring(24, 38, 4), { w: 0.9 }], ['M6 0 L22 -1', thin]] },
  record: { name: '돌아가는 음반', about: '음악', words: /음악|노래|기타를|공연|콘서트|ost|연주/gi, draw: [
    [ring(-6, 4, 36), P], [ring(-6, 4, 12), T], [ring(-6, 4, 2.6), { fill: 'ink' }], ['M-28 -8 C-24 -18 -18 -22 -8 -24 M16 14 C12 24 6 28 -4 30', thin], ['M44 -44 L43 -14 L26 -4', { ...A, w: 1.1 }]] },
  twin: { name: '나란히 쥔 연필', about: 'AI와 하는 일', words: /\bai\b|\bllm\b|claude|클로드|gpt|에이전트|프롬프트|\bmcp\b/gi, draw: [
    ['M-42 22 L6 -38 L18 -28 L-30 32 Z', T], ['M-42 22 L-48 42 L-30 32', { w: 0.9 }], ['M-6 26 L32 -22 L43 -13 L5 35 Z', dash], ['M-6 26 L-12 43 L5 35', dash], ['M-46 47 C-36 42 -28 52 -14 46', A]] },
  parcel: { name: '실려 가는 상자', about: '배포', words: /배포|\bgit\b|github|\bci\b|docker|도커|\baws\b|인프라|빌드|파이프라인/gi, draw: [
    ['M-26 -26 L-6 -27 L-4 10 L-24 11 Z', P], ['M-6 -27 L3 -27.5 L5 9.5 L-4 10 Z', T], ['M3 -27.5 L20 -28 L22 9 L5 9.5 Z', P], ['M-48 19 L46 15 M-48 37 L46 33'], [ring(-32, 27.5, 5), thin], [ring(0, 26, 5), thin], [ring(32, 24.5, 5), thin], ['M30 -10 L47 -11 M41 -17 L47 -11 L41 -5', A]] },
  drawer: { name: '서랍장', about: '데이터', words: /데이터|\bdb\b|\bsql\b|저장소|쿼리|query|스토리지|서버 상태/gi, draw: [
    [box(-30, -42, 58, 24), P], [box(-39, -14, 74, 23), T], [box(-30, 14, 58, 26), P], ['M-7 -31 L5 -31.5 M-8 -3 L4 -3.5 M-7 26 L5 25.5', { w: 1.1 }], ['M-26 43 L-27 49 M26 41 L27 47']] },
  lock: { name: '자물쇠와 열쇠', about: '보안', words: /보안|인증|로그인|토큰|cors|쿠키|oauth|jwt/gi, draw: [
    ['M-42 -4 L10 -7 L13 34 L-39 37 Z', P], ['M-32 -5 C-34 -44 2 -46 0 -7'], [ring(-14, 11, 4), { fill: 'ink' }], ['M-14 15 L-13 25'], [ring(34, -26, 10), T], ['M34 -16 L35 16 M35 6 L43 5 M35 15 L42 14', A]] },
  sand: { name: '모래시계', about: '기다림', words: /비동기|promise|이벤트 루프|동시성|타이머|시간을|기다리/gi, draw: [
    ['M-26 -44 L26 -46 M-26 45 L26 43', { w: 1.2 }], ['M-19 -42 C-19 -16 -4 -9 -4 0 C-4 9 -19 16 -19 42 L19 41 C19 16 4 9 4 0 C4 -9 19 -16 19 -43 Z', P], ['M-12 -22 L12 -23 L0 -8 Z', T], ['M-13 38 C-8 22 8 22 13 37 Z', T], ['M0 -2 L0 20', { ...A, dash: true, w: 0.7 }]] },
  letter: { name: '봉한 편지', about: '사람과 마음', words: /친구|가족|사랑|편지|고마|관계|위로|인연/g, draw: [
    ['M-42 -20 L36 -26 L42 26 L-37 32 Z', P], ['M-42 -20 L-4 8 M8 7 L36 -26 M-37 32 L-12 7 M42 26 L15 6', { w: 0.8 }], [ring(2, 9, 7), T]] },
  lamp: { name: '켜 둔 책상 등', about: '혼자 하는 생각', words: /고민|불안|생각이|마음|밤에|새벽|일상/g, draw: [
    ['M-40 44 L-10 43 L-14 36 L-36 37 Z', P], ['M-25 36 L-36 -6 L-10 -30'], ['M-8 -42 L12 -30 L24 -4 L-18 -20 Z', T], ['M-12 -8 L-6 30 M22 6 L40 34', dash], ['M4 44 L40 42', A]] },
  shoe: { name: '달리는 신발', about: '운동', words: /운동|러닝|달리기|마라톤|축구|헬스|건강/g, draw: [
    ['M-42 -20 L-20 -22 C-12 -6 6 0 26 4 C42 8 45 18 43 25 L-42 28 Z', P], ['M-44 28 L45 25 L42 37 L-42 40 Z', T], ['M-14 -10 L-5 -17 M-5 -3 L4 -11 M6 1 L14 -7', { w: 0.8 }], ['M-34 -34 L-50 -33 M-30 -44 L-44 -43', A]] },
  bowl: { name: '김 오르는 그릇', about: '먹는 이야기', words: /커피|카페|음식|요리|맛집|식당|저녁을/g, draw: [
    ['M-39 -4 L39 -7 L37 7 L-37 10 Z', P], ['M-37 10 L37 7 C33 28 18 38 0 38 C-18 38 -33 30 -37 10 Z', T], ['M-14 -16 C-22 -26 -8 -31 -15 -43 M10 -18 C2 -28 16 -33 9 -45', { ...A, w: 0.8 }], ['M-20 44 L20 43']] },
  bricks: { name: '쌓아 올린 블록', about: '구조', words: /아키텍처|architecture|\bfsd\b|레이어|모듈|리팩토링|리팩터링|폴더|클린|추상화|설계/gi, draw: [
    [box(-42, 16, 38, 24), P], [box(1, 15, 38, 24), P], [box(-24, -12, 38, 24), T], ['M18 -14 L42 -16 L43 9 L19 11', dash], ['M4 -44 C22 -46 31 -38 31 -24 M24.5 -31 L31 -24 L36.5 -32', A]] },
  bars: { name: '키 순으로 세운 막대', about: '알고리즘', words: /알고리즘|자료구조|탐색|정렬|코딩테스트|시간 복잡도/g, draw: [
    [box(-44, 16, 14, 28), P], [box(-21, 2, 14, 42), P], [box(2, -14, 14, 58), T], [box(25, -32, 14, 76), P], ['M-38 2 C-32 -22 -14 -36 10 -40 M1.5 -44 L10 -40 L4 -33', A]] },
};

const USUAL: Record<string, string[]> = {
  article: ['bricks', 'sheets', 'torch', 'crank', 'ruler'],
  study: ['water', 'bricks', 'drawer', 'trio', 'lamp'],
  journal: ['days', 'lamp', 'letter', 'fire', 'climb'],
  review: ['film', 'letter', 'lamp', 'record'],
};
const COLORS: Record<string, string[]> = {
  article: ['blue', 'sky', 'lavender'],
  study: ['sage', 'sky', 'oat'],
  journal: ['ochre', 'clay', 'oat'],
  review: ['rose', 'lavender', 'clay'],
};

export type AutoPost = { title: string; description?: string; category: string; tags?: string[]; body: string; slug: string; book?: boolean };

/** 글에 무슨 이야기가 많은지. 제목과 태그, 소제목에 나온 말을 더 크게 봅니다. */
export function topicsOf(post: AutoPost, library: Record<string, unknown> = {}): string[] {
  const body = post.body.replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)|<!--[\s\S]*?-->|\]\([^)]*\)/g, ' ');
  const heads = (body.match(/^#{1,6} .+$/gm) ?? []).join('\n');
  const count = (re: RegExp, text = '') => text.match(re)?.length ?? 0;
  const usual = USUAL[post.category] ?? USUAL.article;
  const scored = Object.entries(THINGS).map(([id, t]) => {
    const said = 9 * count(t.words, post.title) + 6 * count(t.words, (post.tags ?? []).join('\n')) + 5 * count(t.words, post.description) + 4 * count(t.words, heads) + 3 * Math.log2(1 + count(t.words, body));
    // 감상 글은 이야기의 내용 대신 책이나 영화 같은 매체를 그립니다.
    const kind = post.category === 'review' && id === (post.book ? 'book' : 'film') ? 100 : 0;
    // 이미 여러 글이 쓴 사물은 조금씩 뒤로 보냅니다.
    const used = Object.keys(library).filter((k) => new RegExp(`^auto${id}[0-9a-z]{6}$`).test(k)).length;
    return { id, score: (said + kind) * 0.75 ** used };
  });
  const found = scored.filter((x) => x.score >= 3 && (post.category !== 'review' || x.id === 'book' || x.id === 'film')).sort((a, b) => b.score - a.score).map((x) => x.id);
  const r = rng(`${post.slug}:usual`);
  return [...new Set([...found, ...usual.map((id) => ({ id, at: r() })).sort((a, b) => a.at - b.at).map((x) => x.id)])];
}

type Point = [number, number];
type Rect = { x0: number; y0: number; x1: number; y1: number };
/** 경로는 모두 큰 글자 명령과 점의 짝으로만 적혀 있어 점마다 옮기면 됩니다. */
const mapPath = (d: string, move: (p: Point) => Point) => d.replace(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)/g, (_, x, y) => move([+x, +y]).map((n) => +n.toFixed(1)).join(' '));
const pointsOf = (d: string): Point[] => [...d.matchAll(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)/g)].map((m) => [+m[1], +m[2]]);
const rectOf = (all: Stroke[]): Rect => {
  const p = all.flatMap((s) => pointsOf(s.d));
  return { x0: Math.min(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), x1: Math.max(...p.map((q) => q[0])), y1: Math.max(...p.map((q) => q[1])) };
};
const midOf = (r: Rect): Point => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
function place(thing: Thing, scale: number, tilt: number, small: boolean): Stroke[] {
  const [sin, cos] = [Math.sin((tilt * Math.PI) / 180) * scale, Math.cos((tilt * Math.PI) / 180) * scale];
  return thing.draw.map(([d, look]) => {
    // 테두리도 아이콘처럼 굵지 않게 한 단계 가늘게 긋습니다.
    const s: Stroke = { w: 0.85, d: mapPath(d, ([x, y]) => [x * cos - y * sin, x * sin + y * cos]), ...look };
    if (small) {
      s.w = Math.max(0.5, +((s.w ?? 0.85) * 0.85).toFixed(2));
      delete s.accent;
    }
    return s;
  });
}
const shift = (all: Stroke[], dx: number, dy: number) => all.map((s) => ({ ...s, d: mapPath(s.d, ([x, y]) => [x + dx, y + dy]) }));

const text = (p: Point) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const between = (a: Point, b: Point, t: number, off = 0): Point => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy) || 1;
  return [a[0] + dx * t - (dy / l) * off, a[1] + dy * t + (dx / l) * off];
};

/**
 * 자로 그은 듯한 획을 손으로 그은 획으로 바꿉니다. 꼭짓점이 조금씩 어긋나고, 곧은 선은 가운데가 휘고, 긴 선은 도중에 한 번 더 흔들립니다.
 * rough 는 얼마나 흔들지, part 는 처음부터 어디까지만 그을지(덧그은 선에 씁니다)입니다.
 */
function byHand(d: string, r: () => number, rough = 1, part = 1): string {
  const off = (n: number) => (r() - 0.5) * 2 * n * rough;
  const near = (p: Point, n: number): Point => [p[0] + off(n), p[1] + off(n)];
  return d
    .split(/(?=M)/)
    .map((sub) => {
      const steps = [...sub.matchAll(/([MLCQZ])([^MLCQZ]*)/g)].map((m) => ({ cmd: m[1], pts: pointsOf(m[2]) }));
      const kept = part < 1 ? steps.slice(0, Math.max(2, Math.ceil(steps.length * part))).filter((x) => x.cmd !== 'Z') : steps;
      const size = rectOf([{ d: sub }]);
      // 작은 점과 짧은 표시는 많이 흔들면 뭉개집니다.
      const loose = Math.min(1.5, Math.max(size.x1 - size.x0, size.y1 - size.y0) / 28);
      let from: Point = [0, 0];
      let start: Point = [0, 0];
      const line = (to: Point) => {
        const l = Math.hypot(to[0] - from[0], to[1] - from[1]);
        if (l < 6) return ` L${text(to)}`;
        const bow = (r() < 0.5 ? -1 : 1) * Math.min(3.2, 0.5 + l * 0.032) * rough;
        if (l < 34) return ` Q${text(between(from, to, 0.35 + r() * 0.3, bow * 1.5))} ${text(to)}`;
        const mid = between(from, to, 0.4 + r() * 0.2, bow);
        return ` Q${text(between(from, mid, 0.5, bow * 0.9))} ${text(mid)} Q${text(between(mid, to, 0.5, -bow * 0.6))} ${text(to)}`;
      };
      let out = '';
      for (const { cmd, pts } of kept) {
        if (cmd === 'M') {
          from = start = near(pts[0], loose);
          out += `M${text(from)}`;
        } else if (cmd === 'L') {
          for (const p of pts) {
            const to = near(p, loose);
            out += line(to);
            from = to;
          }
        } else if (cmd === 'Z') {
          if (Math.hypot(start[0] - from[0], start[1] - from[1]) > 6) out += line(start);
          out += ' Z';
        } else {
          const n = cmd === 'C' ? 3 : 2;
          for (let i = 0; i + n <= pts.length; i += n) {
            const moved = pts.slice(i, i + n).map((p, k) => near(p, k === n - 1 ? loose * 0.7 : loose));
            out += ` ${cmd}${moved.map(text).join(' ')}`;
            from = moved[n - 1];
          }
        }
      }
      return out;
    })
    .join(' ');
}

/** 한 사물의 획. 가장 큰 테두리는 연필을 한 번 더 대서 일부가 겹쳐 보입니다. */
function drawn(all: Stroke[], r: () => number): Stroke[] {
  const area = (s: Stroke) => {
    const b = rectOf([s]);
    return (b.x1 - b.x0) * (b.y1 - b.y0);
  };
  const outline = all.filter((s) => s.fill && s.fill !== 'ink').sort((a, b) => area(b) - area(a))[0];
  const again: Stroke[] = outline ? [{ d: byHand(outline.d, r, 1.9, 0.55 + r() * 0.2), w: 0.5 }] : [];
  return [...all.map((s) => ({ ...s, d: byHand(s.d, r) })), ...again];
}

/** 두 사물 위로 넘어가는 이야기의 길. 별자리처럼 점을 거치거나, 점선으로 넘어가거나, 실처럼 늘어집니다. */
function path(from: Point, to: Point, kind: number, r: () => number): Stroke[] {
  const top = Math.min(from[1], to[1]) - 12 - r() * 12;
  const peak: Point = [from[0] + (to[0] - from[0]) * (0.45 + r() * 0.2), top];
  const c1: Point = [from[0] + (peak[0] - from[0]) * 0.25, top + 2];
  const c2: Point = [to[0] + (peak[0] - to[0]) * 0.2, top + 3];
  if (kind === 0) {
    const star = ring(+peak[0].toFixed(1), +peak[1].toFixed(1), 3.6);
    const side = peak[0] < to[0] ? 6 : -6;
    return [{ d: `M${text(from)} Q${text(c1)} ${text([peak[0] - side, peak[1] + 1])} M${text([peak[0] + side, peak[1] + 1])} Q${text(c2)} ${text(to)}`, w: 0.6 }, { d: byHand(star, r), accent: true, w: 0.8 }];
  }
  if (kind === 1) return [{ d: `M${text(from)} C${text(c1)} ${text(c2)} ${text(to)}`, dash: true, accent: true, w: 0.7 }];
  const knot: Point = [peak[0], top + 6];
  return [{ d: `M${text(from)} C${text(c1)} ${text([knot[0] + 9, knot[1] - 9])} ${text(knot)} C${text([knot[0] - 7, knot[1] + 8])} ${text([knot[0] - 9, knot[1] - 9])} ${text([knot[0] + 3, knot[1] - 4])} C${text([knot[0] + 12, knot[1] - 1])} ${text(c2)} ${text(to)}`, accent: true, w: 0.7 }];
}

/** 두 사물을 한 바닥에 놓습니다. 바닥은 끊어 그은 선 몇 줄과 사물 아래의 짧은 빗금입니다. */
function compose(main: Thing, side: Thing, r: () => number): Stroke[] {
  const big = place(main, 1.1 + r() * 0.14, (r() - 0.5) * 8, false);
  const small = place(side, 0.56 + r() * 0.14, (r() - 0.5) * 16, true);
  const [b, s] = [rectOf(big), rectOf(small)];
  const right = r() < 0.5;
  const gap = 9 + r() * 7;
  const dx = right ? b.x1 + gap - s.x0 : b.x0 - gap - s.x1;
  // 작은 사물은 조금 앞이나 뒤에 놓여 바닥선이 나란하지 않습니다.
  const dy = b.y1 - s.y1 + (r() - 0.6) * 12;
  const moved = shift(small, dx, dy);
  const at: Rect = { x0: s.x0 + dx, x1: s.x1 + dx, y0: s.y0 + dy, y1: s.y1 + dy };
  const floor = Math.max(b.y1, at.y1) + 4;
  const [x0, x1] = [Math.min(b.x0, at.x0) - 8, Math.max(b.x1, at.x1) + 8];
  const cut = x0 + (x1 - x0) * (0.42 + r() * 0.2);
  const wave = (a: number, z: number, y: number) => `M${text([a, y + r() * 2])} C${text([a + (z - a) * 0.3, y - 3 * r()])} ${text([a + (z - a) * 0.65, y + 4 * r()])} ${text([z, y - 1 + r() * 2])}`;
  const shade = [0, 1, 2, 3].map((i) => {
    const x = midOf(b)[0] - 10 + i * 8 + r() * 3;
    return `M${text([x + 5, floor + 4 + r() * 2])} L${text([x, floor + 10 + r() * 3])}`;
  });
  const ground: Stroke[] = [
    { d: `${wave(x0, cut - 5, floor)} ${wave(cut + 4, x1, floor + 1)}`, w: 0.65 },
    { d: shade.join(' '), w: 0.5 },
  ];
  const from: Point = [midOf(b)[0] + (right ? 1 : -1) * (b.x1 - b.x0) * 0.24, b.y0 - 4];
  const to: Point = [midOf(at)[0], at.y0 - 5];
  const scene = [...drawn(big, r), ...drawn(moved, r), ...path(from, to, Math.floor(r() * 3), r), ...ground];
  const box = rectOf(scene);
  const k = Math.min(1.25, 170 / Math.max(box.x1 - box.x0, box.y1 - box.y0));
  const [cx, cy] = midOf(box);
  return scene.map((x) => ({ ...x, d: mapPath(x.d, ([px, py]) => [100 + (px - cx) * k, 100 + (py - cy) * k]) }));
}

const last = (word: string) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0;
const object = (word: string) => word + (last(word) ? '을' : '를');

/** 글에 맞는 새 낙서. library 는 이미 있는 낙서들이고, 그것과 겹치지 않는 그림이 나올 때까지 다시 엮습니다. */
export function autoDoodle(post: AutoPost, library: Record<string, Stroke[]> = {}): DoodleDraft & { strokes: Stroke[] } {
  const topics = topicsOf(post, library);
  const colors = COLORS[post.category] ?? COLORS.article;
  let best: { draft: DoodleDraft & { strokes: Stroke[] }; bad: number } | undefined;
  for (let n = 0; n < 40; n++) {
    const seed = `${post.slug}:${post.title}:${n}`;
    const r = rng(seed);
    const [main, side] = [topics[0], topics[1 + (n < 24 ? 0 : 1)]];
    const strokes = compose(THINGS[main], THINGS[side], r);
    const draft = {
      name: `auto${main}${hash(seed).toString(36).padStart(6, '0').slice(-6)}`,
      note: `${THINGS[main].name} 곁에 ${object(THINGS[side].name)} 이어, ${THINGS[main].about}에서 시작해 ${THINGS[side].about}까지 닿는 이야기를 담은 장면입니다.`,
      color: colors[Math.floor(r() * colors.length)],
      strokes,
    };
    const { issues } = checkDoodle(draft, { existing: Object.keys(library), library });
    const bad = issues.reduce((sum, i) => sum + (i.level === 'error' ? 100 : 1), 0);
    if (!bad) return draft;
    if (!best || bad < best.bad) best = { draft, bad };
  }
  return best!.draft;
}
