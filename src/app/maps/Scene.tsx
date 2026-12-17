import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { ink, type Board, type Card } from './model';
import { connect } from './geometry';
import { vars } from '@/lib/css';
import s from './map.module.css';

// 큰 보드 전체에 노이즈 필터를 씌우면 확대할 때마다 거대한 비트맵을 만들게 됩니다.
// 살짝 어긋나는 두 번의 선에 작은 종이 결 패턴만 반복해서 덧댑니다.
function line(n: Card) {
  const w = n.width,
    h = n.height,
    r = Math.min(12, w / 6, h / 6);
  return `M${r} 0Q${w * 0.48} 1 ${w - r} 0Q${w + 1} -1 ${w} ${r}Q${w - 1} ${h * 0.6} ${w} ${h - r}Q${w + 1} ${h} ${w - r} ${h}Q${w * 0.4} ${
    h - 1
  } ${r} ${h}Q-1 ${h} 0 ${h - r}Q1 ${h * 0.53} 0 ${r}Q0 -1 ${r} 0Z`;
}
const Tile = memo(function Tile({ n, active, neighbor }: { n: Card; active: boolean; neighbor: boolean }) {
  const group = n.type === 'group';
  const tiny = n.height < 48 || n.width < 105;
  return (
    <div
      data-node={n.id}
      data-group={group || undefined}
      data-under={!!n.inset || undefined}
      data-active={active || undefined}
      data-neighbor={neighbor || undefined}
      data-tiny={tiny || undefined}
      className={s.card}
      style={vars({ left: n.x, top: n.y, width: n.width, height: n.height, paddingBottom: n.inset, '--ink-color': ink(n.color) })}
    >
      <svg className={s.border} width={n.width} height={n.height} aria-hidden="true">
        <path d={line(n)} strokeWidth={tiny ? 1.4 : 2.6} />
        <path d={line(n)} transform="translate(1 -1)" stroke="url(#lead)" strokeWidth={tiny ? 1 : 2.2} />
      </svg>
      {group ? n.label && <span className={s.label}>{n.label}</span> : <div className={s.copy} dangerouslySetInnerHTML={{ __html: n.html }} />}
    </div>
  );
});

export const Scene = memo(function Scene({
  nodes,
  edges,
  width,
  height,
  active,
  layout,
  selected,
}: { active?: string; selected?: string[]; layout: Card[] } & Board) {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = layer.current!;
    const copies = Array.from(root.querySelectorAll<HTMLDivElement>('.' + s.copy));
    // 같은 단계의 쓰기와 읽기를 모아서, 전체 배치를 카드마다 다시 계산하지 않습니다.
    function fit() {
      if (!root.isConnected) return;
      const rows = copies.map((el) => {
        const box = el.parentElement!;
        const height = box.clientHeight - parseFloat(box.style.paddingBottom || '0') - (box.dataset.tiny ? 2 : 10);
        return { el, height, lo: 4, hi: 19 };
      });
      for (let i = 0; i < 4; i++) {
        for (const row of rows) row.el.style.fontSize = Math.floor((row.lo + row.hi) / 2) + 'px';
        for (const row of rows) {
          const { el, height, lo, hi } = row;
          const mid = Math.floor((lo + hi) / 2);
          if (el.offsetHeight > height || el.scrollWidth > el.clientWidth + 1) row.hi = mid;
          else row.lo = mid;
        }
      }
      for (const row of rows) row.el.style.fontSize = row.lo + 'px';
    }
    fit();
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) fit();
    });
    return () => {
      cancelled = true;
    };
  }, [layout]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const paths = useMemo(() => edges.map((e) => ({ ...e, ...connect(byId.get(e.fromNode)!, byId.get(e.toNode)!, e, nodes) })), [nodes, edges, byId]);
  const highlighted = new Set(selected ?? (active ? [active] : []));
  const neighbors = new Set(edges.flatMap((e) => (highlighted.has(e.toNode) ? [e.fromNode] : highlighted.has(e.fromNode) ? [e.toNode] : [])));
  return (
    <div ref={layer}>
      <svg width={width} height={height} className={s.wires} aria-hidden="true">
        <defs>
          <pattern id="lead" patternUnits="userSpaceOnUse" width="10" height="9">
            <path d="M0 2l2-2m1 4 3-2M8 1v1M2 7l1-1m3 1 3-3m-1 5 2-2" stroke="var(--graphite)" strokeWidth="1.3" opacity=".6" />
          </pattern>
          <marker id="pencil-tip" markerWidth="13" markerHeight="13" refX="10" refY="6" orient="auto-start-reverse">
            <path d="M3 2Q6 5 10 6L3 10M4 9L10 6 5 3" fill="none" stroke="context-stroke" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
          </marker>
        </defs>
        {paths.map((e) => {
          const selected = highlighted.has(e.toNode) || highlighted.has(e.fromNode);
          return (
            <g key={e.id} fill="none" color={selected ? 'var(--accent)' : ink(e.color)} opacity={active && !selected ? 0.32 : 0.9}>
              <path
                d={e.d}
                stroke="currentColor"
                strokeWidth={selected ? 4 : 2.6}
                strokeLinecap="round"
                markerStart={e.fromEnd === 'arrow' ? 'url(#pencil-tip)' : undefined}
                markerEnd={e.toEnd === 'arrow' ? 'url(#pencil-tip)' : undefined}
              />
              <path d={e.d} stroke="url(#lead)" strokeWidth="3" transform="translate(1.3 -1)" />
            </g>
          );
        })}
      </svg>
      {nodes.map((n) => (
        <Tile key={n.id} n={n} active={highlighted.has(n.id)} neighbor={neighbors.has(n.id)} />
      ))}
      {paths.map(
        (e) =>
          e.label && (
            <span key={e.id} className={s.edgeLabel} style={{ left: e.x, top: e.y }}>
              {e.label}
            </span>
          ),
      )}
    </div>
  );
});
