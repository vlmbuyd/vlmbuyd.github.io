/**
 * 누르면 Viewer 창에 자료를 펼치는 버튼과, 창에 넣을 내용(숨겨 둔 상자).
 */
import clsx from 'clsx';
import { embedSrc, type View } from '@/lib/embed';
import { vars } from '@/lib/css';

type Link = { label: string; href: string; internal?: boolean };

type Props = {
  uid: string;
  view?: View;
  /** view 대신 미리 만든 HTML (스터디 답변, 정리 글) */
  html?: string;
  /** 원래 자료 주소. 새 탭에서 열기 링크로 씁니다. */
  href?: string;
  eyebrow?: string;
  title: string;
  note?: string;
  /** 문서를 쓴 사람과 날짜 */
  byline?: string;
  links?: Link[];
  label?: string;
  className?: string;
  /** 버튼 대신 줄 전체를 누를 수 있게 할 때 넣는 내용 */
  children?: React.ReactNode;
};

export default function ViewTrigger({ uid, view, html, href, eyebrow, title, note, byline, links = [], label = '여기서 보기', className, children }: Props) {
  const embed = view ? embedSrc(view, href) : undefined;
  if (!embed && !html) return null;
  const tplId = `view-${uid}`;
  const sourceLabel = view?.type === 'youtube' ? 'YouTube에서 보기' : href?.includes('github.com') ? 'GitHub에서 보기' : '원래 자리에서 보기';

  return (
    <>
      {children ? (
        <button type="button" className={clsx('view-row', className)} data-view-open={tplId} aria-haspopup="dialog">
          {children}
        </button>
      ) : (
        <button type="button" className={clsx('view-trigger', className)} data-view-open={tplId} aria-haspopup="dialog">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={view?.type === 'youtube' ? 'M6 4.5 L15.5 10 L6 15.6 Z' : 'M3 4.5 L17 4.2 L17.3 15.6 L3.2 15.8 Z M6.4 8.2 L13.8 8.1 M6.4 11.6 L11.4 11.5'} />
          </svg>
          <span>{label}</span>
        </button>
      )}
      <div id={tplId} hidden>
        <div className="v-main">
          {embed && <div className="v-embed" style={vars({ '--ratio': embed.ratio })} data-embed-src={embed.src} data-embed-title={title} />}
          {html && (
            <div className="v-doc">
              {byline && (
                <p className="v-doc-head">
                  <span className="who">@vlmbuyd</span>
                  <span>{byline}</span>
                </p>
              )}
              <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
            </div>
          )}
        </div>
        <aside className="v-side">
          {eyebrow && <span className="v-eyebrow">{eyebrow}</span>}
          <p className="v-title">{title}</p>
          {note && <p className="v-note">{note}</p>}
          <ul className="v-links">
            {href && (
              <li>
                <a className="arrow-link" href={href} target="_blank" rel="noopener">
                  {sourceLabel} <span className="arrow">↗</span>
                </a>
              </li>
            )}
            {links.map((l) => (
              <li key={l.href}>
                {l.internal ? (
                  <a className="arrow-link" href={l.href}>
                    <span className="lbl">이 블로그의 글</span>
                    {l.label} <span className="arrow">→</span>
                  </a>
                ) : (
                  <a className="arrow-link" href={l.href} target="_blank" rel="noopener">
                    {l.label} <span className="arrow">↗</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
