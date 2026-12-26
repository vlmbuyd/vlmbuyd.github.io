import type { CanvasData, CanvasEdge, NodeStyle } from './atlas/atlas-renderer';
import { toBoard } from './board';
import { canvasSchema, MAP_IMAGE, type Canvas } from './model';
import s from './map.module.css';

const paths = {
  pencil: 'M3 21l1.6-5.5L17.3 2.7Q19 1 21.5 4q1.3 1.4-.3 3L8.4 19.6z M5 15.3l3.7 3.8M15.4 4.7l4.1 4 M12 21q6-1 10 0',
  tick: 'M3 12l6 6L21 5',
};

export function Mark({ icon }: { icon: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" className={s.mark} width="20" height="20" viewBox="0 0 24 24">
      <path d={paths[icon]} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type Sync = { state: 'idle' | 'loading' | 'saving' | 'saved' | 'error'; message?: string };

type Node = Canvas['nodes'][number];

/** 검색과 목록에 쓰는 카드의 글. 마크다운 기호는 뺍니다. */
export function plain(n: Node) {
  return (n.type === 'group' ? (n.label ?? '') : (n.text ?? ''))
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/[\x60*#|]/g, '')
    .trim();
}

/** 블로그 지도를 atlas가 그리는 모양으로 바꿉니다. 흰색은 블로그에서 기본 잉크라 색이 없는 카드로 그립니다. */
export function toAtlas(c: Canvas): CanvasData {
  return {
    nodes: c.nodes.map((n) => {
      const color = n.color?.toLowerCase() === '#ffffff' ? undefined : n.color;
      if (n.type === 'group') return { id: n.id, type: 'group', x: n.x, y: n.y, width: n.width, height: n.height, label: n.label, color };
      if (n.type === 'file') return { id: n.id, type: 'file', x: n.x, y: n.y, width: n.width, height: n.height, file: n.file ?? '', color };
      return { id: n.id, type: 'text', x: n.x, y: n.y, width: n.width, height: n.height, text: n.text ?? '', color, ...(n.styleAttributes && { styleAttributes: n.styleAttributes as NodeStyle }), ...(n.ink && { ink: n.ink }) };
    }),
    edges: c.edges as CanvasEdge[],
  };
}

/** 저장소의 .canvas 글을 읽습니다. 블로그가 그릴 수 없는 파일이면 이유를 알려 줍니다. */
export function fromFile(text: string): Canvas {
  const raw: unknown = JSON.parse(text);
  toBoard(raw);
  return canvasSchema.parse(raw);
}

/** 편집기의 문서를 블로그 저장소 형식의 .canvas 글로 바꿉니다. 기존 파일과 같은 키 순서를 지켜 커밋 차이를 작게 합니다. */
export function toFile(doc: CanvasData): string {
  if (doc.nodes.some((n) => n.type !== 'text' && n.type !== 'group' && !(n.type === 'file' && MAP_IMAGE.test(n.file)))) {
    throw Error('블로그에는 글 카드, 도형, 펜 그림, 그룹, /map-media/ 아래 그림 카드만 올릴 수 있어요. 링크나 다른 파일 카드를 지운 뒤 저장해 주세요.');
  }
  if (!doc.nodes.length) throw Error('카드가 하나도 없어서 저장하지 않았어요.');
  const nodes = doc.nodes.map((n) => ({
    id: n.id,
    type: n.type,
    text: n.type === 'text' ? n.text : undefined,
    label: n.type === 'group' ? n.label || undefined : undefined,
    file: n.type === 'file' ? n.file : undefined,
    x: Math.round(n.x),
    y: Math.round(n.y),
    width: Math.round(n.width),
    height: Math.round(n.height),
    color: n.color || undefined,
    styleAttributes: n.styleAttributes,
    ink: n.type === 'text' ? n.ink : undefined,
  }));
  const edges = canvasSchema.shape.edges.parse(
    doc.edges.map((e) => ({
      id: e.id,
      fromNode: e.fromNode,
      fromSide: e.fromSide,
      fromEnd: e.fromEnd,
      toNode: e.toNode,
      toSide: e.toSide,
      toEnd: e.toEnd,
      label: e.label || undefined,
      color: e.color || undefined,
      styleAttributes: e.styleAttributes,
    }))
  );
  const canvas = { nodes, edges };
  // 중복 ID와 끊긴 연결, 스키마 오류는 블로그 빌드가 실패하기 전에 여기서 막습니다.
  toBoard(canvas);
  return JSON.stringify(canvas, null, 2) + '\n';
}
