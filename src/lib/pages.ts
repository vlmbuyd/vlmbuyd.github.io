import 'server-only';
/**
 * 글에서 링크로 걸 수 있는 내 블로그의 페이지 목록.
 * 글 속 링크 카드(pageLinks.ts)와 편집기의 '글 링크' 가 함께 씁니다. 브라우저는 /pages.json 으로 같은 목록을 받습니다.
 */
import { CATEGORY_META } from '@/data/site';
import { mapList, readCanvas } from '@/app/maps/read';
import { hash } from '@ds/visuals/hash';
import { artFor, getActivities, getOpenSource, getPosts, getProjects, getSeries, isNote, postArt } from './content';
import type { Art } from './art';
import { mapRatio, type ConceptMap } from './conceptMap';
import { pageFinder, type PageInfo } from './pageLinks';

/** 카드 그림을 그릴 때 쓰는 재료. src/app/link-art 가 읽습니다. */
export type PageDrawing = { art: Art; logo?: string; mark?: string; photo?: string; map?: string };
type Page = PageInfo & { drawing: PageDrawing };

const day = (d: Date) => d.toISOString().slice(0, 10).replaceAll('-', '.');
const flat = (text = '') => text.replace(/\s*\n\s*/g, ' ').trim();

function make(kind: PageInfo['kind'], id: string, info: Omit<PageInfo, 'kind' | 'href' | 'art' | 'cover'> & { href: string }, drawing: PageDrawing): Page {
  const file = hash(`${kind}/${id}`).toString(36);
  return { kind, ...info, description: flat(info.description), art: `/link-art/${file}.png`, cover: `/link-art/${file}.webp`, drawing };
}

let kept: Page[] | undefined;

export function pages(): Page[] {
  if (kept && process.env.NODE_ENV === 'production') return kept;
  const series = getSeries();
  const list = [
    ...getPosts().map((p) =>
      make(
        'post',
        p.id,
        { href: `/posts/${p.id}/`, label: CATEGORY_META[p.data.category].label, title: p.data.title, description: p.data.description ?? '', date: day(p.data.date) },
        { art: postArt(p), logo: p.data.logo, photo: p.data.category === 'journal' || p.data.category === 'review' ? p.data.photo : undefined },
      ),
    ),
    ...mapList().map((m) => {
      const from = series.find((s) => s.id === m.series)?.data;
      return make(
        'map',
        m.id,
        { href: `/maps/${m.id}/`, label: '컨셉 맵', title: m.title, description: m.note ?? '', map: { src: `/maps/${m.id}/map.json`, ratio: Number(mapRatio(readCanvas(m.id) as ConceptMap).toFixed(3)) } },
        { art: artFor({ seed: m.id, kind: 'study', motif: from?.motif, color: from?.color, look: 'night' }), map: m.id },
      );
    }),
    ...series.map((s) =>
      make('series', s.id, { href: `/shelf/${s.id}/`, label: '시리즈', title: s.data.title, description: s.data.description ?? '' }, {
        art: artFor({ seed: s.id, kind: s.data.kind === 'study' ? 'study' : 'article', motif: s.data.motif, color: s.data.color, look: 'night', tags: [s.data.title] }),
      }),
    ),
    ...getProjects().map((p) =>
      make('project', p.id, { href: `/projects/${p.id}/`, label: '프로젝트', title: p.data.title, description: p.data.tagline }, {
        art: artFor({ seed: p.id, kind: 'project', motif: p.data.motif, color: p.data.color, look: 'night' }),
        logo: p.data.logo,
      }),
    ),
    ...getActivities().map((a) =>
      make('activity', a.id, { href: `/activities/${a.id}/`, label: '활동', title: a.data.title, description: a.data.role }, {
        art: artFor({ seed: a.id, kind: 'project', motif: a.data.motif, look: 'night' }),
        mark: a.id,
      }),
    ),
    // 올리기 전에 검토하는 기여 글은 주소를 아는 사람만 보므로 목록에 넣지 않습니다.
    ...getOpenSource().filter((o) => o.data.status !== 'review').map((o) =>
      make('open-source', o.id, { href: `/open-source/${o.id}/`, label: '오픈소스 기여', title: `${o.data.project} ${o.data.title}`, description: o.data.description, date: day(o.data.date) }, {
        art: artFor({ seed: o.id, kind: 'article', motif: o.data.motif, color: o.data.color, look: 'night' }),
      }),
    ),
  ];
  const files = new Set(list.map((p) => p.art));
  if (files.size !== list.length) throw new Error('링크 카드 그림의 파일 이름이 겹칩니다. src/lib/pages.ts 의 make 를 확인하세요.');
  return (kept = list);
}

export const pageList = (): PageInfo[] => pages().map(({ drawing: _drawing, ...page }) => page);

let find: ReturnType<typeof pageFinder> | undefined;
export function findPage(href: string) {
  if (!find || process.env.NODE_ENV !== 'production') find = pageFinder(pageList());
  return find(href);
}
