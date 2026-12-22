/**
 * 글 중간에 넣는 컨셉 맵.
 *
 * 마크다운에는 ```canvas 코드 블록으로 들어가고, 블록 안은 JSON Canvas(.canvas) 형식에 제목 하나를 더한 JSON 입니다.
 * 좌표 없이 카드와 연결만 적은 초안(conceptMapDraft.ts)도 받아서 그 자리에서 배치해 그립니다. AI 가 마크다운만 써도 지도가 됩니다.
 * 글 한 편이 지도까지 품고 있어서 임시 저장, 지난 판, 발행이 글과 함께 움직이고, 블록을 그대로 떼어 .canvas 파일로 써도 열립니다.
 * 카드 하나가 한 줄이 되도록 적어, 저장소에서 지도를 고친 차이가 카드 단위로 보입니다.
 *
 * 블로그 렌더러(markdown-shared.ts)와 글쓰기 편집기가 같은 함수로 읽고 그립니다. 서버와 브라우저 어디서나 돌아갑니다.
 */
import { z } from 'zod';
import { canvasSchema, ink } from '@/app/maps/model';
import { readDraftMap } from '@/lib/conceptMapDraft';

export const CANVAS_LANG = 'canvas';

const mapSchema = z.object({
  title: z.string().optional(),
  nodes: z.array(canvasSchema.shape.nodes.element),
  edges: canvasSchema.shape.edges,
});

export type ConceptMap = z.infer<typeof mapSchema>;
export type MapNode = ConceptMap['nodes'][number];
export type MapEdge = ConceptMap['edges'][number];

export type ReadResult = { ok: true; map: ConceptMap } | { ok: false; error: string };

/** 블록 안의 글을 읽습니다. 블로그가 그릴 수 없는 지도면 이유를 돌려줍니다. */
export function readConceptMap(source: string): ReadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(source);
  } catch {
    return { ok: false, error: 'JSON 형식이 아니에요. 괄호와 쉼표를 확인해 주세요.' };
  }
  const parsed = mapSchema.safeParse(raw);
  if (!parsed.success) {
    // AI 가 적은 좌표 없는 초안이면 그 자리에서 배치합니다. (src/lib/conceptMapDraft.ts)
    const draft = readDraftMap(raw);
    if (draft) return draft;
    return { ok: false, error: '카드나 연결의 모양이 JSON Canvas 형식과 달라요.' };
  }
  const map = parsed.data;
  const ids = new Set(map.nodes.map((n) => n.id));
  if (ids.size !== map.nodes.length) return { ok: false, error: '같은 id 를 쓰는 카드가 있어요.' };
  if (new Set(map.edges.map((e) => e.id)).size !== map.edges.length) return { ok: false, error: '같은 id 를 쓰는 연결이 있어요.' };
  if (map.edges.some((e) => !ids.has(e.fromNode) || !ids.has(e.toNode))) return { ok: false, error: '없는 카드에 이어진 연결이 있어요.' };
  return { ok: true, map };
}

const round = (n: number) => Math.round(n);

/** 지도를 블록 안에 넣을 글로 바꿉니다. 키 순서를 늘 같게 두어 커밋 차이를 작게 합니다. */
export function writeConceptMap(map: ConceptMap): string {
  const node = (n: MapNode) =>
    JSON.stringify({
      id: n.id,
      type: n.type,
      text: n.type === 'text' ? (n.text ?? '') : undefined,
      label: n.type === 'group' ? n.label || undefined : undefined,
      file: n.type === 'file' ? n.file : undefined,
      x: round(n.x),
      y: round(n.y),
      width: round(n.width),
      height: round(n.height),
      color: n.color || undefined,
    });
  const edge = (e: MapEdge) =>
    JSON.stringify({
      id: e.id,
      fromNode: e.fromNode,
      fromSide: e.fromSide,
      fromEnd: e.fromEnd === 'none' ? undefined : e.fromEnd,
      toNode: e.toNode,
      toSide: e.toSide,
      toEnd: e.toEnd === 'arrow' ? undefined : e.toEnd,
      label: e.label || undefined,
      color: e.color || undefined,
    });
  const list = (items: string[]) => (items.length ? `[\n${items.join(',\n')}\n]` : '[]');
  return `{"title":${JSON.stringify(map.title ?? '')},\n"nodes":${list(map.nodes.map(node))},\n"edges":${list(map.edges.map(edge))}}`;
}

/** 슬래시 메뉴로 새로 넣는 지도. 가운데 카드 하나에서 시작합니다. */
export function starterMap(id: string): string {
  return writeConceptMap({
    title: '',
    nodes: [{ id, type: 'text', text: '가운데 개념', x: -140, y: -40, width: 280, height: 80 }],
    edges: [],
  });
}

export const mapTitle = (map: ConceptMap) => map.title?.trim() || '컨셉 맵';

/** 지도 전체를 감싸는 상자. 지도 화면(ConceptCanvas)과 같은 여백을 둡니다. */
export function mapBounds(map: ConceptMap) {
  if (!map.nodes.length) return { x: 0, y: 0, width: 640, height: 360 };
  const x = Math.min(...map.nodes.map((n) => n.x)) - 60;
  const y = Math.min(...map.nodes.map((n) => n.y)) - 60;
  return { x, y, width: Math.max(...map.nodes.map((n) => n.x + n.width)) - x + 60, height: Math.max(...map.nodes.map((n) => n.y + n.height)) - y + 60 };
}

/** 글 속 지도 칸의 가로세로 비율. 너무 길거나 납작한 지도도 읽을 만한 칸에 담깁니다. */
export function mapRatio(map: ConceptMap) {
  const b = mapBounds(map);
  return Math.min(2.2, Math.max(1, b.width / b.height));
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 자바스크립트가 돌기 전에 보이는 밑그림. 카드 자리와 연결만 그립니다. 화면에 들어오면 실제 지도로 바뀝니다. */
function sketch(map: ConceptMap) {
  const b = mapBounds(map);
  const at = new Map(map.nodes.map((n) => [n.id, { x: n.x + n.width / 2, y: n.y + n.height / 2 }]));
  const w = Math.max(b.width / 400, 1.5);
  const lines = map.edges
    .map((e) => {
      const p = at.get(e.fromNode)!;
      const q = at.get(e.toNode)!;
      return `<line x1="${round(p.x)}" y1="${round(p.y)}" x2="${round(q.x)}" y2="${round(q.y)}" stroke="var(--text-3)" stroke-width="${w.toFixed(1)}"/>`;
    })
    .join('');
  const boxes = map.nodes
    .map(
      (n) =>
        `<rect x="${round(n.x)}" y="${round(n.y)}" width="${round(n.width)}" height="${round(n.height)}" rx="${round(w * 4)}" fill="${ink(n.color)}" fill-opacity="${n.type === 'group' ? 0.05 : 0.22}" stroke="${ink(n.color)}" stroke-width="${w.toFixed(1)}"/>`,
    )
    .join('');
  return `<svg class="concept-map-sketch" viewBox="${round(b.x)} ${round(b.y)} ${round(b.width)} ${round(b.height)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${lines}${boxes}</svg>`;
}

/**
 * 글 속 컨셉 맵의 HTML. 지도 데이터는 data-concept-map 에 실어 두고,
 * 브라우저의 ConceptMaps 가 그 자리에 실제 지도와 크게 보기 단추를 붙입니다.
 */
export function conceptMapHtml(source: string) {
  const read = readConceptMap(source);
  if (!read.ok) {
    return `<div class="concept-map-error" role="note"><strong>컨셉 맵을 읽지 못했어요</strong><p>${esc(read.error)}</p></div>\n`;
  }
  const { map } = read;
  const title = map.title?.trim();
  const body = map.nodes.length ? sketch(map) : '<p class="concept-map-empty">아직 비어 있는 컨셉 맵이에요</p>';
  return (
    `<figure class="concept-map" data-concept-map="${esc(JSON.stringify(map))}" style="--map-ratio:${mapRatio(map).toFixed(3)}">` +
    `<div class="concept-map-view">${body}</div>` +
    (title ? `<figcaption>${esc(title)}</figcaption>` : '') +
    `</figure>\n`
  );
}

/** HTML 에 실어 둔 지도를 다시 읽습니다. */
export function mapFromElement(el: HTMLElement): ConceptMap | undefined {
  const raw = el.dataset.conceptMap;
  if (!raw) return undefined;
  const read = readConceptMap(raw);
  return read.ok ? read.map : undefined;
}
