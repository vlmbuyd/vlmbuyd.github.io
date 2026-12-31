import type { Category } from '@/lib/schema';

const KIND: Record<Category | 'none', string[]> = {
  none: ['이 메모를 읽기 좋게 정리해 줘', '이 내용으로 쓸 만한 글감을 골라 줘', '빠진 내용이나 더 찾아볼 것을 알려 줘'],
  review: ['스포일러가 있는지 봐 줘', '제목과 한 줄 감상을 지어 줘', '흐름이 끊기는 곳을 찾아 줘'],
  journal: ['오타와 끊긴 연결만 손봐 줘', '내 말투와 다른 문장을 찾아 줘', '손으로 밑줄 그을 문장을 골라 줘'],
  study: ['핵심을 콜아웃으로 묶어 줘', '내가 헷갈릴 만한 곳을 질문해 줘', '틀린 설명이 있는지 봐 줘'],
  article: ['처음 읽는 사람이 막힐 곳을 찾아 줘', '제목과 한 줄 설명, 태그를 지어 줘', '목차가 되는 제목들을 다듬어 줘'],
};
const EMPTY = ['글의 뼈대를 잡아 줘', '초안을 쓰기 전에 나한테 먼저 질문해 줘'];
const WRITING = ['흐름이 자연스러운지 봐 줘', '어색한 문장을 짚어 줘'];
const READY = ['제목 후보를 몇 개 지어 줘', '한 줄 설명과 태그를 지어 줘', '오타와 읽기 어려운 문장을 찾아 줘'];

/** 빈 글, 쓰는 중, 발행이 가까운 글에 맞춰 먼저 권하고, 글 종류에 맞는 부탁을 이어 붙입니다. */
export function startersFor(p: { kind: Category | 'none'; letters: number; titled: boolean; pictures?: number }) {
  if (p.letters < 40) return [...EMPTY, ...(p.kind === 'none' ? ['이 자리에 무엇을 쓰면 좋을지 같이 골라 줘'] : p.kind === 'study' ? ['내가 이해한 것을 말할 테니 노트로 정리해 줘'] : p.kind === 'review' ? ['무엇이 좋았는지 물어봐 줘'] : ['있었던 일을 말할 테니 순서를 잡아 줘'])];
  const near = p.kind !== 'none' && (p.letters >= 1200 || (p.titled && p.letters >= 400));
  return [...new Set([...(near ? READY : WRITING), ...(p.pictures ? ['그림에서 회사 이름 같은 민감한 정보를 찾아서 가려 줘'] : []), ...KIND[p.kind]])].slice(0, 5);
}

const SCREEN: [RegExp, string[]][] = [
  [/^\/diary/, ['맞춤법과 끊긴 문장만 가볍게 정리해 줘', '이 일기의 제목을 지어 줘', '오늘 일기에 쓸 이야깃거리를 물어봐 줘']],
  [/^\/(shelf|reviews)/, ['감상을 적기 전에 나한테 질문해 줘', '이 화면의 문장을 가볍게 다듬어 줘', '여기 어울리는 한 줄 감상을 지어 줘']],
  [/^\/projects/, ['소개 문구를 더 분명하게 다듬어 줘', '처음 보는 사람이 궁금해할 것을 알려 줘', '빠진 설명이 있는지 봐 줘']],
  [/^\/about/, ['내 말투와 다른 문장을 찾아 줘', '처음 보는 사람에게 잘 읽히는지 봐 줘']],
  [/^\/posts\/./, ['이 글을 고친다면 어디부터 볼지 알려 줘', '이 글에 이어서 쓸 글감을 골라 줘']],
];
export const screenStarters = (path: string) => SCREEN.find(([at]) => at.test(path))?.[1] ?? ['이 화면의 문구를 다듬어 줘', '처음 온 사람에게 잘 읽히는지 봐 줘'];
