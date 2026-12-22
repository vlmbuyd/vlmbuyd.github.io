import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import clsx from 'clsx';
import BrandIcon from '@/components/BrandIcon';
import { lineBreaks } from '@/components/Lines';
import Screen from '@/components/Screen';
import SketchFrame from '@/components/sketch/SketchFrame';
import { SAID, TRAITS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { SKILLS } from '@/data/resume';
import { SITE } from '@/data/site';
import { getArchive, getNotebook, getPosts } from '@/lib/content';
import { vars } from '@/lib/css';
import { sheetUrl } from './puppet/sheets';
import Cover from './Cover';
import LikesStage from './LikesStage';
import NightClosing from './NightClosing';
import Toon from './Toon';
import PencilUnderline from '@/components/PencilUnderline';
import Torn, { seeded, tornClip } from './Torn';
import { Yarn, YarnBall } from './Yarn';
import s from './about.module.css';
import t from './toon.module.css';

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
    <article className={s.trait} id={`me-${n}`} data-yarn={n < 5 ? '' : undefined}>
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

/** 좋아하는 일 다섯 가지. 그림은 LikesStage 가 그립니다. */
const LIKES: { n: 1 | 2 | 3 | 4 | 5; href?: string; label?: string }[] = [{ n: 1 }, { n: 2 }, { n: 3, href: '/shelf', label: '서재 구경하기' }, { n: 4, href: '/diary', label: '생각들 읽기' }, { n: 5 }];

/** 쪽지에 적을 줄. 글에 그 줄이 그대로 있을 때만 겁니다. 강조 표시는 빼고, 줄바꿈은 빈칸으로 보고 견줍니다. */
function getSaid() {
  const plain = (v: string) => v.replace(/==|\(\(|\)\)|\*\*|\\$/gm, '').replace(/\s+/g, ' ');
  return SAID.flatMap(({ post, diary, line }) => {
    const from = post ? getPosts().find((p) => p.id === post) : getNotebook().find((n) => n.id === diary);
    if (!from || !plain(from.body).includes(plain(line))) return [];
    return [{ line, title: from.data.title ?? '일기', href: post ? `/posts/${post}` : `/diary/${diary!.slice(0, 4)}/#${diary}` }];
  });
}

const TOLD = ['knot', 'hanjari', 'ouch'];

export default function AboutPage() {
  preload('/about/still-cover.webp', { as: 'image', fetchPriority: 'high' });
  for (const name of ['people', 'things'] as const) preload(sheetUrl(name), { as: 'image' });
  return (
    <div className={s.about}>
      {/* 스크롤하면 나타나는 머리말도 표지와 같은 찢은 종이로 덮습니다. */}
      <style>{`body{--torn:clamp(30px,4vw,56px);--header-tear:calc(var(--torn) * -.7);--header-paper:var(--bg);--header-cover:1;--header-clip:${tornClip(undefined, 71).clipPath}}`}</style>
      <Cover style={tornClip(57)} paper={<Torn seed={57} side="top" />} label={<T field="이야기 단추" />}>
        <p className={s.hi}>
          <T field="인사" />
        </p>
        <h1>{SITE.name}입니다.</h1>
        <p className={s.lead}>
          <T field="소개" />
        </p>
      </Cover>

      <Toon style={tornClip(undefined, 93)}>
        <Torn seed={93} side="bottom" />
      </Toon>

      <section className={clsx('wrap', s.me)} id="me" aria-labelledby="me-title">
        <Yarn />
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
            <img src="/photos/yean-and-cat.webp" width={960} height={1200} alt="창가에서 삼색 고양이와 나란히 앉은 김예안" loading="lazy" decoding="async" />
          </figure>
        </div>
        <Trait n={1} />
        <Trait n={2} />
        <Trait n={3} />
        <Trait n={4} />
        <div className={s.pair} data-yarn="">
          <Trait n={5} />
          <Trait n={6} />
        </div>

        <div className={s.rest} data-reveal="">
          <YarnBall />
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

      <section className={s.off} aria-labelledby="off-title" style={tornClip(38)}>
        <Torn seed={38} side="top" />
        <div className="wrap">
          <p className={s.name} data-reveal="">
            <T field="밖 이름" />
          </p>
          <h2 id="off-title" data-reveal="">
            <T field="밖 제목" />
          </h2>
          <LikesStage>
            {LIKES.map(({ n, href, label }) => (
              <article key={n} data-reveal="">
                <div data-cell="" className={s.cell}>
                  <img src={`/about/still-like-${n}.webp`} data-img="done" width={680} height={540} alt="" loading="lazy" decoding="async" />
                </div>
                <h3>
                  <T field={`좋아 ${n} 제목`} />
                </h3>
                <p>
                  <T field={`좋아 ${n}`} />
                </p>
                {href && (
                  <Link href={href} className="arrow-link" data-ph="about_door" data-ph-to={href}>
                    {label} <span className="arrow">→</span>
                  </Link>
                )}
              </article>
            ))}
          </LikesStage>
          <div className={s.said} data-reveal="">
            <p className={s.name}>
              <T field="적은 말 이름" />
            </p>
            <h2>
              <T field="적은 말 제목" />
            </h2>
          </div>
          <ul className={t.line} data-reveal="">
            {getSaid().map(({ line, href, title }, i) => (
              <li key={href}>
                <svg viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true">
                  {[t.yarnInk, t.yarn, t.twist].map((c) => (
                    <path key={c} className={c} d={`${i % 3 ? 'M0 7' : 'M-90 -50Q-30 3 0 7'}Q34 11 50 24Q66 11 100 7${i % 3 === 2 ? 'Q130 3 190 -50' : ''}`} />
                  ))}
                </svg>
                <Link href={href} className={t.slip} style={vars({ '--tip': `${[-1.6, 1.3, -0.8, 1.7, -1.2, 0.9][i % 6]}deg`, '--lag': `${-i * 1.7}s` })} data-ph="about_said" data-ph-to={href}>
                  <q>{line}</q>
                  <small>{title}</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <NightClosing>
        <Torn seed={29} side="top" over />
      </NightClosing>
    </div>
  );
}
