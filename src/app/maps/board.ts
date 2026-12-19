import { Marked } from 'marked';
import { highlight } from './highlight';
import { canvasSchema, type Board, type Canvas, type Card } from './model';

// 공개 원본과 브라우저 초안에 같은 렌더러를 씁니다. HTML, 링크, 이미지는 실행하거나 불러오지 않습니다.
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const markdown = new Marked({
  breaks: true,
  renderer: {
    html: ({ text }) => (/^<br\s*\/?>$/i.test(text) ? '<br>' : escape(text)),
    image: ({ text }) => escape(text),
    link: ({ text }) => escape(text),
    code: ({ text, lang }) => '<pre><code class="hl">' + highlight(text, lang ?? '') + '</code></pre>',
  },
});

export function content(raw: string) {
  return {
    html: markdown.parse(raw, { async: false }),
    plain: raw
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/[\x60*#|]/g, '')
      .trim(),
  };
}

// 그룹으로 그린 도해와 본문이 겹치지 않게 카드 아래쪽에 공간을 비웁니다.
export function reserveDiagrams(nodes: Card[]) {
  const groups = nodes.filter((n) => n.type === 'group');
  return nodes.map((n) => {
    if (n.type === 'group') return n;
    const inset = Math.max(
      0,
      ...groups.filter((g) => g.x >= n.x && g.x + g.width <= n.x + n.width && g.y > n.y && g.y + g.height <= n.y + n.height).map((g) => n.y + n.height - g.y)
    );
    return inset === n.inset ? n : { ...n, inset };
  });
}

export function toBoard(raw: unknown, origin?: Board['origin']): Board {
  const { nodes, edges } = canvasSchema.parse(raw);
  const ids = new Set(nodes.map((n) => n.id));
  if (ids.size !== nodes.length || new Set(edges.map((e) => e.id)).size !== edges.length || edges.some((e) => !ids.has(e.fromNode) || !ids.has(e.toNode))) {
    throw Error('컨셉맵에서 중복된 ID나 끊긴 연결을 확인하세요.');
  }
  const { x: left, y: top } = origin ?? { x: Math.min(...nodes.map((n) => n.x)) - 100, y: Math.min(...nodes.map((n) => n.y)) - 120 };
  return {
    origin: { x: left, y: top },
    width: Math.max(1, Math.max(...nodes.map((n) => n.x + n.width)) - left + 100),
    height: Math.max(1, Math.max(...nodes.map((n) => n.y + n.height)) - top + 100),
    edges,
    nodes: reserveDiagrams(nodes.map((n) => ({ ...n, x: n.x - left, y: n.y - top, inset: 0, ...content(n.type === 'group' ? n.label ?? '' : n.text ?? '') }))),
  };
}

// 화면에 쓰는 여백과 HTML은 파일에 넣지 않습니다. 초안도 이 형식으로만 저장합니다.
export function toCanvas(board: Board): Canvas {
  return {
    nodes: board.nodes.map(({ id, type, text, label, file, x, y, width, height, color }) => ({
      id,
      type,
      text,
      label,
      file,
      x: Math.round(x + board.origin.x),
      y: Math.round(y + board.origin.y),
      width,
      height,
      color,
    })),
    edges: board.edges,
  };
}

export function bounds(nodes: Card[]) {
  const x = Math.min(...nodes.map((n) => n.x)) - 100;
  const y = Math.min(...nodes.map((n) => n.y)) - 120;
  return { x, y, width: Math.max(...nodes.map((n) => n.x + n.width)) - x + 100, height: Math.max(...nodes.map((n) => n.y + n.height)) - y + 100 };
}
