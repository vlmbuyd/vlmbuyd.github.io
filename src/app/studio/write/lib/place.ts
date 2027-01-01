/**
 * 빈 페이지에 쓴 글을 블로그의 어디에 올릴지 정합니다.
 *
 * 자리는 두 가지입니다. 글의 분류(개발, 회고, 학습 노트, 보고 난 뒤)와 서재의 시리즈(다음 회차까지).
 * 직접 고를 수도 있고, AI 작업대로 요청문을 보내 AI 가 자리를 고르고 라이팅 스킬대로 다듬어 머리말까지 채우게 할 수도 있습니다.
 * AI 의 답은 여기서 검사한 뒤, 바뀐 곳을 보여 주고 사람이 확인을 눌렀을 때만 들어갑니다. 발행은 따로 누릅니다.
 *
 * 답 모양:
 *   {"place":"자리 id","why":"…","title":"…","description":"…","tags":["…"],"seriesOrder":3}
 *   === 본문 ===
 *   (다듬은 본문 마크다운)
 */
import { z } from 'zod';
import { extractJson } from '@/lib/visuals';
import type { Category } from '@/lib/schema';
import type { Skill } from './skill';

export type Place = {
  /** 분류는 article 처럼, 시리즈는 series-typescript 처럼 씁니다. 화면의 button#place-{id} 와 같습니다. */
  id: string;
  kind: 'category' | 'series';
  /** 보여 줄 이름 (예: 학습 노트, 이펙티브 타입스크립트) */
  label: string;
  /** 무슨 글이 오는 자리인지 한 줄 */
  hint: string;
  category: Category;
  series?: string;
  /** 시리즈의 다음 회차 */
  seriesOrder?: number;
  /** 시리즈 글 파일 이름 앞머리 (예: ts-39-) */
  slugPrefix?: string;
  motif?: string;
  color?: string;
  /** 장마다 그린 그림이 있는 회차. 이 회차의 글은 장의 그림이 보입니다. */
  drawn?: { from?: number; to?: number; orders?: number[] }[];
};

/** 이 회차가 이미 그림이 있는 장에 드는지 (src/lib/content.ts 의 chapterArt 와 같은 규칙) */
export function chapterDrawn(place: Place, order?: number) {
  if (order === undefined || (place.category !== 'study' && place.category !== 'review')) return false;
  return !!place.drawn?.some((c) => (c.orders ? c.orders.includes(order) : order >= (c.from ?? Infinity) && order <= (c.to ?? -Infinity)));
}

/** 머리말의 extra(아는 칸 밖의 줄)에서 시리즈와 회차를 읽습니다. */
export function seriesOf(extra: string) {
  const series = /^series:\s*["']?([^"'\n]+?)["']?\s*$/m.exec(extra)?.[1];
  const order = Number(/^seriesOrder:\s*(\d+(?:\.\d+)?)\s*$/m.exec(extra)?.[1]);
  return { series, seriesOrder: order > 0 ? order : undefined };
}

/** 제목은 시리즈와 닮았어도 따로 두기로 한 글인지 (src/lib/seriesMatch.ts) */
export const isStandalone = (extra: string) => /^standalone:\s*true\s*$/m.test(extra);

/** extra 의 시리즈 줄을 바꿉니다. series 가 없으면 시리즈 줄을 지우고, alone 이면 저절로 다시 들어가지 않게 적어 둡니다. */
export function withSeries(extra: string, series?: string, order?: number, alone = false) {
  const rest = extra
    .split('\n')
    .filter((l) => !/^(series|seriesOrder|standalone):/.test(l))
    .join('\n')
    .trim();
  if (!series) return alone ? [rest, 'standalone: true'].filter(Boolean).join('\n') : rest;
  const lines = [`series: ${series}`, order && order > 0 ? `seriesOrder: ${order}` : ''].filter(Boolean);
  return [rest, ...lines].filter(Boolean).join('\n');
}

/** 회차에 맞춰 파일 이름 앞머리의 번호를 바꿉니다. (ts-39- 에서 41 이면 ts-41-) */
export function prefixFor(place: Place, order?: number) {
  if (!place.slugPrefix) return undefined;
  if (!order || !Number.isInteger(order)) return place.slugPrefix;
  return place.slugPrefix.replace(/-(\d+)-$/, (_, n: string) => `-${String(order).padStart(n.length, '0')}-`);
}

export function placeName(p: Place) {
  return p.kind === 'series' ? `서재 > ${p.label}` : `글 > ${p.label}`;
}

/* ───────────────────────── 요청문 ───────────────────────── */

/** 자리를 아직 모르니 회고와 기술 글 결을 함께 넘깁니다. */
function skillFiles(skill: Skill) {
  const pick = ['SKILL.md', 'voice/profile.md', 'references/banned-patterns.md', 'voice/revisions.md', 'references/modes/tech-blog.md', 'references/modes/retrospective.md'];
  return pick
    .filter((p) => skill.files[p])
    .map((p) => `<file path="${p}">\n${skill.files[p]}\n</file>`)
    .join('\n\n');
}

export type PlaceInput = {
  places: Place[];
  /** 글쓴이가 적은 부탁 (예: 네트워크 시리즈에 넣어 줘). 비어 있으면 AI 가 고릅니다. */
  ask: string;
  title: string;
  description: string;
  tags: string[];
  body: string;
  skill: Skill | null;
  /** 퇴고에서 그대로 두기로 한 문장들 */
  keep?: string[];
};

const RULES = [
  '글쓴이의 뜻, 사실, 경험은 바꾸지 않는다. 없는 내용을 지어내지 않는다.',
  '코드 블록(```로 감싼 부분, ```sketch 그림과 ```canvas 컨셉 맵 포함), 링크와 그림 주소는 한 글자도 바꾸지 않고 그대로 둔다.',
  '본문을 요약하지 않는다. 문장을 다듬되 분량은 비슷하게 둔다.',
  '가운뎃점(·)과 긴 줄표(—)를 쓰지 않는다.',
  '팀 프로젝트 이름 knot 은 늘 소문자로 쓴다.',
  '꼭 필요하지 않은 날짜, 시각, 시점 나열은 뺀다.',
  '제목은 본문이 실제로 다루는 내용을 담고, 한 줄 설명은 목록에서 읽힐 한 문장으로 쓴다.',
  '태그는 3개에서 5개, 짧은 낱말로 쓴다. 앞의 두 개가 카드에 다는 카테고리이니, 이 글이 무엇에 관한 글인지 바로 알 수 있는 말부터 적는다.',
];

export function placeRequestText(input: PlaceInput) {
  const list = input.places
    .map((p) => {
      const bits = [`id: ${p.id}`, placeName(p), p.hint && `무슨 글: ${p.hint}`, p.kind === 'series' && p.seriesOrder && `다음 회차: ${p.seriesOrder}`, `분류: ${p.category}`];
      return `- ${bits.filter(Boolean).join(' | ')}`;
    })
    .join('\n');
  const ask = input.ask.trim();
  const keep = (input.keep ?? []).filter(Boolean);
  return [
    '너는 김예안의 블로그 편집을 돕는다. 아래 초안을 블로그의 알맞은 자리에 올릴 수 있게 정리해 줘.',
    '',
    '할 일',
    ask
      ? `1. 자리 고르기: 글쓴이의 부탁은 "${ask}" 이다. 부탁에 자리가 나오면 자리 목록에서 그 자리를 고른다. 부탁이 자리를 말하지 않으면 글 내용을 보고 고른다.`
      : '1. 자리 고르기: 글 내용을 보고 자리 목록에서 가장 알맞은 자리 하나를 고른다.',
    '2. 다듬기: 라이팅 스킬 지침대로 본문을 다듬는다. 고른 자리가 회고면 회고 결, 개발과 학습 노트면 기술 글 결을 따른다.',
    '3. 머리말 채우기: 제목, 한 줄 설명, 태그, 시리즈 자리면 회차(보통 다음 회차).',
    '',
    '지킬 것',
    ...RULES.map((r) => `- ${r}`),
    ...(keep.length ? ['- 아래 문장은 글쓴이가 직접 고친 문장이니 한 글자도 바꾸지 않는다.', ...keep.map((k) => `  > ${k}`)] : []),
    '',
    '자리 목록',
    list,
    '',
    input.skill ? `라이팅 스킬 (${input.skill.version})\n${skillFiles(input.skill)}` : '라이팅 스킬: 이 기기에 아직 없다. 위의 지킬 것만 따른다.',
    '',
    '지금 초안',
    `제목: ${input.title || '(없음)'}`,
    `설명: ${input.description || '(없음)'}`,
    `태그: ${input.tags.join(', ') || '(없음)'}`,
    '<body>',
    input.body,
    '</body>',
    '',
    '답 모양: 다른 말 없이 아래 두 덩어리만 보낸다. 첫 줄은 JSON 한 줄, 그다음 줄은 === 본문 ===, 그 아래는 다듬은 본문 마크다운 전체(머리말 없이).',
    '{"place":"자리 id","why":"이 자리를 고른 까닭 한 문장","title":"제목","description":"한 줄 설명","tags":["태그"],"seriesOrder":3}',
    '=== 본문 ===',
    '(다듬은 본문)',
    '',
    '시리즈 자리가 아니면 seriesOrder 는 빼거나 null 로 둔다.',
  ].join('\n');
}

/* ───────────────────────── 답 읽기와 검사 ───────────────────────── */

const Reply = z.object({
  place: z.string().min(1),
  why: z.string().optional().default(''),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(200).default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
  seriesOrder: z.number().int().positive().max(999).nullable().optional(),
});

export type PlaceProposal = {
  place: Place;
  why: string;
  title: string;
  description: string;
  tags: string[];
  seriesOrder?: number;
  body: string;
};

export type PlaceParse = { ok: true; proposal: PlaceProposal } | { ok: false; message: string; fix: string };

const BODY_MARK = /^\s*={2,}\s*본문\s*={2,}\s*$/m;
const codeBlocks = (md: string) => [...md.matchAll(/^(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^\1\s*$/gm)].map((m) => m[2].replace(/\s+$/gm, '').trim());
const targets = (md: string) => [...new Set([...md.matchAll(/\]\(([^)\s]+)/g), ...md.matchAll(/(?<![(\w])(https?:\/\/[^\s)>\]]+)/g)].map((m) => m[1]))];
const count = (s: string, ch: string) => s.split(ch).length - 1;

/** 답 전체를 감싼 ```markdown 울타리를 벗깁니다. */
function unwrap(body: string) {
  const t = body.trim();
  const m = /^(`{3,})(?:markdown|md)?\s*\n([\s\S]*)\n\1\s*$/.exec(t);
  return (m ? m[2] : t).trim();
}

function fixText(issues: string[]) {
  return [
    '앞 답에서 이런 점이 검사에 걸렸어. 고쳐서 같은 모양으로 다시 보내 줘. (JSON 한 줄, === 본문 ===, 다듬은 본문 전체)',
    ...issues.map((i) => `- ${i}`),
  ].join('\n');
}

export function parsePlaceReply(text: string, input: Pick<PlaceInput, 'places' | 'body' | 'title' | 'description'>): PlaceParse {
  const fail = (issues: string[]): PlaceParse => ({ ok: false, message: issues.join(' '), fix: fixText(issues) });
  const at = BODY_MARK.exec(text);
  if (!at) return fail(['=== 본문 === 줄을 찾지 못했어요. JSON 다음 줄에 === 본문 === 을 쓰고 그 아래에 본문을 넣어 주세요.']);
  const head = text.slice(0, at.index);
  const body = unwrap(text.slice(at.index + at[0].length));
  const raw = extractJson(head);
  if (!raw) return fail(['=== 본문 === 위에서 JSON 을 찾지 못했어요.']);
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail(['JSON 이 깨졌거나 중간에 잘렸어요. 따옴표와 괄호를 확인해 주세요.']);
  }
  const r = Reply.safeParse(json);
  if (!r.success) return fail([`JSON 칸이 모양과 달라요: ${r.error.issues.map((i) => `${i.path.join('.') || '전체'} ${i.message}`).join(', ')}`]);
  const v = r.data;

  const issues: string[] = [];
  const place = input.places.find((p) => p.id === v.place);
  if (!place) issues.push(`place "${v.place}" 는 자리 목록에 없어요. 목록의 id 중 하나를 그대로 써 주세요.`);
  if (!body) issues.push('본문이 비어 있어요.');
  const before = input.body.trim();
  if (before.length > 200 && body.length < before.length * 0.4) issues.push('본문이 원래 글보다 너무 짧아졌어요. 요약하지 말고 글 전체를 다듬어 주세요.');
  const lost = codeBlocks(before).filter((c) => c && !codeBlocks(body).includes(c));
  if (lost.length) issues.push(`코드 블록 ${lost.length}개가 바뀌거나 빠졌어요. 코드 블록은 그대로 두어 주세요. (첫 줄: ${lost[0].split('\n')[0].slice(0, 60)})`);
  const gone = targets(before).filter((t) => !body.includes(t));
  if (gone.length) issues.push(`링크나 그림 주소가 빠졌어요: ${gone.slice(0, 3).join(', ')}`);
  const all = `${input.title}\n${input.description}\n${before}`;
  const after = `${v.title}\n${v.description}\n${body}`;
  for (const ch of ['·', '—']) if (count(after, ch) > count(all, ch)) issues.push(`${ch} 를 새로 썼어요. 쓰지 말아 주세요.`);
  if (/\bKNOT\b|\bKnot\b/.test(after) && !/\bKNOT\b|\bKnot\b/.test(all)) issues.push('knot 은 소문자로 써 주세요.');
  if (issues.length) return fail(issues);

  const order = place!.kind === 'series' ? (v.seriesOrder ?? place!.seriesOrder) : undefined;
  const tags = [...new Set(v.tags.map((t) => t.replace(/^#/, '')))];
  return { ok: true, proposal: { place: place!, why: v.why.trim(), title: v.title.replace(/\s*\n\s*/g, ' '), description: v.description.replace(/\s*\n\s*/g, ' '), tags, seriesOrder: order, body } };
}

/* ───────────────────────── 문단 단위로 바뀐 곳 ───────────────────────── */

export type ParaChunk = { kind: 'same'; count: number } | { kind: 'change'; before: string; after: string };

/** 빈 줄로 나눈 문단끼리 맞춰 보고, 바뀐 덩어리만 앞뒤로 묶어 돌려줍니다. */
export function paragraphDiff(a: string, b: string): ParaChunk[] {
  const x = a.trim().split(/\n{2,}/);
  const y = b.trim().split(/\n{2,}/);
  const n = x.length;
  const m = y.length;
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = x[i].trim() === y[j].trim() ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: ParaChunk[] = [];
  let del: string[] = [];
  let ins: string[] = [];
  const flushChange = () => {
    if (del.length || ins.length) out.push({ kind: 'change', before: del.join('\n\n'), after: ins.join('\n\n') });
    del = [];
    ins = [];
  };
  const same = () => {
    flushChange();
    const last = out[out.length - 1];
    if (last?.kind === 'same') last.count++;
    else out.push({ kind: 'same', count: 1 });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (x[i].trim() === y[j].trim()) same(), i++, j++;
    else if (dp[i + 1][j] >= dp[i][j + 1]) del.push(x[i++]);
    else ins.push(y[j++]);
  }
  while (i < n) del.push(x[i++]);
  while (j < m) ins.push(y[j++]);
  flushChange();
  return out;
}
