/**
 * 편집기 본문 옆에 나오지 않는 머리말 칸(keywords, alsoIn, seriesOrder)을 읽고 고칩니다.
 * 이 칸들은 Meta.extra 에 적힌 원문 그대로 들어 있으므로, 고른 칸의 줄만 바꾸고 나머지는 한 글자도 건드리지 않습니다.
 */
import { load } from 'js-yaml';
import { CATEGORIES, type Category } from '@/lib/schema';
import { thumbPhoto } from '@/lib/journalPhoto';
import { entries, type Meta } from './frontmatter';

const q = (s: string) => JSON.stringify(s);
const valueOf = (extra: string, key: string): unknown => {
  const e = entries(extra).find((x) => x.key === key);
  try {
    return e && (load(e.lines.join('\n')) as Record<string, unknown> | null)?.[key];
  } catch {}
};

/** 칸 하나를 바꿉니다. text 가 없으면 그 칸을 지웁니다. */
function put(extra: string, key: string, text?: string) {
  const list = entries(extra);
  const at = list.findIndex((e) => e.key === key);
  if (at >= 0) list.splice(at, 1, ...(text ? [{ key, lines: text.split('\n') }] : []));
  else if (text) list.push({ key, lines: text.split('\n') });
  return list.map((e) => e.lines.join('\n')).join('\n').trim();
}

export type AlsoIn = { category: Category; photo?: string };
export function readFields(extra: string): { keywords: string[]; alsoIn?: AlsoIn } {
  const words = valueOf(extra, 'keywords');
  const one = valueOf(extra, 'keyword');
  const also = valueOf(extra, 'alsoIn') as Partial<AlsoIn> | undefined;
  return {
    keywords: Array.isArray(words) ? words.map(String) : one ? [String(one)] : [],
    alsoIn: also && CATEGORIES.includes(also.category as Category) ? { category: also.category as Category, photo: also.photo ? String(also.photo) : undefined } : undefined,
  };
}

/** 카드와 글 머리에 보이는 썸네일 사진. 발행한 글과 같은 규칙으로 정합니다. */
export const metaPhoto = (meta: Meta) => thumbPhoto({ ...meta, velogThumbnail: valueOf(meta.extra, 'velogThumbnail') as string | undefined });

export function withKeywords(extra: string, words: string[]) {
  const list = [...new Set(words.map((w) => w.replace(/^#/, '').trim()).filter(Boolean))];
  // 예전 형식의 keyword 하나는 keywords 로 옮깁니다. 둘 다 있으면 한쪽만 보이기 때문입니다.
  return put(put(extra, 'keyword'), 'keywords', list.length ? `keywords: [${list.map(q).join(', ')}]` : undefined);
}
export function withAlsoIn(extra: string, also?: AlsoIn) {
  return put(extra, 'alsoIn', also && [`alsoIn:`, `  category: ${also.category}`, ...(also.photo ? [`  photo: ${/^\/[\w./-]+$/.test(also.photo) ? also.photo : q(also.photo)}`] : [])].join('\n'));
}
export function withOrder(extra: string, order?: number) {
  return put(extra, 'seriesOrder', order ? `seriesOrder: ${order}` : undefined);
}
