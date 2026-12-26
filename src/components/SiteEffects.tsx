'use client';
/**
 * 페이지가 바뀔 때마다 공통 움직임(등장, 튕기는 줄, 읽기 끝 기록, 그림 불러오기)을 다시 붙입니다.
 * 화면에 무언가를 그리지는 않습니다.
 */
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { bootPage } from '@/scripts/site';
import { initAnalytics, watchReadEnd } from '@/scripts/analytics';
import { watchImages } from '@/scripts/images';
import { watchDetails } from '@/scripts/unfold';
import { attachPhotoReader } from '@/scripts/photoReader';

export default function SiteEffects() {
  const pathname = usePathname();
  useEffect(() => {
    initAnalytics();
    watchImages();
    return watchDetails();
  }, []);
  useEffect(() => {
    bootPage();
    return watchReadEnd();
  }, [pathname]);
  useEffect(() => {
    if (pathname.startsWith('/studio/')) return;
    const stop = Array.from(document.querySelectorAll<HTMLElement>('#main .prose, #main [data-diary-photo]'), attachPhotoReader);
    return () => stop.forEach(fn => fn());
  }, [pathname]);
  return null;
}
