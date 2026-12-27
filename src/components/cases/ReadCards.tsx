/**
 * 글, 발표, 코드로 가는 카드. 처음 화면의 글 카드 가운데 빛이 번지는 바탕(glow)을 그대로 씁니다.
 * 블로그 글이면 제목, 그림, 날짜를 글에서 가져오므로 글만 고치면 여기도 함께 바뀝니다.
 */
import { BentoCard, kindOf, titleOf } from '@/components/WritingBento';
import { artFor, makePostFinder, toSummary, type PartRead } from '@/lib/content';
import type { Application } from '@/lib/content';
import s from './ReadCards.module.css';

export type ReadCard = { href: string; title: string; desc?: string; kind: string; art: ReturnType<typeof artFor>; date?: string; src?: string };

/** 글이 아닌 것의 그림. 발표는 이젤, 코드 리뷰는 말풍선입니다. */
const KINDS = { talk: { kind: '발표 영상', motif: 'pitch' }, code: { kind: 'GitHub 코드 리뷰', motif: 'bubble' }, blog: { kind: '글', motif: 'openbook' } } as const;

function card(href: string, rest: { title: string; desc?: string; type?: PartRead['type']; kind?: string; art?: { motif: string; color?: string } }): ReadCard {
  const post = makePostFinder()(href);
  if (post) {
    const p = toSummary(post);
    return { href, title: titleOf(p), desc: rest.desc, kind: kindOf(p), art: p.art, date: p.date };
  }
  const k = KINDS[rest.type ?? 'blog'];
  return { href, title: rest.title, desc: rest.desc, kind: rest.kind ?? k.kind, art: artFor({ seed: href, kind: 'article', motif: rest.art?.motif ?? k.motif, color: rest.art?.color ?? 'blue' }) };
}

export const readCards = (reads: PartRead[]) => reads.map((r) => card(r.href, { title: r.label, desc: r.note, type: r.type }));

/** 회사별 페이지 맨 아래의 카드. 글이 아닌데 제목이 없으면 빈 카드가 나가지 않게 멈춥니다. */
export const shareCards = (items: Application['data']['shares'][number]['items']) =>
  items.map(({ title, body, kind, art, src, href }): ReadCard => {
    const c = card(href, { title: title ?? '', desc: body, kind, art });
    if (!c.title) throw new Error(`shares 의 ${href} 는 블로그 글이 아니어서 title 을 적어야 합니다.`);
    return { ...c, kind, src, date: undefined };
  });

/** columns 를 2로 주면 넓은 화면에서 두 장씩 나란히 놓습니다. */
export default function ReadCards({ cards, columns = 1 }: { cards: ReadCard[]; columns?: 1 | 2 }) {
  if (cards.length === 0) return null;
  // 세 장은 넓은 화면에서 한 줄에 놓아 빈칸이 남지 않게 합니다.
  const three = columns === 2 && cards.length === 3;
  return (
    <ul className={s.cards} data-columns={three ? 3 : columns}>
      {cards.map((c) => {
        const external = /^https?:/.test(c.href);
        return (
          <li key={c.href}>
            <BentoCard href={c.href} external={external} title={c.title} desc={c.desc} kind={c.kind} date={c.date} meta={external ? '↗' : undefined} art={c.art} size={three ? 'third' : 'half'} tone="glow" className={s.card} ph={{ event: 'project_read' }} />
          </li>
        );
      })}
    </ul>
  );
}
