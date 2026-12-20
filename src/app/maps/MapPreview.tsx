import { lineBreaks } from '@/components/Lines';
import Link from 'next/link';
import { readMap } from './read';
import { ink } from './model';
import s from '../shelf/shelf.module.css';

export default function MapPreview({ id, title, note, field }: { field: string; id: string; title: string; note?: string }) {
  const map = readMap(id);
  const points = new Map(map.nodes.map((n) => [n.id, { x: n.x + n.width / 2, y: n.y + n.height / 2 }]));
  const scale = Math.max(map.width / 360, map.height / 210);
  return (
    <Link className={s.mapCard} href={`/maps/${id}`} data-ph="concept_open" data-ph-map={id}>
      <svg viewBox={`0 0 ${map.width} ${map.height}`} aria-hidden="true">
        {map.edges.map((e) => (
          <line
            key={e.id}
            x1={points.get(e.fromNode)!.x}
            y1={points.get(e.fromNode)!.y}
            x2={points.get(e.toNode)!.x}
            y2={points.get(e.toNode)!.y}
            stroke="var(--text-3)"
            strokeWidth={scale}
          />
        ))}
        {map.nodes.map((n) => (
          <rect
            key={n.id}
            x={n.x}
            y={n.y}
            width={n.width}
            height={n.height}
            rx={scale}
            fill={ink(n.color)}
            fillOpacity={n.type === 'group' ? 0.04 : 0.65}
            stroke={ink(n.color)}
            strokeWidth={scale * 0.8}
          />
        ))}
      </svg>
      <span className={s.mapMeta}>
        <span className={s.mapTitle} data-page-field={field + '.title'}>
          {title} <span aria-hidden="true">↗</span>
        </span>
        {note && <span className="muted" data-page-field={field + '.note'}>{lineBreaks(note)}</span>}
      </span>
    </Link>
  );
}
