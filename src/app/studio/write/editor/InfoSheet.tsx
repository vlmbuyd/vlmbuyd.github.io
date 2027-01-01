'use client';

/** 글 정보. 분류마다 쓰는 칸만 골라 보여 주고, 칸마다 블로그 어디에 쓰이는지 적어 둡니다. */
import { useState, type ReactNode } from 'react';
import { CATEGORY_META } from '@/data/site';
import { PENCILS } from '@ds/tokens';
import Thumbnail from '@/components/Thumbnail';
import type { Art } from '@/lib/art';
import { CATEGORIES, type Category } from '@/lib/schema';
import { readFields, withAlsoIn, withKeywords, withOrder } from '../lib/fields';
import { reviewLabel, type Meta } from '../lib/frontmatter';
import { seriesOf, type Place } from '../lib/place';
import type { Settled } from '../lib/publishSeries';
import Choice from './Choice';
import PhotoPick from './PhotoPick';
import ReviewFields from './ReviewFields';
import Sheet from './Sheet';
import s from './info.module.css';
import w from '../write.module.css';

const COLOR: Record<string, string> = { blue: '파랑', sky: '하늘', sage: '세이지 초록', ochre: '황토', rose: '장미', lavender: '연보라', clay: '벽돌', oat: '귀리' };
/** 날짜는 한국 시각으로 보고, 바꿀 때는 날만 적습니다. */
const dayOf = (date?: string) => (date && !Number.isNaN(Date.parse(date)) ? new Date(date).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) : '');

function Row({ label, hint, children }: { label: string; hint: ReactNode; children: ReactNode }) {
  return (
    <div className={s.row} role="group" aria-label={label}>
      <h3>{label}</h3>
      <div className={s.value}>{children}</div>
      <p>{hint}</p>
    </div>
  );
}

type Props = {
  meta: Meta;
  draftId: string;
  art: Art;
  place?: string;
  /** 발행한 글은 주소가 이미 정해져 자리를 옮기지 않습니다. */
  published: boolean;
  unplaced: boolean;
  onChange: (patch: Partial<Meta>) => void;
  onOrder: (order?: number) => void;
  /** 서재의 시리즈. 이미 올린 글은 분류와 주소를 그대로 둔 채 시리즈만 고릅니다. */
  series: Place[];
  /** 시리즈를 바꾸고 새 회차를 돌려줍니다. */
  onSeries: (series?: string) => number | undefined;
  /** 그대로 올리면 저절로 들어갈 시리즈 */
  joins?: Settled;
  onPlace: () => void;
  onThumb: () => void;
  onError: (m: string) => void;
  onClose: () => void;
};

export default function InfoSheet({ meta, draftId, art, place, published, unplaced, series: shelf, joins, onChange, onOrder, onSeries, onPlace, onThumb, onError, onClose }: Props) {
  const { category } = meta;
  const { keywords, alsoIn } = readFields(meta.extra);
  const { series, seriesOrder } = seriesOf(meta.extra);
  const [words, setWords] = useState(keywords.join(', '));
  const [order, setOrder] = useState(String(seriesOrder ?? ''));
  const lists = CATEGORIES.filter((c) => c !== category && (c === 'article' || c === 'journal' || c === alsoIn?.category));
  return (
    <Sheet title="글 정보" onClose={onClose}>
      <p className={w.hint}>{unplaced ? '아직 올릴 자리를 정하지 않았어요. 자리를 정하면 그 글에 맞는 칸이 나와요.' : `${category === 'review' ? reviewLabel(meta.review) : CATEGORY_META[category].label}에 쓰는 칸만 모았어요. 비워 두어도 되는 칸은 비워 두면 돼요.`}</p>
      <div className={s.info}>
        <Row label="자리" hint={published ? '이미 올린 글이라 분류만 바꿀 수 있어요.' : '블로그에서 이 글이 놓일 곳이에요.'}>
          {published ? (
            <Choice id="info-category" label="분류" value={category} options={CATEGORIES.map((c) => ({ value: c, label: c === 'review' ? reviewLabel(meta.review) : CATEGORY_META[c].label }))} onChange={(v) => onChange({ category: v })} />
          ) : (
            <button type="button" id="info-place" onClick={onPlace}>{unplaced ? '자리 정하기' : place ?? CATEGORY_META[category].label}</button>
          )}
        </Row>

        {!unplaced && (series || category !== 'review') && (
          <Row label="시리즈와 회차" hint={series ? '시리즈 안에서 이 글이 놓일 순서예요.' : joins ? `그대로 두면 올릴 때 ${joins.place.label} ${joins.order}번째 글로 들어가요.` : '이어지는 글이면 시리즈에 넣을 수 있어요.'}>
            {published && (
              <Choice id="info-series" label="시리즈" value={series ?? ''} options={[{ value: '', label: '넣지 않기' }, ...shelf.map((p) => ({ value: p.series!, label: p.label }))]} onChange={(v) => setOrder(String(onSeries(v || undefined) ?? ''))} />
            )}
            {series ? (
              <>
                {!published && <b>{place ?? series}</b>}
                <input
                  id="info-order" className={s.short} inputMode="decimal" aria-label="회차" placeholder="회차" value={order}
                  onChange={(e) => {
                    setOrder(e.target.value);
                    const n = Number(e.target.value);
                    if (!e.target.value.trim() || (Number.isFinite(n) && n > 0)) onOrder(n || undefined);
                  }}
                />
                <span>번째 글</span>
              </>
            ) : !published && <button type="button" onClick={onPlace}>시리즈 고르기</button>}
          </Row>
        )}

        {(category === 'article' || category === 'study' || keywords.length > 0) && !unplaced && (
          <Row label="키워드" hint="글의 핵심 낱말이에요. 글 머리와 서재의 노트 목록에 보여요. 쉼표로 나눠 적어요.">
            <input id="info-keywords" aria-label="키워드" placeholder="예: 불변성, 순수 함수" value={words} onChange={(e) => {
              setWords(e.target.value);
              onChange({ extra: withKeywords(meta.extra, e.target.value.split(',')) });
            }} />
          </Row>
        )}

        {category === 'review' && !unplaced && (
          <Row label="작품 정보" hint="별점과 대표 사진은 비워 두어도 돼요. 스포일러를 켜면 본문을 가린 채로 보여 줘요.">
            <ReviewFields meta={meta} draftId={draftId} onChange={onChange} onError={onError} onNext={() => {}} />
          </Row>
        )}

        {category !== 'review' && !unplaced && (
          <Row label="썸네일 사진" hint="목록 카드와 글 머리에 낙서 대신 보여요. 없으면 낙서가 나와요.">
            <PhotoPick id="info-photo" label="사진" value={meta.photo} draftId={draftId} onChange={(photo) => onChange({ photo })} onError={onError} />
          </Row>
        )}

        {!unplaced && (
          <Row label="썸네일 낙서와 색" hint={meta.photo ? '카드에는 올린 사진이 보이고, 책꽂이의 쪽지에는 이 낙서가 보여요.' : '목록 카드와 글 머리에 보이는 그림이에요. 고르지 않으면 태그에 맞춰 정해져요.'}>
            <span className={s.thumb}><Thumbnail art={art} boil="none" /></span>
            <button type="button" id="info-thumb" onClick={onThumb}>낙서 바꾸기</button>
            <span className={s.colors} role="group" aria-label="썸네일 색">
              {Object.entries(PENCILS).map(([name, value]) => (
                <button key={name} type="button" aria-label={COLOR[name] ?? name} title={COLOR[name] ?? name} aria-pressed={meta.color === name} style={{ background: value }} onClick={() => onChange({ color: meta.color === name ? undefined : name })} />
              ))}
            </span>
          </Row>
        )}

        {!unplaced && (category === 'review' || alsoIn) && (
          <Row label="다른 목록에도 놓기" hint="글은 하나인데 카드만 다른 목록에도 함께 놓여요. 그 목록에서만 쓸 사진도 고를 수 있어요.">
            <Choice id="info-also" label="다른 목록" value={alsoIn?.category ?? ''} options={[{ value: '' as Category | '', label: '놓지 않기' }, ...lists.map((c) => ({ value: c as Category | '', label: CATEGORY_META[c].label }))]} onChange={(v) => onChange({ extra: withAlsoIn(meta.extra, v ? { ...alsoIn, category: v } : undefined) })} />
            {alsoIn && <PhotoPick id="info-also-photo" label="그 목록의 사진" value={alsoIn.photo} draftId={draftId} onChange={(photo) => onChange({ extra: withAlsoIn(meta.extra, { ...alsoIn, photo }) })} onError={onError} />}
          </Row>
        )}

        <Row label="날짜" hint={category === 'review' ? '작품을 본 날로 적으면 처음 화면의 최근 글에는 오르지 않아요. 비워 두면 발행한 날이 돼요.' : '비워 두면 발행한 날이 돼요. 목록은 이 날짜 순서로 놓여요.'}>
          <input id="info-date" className={s.date} type="date" aria-label="날짜" value={dayOf(meta.date)} onChange={(e) => (e.target.value || !published) && onChange({ date: e.target.value || undefined })} />
          {meta.date && !published && <button type="button" onClick={() => onChange({ date: undefined })}>비우기</button>}
        </Row>
      </div>
    </Sheet>
  );
}

export const orderPatch = (extra: string, order?: number) => ({ extra: withOrder(extra, order) });
