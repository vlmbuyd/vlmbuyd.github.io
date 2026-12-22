import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { COMPOSITION, FONTS, GRAIN, LOOKS, MIN_FILL_CONTRAST, PENCILS, SPACE, STROKE, THEMES, THUMB_SIZES, VIEWPORTS, CATEGORY_PENCIL, WRITING_KEYS, type ThemeName } from '@ds/tokens';
import { DONTS, activitySvg, checkDoodle, checkSketch, contrast, sketchFigure, thumbnailSvg, toStroke, type Issue, type ThumbShape } from '@ds/visuals';
import { DOODLES } from '@/lib/doodles';
import { renderMarkdown } from '@/lib/markdown';
import { calloutMarker, foldMarker } from '@/lib/writingBoxes';
import Viewports from './Viewports';
import WritingColors from './WritingColors';
import s from './design.module.css';

// 디자인 시스템(design-system/)을 눈으로 확인하는 곳입니다. 검색에 나오지 않고 메뉴에도 없습니다.
export const metadata: Metadata = { title: '디자인 시스템', robots: { index: false, follow: false } };

type Entry = { name: string; json: Record<string, unknown> & { $why?: string; $expect?: string[]; strokes?: unknown[] } };

const DS = path.join(process.cwd(), 'design-system');
const read = (dir: string): Entry[] =>
  fs
    .readdirSync(path.join(DS, dir))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ name: f.replace(/\.json$/, ''), json: JSON.parse(fs.readFileSync(path.join(DS, dir, f), 'utf8')) }));

/** 낙서인지 본문 그림인지 보고 검사합니다. 돌려쓰기는 블로그의 낙서 모음 전체와 견줍니다. */
function inspect(e: Entry, self: boolean) {
  if (e.json.strokes) {
    const r = checkDoodle(e.json, { existing: Object.keys(DOODLES), library: DOODLES, update: self });
    return { issues: r.issues, strokes: r.strokes ?? (e.json.strokes as Parameters<typeof toStroke>[0][]).map(toStroke) };
  }
  const r = checkSketch(e.json);
  return { issues: r.issues, spec: r.spec };
}

function Issues({ issues, expect }: { issues: Issue[]; expect?: string[] }) {
  if (!issues.length) return <p className={s.ok}>검사 통과</p>;
  return (
    <ul className={s.issues}>
      {issues.map((i, k) => (
        <li key={k} data-level={i.level} data-expected={expect?.includes(i.code) ? '' : undefined}>
          <code>{i.code}</code> {i.message}
        </li>
      ))}
    </ul>
  );
}

const html = (h: string) => ({ __html: h });
const kebab = (k: string) => k.replace(/([a-z])([A-Z])/g, '$1-$2').replace(/([a-z])(\d)/g, '$1-$2').toLowerCase();

function DoodleViews({ strokes, color, seed }: { strokes: ReturnType<typeof toStroke>[]; color?: string; seed: string }) {
  return (
    <div className={s.thumbs}>
      <figure>
        <div dangerouslySetInnerHTML={html(thumbnailSvg({ strokes, seed, category: 'article', color, shape: 'card' }))} />
        <figcaption>밤하늘 카드</figcaption>
      </figure>
      <figure>
        <div dangerouslySetInnerHTML={html(thumbnailSvg({ strokes, seed, category: 'study', color, shape: 'card' }))} />
        <figcaption>종이 카드</figcaption>
      </figure>
      <figure className={s.bare}>
        <div dangerouslySetInnerHTML={html(thumbnailSvg({ strokes, seed, category: 'article', color, shape: 'wide', bare: true }))} />
        <figcaption>글 머리</figcaption>
      </figure>
    </div>
  );
}

function Example({ e, bad }: { e: Entry; bad?: boolean }) {
  const r = inspect(e, !bad);
  return (
    <article className={s.example} data-bad={bad ? '' : undefined}>
      <h4>
        {bad ? '나쁜 예' : '좋은 예'} <code>{e.name}</code>
      </h4>
      {e.json.$why && <p className={s.why}>{e.json.$why}</p>}
      {r.strokes ? (
        <DoodleViews strokes={r.strokes} color={e.json.color as string | undefined} seed={e.name} />
      ) : r.spec ? (
        <div className="prose" dangerouslySetInnerHTML={html(sketchFigure(r.spec))} />
      ) : null}
      <Issues issues={r.issues} expect={e.json.$expect} />
    </article>
  );
}

const SHAPES = Object.keys(THUMB_SIZES) as ThumbShape[];
const THEME_KEYS = Object.keys(THEMES.dark) as (keyof typeof THEMES.dark)[];
const hex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);

export default async function DesignSystemPage() {
  // 실제 글과 같은 방법으로 그려야 편집기에서 고른 색과 읽을 때의 색을 비교할 수 있습니다.
  const samples = await Promise.all(WRITING_KEYS.map(async color => {
    const { html } = await renderMarkdown([
      ...(color === 'blue' ? [] : [`> <!--quote:${color}-->`]),
      '> 깊게 파려면 좁게.',
      '',
      '> ' + calloutMarker({ kind: 'question', color }),
      '> 함수가 끝나면 지역 변수도 바로 사라질까요?',
      '',
      foldMarker({ title: '스터디에서 나눈 이야기', tag: '', color }),
      '',
      '반환한 함수가 지역 변수를 참조하면 바깥 함수의 실행이 끝난 뒤에도 그 값을 읽을 수 있습니다.',
      '',
      '<!--/fold-->',
    ].join('\n'));
    return { color, html };
  }));
  const templates = read('templates');
  const good = read('examples/good');
  const bad = read('examples/bad');
  const thumbFrame = templates.find((t) => t.name === 'thumbnail')!;
  const activityFrame = templates.find((t) => t.name === 'activity')!;
  const sketchFrames = templates.filter((t) => !t.json.strokes);
  const thumbStrokes = inspect(thumbFrame, true).strokes!;
  const activity = inspect(activityFrame, true);
  const pencilUse = (name: string) =>
    Object.entries(CATEGORY_PENCIL)
      .filter(([, list]) => list.includes(name as never))
      .map(([k]) => k)
      .join(', ');

  return (
    <div className={`wrap ${s.page}`}>
      <header className={s.head}>
        <p className={s.eyebrow}>design-system</p>
        <h1>디자인 시스템</h1>
        <p>
          블로그 화면과 그림이 함께 쓰는 토큰, 그림 틀, 좋은 예와 나쁜 예를 한 화면에 모았습니다. 값은 <code>design-system/tokens.ts</code> 에서만 바뀌고, 이 페이지는 빌드할 때마다 그 값으로 다시 그려집니다. 설계도를 직접 붙여 넣어 보려면{' '}
          <Link href="/studio/visuals/">그림 작업실</Link>로 갑니다.
        </p>
        <nav className={s.toc} aria-label="차례">
          <a href="#tokens">토큰</a>
          <a href="#writing-colors">글 블록 색상</a>
          <a href="#frames">틀</a>
          <a href="#examples">좋은 예와 나쁜 예</a>
          <a href="#rules">하지 않는 것</a>
          <a href="#viewports">화면 폭</a>
        </nav>
      </header>

      {/* ───────────── 토큰 ───────────── */}
      <section id="tokens" className={s.section}>
        <h2>토큰</h2>

        <h3>화면 색</h3>
        <p className={s.muted}>왼쪽은 어두운 화면, 오른쪽은 밝은 화면 값입니다. 숫자는 바탕(--bg)과의 밝기 대비입니다. 그림의 칠한 면(--paper-raised)은 {MIN_FILL_CONTRAST} 이상이어야 바탕에 묻히지 않습니다.</p>
        <div className={s.swatches}>
          {THEME_KEYS.map((k) => (
            <div key={k} className={s.swatch}>
              <div className={s.chips}>
                {(['dark', 'light'] as ThemeName[]).map((t) => {
                  const c = THEMES[t][k];
                  return (
                    <span key={t} className={s.chip} style={{ background: c, color: THEMES[t].text, borderColor: THEMES[t].lineStrong }}>
                      {hex(c) && k !== 'bg' ? contrast(c, THEMES[t].bg).toFixed(2) : ''}
                    </span>
                  );
                })}
              </div>
              <code>--{kebab(k)}</code>
              <small>
                {THEMES.dark[k]} / {THEMES.light[k]}
              </small>
            </div>
          ))}
        </div>

        <h3>색연필</h3>
        <p className={s.muted}>그림의 바탕 번짐, 칠한 면, 강조 선은 이 여덟 색에서만 고릅니다. AI는 이름으로만 고릅니다.</p>
        <div className={s.swatches}>
          {Object.entries(PENCILS).map(([k, c]) => (
            <div key={k} className={s.swatch}>
              <span className={s.pencil} style={{ background: c }} />
              <code>{k}</code>
              <small>
                {c}
                {pencilUse(k) ? `, ${pencilUse(k)}` : ''}
              </small>
            </div>
          ))}
        </div>

        <div className={s.writing} id="writing-colors">
          <h3>글 블록 색상</h3>
          <p className={s.muted}>색을 골라 인용문, 콜아웃, 접기가 두 모드에서 어떻게 보이는지 비교해 보세요. 기본색은 파랑입니다.</p>
          <WritingColors samples={samples} />
        </div>

        <h3>밤하늘 카드</h3>
        <p className={s.muted}>글 목록 썸네일 카드의 색입니다. 지금 카드 그대로 고정해 둡니다.</p>
        <div className={s.swatches}>
          {Object.entries(LOOKS.night).map(([k, c]) => (
            <div key={k} className={s.swatch}>
              <span className={s.pencil} style={{ background: c, boxShadow: `inset 0 0 0 1px ${THEMES.dark.lineStrong}` }} />
              <code>--night-{k}</code>
              <small>{c}</small>
            </div>
          ))}
        </div>

        <h3>선 굵기</h3>
        <div className={s.strokes}>
          {(
            [
              ['night', '밤하늘 낙서', STROKE.night],
              ['paper', '종이 낙서', STROKE.paper],
              ['activity', '활동 그림', STROKE.activity],
              ['doodle', '장식 낙서', STROKE.doodle],
              ['sketch', '본문 그림', STROKE.sketch],
              ['mark', '연필 자국', STROKE.mark],
            ] as const
          ).map(([k, label, w]) => (
            <div key={k} className={s.stroke}>
              <svg viewBox="0 0 200 24" aria-hidden="true">
                <path d="M8 12 C60 8 120 16 192 11" stroke="var(--text)" strokeWidth={w} strokeLinecap="round" fill="none" filter="url(#pencil)" />
              </svg>
              <span>
                {label} <code>{w}</code>
              </span>
            </div>
          ))}
          <p className={s.muted}>
            획마다 배율(w) {STROKE.range[0]}~{STROKE.range[1]} 만 정하고 실제 굵기는 위 값에서 나옵니다. 점선은 굵기의 {STROKE.dash.doodle.join(', ')} 배 간격입니다.
          </p>
        </div>

        <h3>종이 질감</h3>
        <div className={s.grains}>
          {(
            [
              ['pencil', '연필 결', `흔들림 ${GRAIN.pencil.scale}, 결 ${GRAIN.pencil.grain}`],
              ['pencil-mark', '작은 로고 결', `흔들림 ${GRAIN.mark.scale}, 결 ${GRAIN.mark.grain}`],
              ['pencil-fine', '아이콘 안쪽 기호 결', `흔들림 ${GRAIN.fine.scale}, 결 ${GRAIN.fine.grain}`],
              ['pencil-boil', '떨리는 결', `${GRAIN.boil.dur}에 ${GRAIN.boil.seeds.length}번`],
            ] as const
          ).map(([id, label, note]) => (
            <figure key={id}>
              <svg viewBox="0 0 160 100" aria-hidden="true">
                <g filter={`url(#${id})`}>
                  <rect x="22" y="18" width="80" height="62" rx="8" fill="var(--paper-raised)" transform="translate(3 2)" />
                  <rect x="22" y="18" width="80" height="62" rx="8" fill="none" stroke="var(--text)" strokeWidth="3" />
                  <circle cx="118" cy="50" r="20" fill="var(--accent)" opacity=".55" />
                  <circle cx="118" cy="50" r="20" fill="none" stroke="var(--text)" strokeWidth="3" />
                </g>
              </svg>
              <figcaption>
                <code>#{id}</code> {label}, {note}
              </figcaption>
            </figure>
          ))}
          <figure>
            <svg viewBox="0 0 160 100" aria-hidden="true">
              <rect width="160" height="100" fill={PENCILS.sage} />
              <ellipse cx="80" cy="50" rx="58" ry="34" fill="url(#hatch)" opacity={COMPOSITION.paper.blob.opacity} filter="url(#pencil)" />
            </svg>
            <figcaption>
              <code>#hatch</code> 색연필 빗금, {GRAIN.hatch.angle}도
            </figcaption>
          </figure>
        </div>

        <h3>글꼴</h3>
        <div className={s.fonts}>
          <p style={{ fontFamily: FONTS.sans }}>
            <code>--font-sans</code> 본문과 그림 속 상자 이름은 Pretendard 로 씁니다.
          </p>
          <p style={{ fontFamily: FONTS.hand, fontSize: 30, lineHeight: 1.1 }}>
            <code>--font-hand</code> 손글씨 메모는 나눔펜으로 짧게
          </p>
          <p style={{ fontFamily: FONTS.serif, fontSize: 30, fontStyle: 'italic' }}>
            <code>--font-serif</code> Where I grew
          </p>
          <p style={{ fontFamily: FONTS.mono, fontSize: 14 }}>
            <code>--font-mono</code> const commit = render(state)
          </p>
        </div>

        <h3>간격</h3>
        <div className={s.spaces}>
          {SPACE.map((v, i) => (
            <div key={v}>
              <span style={{ width: v }} />
              <code>--space-{i + 1}</code> {v}px
            </div>
          ))}
        </div>
      </section>

      {/* ───────────── 틀 ───────────── */}
      <section id="frames" className={s.section}>
        <h2>틀</h2>
        <p className={s.muted}>틀은 구조를 보여 주는 뼈대입니다. AI는 틀의 획과 글자를 그대로 내지 않고 글의 내용으로 새로 채웁니다. 틀 파일은 design-system/templates 에 있습니다.</p>

        <h3>썸네일</h3>
        <p className={s.muted}>
          같은 낙서가 네 가지 크기와 두 가지 결에서 어떻게 놓이는지 봅니다. 밤하늘은 짧은 변의 {Math.round(COMPOSITION.night.scale * 100)}%, 종이는 {Math.round(COMPOSITION.paper.scale * 100)}%, 글 머리는 {Math.round(COMPOSITION.bare.scale * 100)}% 크기로 놓입니다.
        </p>
        <Issues issues={inspect(thumbFrame, true).issues} />
        <div className={s.frameGrid}>
          {(['article', 'study'] as const).flatMap((category) =>
            SHAPES.map((shape) => (
              <figure key={category + shape} data-shape={shape}>
                <div dangerouslySetInnerHTML={html(thumbnailSvg({ strokes: thumbStrokes, seed: `frame-${category}`, category, color: category === 'article' ? 'blue' : 'sage', shape }))} />
                <figcaption>
                  {category === 'article' ? '밤하늘' : '종이'} {shape} {THUMB_SIZES[shape].join(' x ')}
                </figcaption>
              </figure>
            )),
          )}
          <figure className={s.bare} data-shape="wide">
            <div dangerouslySetInnerHTML={html(thumbnailSvg({ strokes: thumbStrokes, seed: 'frame-article', category: 'article', color: 'blue', shape: 'wide', bare: true }))} />
            <figcaption>글 머리 (바탕 없음, 화면 테마를 따름)</figcaption>
          </figure>
        </div>

        <h3>활동 그림</h3>
        <p className={s.muted}>
          바탕 없이 흑연색 선, 한 단계 밝은 먹색 종이, 포인트 파랑 칠. 목록은 굵기 {STROKE.activity}, 상세 머리는 {STROKE.activityDetail}.
        </p>
        <Issues issues={activity.issues} />
        <div className={s.activity}>
          <figure>
            <div dangerouslySetInnerHTML={html(activitySvg({ strokes: activity.strokes!, size: 'list' }))} />
            <figcaption>활동 목록</figcaption>
          </figure>
          <figure>
            <div dangerouslySetInnerHTML={html(activitySvg({ strokes: activity.strokes!, size: 'detail' }))} />
            <figcaption>활동 상세</figcaption>
          </figure>
          {(['summit', 'workbook', 'festival'] as const)
            .filter((m) => DOODLES[m])
            .map((m) => (
              <figure key={m}>
                <div dangerouslySetInnerHTML={html(activitySvg({ strokes: DOODLES[m], size: 'list' }))} />
                <figcaption>지금 쓰는 {m}</figcaption>
              </figure>
            ))}
        </div>

        <h3>본문 그림 여섯 종류</h3>
        <p className={s.muted}>오른쪽은 같은 그림을 휴대폰 본문 폭(340px)에 놓은 모습입니다. 글자가 11px 아래로 작아지면 검사기가 잡습니다.</p>
        <div className={s.sketches}>
          {sketchFrames.map((t) => {
            const r = inspect(t, true);
            return (
              <article key={t.name} className={s.sketchFrame}>
                <h4>
                  <code>{t.name}</code>
                </h4>
                <div className={s.sketchPair}>
                  <div className="prose" dangerouslySetInnerHTML={html(r.spec ? sketchFigure(r.spec) : '')} />
                  <div className={`prose ${s.phone}`} dangerouslySetInnerHTML={html(r.spec ? sketchFigure(r.spec) : '')} />
                </div>
                <Issues issues={r.issues} />
              </article>
            );
          })}
        </div>
      </section>

      {/* ───────────── 좋은 예와 나쁜 예 ───────────── */}
      <section id="examples" className={s.section}>
        <h2>좋은 예와 나쁜 예</h2>
        <p className={s.muted}>나쁜 예는 일부러 규칙을 어긴 설계도입니다. 검사기가 잡아야 할 코드에는 표시가 붙습니다.</p>
        <div className={s.examples}>
          {bad.map((e) => (
            <Example key={e.name} e={e} bad />
          ))}
          {good.map((e) => (
            <Example key={e.name} e={e} />
          ))}
        </div>
      </section>

      {/* ───────────── 하지 않는 것 ───────────── */}
      <section id="rules" className={s.section}>
        <h2>하지 않는 것</h2>
        <ul className={s.donts}>
          {DONTS.map((d) => (
            <li key={d.id}>
              <code>{d.id}</code>
              <span>{d.text}</span>
              <small>{d.codes.length ? d.codes.join(', ') : '눈으로 확인'}</small>
            </li>
          ))}
        </ul>
        <p className={s.muted}>자세한 설명과 좋은 예, 나쁜 예의 이유는 design-system/rules/illustration.md 에 있습니다.</p>
      </section>

      {/* ───────────── 화면 폭 ───────────── */}
      <section id="viewports" className={s.section}>
        <h2>화면 폭</h2>
        <p className={s.muted}>
          휴대폰({VIEWPORTS.phone}), 태블릿({VIEWPORTS.tablet}), PC({VIEWPORTS.desktop}) 폭으로 실제 페이지를 줄여 봅니다.
        </p>
        <Viewports widths={VIEWPORTS} />
      </section>
    </div>
  );
}
