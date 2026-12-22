import type { Canvas } from './model';

type Node = Canvas['nodes'][number];
const holds = (a: Node, b: Node) => a !== b && a.x <= b.x && a.y <= b.y && a.x + a.width >= b.x + b.width && a.y + a.height >= b.y + b.height;

/** 묶음 안에 든 묶음의 이름은 옅게 적고, 멀리서는 숨겨 바깥 묶음의 이름만 남깁니다. */
export function innerLabels(id: string, { nodes }: Canvas) {
  const groups = nodes.filter((n) => n.type === 'group');
  const inner = groups.filter((n) => groups.some((g) => holds(g, n)));
  if (!inner.length) return '';
  const pick = inner.map((n) => `[data-id="${n.id.replace(/["\\<]/g, '\\$&')}"]`).join(',');
  const label = `:is(${pick}) > .atlas-group-label`;
  return [
    `[data-canvas="${id}"] ${label}{--label:1;max-width:100%;--section-ink:color-mix(in srgb, var(--atlas-card) 70%, var(--text));--section-paper:color-mix(in srgb, var(--atlas-card) 16%, var(--bg-soft))}`,
    `[data-canvas="${id}"] [data-far] ${label}{opacity:0}`,
  ].join('\n');
}
