"use client";
/**
 * 메모 앱처럼 왼쪽에 날짜 목록, 오른쪽에 펼친 일기를 둡니다.
 * 넓은 화면에서는 목록과 본문이 각자 스크롤되어 페이지가 끝없이 길어지지 않습니다.
 * 좁은 화면에서는 고른 일기가 목록 안에서 그 자리에 펼쳐집니다.
 */
import { useEffect, useRef, useState } from "react";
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

function Sheet({
  item,
  prev,
  next,
  onPick,
}: {
  item: DiaryItem;
  prev?: DiaryItem;
  next?: DiaryItem;
  onPick: (id: string) => void;
}) {
  return (
    <article className={s.sheet} aria-labelledby={`h-${item.id}`}>
      <header className={s.sheetHead}>
        <time className="mono" dateTime={item.iso}>
          {item.date}
        </time>
        {item.when && <span>{item.when}</span>}
      </header>
      <h2
        id={`h-${item.id}`}
        className={clsx(s.sheetTitle, !item.title && "sr-only")}
      >
        {item.title ?? item.preview}
      </h2>
      <div className={s.body} dangerouslySetInnerHTML={{ __html: item.html }} />
      <nav className={s.pager} aria-label="다른 일기">
        {prev ? (
          <button
            type="button"
            onClick={() => onPick(prev.id)}
            aria-label={`이전 일기 ${prev.date}`}
          >
            ← <span className="mono">{prev.date}</span>
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button
            type="button"
            onClick={() => onPick(next.id)}
            aria-label={`다음 일기 ${next.date}`}
          >
            <span className="mono">{next.date}</span> →
          </button>
        )}
      </nav>
    </article>
  );
}

export default function DiaryBrowser({ items }: { items: DiaryItem[] }) {
  const [current, setCurrent] = useState(items[0].id);
  const listRef = useRef<HTMLDivElement>(null);
  const readerRef = useRef<HTMLDivElement>(null);
  const years = [...new Set(items.map((i) => i.year))];
  const index = items.findIndex((i) => i.id === current);
  const item = items[index];
  // 목록은 최근 것부터라, 앞 항목이 더 최근 일기입니다.
  const newer = items[index - 1];
  const older = items[index + 1];

  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (items.some((i) => i.id === id)) setCurrent(id);
  }, [items]);

  const pick = (id: string, fromPager = false) => {
    setCurrent(id);
    history.replaceState(null, "", `#${encodeURIComponent(id)}`);
    readerRef.current?.scrollTo({ top: 0 });
    if (fromPager)
      listRef.current
        ?.querySelector(`[data-id="${CSS.escape(id)}"]`)
        ?.scrollIntoView({ block: "nearest" });
  };

  const jumpYear = (y: number) => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-year="${y}"]`,
    );
    if (!el) return;
    if (window.matchMedia("(min-width: 900px)").matches)
      listRef.current!.scrollTo({ top: el.offsetTop - 4, behavior: "smooth" });
    else el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className={s.browser}>
      <div className={s.side}>
        <nav className={s.years} aria-label="연도로 가기">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              className="mono"
              onClick={() => jumpYear(y)}
            >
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
                          aria-expanded={on}
                          onClick={() => pick(i.id)}
                        >
                          <time className="mono">{i.date.slice(3)}</time>
                          <span
                            className={clsx(s.rowText, i.title && s.rowTitled)}
                          >
                            {i.title ?? i.preview}
                          </span>
                        </button>
                        {on && (
                          <div className={s.inline}>
                            <Sheet
                              item={i}
                              prev={older}
                              next={newer}
                              onPick={(id) => pick(id, true)}
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div ref={readerRef} className={s.reader} aria-live="polite">
        <Sheet
          key={item.id}
          item={item}
          prev={older}
          next={newer}
          onPick={(id) => pick(id, true)}
        />
      </div>
    </div>
  );
}
