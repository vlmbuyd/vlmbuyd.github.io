'use client';

import { createContext, useContext, useLayoutEffect } from 'react';

export type WritePreset = {
  category?: string;
  reviewKind?: 'screen' | 'book';
  series?: string;
  seriesOrder?: number;
  motif?: string;
  color?: string;
  /** 시리즈 글 파일 이름 앞머리 (예: ts-39-) */
  slugPrefix?: string;
  label?: string;
};

export function writeHref(p: WritePreset, from?: string) {
  const q = new URLSearchParams({ new: '' });
  for (const k of ['category', 'reviewKind', 'series', 'seriesOrder', 'motif', 'color', 'slugPrefix'] as const) {
    const v = p[k];
    if (v !== undefined && v !== '') q.set(k, String(v));
  }
  if (from) q.set('from', from);
  return `/studio/write/?${q.toString()}`;
}

export type PageActions = { edit?: string; write?: WritePreset; from?: string };
export const OwnerActions = createContext<((actions: PageActions | null) => void) | null>(null);

/** 페이지에서는 현재 글의 경로와 다음 글의 설정만 알려 주고, 버튼은 QuickNote에 모읍니다. */
export default function OwnerEdit({ edit, write, from }: PageActions) {
  const register = useContext(OwnerActions);
  useLayoutEffect(() => {
    if (!register) return;
    register({ edit, write, from });
    return () => register(null);
  }, [register, edit, write, from]);
  return null;
}
