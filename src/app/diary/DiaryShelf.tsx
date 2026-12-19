'use client';

import { useLayoutEffect, useState } from 'react';
import JournalRail, { type RailEntry } from '../shelf/JournalRail';

export default function DiaryShelf({ albums }: { albums: RailEntry[] }) {
  const [start, setStart] = useState(albums.length - 1);
  useLayoutEffect(() => {
    function followHash() {
      const hash = location.hash.slice(1);
      // 연도별 페이지로 나누기 전 공유한 /diary/#2021-05-15-2 같은 주소입니다.
      const year = hash.match(/^(\d{4})-\d\d-\d\d/)?.[1];
      const entry = albums.find((a) => !a.empty && a.id === year);
      if (entry) {
        location.replace(entry.href + location.hash);
        return;
      }
      const index = albums.findIndex((a) => !a.empty && a.id === hash);
      if (index >= 0) setStart(index);
    }
    followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, [albums]);

  return (
    <JournalRail
      key={start}
      entries={albums}
      kind="year"
      noun="연도"
      track="diary_year_open"
      initialIndex={start}
      onVisit={(id) => history.replaceState(history.state, '', '#' + id)}
    />
  );
}
