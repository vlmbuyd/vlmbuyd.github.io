import { notFound } from 'next/navigation';
import { mapList, readCanvas } from '../read';
import ConceptCanvas from '../ConceptCanvas';

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => mapList().map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const record = mapList().find((m) => m.id === id);
  return { title: record?.title, description: record?.note };
}

export default async function MapPage({ params }: Props) {
  const { id } = await params;
  const record = mapList().find((m) => m.id === id);
  if (!record) notFound();
  return <ConceptCanvas key={id} canvas={readCanvas(id)} {...record} />;
}
