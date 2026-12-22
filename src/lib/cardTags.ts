/**
 * 글의 태그는 머리말의 `tags` 한 곳에만 적습니다. 글 상세, 글 탭의 큰 카드, 거르기는 그 목록을 그대로 쓰고,
 * 칸이 좁은 작은 카드(전체 글)는 같은 목록에서 여기 규칙으로 한두 개만 골라 씁니다. 그래서 태그를 고치면 모든 카드가 같이 바뀝니다.
 *
 * `tags` 의 첫 태그는 그 글의 분야(React, 네트워크)이고, 그 뒤로 핵심인 말부터 적습니다.
 * 작은 카드는 둘째 태그부터 차례로 보며, 카드에 이미 적혀 있거나 너무 넓은 말은 건너뜁니다. 남는 말이 없으면 비워 둡니다.
 * 화면과 테스트가 함께 쓰므로 다른 모듈을 불러오지 않습니다.
 */
export const CARD_TAG_MAX = 2;

/** 한글 한 글자를 1로 친 너비. 이보다 넓으면 그림 옆 칸(약 95px)에서 잘립니다. "장송의 프리렌"(6.4)까지 들어갑니다. */
export const CARD_TAG_WIDTH = 6.5;
export const tagWidth = (text: string) => [...text].reduce((sum, c) => sum + (c === ' ' ? 0.4 : c.charCodeAt(0) < 128 ? 0.55 : 1), 0);

/** 글의 종류나 시리즈 이름이라, 그것만 보고는 무엇에 관한 글인지 알 수 없는 태그 */
export const GENERIC_TAGS: readonly string[] = ['회고', '감상', '에세이', 'knot', '우아한테크코스'];

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, '');

export function cardTags(tags: readonly string[], title: string): string[] {
  const said = plain(title);
  return tags
    .slice(1)
    .filter((t) => !GENERIC_TAGS.includes(t) && !said.includes(plain(t)) && tagWidth(t) <= CARD_TAG_WIDTH)
    .slice(0, CARD_TAG_MAX);
}
