'use client';
/**
 * 사진첩. 사진을 움직이는 일은 모두 stage.ts 가 하고, 여기에는 글자와 단추만 둡니다.
 * 사진 목록은 HTML 로도 그대로 있어서 화면 읽기 도구와 키보드로 한 장씩 볼 수 있고,
 * WebGL 을 쓸 수 없는 곳에서는 그 목록이 그대로 벽처럼 보입니다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { track } from '@/scripts/analytics';
import { openLayer, type Layer } from '@/lib/historyLayer';
import type copy from '@/data/page-copy.json';
import Dial, { Arrow } from './Dial';
import Flap from './Flap';
import { calendarPages } from './formation';
import { createStage, type Stage } from './stage';
import { dateLabel, VIEWS, type AlbumData, type View } from './types';
import s from './album.module.css';

type Text = (typeof copy)['/album'];
const PLAIN: Record<View, string> = { map: '지도로 보기', time: '시간순으로 보기', flip: '달력으로 보기', grid: '모두 보기' };
const HINTS: Record<View, keyof Text> = { map: '지도 안내', time: '시간 안내', flip: '달력 안내', grid: '모두 안내' };
const SEEN = 'album-seen';
const two = (n: number) => String(n).padStart(2, '0');
/** 2023-04-17 을 안내판에 놓을 2023 04 로 */
const board = (date: string) => { const [y, m] = date.split('-'); return `${y} ${m ?? '  '}`; };
const degree = ([lat, lon]: [number, number]) => `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
/** 사진을 꺼내면 초점을 설명으로 옮깁니다. 다음 사진으로 넘길 때는 그대로 둡니다. */
const focusCard = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

export default function Album({ data, text }: { data: AlbumData; text: Text }) {
  const { photos, places } = data;
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const sheets = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const yearEls = useRef<(HTMLElement | null)[]>([]);
  const ticks = useRef<(HTMLElement | null)[]>([]);
  const stage = useRef<Stage | null>(null);
  const layer = useRef<Layer | null>(null);
  const back = useRef<HTMLElement | null>(null);
  const loaded = useRef(0);

  const [mode, setMode] = useState<'wait' | 'stage' | 'plain'>('wait');
  const [begun, setBegun] = useState(false);
  const [percent, setPercent] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [view, setView] = useState<View>('map');
  const [open, setOpen] = useState(-1);
  const [reel, setReel] = useState<number[]>([]);
  const [still, setStill] = useState(false);
  const [place, setPlace] = useState<string | null>(null);
  const [at, setAt] = useState('');
  const [peek, setPeek] = useState<{ i: number; x: number } | null>(null);

  const names: Record<View, string> = { map: text['지도 이름'], time: text['시간 이름'], flip: text['달력 이름'], grid: text['모두 이름'] };
  const timed = useMemo(() => photos.flatMap((p, i) => (p.date ? [i] : [])), [photos]);
  const years = useMemo(() => [...new Set(timed.map((i) => photos[i].date!.slice(0, 4)))], [timed, photos]);
  const pages = useMemo(() => calendarPages(photos), [photos]);
  const countries = useMemo(() => {
    const out = new Map<string, number>();
    for (const p of photos) {
      const c = places.find((q) => q.id === p.place)?.country;
      if (c) out.set(c, (out.get(c) ?? 0) + 1);
    }
    return [...out];
  }, [photos, places]);

  const show = useCallback((i: number) => {
    if (i < 0) {
      layer.current?.close();
      layer.current = null;
      stage.current?.shut();
      back.current?.focus({ preventScroll: true });
    } else {
      if (!layer.current) {
        back.current = document.activeElement as HTMLElement | null;
        layer.current = openLayer('album-photo', () => {
          layer.current = null;
          stage.current?.shut();
          setOpen(-1);
        });
        track('album_photo_open', { view: new URLSearchParams(location.search).get('view') ?? 'map' });
      }
      if (stage.current) {
        setReel(stage.current.row());
        stage.current.open(i);
      }
    }
    setOpen(i);
  }, []);

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const made = createStage(
      { root: root.current!, sheets: sheets.current!, ink: ink.current!, labels: labels.current, years: yearEls.current, ticks: ticks.current, cursor: matchMedia('(hover: hover) and (pointer: fine)').matches ? cursor.current : null },
      data,
      { open: show, place: setPlace, at: setAt, load: (v) => { loaded.current = v; } },
      still,
    );
    stage.current = made;
    setStill(still);
    setMode(made ? 'stage' : 'plain');
    if (!made) return;
    const lost = (e: Event) => { e.preventDefault(); setMode('plain'); };
    const canvas = sheets.current!;
    canvas.addEventListener('webglcontextlost', lost);
    const first = new URLSearchParams(location.search).get('view') as View | null;
    if (first && VIEWS.includes(first) && first !== 'map') { made.view(first); setView(first); }

    // 처음 들어온 사람에게는 사진을 받는 동안 숫자를 세어 보여 주고, 다 받으면 사진을 흩뿌립니다. 느린 곳에서도 3초를 넘기지 않습니다.
    const seen = still || sessionStorage.getItem(SEEN);
    const from = performance.now();
    let frame = 0;
    let shown = 0;
    const count = (now: number) => {
      const t = now - from;
      const goal = seen ? 1 : Math.min(t > 3000 ? 1 : loaded.current, t / 1000);
      shown = goal >= 1 && shown > 0.985 ? 1 : shown + (goal - shown) * 0.16;
      setPercent(Math.round(shown * 100));
      if (!seen && shown < 1) { frame = requestAnimationFrame(count); return; }
      sessionStorage.setItem(SEEN, '1');
      setBegun(true);
      made.begin();
    };
    frame = requestAnimationFrame(count);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', lost);
      made.destroy();
      stage.current = null;
      layer.current?.dispose();
      layer.current = null;
    };
  }, [data, show]);

  const go = (v: View) => {
    stage.current?.view(v);
    setView(v);
    const url = new URL(location.href);
    if (v === 'map') url.searchParams.delete('view');
    else url.searchParams.set('view', v);
    history.replaceState(history.state, '', url);
    track('album_view', { view: v });
  };

  useEffect(() => {
    if (mode !== 'stage') return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof HTMLElement && e.target.closest('input, textarea, dialog, [contenteditable]'))) return;
      const by = e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : 0;
      if (by && open < 0 && e.target instanceof HTMLElement && e.target.closest('[role=tablist]')) return;
      if (by) stage.current?.step(by);
      else if (e.key === 'Escape' && open >= 0) show(-1);
      else if (e.key === 'Escape' && place) stage.current?.openPlace(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [mode, open, place, show]);

  const exit = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !stage.current) return;
    e.preventDefault();
    if (leaving) return;
    setLeaving(true);
    router.prefetch('/');
    setTimeout(() => router.push('/'), stage.current.leave());
  };

  const here = places.find((p) => p.id === place);
  const herePhotos = here ? photos.filter((p) => p.place === here.id) : [];
  const photo = photos[open];
  const photoPlace = photo && places.find((p) => p.id === photo.place);
  const page = view === 'flip' ? pages.findIndex((p) => p.key === at) : -1;

  return (
    <div ref={root} className={s.stage} data-writing-theme="dark" data-mode={mode} data-view={view} data-begun={begun || undefined} data-open={open >= 0 || undefined} data-place={place ?? undefined} data-leaving={leaving || undefined}>
      <canvas ref={ink} className={s.ink} aria-hidden="true" />
      <div className={s.years} aria-hidden="true">
        {years.map((y, k) => (
          <span key={y} ref={(el) => { yearEls.current[k] = el; }}>{y}</span>
        ))}
      </div>
      {here && (
        <div className={s.name} key={here.id}>
          <p>{here.country}</p>
          <h2 aria-label={here.name}>
            {[...here.name].map((ch, i) => <span key={i} aria-hidden="true"><i style={{ animationDelay: `${420 + i * 70}ms` }}>{ch}</i></span>)}
          </h2>
          <p className={s.degree}>{degree(here.at)}</p>
        </div>
      )}
      <canvas ref={sheets} className={s.sheets} aria-hidden="true" />
      <div className={s.notes} aria-hidden="true">
        {photos.map((p, i) => p.date && (
          <p key={p.src} ref={(el) => { labels.current[i] = el; }}>
            <span>{[dateLabel(p.date), places.find((q) => q.id === p.place)?.name].filter(Boolean).join(', ')}</span>
            {p.note && <em>{p.note}</em>}
          </p>
        ))}
      </div>

      <header className={s.head}>
        <h1>{text['제목']}</h1>
        {here ? (
          <button type="button" className={s.back} onClick={() => stage.current?.openPlace(-1)}><Arrow back /> 지도로 돌아가기</button>
        ) : (
          <p key={view}>{text[HINTS[view]]}</p>
        )}
        {here && <p key={here.id}>{herePhotos.every((p) => p.sketch) ? text['자리 그림'] : text['장소 안내']}</p>}
      </header>
      <Link href="/" className={s.exit} onClick={exit} prefetch={false} aria-label="블로그로 돌아가기">
        <span className={s.roll} data-text={text['블로그 단추']}><b>{text['블로그 단추']}</b></span>
        <span className={s.out} aria-hidden="true"><Arrow /><Arrow /></span>
      </Link>

      {/* 사진 목록. 무대가 켜지면 눈에는 보이지 않고 키보드와 화면 읽기 도구로만 닿습니다. */}
      <ol className={s.list}>
        {photos.map((p, i) => (
          <li key={p.src}>
            <button type="button" onFocus={(e) => e.currentTarget.matches(':focus-visible') && stage.current?.reveal(i)} onClick={() => (stage.current ? show(i) : window.open(p.src))}>
              {mode !== 'stage' && <img src={p.thumb} width={p.w} height={p.h} alt={p.alt} loading="lazy" decoding="async" />}
              <span>{[mode === 'stage' && p.alt, dateLabel(p.date), places.find((q) => q.id === p.place)?.name].filter(Boolean).join(', ')}</span>
            </button>
          </li>
        ))}
      </ol>

      {view === 'map' && begun && (
        <nav className={s.countries} aria-label="나라" inert={!!here}>
          {countries.map(([name, n], k) => (
            <button key={name} type="button" onClick={() => stage.current?.country(name)} style={{ animationDelay: `${500 + k * 80}ms` }}>
              <span>{name}</span>
              <Flap text={two(n)} />
            </button>
          ))}
        </nav>
      )}
      {view === 'map' && begun && (
        <div className={s.zoom} role="group" aria-label="지도 크기" inert={!!here}>
          <button type="button" aria-label="가까이" onClick={() => stage.current?.zoom(2)}><i /><i /></button>
          <button type="button" aria-label="멀리" onClick={() => stage.current?.zoom(0.5)}><i /></button>
        </div>
      )}

      <div className={s.time} data-on={view === 'time' && begun ? '' : undefined} inert={view !== 'time'}>
        <Flap className={s.board} text={board(view === 'time' && at ? at : `${years[0]}`)} />
        <div
          className={s.ruler}
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            const t = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
            const i = stage.current?.peek(t) ?? -1;
            if (e.pointerType === 'mouse' && i >= 0) setPeek({ i, x: t });
          }}
          onPointerLeave={() => { stage.current?.peek(null); setPeek(null); }}
        >
          {timed.map((i, k) => <span key={i} ref={(el) => { ticks.current[k] = el; }} />)}
          <i aria-hidden="true" />
          <input type="range" min={0} max={1000} defaultValue={1000} aria-label="시간 옮기기" aria-valuetext={dateLabel(at)} onChange={(e) => stage.current?.scrub(Number(e.target.value) / 1000)} />
          {peek && <img key={peek.i} src={photos[peek.i].thumb} alt="" style={{ left: `${peek.x * 100}%` }} />}
        </div>
        <div className={s.marks}>
          {years.map((y) => (
            <button key={y} type="button" aria-pressed={at.startsWith(y)} onClick={() => stage.current?.year(y)}>{y}</button>
          ))}
        </div>
      </div>
      {view === 'flip' && page >= 0 && (
        <div className={s.pager}>
          <button type="button" aria-label="이전 장" disabled={page === 0} onClick={() => stage.current?.page(page - 1)}><Arrow back /></button>
          <Flap text={`${two(page + 1)}/${two(pages.length)}`} />
          <button type="button" aria-label="다음 장" disabled={page === pages.length - 1} onClick={() => stage.current?.page(page + 1)}><Arrow /></button>
        </div>
      )}

      {photo && (
        <aside className={s.card} role="dialog" aria-label={photo.alt} data-scrolls="" tabIndex={-1} ref={focusCard}>
          <div key={open} className={s.about}>
            {photoPlace && <p className={s.where}><i>{photoPlace.name}</i></p>}
            <p className={s.meta}><i>{[photoPlace?.country, dateLabel(photo.date)].filter(Boolean).join(', ')}</i></p>
            {photo.note && <p className={s.note}><i>{photo.note}</i></p>}
            <p className={s.alt}><i>{photo.sketch ? text['자리 그림'] : photo.alt}</i></p>
            {photo.link && (
              <p className={s.more}>
                <Link href={photo.link}>
                  {photo.link.startsWith('/diary') ? (photo.link.includes('#') ? '이날의 일기 읽기' : '그해 일기 읽기') : photo.link.startsWith('/activities') ? '활동 보기' : '이어진 글 읽기'} <Arrow />
                </Link>
              </p>
            )}
          </div>
        </aside>
      )}

      <div className={s.ringSeat}>
        <Dial
          view={view} names={names} plain={PLAIN} begun={begun} still={still} hint={text['링 안내']}
          reel={photo && reel.length ? { list: reel, at: reel.indexOf(open), thumbs: reel.map((i) => photos[i].thumb) } : null}
          onView={go} onPhoto={(i) => stage.current?.turnTo(i)} onClose={() => show(-1)}
        />
      </div>
      <div ref={cursor} className={s.cursor} aria-hidden="true"><span /></div>
      {mode !== 'plain' && (
        <div className={s.intro} aria-hidden="true">
          <b>{percent}</b>
        </div>
      )}
    </div>
  );
}
