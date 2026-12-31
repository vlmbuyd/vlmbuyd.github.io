'use client';
/** 브라우저에서 쓰는 페이지 목록(/pages.json). 편집기의 글 링크, 링크 카드, 미리보기가 함께 씁니다. */
import { desktop } from './desktop';
import { pageFinder, type PageInfo } from './pageLinks';

// 앱에는 카드 그림과 지도가 들어 있지 않아 지금 사이트에 있는 것을 받아 씁니다.
const FROM = desktop ? 'https://vlmbuyd.github.io' : '';

let list: PageInfo[] = [];
let find = pageFinder(list);
let loading: Promise<PageInfo[]> | undefined;
let at = 0;

/** 목록을 받습니다. 한 번 받은 목록은 10분 동안 다시 받지 않고, 받지 못하면 갖고 있던 목록을 돌려줍니다. */
export function loadPages() {
  if (loading && Date.now() - at < 600_000) return loading;
  at = Date.now();
  loading = fetch(`${FROM}/pages.json`, { cache: 'no-cache' })
    .then((res) => (res.ok ? (res.json() as Promise<PageInfo[]>) : Promise.reject(new Error(String(res.status)))))
    .then((pages) => {
      list = pages.map((p) => ({ ...p, art: FROM + p.art, cover: FROM + p.cover, map: p.map && { ...p.map, src: FROM + p.map.src } }));
      find = pageFinder(list);
      return list;
    })
    .catch(() => {
      loading = undefined;
      return list;
    });
  return loading;
}

/** 지금까지 받은 목록에서 찾습니다. */
export const knownPages = () => list;
export const findPage = (href: string) => find(href);
