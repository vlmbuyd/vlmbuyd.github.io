import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import clsx from 'clsx';
import BrandIcon from '@/components/BrandIcon';
import { lineBreaks } from '@/components/Lines';
import Screen from '@/components/Screen';
import SketchFrame from '@/components/sketch/SketchFrame';
import { TRAITS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { SKILLS } from '@/data/resume';
import { SITE } from '@/data/site';
import { getAlbum } from '@/lib/album';
import { getArchive } from '@/lib/content';
import { sheetUrl } from './puppet/sheets';
import Cover from './Cover';
import NightClosing from './NightClosing';
import OneScroll from './OneScroll';
import Story from './Story';
import PencilUnderline from '@/components/PencilUnderline';
import Torn, { seeded, tornClip } from './Torn';
import s from './about.module.css';

export const metadata: Metadata = {
  title: '소개',
  description: '연습장에 게임을 그리던 아이가 프로덕트 엔지니어가 되기까지, 김예안의 이야기를 처음부터 적었습니다.',
  alternates: { canonical: '/about/' },
};

const text = copy['/about'];
type Field = keyof typeof text;
const T = ({ field }: { field: Field }) => <span data-page-field={field}>{lineBreaks(text[field])}</span>;

/** 배포 직전 이틀 동안 실제로 끝낸 일 67가지 가운데 열 가지 */
const TWO_DAYS: [kind: string, tone: 'plan' | 'draw' | 'code' | 'test', what: string][] = [
  ['기획', 'plan', '전역 에러 정책에서 빠진 부분 반영'],
  ['개발', 'code', 'Sentry 연결, 오류 안내 화면 구현'],
  ['QA', 'test', 'QA 체크리스트를 E2E 테스트로 작성'],
  ['개발', 'code', '탐색 마지막 대화 복원 구현'],
  ['디자인', 'draw', 'Figma 텍스트 글꼴을 Pretendard로 변경'],
  ['기획', 'plan', '데모데이 사용성 테스트 피드백 정리'],
  ['디자인', 'draw', '약관 화면 상태와 흐름도 정리'],
  ['QA', 'test', '홈 화면 E2E 테스트 정리'],
  ['기획', 'plan', '스프린트 의사결정 확정, 문서 반영'],
  ['개발', 'code', '릴리스 PR, 버전 태그 정리'],
];

/** 기능 제안 25건을 쪽지로 붙입니다. 팀원이 쓴 21장은 색이 있고, 나머지는 비어 있습니다. */
function Notes() {
  const rnd = seeded(12);
  return (
    <svg viewBox="0 0 420 250" className={s.notes} aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => {
        const mine = i > 20;
        const [x, y] = [14 + (i % 7) * 57 + rnd() * 6, 10 + Math.floor(i / 7) * 60 + rnd() * 6];
        const [w, h] = [45 + rnd() * 4, 44 + rnd() * 4];
        const lines = Array.from({ length: 3 }, (_, k) => `M${x + 9} ${y + 14 + k * 9}q${w * 0.2} ${rnd() * 3 - 1.5} ${w * (0.36 + rnd() * 0.26)} ${rnd() * 2 - 1}`).join('');
        return (
          <g key={i} className={mine ? undefined : s.theirs} transform={`rotate(${(rnd() * 14 - 7).toFixed(1)} ${x + w / 2} ${y + h / 2})`}>
            <path d={`M${x} ${y}L${x + w} ${y + 1}L${x + w - 1} ${y + h - 10}L${x + w - 11} ${y + h}L${x + 1} ${y + h - 1}Z`} />
            <path d={`M${x + w - 1} ${y + h - 10}L${x + w - 10} ${y + h - 9}L${x + w - 11} ${y + h}${lines}`} />
          </g>
        );
      })}
    </svg>
  );
}

type N = keyof typeof TRAITS;
const PROOFS: Record<N, React.ReactNode> = {
  1: (
    <div className={clsx(s.memo, s.tilt)}>
      <figcaption>
        <T field="1 사진" />
      </figcaption>
      <ul>
        {TWO_DAYS.map(([kind, tone, what]) => (
          <li key={what}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 13q4 3 6 7Q14 9 21 4" />
            </svg>
            <b data-tone={tone}>{kind}</b>
            {what}
          </li>
        ))}
      </ul>
      <p>
        <T field="1 나머지" />
      </p>
    </div>
  ),
  2: (
    <>
      <div className={s.shot}>
        <img src="/archive/knot/record-button.webp" width={1896} height={1216} alt="바꾸기 전에는 유령과 마이크 그림만 있던 독이, 바꾼 뒤에는 채팅으로 기록 찾기와 회의 녹음하기를 알려 줍니다." loading="lazy" decoding="async" />
      </div>
      <figcaption className={s.note}>
        <T field="2 사진" />
      </figcaption>
      <p className={s.big}>
        <span className={s.what}>
          <T field="2 숫자" />
        </span>
        <small>9%</small>
        <svg viewBox="0 0 40 24" role="img" aria-label="에서">
          <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
        </svg>
        26%
      </p>
    </>
  ),
  3: (
    <>
      <Screen src="/archive/knot/knot-answer-resume.mp4" alt="AI 답변을 받다가 새로고침해도 받던 자리부터 답변이 이어지는 knot의 탐색 화면" frame="bare" className={s.shot} />
      <figcaption className={s.note}>
        <T field="3 숫자" />
      </figcaption>
    </>
  ),
  4: (
    <div className={s.phones}>
      <img src="/archive/hanjari/hanjari-home.webp" alt="동아리 분류와 최근 업데이트된 동아리가 보이는 한자리 홈 화면" loading="lazy" decoding="async" />
      <img src="/archive/ouch/ouch-interpret.webp" alt="실시간 통역을 시작할지 묻는 OUCH! 화면" loading="lazy" decoding="async" />
    </div>
  ),
  5: (
    <>
      <Notes />
      <figcaption className={s.note}>
        <T field="5 숫자" />
        <strong>
          <T field="5 팀원" />
        </strong>
      </figcaption>
    </>
  ),
  6: (
    <div className={clsx(s.print, s.tilt)}>
      <img src="/photos/functional-talk.webp" alt="크루들 앞에서 함수형 프로그래밍 맛보기를 발표하는 모습" loading="lazy" decoding="async" />
      <figcaption>
        <T field="6 사진" />
      </figcaption>
    </div>
  ),
};

function Trait({ n }: { n: N }) {
  return (
    <article className={s.trait} id={`me-${n}`}>
      <div data-reveal="">
        <p className={s.name}>
          <T field={`${n} 이름`} />
        </p>
        <h3>
          <T field={`${n} 제목`} />
        </h3>
        <p className={s.essay}>
          <T field={`${n} 이야기`} />
        </p>
        <p className={s.doors}>
          {TRAITS[n].map((l) => (
            <Link key={l.label} href={l.href} className="arrow-link" data-ph="about_door" data-ph-to={l.href}>
              {l.label} <span className="arrow">→</span>
            </Link>
          ))}
        </p>
      </div>
      <figure className={s.proof} data-reveal="">
        {PROOFS[n]}
      </figure>
    </article>
  );
}

/** 사진첩으로 들어가는 문에 세워 둘 사진. 사진첩(content/album.yaml)에 있는 사진 가운데서 고릅니다. */
const DOOR = ['/photos/review/mongolia-hill.webp', '/photos/diary-2024.webp', '/photos/wtc-level1-beach.webp', '/photos/review/mongolia-camel.webp', '/photos/diary/2023-05-27.webp', '/photos/diary-2025.webp', '/photos/diary/2023-04-17.webp'];
const door = getAlbum().photos.filter((p) => DOOR.includes(p.src)).sort((a, b) => DOOR.indexOf(a.src) - DOOR.indexOf(b.src));

const TOLD = ['knot', 'hanjari', 'ouch'];

export default function AboutPage() {
  preload('/about/still-cover.webp', { as: 'image', fetchPriority: 'high' });
  for (const name of ['people', 'things'] as const) preload(sheetUrl(name), { as: 'image' });
  return (
    <div className={s.about}>
      {/* 스크롤하면 나타나는 머리말도 표지와 같은 찢은 종이로 덮습니다. */}
      <style>{`body{--torn:clamp(30px,4vw,56px);--header-tear:calc(var(--torn) * -.7);--header-paper:var(--bg);--header-cover:1;--header-clip:${tornClip(undefined, 71).clipPath}}`}</style>
      <Cover style={tornClip(57, 93)} paper={<><Torn seed={57} side="top" /><Torn seed={93} side="bottom" /></>} label={<T field="이야기 단추" />} note={<T field="음악 안내" />}>
        <p className={s.hi}>
          <T field="인사" />
        </p>
        <h1>{SITE.name}입니다.</h1>
        <p className={s.lead}>
          <T field="소개" />
        </p>
      </Cover>

      <Story />
      <OneScroll />

      <section className={clsx('wrap', s.me)} id="me" aria-labelledby="me-title">
        <div className={s.meHead}>
          <div data-reveal="">
            <p className={s.name}>
              <T field="나 이름" />
            </p>
            <h2 id="me-title">
              <T field="나 제목" />
            </h2>
            <p className={s.essay}>
              <T field="나 이야기" />
            </p>
          </div>
          <figure className={clsx(s.print, s.tilt)} data-reveal="">
            <img src="/photos/yean-with-camera.webp" width={768} height={1024} alt="공원 광장에서 작은 카메라를 눈에 대고 사진을 찍는 김예안" loading="lazy" decoding="async" />
          </figure>
        </div>
        <Trait n={1} />
        <Trait n={2} />
        <Trait n={3} />
        <Trait n={4} />
        <div className={s.pair}>
          <Trait n={5} />
          <Trait n={6} />
        </div>

        <div className={s.rest} data-reveal="">
          <p>
            <T field="그 밖에" />
          </p>
          <ul className={s.others}>
            {getArchive()
              .filter((p) => !TOLD.includes(p.id))
              .map(({ id, data: p }) => (
                <li key={id}>
                  <Link href={p.caseStudy ? `/projects/${id}` : '/projects'} data-ph="about_project" data-ph-project={id}>
                    <PencilUnderline seed={id}>{p.title}</PencilUnderline>
                  </Link>
                </li>
              ))}
          </ul>
          <dl className={s.tools}>
            {SKILLS.map((g) => (
              <div key={g.group}>
                <dt>{g.group}</dt>
                <dd>{g.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
          <Link href="/#path" className="arrow-link">
            걸어온 길 보기 <span className="arrow">→</span>
          </Link>
        </div>
      </section>

      <section className={clsx('wrap', s.album)} aria-labelledby="album-title">
        <div className={s.albumHead} data-reveal="">
          <h2 id="album-title">
            <T field="사진첩 제목" />
          </h2>
          <Link href="/album" className="arrow-link" data-ph="about_album">
            <T field="사진첩 단추" /> <span className="arrow">→</span>
          </Link>
        </div>
        <Link href="/album" className={s.slices} aria-hidden="true" tabIndex={-1} data-ph="about_album" data-reveal="">
          {door.map((p) => (
            <img key={p.src} src={p.thumb} alt="" width={p.w} height={p.h} loading="lazy" decoding="async" />
          ))}
        </Link>
      </section>

      <NightClosing />
    </div>
  );
}
