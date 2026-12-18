"use client";
/**
 * 일기장. 왼쪽 목차는 화면에 붙어 있고, 오른쪽은 묶음 하나만 보여 줍니다.
 * - 일기: 모든 장을 위에서 아래로 이어 붙여, 스크롤만으로 쭉 읽어 내려갑니다.
 *   장의 오른쪽 넓은 여백을 누르면 다음 일기로, 왼쪽 여백을 누르면 이전 일기로 넘어갑니다.
 *   방향키로도 넘길 수 있습니다.
 * - 블로그에 올린 회고: 목차에서 고르면 일기 자리에 회고 목록이 대신 나타납니다.
 */
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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

export type RetroGroup = { key: string; title: string; count: number };

type Tab = "diary" | "retro";

const HEAD_OFFSET = 88;

export default function DiaryBrowser({
  items,
  retroGroups,
  retroCount,
  retro,
}: {
  items: DiaryItem[];
  retroGroups: RetroGroup[];
  retroCount: number;
  retro: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("diary");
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

  // 주소에 적힌 일기나 회고 묶음으로 바로 엽니다.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash === "retro" || retroGroups.some((g) => `retro-${g.key}` === hash)) {
      setTab("retro");
      return;
    }
    if (items.some((i) => i.id === hash)) requestAnimationFrame(() => go(hash, false));
  }, [go, items, retroGroups]);

  // 스크롤하며 지금 화면 위쪽에 걸린 장을 목차에 표시합니다.
  useEffect(() => {
    if (tab !== "diary") return;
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
  }, [tab, followInList]);

  // 방향키로 넘기기. 오른쪽은 다음(아래) 일기, 왼쪽은 이전(위) 일기입니다.
  useEffect(() => {
    if (tab !== "diary") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.key === "ArrowRight") turn(1);
      else if (e.key === "ArrowLeft") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, turn]);

  const switchTab = (next: Tab) => {
    setTab(next);
    history.replaceState(null, "", next === "retro" ? "#retro" : `#${encodeURIComponent(current)}`);
    const top = (feedRef.current?.parentElement?.getBoundingClientRect().top ?? 0) + window.scrollY - HEAD_OFFSET;
    if (window.scrollY > top) window.scrollTo({ top });
    if (next === "diary") requestAnimationFrame(() => go(current, false));
  };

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
        <div className={s.tabs} role="tablist" aria-label="일기장 묶음">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "diary"}
            className={clsx(tab === "diary" && s.tabOn)}
            onClick={() => switchTab("diary")}
          >
            일기 <span className="mono">{items.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "retro"}
            className={clsx(tab === "retro" && s.tabOn)}
            onClick={() => switchTab("retro")}
          >
            블로그에 올린 회고 <span className="mono">{retroCount}</span>
          </button>
        </div>

        {tab === "diary" ? (
          <>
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
          </>
        ) : (
          <nav className={s.retroNav} aria-label="회고 묶음">
            {retroGroups.map((g) => (
              <a key={g.key} href={`#retro-${g.key}`}>
                {g.title} <span className="mono">{g.count}</span>
              </a>
            ))}
          </nav>
        )}
      </aside>

      <div className={s.main}>
        <div ref={feedRef} className={s.feed} hidden={tab !== "diary"} role="tabpanel" aria-label="일기">
          {items.map((item, i) => (
            <Fragment key={item.id}>
            {item.year !== items[i - 1]?.year && (
              <header className={clsx(s.yearStart, i === 0 && s.yearFirst)} data-year-start={item.year}>
                <span className={clsx(s.yearBig, "hand")}>{item.year}</span>
                <div>
                  {DIARY_YEARS[item.year] && <strong>{DIARY_YEARS[item.year].title}</strong>}
                  {DIARY_YEARS[item.year] && <p>{DIARY_YEARS[item.year].note}</p>}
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
        <div hidden={tab !== "retro"} role="tabpanel" aria-label="블로그에 올린 회고">
          {retro}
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
          aria-label={`이전 일기 ${newer.date}`}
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
          aria-label={`다음 일기 ${older.date}`}
          tabIndex={-1}
        >
          <span className={s.edgeHint} aria-hidden="true">→</span>
        </button>
      )}
    </article>
  );
}
