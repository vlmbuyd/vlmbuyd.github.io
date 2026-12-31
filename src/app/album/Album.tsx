'use client';
/**
 * 사진첩. 사진을 움직이는 일은 모두 stage.ts 가 하고, 여기에는 글자와 단추만 둡니다.
 * 사진 목록은 HTML 로도 그대로 있어서 화면 읽기 도구와 키보드로 한 장씩 볼 수 있고,
 * WebGL 을 쓸 수 없는 곳에서는 그 목록이 그대로 벽처럼 보입니다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { track } from '@/scripts/analytics';
import { useOwner } from '@/app/maps/github';
import { openLayer, type Layer } from '@/lib/historyLayer';
import type copy from '@/data/page-copy.json';
import Dial, { Arrow } from './Dial';
import Flap from './Flap';
import { calendarPages, grouped } from './formation';
import { handed } from './edit/draft';
import { createStage, type Stage } from './stage';
import { dateLabel, dateMark, GROUPS, VIEWS, type AlbumData, type AlbumPlace, type Density, type GroupBy, type Room, type View } from './types';
import { visiblePhotoCaption } from '@/lib/photoCaption';
import s from './album.module.css';

type Text = (typeof copy)['/album'];
const PLAIN: Record<View, string> = { map: '지도로 보기', time: '시간순으로 보기', flip: '달력으로 보기', grid: '모두 보기' };
const HINTS: Record<View, keyof Text> = { map: '지도 안내', time: '시간 안내', flip: '달력 안내', grid: '모두 안내' };
const BACK: Record<View, string> = { map: '지도로 돌아가기', time: '시간으로 돌아가기', flip: '달력으로 돌아가기', grid: '전체로 돌아가기' };
const BY: Record<GroupBy, string> = { time: '시기별', country: '나라별', place: '지역별' };
const SEEN = 'album-seen';
const two = (n: number) => String(n).padStart(2, '0');
const degree = ([lat, lon]: [number, number]) => `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
/** 안내판의 좌표. 칸 수가 늘 같아야 바뀐 숫자만 넘어갑니다. */
const signal = ([lat, lon]: [number, number]) => `${Math.abs(lat).toFixed(2).padStart(5, '0')}${lat < 0 ? 'S' : 'N'} ${Math.abs(lon).toFixed(2).padStart(6, '0')}${lon < 0 ? 'W' : 'E'}`;
/** 사진을 꺼내면 초점을 설명으로 옮깁니다. 다음 사진으로 넘길 때는 그대로 둡니다. */
const focusCard = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

/** 손을 올린 묶음 아래에 뜨는 출발 안내판. 여러 곳이 모인 묶음이면 한 곳씩 차례로 넘어갑니다. */
function Board({ list, counts }: { list: AlbumPlace[]; counts: (id: string) => number }) {
  const [at, setAt] = useState(0);
  const key = list.map((p) => p.id).join();
  useEffect(() => {
    setAt(0);
    if (list.length < 2) return;
    const timer = setInterval(() => setAt((v) => v + 1), 1700);
    return () => clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // 손을 떼면 마지막에 본 곳을 남긴 채 사라집니다.
  const last = useRef(list[0]);
  const p = list[at % Math.max(1, list.length)] ?? last.current;
  useEffect(() => { last.current = p; });
  if (!p) return null;
  return (
    <>
      <Flap className={s.boardName} text={p.name} />
      <span className={s.boardLine}><Flap text={signal(p.at)} /><Flap text={two(counts(p.id))} /></span>
    </>
  );
}

/** 자리마다 숫자가 굴러 넘어가는 큰 해 */
const Year = ({ year }: { year: string }) => (
  <div className={s.year} aria-hidden="true">
    {[...year].map((d, i) => <span key={i} style={{ '--d': Number(d), '--i': i } as React.CSSProperties}><i>0 1 2 3 4 5 6 7 8 9</i></span>)}
  </div>
);

export default function Album({ data, text }: { data: AlbumData; text: Text }) {
  const { photos, places } = data;
  const router = useRouter();
  const mine = useOwner().status === 'owner';
  // 사진첩을 보다가 사진을 붙여 넣으면 편집 화면으로 가져갑니다.
  useEffect(() => {
    if (!mine) return;
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      handed.files = files;
      router.push('/album/edit/');
    };
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, [mine, router]);
  const root = useRef<HTMLDivElement>(null);
  const sheets = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const wash = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLElement>(null);
  const tail = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const boardEl = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const heads = useRef<(HTMLElement | null)[]>([]);
  const stage = useRef<Stage | null>(null);
  const layer = useRef<Layer | null>(null);
  const roomLayer = useRef<Layer | null>(null);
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
  const [room, setRoom] = useState<Room | null>(null);
  const [at, setAt] = useState('');
  const [globe, setGlobe] = useState(false);
  const [by, setBy] = useState<GroupBy>('time');
  const [density, setDensity] = useState<Density>('big');
  const [group, setGroup] = useState(0);
  const [land, setLand] = useState('');
  const [board, setBoard] = useState<number[]>([]);
  const [folded, setFolded] = useState(false);
  const [ruler, setRuler] = useState<number[]>([]);
  const [peek, setPeek] = useState<{ i: number; x: number } | null>(null);

  const names: Record<View, string> = { map: text['지도 이름'], time: text['시간 이름'], flip: text['달력 이름'], grid: text['모두 이름'] };
  const timed = useMemo(() => photos.flatMap((p, i) => (p.date ? [i] : [])), [photos]);
  const years = useMemo(() => [...new Set(timed.map((i) => photos[i].date!.slice(0, 4)))], [timed, photos]);
  const pages = useMemo(() => calendarPages(photos), [photos]);
  const groups = useMemo(() => grouped(photos, places, by), [photos, places, by]);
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
  /** 묶음을 펼치거나 접을 때. 휴대폰의 뒤로 가기로도 접을 수 있게 기록을 한 칸 더합니다. */
  const onRoom = useCallback((next: Room | null) => {
    setRoom(next);
    if (next && !roomLayer.current) {
      roomLayer.current = openLayer('album-room', () => { roomLayer.current = null; stage.current?.leaveRoom(); });
      track('album_room_open', { kind: next.kind });
    } else if (!next) {
      roomLayer.current?.close();
      roomLayer.current = null;
    }
  }, []);

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const made = createStage(
      {
        root: root.current!, sheets: sheets.current!, ground: ground.current!, ink: ink.current!, wash: wash.current!,
        labels: labels.current, heads: heads.current, wall, title, tail, mark, board: boardEl,
        cursor: matchMedia('(hover: hover) and (pointer: fine)').matches ? cursor.current : null,
      },
      data,
      { open: show, room: onRoom, at: setAt, globe: setGlobe, ruler: setRuler, land: setLand, board: setBoard, fold: setFolded, group: setGroup, load: (v) => { loaded.current = v; } },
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
      const goal = seen ? 1 : Math.min(t > 3000 ? 1 : loaded.current, t / 800);
      shown = goal >= 1 && shown > 0.985 ? 1 : shown + (goal - shown) * 0.18;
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
      for (const l of [layer, roomLayer]) { l.current?.dispose(); l.current = null; }
    };
  }, [data, show, onRoom]);
  useLayoutEffect(() => { stage.current?.group(by); }, [by]);
  useLayoutEffect(() => { stage.current?.density(density); }, [density]);
  useLayoutEffect(() => { stage.current?.heads(); }, [by, view, begun, density]);
  // 글꼴은 쓰는 글자만 골라 받으므로, 이름에 쓸 글자를 미리 받아 두어 펼칠 때 글씨가 바뀌지 않게 합니다.
  useEffect(() => {
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-title');
    void document.fonts.load(`250 40px ${font}`, `0123456789년월날짜장소없이${places.map((p) => p.name + p.country).join('')}`);
  }, [places]);
  // 지금 보고 있는 묶음의 이름이 색인 줄 안에 들어오게 합니다.
  useEffect(() => {
    const row = chips.current;
    const el = row?.children[group] as HTMLElement | undefined;
    if (row && el) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2, behavior: still ? 'auto' : 'smooth' });
  }, [group, by, still]);

  const go = (v: View) => {
    const waits = !!roomLayer.current;
    stage.current?.view(v);
    setView(v);
    const write = () => {
      const url = new URL(location.href);
      if (v === 'map') url.searchParams.delete('view');
      else url.searchParams.set('view', v);
      history.replaceState(history.state, '', url);
    };
    // 묶음을 접으며 되돌린 기록 한 칸이 자리를 잡은 뒤에 주소를 고칩니다.
    if (waits) setTimeout(write, 160);
    else write();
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
      else if (e.key === 'Escape' && room) stage.current?.leaveRoom();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [mode, open, room, show]);

  const exit = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !stage.current) return;
    e.preventDefault();
    if (leaving) return;
    setLeaving(true);
    router.prefetch('/');
    setTimeout(() => router.push('/'), stage.current.leave());
  };

  const photo = photos[open];
  const photoPlace = photo && places.find((p) => p.id === photo.place);
  const page = view === 'flip' ? pages.findIndex((p) => p.key === at) : -1;
  const inLand = land ? places.filter((p) => p.country === land && photos.some((q) => q.place === p.id)) : [];
  const countOf = (id: string) => photos.filter((p) => p.place === id).length;
  const roomPlace = room?.kind === 'place' ? places.find((p) => p.id === room.key) : undefined;

  return (
    <div ref={root} className={s.stage} data-writing-theme="dark" data-mode={mode} data-view={view} data-begun={begun || undefined} data-open={open >= 0 || undefined} data-density={density} data-low={folded || undefined} data-room={room?.kind} data-leaving={leaving || undefined}>
      <div className={s.ground} aria-hidden="true"><canvas ref={ground} className={s.earth} /></div>
      <div ref={wash} className={s.wash} aria-hidden="true"><svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M0 7Q25 -4 50 6T100 7T150 6T200 7V12H0Z" /></svg></div>
      {room && (
        <section ref={title} className={s.room} aria-labelledby="album-room" key={room.kind + room.key}>
          <h2 id="album-room" aria-label={room.name}>
            {[...room.name].map((ch, i) => <span key={i} aria-hidden="true"><i style={{ animationDelay: `${260 + i * 45}ms` }}>{ch === ' ' ? '\u00a0' : ch}</i></span>)}
          </h2>
          <p>{[room.sub, `사진 ${room.photos.length}장`].filter(Boolean).join(', ')}</p>
          {roomPlace && <p className={s.degree}>{degree(roomPlace.at)}</p>}
          {room.photos.every((i) => photos[i].sketch) && <p>{text['자리 그림']}</p>}
        </section>
      )}
      <canvas ref={sheets} className={s.sheets} aria-hidden="true" />
      <canvas ref={ink} className={s.ink} aria-hidden="true" />
      <div className={s.notes} aria-hidden="true">
        {photos.map((p, i) => {
          const where = places.find((q) => q.id === p.place)?.name;
          return (p.date || where || p.note) && (
            <p key={p.src} ref={(el) => { labels.current[i] = el; }}>
              <span>{p.date && <b>{dateMark(p.date)}</b>}{where}</span>
              {p.note && <em>{p.note}</em>}
            </p>
          );
        })}
      </div>
      <div className={s.now} data-on={view === 'time' && begun && !room && open < 0 ? '' : undefined}><Year year={(view === 'time' && /^\d{4}/.exec(at)?.[0]) || years[0] || '2026'} /></div>
      <div ref={boardEl} className={s.board} data-on={board.length ? '' : undefined} aria-hidden="true"><Board list={board.map((k) => places[k])} counts={countOf} /></div>
      {room?.next && (
        <div ref={tail} className={s.tail} key={room.key}>
          <button type="button" onClick={() => stage.current?.nextRoom()}><span>이어서 보기</span><b>{room.next}</b><Arrow /></button>
        </div>
      )}

      <header className={s.head}>
        {room ? (
          <button type="button" className={s.back} onClick={() => stage.current?.leaveRoom()}><Arrow back /> {view === 'map' && land ? `${land} 지도로 돌아가기` : BACK[view]}</button>
        ) : view === 'map' && land && !globe ? (
          <>
            <button type="button" className={s.back} onClick={() => stage.current?.world()}><Arrow back /> {text['세계 지도 단추']}</button>
            <div className={s.land} key={land}>
              <h2>{land}</h2>
              <p>{inLand.length}곳에서 찍은 사진 {inLand.reduce((n, p) => n + countOf(p.id), 0)}장</p>
            </div>
          </>
        ) : (
          <>
            <h1>{text['제목']}</h1>
            <p key={view}>{text[HINTS[view]]}</p>
          </>
        )}
      </header>
      {mine && (
        <Link href="/album/edit/" className={s.add} prefetch={false} aria-label="사진 더하고 고치기">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13" /></svg>
        </Link>
      )}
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
        <>
          <nav className={s.countries} aria-label="나라" data-scrolls="" inert={!!room}>
            {countries.map(([name, n], k) => (
              <button key={name} type="button" aria-current={name === land || undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && stage.current?.point(name)} onPointerLeave={() => stage.current?.point('')} onClick={() => stage.current?.country(name)} style={{ animationDelay: `${500 + k * 80}ms` }}>
                <span>{name}</span>
                <Flap text={two(n)} />
              </button>
            ))}
          </nav>
          <div className={s.lens} inert={!!room}>
            <button type="button" className={s.globe} aria-pressed={globe} onClick={() => { stage.current?.globe(!globe); track('album_globe', { on: !globe }); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true" data-on={globe || undefined}>
                <rect x="3.5" y="5.5" width="17" height="13" rx="6.5" />
                <ellipse cx="12" cy="12" rx="4" ry="6.5" />
                <path d="M3.5 12h17" />
              </svg>
              {globe ? text['지도 단추'] : text['지구본 단추']}
            </button>
            <div className={s.zoom} role="group" aria-label="지도 크기">
              <button type="button" aria-label="가까이" onClick={() => stage.current?.zoom(2)}><i /><i /></button>
              <button type="button" aria-label="멀리" onClick={() => stage.current?.zoom(0.5)}><i /></button>
            </div>
          </div>
        </>
      )}

      <div className={s.time} data-on={view === 'time' && begun ? '' : undefined} inert={view !== 'time' || !!room}>
        <div
          className={s.ruler}
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            const t = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
            const i = stage.current?.peek(t) ?? -1;
            if (e.pointerType === 'mouse' && i >= 0) setPeek({ i, x: t });
          }}
          onPointerLeave={() => setPeek(null)}
        >
          {ruler.map((x, k) => <span key={k} style={{ left: `${x * 100}%` }} />)}
          <b ref={mark} aria-hidden="true" />
          <input type="range" min={0} max={1000} defaultValue={0} aria-label="시간 옮기기" aria-valuetext={dateLabel(at)} onChange={(e) => stage.current?.scrub(Number(e.target.value) / 1000)} />
          {peek && <img key={peek.i} src={photos[peek.i].thumb} alt="" style={{ left: `${peek.x * 100}%` }} />}
        </div>
        <div className={s.marks}>
          {years.map((y) => (
            <button key={y} type="button" aria-pressed={at.startsWith(y)} onClick={() => stage.current?.year(y)}>{y}</button>
          ))}
        </div>
      </div>
      {view === 'flip' && page >= 0 && !room && (
        <>
          <div className={s.pager}>
            <button type="button" aria-label="이전 장" disabled={page === 0} onClick={() => stage.current?.page(page - 1)}><Arrow back /></button>
            <button type="button" className={s.unfold} onClick={() => stage.current?.openMonth(page)}>{text['달 펼치기']}</button>
            <button type="button" aria-label="다음 장" disabled={page === pages.length - 1} onClick={() => stage.current?.page(page + 1)}><Arrow /></button>
          </div>
          <nav className={s.months} aria-label="달 고르기">
            {years.map((y) => {
              const whole = pages.findIndex((p) => p.key === y);
              return (
                <div key={y}>
                  <button type="button" disabled={whole < 0} aria-current={whole === page || undefined} aria-label={`${y}년, 달을 적지 않은 사진`} onClick={() => stage.current?.page(whole)}>{y}</button>
                  {Array.from({ length: 12 }, (_, m) => {
                    const k = pages.findIndex((p) => p.key === `${y}-${two(m + 1)}`);
                    if (k < 0) return <i key={m} />;
                    return <button key={m} type="button" aria-current={k === page || undefined} aria-label={`${y}년 ${m + 1}월, 사진 ${pages[k].photos.length}장`} style={{ '--much': Math.min(1, 0.3 + pages[k].photos.length / 12) } as React.CSSProperties} onClick={() => stage.current?.page(k)}><u /></button>;
                  })}
                </div>
              );
            })}
          </nav>
        </>
      )}
      {view === 'grid' && begun && (
        <>
          <div className={s.bar} data-scrolls="" inert={!!room}>
            <div className={s.by} role="group" aria-label="사진을 나누는 기준">
              {GROUPS.map((g) => <button key={g} type="button" aria-pressed={g === by} onClick={() => { setBy(g); setGroup(0); track('album_group', { by: g }); }}>{BY[g]}</button>)}
            </div>
            <div className={s.density} role="group" aria-label="사진 크기">
              {(['big', 'small'] as const).map((d) => (
                <button key={d} type="button" aria-pressed={d === density} onClick={() => { setDensity(d); track('album_density', { to: d }); }}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">{(d === 'big' ? [[1.5, 1.5, 13, 6], [1.5, 9.5, 13, 5]] : [1.5, 6.3, 11.1].flatMap((y) => [1.5, 6.3, 11.1].map((x) => [x, y, 3.4, 3.4]))).map(([x, y, w, h]) => <rect key={`${x} ${y}`} x={x} y={y} width={w} height={h} rx="0.6" />)}</svg>
                  <span>{d === 'big' ? text['크게'] : text['모아']}</span>
                </button>
              ))}
            </div>
            <div ref={chips} className={s.index} data-by={by} role="group" aria-label="건너뛰기">
              {groups.map((g, k) => <button key={by + g.key} type="button" aria-current={k === group || undefined} onClick={() => stage.current?.jump(k)}>{g.name}<sup>{g.photos.length}</sup></button>)}
            </div>
          </div>
          <div ref={wall} className={s.wall} inert={!!room}>
            {groups.map((g, k) => (
              <button key={by + g.key} type="button" ref={(el) => { heads.current[k] = el; }} onPointerMove={(e) => e.pointerType === 'mouse' && stage.current?.glow(k)} onPointerLeave={() => stage.current?.glow(-1)} onClick={() => stage.current?.openGroup(k)}>
                <b>{g.name}</b>
                <span>{g.sub && <em>{g.sub}</em>}<i>{g.photos.length}장</i></span>
              </button>
            ))}
          </div>
        </>
      )}

      {photo && (
        <aside className={s.card} role="dialog" aria-label={photo.alt} data-scrolls="" tabIndex={-1} ref={focusCard}>
          <div key={open} className={s.about}>
            <header>
              {photo.date && (photoPlace || photo.date.length > 7) && <p className={s.when}><i>{dateMark(photo.date)}</i></p>}
              {(photoPlace || photo.date) && <h2 className={s.where}><i>{photoPlace?.name ?? dateLabel(photo.date!.slice(0, 7))}</i></h2>}
              {photoPlace && <p className={s.meta}><i>{photoPlace.country}<span>{degree(photoPlace.at)}</span></i></p>}
            </header>
            {/* 사진 설명(alt)은 화면 읽기 도구가 이 창의 이름으로 읽습니다. 눈에는 코멘트가 없을 때만 작게 보입니다. */}
            {photo.note ? <blockquote className={s.note}><i>{photo.note}</i></blockquote> : photo.sketch ? <p className={s.alt}><i>{text['자리 그림']}</i></p> : visiblePhotoCaption('', photo.alt) ? <p className={s.alt}><i>{visiblePhotoCaption('', photo.alt)}</i></p> : null}
            {(photo.link || mine) && (
              <footer className={s.more}>
                {photo.link && (
                  <Link href={photo.link}>
                    {photo.link.startsWith('/diary') ? (photo.link.includes('#') ? '이날의 일기 읽기' : '그해 일기 읽기') : photo.link.startsWith('/activities') ? '활동 보기' : '이어진 글 읽기'} <Arrow />
                  </Link>
                )}
                {mine && <Link href={`/album/edit/?photo=${encodeURIComponent(photo.src)}`} prefetch={false}>이 사진 고치기 <Arrow /></Link>}
              </footer>
            )}
          </div>
        </aside>
      )}

      <div className={s.ringSeat}>
        <Dial
          view={view} names={names} plain={PLAIN} begun={begun} still={still} folded={folded} hint={text['링 안내']}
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
