import { notFound } from 'next/navigation';
import { sharePreview } from '@/data/site';
import { mapList, readCanvas } from '../read';
import { readConcepts } from '../concepts';
import ConceptCanvas from '../ConceptCanvas';

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => mapList().map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const record = mapList().find((m) => m.id === id);
  return { title: record?.title, description: record?.note, ...sharePreview(record?.title) };
}

export default async function MapPage({ params }: Props) {
  const { id } = await params;
  const record = mapList().find((m) => m.id === id);
  if (!record) notFound();
  const canvas = readCanvas(id);
  const all = await readConcepts(record.series);
  // 이 지도에 있는 카드의 설명만 보냅니다.
  const mine = Object.entries(all).filter(([card]) => canvas.nodes.some((n) => n.id === card));
  return <ConceptCanvas key={id} canvas={canvas} concepts={mine.length ? Object.fromEntries(mine) : undefined} {...record} />;
}
