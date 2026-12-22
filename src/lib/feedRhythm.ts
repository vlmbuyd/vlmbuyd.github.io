/**
 * 같은 크기의 카드가 길게 이어질 때 중간중간 넣는 변주.
 * - wide : 카드 하나를 두 칸으로 넓힙니다.
 * - scene: 한 칸을 비워 그림을 둡니다(FeedScene). 옆 카드에 기대앉은 그림이라 왼쪽에 늘 카드가 있는 자리에만 놓습니다.
 *
 * 규칙
 * 1. 글 순서(최근 글부터)는 바꾸지 않습니다. 자리의 크기만 달라집니다.
 * 2. 글이 MIN 편보다 적으면 넣지 않습니다. LONG 편보다 적으면 둘 중 하나만 넣고, 어느 쪽인지는 목록마다 다릅니다.
 * 3. 두 변주 사이에는 여느 카드만 있는 줄을 두 줄 이상 둡니다. 연달아 넣으면 변주가 아니라 어수선해집니다.
 * 4. 바로 뒤에 남은 글이 적으면 넣지 않아, 목록이 그림으로 끝나지 않게 합니다.
 * 자리(칸 번호)는 3칸 격자와 2칸 격자 모두에서 줄이 비지 않고, 그림이 오른쪽 끝에 오는 수로 골랐습니다. 바꿀 때는 tests/feed-rhythm.test.mjs 로 확인합니다.
 */
const MIN = 10;
const LONG = 18;
const REST = 2;
const PERIOD = 24;
const AT = { wide: 6, scene: 17, sceneOnly: 11 };

export type Tile<T> = { cell: number } & ({ kind: 'card'; item: T } | { kind: 'wide'; item: T } | { kind: 'scene'; look: number });

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** 글 목록을 놓을 자리로 바꿉니다. cell 은 그 자리가 시작하는 칸 번호입니다. */
export function feedTiles<T>(items: readonly T[], seed: string): Tile<T>[] {
  const h = hash(seed);
  const long = items.length >= LONG;
  const wide = items.length >= MIN && (long || h % 2 === 0);
  const scene = items.length >= MIN && (long || h % 2 === 1);
  const sceneAt = long ? AT.scene : AT.sceneOnly;
  const tiles: Tile<T>[] = [];
  let cell = 0;
  let looks = h >>> 4;
  items.forEach((item, i) => {
    const enough = items.length - i > REST;
    if (scene && enough && cell % PERIOD === sceneAt) tiles.push({ kind: 'scene', look: looks++, cell: cell++ });
    const big = wide && enough && cell % PERIOD === AT.wide;
    tiles.push({ kind: big ? 'wide' : 'card', item, cell });
    cell += big ? 2 : 1;
  });
  return tiles;
}
