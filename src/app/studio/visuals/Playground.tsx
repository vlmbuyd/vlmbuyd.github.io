'use client';

import { useMemo, useState } from 'react';
import { checkDoodle, checkSketch, sketchFigure, thumbnailSvg, type Issue } from '@/lib/visuals';
import { DOODLES } from '@/lib/doodles';
import s from './visuals.module.css';

export type Example = { name: string; json: string };

function Issues({ issues }: { issues: Issue[] }) {
  if (!issues.length) return <p className={s.ok}>겹치는 곳 없음, 규칙에 맞아요.</p>;
  return (
    <ul className={s.issues}>
      {issues.map((i, k) => (
        <li key={k} data-level={i.level}>
          {i.level === 'error' ? '고칠 것' : '살펴볼 것'}: {i.message}
        </li>
      ))}
    </ul>
  );
}

/** 설계도 JSON 을 붙여 넣고 바로 그려 보는 곳 */
export default function Playground({ examples }: { examples: Example[] }) {
  const [name, setName] = useState(examples.find((e) => !e.name.startsWith('thumb-'))?.name ?? examples[0]?.name);
  const [text, setText] = useState(() => examples.find((e) => e.name === name)?.json ?? '');
  const isThumb = useMemo(() => /"strokes"\s*:/.test(text), [text]);

  const result = useMemo(() => {
    if (isThumb) {
      const r = checkDoodle(text, { update: true, library: DOODLES });
      const svg = r.strokes
        ? ['article', 'study']
            .map((category) => thumbnailSvg({ strokes: r.strokes!, seed: r.draft?.name ?? 'draft', category, color: r.draft?.color, shape: 'card' }))
            .join('')
        : '';
      return { issues: r.issues, html: svg };
    }
    const r = checkSketch(text);
    return { issues: r.issues, html: r.spec ? sketchFigure(r.spec) : '' };
  }, [text, isThumb]);

  return (
    <section className={s.card}>
      <h2>직접 그려 보기</h2>
      <div className={s.tabs} role="tablist" aria-label="예시">
        {examples.map((e) => (
          <button
            key={e.name}
            type="button"
            role="tab"
            aria-selected={e.name === name}
            onClick={() => {
              setName(e.name);
              setText(e.json);
            }}
          >
            {e.name}
          </button>
        ))}
      </div>
      <textarea className={s.code} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="그림 설계도 JSON" />
      <Issues issues={result.issues} />
      <div className={isThumb ? s.pair : 'prose'} dangerouslySetInnerHTML={{ __html: result.html }} />
    </section>
  );
}
