/**
 * 누르면 Viewer 창에 자료를 펼치는 버튼과, 창에 넣을 내용(숨겨 둔 상자).
 */
import clsx from 'clsx';
import { embedSrc, type View } from '@/lib/embed';
import { vars } from '@/lib/css';
import LinkIcon from './LinkIcon';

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
  /** 질문과 답변을 나란히 펼칠 때처럼 창을 넓게 씁니다. */
  wide?: boolean;
  /** 같은 group 끼리는 창 안의 목록과 이전, 다음 버튼으로 이어 봅니다. eyebrow 가 목록의 묶음 이름이 됩니다. */
  group?: string;
  /** 목록에서 내가 올린 것으로 표시합니다. */
  mine?: boolean;
  /** 원래 자리 링크를 글자 대신 아이콘 하나로 줄입니다. */
  iconLinks?: boolean;
};

export default function ViewTrigger({ uid, view, html, href, eyebrow, title, note, byline, links = [], label = '여기서 보기', className, children, wide, group, mine, iconLinks }: Props) {
  const embed = view ? embedSrc(view, href) : undefined;
  const image = view?.type === 'image' ? view : undefined;
  if (!embed && !html && !image) return null;
  const tplId = `view-${uid}`;
  const sourceLabel =
    view?.type === 'youtube'
      ? 'YouTube에서 보기'
      : view?.type === 'pdf'
        ? 'PDF 새 창에서 열기'
        : view?.type === 'image'
          ? '원본 그림 열기'
          : href?.includes('github.com')
            ? 'GitHub에서 보기'
            : '원래 자리에서 보기';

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
      <div
        id={tplId}
        hidden
        data-wide={wide ? '' : undefined}
        data-view-group={group}
        data-nav-section={group ? eyebrow : undefined}
        data-nav-title={group ? title : undefined}
        data-nav-mine={group && mine ? '' : undefined}
      >
        <div className="v-main">
          {embed && <div className="v-embed" style={vars({ '--ratio': embed.ratio })} data-embed-src={embed.src} data-embed-title={title} />}
          {image && (
            <div className="v-image" data-zoomable="">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.src} alt={image.alt ?? title} loading="lazy" decoding="async" />
              <span className="v-image-hint hand">눌러서 크게 보기, 끌어서 둘러보기</span>
            </div>
          )}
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
            {(href ?? image?.src) && iconLinks && (
              <li>
                <a className="v-icon-link" href={href ?? image?.src} target="_blank" rel="noopener" aria-label={sourceLabel} title={sourceLabel}>
                  <LinkIcon href={href ?? image?.src} size={26} solid />
                </a>
              </li>
            )}
            {(href ?? image?.src) && !iconLinks && (
              <li>
                <a className="arrow-link" href={href ?? image?.src} target="_blank" rel="noopener">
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
