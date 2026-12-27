'use client';

import { lineBreaks } from '@/components/Lines';
import { useRef, useState, type ReactNode } from 'react';
import { track } from '@/scripts/analytics';
import { leave } from '@/scripts/unfold';
import s from './Presentation.module.css';

const chapters = {
  functional: [
    '함수형 프로그래밍 맛보기',
    '목차',
    '함수형 프로그래밍이란?',
    '함수형 프로그래밍의 정의',
    '순수 함수',
    '부수 효과',
    '함수형 프로그래밍의 특징',
    '데이터, 계산, 액션',
    '식사 메뉴 예시',
    '먹고 싶은 메뉴 고르기',
    '데이터',
    '계산',
    '액션',
    '데이터와 계산, 액션의 차이',
    '부수 효과와 순수 함수',
    '액션에서 계산 분리하기',
    '계산으로 바꾸는 이유',
    '계산 함수 만들기',
    '암묵적 출력',
    '암묵적 입력',
    '부수 효과 분리하기',
    '코드로 확인하기',
    '실습',
    '액션 쪼개기와 계층형 설계',
    '계층형 설계의 목적',
    '계층형 설계의 이점',
    '외부 상태의 변경 방지',
    '생각해 볼 질문',
    '원정대 활동 돌아보기',
    '활동 목표와 구성원',
    '활동 일정 1',
    '활동 일정 2',
    '개념 공부',
    '공부한 내용 나누기',
    '코드에 적용하기',
    '페어 프로그래밍에서 나온 질문',
    '활동을 통해 얻은 것',
    '개인 회고',
    '발표 피드백',
    '마무리',
  ],
  demo: [
    '사용자는 어디서 떠났을까',
    '공개 11일째 지표',
    '사용자가 이탈한 세 구간',
    '녹음 버튼과 첫 사용 안내',
    '녹음을 시도하지 않은 이유',
    '녹음 시도율의 변화',
    '마이크 권한 안내',
    '녹음 시작 실패 원인',
    '녹음 시작률 검증',
    '짧은 시험 녹음',
    '재녹음 목표',
    '첫날 문서 생성률의 변화',
    '다시 사용하는 사람의 비율',
    '리텐션 목표',
    '회의 전체 요약',
    '녹음별 문서 탭',
    '문서 열람률의 변화',
    '문서 생성 실패 시 복구',
    '탐색 기능 사용률',
    '마무리',
  ],
};

/** field 는 편집기가 고칠 머리말 자리입니다. 다른 페이지에서 빌려 보여 줄 때는 비워 둡니다. */
type Props = {
  deck: keyof typeof chapters;
  title: string;
  note?: string;
  field?: string;
  /** 제목 위에 두는 사진. 누르면 슬라이드가 열립니다. */
  cover?: { src: string; alt: string; width?: number; height?: number };
  kind?: string;
  children?: ReactNode;
};
type Mode = 'slides' | 'video';

export default function Presentation({ deck, title, note, field, cover, kind, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const position = useRef(0);
  const [mode, setMode] = useState<Mode>();
  const [index, setIndex] = useState(0);
  const [large, setLarge] = useState(false);
  const [full, setFull] = useState(false);
  const pages = chapters[deck];
  const video = deck === 'functional';
  const base = '/talks/' + deck;

  function open(next: Mode) {
    setMode(next);
    setLarge(false);
    if (!dialog.current?.open) dialog.current?.showModal();
    track('viewer_open', { title, page: location.pathname, format: next });
  }

  function close() {
    dialog.current?.querySelector('video')?.pause();
    leave(dialog.current, () => {
      dialog.current?.close();
      setMode(undefined);
      setFull(false);
    });
  }

  function go(to: number) {
    if (to < 0 || to >= pages.length) return;
    setIndex(to);
    setLarge(false);
  }

  return (
    <>
      {cover && (
        <button type="button" className={s.cover} aria-label={`${title} 슬라이드 보기`} aria-haspopup="dialog" onClick={() => open('slides')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...cover} loading="lazy" decoding="async" />
          <span className="hand">눌러서 슬라이드 보기</span>
        </button>
      )}
      {kind && <span className="r-meta">{kind}</span>}
      <button className="r-title" data-page-field={field && field + '.title'} type="button" aria-haspopup="dialog" onClick={() => open('slides')}>
        {title}
      </button>
      {note && <p className="r-note" data-page-field={field && field + '.note'}>{lineBreaks(note)}</p>}
      <div className="r-actions">
        <button className={s.link} aria-haspopup="dialog" type="button" onClick={() => open('slides')}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 4L21 3 21 17 3 18ZM12 18v4M7 22h10M7 9h10M7 13h6" />
          </svg>
          슬라이드 {pages.length}장
        </button>
        {video && (
          <button className={s.link} aria-haspopup="dialog" type="button" onClick={() => open('video')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 3 20 12 6 21Z" />
            </svg>
            발표 영상 <span>41:13</span>
          </button>
        )}
        {children}
      </div>
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-label={title}
        data-full={full || undefined}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onKeyDown={(e) => {
          if (mode !== 'slides' || e.target instanceof HTMLSelectElement || e.metaKey || e.ctrlKey || e.altKey) return;
          const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: pages.length - 1 }[e.key];
          if (next !== undefined) {
            e.preventDefault();
            go(next);
          }
        }}
      >
        <div className={s.inner}>
          <div className={s.top}>
            <strong>{title}</strong>
            {video && (
              <button type="button" onClick={() => open(mode === 'video' ? 'slides' : 'video')}>
                {mode === 'video' ? '슬라이드' : '발표 영상'}
              </button>
            )}
            <button type="button" className={s.expand} aria-label={full ? '창으로 보기' : '전체 화면'} onClick={() => setFull(!full)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={full ? 'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3' : 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'} />
              </svg>
            </button>
            <button type="button" aria-label="발표 닫기" onClick={close}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 4L20 20M20 4L4 20" />
              </svg>
            </button>
          </div>
          {mode === 'video' && (
            <video
              onTimeUpdate={(e) => { position.current = e.currentTarget.ended ? 0 : e.currentTarget.currentTime; }}
              onLoadedMetadata={(e) => { if (position.current) e.currentTarget.currentTime = position.current; }}
              className={s.video}
              controls
              playsInline
              preload="metadata"
              poster={base + '/1.webp'}
              src={base + '.mp4'}
              aria-label={title + ' 전체 발표 영상'}
            />
          )}
          {mode === 'slides' && (
            <>
              <div
                className={s.stage}
                data-zoom={large || undefined}
                key={index}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
                }}
                onTouchEnd={(e) => {
                  const initial = start.current;
                  start.current = null;
                  if (!initial || large || e.touches.length) return;
                  const delta = e.changedTouches[0].clientX - initial.x;
                  if (Math.abs(delta) > Math.max(40, Math.abs(e.changedTouches[0].clientY - initial.y))) go(index + (delta < 0 ? 1 : -1));
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={base + '/' + (index + 1) + '.webp'} alt={pages[index]} draggable="false" />
              </div>
              <div className={s.bottom}>
                <button type="button" aria-label="이전 슬라이드" disabled={!index} onClick={() => go(index - 1)}>
                  ←
                </button>
                <select aria-label="슬라이드 선택" value={index} onChange={(e) => go(Number(e.target.value))}>
                  {pages.map((chapter, i) => (
                    <option key={i} value={i}>
                      {i + 1}. {chapter}
                    </option>
                  ))}
                </select>
                <span aria-live="polite" aria-atomic="true">
                  {index + 1} / {pages.length}
                </span>
                <button type="button" aria-label="다음 슬라이드" disabled={index === pages.length - 1} onClick={() => go(index + 1)}>
                  →
                </button>
                <button type="button" aria-pressed={large} onClick={() => setLarge(!large)}>
                  {large ? '맞춤' : '확대'}
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
