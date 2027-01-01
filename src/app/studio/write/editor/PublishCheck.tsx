'use client';

import clsx from 'clsx';
import s from './info.module.css';

/** need: 채워야 올릴 수 있는 칸. 나머지는 비워 두어도 올릴 수 있지만 채우면 좋은 칸입니다. */
export type Check = { id: string; label: string; tip: string; ok: boolean; need?: boolean; fix?: { label: string; run: () => void } };

export default function PublishCheck({ items }: { items: Check[] }) {
  const missing = items.filter((i) => i.need && !i.ok).length;
  const better = items.filter((i) => !i.need && !i.ok).length;
  return (
    <section className={s.checks} aria-label="발행 전 확인">
      <p role="status">{missing ? `${missing}가지를 채우면 올릴 수 있어요.` : better ? '바로 올릴 수 있어요. 채우면 더 좋은 칸이 남아 있어요.' : '모두 채웠어요. 바로 올릴 수 있어요.'}</p>
      <ul>
        {items.map((i) => (
          <li key={i.id} data-check={i.id} data-state={i.ok ? 'ok' : i.need ? 'need' : 'better'}>
            <i aria-hidden="true">{i.ok ? '✓' : i.need ? '!' : ''}</i>
            <span>
              <b>{i.label}</b>
              {!i.ok && <em className={clsx(i.need && s.need)}>{i.need ? '꼭 필요해요' : '채우면 좋아요'}</em>}
              <small>{i.tip}</small>
            </span>
            {i.fix && (!i.ok || ['place', 'series', 'thumb'].includes(i.id)) && <button type="button" onClick={i.fix.run}>{i.fix.label}</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
