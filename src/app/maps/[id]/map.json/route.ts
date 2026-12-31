import { mapList, readCanvas } from '../../read';
import { readConcepts } from '../../concepts';

export const dynamic = 'force-static';
export const generateStaticParams = () => mapList().map(({ id }) => ({ id }));

/** 글 속에 끼운 컨셉 맵(ConceptMaps.tsx)이 화면에 가까워졌을 때 받아 가는 지도. 지도 페이지와 같은 내용입니다. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = mapList().find((m) => m.id === id);
  if (!record) return new Response(null, { status: 404 });
  const canvas = readCanvas(id);
  const all = await readConcepts(record.series);
  const concepts = Object.fromEntries(Object.entries(all).filter(([card]) => canvas.nodes.some((n) => n.id === card)));
  const { title, series, book } = record;
  return Response.json({ id, title, series, book, canvas, concepts: Object.keys(concepts).length ? concepts : undefined });
}
