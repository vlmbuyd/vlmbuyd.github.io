/**
 * 글 종류마다 처음에 깔아 주는 기본 틀.
 *
 * 빈 줄에는 무엇을 적는 자리인지 안내(guide)가 흐리게 보이고, 글을 쓰면 사라집니다. 안내는 편집기에만 있고 글에는 들어가지 않습니다.
 * 채우지 않은 칸은 발행할 때 저절로 빠지므로(withoutGuides), 틀을 지우지 않고 필요한 칸만 써도 됩니다.
 */
import type { JSONContent } from '@tiptap/core';
import type { Meta } from './frontmatter';

const line = (guide: string): JSONContent => ({ type: 'paragraph', attrs: { guide } });
const head = (text: string): JSONContent => ({ type: 'heading', attrs: { level: 2, guide: text }, content: [{ type: 'text', text }] });

const article = () => [
  head('어떤 문제였나'),
  line('언제 무슨 일이 있었는지 두세 문장으로 적어요. 제목은 글 옆의 목차가 돼요.'),
  head('어떻게 풀었나'),
  line('고민한 방법과 고른 까닭을 적어요.'),
  { type: 'codeBlock', attrs: { language: 'typescript', guide: '핵심 코드만 붙여 넣어요. 언어는 오른쪽 위에서 골라요.' } },
  head('무엇이 달라졌나'),
  line('결과와 배운 점을 적어요. 숫자가 있으면 함께 적어요.'),
];
const study = () => [
  { type: 'questionCallout', attrs: { kind: 'tip' }, content: [line('이번에 배운 것을 내 말로 한두 문장으로 적어요.')] },
  head('배운 내용'),
  line('순서대로 정리해요. / 를 누르면 표, 그림, 컨셉 맵도 넣을 수 있어요.'),
  { type: 'accordion', content: [{ type: 'accordionTitle', attrs: { guide: '자세한 설명' }, content: [{ type: 'text', text: '자세한 설명' }] }, line('길어지는 설명이나 예제는 여기에 접어 둬요.')] },
  { type: 'questionCallout', attrs: { kind: 'question' }, content: [line('아직 헷갈리는 점을 질문으로 적어 둬요.')] },
];
const journal = () => [
  line('그날의 사진을 끌어다 놓거나 / 를 눌러 사진을 골라요.'),
  line('무슨 일이 있었는지부터 편하게 적어요.'),
  line('그때 든 생각을 이어 적어요.'),
];
const screen = () => [
  line('어떻게 보게 된 작품인지 적어요. 줄거리는 밝히지 않아요.'),
  line('가장 오래 남은 장면과 까닭을 적어요.'),
  line('보고 나서 달라진 생각이 있으면 적어요.'),
];
const book = () => [
  line('어떻게 읽게 된 책인지 적어요.'),
  { type: 'blockquote', content: [line('밑줄 그은 문장을 옮겨 적어요.')] },
  line('그 문장이 왜 남았는지 적어요.'),
];

export function templateFor(meta: Pick<Meta, 'category' | 'review'>): JSONContent {
  const make = { article, study, journal, review: meta.review?.kind === 'book' ? book : screen }[meta.category];
  return { type: 'doc', content: make() };
}

const guideOf = (n?: JSONContent) => n?.attrs?.guide as string | undefined;
const textOf = (n: JSONContent) => n.content?.map((t) => t.text ?? '').join('') ?? '';
const wraps = new Set(['blockquote', 'questionCallout', 'accordion', 'indent']);

/** 채우지 않은 안내 칸을 덜어 낸 글. 아래가 빈 틀의 제목과, 속이 빈 상자도 함께 덜어 냅니다. */
export function withoutGuides(nodes: JSONContent[] = []): JSONContent[] {
  if (!hasGuides(nodes)) return nodes;
  const kept: JSONContent[] = [];
  for (const n of nodes) {
    if (guideOf(n) && (n.type === 'paragraph' || n.type === 'codeBlock') && !n.content?.length) continue;
    if (n.type && wraps.has(n.type) && hasGuides(n.content)) {
      const content = withoutGuides(n.content);
      // 토글은 제목을 고쳐 썼거나 안에 쓴 것이 있을 때만 남깁니다.
      if (content.some((c) => c.type !== 'accordionTitle' || textOf(c) !== (guideOf(c) ?? ''))) kept.push({ ...n, content });
    } else kept.push(n);
  }
  const blank = (n: JSONContent) => n.type === 'paragraph' && !n.content?.length;
  return kept.filter((n, i) => {
    if (n.type !== 'heading' || !guideOf(n) || textOf(n) !== guideOf(n)) return true;
    const next = kept.slice(i + 1).find((x) => !blank(x));
    return !!next && next.type !== 'heading';
  });
}
export function hasGuides(nodes: JSONContent[] = []): boolean {
  return nodes.some((n) => !!guideOf(n) || hasGuides(n.content));
}
/** 틀 없이 시작하는 빈 글 */
export const emptyDoc = (): JSONContent => ({ type: 'doc', content: [{ type: 'paragraph' }] });
