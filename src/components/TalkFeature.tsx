'use client';
import { lineBreaks } from '@/components/Lines';
/**
 * 발표 영상을 이 페이지에서 바로 재생합니다.
 * 처음에는 썸네일만 두고, 누르면 그 자리에서 영상으로 바뀝니다.
 * 옆에는 발표 설명과 함께 읽을 글을 둡니다.
 */
import { useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { track } from '@/scripts/analytics';
import '@/styles/talk.css';
import LinkIcon, { linkKind } from './LinkIcon';

type RelLink = { label: string; href: string; internal?: boolean };
type Props = { title: string; event: string; youtube: string; description: string; points?: string[]; related?: RelLink[] };

/** 누르면 그 자리에서 재생되는 영상. `.talk` 안에 둡니다. */
export function TalkPlayer({ title, youtube, poster = `https://i.ytimg.com/vi/${youtube}/hqdefault.jpg` }: { title: string; youtube: string; poster?: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className={clsx('player', playing && 'is-playing')}>
      {!playing && (
        <button
          type="button"
          className="poster"
          aria-label={`${title} 영상 재생`}
          onClick={() => {
            track('talk_play', { video: youtube, page: location.pathname });
            setPlaying(true);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt="" loading="lazy" decoding="async" width={480} height={360} />
          <span className="play" aria-hidden="true">
            <svg viewBox="0 0 64 64">
              <path d="M32 6 C48 5 59 16 58 32 C58 47 47 58 32 58 C16 59 6 48 6 32 C5 17 17 6 32 6 Z" className="ring" />
              <path d="M26 21 L44 32 L26 43.5 Z" className="tri" />
            </svg>
          </span>
          <span className="hint hand">여기서 바로 볼 수 있어요</span>
        </button>
      )}
      {playing && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0&modestbranding=1`}
          title={`${title} 발표 영상`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
    </div>
  );
}

export default function TalkFeature({ title, event, youtube, description, points = [], related = [] }: Props) {
  const watch = `https://www.youtube.com/watch?v=${youtube}`;
  return (
    <section className="talk" data-reveal="">
      <TalkPlayer title={title} youtube={youtube} />
      <div className="side">
        <span className="eyebrow">{event}</span>
        <h3 data-page-field="talk.title">{title}</h3>
        <p className="desc" data-page-field="talk.description">{lineBreaks(description)}</p>
        {points.length > 0 && (
          <ul className="points">
            {points.map((p, i) => (
              <li key={p} data-page-field={`talk.points.${i}`}>{lineBreaks(p)}</li>
            ))}
          </ul>
        )}
        <ul className="talk-links">
          <li>
            <a className="talk-link" href={watch} target="_blank" rel="noopener">
              <LinkIcon kind="youtube" size={22} />
              <span className="tl-text">
                <span className="tl-kind">발표 영상</span>
                <span className="tl-title">YouTube에서 보기</span>
              </span>
              <span className="arrow">↗</span>
            </a>
          </li>
          {related.map((l) => {
            const kind = linkKind(l.href);
            // "블로그 글: 제목"처럼 적은 이름은 갈래와 제목으로 나눠 보여 줍니다.
            const [head, ...rest] = l.label.split(': ');
            const title = rest.length ? rest.join(': ') : l.label;
            const tag = rest.length ? head : kind === 'project' ? '프로젝트' : kind === 'post' || kind === 'velog' ? '블로그 글' : '자료';
            const inner = (
              <>
                <LinkIcon kind={kind} size={22} />
                <span className="tl-text">
                  <span className="tl-kind">{tag}</span>
                  <span className="tl-title">{title.replace(/ 프로젝트$/, '')}</span>
                </span>
                <span className="arrow">{l.internal || l.href.startsWith('/') ? '→' : '↗'}</span>
              </>
            );
            return (
              <li key={l.href}>
                {l.internal || l.href.startsWith('/') ? (
                  <Link className="talk-link" href={l.href}>
                    {inner}
                  </Link>
                ) : (
                  <a className="talk-link" href={l.href} target="_blank" rel="noopener">
                    {inner}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
