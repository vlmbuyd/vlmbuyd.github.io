import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import Thumbnail from '@/components/Thumbnail';
import { artFor } from '@/lib/art';
import { DOODLES } from '@/lib/doodles';
import { renderMarkdown } from '@/lib/markdown';
import { thumbnailSvg } from '@/lib/visuals';
import Playground, { type Example } from './Playground';
import s from './visuals.module.css';

// 블로그 그림 도구(skills/blog-visuals)를 눈으로 확인하는 곳입니다. 검색에 나오지 않고 메뉴에도 없습니다.
export const metadata: Metadata = { title: '그림 작업실', robots: { index: false, follow: false } };

/** 디자인 시스템의 좋은 예 설계도. 틀(templates)은 /studio/design 에서 봅니다. */
function examples(): Example[] {
  const dir = path.join(process.cwd(), 'design-system', 'examples', 'good');
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ name: f.replace(/\.json$/, ''), json: fs.readFileSync(path.join(dir, f), 'utf8') }));
}

export default async function VisualsPage() {
  const list = examples();
  const sketches = list.filter((e) => !e.name.startsWith('thumb-'));
  // 실제 글과 똑같이 마크다운 렌더러를 거쳐 그립니다.
  const md = sketches.map((e) => `### ${e.name}\n\n\`\`\`sketch\n${e.json}\n\`\`\``).join('\n\n');
  const { html } = await renderMarkdown(md, { headingIds: false });
  const sample = 'rendercommit';
  const art = artFor({ seed: 'react-render-commit', kind: 'article', motif: sample, color: 'lavender' });
  const paperArt = artFor({ seed: 'react-render-commit', kind: 'study', motif: sample, color: 'sage', look: 'paper' });

  return (
    <div className={`wrap ${s.desk}`}>
      <header className={s.head}>
        <h1>그림 작업실</h1>
        <p>썸네일 낙서와 본문 그림이 블로그 결대로 나오는지 보는 곳입니다. 어떤 AI가 만든 설계도든 여기 붙여 넣으면 같은 모습으로 그려지고, 겹치는 글자가 있으면 바로 알려 줍니다. 토큰과 틀, 좋은 예와 나쁜 예는 <Link href="/studio/design/">디자인 시스템</Link>에서 봅니다.</p>
      </header>

      <section className={s.card}>
        <h2>썸네일: 사이트 컴포넌트와 그림 함수 비교</h2>
        <p className={s.muted}>왼쪽은 글 목록에 쓰이는 컴포넌트, 오른쪽은 편집기와 스킬이 쓰는 thumbnailSvg 입니다. 둘이 같아야 합니다.</p>
        <div className={s.pair}>
          <Thumbnail art={art} shape="card" boil="none" />
          <div className={s.svg} dangerouslySetInnerHTML={{ __html: thumbnailSvg({ strokes: DOODLES[sample], seed: 'react-render-commit', category: 'article', color: 'lavender', shape: 'card' }) }} />
          <Thumbnail art={paperArt} shape="card" boil="none" />
          <div className={s.svg} dangerouslySetInnerHTML={{ __html: thumbnailSvg({ strokes: DOODLES[sample], seed: 'react-render-commit', category: 'study', color: 'sage', look: 'paper', shape: 'card' }) }} />
          <Thumbnail art={paperArt} shape="card" boil="none" solid />
          <div className={s.svg} dangerouslySetInnerHTML={{ __html: thumbnailSvg({ strokes: DOODLES[sample], seed: 'react-render-commit', category: 'study', color: 'sage', look: 'paper', shape: 'card', solid: true }) }} />
        </div>
      </section>

      <Playground examples={list} />

      <section className={s.card}>
        <h2>본문 그림 여섯 가지</h2>
        <p className={s.muted}>글에 ```sketch 코드 블록을 넣었을 때 실제로 보이는 모습입니다. 화면 테마를 바꾸면 그림 색도 따라 바뀝니다.</p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      </section>
    </div>
  );
}
