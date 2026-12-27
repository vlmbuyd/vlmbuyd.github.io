'use client';
/**
 * 서평을 한 장에 한 묶음씩, 화면 가득 책 넘기듯 보는 창.
 * - 글은 따로 받지 않습니다. 단추를 누르는 순간 아래에 펼쳐진 서평(ReadingFlow)에서 그대로 옮겨 옵니다.
 * - 한 장은 함께 적어 둔 구절과 거기에 단 메모입니다. 묶는 기준은 src/lib/memoGroups.ts 에 있습니다.
 * - 책 문장은 명조와 책 그림, 내가 적은 글은 손글씨와 접은 쪽지로 구분합니다. 내가 적은 글은 접어 두었다가 누르면 문장 곁에서 펼칩니다. 펼쳐도 책 문장과 단추는 제자리에 있습니다.
 * - 글이 짧다고 크게 키우지 않습니다. 정해 둔 크기에서 시작해 한 장에 다 들어올 때까지 줄이고, 그래도 넘치면 읽기 편한 크기로 두고 그 장 안에서 위아래로 스크롤합니다.
 * - 종이 양옆 여백이나 아래 단추를 누르거나, 옆으로 스크롤하거나, 방향키로 넘깁니다. 휴대폰에서는 화면 양쪽을 톡 누르거나 밉니다. 밀 때는 종이가 손가락을 따라오고, 놓으면 넘어가거나 제자리로 돌아옵니다.
 * - 닫으면 아래 서평도 보던 구절 자리로 옮겨 가 있고, 다시 열면 보던 장부터 이어집니다.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import clsx from 'clsx';
import SketchFrame from '@/components/sketch/SketchFrame';
import { vars } from '@/lib/css';
import { lockPage, openLayer, type Layer } from '@/lib/historyLayer';
import { memoGroups, type Group, type Note, type Piece } from '@/lib/memoGroups';
import { sideWheel } from '@/lib/sideWheel';
import { track } from '@/scripts/analytics';
import { PENCILS } from '@ds/tokens';
import { PENCIL_FILTERS } from '@ds/visuals/pencil';
import s from './pages.module.css';

/** 굵게 표시해 둔 말 아래의 연필 밑줄. 글자가 크면 매끈한 선은 벡터처럼 보여, 늘리지 않고 연필 결을 입혀 이어 붙입니다. */
const LINE = vars({
  '--pencil-line': `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="14" viewBox="0 0 560 14"><defs>${PENCIL_FILTERS}</defs><path d="M-20 7.4C60 5.2 150 9 250 6.8S430 5 580 7.4" fill="none" stroke="${PENCILS.blue}" stroke-width="3.4" filter="url(#pencil)"/></svg>`,
  )}")`,
}) as CSSProperties;

const TURN = 820; // 한 장이 다 넘어가는 시간
const AWAY = -97; // 화면 왼쪽 책등 뒤로 완전히 넘어간 각도
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

const PIECES = '[data-reading-flow] [data-part], [data-reading-flow] [data-leaf]';

/** 줄바꿈까지 살린 글자만. */
const plain = (p: HTMLElement) => {
  const copy = p.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  return copy.textContent;
};

function collect(): Group[] {
  return memoGroups(
    [...document.querySelectorAll<HTMLElement>(PIECES)].flatMap((el, from): Piece[] => {
      if (el.dataset.part !== undefined) return [{ kind: 'head', html: '', text: el.dataset.part }];
      const kind = el.dataset.leaf as 'quote' | 'mine';
      const paras = [...el.querySelectorAll('p')];
      if (!paras.length) return [];
      return [
        {
          kind,
          html: `<div>${paras.map((p) => p.outerHTML.replace(/ id="shade-[^"]*"/g, '')).join('')}</div>`,
          text: paras.map(plain).join('\n'),
          page: el.querySelector('[data-page-mark]')?.textContent?.trim(),
          date: el.dataset.date,
          from,
        },
      ];
    }),
  );
}

/** 글이 짧을수록 조금 크게 시작합니다. 여기서 정한 크기가 넘치면 fit 이 줄입니다. */
const sizeOf = ({ text }: Group) => {
  const n = text.replace(/\s/g, '').length;
  return n <= 22 ? 's' : n <= 52 ? 'm' : n <= 96 ? 'l' : n <= 200 ? 'xl' : 'text';
};

/**
 * 한 장의 글자 크기와 메모 자리를 정합니다. 메모를 펼쳐도 아무것도 밀리지 않게, 늘 메모를 다 펼친 높이로 잽니다.
 * 구절은 한 장에 다 들어오는 가장 큰 크기로 두고, 가장 작게 해도 넘치면 --read 크기로 두고 스크롤하게 합니다.
 */
function fit(page: HTMLElement) {
  const sheet = page.querySelector<HTMLElement>('[data-scroll]')!;
  const words = page.querySelector<HTMLElement>('[data-words]')!;
  const notes = page.querySelector<HTMLElement>('[data-notes]');
  const body = words.querySelector<HTMLElement>('[data-body]')!;
  const room = sheet.clientHeight - 56;
  if (room <= 0) return;
  page.dataset.measure = 'on';
  page.style.removeProperty('--lead');
  body.style.width = '';
  const beside = !!notes && notes.offsetLeft > words.offsetLeft + words.offsetWidth;
  const both = () => notes!.offsetTop + notes!.offsetHeight - words.offsetTop;
  const shrink = (over: () => boolean) => {
    body.style.fontSize = '';
    if (!over()) return true;
    const px = (name: string) => {
      body.style.fontSize = `var(${name})`;
      return parseFloat(getComputedStyle(body).fontSize);
    };
    let high = px('--size');
    let low = px('--least');
    if (over()) return false;
    while (high - low > 0.5) {
      const mid = (high + low) / 2;
      body.style.fontSize = `${mid}px`;
      if (over()) high = mid;
      else low = mid;
    }
    body.style.fontSize = `${low}px`;
    return true;
  };
  const tall = () => words.offsetHeight > room;
  // 메모가 아래에 놓이는 좁은 화면에서는 둘이 함께 들어오게, 안 되면 구절이 반쯤에서 끝나거나 적어도 접은 쪽지는 보이게 맞춥니다.
  const done = (notes && !beside && (shrink(() => both() > room) || shrink(() => words.offsetHeight > room * 0.45) || shrink(() => words.offsetHeight > room - 96))) || shrink(tall);
  if (!done) body.style.fontSize = 'min(var(--size), var(--read))';
  // 줄 수가 그대로인 가장 좁은 너비로 맞춰 줄 길이를 고르게 하고, 남는 자리를 양옆에 똑같이 나눕니다.
  // text-wrap: balance 는 줄바꿈이 든 문단에서 넉넉한 줄까지 끊어 쓰지 않습니다.
  if (page.dataset.size !== 'text' && (!notes || beside)) {
    const height = body.offsetHeight;
    const full = body.offsetWidth;
    let wide = full;
    let narrow = wide / 2;
    while (wide - narrow > 1) {
      const mid = (wide + narrow) / 2;
      body.style.width = `${mid}px`;
      if (body.offsetHeight > height) narrow = mid;
      else wide = mid;
    }
    body.style.width = wide < full ? `${Math.ceil(wide)}px` : '';
  }
  const above = Math.max(0, (room - words.offsetHeight) / 2);
  const spare = notes ? room - (beside ? notes.offsetHeight : both()) : 0;
  // 옆 메모는 구절 첫 줄과 나란히 시작하고, 다 펼쳐도 들어오는 메모는 화면 안에 남을 만큼만 내립니다.
  const lead = beside ? (spare >= 0 ? Math.min(above, spare) : above) : Math.max(0, spare / 2);
  page.style.setProperty('--lead', `${lead}px`);
  words.toggleAttribute('data-tall', tall());
  notes?.toggleAttribute('data-tall', notes.offsetHeight > room);
  // 잰 자리에서 접히는 움직임이 보이지 않게, 움직임을 끈 채로 접은 모양을 한 번 그린 뒤 풉니다.
  page.dataset.measure = 'off';
  void page.offsetHeight;
  delete page.dataset.measure;
}

/** 책 문장에는 펼친 책, 내가 적은 글에는 연필. 글이 누구 것인지 첫눈에 알립니다. */
const Label = ({ mine, children }: { mine?: boolean; children: ReactNode }) => (
  <p className={clsx(s.label, mine && s.mineLabel)}>
    <svg aria-hidden="true" viewBox="0 0 28 28">
      <path d={mine ? 'm3 23 2-7L19 2q4-1 6 5L11 21l-8 2zm2-7 6 5m5-16 6 5M3 26q4-3 11-1t12-1' : 'M14 8Q9 4.4 2.6 6L3 22.4Q9 21 14 24.4Q19 21 25.2 22.6L25.6 6Q19 4.6 14 8L14.2 24'} />
    </svg>
    {children}
  </p>
);

/** 접어 둔 쪽지. 누르면 덮은 자락이 위로 젖혀지고 적은 글이 펼쳐집니다. */
function NoteSlip({ note, first, seed }: { note: Note; first: boolean; seed: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className={s.note} data-open={open || undefined}>
      {first && (
        <svg className={s.thread} viewBox="0 0 80 42" aria-hidden="true">
          <path pathLength={1} d="M3 32Q20 37 36 17C47 2 29 5 34 18Q41 34 75 15M63 13L76 15 71 27" />
        </svg>
      )}
      <button type="button" className={s.opener} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={id}>
        <svg viewBox="0 0 52 46" aria-hidden="true">
          <path className={s.slip} d="M5 13.4Q26 11.6 46.4 13L47.4 41.4Q27 43.4 6 42.2Z" />
          <path className={s.scrawl} d="M14 25.6q9-1.8 23-.6M14.4 33q7-1.4 15-.4" />
          <path className={s.flap} d="M5 13.4Q15 23.4 26.4 30.4Q37 22.6 46.4 13Q26 11.6 5 13.4Z" />
        </svg>
        <span>
          <strong>내가 적은 글</strong>
          <small>
            {note.date && <time>{note.date}</time>}
            {open ? '다시 접기' : '눌러서 펼쳐 보기'}
          </small>
        </span>
      </button>
      <div id={id} className={s.fold}>
        <div>
          <div className={s.written}>
            <SketchFrame seed={seed} kind="vline" className={s.noteLine} />
            <div dangerouslySetInnerHTML={{ __html: note.html }} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** 양옆 여백의 손잡이. 생각들의 옆 손잡이처럼 위아래로 짧은 선을 긋고 가운데에 화살표를 둡니다. */
const SideArrow = () => (
  <svg viewBox="0 0 40 190" aria-hidden="true">
    <path d="M20.4 4Q18.8 26 20.6 52M19.8 138Q21.2 162 19.6 186" />
    <path d="M4 96q14-5 32-1M27 84l9 11-10 9" />
  </svg>
);

type Turn = { dir: 1 | -1; leaf: HTMLElement; under: HTMLElement; p: number; raf: number; moved: boolean };

export default function PageTurner({ title }: { title: string }) {
  const [leaves, setLeaves] = useState<Group[] | null>(null);
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pages = useRef(new Map<number, HTMLElement>());
  const turn = useRef<Turn | null>(null);
  const layer = useRef<{ layer: Layer; unlock: () => void } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; t: number; dx: number; held: boolean } | null>(null);
  const dragged = useRef(false);
  const touched = useRef(false); // 마지막으로 닿은 것이 마우스가 아니었는지
  const peeked = useRef(false);
  const at = useRef(index);
  const turned = useRef(false); // 한 장이라도 넘겼는지
  at.current = index;
  const shown = useRef(leaves);
  shown.current = leaves;
  const count = leaves?.length ?? 0;

  // ── 열고 닫기 ──
  /** 창이 아직 덮고 있을 때 아래 서평을 보던 구절로 옮겨 둡니다. 한 장도 넘기지 않았으면 단추를 누른 자리에 그대로 둡니다. 옮긴 세로 위치를 돌려줍니다. */
  const hide = useCallback(() => {
    const d = dialog.current;
    if (!d?.open || d.dataset.out !== undefined) return;
    const t = turn.current;
    if (t) cancelAnimationFrame(t.raf);
    turn.current = null;
    // 넘어가던 중에 닫으면 넘기려던 장을 봅니다.
    const from = turned.current || t?.moved ? shown.current?.[at.current + (t?.moved ? t.dir : 0)]?.from : undefined;
    const passage = from === undefined ? undefined : document.querySelectorAll<HTMLElement>(PIECES)[from];
    const settleOn = () => passage?.scrollIntoView({ block: 'start', behavior: 'instant' });
    layer.current?.unlock(); // 스크롤바가 돌아온 너비에서 자리를 재야 어긋나지 않습니다.
    settleOn();
    const y = passage && window.scrollY;
    requestAnimationFrame(settleOn); // 잠금을 풀거나 뒤로 가기로 닫으면 연 자리로 돌아가므로 한 번 더 맞춥니다.
    const done = () => {
      d.close();
      delete d.dataset.out;
      setLeaves(null);
      layer.current = null;
      if (passage) passage.tabIndex = -1;
      (passage ?? trigger.current)?.focus({ preventScroll: true });
    };
    d.dataset.out = '';
    if (calm()) done();
    else setTimeout(done, 240);
    return y;
  }, []);
  const close = useCallback(() => {
    const opened = layer.current?.layer;
    opened?.close(hide());
  }, [hide]);
  const open = () => {
    const found = collect();
    if (!found.length || layer.current) return;
    layer.current = { layer: openLayer('book-pages', hide), unlock: lockPage('viewer-open') };
    setIndex((i) => Math.min(i, found.length - 1));
    setLeaves(found);
    track('book_pages_open', { page: location.pathname });
  };
  useLayoutEffect(() => {
    const d = dialog.current;
    if (!leaves || !d || d.open) return;
    d.showModal();
    pages.current.get(at.current)?.focus({ preventScroll: true });
  }, [leaves]);
  // 다른 페이지로 옮겨 가면 기록은 건드리지 않고 잠금만 풉니다.
  useEffect(
    () => () => {
      if (turn.current) cancelAnimationFrame(turn.current.raf);
      layer.current?.layer.dispose();
      layer.current?.unlock();
      layer.current = null;
    },
    [],
  );

  // ── 넘기기 ── p 는 0 이면 펼쳐 놓은 종이, 1 이면 다 넘긴 종이입니다.
  const pose = (t: Turn, p: number) => {
    t.p = p;
    const lift = Math.sin(Math.PI * Math.min(1, p));
    t.leaf.style.transform = `rotateY(${p * AWAY}deg) rotateZ(${lift * -1.6}deg)`;
    t.leaf.style.setProperty('--shade', String(Math.min(1, lift * 0.75 + p * 0.25)));
    t.under.style.setProperty('--shade', String((1 - p) * 0.72));
  };
  const begin = useCallback((dir: 1 | -1): Turn | null => {
    const now = pages.current.get(at.current);
    const other = pages.current.get(at.current + dir);
    if (!now || !other) return null;
    const t: Turn = dir > 0 ? { dir, leaf: now, under: other, p: 0, raf: 0, moved: false } : { dir, leaf: other, under: now, p: 1, raf: 0, moved: false };
    t.leaf.dataset.turning = 'leaf';
    t.under.dataset.turning = 'under';
    turn.current = t;
    pose(t, t.p);
    return t;
  }, []);
  const land = useCallback(() => {
    const t = turn.current;
    if (!t) return;
    cancelAnimationFrame(t.raf);
    turn.current = null;
    if (t.moved) flushSync(() => setIndex(at.current + t.dir));
    for (const el of [t.leaf, t.under]) {
      delete el.dataset.turning;
      el.style.transform = '';
      el.style.removeProperty('--shade');
    }
  }, []);
  const settle = useCallback(
    (t: Turn, moved: boolean, ease = easeInOut) => {
      t.moved = moved;
      const from = t.p;
      const to = moved === t.dir > 0 ? 1 : 0;
      const time = Math.max(180, TURN * Math.abs(to - from));
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const k = Math.min(1, (now - start) / time);
        pose(t, from + (to - from) * ease(k));
        if (k < 1) t.raf = requestAnimationFrame(step);
        else land();
      };
      t.raf = requestAnimationFrame(step);
    },
    [land],
  );
  const jump = useCallback(
    (to: number) => {
      land();
      setIndex(Math.max(0, Math.min(count - 1, to)));
    },
    [count, land],
  );
  const go = useCallback(
    (dir: 1 | -1) => {
      // 넘어가는 중에 또 누르면, 넘기던 장을 바로 내려놓고 다음 장을 넘깁니다.
      land();
      const to = at.current + dir;
      if (to < 0 || to >= count) return;
      if (calm()) return setIndex(to);
      const t = begin(dir);
      if (t) settle(t, true);
    },
    [begin, count, land, settle],
  );

  // 넘기기 전에 앞뒤 장까지 크기를 맞춰 둡니다. 창 크기가 바뀌거나 글꼴이 늦게 오면 다시 맞춥니다.
  useLayoutEffect(() => {
    const d = dialog.current;
    if (!leaves || !d) return;
    const all = () => pages.current.forEach(fit);
    all();
    const watch = new ResizeObserver(all);
    watch.observe(d);
    document.fonts.addEventListener('loadingdone', all);
    return () => {
      watch.disconnect();
      document.fonts.removeEventListener('loadingdone', all);
    };
  }, [index, leaves]);

  // 새로 펼친 장은 늘 첫 줄부터 보여 줍니다.
  useLayoutEffect(() => {
    if (index > 0) turned.current = true;
    pages.current.get(index)?.querySelector('[data-scroll]')?.scrollTo(0, 0);
  }, [index]);

  useEffect(() => {
    if (!leaves) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.target instanceof HTMLSelectElement) return;
      const button = (e.target as HTMLElement).closest?.('button');
      const scroll = (by: number) => pages.current.get(at.current)?.querySelector('[data-scroll]')?.scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' });
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
      else if (e.key === ' ' && !button) go(e.shiftKey ? -1 : 1);
      else if (e.key === 'Home') jump(0);
      else if (e.key === 'End') jump(count - 1);
      else if (e.key === 'ArrowDown') scroll(120);
      else if (e.key === 'ArrowUp') scroll(-120);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count, go, jump, leaves]);

  // 옆으로 스크롤하면 한 손짓에 한 장. 브라우저의 뒤로 가기 손짓이 함께 일어나지 않게 막습니다.
  useEffect(() => {
    const d = dialog.current;
    if (!leaves || !d) return;
    const wheel = sideWheel();
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) {
        // 손잡이나 아래 막대 위에서 굴려도 긴 글이 내려갑니다.
        if (!(e.target as Element).closest('[data-scroll]')) pages.current.get(at.current)?.querySelector('[data-scroll]')?.scrollBy(0, e.deltaY * (e.deltaMode === 1 ? 16 : 1));
        return;
      }
      e.preventDefault();
      const dir = wheel(e.deltaX * (e.deltaMode === 1 ? 16 : 1), e.deltaY * (e.deltaMode === 1 ? 16 : 1), e.timeStamp);
      if (dir) go(dir);
    };
    d.addEventListener('wheel', onWheel, { passive: false });
    return () => d.removeEventListener('wheel', onWheel);
  }, [go, leaves]);

  // 손가락으로 여는 화면에는 옆 여백이 없으므로, 처음 열 때 종이 끝을 한 번 살짝 들어 넘길 수 있다는 것을 보여 줍니다.
  useEffect(() => {
    if (!leaves || peeked.current || calm() || !matchMedia('(pointer: coarse)').matches) return;
    const id = setTimeout(() => {
      peeked.current = true;
      if (turn.current || drag.current) return;
      const t = begin(1);
      if (!t) return;
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const k = Math.min(1, (now - start) / 1100);
        pose(t, Math.sin(Math.PI * easeInOut(k)) * 0.16);
        if (k < 1) t.raf = requestAnimationFrame(step);
        else land();
      };
      t.raf = requestAnimationFrame(step);
    }, 900);
    return () => clearTimeout(id);
  }, [begin, land, leaves]);

  // ── 밀어서 넘기기 ── 마우스로는 글을 고를 수 있게 손가락과 펜만 받습니다.
  const onDown = (e: PointerEvent) => {
    dragged.current = false;
    touched.current = e.pointerType !== 'mouse';
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, held: false };
  };
  const onMove = (e: PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    g.dx = e.clientX - g.x;
    if (!g.held) {
      if (Math.abs(g.dx) < 10 || Math.abs(g.dx) < Math.abs(e.clientY - g.y) * 1.2) return;
      land();
      g.held = dragged.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!calm()) begin(g.dx < 0 ? 1 : -1);
    }
    const t = turn.current;
    if (!t) return;
    const far = Math.max(0, (-t.dir * g.dx) / (e.currentTarget.clientWidth * 0.95));
    pose(t, t.dir > 0 ? Math.min(1, far) : Math.max(0, 1 - far));
  };
  const onUp = (e: PointerEvent) => {
    const g = drag.current;
    drag.current = null;
    if (!g?.held) return;
    const cancelled = e.type === 'pointercancel';
    const dir = g.dx < 0 ? 1 : -1;
    const speed = Math.abs(g.dx) / Math.max(1, e.timeStamp - g.t);
    const t = turn.current;
    if (t) settle(t, !cancelled && dir === t.dir && (Math.abs(g.dx) > e.currentTarget.clientWidth * 0.24 || (speed > 0.35 && Math.abs(g.dx) > 24)), easeOut);
    else if (calm() && !cancelled && Math.abs(g.dx) > 42) go(dir);
  };
  /** 손가락으로는 화면 오른쪽을 톡 누르면 다음 장, 왼쪽을 누르면 앞 장. 마우스로는 글을 고를 수 있게 양옆 여백에서만 넘깁니다. */
  const onTap = (e: React.MouseEvent<HTMLElement>) => {
    if (!touched.current || dragged.current || (e.target as HTMLElement).closest('a, button') || !getSelection()?.isCollapsed) return;
    const x = e.clientX / e.currentTarget.clientWidth;
    if (x > 0.6) go(1);
    else if (x < 0.3) go(-1);
  };

  const leaf = leaves?.[index];
  // 소제목이 시작하는 장들. 위쪽 소제목을 누르면 골라서 옮겨 갑니다.
  const parts = leaves?.flatMap((l, i) => (l.section && l.section !== leaves[i - 1]?.section ? [{ i, name: l.section }] : [])) ?? [];
  return (
    <>
      <button ref={trigger} type="button" className={s.trigger} onClick={open} aria-haspopup="dialog">
        <SketchFrame seed={`pages:${title}`} radius={16} fill className={s.triggerFrame} />
        <svg viewBox="0 0 34 28" aria-hidden="true">
          <path d="M17 7Q11 2.5 3 4.5L3.4 23Q11 21.4 17 25.4Q23 21.4 30.6 23L31 4.5Q23 2.5 17 7L17.1 25" />
          <path className={s.triggerLeaf} d="M17 7Q22 1 28 1.6L28.4 18.4Q22 18.6 17.1 25" />
        </svg>
        한 장씩 넘겨 보기
      </button>
      <dialog
        ref={dialog}
        className={s.book}
        style={LINE}
        aria-label={`${title}, 한 장씩 넘겨 보기`}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {leaves && leaf && (
          <>
            <div className={s.stage} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={onTap}>
              {[index - 1, index, index + 1]
                .filter((i) => leaves[i])
                .map((i) => {
                  const { kind, html, page, date, notes } = leaves[i];
                  return (
                    <article
                      key={i}
                      ref={(el) => {
                        if (el) pages.current.set(i, el);
                        else pages.current.delete(i);
                      }}
                      className={s.page}
                      data-at={i === index ? 'now' : i < index ? 'before' : 'after'}
                      data-size={sizeOf(leaves[i])}
                      data-note={notes.length ? '' : undefined}
                      inert={i !== index}
                      tabIndex={-1}
                    >
                      <SketchFrame seed={`leaf:${i % 7}`} radius={12} fill className={s.edge} />
                      <svg className={s.stitch} viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M6 5L5.6 13M6.3 21L5.8 29M5.7 38L6.2 46M6.2 54L5.7 62M5.8 71L6.3 79M6.1 87L5.7 95" />
                      </svg>
                      <div className={s.sheet} data-scroll="">
                        <div className={s.inner}>
                          <div className={clsx(s.words, kind === 'mine' && s.own)} data-words="">
                            <div>
                              <Label mine={kind === 'mine'}>
                                {kind === 'mine' ? '내가 적은 글' : '책 속 문장'}
                                {(page || date) && <span>{page ? `p.${page}` : date}</span>}
                              </Label>
                              <div className={s.body} data-body="" dangerouslySetInnerHTML={{ __html: html }} />
                            </div>
                          </div>
                          {notes.length > 0 && (
                            <div className={s.notes} data-notes="">
                              {notes.map((note, k) => (
                                <NoteSlip key={k} note={note} first={k === 0} seed={`note:${i}:${k}`} />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              {index > 0 && (
                <button type="button" className={s.side} data-side="before" onClick={() => go(-1)} aria-label="앞 장으로 넘기기" tabIndex={-1}>
                  <SideArrow />
                </button>
              )}
              {index < count - 1 && (
                <button type="button" className={s.side} data-side="after" onClick={() => go(1)} aria-label="다음 장으로 넘기기" tabIndex={-1}>
                  <SideArrow />
                </button>
              )}
            </div>
            <header className={s.top}>
              <p>
                <strong>{title}</strong>
              </p>
              {parts.length > 1 && (
                <label className={s.part}>
                  <span>{leaf.section || '소제목 고르기'}</span>
                  <svg viewBox="0 0 20 12" aria-hidden="true">
                    <path d="M3 2.6Q6.4 7 10.2 9.6Q13.4 6.4 17 2.2" />
                  </svg>
                  <select
                    aria-label="소제목으로 옮겨 가기"
                    value={leaf.section ? parts.findLast((p) => p.i <= index)?.i : ''}
                    onChange={(e) => {
                      jump(Number(e.target.value));
                      e.target.blur();
                    }}
                  >
                    {!leaf.section && <option value="" disabled hidden />}
                    {parts.map(({ i, name }) => (
                      <option key={i} value={i}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button type="button" onClick={close} aria-label="닫기">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 5.5L19 18.5M18.6 5L5.4 19" />
                </svg>
              </button>
            </header>
            <footer className={s.foot}>
              <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="앞 장">
                <svg viewBox="0 0 40 24" aria-hidden="true">
                  <path d="M37 13q-15-5-34 0m9-10-9 10 10 8" />
                </svg>
              </button>
              <div className={s.track} style={vars({ '--at': count > 1 ? index / (count - 1) : 1 }) as CSSProperties}>
                <svg viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 6.6Q60 4.8 128 6.4T262 5.6T398 6.4" />
                </svg>
                <svg viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 6.6Q60 4.8 128 6.4T262 5.6T398 6.4" />
                </svg>
                <input type="range" min={1} max={count} value={index + 1} onChange={(e) => jump(Number(e.target.value) - 1)} aria-label="몇 번째 장" aria-valuetext={`${count}장 가운데 ${index + 1}장`} />
              </div>
              <span className={s.count}>
                {index + 1} / {count}
              </span>
              <button type="button" onClick={() => go(1)} disabled={index === count - 1} aria-label="다음 장">
                <svg viewBox="0 0 40 24" aria-hidden="true">
                  <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
                </svg>
              </button>
            </footer>
            <p className="sr-only" aria-live="polite">
              {leaf.text}
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
