import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getApplication } from '@/lib/applications';
import ApplicationPage from './ApplicationPage';

export const metadata: Metadata = {
  title: '포트폴리오',
  description: '사용자가 멈추는 곳을 찾아 나아질 때까지 고쳐 온 프로덕트 엔지니어 김예안의 문제 해결 과정을 모았습니다.',
};

/** 회사를 정하지 않은 공통 포트폴리오. 내용은 content/applications/base.md 에서 고칩니다. */
export default function PortfolioPage() {
  const app = getApplication('base');
  if (!app) notFound();
  return <ApplicationPage app={app} />;
}
