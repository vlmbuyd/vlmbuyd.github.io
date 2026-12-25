import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { applicationTitle, getApplication } from '@/lib/applications';
import { getApplications } from '@/lib/content';
import ApplicationPage from '../ApplicationPage';

export const dynamicParams = false;
export function generateStaticParams() {
  return getApplications()
    .filter((a) => a.id !== 'base')
    .map((a) => ({ company: a.id }));
}

type Props = { params: Promise<{ company: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const app = getApplication((await params).company);
  if (!app) return {};
  // 링크를 받은 사람만 보는 페이지입니다. 검색에 걸리지 않게 하고, 메뉴와 사이트맵에도 넣지 않습니다.
  return { title: applicationTitle(app), description: app.data.headline, robots: { index: false, follow: false } };
}

/** 회사별 지원 포트폴리오. content/applications/<회사>.md 를 더하면 페이지와 PDF 가 함께 생깁니다. */
export default async function CompanyPortfolio({ params }: Props) {
  const app = getApplication((await params).company);
  if (!app || app.id === 'base') notFound();
  return <ApplicationPage app={app} />;
}
