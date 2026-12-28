'use client';
/**
 * 컷이 하나씩 나타나고 글이 따라 나오는 짧은 이야기를 한 화면에서 틀어 줍니다. 소개 페이지(Story.tsx)와 시기별 일기 책(diary/DiaryStory.tsx)이 함께 씁니다.
 * - 가만히 두면 저절로 이어지고, 누르면 바로 다음으로 갑니다. 몇몇 칸은 직접 만질 수 있습니다. 만지지 않아도 조금 기다렸다가 이어집니다.
 * - 이야기 하나는 Tale 입니다. 짜임과 시간, 글, 칸 속 그림을 받고, 그리는 붓은 toon/engine.ts, 음악은 toon/music.ts 에 있습니다.
 * - 주소 끝이 #이름-3 이면 셋째 장부터 시작합니다.
 * - 움직임 줄이기 설정이거나 WebGL 이 없으면 멈춘 그림으로 넘겨 봅니다. 스크립트가 없거나 글을 고치는 중이면 모든 장을 차례로 펼쳐 놓습니다.
 */
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import copy from '@/data/page-copy.json';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import type { Stage } from './toon/engine';
import { Music, type Song } from './toon/music';
import type { Cut, Page } from './toon/pages';
import type { Spec } from './toon/set';
import s from './story.module.css';

type What = '때' | '제목' | '이야기';
export type Tale = {
  /** 창의 이름이자 주소 끝에 붙는 말 */
  id: string;
  label: string;
  pages: Page[];
  chapters: number;
  /** 글과, 글을 고칠 때 찾아갈 페이지. 장의 글은 '앞말 + N장 제목' 으로 찾습니다. */
  text: Record<string, string>;
  copy?: string;
  before: string;
  /** 깔리는 곡. 적지 않으면 소개 페이지의 왈츠입니다. */
  song?: Song;
  /** 칸 속 그림. 이야기를 열 때 받습니다. */
  panels: () => Promise<Record<string, Spec>>;
  /** 혼자 이어지더라도 끝맺음까지 보여 줄 칸과, 그때까지 기다리는 시간 */
  wait?: Record<string, number>;
  /** 여는 단추가 보내는 신호(leaving 은 미리 받을 때, take 는 시작할 때)와, 닫고 돌아왔다고 알리는 신호 */
  cue: { leaving: string; take: string; back: string };
};

const HEAD = 1.15;
const read = (line: string) => 0.55 + line.length * 0.055;
const PATIENCE = 7; // 만질 수 있는 칸에서 기다리는 시간
const GAP = 1.05;

/** 이야기의 글과 화면이 놓이는 자리를 미리 셈해 둡니다. */
const plan = (tale: Tale) => {
  const PAGES = tale.pages;
  const field = (ch: number, what: What) => `${tale.before}${ch}장 ${what}`;
  /** 한 장의 이야기를 줄로 나눕니다. gap 은 앞에 빈 줄이 있던 줄입니다. */
  const LINES = Array.from({ length: tale.chapters }, (_, i) => {
    const out: { text: string; gap: boolean }[] = [];
    let gap = false;
    for (const line of tale.text[field(i + 1, '이야기')].split('\n')) {
      if (line.trim()) out.push({ text: line, gap: gap && out.length > 0 });
      gap = !line.trim();
    }
    return out;
  });
  const linesOf = (ch: number, cut: Cut) => (cut.say ? LINES[ch - 1].slice(...cut.say) : []);
  /** 줄이 나타나는 때(초). 앞줄을 읽을 만큼 기다렸다가 나옵니다. */
  const whenOf = (ch: number, cut: Cut, head: boolean) => {
    let t = head ? 1.8 : HEAD;
    return linesOf(ch, cut).map((l) => {
      const at = t;
      t += read(l.text) + (l.gap ? 0.35 : 0);
      return at;
    });
  };
  /** 화면들이 놓인 자리. 오른쪽으로 가다가 장이 바뀌면 아래로 내려갑니다. */
  const PLACE = [...PAGES, { from: 'below' as const }].reduce<{ x: number; y: number }[]>((all, p, i) => {
    const was = all.at(-1);
    if (!i || !was) return [{ x: 0, y: 0 }];
    return [...all, p.from === 'below' ? { x: was.x, y: was.y + 1 } : { x: was.x + 1, y: was.y }];
  }, []);
  const FIRST = Array.from({ length: tale.chapters }, (_, i) => PAGES.findIndex((p) => p.ch === i + 1));
  return { PAGES, END: PAGES.length, WAIT: tale.wait ?? {}, FIRST, PLACE, field, linesOf, whenOf };
};
const plans = new WeakMap<Tale, ReturnType<typeof plan>>();
const planOf = (tale: Tale) => {
  const had = plans.get(tale) ?? plan(tale);
  plans.set(tale, had);
  return had;
};

const rect = ({ l, p }: Cut['at']): CSSProperties =>
  vars(Object.fromEntries([...l.map((v, i) => [`--l${'xywh'[i]}`, `${v}%`]), ...p.map((v, i) => [`--p${'xywh'[i]}`, `${v}%`])]));

/** 낱말마다 순서를 매겨 하나씩 스며들게 합니다. */
function Words({ line, from = 0 }: { line: string; from?: number }) {
  let i = from;
  return line.split('\n').map((l, k) => (
    <Fragment key={k}>
      {k > 0 && <br />}
      {l.split(' ').map((w, j) => (
        <Fragment key={j}>
          {j > 0 && ' '}
          <span className={s.w} style={vars({ '--i': i++ })}>
            {w}
          </span>
        </Fragment>
      ))}
    </Fragment>
  ));
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <path d={d} />
  </svg>
);
const STAR = 'M20 3C22 9 23.500 13 25 15.500C28 16 33 16 37 16.500C33 20 29.500 22.500 27.500 25C28.500 29 30 33 31 37C27 35 23 32 20 30C17 32 13 35 9.500 36.500C10.500 32 12 28.500 12.500 25C10 22.500 6.500 19.500 3 16.500C7.500 16 12 16 15 15.500C16.500 12.500 18 8 20 3Z';

type At = { page: number; cut: number; lines: number };

type Props = {
  tale: Tale;
  /** 마지막 화면의 글(copy 의 이름)과, 이어서 볼 곳 */
  end: { title: string; next: string; links: { label: string; href: string }[] };
  /** 마지막 화면의 단추를 눌러 이야기를 떠날 때. now 는 화면이 올라가기 시작할 때, then 은 다 올라간 뒤입니다. */
  onNext: { now: () => void; then: () => void };
};

export default function StoryPlay({ tale, end, onNext }: Props) {
  const { PAGES, END, WAIT, FIRST, PLACE, field, linesOf, whenOf } = planOf(tale);
  const { text } = tale;
  /** 글을 그 자리에서 고칠 수 있게 어디의 글인지 적어 둡니다. */
  const name = (f: string) => ({ 'data-page-field': f, 'data-page-copy': tale.copy });
  const leave = useRef(onNext);
  leave.current = onNext;
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const music = useRef<Music | null>(null);
  const clock = useRef({ t: 0, touched: -1 });
  const [at, setAt] = useState<At | null>(null);
  const now = useRef<At | null>(null);
  const begun = useRef<Cut | null>(null); // 이미 시작시킨 칸. 그림 도구가 늦게 준비되면 이 칸부터 그립니다
  const [auto, setAuto] = useState(true);
  const [calm, setCalm] = useState(false);
  const [sound, setSound] = useState(true);
  const [told, setTold] = useState(false); // 음악이 나온다고 알리는 말

  const put = useCallback((next: At | null) => {
    now.current = next;
    setAt(next);
  }, []);

  /** 그 화면의 그 칸부터 보여 줍니다. */
  const enter = useCallback(
    (page: number, cut = 0) => {
      const was = now.current;
      clock.current = { t: 0, touched: -1 };
      begun.current = null;
      const p = PAGES[page];
      if (was && was.page !== page && PAGES[was.page]) {
        const old = PAGES[was.page].cuts.map((c) => c.name);
        setTimeout(() => now.current?.page !== was.page && old.forEach((n) => stage.current?.off(n)), 1500); // 화면이 다 지나간 뒤에 멈춥니다
      }
      if (p) {
        const c = p.cuts[cut];
        const from = was?.page === page ? 0 : was ? 330 : 250;
        setTimeout(() => {
          const q = now.current;
          if (q?.page !== page || q.cut < cut) return;
          begun.current = c;
          stage.current?.on(c.name, c.secs);
        }, from + (p.head && !cut ? 350 : 0));
        music.current?.play(c.mood);
        PAGES.slice(page, page + 3).forEach((q) => stage.current?.warm(...q.cuts.map((v) => v.name)));
        PAGES.slice(page, page + 2).forEach((q) => q.cuts.forEach((v) => music.current?.warm(v.mood)));
        if (was?.page !== page && FIRST.includes(page)) track('about_story_page', { story: tale.id, page: p.ch, how: 'play' });
      } else {
        music.current?.play({ strings: 0.8 });
        track('about_story_page', { story: tale.id, page: 'end', how: 'play' });
      }
      // 멀리 건너뛸 때는 종이를 훑고 지나가지 않고 그 자리에서 바뀝니다.
      const el = sheet.current;
      if (el && was && Math.abs(was.page - page) > 1) {
        el.style.transition = 'none';
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out' });
        setTimeout(() => (el.style.transition = ''), 60);
      }
      put({ page, cut, lines: calm ? 99 : 0 });
    },
    [calm, put, tale, FIRST, PAGES],
  );

  const next = useCallback(
    (how: 'tap' | 'auto' | 'key') => {
      const a = now.current;
      if (!a || a.page >= END) return;
      const p = PAGES[a.page];
      const c = p.cuts[a.cut];
      const times = whenOf(p.ch, c, !!p.head && !a.cut);
      // 글이 아직 나오는 중이면 먼저 글을 다 보여 줍니다.
      if (how !== 'auto' && a.lines < times.length) {
        clock.current.t = Math.max(clock.current.t, times.at(-1)! + 0.01);
        return put({ ...a, lines: times.length });
      }
      if (how !== 'auto') music.current?.pluck();
      if (a.cut + 1 < p.cuts.length) enter(a.page, a.cut + 1);
      else enter(a.page + 1);
    },
    [enter, put, PAGES, END, whenOf],
  );
  const back = useCallback(() => {
    const a = now.current;
    if (!a) return;
    music.current?.pluck();
    enter(Math.max(0, a.cut ? a.page : a.page - 1));
  }, [enter]);

  // ── 열고 닫기 ──
  const open = useCallback(
    (ch: number, how: string) => {
      const el = dialog.current;
      if (!el || el.open) return;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      setCalm(still);
      setAuto(!still);
      el.showModal();
      el.focus();
      document.documentElement.dataset.story = document.documentElement.dataset.focus = '';
      music.current ??= new Music(tale.song);
      setSound(music.current.on);
      setTold(music.current.on);
      setTimeout(() => setTold(false), 5600);
      void music.current.start();
      stage.current?.hold(false);
      now.current = null;
      enter(FIRST[ch - 1] ?? 0);
      track('about_story_open', { story: tale.id, how, page: ch });
    },
    [enter, tale, FIRST],
  );
  const close = useCallback(
    (to: 'cover' | 'me') => {
      const el = dialog.current;
      if (!el?.open || el.dataset.out) return;
      const last = now.current;
      track('about_story_close', { story: tale.id, page: PAGES[last?.page ?? 0]?.ch ?? 'end', to });
      el.dataset.out = to;
      music.current?.stop();
      music.current = null;
      delete document.documentElement.dataset.focus;
      if (to === 'me') leave.current.now();
      const gone = () => {
        el.close();
        delete el.dataset.out;
        delete document.documentElement.dataset.story;
        PAGES.forEach((p) => p.cuts.forEach((c) => stage.current?.off(c.name)));
        put(null);
        window.dispatchEvent(new CustomEvent(tale.cue.back));
        if (to === 'me') leave.current.then();
      };
      const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : to === 'me' ? 1050 : 420;
      setTimeout(gone, ms);
    },
    [put, tale, PAGES],
  );

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    let gone = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** 표지에서 가방을 싸는 동안 미리 받아 둡니다. */
    const prepare = () => {
      if (stage.current || still) return;
      Promise.all([import('./toon/engine'), tale.panels()])
        .then(async ([{ mount }, panels]) => {
          if (gone || stage.current) return;
          // 문지르는 동안에는 손끝을 따라 음이 하나씩 이어집니다.
          let [rubbed, rang] = [0, 0];
          const made = mount(el, panels, (_, far) => {
            clock.current.touched = clock.current.t;
            rubbed += far;
            if (!far || rubbed < 90 || performance.now() - rang < 130) return;
            [rubbed, rang] = [0, performance.now()];
            music.current?.pluck(0.4);
          });
          stage.current = made;
          PAGES.slice(0, 3).forEach((q) => made.warm(...q.cuts.map((v) => v.name)));
          // 칸을 시작시키는 곳은 enter 하나입니다. 여기서 또 부르면 그리던 그림이 지워지고 처음부터 다시 그려집니다.
          if (now.current && begun.current) made.on(begun.current.name, begun.current.secs);
          await made.ready();
        })
        .catch(() => {});
    };
    const leaving = () => {
      prepare();
      music.current ??= new Music(tale.song);
      void music.current.start(); // 누른 순간에 열어야 소리가 납니다
    };
    const take = () => open(1, 'cover');
    const byHash = () => {
      const ch = new RegExp(`^#${tale.id}(?:-(\\d))?$`).exec(location.hash);
      if (!ch || Number(ch[1] ?? 1) > tale.chapters) return;
      history.replaceState(history.state, '', location.pathname + location.search);
      prepare();
      open(Number(ch[1] ?? 1), ch[1] ? 'chapter' : 'link');
    };
    if (el.open) prepare(); // 개발 모드에서는 이 효과가 두 번 돕니다
    byHash();
    window.addEventListener('hashchange', byHash);
    window.addEventListener(tale.cue.leaving, leaving);
    window.addEventListener(tale.cue.take, take);
    const wake = () => (document.hidden ? music.current?.rest() : music.current?.wake());
    const touch = () => music.current?.wake();
    document.addEventListener('visibilitychange', wake);
    el.addEventListener('pointerdown', touch);
    return () => {
      gone = true;
      stage.current?.stop();
      stage.current = null;
      music.current?.stop();
      music.current = null;
      delete document.documentElement.dataset.story;
      delete document.documentElement.dataset.focus;
      window.removeEventListener('hashchange', byHash);
      window.removeEventListener(tale.cue.leaving, leaving);
      window.removeEventListener(tale.cue.take, take);
      document.removeEventListener('visibilitychange', wake);
      el.removeEventListener('pointerdown', touch);
    };
  }, [open, tale, PAGES]);

  // ── 시간 ──
  const running = !!at && auto && !calm;
  useEffect(() => {
    stage.current?.hold(!!at && !auto && !calm);
    if (!running) return;
    let raf = 0;
    let last = 0;
    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min((ms - last) / 1000, 0.1) : 0;
      last = ms;
      const a = now.current;
      const p = a && PAGES[a.page];
      if (!a || !p) return;
      const k = clock.current;
      k.t += dt;
      const c = p.cuts[a.cut];
      music.current?.level(stage.current?.air(c.name) ?? 1);
      const times = whenOf(p.ch, c, !!p.head && !a.cut);
      const lines = times.filter((t) => t <= k.t).length;
      if (lines !== a.lines && lines > a.lines) return put({ ...a, lines });
      const said = times.length ? times.at(-1)! + read(linesOf(p.ch, c).at(-1)!.text) + 1.2 : 0;
      let until = Math.max(c.stay ?? c.secs * 0.86, said);
      if (c.touch) {
        const st = stage.current;
        if (k.touched >= 0) until = Math.max(said, k.touched + (st?.done(c.name) ? 2.3 : c.rest ?? 3.6));
        else until = Math.max(until, said + 0.8, PATIENCE);
        if (WAIT[c.name] && !st?.done(c.name)) until = Math.max(until, WAIT[c.name]);
      }
      if (k.t > until) next('auto');
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, at, auto, calm, next, put, PAGES, WAIT, linesOf, whenOf]);

  useEffect(() => {
    if (!at) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      const on = (e.target as HTMLElement).closest?.('a, button');
      if (e.key === 'ArrowRight' || ((e.key === ' ' || e.key === 'Enter') && !on)) {
        e.preventDefault();
        next('key');
      }
      if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [at, next, back]);

  // 손을 대지 않는 동안에는 단추도 물러나 그림만 남습니다.
  const playing = !!at && at.page < END && auto && !calm;
  useEffect(() => {
    const el = dialog.current;
    if (!el || !playing) return;
    let wait: ReturnType<typeof setTimeout>;
    const stir = () => {
      delete el.dataset.idle;
      clearTimeout(wait);
      wait = setTimeout(() => {
        if (!el.querySelector('nav :focus-visible, nav button:hover, [data-tools] :is(:focus-visible, button:hover)')) el.dataset.idle = '';
      }, 2600);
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

  const swipe = useRef<number | null>(null);
  const page = at?.page ?? 0;
  const ch = PAGES[page]?.ch ?? tale.chapters + 1;
  const { x, y } = PLACE[page];
  const cut = PAGES[page]?.cuts[at?.cut ?? 0];
  const ready = !!at && !!cut && at.lines >= linesOf(ch, cut).length; // 글이 다 나와 넘겨도 좋을 때

  return (
    <dialog
      ref={dialog}
      id={tale.id}
      className={s.play}
      aria-label={tale.label}
      tabIndex={-1}
      data-dark={PAGES[page]?.dark || undefined}
      data-calm={calm || undefined}
      data-still={(!auto && !calm) || undefined}
      onCancel={(e) => {
        e.preventDefault();
        close('cover');
      }}
    >
      <div
        className={s.stage}
        onPointerDown={(e) => {
          swipe.current = e.pointerType === 'mouse' || (e.target as HTMLElement).dataset.touch ? null : e.clientX;
        }}
        onPointerUp={(e) => {
          // 손가락으로 민 것은 누르기(click)로 이어지지 않으므로 떼는 순간에 넘깁니다.
          const from = swipe.current;
          swipe.current = null;
          if (from === null || Math.abs(e.clientX - from) < 48) return;
          if (e.clientX > from) back();
          else next('tap');
        }}
        onClick={(e) => {
          const el = e.target as HTMLElement;
          if (el.closest('a, button:not([data-touch])')) return;
          if (!auto && !calm) setAuto(true);
          if (el.dataset.touch) {
            music.current?.pluck();
            track('about_panel_touch', { what: el.dataset.touch });
            // 만질 것이 없을 때 누르면 다음으로 갑니다.
            if (!calm && el.dataset.touch === PAGES[page]?.cuts[at?.cut ?? 0].name) return;
          }
          next('tap');
        }}
      >
        <div ref={sheet} className={s.sheet} style={vars({ '--x': -x * GAP, '--y': -y * GAP })}>
          {PAGES.map((p, i) => {
            const here = at?.page === i;
            // 글 없는 컷이 뒤이어 나와도, 앞 컷의 글은 그대로 남아 있습니다.
            const spoken = here ? p.cuts.findLastIndex((c, j) => j <= at.cut && c.text) : -1;
            return (
              <section
                key={p.cuts[0].name}
                className={s.page}
                style={vars({ '--x': PLACE[i].x * GAP, '--y': PLACE[i].y * GAP })}
                data-near={at && Math.abs(at.page - i) < 2 ? '' : undefined}
                data-here={here || undefined}
                data-dark={p.dark}
                aria-label={`${p.ch}번째 이야기`}
                inert={at ? !here : undefined}
              >
                <div className={s.inner}>
                  {p.cuts.map((c, j) => {
                    const on = here && at.cut >= j;
                    return (
                      <figure key={c.name} className={s.cut} style={rect(c.at)} data-on={on || undefined} data-full={c.full && ''}>
                        <div className={s.box} data-panel={c.name} data-shift={c.full}>
                          <picture>
                            <source media="(max-aspect-ratio: 1/1)" srcSet={`/about/toon/still-${c.name}-s.webp`} />
                            <img src={`/about/toon/still-${c.name}.webp`} data-img="done" alt={c.alt} loading="lazy" decoding="async" />
                          </picture>
                          <canvas className={s.film} role="img" aria-label={c.alt} />
                          {/* 만질 자리의 표시와 같은 순간에 그 바로 곁에 나옵니다. 자리와 짙기는 engine 이 정합니다. */}
                          {c.touch && (
                            <span className={s.cue} data-cue="" aria-hidden="true">
                              {c.touch}
                            </span>
                          )}
                          {c.touch && <button type="button" aria-label={c.touch} data-touch={c.name} />}
                        </div>
                      </figure>
                    );
                  })}
                  {p.head && (
                    <header className={s.head} style={rect(p.head)}>
                      <p {...name(field(p.ch, '때'))}>
                        <Words line={text[field(p.ch, '때')]} />
                      </p>
                      <h2 {...name(field(p.ch, '제목'))}>
                        <Words line={text[field(p.ch, '제목')]} from={3} />
                      </h2>
                    </header>
                  )}
                  {p.cuts.map((c, j) => {
                    const lines = linesOf(p.ch, c);
                    if (!c.text) return null;
                    return (
                      <div key={c.name} className={s.say} style={rect(c.text)} data-on={spoken === j || undefined}>
                        {lines.map((l, k) => (
                          <p key={k} data-gap={l.gap || undefined} data-on={(spoken === j && (at!.cut > j || at!.lines > k)) || undefined}>
                            <Words line={l.text} />
                          </p>
                        ))}
                      </div>
                    );
                  })}
                  {/* 스크립트가 없거나 글을 고칠 때 보이는 온전한 글 */}
                  {(i + 1 === END || PAGES[i + 1].ch !== p.ch) && (
                    <p className={s.whole} {...name(field(p.ch, '이야기'))}>
                      {lineBreaks(text[field(p.ch, '이야기')])}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
          <section className={clsx(s.page, s.end)} style={vars({ '--x': PLACE[END].x * GAP, '--y': PLACE[END].y * GAP })} data-near={(at && at.page >= END - 1) || undefined} data-here={at?.page === END || undefined} inert={at ? at.page !== END : undefined}>
            <div className={s.inner}>
              <h2 {...name(end.title)}>{lineBreaks(text[end.title])}</h2>
              <ul>
                {end.links.map((l, i) => (
                  <li key={l.href} style={vars({ '--i': i })}>
                    <Link href={l.href} data-ph="about_door" data-ph-to={l.href}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className={s.go}>
                <button type="button" onClick={() => close('me')}>
                  <SketchFrame seed="story:me" radius={16} fill className={s.goFrame} />
                  <span {...name(end.next)}>{lineBreaks(text[end.next])}</span>
                  <Icon d="M14 4q1 9 0 19M6 16l8 8 8-9" />
                </button>
                <button type="button" onClick={() => enter(0)}>
                  <Icon d="M23 14a9 9 0 1 1-3-7M21 2l-.500 6-6-.500" />
                  처음부터 다시 보기
                </button>
              </p>
            </div>
          </section>
        </div>
      </div>

      <div className={s.top} data-tools="" data-told={(told && sound) || undefined}>
        <p className={s.told} data-page-field={tale.copy ? undefined : '음악 끄는 법'}>{copy['/about']['음악 끄는 법']}</p>
        <button
          type="button"
          aria-pressed={sound}
          aria-label={sound ? '음악 끄기' : '음악 켜기'}
          onClick={() => {
            setSound(music.current?.toggle() ?? sound);
            track('about_story_sound', { on: !sound });
          }}
        >
          <Icon d={sound ? 'M10 21.500a3.500 3 0 1 1-1.500-2.500V6l13-2.500v14.500a3.500 3 0 1 1-1.500-2.500M8.500 10l13-2.500' : 'M10 21.500a3.500 3 0 1 1-1.500-2.500V6l13-2.500v14.500a3.500 3 0 1 1-1.500-2.500M4 4l20 20'} />
        </button>
        {!calm && (
          <button type="button" aria-label={auto ? '이야기 멈추기' : '이야기 이어 보기'} onClick={() => setAuto(!auto)} disabled={page >= END}>
            <Icon d={auto ? 'M9.500 5q.500 9 0 18M18.500 5q-.500 9 0 18' : 'M8 5q.500 9 0 18 8-4 15-9-7-5-15-9Z'} />
          </button>
        )}
        <button type="button" aria-label="이야기 닫기" onClick={() => close('cover')}>
          <Icon d="M6 6q8 7 16 16M22 5.500Q13 14 6 22.500" />
        </button>
      </div>
      <nav aria-label="이야기 넘기기" data-ready={ready || undefined}>
        <button type="button" className={s.side} data-to="back" aria-label="이전" onClick={back} disabled={!page && !at?.cut}>
          <Icon d="M18.500 3.500q-9 6-10 10.500 2 5 10.500 10.500" />
        </button>
        <span className={s.stars}>
          {FIRST.map((_, i) => (
            <button key={i} type="button" onClick={() => enter(FIRST[i])} aria-label={`${i + 1}번째 이야기`} aria-current={ch === i + 1 ? 'step' : undefined} data-past={ch >= i + 1 || undefined}>
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d={STAR} />
              </svg>
            </button>
          ))}
        </span>
        <button type="button" className={s.side} data-to="next" aria-label="다음" onClick={() => next('tap')} disabled={page >= END}>
          <Icon d="M9.500 3.500q9 6 10 10.500-2 5-10.500 10.500" />
        </button>
      </nav>
    </dialog>
  );
}
