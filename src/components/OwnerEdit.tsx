'use client';

/**
 * 사이트 주인에게만 보이는 '고치기', '새 글' 버튼.
 * 이 브라우저에 블로그 편집기의 GitHub 토큰이 연결돼 있을 때만 나타나고, 방문자에게는 아무것도 그리지 않습니다.
 *
 * - edit  : 지금 보는 글의 저장소 경로. 누르면 편집기가 그 글을 저장소에서 새로 읽어 엽니다.
 * - write : 새 글의 머리말 미리 채우기. 서재의 시리즈에서 누르면 그 시리즈의 다음 회차로, 글 목록에서 누르면 그 분류로 시작합니다.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useOwner } from '@/app/maps/github';
import s from './OwnerEdit.module.css';

export type WritePreset = {
  category?: string;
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
  for (const k of ['category', 'series', 'seriesOrder', 'motif', 'color', 'slugPrefix'] as const) {
    const v = p[k];
    if (v !== undefined && v !== '') q.set(k, String(v));
  }
  if (from) q.set('from', from);
  return `/studio/write/?${q.toString()}`;
}

export default function OwnerEdit({ edit, write }: { edit?: string; write?: WritePreset }) {
  const owner = useOwner();
  const here = usePathname();
  if (owner.status !== 'owner' || (!edit && !write)) return null;
  const from = encodeURIComponent(here ?? '/');
  return (
    <nav className={s.bar} aria-label="편집" data-owner-edit>
      {edit && (
        <Link className={s.btn} href={`/studio/write/?open=${encodeURIComponent(edit)}&from=${from}`}>
          <Pencil /> 고치기
        </Link>
      )}
      {write && (
        <Link className={s.btn} href={writeHref(write, here ?? '/')}>
          <Plus /> {write.label ?? '새 글'}
        </Link>
      )}
    </nav>
  );
}

function Pencil() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 3.5l3 3L7 16H4v-3z M11.5 5.5l3 3" />
    </svg>
  );
}

function Plus() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}
