/**
 * 글을 고치는 사이 다른 곳(다른 기기, AI, 저장소)에서 같은 글이 먼저 올라갔을 때 양쪽에서 고친 것을 합칩니다.
 * 머리말은 칸마다, 본문은 줄마다 견줍니다. 같은 자리를 서로 다르게 고쳤을 때만 clashes 로 알리고, 그 자리에는 내 글을 둡니다.
 */
import { mergeBoth, type Clash } from '@/lib/mergeText';
import { entries, joinPost, splitPost, valueOf, type Entry } from './frontmatter';
import { docToMarkdown, markdownToDoc } from './markdown';

export type PostClash = Clash & { where: string };

const NAMES: Record<string, string> = { title: '제목', description: '한 줄 설명', tags: '태그', photo: '썸네일 사진', motif: '썸네일 낙서', color: '썸네일 바탕', date: '날짜', series: '시리즈', seriesOrder: '시리즈 순서', standalone: '시리즈에 넣지 않기', review: '작품 정보' };
/** 발행할 때마다 새로 적거나 파일 자리와 맞아야 하는 칸은 늘 내 것을 씁니다. */
const MINE = new Set(['updated', 'category']);

const same = (a?: Entry, b?: Entry) => {
  if (!a || !b) return a === b;
  return a.lines.join('\n') === b.lines.join('\n') || (valueOf(a) !== undefined && JSON.stringify(valueOf(a)) === JSON.stringify(valueOf(b)));
};
const shown = (e?: Entry) => {
  const v = valueOf(e);
  if (v == null) return '';
  return Array.isArray(v) ? v.join(', ') : typeof v === 'object' && !(v instanceof Date) ? e!.lines.slice(1).join(' ').trim() : v instanceof Date ? v.toISOString() : String(v);
};

function mergeFront(base: string, mine: string, theirs: string) {
  const [was, now, other] = [base, mine, theirs].map((fm) => new Map(entries(fm).map((e) => [e.key, e])));
  const out = [...now.values()];
  const clashes: PostClash[] = [];
  let before = '';
  for (const key of new Set([...other.keys(), ...was.keys()])) {
    const [b, m, t] = [was.get(key), now.get(key), other.get(key)];
    if (!MINE.has(key) && !same(t, b) && !same(t, m)) {
      if (!same(m, b)) clashes.push({ where: NAMES[key] ?? key, mine: shown(m), theirs: shown(t) });
      else {
        const at = out.findIndex((e) => e.key === key);
        if (at >= 0) out.splice(at, 1, ...(t ? [t] : []));
        else if (t) out.splice(out.findIndex((e) => e.key === before) + 1, 0, t);
      }
    }
    if (t) before = key;
  }
  return { text: out.map((e) => e.lines.join('\n')).join('\n'), clashes };
}

/** 편집기가 쓰는 모양으로 맞춘 본문. 글자 정리 차이를 고친 것으로 보지 않게 합니다. */
const tidy = (body: string) => docToMarkdown(markdownToDoc(body));

export function mergePost(base: string, mine: string, theirs: string): { text: string; clashes: PostClash[] } {
  const [b, m, t] = [base, mine, theirs].map(splitPost);
  const front = mergeFront(b.frontMatter, m.frontMatter, t.frontMatter);
  const body = mergeBoth(tidy(b.body), tidy(m.body), tidy(t.body));
  return {
    text: joinPost(front.text, body.text),
    clashes: [...front.clashes, ...body.clashes.map((c) => ({ ...c, where: '본문' }))],
  };
}
