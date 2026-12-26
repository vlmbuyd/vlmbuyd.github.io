/**
 * 실제 화면을 기능마다 하나씩 크게 보여 줍니다. 영상 옆에 무엇을 하는 기능인지와 쓰는 순서를 적어,
 * 앱을 처음 보는 사람도 영상만 보고 짐작하지 않게 합니다. 넓은 화면에서는 영상과 글이 좌우로 번갈아 놓입니다.
 */
import { Fragment } from 'react';
import clsx from 'clsx';
import Screen from './Screen';
import { lineBreaks } from './Lines';
import s from './ScreenTour.module.css';

type Shot = {
  src: string;
  alt: string;
  title?: string;
  body?: string;
  steps: string[];
  note?: string;
  link?: { label: string; href: string };
};
type Frame = 'browser' | 'phone' | 'app' | 'bare';

/** `Tab` 처럼 감싼 말을 키보드 키 모양으로 바꿉니다. */
const keys = (text: string) => text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <kbd key={i}>{part}</kbd> : <Fragment key={i}>{part}</Fragment>));

export default function ScreenTour({ shots, frame = 'app', name }: { shots: Shot[]; frame?: Frame; name: string }) {
  const id = (i: number) => `screen-${i + 1}`;
  return (
    <>
      <nav className={s.index} aria-label="화면 목차">
        {shots.map((sh, i) => (
          <a key={sh.src} href={`#${id(i)}`}>
            <span className="hand">{i + 1}</span>
            {sh.title}
          </a>
        ))}
      </nav>
      <ol className={s.tour}>
        {shots.map((sh, i) => (
          <li key={sh.src} id={id(i)} className={s.stop}>
            <div className={s.name}>
              <span className={clsx(s.no, 'hand')} aria-hidden="true">
                {i + 1}
              </span>
              <h3 data-page-field={`shots.${i}.title`}>{sh.title}</h3>
            </div>
            <Screen src={sh.src} alt={sh.alt} frame={frame} className={s.screen} />
            <div className={s.text}>
              <p data-page-field={`shots.${i}.body`}>{lineBreaks(sh.body ?? '')}</p>
              {sh.steps.length > 0 && (
                <ol className={s.steps} aria-label="쓰는 순서">
                  {sh.steps.map((step) => (
                    <li key={step}>{keys(step)}</li>
                  ))}
                </ol>
              )}
              {sh.link && (
                <a href={sh.link.href} className={s.link} data-ph="project_link" data-ph-project={name}>
                  {sh.link.label} →
                </a>
              )}
              {sh.note && <small className={s.note}>{sh.note}</small>}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

const VIDEO = /<p>(?:<span class="img-row"[^>]*>)?<img [^>]*?src="([^"]+\.mp4)" alt="([^"]*)"[^>]*>(?:<\/span>)?<\/p>/g;

/** 본문의 `![설명](…mp4)` 자리에 같은 틀의 영상을 놓습니다. */
export function ProseWithScreens({ html, frame = 'app' }: { html: string; frame?: Frame }) {
  const parts = html.split(VIDEO);
  return (
    <div className="prose" data-page-body="">
      {parts.map((part, i) =>
        i % 3 === 0 ? (
          part.trim() && <div key={i} dangerouslySetInnerHTML={{ __html: part }} />
        ) : i % 3 === 1 ? (
          <Screen key={i} src={part} alt={parts[i + 1]} frame={frame} className={s.inline} />
        ) : null,
      )}
    </div>
  );
}
