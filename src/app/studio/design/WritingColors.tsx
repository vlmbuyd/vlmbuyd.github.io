'use client';

import { useState } from 'react';
import { WRITING_COLORS, writingColor, type WritingColor } from '@ds/tokens';
import s from './design.module.css';

type Sample = { color: WritingColor; html: string };

export default function WritingColors({ samples }: { samples: Sample[] }) {
  const [sample, setSample] = useState(samples[0]);
  const { color, html } = sample;

  return (
    <>
      <div className={s.writingTools}>
        <div className={s.tabs} role="group" aria-label="글 블록 색상">
          {samples.map(item => (
            <button type="button" key={item.color} aria-pressed={color === item.color} onClick={() => setSample(item)}>
              <span aria-hidden="true" style={{ background: `var(--writing-${item.color})` }} />
              {WRITING_COLORS[item.color]}
            </button>
          ))}
        </div>
        <code>--writing-{color}</code>
      </div>
      <div className={s.writingPair}>
        {(['dark', 'light'] as const).map(theme => (
          <div key={theme} data-writing-theme={theme} className={s.writingSample}>
            <div className={s.writingLabel}>
              <h4>{theme === 'dark' ? '다크 모드' : '라이트 모드'}</h4>
              <code>{writingColor(theme, color).toUpperCase()}</code>
            </div>
            <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        ))}
      </div>
    </>
  );
}
