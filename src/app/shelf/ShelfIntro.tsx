/**
 * 서재의 머리. 프로젝트 페이지와 같은 순서(작은 영문 꼬리표, 영문 한 줄, 한글 이름, 소개)로 이곳이 어떤 곳인지 먼저 알려 줍니다.
 * 생각들(/diary)도 서재의 한 칸이라 같은 머리를 씁니다. 소개 글은 page-copy.json 의 /shelf 한 곳에 있고, 편집 모드에서는 서재에서만 고칩니다.
 */
import CosmosBackdrop from '@/components/CosmosBackdrop';
import { lineBreaks } from '@/components/Lines';
import copy from '@/data/page-copy.json';
import s from './library.module.css';

export default function ShelfIntro({ editable }: { editable?: boolean }) {
  return (
    <header className={s.head}>
      <CosmosBackdrop scene="shelf" />
      <span className="eyebrow">Shelf</span>
      <h1>
        <span className={s.headLine}>Things I&apos;ve kept.</span>
        <span className={s.headName}>서재</span>
      </h1>
      <p className="muted" data-page-field={editable ? '소개' : undefined}>
        {lineBreaks(copy['/shelf']['소개'])}
      </p>
    </header>
  );
}
