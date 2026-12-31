import type { Node } from '@tiptap/pm/model';

/** 발행된 글의 목차에 나올 제목들. 블로그처럼 ## 와 ### 만 담고, 접히는 토글 안의 제목은 뺍니다. */
export function outlineOf(doc: Node) {
  const out: { slug: string; depth: number; text: string; pos: number }[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === 'accordion') return false;
    if (node.type.name !== 'heading') return !node.isTextblock;
    const text = node.textContent.trim();
    // 글자를 고치는 동안 연필 획의 모양이 바뀌지 않게, 제목의 글이 아니라 차례로 이름을 붙입니다.
    if (text && (node.attrs.level === 2 || node.attrs.level === 3)) out.push({ slug: `heading-${out.length}`, depth: node.attrs.level, text, pos });
    return false;
  });
  return out;
}
