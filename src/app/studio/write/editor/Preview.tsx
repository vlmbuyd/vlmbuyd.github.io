'use client';

/**
 * 블로그 글 화면과 똑같이 그려 보는 미리보기.
 * 실제 글 페이지와 같은 렌더러(marked + shiki)와 같은 CSS 를 씁니다.
 * 이 브라우저에는 토큰과 API 키가 있으니, 그리기 전에 위험한 HTML 은 걸러 냅니다.
 */
import HashTags from '@/components/HashTags';
import SpoilerGate from '@/components/SpoilerGate';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import Thumbnail from '@/components/Thumbnail';
import type { Art } from '@/lib/art';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { readFields } from '../lib/fields';
import CardPreview from './CardPreview';
import clsx from 'clsx';
import DOMPurify from 'dompurify';
import PluckLine from '@/components/PluckLine';
import { CATEGORY_META } from '@/data/site';
import { underlineImage } from '@/lib/handmark';
import { formatDate } from '@/lib/format';
import { vars } from '@/lib/css';
import { findPage, loadPages } from '@/lib/pageIndex';
import { alignEditPosition, readPosition, type Position } from '@/lib/editPosition';
import { attachPhotoReader } from '@/scripts/photoReader';
import { imageURL } from '../lib/store';
import { DRAFT_IMAGE } from '../lib/images';
import { reviewForPost, reviewLabel, type Meta } from '../lib/frontmatter';
import ReviewHero from '../../../posts/[slug]/ReviewHero';
import { useReviewPhoto } from './ReviewFields';
import post from '../../../posts/[slug]/post.module.css';
import s from '../write.module.css';

export function minutesOf(body: string) {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/[#>*_`\-[\]()]/g, ' ');
  return Math.max(1, Math.round(text.replace(/\s+/g, '').length / 500));
}

/** 창을 닫았다 열어도 마지막에 보던 쪽에서 시작합니다. */
let lastTab: 'post' | 'card' = 'post';

type Props = {
  meta: Meta; body: string; slug: string; art: Art; series?: string;
  /** 편집기에서 읽던 자리. 미리보기의 같은 자리에서 시작합니다. */
  place: RefObject<Position | undefined>;
  /** 그려진 본문. 편집기로 돌아갈 때 읽던 자리를 여기서 찾습니다. */
  box: RefObject<HTMLDivElement | null>;
};
export default function Preview({ meta, body, slug, art, series, place, box }: Props) {
  const [tab, setTab] = useState(lastTab);
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState('');
  const first = useRef(true);
  const parts = meta.category === 'study';

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const { renderMarkdown } = await import('@/lib/markdown-shared');
        if (body.includes('<!--link:')) await loadPages();
        const out = await renderMarkdown(body, { breaks: true, parts, findPage });
        if (!alive) return;
        setHtml(
          DOMPurify.sanitize(out.html, {
            ADD_ATTR: ['target', 'loading', 'decoding', 'data-draw', 'data-count'],
            ADD_TAGS: ['details', 'summary'],
            FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed'],
          }),
        );
        setError('');
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      }
      first.current = false;
    }, first.current ? 0 : 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [parts, body]);

  // 맨 위가 잠깐 비치지 않도록 화면에 그려지기 전에 본문을 넣고 자리를 맞춥니다.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || html == null) return;
    if (!meta.spoiler) el.innerHTML = html;
    // 실제 글에서는 화면에 들어올 때 선을 긋지만, 미리보기에서는 바로 다 보여 줍니다.
    el.querySelectorAll('[data-draw]').forEach((n) => n.classList.add('is-in'));
    // 아직 올리지 않은 사진은 이 브라우저에 있는 원본으로 보여 줍니다.
    el.querySelectorAll('img').forEach(async (img) => {
      const src = img.getAttribute('src') ?? '';
      // DOMPurify가 미등록 주소 형식인 draft-image: 를 지워도 이 브라우저의 임시 사진을 찾습니다.
      let id = img.dataset.draftImage ?? '';
      if (src.startsWith(DRAFT_IMAGE)) id = src.slice(DRAFT_IMAGE.length);
      else {
        const m = src.match(new RegExp(`^/images/${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([0-9a-f]{12})\\.`));
        if (m) id = m[1];
      }
      if (!id) return;
      const url = await imageURL(id);
      if (url) img.src = url;
      else if (img.dataset.draftImage || src.startsWith(DRAFT_IMAGE)) img.classList.add(s.missing);
    });
    return attachPhotoReader(el);
  }, [html, slug, meta.spoiler, tab, box]);

  const ready = html != null;
  useLayoutEffect(() => {
    if (ready && tab === 'post' && box.current && place.current) return alignEditPosition(box.current, place.current);
  }, [ready, tab, box, place]);
  const show = (id: typeof tab) => {
    if (id === 'card' && box.current && ready) place.current = readPosition(box.current);
    setTab((lastTab = id));
  };

  const date = meta.date ? new Date(meta.date) : new Date();
  const isReview = meta.category === 'review';
  const photo = useReviewPhoto(isReview || meta.category === 'journal' ? meta.photo : undefined);
  const { keywords } = readFields(meta.extra);
  return (
    <article className={s.preview} aria-label="미리보기" data-kept={place.current?.progress ? (ready || error || tab === 'card' ? 'here' : 'wait') : undefined}>
      <div className={s.previewTabs} role="group" aria-label="미리 볼 화면">
        {([['post', '글 화면'], ['card', '목록 카드']] as const).map(([id, label]) => (
          <button key={id} type="button" id={`preview-${id}`} aria-pressed={tab === id} onClick={() => show(id)}>{label}</button>
        ))}
      </div>
      {tab === 'card' ? <CardPreview meta={meta} slug={slug} art={art} /> : <>
      {isReview ? (
        <ReviewHero
          id={slug || 'draft'}
          art={art}
          title={meta.title || '제목 없음'}
          description={meta.description}
          date={date}
          review={reviewForPost(meta)}
          back={{ label: reviewLabel(meta.review) }}
          photo={photo}
        />
      ) : (
        <header className={clsx('wrap', post.head)}>
          <div>
            <div className={post.kicker}>
              <span className={clsx('eyebrow', post.back)}>{CATEGORY_META[meta.category].label}</span>
            </div>
            <h1 className={post.title}>{meta.title || '제목 없음'}</h1>
            {meta.description && <p className={clsx(post.desc, 'muted')}>{meta.description}</p>}
            {parts && <p className={clsx(post.noteTag, 'hand')}>공부하다 끄적인 것들</p>}
            {keywords.length > 0 && <div className={post.keyword}><HashTags tags={keywords} label="키워드" /></div>}
          </div>
          <div className={clsx(post.art, !photo && post.bareArt, 'boil-on-hover')}>
            {photo ? (
              <figure className={post.photo} style={journalPhotoStyle(photo)}>
                <span className={post.tape} aria-hidden="true" />
                <img src={photo} alt="" />
              </figure>
            ) : <Thumbnail art={art} shape="wide" bare />}
          </div>
        </header>
      )}
      <div className="wrap">
        <PluckLine tone="quiet" />
      </div>
      <div className={clsx('wrap', post.body, s.previewBody, isReview && post.solo)}>
        {!isReview && (
          <aside className={post.meta}>
            <dl>
              <div>
                <dt>날짜</dt>
                <dd>
                  <time dateTime={date.toISOString()}>{formatDate(date)}</time>
                </dd>
              </div>
              <div>
                <dt>읽는 시간</dt>
                <dd>{minutesOf(body)}분</dd>
              </div>
              {series && <div><dt>시리즈</dt><dd>{series}</dd></div>}
            </dl>
            {meta.tags.length > 0 && (
              <HashTags tags={meta.tags} size="sm" className={post.tags} />
            )}
          </aside>
        )}
        <div className={clsx(post.main, 'pencil-emphasis')} style={vars({ '--underline': underlineImage(slug || 'draft') })}>
          {error && <p className={s.error}>미리보기를 그리지 못했어요. {error}</p>}
          {html == null && !error && <p className="faint">그리는 중이에요</p>}
          {meta.spoiler ? (
            <div ref={box}>{html != null && <SpoilerGate html={html} />}</div>
          ) : (
            <div className={clsx('prose', parts && 'study-parts')} ref={box} />
          )}
        </div>
      </div>
      </>}
    </article>
  );
}
