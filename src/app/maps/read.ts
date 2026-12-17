import 'server-only';
import { readFileSync } from 'node:fs';
import { Marked } from 'marked';
import { getSeries } from '@/lib/content';
import { canvasSchema, type Board } from './model';

const markdown = new Marked({
  breaks: true,
  renderer: {
    html: ({ text }) => (/^<br\s*\/?>$/i.test(text) ? '<br>' : text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')),
    image: ({ text }) => text.replaceAll('<', '&lt;'),
    link: ({ text }) => text.replaceAll('<', '&lt;'),
  },
});
export function mapList() {
  return getSeries().flatMap((s) => s.data.maps.map((m) => ({ ...m, series: s.id, book: s.data.title })));
}

export function readMap(id: string): Board {
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('맵 이름을 확인하세요.');
  const { nodes, edges } = canvasSchema.parse(JSON.parse(readFileSync(`content/maps/${id}.canvas`, 'utf8')));
  const keys = new Set(nodes.map((n) => n.id));
  if (keys.size !== nodes.length || new Set(edges.map((e) => e.id)).size !== edges.length || edges.some((e) => !keys.has(e.fromNode) || !keys.has(e.toNode)))
    throw Error(id + ' 맵의 중복된 ID나 끊긴 연결을 확인하세요.');
  const left = Math.min(...nodes.map((n) => n.x)) - 100;
  const top = Math.min(...nodes.map((n) => n.y)) - 120;
  return {
    width: Math.max(...nodes.map((n) => n.x + n.width)) - left + 100,
    height: Math.max(...nodes.map((n) => n.y + n.height)) - top + 100,
    edges,
    nodes: nodes.map((n) => {
      const raw = n.text ?? n.label ?? '';
      // 카드 안에 놓인 도해가 본문을 덮지 않도록 원래 그림 영역을 비웁니다.
      const inset =
        n.type === 'group'
          ? 0
          : Math.max(
              0,
              ...nodes
                .filter((g) => g.type === 'group' && g.x >= n.x && g.x + g.width <= n.x + n.width && g.y > n.y && g.y + g.height <= n.y + n.height)
                .map((g) => n.y + n.height - g.y),
            );
      return {
        ...n,
        x: n.x - left,
        y: n.y - top,
        inset,
        html: markdown.parse(raw, { async: false }),
        plain: raw
          .replace(/<br\s*\/?>/gi, ' ')
          .replace(/[`*#|]/g, '')
          .trim(),
      };
    }),
  };
}
