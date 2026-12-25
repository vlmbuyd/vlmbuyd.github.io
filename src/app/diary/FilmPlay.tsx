'use client';
/**
 * 우테코 일기의 영상을 한 화면에서 틀어 주는 창. 영상은 scripts/film 이 그리고, 소리는 scripts/sound/film.py 가 만듭니다.
 * - 자막은 영상에 굽지 않고 위에 얹습니다. 글은 page-copy.json 의 '/diary' '우테코 영상 N장 자막'(한 줄이 자막 하나), 나오는 때는 src/data/woowacourse-film.json 에 있습니다.
 * - 창의 이름(id)은 다른 책의 이야기와 같은 story 라서 주소 끝의 #story 로 바로 열립니다.
 * - 움직임 줄이기 설정이면 저절로 틀지 않고 첫 화면에서 기다립니다. 글을 고치는 중이거나 스크립트가 없으면 자막을 글로 펼쳐 놓습니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import FILM from '@/data/woowacourse-film.json';
import copy from '@/data/page-copy.json';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import s from './film.module.css';

const text: Record<string, string> = copy['/diary'];
const field = (n: number) => `우테코 영상 ${n}장 자막`;
const CHAPTERS = FILM.chapters.filter((c) => c.say.length).map((c, i) => ({ ...c, n: i + 1 }));
const SAY = CHAPTERS.flatMap((c) => text[field(c.n)].split('\n').map((line, i) => ({ line, from: c.say[i]?.[0] ?? Infinity, to: c.say[i]?.[1] ?? Infinity })));
const KEY = 'about-story-sound'; // 소리를 껐는지는 다른 이야기와 함께 기억합니다
const WHEN = 4.2; // 때를 알리는 글이 머무는 시간
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <path d={d} />
  </svg>
);
const Words = ({ line }: { line: string }) =>
  line.split(' ').map((w, i) => (
    <span key={i} style={vars({ '--i': i })}>
      {w}{' '}
    </span>
  ));

type Props = { cue: { leaving: string; take: string; back: string }; links: { label: string; href: string }[]; onNext: { now: () => void; then: () => void } };

export default function FilmPlay({ cue, links, onNext }: Props) {
  const leave = useRef(onNext);
  leave.current = onNext;
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const [opened, setOpened] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sound, setSound] = useState(true);
  const [say, setSay] = useState(-1);
  const [ch, setCh] = useState(-1); // 때를 보여 줄 장
  const [sec, setSec] = useState(0);

  /** 지금 때에 맞는 자막과 막대로 맞춥니다. */
  const sync = useCallback(() => {
    const v = video.current;
    if (!v) return;
    const t = v.currentTime;
    setSay(SAY.findIndex((q) => t >= q.from && t < q.to));
    setCh(CHAPTERS.findIndex((c) => c.when && t >= c.at + 1 && t < c.at + 1 + WHEN));
    setSec(Math.floor(t));
    if (bar.current) {
      bar.current.value = String(t);
      bar.current.style.setProperty('--at', `${(t / FILM.length) * 100}%`);
    }
  }, []);
  const seek = useCallback(
    (t: number) => {
      const v = video.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min(FILM.length - 0.1, t));
      setEnded(false);
      sync();
    },
    [sync],
  );
  const play = useCallback(() => void video.current?.play().catch(() => setPlaying(false)), []);
  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.ended) seek(0);
    if (v.paused) play();
    else v.pause();
  }, [play, seek]);
  const mute = useCallback(() => {
    const v = video.current!;
    v.muted = !v.muted;
    setSound(!v.muted);
    try {
      localStorage.setItem(KEY, v.muted ? 'off' : 'on');
    } catch {
      /* 저장소를 막아 둔 브라우저에서는 기억하지 않습니다 */
    }
    track('about_story_sound', { on: !v.muted });
  }, []);

  const open = useCallback(
    (how: string) => {
      const el = dialog.current;
      const v = video.current;
      if (!el || !v || el.open) return;
      try {
        v.muted = localStorage.getItem(KEY) === 'off';
      } catch {
        /* 위와 같습니다 */
      }
      setSound(!v.muted);
      el.showModal();
      el.focus();
      document.documentElement.dataset.story = document.documentElement.dataset.focus = '';
      setOpened(true);
      seek(0);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play();
      track('about_story_open', { story: 'woowacourse-film', how, page: 1 });
    },
    [play, seek],
  );
  const close = useCallback(
    (to: 'cover' | 'me') => {
      const el = dialog.current;
      const v = video.current;
      if (!el?.open || el.dataset.out || !v) return;
      track('about_story_close', { story: 'woowacourse-film', page: v.ended ? 'end' : Math.round(v.currentTime), to });
      el.dataset.out = '';
      v.pause();
      delete document.documentElement.dataset.focus;
      if (to === 'me') leave.current.now();
      setTimeout(
        () => {
          el.close();
          delete el.dataset.out;
          delete document.documentElement.dataset.story;
          setOpened(false);
          window.dispatchEvent(new CustomEvent(cue.back));
          if (to === 'me') leave.current.then();
        },
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420,
      );
    },
    [cue],
  );

  useEffect(() => {
    const byHash = () => {
      if (location.hash !== '#story') return;
      history.replaceState(history.state, '', location.pathname + location.search);
      open('link');
    };
    const take = () => open('cover');
    const hide = () => document.hidden && video.current?.pause();
    byHash();
    window.addEventListener('hashchange', byHash);
    window.addEventListener(cue.take, take);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('hashchange', byHash);
      window.removeEventListener(cue.take, take);
      document.removeEventListener('visibilitychange', hide);
      delete document.documentElement.dataset.story;
      delete document.documentElement.dataset.focus;
    };
  }, [open, cue]);

  // 트는 동안에는 화면이 바뀔 때마다 막대와 자막을 맞춥니다.
  useEffect(() => {
    if (!playing) return;
    let raf = requestAnimationFrame(function tick() {
      sync();
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing, sync]);

  useEffect(() => {
    if (!opened) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      const at = e.target as HTMLElement;
      if ((e.key === ' ' || e.key === 'Enter') && !at.closest?.('a, button')) (e.preventDefault(), toggle());
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') (e.preventDefault(), seek((video.current?.currentTime ?? 0) + (e.key === 'ArrowRight' ? 5 : -5)));
      if (e.key === 'm') mute();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [opened, toggle, seek, mute]);

  // 손을 대지 않는 동안에는 단추가 물러나 그림만 남습니다.
  useEffect(() => {
    const el = dialog.current;
    if (!el || !playing) return;
    let wait: ReturnType<typeof setTimeout>;
    const stir = () => {
      delete el.dataset.idle;
      clearTimeout(wait);
      wait = setTimeout(() => !el.querySelector('[data-tools] :is(:focus-visible, button:hover)') && (el.dataset.idle = ''), 2200);
    };
    stir();
    const kinds = ['pointermove', 'pointerdown', 'keydown', 'focusin'] as const;
    kinds.forEach((k) => el.addEventListener(k, stir, { passive: true }));
    return () => {
      clearTimeout(wait);
      delete el.dataset.idle;
      kinds.forEach((k) => el.removeEventListener(k, stir));
    };
  }, [playing]);

  const line = SAY[say]?.line;
  return (
    <dialog
      ref={dialog}
      id="story"
      className={s.film}
      aria-label="우아한테크코스 영상"
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault();
        close('cover');
      }}
    >
      <div className={s.screen}>
        <video
          ref={video}
          src="/diary/woowacourse.mp4"
          poster={opened ? '/diary/woowacourse-poster.webp' : undefined}
          preload="none"
          playsInline
          onClick={toggle}
          onPlay={() => (setPlaying(true), setEnded(false))}
          onPause={() => setPlaying(false)}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onEnded={() => (setEnded(true), track('about_story_page', { story: 'woowacourse-film', page: 'end', how: 'play' }))}
        />
        <p key={`w${ch}`} className={s.when} data-on={ch >= 0 || undefined}>
          {CHAPTERS[ch]?.when}
        </p>
        <p key={say} className={s.say} data-on={!!line || undefined} aria-live="polite">
          {line && <Words line={line} />}
        </p>
        {opened && !playing && !ended && (
          <button type="button" className={s.big} aria-label="영상 틀기" onClick={toggle}>
            <SketchFrame seed="film:play" radius={40} fill className={s.bigFrame} />
            <Icon d="M8 5q.500 9 0 18 8-4 15-9-7-5-15-9Z" />
          </button>
        )}
        {waiting && playing && <p className={s.wait}>영상을 불러오고 있습니다.</p>}
      </div>

      <section className={s.end} data-on={ended || undefined} inert={opened && !ended}>
        <h2 data-page-copy="/diary" data-page-field="우테코 영상 끝">
          {lineBreaks(text['우테코 영상 끝'])}
        </h2>
        {links.length > 0 && (
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        )}
        <p>
          <button type="button" onClick={() => close('me')}>
            <SketchFrame seed="film:me" radius={16} fill className={s.endFrame} />
            <span data-page-copy="/diary" data-page-field="우테코 영상 다음 단추">
              {text['우테코 영상 다음 단추']}
            </span>
          </button>
          <button type="button" onClick={toggle}>
            <Icon d="M23 14a9 9 0 1 1-3-7M21 2l-.500 6-6-.500" />
            처음부터 다시 보기
          </button>
        </p>
      </section>

      <div className={s.tools} data-tools="">
        <button type="button" aria-label={playing ? '영상 멈추기' : '영상 틀기'} onClick={toggle}>
          <Icon d={playing ? 'M9.500 5q.500 9 0 18M18.500 5q-.500 9 0 18' : 'M8 5q.500 9 0 18 8-4 15-9-7-5-15-9Z'} />
        </button>
        <span className={s.bar}>
          <input ref={bar} type="range" min={0} max={FILM.length} step={0.1} defaultValue={0} aria-label="영상 위치" aria-valuetext={clock(sec)} onChange={(e) => seek(+e.target.value)} />
          {CHAPTERS.map((c) => (
            <i key={c.n} style={vars({ '--at': `${(c.at / FILM.length) * 100}%` })} />
          ))}
        </span>
        <span className={s.time}>
          {clock(sec)} / {clock(FILM.length)}
        </span>
        <button type="button" aria-pressed={sound} aria-label={sound ? '소리 끄기' : '소리 켜기'} onClick={mute}>
          <Icon d={sound ? 'M10 21.500a3.500 3 0 1 1-1.500-2.500V6l13-2.500v14.500a3.500 3 0 1 1-1.500-2.500M8.500 10l13-2.500' : 'M10 21.500a3.500 3 0 1 1-1.500-2.500V6l13-2.500v14.500a3.500 3 0 1 1-1.500-2.500M4 4l20 20'} />
        </button>
      </div>
      <button type="button" className={s.close} data-tools="" aria-label="영상 닫기" onClick={() => close('cover')}>
        <Icon d="M6 6q8 7 16 16M22 5.500Q13 14 6 22.500" />
      </button>

      {/* 스크립트가 없거나 글을 고칠 때 보이는 자막 전체 */}
      <ol className={s.script}>
        {CHAPTERS.map((c) => (
          <li key={c.n}>
            <b>{c.when}</b>
            <p data-page-copy="/diary" data-page-field={field(c.n)}>
              {lineBreaks(text[field(c.n)])}
            </p>
          </li>
        ))}
      </ol>
    </dialog>
  );
}
