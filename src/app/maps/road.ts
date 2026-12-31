/**
 * 로드맵 지도(conceptMapDraft 의 road 배치)를 구역으로 나눕니다.
 *
 * 큰 개념(길목) 하나와 거기서 뻗은 가지가 한 구역입니다. 멀리서 보면 길목만 크게 보이고,
 * 한 구역으로 들어가면 그 가지만 또렷해집니다. 어느 구역인지는 카메라가 있는 자리로 정합니다.
 */
import type { Camera } from './atlas/atlas-renderer';
import type { Canvas } from './model';

type Node = Canvas['nodes'][number];
type View = { width: number; height: number };
type Box = { x: number; y: number; width: number; height: number };
/** near 는 길목과 바로 이어진 카드까지의 자리입니다. */
export type Region = { id: string; stop: Node; nodes: Node[]; box: Box; near: Box };
export type Road = {
  /** 길 위의 큰 개념들 */
  stops: Node[];
  /** 가지가 있는 길목. 들어가 볼 수 있는 구역입니다. */
  regions: Region[];
  /** 카드 id 로 구역 번호를 찾습니다. */
  at: Map<string, number>;
  /** 길목에서 몇 걸음 떨어진 카드인지 */
  depth: Map<string, number>;
  spine: Set<string>;
};

export const boxOf = (nodes: Node[]): Box => {
  const x = Math.min(...nodes.map((n) => n.x));
  const y = Math.min(...nodes.map((n) => n.y));
  return { x, y, width: Math.max(...nodes.map((n) => n.x + n.width)) - x, height: Math.max(...nodes.map((n) => n.y + n.height)) - y };
};
const mid = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const limit = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));

/** 첫 카드에서 화살표 없는 선으로 이어진 카드가 길목입니다. 화살표가 하나도 없으면 마인드맵이라 길이 아닙니다. */
export function readRoad({ nodes, edges }: Canvas): Road | undefined {
  const first = nodes.find((n) => n.type === 'text');
  if (!first || edges.every((e) => e.toEnd === 'none')) return;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const spine = new Set<string>();
  const stops = [first];
  for (const s of stops)
    for (const e of edges)
      if (e.toEnd === 'none' && e.fromNode === s.id && !stops.some((n) => n.id === e.toNode)) {
        spine.add(e.id);
        stops.push(byId.get(e.toNode)!);
      }
  if (stops.length < 3) return;
  const depth = new Map(stops.map((n) => [n.id, 0]));
  const at = new Map<string, number>();
  const regions: Region[] = [];
  for (const stop of stops) {
    const own = [stop];
    for (const n of own)
      for (const e of edges)
        if (e.toEnd !== 'none' && e.fromNode === n.id && !depth.has(e.toNode)) {
          depth.set(e.toNode, depth.get(n.id)! + 1);
          own.push(byId.get(e.toNode)!);
        }
    if (own.length < 2) continue;
    for (const n of own) at.set(n.id, regions.length);
    regions.push({ id: stop.id, stop, nodes: own, box: boxOf(own), near: boxOf(own.filter((n) => depth.get(n.id)! < 2)) });
  }
  return { stops, regions, at, depth, spine };
}

export const NARROW = 880;

/** 길 전체가 보이는 자리. 큰 개념만 맞춰 담습니다. 좁은 화면에서는 길의 처음 두세 개념부터 크게 보여 줍니다. */
export function roadCamera(view: View, { stops }: Road): Camera {
  const narrow = view.width <= NARROW;
  const box = boxOf(stops);
  // 멀리서는 길목을 키워 그리므로(stopScale) 그만큼 둘레를 더 비웁니다.
  const [side, top, bottom] = narrow ? [90, 90, 160] : [130, 90, 150];
  const whole = Math.min((view.width - side * 2) / box.width, (view.height - top - bottom) / box.height);
  const step = box.width / (stops.length - 1);
  const k = narrow ? Math.min((view.width - 60) / (step * 2), (view.height - top - bottom) / box.height) : whole;
  return { k, x: k > whole ? 130 - mid(stops[0]).x * k : view.width / 2 - mid(box).x * k, y: top + (view.height - top - bottom) / 2 - mid(box).y * k };
}

/** 글 속의 작은 칸에서 길 전체가 보이는 자리. 휴대폰처럼 좁은 칸에서는 처음 두세 개념부터 보여 줍니다. */
export function smallRoadCamera(view: View, { stops }: Road): Camera {
  const box = boxOf(stops);
  const narrow = view.width < 560;
  const [side, top, bottom] = [80, 52, 78];
  const tall = Math.max(80, view.height - top - bottom) / box.height;
  const k = Math.min(tall, narrow ? (view.width - 110) / ((box.width / (stops.length - 1)) * 2) : (view.width - side * 2) / box.width);
  return { k, x: narrow ? 76 - mid(stops[0]).x * k : view.width / 2 - mid(box).x * k, y: top + (view.height - top - bottom) / 2 - mid(box).y * k };
}

/** 한 구역이 화면에 차는 자리. 좁은 화면에서는 길목과 바로 이어진 카드가 잘리지 않는 자리입니다. */
export function regionCamera(view: View, { box, near }: Pick<Region, 'box' | 'near'>): Camera {
  const narrow = view.width <= NARROW;
  const [side, top, bottom] = narrow ? [20, 64, 96] : [72, 64, 108];
  const whole = Math.min((view.width - side * 2) / box.width, (view.height - top - bottom) / box.height);
  const k = limit(whole, narrow ? 0.66 : 0.6, 1.1);
  const x = box.width * k <= view.width - side ? view.width / 2 - mid(box).x * k : Math.min(side - box.x * k, view.width - side - (near.x + near.width) * k);
  return { k, x, y: top + (view.height - top - bottom) / 2 - mid(box).y * k };
}

/** 카메라가 들어가 있는 구역. 길 전체를 보고 있으면 없습니다. */
export function regionAt(view: View, camera: Camera, road: Road, home = roadCamera(view, road)): number | undefined {
  if (camera.k < Math.min(0.55, home.k * 1.4)) return;
  const p = { x: (view.width / 2 - camera.x) / camera.k, y: (view.height / 2 - camera.y) / camera.k };
  const far = ({ box, stop }: Region) => {
    const dx = Math.max(box.x - p.x, 0, p.x - box.x - box.width);
    const dy = Math.max(box.y - p.y, 0, p.y - box.y - box.height);
    return Math.hypot(dx, dy) * 1000 + Math.hypot(mid(stop).x - p.x, mid(stop).y - p.y);
  };
  const all = road.regions.map(far);
  return all.indexOf(Math.min(...all));
}

/** 멀리서도 길목의 글자가 읽히게 키우는 배율. 길목끼리 부딪히지 않을 만큼만 키웁니다. */
export function stopScale(k: number, { stops }: Road) {
  const room = stops.flatMap((a, i) =>
    stops.slice(i + 1).map((b) => Math.max(Math.abs(mid(a).x - mid(b).x) / ((a.width + b.width) / 2), Math.abs(mid(a).y - mid(b).y) / ((a.height + b.height) / 2))),
  );
  const far = limit(0.85 / k, 1, Math.max(1, Math.min(...room) * 0.86));
  // 구역으로 다가갈수록 원래 크기로 돌아가, 가지와 어울리는 크기가 됩니다.
  return 1 + (far - 1) * limit((0.6 - k) / 0.25, 0, 1);
}

/** 지금 구역만 또렷하게 하는 꾸밈. 뷰어의 카드와 선에는 id 만 있어서 id 로 고릅니다. */
export function roadStyle(id: string, canvas: Canvas, road: Road, active?: number) {
  const root = `[data-canvas="${id}"] [data-road]`;
  const pick = (attr: string, ids: string[]) => ids.map((i) => `${root} [${attr}="${i.replace(/["\\<]/g, '\\$&')}"]`).join(',');
  const rule = (attr: string, ids: string[], css: string) => (ids.length ? `${pick(attr, ids)}{${css}}` : '');
  const stops = new Set(road.stops.map((n) => n.id));
  const texts = canvas.nodes.filter((n) => n.type !== 'group');
  const inside = (n: string) => active !== undefined && road.at.get(n) === active;
  const branch = canvas.edges.filter((e) => !road.spine.has(e.id));
  const steps = [...new Set(road.depth.values())].filter(Boolean);
  return [
    rule('data-id', [...stops], 'scale:var(--stop-scale);z-index:2'),
    rule('data-edge', [...road.spine], '--road-line:max(3px, calc(3px / var(--atlas-k)))'),
    rule('data-id', texts.filter((n) => !stops.has(n.id) && !inside(n.id)).map((n) => n.id), `--fade:${active === undefined ? 0.6 : 0.1};--words:0`),
    rule('data-id', texts.filter((n) => stops.has(n.id) && active !== undefined && !inside(n.id)).map((n) => n.id), '--fade:0.4'),
    rule('data-edge', branch.filter((e) => !inside(e.fromNode)).map((e) => e.id), `--fade:${active === undefined ? 0.5 : 0.1}`),
    rule('data-edge', active === undefined ? [] : [...road.spine], '--fade:0.35'),
    rule('data-edge-label', branch.filter((e) => !inside(e.fromNode)).map((e) => e.id), '--fade:0'),
    // 구역에 들어가면 길목에서 가까운 카드부터 차례로 나타납니다.
    ...steps.map((d) => rule('data-id', texts.filter((n) => inside(n.id) && road.depth.get(n.id) === d).map((n) => n.id), `transition-delay:${d * 90}ms`)),
  ].join('\n');
}
