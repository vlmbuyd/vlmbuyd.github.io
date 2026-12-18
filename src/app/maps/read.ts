import 'server-only';
import { readFileSync } from 'node:fs';
import { toBoard } from './board';
import { getSeries } from '@/lib/content';
import { canvasSchema, type Board, type Canvas } from './model';

export function mapList() {
  return getSeries().flatMap((s) => s.data.maps.map((m) => ({ ...m, series: s.id, book: s.data.title })));
}

export function readMap(id: string): Board {
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('맵 이름을 확인하세요.');
  return toBoard(JSON.parse(readFileSync(`content/maps/${id}.canvas`, 'utf8')));
}

/** 지도 화면이 쓰는 원본 그대로의 .canvas. 빌드할 때 형식과 연결을 확인합니다. */
export function readCanvas(id: string): Canvas {
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('맵 이름을 확인하세요.');
  const raw: unknown = JSON.parse(readFileSync(`content/maps/${id}.canvas`, 'utf8'));
  toBoard(raw);
  return canvasSchema.parse(raw);
}
