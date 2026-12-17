import 'server-only';
import { readFileSync } from 'node:fs';
import { toBoard } from './board';
import { getSeries } from '@/lib/content';
import { type Board } from './model';

export function mapList() {
  return getSeries().flatMap((s) => s.data.maps.map((m) => ({ ...m, series: s.id, book: s.data.title })));
}

export function readMap(id: string): Board {
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('맵 이름을 확인하세요.');
  return toBoard(JSON.parse(readFileSync(`content/maps/${id}.canvas`, 'utf8')));
}
