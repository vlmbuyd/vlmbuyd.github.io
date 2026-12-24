/**
 * 시기별 일기 책의 짧은 그림 이야기. 이야기마다 화면의 차례와 시간을 적습니다. 자리와 시간의 뜻은 about/toon/pages.ts 와 같습니다.
 * - 글은 src/data/page-copy.json 의 '/diary' '군대 이야기 1장 제목' 처럼 한 곳에 있고, 칸 속 그림은 책마다 한 파일(military.ts 등)에 있습니다.
 * - 이미 올린 일기에 있는 일만 그립니다. 일기를 더해도 이야기는 저절로 바뀌지 않으니, 새로 넣고 싶은 일이 생기면 장을 더합니다.
 * - 칸을 더하거나 빼면 node scripts/ink/stills.mjs 로 멈춘 그림도 다시 뽑습니다. 칸 이름은 소개 페이지의 이야기까지 통틀어 겹치지 않아야 합니다.
 */
import type { Tale } from '@/app/about/StoryPlay';
import { LEFT, P_CUT, P_HEAD, P_TEXT, REST, SIDE, TALL, type Cut, type Page } from '@/app/about/toon/pages';
import { DIARY_BOOKS, type DiaryBook } from '@/data/diaryBooks';
import copy from '@/data/page-copy.json';

export const CUE = { leaving: 'diary:leaving', take: 'diary:take', back: 'diary:back' };

type One = Omit<Cut, 'at' | 'text' | 'say'>;
/** 그림 한 칸과 글로 채우는 화면. side 는 그림이 놓이는 쪽입니다. */
const shot = (ch: number, side: 'left' | 'right', cut: One): Page => {
  const { head, cut: at, text } = side === 'left' ? SIDE : LEFT;
  return { ch, from: ch > 1 ? 'below' : undefined, head, cuts: [{ ...cut, at, text, say: [0, REST] }] };
};
/** 어두운 그림이 화면을 가득 채우고 글이 왼쪽에 얹히는 화면 */
const wide = (ch: number, cut: One, say: [number, number] = [0, REST]): Page => ({ ch, from: 'below', dark: true, head: { l: [0, 1, 34], p: P_HEAD }, cuts: [{ ...cut, full: 0.18, at: { l: [0, 0, 100, 100], p: P_CUT }, text: { l: [0, 20, 34], p: P_TEXT }, say }] });

const PAGES: Record<DiaryBook['id'], Page[]> = {
  military: [
    shot(1, 'left', { name: 'feast', secs: 11, touch: '휴대폰을 눌러 찍어 보세요.', rest: 3.4, mood: { strings: 0.05, air: ['crowd', 0.3] }, alt: '고기가 익는 식탁에 고개를 숙이고 앉은 나와, 앞에서 휴대폰을 들고 웃어 보라고 하는 아빠와 엄마' }),
    shot(2, 'right', { name: 'blossom', secs: 11, touch: '손끝으로 꽃잎을 날려 보세요.', rest: 4, mood: { strings: 0.34, air: ['tree', 0.8] }, alt: '벚꽃이 흐드러진 길을 군복 차림으로 총을 메고 줄지어 걷다가 꽃을 올려다보는 모습' }),
    wide(3, { name: 'march', secs: 13, touch: '톡 눌러 되뇌어 보세요.', rest: 4.2, mood: { strings: 0.2, piano: 0.7, air: ['night', 1] }, alt: '완전군장을 메고 별이 뜬 산길을 줄지어 걷는 동안 할 수 있다는 말이 밤하늘로 떠오르다 동이 트는 모습' }, [0, 2]),
    { ch: 3, cuts: [{ name: 'choco', at: { l: [39, 0, 61, 100], p: TALL }, text: { l: [0, 36, 37], p: [0, 70, 100] }, say: [2, REST], secs: 9, touch: '초코바를 눌러 한입 드세요.', rest: 3.6, mood: { strings: 0.3, air: ['tree', 0.5] }, alt: '해가 뜨는 산길 옆에 주저앉아 덜덜 떨며 초코바를 먹는 모습' }] },
    shot(4, 'left', { name: 'cctv', secs: 16, touch: '떠오른 생각을 눌러 적어 두세요.', rest: 8, mood: { strings: 0.12, piano: 0.8, air: ['desk', 0.5] }, alt: '여섯 개의 CCTV 화면 앞에서 떠오르는 생각들을 작은 노트에 적어 왼쪽 가슴에 넣는 모습' }),
    shot(5, 'right', { name: 'leave', secs: 17, touch: '손을 흔들어 보세요.', rest: 7, mood: { strings: 0.42, air: ['subway', 0.4] }, alt: '기차에서 내린 군복 차림의 내가 승강장에서 기다리던 작은 엄마와 마주 서는 모습' }),
    shot(6, 'left', { name: 'snow', secs: 11, touch: '눈을 옆으로 밀어 보세요.', rest: 4.2, mood: { strings: 0.1, air: ['desk', 0.35] }, alt: '산 아래 부대 마당에서 넉가래로 눈을 밀지만 뒤돌아보면 다시 쌓여 있는 모습' }),
    shot(7, 'right', { name: 'trust', secs: 13, mood: { strings: 0.6, air: ['night', 0.8] }, alt: '노을이 지고 별이 뜨는 부대 마당에 나란히 앉아 후임의 말을 듣고 가슴에 손을 얹는 모습' }),
  ],
  woowacourse: [
    shot(1, 'left', { name: 'drop', secs: 12.5, touch: '물감 한 방울을 떨어뜨려 보세요.', rest: 9, mood: { strings: 0, air: ['desk', 0.7] }, alt: '잿빛 방에서 노트북 앞에 앉아 있다가 노란 물감 한 방울이 떨어지며 방에 색이 번지는 모습' }),
    shot(2, 'right', { name: 'pairup', secs: 16, touch: '테스트를 눌러 다시 돌려 보세요.', rest: 8, mood: { strings: 0.24, air: ['desk', 0.9] }, alt: '한 사람은 코드를 치고 한 사람은 뒤에서 짚어 주며 실패하는 테스트를 하나씩 통과시키는 모습' }),
    shot(3, 'left', { name: 'launch', secs: 14, touch: '빨간 단추를 눌러 출발시켜 보세요.', rest: 8, mood: { strings: 0.5, air: ['crowd', 0.5] }, alt: '리본을 두른 예쁜 상자는 꿈쩍하지 않고, 테이프를 덕지덕지 붙인 상자가 덜컹거리며 굴러가자 모두 손을 드는 모습' }),
    shot(4, 'right', { name: 'techtalk', secs: 16, touch: '화면을 눌러 다음 장으로 넘겨 보세요.', rest: 10, mood: { strings: 0.56, air: ['crowd', 0.34] }, alt: '대본을 앞에 두고 무대에 서서 객석을 향해 웃으며 발표하는 모습' }),
    shot(5, 'left', { name: 'booth', secs: 17, touch: '물음표를 눌러 대답해 보세요.', rest: 12, mood: { strings: 0.2, air: ['crowd', 0.8] }, alt: '데모데이 부스에서 손님이 다시 묻자 옆의 팀원이 대신 답하고, 나는 고개를 숙였다가 주먹을 쥐는 모습' }),
    shot(6, 'right', { name: 'cloud', secs: 18, touch: '구름을 눌러 부풀려 보세요.', rest: 22, mood: { strings: 0.3, piano: 0.8, air: ['night', 0.6] }, alt: '뭉게뭉게 부푼 구름을 타고 별 가까이 올라갔다가 쿵 떨어지고, 바지를 털고 일어나 다시 걷는 모습' }),
  ],
  jobhunt: [
    shot(1, 'left', { name: 'pile', secs: 14.5, touch: '맨 위의 하나만 꺼내 보세요.', rest: 6, mood: { strings: 0, air: ['desk', 0.5] }, alt: '키보다 높이 쌓이는 할 일 옆에 웅크려 있다가 맨 위의 하나를 꺼내 적기 시작하는 모습' }),
    shot(2, 'right', { name: 'heading', secs: 14.5, touch: '별을 따라 그어 보세요.', rest: 10, mood: { strings: 0.42, air: ['night', 1] }, alt: '밤의 옥상에 형과 나란히 앉아 별을 이어 화살표를 그리는 모습' }),
    shot(3, 'left', { name: 'coffee', secs: 14, touch: '질문지를 눌러 내려놓아 보세요.', rest: 9, mood: { strings: 0.34, air: ['crowd', 0.3] }, alt: '질문을 가득 적은 긴 종이를 들고 있다가 내려놓고, 마주 앉은 개발자와 왜라고 물으며 이야기하는 모습' }),
    shot(4, 'right', { name: 'basis', secs: 11, touch: '단추를 눌러 조금 더 달려 보세요.', rest: 5, mood: { strings: 0.52, air: ['desk', 0.4] }, alt: '아침 빛이 드는 헬스장에서 러닝머신 위를 달리는 모습' }),
    shot(5, 'left', { name: 'writing', secs: 13, touch: '일기장을 눌러 한 장 넘겨 보세요.', rest: 5, mood: { strings: 0.6, air: ['paper', 0.8] }, alt: '동이 트는 방에서 고양이 옆에 앉아 일기를 쓰고, 다 쓴 장이 날아가 벽에 하나씩 붙는 모습' }),
  ],
};
const PANELS: Record<DiaryBook['id'], Tale['panels']> = {
  military: () => import('./military').then((m) => m.PANELS),
  woowacourse: () => import('./woowacourse').then((m) => m.PANELS),
  jobhunt: () => import('./jobhunt').then((m) => m.PANELS),
};

/** 글을 찾는 앞말. '군대 일기' 의 이야기는 '군대 이야기 1장 제목' 입니다. */
export const talePrefix = (book: Pick<DiaryBook, 'name'>) => `${book.name.replace(/ 일기$/, '')} 이야기 `;
export const TALES = Object.fromEntries(
  DIARY_BOOKS.filter((b) => PAGES[b.id].length).map((b): [string, Tale] => [
    b.id,
    { id: 'story', label: `${b.name} 이야기`, pages: PAGES[b.id], chapters: Math.max(...PAGES[b.id].map((p) => p.ch)), text: copy['/diary'], copy: '/diary', before: talePrefix(b), panels: PANELS[b.id], cue: CUE },
  ]),
) as Partial<Record<DiaryBook['id'], Tale>>;
