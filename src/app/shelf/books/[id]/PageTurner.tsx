'use client';
/**
 * 서평을 한 장에 한 문장씩, 화면 가득 책 넘기듯 보는 창.
 * - 글은 따로 받지 않습니다. 단추를 누르는 순간 아래에 펼쳐진 서평(ReadingFlow)에서 그대로 옮겨 오고, 나누는 기준은 src/lib/sentences.ts 에 있습니다.
 * - 구절에 달아 둔 메모는 그 구절의 마지막 문장 옆에 함께 펼칩니다. 구절 없이 쓴 서평은 그 글도 한 문장씩 넘깁니다.
 * - 종이 양옆 여백이나 아래 단추를 누르거나, 옆으로 스크롤하거나, 방향키로 넘깁니다. 휴대폰에서는 화면 양쪽을 톡 누르거나 밉니다. 밀 때는 종이가 손가락을 따라오고, 놓으면 넘어가거나 제자리로 돌아옵니다.
 * - 닫으면 읽던 자리의 페이지로 돌아오고, 다시 열면 보던 장부터 이어집니다.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import clsx from 'clsx';
import SketchFrame from '@/components/sketch/SketchFrame';
import { vars } from '@/lib/css';
import { lockPage, openLayer, type Layer } from '@/lib/historyLayer';
import { isGap, sentenceSpans } from '@/lib/sentences';
import { sideWheel } from '@/lib/sideWheel';
import { track } from '@/scripts/analytics';
import { PENCILS } from '@ds/tokens';
import { PENCIL_FILTERS } from '@ds/visuals/pencil';
import s from './pages.module.css';

type Note = { html: string; date?: string };
type Leaf = { kind: 'quote' | 'mine'; html: string; text: string; section: string; page: string; date?: string; note?: Note };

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

/** 문단 하나를 문장별 HTML 로 나눕니다. 굵은 글과 손으로 그은 표시는 문장이 갈려도 양쪽에 남습니다. */
function sentencesOf(p: HTMLElement) {
  const at: [Text, number][] = [];
  let text = '';
  const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n instanceof Text) {
      for (let i = 0; i < n.length; i++) at[text.length + i] = [n, i];
      text += n.data.replace(/\s/g, ' ');
    } else if (n.nodeName === 'BR') text += '\n';
  }
  return sentenceSpans(text).map(([a, b]) => {
    const range = document.createRange();
    range.setStart(...at[a]);
    range.setEnd(at[b - 1][0], at[b - 1][1] + 1);
    let piece: Node = range.cloneContents();
    let up = range.commonAncestorContainer;
    if (up instanceof Text) up = up.parentNode!;
    for (; up !== p; up = up.parentNode!) {
      const wrap = up.cloneNode(false);
      wrap.appendChild(piece);
      piece = wrap;
    }
    const box = document.createElement('p');
    box.appendChild(piece);
    return { html: box.innerHTML, text: text.slice(a, b) };
  });
}

function collect(): Leaf[] {
  const leaves: Leaf[] = [];
  let section = '';
  let quoted: Element | null = null; // 방금 문장을 옮겨 온 구절이 있는 칸
  let gap: { html: string; text: string } | null = null; // 줄임표만 적은 줄은 다음 문장 앞에 붙입니다
  document.querySelectorAll<HTMLElement>('[data-reading-flow] [data-leaf]').forEach((el) => {
    const kind = el.dataset.leaf;
    if (kind === 'head') {
      section = el.textContent?.trim() ?? '';
      return;
    }
    const entry = el.closest<HTMLElement>('[data-entry]');
    const paras = [...el.querySelectorAll<HTMLElement>('p')];
    if (kind === 'mine' && entry && entry === quoted) {
      leaves[leaves.length - 1].note = { html: paras.map((p) => p.outerHTML).join(''), date: el.dataset.date };
      return;
    }
    const page = el.querySelector('[data-page-mark]')?.textContent?.trim() ?? '';
    for (const piece of paras.flatMap(sentencesOf)) {
      if (isGap(piece.text)) {
        gap = piece;
        continue;
      }
      const { html, text } = gap ? { html: `${gap.html}<br>${piece.html}`, text: `${gap.text}\n${piece.text}` } : piece;
      gap = null;
      leaves.push({ kind: kind === 'mine' ? 'mine' : 'quote', html, text, section, page, date: el.dataset.date });
      if (kind === 'quote') quoted = entry;
    }
    const last = leaves[leaves.length - 1];
    if (gap && last) last.html += `<br>${(gap as { html: string }).html}`;
    gap = null;
  });
  return leaves;
}

/** 글이 길수록 글자를 조금씩 줄여 한 장에 담습니다. */
const sizeOf = ({ text }: Leaf) => {
  const n = text.replace(/\s/g, '').length;
  return n <= 22 ? 's' : n <= 52 ? 'm' : n <= 96 ? 'l' : 'xl';
};

const Pen = ({ date }: { date?: string }) => (
  <div className={s.pen}>
    <svg aria-hidden="true" viewBox="0 0 28 28">
      <path d="m3 23 2-7L19 2q4-1 6 5L11 21l-8 2zm2-7 6 5m5-16 6 5M3 26q4-3 11-1t12-1" />
    </svg>
    {date}
  </div>
);

/** 양옆 여백의 손잡이. 생각들의 옆 손잡이처럼 위아래로 짧은 선을 긋고 가운데에 화살표를 둡니다. */
const SideArrow = () => (
  <svg viewBox="0 0 40 190" aria-hidden="true">
    <path d="M20.4 4Q18.8 26 20.6 52M19.8 138Q21.2 162 19.6 186" />
    <path d="M4 96q14-5 32-1M27 84l9 11-10 9" />
  </svg>
);

type Turn = { dir: 1 | -1; leaf: HTMLElement; under: HTMLElement; p: number; raf: number; moved: boolean };

export default function PageTurner({ title }: { title: string }) {
  const [leaves, setLeaves] = useState<Leaf[] | null>(null);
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
  at.current = index;
  const count = leaves?.length ?? 0;

  // ── 열고 닫기 ──
  const hide = useCallback(() => {
    const d = dialog.current;
    if (!d?.open || d.dataset.out !== undefined) return;
    if (turn.current) cancelAnimationFrame(turn.current.raf);
    turn.current = null;
    const done = () => {
      d.close();
      delete d.dataset.out;
      setLeaves(null);
      layer.current?.unlock();
      layer.current = null;
      trigger.current?.focus({ preventScroll: true });
    };
    d.dataset.out = '';
    if (calm()) done();
    else setTimeout(done, 240);
  }, []);
  const close = useCallback(() => {
    layer.current?.layer.close();
    hide();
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

  // 실제 사이트에서 먼저 확인하는 동안에는 주소 끝에 ?pages 를 붙였을 때만 단추를 보여 줍니다.
  useEffect(() => {
    if (new URLSearchParams(location.search).has('pages')) trigger.current!.hidden = false;
  }, []);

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

  // 새로 펼친 장은 늘 첫 줄부터 보여 줍니다.
  useLayoutEffect(() => {
    pages.current.get(index)?.querySelector('[data-scroll]')?.scrollTo(0, 0);
  }, [index]);

  useEffect(() => {
    if (!leaves) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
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
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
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
  return (
    <>
      <button ref={trigger} type="button" className={s.trigger} onClick={open} aria-haspopup="dialog" hidden data-pages-trigger="">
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
                  const { kind, html, page, date, note } = leaves[i];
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
                      data-note={note ? '' : undefined}
                      inert={i !== index}
                      tabIndex={-1}
                    >
                      <SketchFrame seed={`leaf:${i % 7}`} radius={12} fill className={s.edge} />
                      <svg className={s.stitch} viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M6 5L5.6 13M6.3 21L5.8 29M5.7 38L6.2 46M6.2 54L5.7 62M5.8 71L6.3 79M6.1 87L5.7 95" />
                      </svg>
                      <div className={s.sheet} data-scroll="">
                        <div className={s.inner}>
                          <div className={clsx(s.words, kind === 'mine' && s.own)}>
                            {kind === 'mine' && <Pen date={date} />}
                            <p dangerouslySetInnerHTML={{ __html: html }} />
                            {page && <span className={s.folio}>p.{page}</span>}
                          </div>
                          {note && (
                            <aside className={s.note} aria-label="내가 적은 글">
                              <SketchFrame seed={`note:${i}`} kind="vline" className={s.noteLine} />
                              <svg className={s.thread} viewBox="0 0 80 42" aria-hidden="true">
                                <path pathLength={1} d="M3 32Q20 37 36 17C47 2 29 5 34 18Q41 34 75 15M63 13L76 15 71 27" />
                              </svg>
                              <Pen date={note.date} />
                              <div dangerouslySetInnerHTML={{ __html: note.html }} />
                            </aside>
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
                {leaf.section && <span>{leaf.section}</span>}
              </p>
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
