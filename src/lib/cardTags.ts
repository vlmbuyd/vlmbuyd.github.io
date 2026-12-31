/**
 * 글의 태그는 머리말의 `tags` 한 곳에만 적습니다. 글 상세와 거르기는 목록을 다 쓰고, 카드에는 앞의 두 개가 그 글의 카테고리로 올라갑니다.
 * - 큰 카드(글 탭, 시리즈, 활동, 책꽂이에서 펼친 카드): 늘 앞의 두 개를 답니다.
 * - 작은 카드(전체 글): 바로 그 두 개 가운데서 골라 두 개, 한 개, 또는 비워 둡니다. 앞의 두 개가 모두 빠지면 뒤에 적은 태그에서 같은 규칙으로 고릅니다. 큰 카드에 없는 말은, 앞의 두 개가 카드에 남을 때는 나오지 않습니다.
 * 그래서 태그를 고치면 모든 카드가 같이 바뀝니다. 화면과 테스트가 함께 쓰므로 다른 모듈을 불러오지 않습니다.
 */
export const mainTags = (tags: readonly string[]) => tags.slice(0, 2);

/** 한글 한 글자를 1로 친 너비. 이보다 넓으면 작은 카드의 그림 옆 칸(약 95px)에서 잘립니다. "장송의 프리렌"(6.4)까지 들어갑니다. */
export const CARD_TAG_WIDTH = 6.5;
export const tagWidth = (text: string) => [...text].reduce((sum, c) => sum + (c === ' ' ? 0.4 : c.charCodeAt(0) < 128 ? 0.55 : 1), 0);

/** 글의 종류나 시리즈 이름이라, 그것만 보고는 무엇에 관한 글인지 알 수 없는 태그 */
const GENERIC_TAGS: readonly string[] = ['회고', '감상', '에세이', 'knot', '우아한테크코스'];

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, '');

/** 회고 카드는 `[우테코 레벨1 회고]` 같은 머리 표시를 떼고 제목을 보여 줍니다. 작은 카드의 태그도 그 제목과 겹치는지 봅니다. */
export const cardTitle = (title: string) => title.replace(/^\[[^\]]+\]\s*/, '').trim();

const usable = (tag: string, said: string) => !GENERIC_TAGS.includes(tag) && !said.includes(plain(tag)) && tagWidth(tag) <= CARD_TAG_WIDTH;

/** 작은 카드의 태그. 제목에 이미 있는 말, 글 종류나 시리즈 이름, 칸보다 넓은 말은 뺍니다. */
export function cardTags(tags: readonly string[], title: string): string[] {
  const said = plain(cardTitle(title));
  const fromMain = mainTags(tags).filter((t) => usable(t, said));
  if (fromMain.length) return fromMain;
  return tags.filter((t) => usable(t, said)).slice(0, 2);
}
