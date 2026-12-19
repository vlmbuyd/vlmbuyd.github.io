"use client";
/** 일기장에서는 날짜별 목차나 양쪽 여백, 방향키로 장을 넘길 수 있습니다. */
import Lines from '@/components/Lines';
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { DIARY_YEARS } from "@/data/diary";
import clsx from "clsx";
import s from "./diary.module.css";

export type DiaryItem = {
  id: string;
  year: number;
  date: string;
  iso: string;
  when?: string;
  title?: string;
  preview: string;
  html: string;
};

const HEAD_OFFSET = 88;

export default function DiaryBrowser({ items }: { items: DiaryItem[] }) {
  const [current, setCurrent] = useState(items[0].id);
  const listRef = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const jumping = useRef(0);
  const years = [...new Set(items.map((i) => i.year))];
  const index = Math.max(
    0,
    items.findIndex((i) => i.id === current),
  );

  const sheetOf = (id: string) =>
    feedRef.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(id)}"]`);

  /** 목차에서 지금 읽는 줄이 보이도록 목록만 살짝 움직입니다. */
  const followInList = useCallback((id: string) => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
    if (!list || !row || list.scrollHeight <= list.clientHeight) return;
    const top = row.offsetTop - list.offsetTop;
    if (top < list.scrollTop + 40 || top > list.scrollTop + list.clientHeight - 80)
      list.scrollTo({ top: top - list.clientHeight / 3, behavior: "smooth" });
  }, []);

  const go = useCallback(
    (id: string, smooth = true) => {
      const el = sheetOf(id);
      if (!el) return;
      setCurrent(id);
      followInList(id);
      history.replaceState(null, "", `#${encodeURIComponent(id)}`);
      // 스크롤이 끝날 때까지는 지나치는 장이 목차를 흔들지 않게 합니다.
      jumping.current = window.setTimeout(() => (jumping.current = 0), smooth ? 700 : 50);
      const y = el.getBoundingClientRect().top + window.scrollY - HEAD_OFFSET;
      window.scrollTo({ top: y, behavior: smooth ? "smooth" : "auto" });
    },
    [followInList],
  );

  const turn = useCallback(
    (step: 1 | -1) => {
      const target = items[index + step];
      if (target) go(target.id);
    },
    [go, index, items],
  );

  // 날짜 링크로 들어오면 해당 일기를 펼칩니다.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!items.some((i) => i.id === hash)) return;
    const frame = requestAnimationFrame(() => go(hash, false));
    return () => cancelAnimationFrame(frame);
  }, [go, items]);

  // 스크롤하며 지금 화면 위쪽에 걸린 장을 목차에 표시합니다.
  useEffect(() => {
    const sheets = feedRef.current?.querySelectorAll<HTMLElement>("[data-entry]");
    if (!sheets?.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (jumping.current) return;
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!hit) return;
        const id = (hit.target as HTMLElement).dataset.entry!;
        setCurrent(id);
        followInList(id);
      },
      { rootMargin: `-${HEAD_OFFSET + 10}px 0px -62% 0px` },
    );
    sheets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [followInList]);

  // 방향키로 넘기기. 오른쪽은 다음(아래) 일기, 왼쪽은 이전(위) 일기입니다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.key === "ArrowRight") turn(1);
      else if (e.key === "ArrowLeft") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn]);

  const jumpYear = (y: number) => {
    const first = items.find((i) => i.year === y);
    if (!first) return;
    go(first.id);
    // 그 해의 머리말부터 보이게 조금 더 위로 올립니다.
    const head = feedRef.current?.querySelector<HTMLElement>(`[data-year-start="${y}"]`);
    if (head) window.scrollTo({ top: head.getBoundingClientRect().top + window.scrollY - HEAD_OFFSET, behavior: "smooth" });
  };

  return (
    <div className={s.browser}>
      <aside className={s.side}>
        <nav className={s.years} aria-label="연도로 가기">
          {years.map((y) => (
            <button key={y} type="button" className="mono" onClick={() => jumpYear(y)}>
              {y}
            </button>
          ))}
        </nav>
        <div ref={listRef} className={s.list}>
          {years.map((y) => (
            <div key={y} data-year={y} className={s.yearGroup}>
              <h3 className={clsx(s.yearHead, "hand")}>{y}</h3>
              <ul>
                {items
                  .filter((i) => i.year === y)
                  .map((i) => {
                    const on = i.id === current;
                    return (
                      <li key={i.id} data-id={i.id}>
                        <button
                          type="button"
                          className={clsx(s.row, on && s.rowOn)}
                          aria-current={on || undefined}
                          onClick={() => go(i.id)}
                        >
                          <time className="mono">{i.date.slice(3)}</time>
                          <span className={clsx(s.rowText, i.title && s.rowTitled)}>
                            {i.title ?? i.preview}
                          </span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </div>
      </aside>

      <div className={s.main}>
        <div ref={feedRef} className={s.feed}>
          {items.map((item, i) => (
            <Fragment key={item.id}>
            {item.year !== items[i - 1]?.year && (
              <header className={clsx(s.yearStart, i === 0 && s.yearFirst)} data-year-start={item.year}>
                <span className={clsx(s.yearBig, "hand")}>{item.year}</span>
                <div>
                  {DIARY_YEARS[item.year] && <strong>{DIARY_YEARS[item.year].title}</strong>}
                  {DIARY_YEARS[item.year] && <p><Lines text={DIARY_YEARS[item.year].note} /></p>}
                  <span className="mono">{items.filter((x) => x.year === item.year).length}편</span>
                </div>
              </header>
            )}
            <Sheet
              item={item}
              newer={items[i - 1]}
              older={items[i + 1]}
              onTurn={(step) => {
                const target = items[i + step];
                if (target) go(target.id);
              }}
            />
            </Fragment>
          ))}
          <p className={clsx(s.feedEnd, "hand")}>여기가 첫 장입니다.</p>
        </div>
      </div>
    </div>
  );
}

/** 한 장. 양쪽 가장자리가 넘기는 자리입니다. */
function Sheet({
  item,
  newer,
  older,
  onTurn,
}: {
  item: DiaryItem;
  newer?: DiaryItem;
  older?: DiaryItem;
  onTurn: (step: 1 | -1) => void;
}) {
  return (
    <article className={s.sheet} data-entry={item.id} id={item.id} aria-labelledby={`h-${item.id}`}>
      <header className={s.sheetHead}>
        <time className="mono" dateTime={item.iso}>
          {item.date}
        </time>
        {item.when && <span>{item.when}</span>}
      </header>
      <h2 id={`h-${item.id}`} className={clsx(s.sheetTitle, !item.title && "sr-only")}>
        {item.title ?? item.preview}
      </h2>
      <div className={s.body} dangerouslySetInnerHTML={{ __html: item.html }} />
      {newer && (
        <button
          type="button"
          className={clsx(s.edge, s.edgePrev)}
          onClick={() => onTurn(-1)}
          aria-label={`이전 기록 ${newer.date}`}
          tabIndex={-1}
        >
          <span className={s.edgeHint} aria-hidden="true">←</span>
        </button>
      )}
      {older && (
        <button
          type="button"
          className={clsx(s.edge, s.edgeNext)}
          onClick={() => onTurn(1)}
          aria-label={`다음 기록 ${older.date}`}
          tabIndex={-1}
        >
          <span className={s.edgeHint} aria-hidden="true">→</span>
        </button>
      )}
    </article>
  );
}
