import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import clsx from 'clsx';
import BrandIcon from '@/components/BrandIcon';
import CopyMail from '@/components/CopyMail';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import SocialLinks from '@/components/SocialLinks';
import { TRAITS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { SKILLS } from '@/data/resume';
import { SITE } from '@/data/site';
import { getArchive } from '@/lib/content';
import Cover from './Cover';
import NightHill from './NightHill';
import NightSky from './NightSky';
import StoryStage from './StoryStage';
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

/** 기능 제안 25건. 팀원이 직접 쓴 21건에 색을 칠합니다. */
function Proposals() {
  const rnd = seeded(12);
  return (
    <svg viewBox="0 0 250 250" className={s.dots} aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => {
        const [x, y] = [25 + (i % 5) * 50 + rnd() * 6 - 3, 25 + Math.floor(i / 5) * 50 + rnd() * 6 - 3];
        const [a, b] = [15 + rnd() * 3, 15 + rnd() * 3];
        return <path key={i} className={i < 21 ? s.theirs : undefined} d={`M${(x - a).toFixed(1)} ${y.toFixed(1)}C${(x - a).toFixed(1)} ${(y - b * 1.3).toFixed(1)} ${(x + a).toFixed(1)} ${(y - b * 1.4).toFixed(1)} ${(x + a).toFixed(1)} ${y.toFixed(1)}S${(x - a).toFixed(1)} ${(y + b * 1.4).toFixed(1)} ${(x - a).toFixed(1)} ${y.toFixed(1)}Z`} />;
      })}
    </svg>
  );
}

/** 이어지던 답변이 끊겼다가, 끊긴 자리에서 다시 이어집니다. */
function Resume() {
  return (
    <svg viewBox="0 0 360 170" className={s.resume} aria-hidden="true">
      <path pathLength={1} className={s.got} d="M14 42C48 36 74 47 108 41S150 38 176 43" />
      <path className={s.cut} d="M188 28l9 11-7 8 10 12M212 30l-5 12 8 6-6 10" />
      <path pathLength={1} className={s.more} d="M176 43C196 66 150 76 112 82S30 84 20 98S70 106 118 101S232 106 252 101" />
      <path pathLength={1} className={clsx(s.more, s.last)} d="M18 136C70 130 118 141 170 135S292 131 338 137" />
      <circle className={s.pen} r="6" cx="338" cy="137" />
    </svg>
  );
}

type N = keyof typeof TRAITS;
const PROOFS: Record<N, React.ReactNode> = {
  1: (
    <div className={clsx(s.print, s.tilt)}>
      <img src="/archive/knot/knot-home.webp" alt="회의와 문서가 모이는 knot의 팀 홈 화면" loading="lazy" decoding="async" />
      <figcaption>
        <T field="1 사진" />
      </figcaption>
    </div>
  ),
  2: (
    <>
      <p className={s.big}>
        <small>9%</small>
        <svg viewBox="0 0 40 24" role="img" aria-label="에서">
          <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
        </svg>
        26%
      </p>
      <figcaption className={s.note}>
        <T field="2 숫자" />
      </figcaption>
    </>
  ),
  3: (
    <>
      <Resume />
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
      <Proposals />
      <figcaption className={s.note}>
        <T field="5 숫자" />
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

function Aside({ n, href, label }: { n: 1 | 2 | 3 | 4; href?: string; label?: string }) {
  return (
    <p className={s.aside} data-reveal="">
      <T field={`취미 ${n}` as Field} />
      {href && (
        <>
          <br />
          <Link href={href}>{label}</Link>
        </>
      )}
    </p>
  );
}

const TOLD = ['knot', 'hanjari', 'ouch'];

export default function AboutPage() {
  preload('/about/still-cover.webp', { as: 'image', fetchPriority: 'high' });
  for (const name of ['people', 'things']) preload(`/about/ink-${name}.webp`, { as: 'image' });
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

      <StoryStage style={tornClip(undefined, 93)}>
        <Torn seed={41} side="top" over />
        <Torn seed={93} side="bottom" />
      </StoryStage>

      <section className={clsx('wrap', s.me)} id="me" aria-labelledby="me-title">
        <div className={s.meHead}>
          <div data-reveal="">
            <p className={s.name}>
              <T field="나 이름" />
            </p>
            <h2 id="me-title">
              <T field="나 제목" />
            </h2>
            <p>
              <T field="나 소개" />
            </p>
            <ul className={s.index}>
              {([1, 2, 3, 4] as const).map((n) => (
                <li key={n}>
                  <a href={`#me-${n}`} data-ph="about_trait" data-ph-trait={n}>
                    <PencilUnderline seed={`me-${n}`}>
                      <T field={`${n} 이름`} />
                    </PencilUnderline>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <figure className={clsx(s.print, s.tilt)} data-reveal="">
            <img src="/photos/yean-and-cat.webp" width={960} height={1200} alt="창가에서 삼색 고양이와 나란히 앉은 김예안" loading="lazy" decoding="async" />
          </figure>
        </div>
        <Trait n={1} />
        <Aside n={1} />
        <Trait n={2} />
        <Aside n={2} />
        <Trait n={3} />
        <Aside n={3} href="/shelf" label="서재 구경하기" />
        <Trait n={4} />
        <Aside n={4} href="/diary" label="생각들 읽기" />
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

      <section className={s.night} id="contact" aria-label="맺음말" style={tornClip(29, 64)}>
        <Torn seed={29} side="top" />
        <NightSky />
        <div className={s.closing} data-reveal="">
          <h2>
            <T field="맺음 인사" />
          </h2>
          <p>
            <T field="맺음" />
          </p>
          <CopyMail className={s.mail} data-ph="contact_email">
            <SketchFrame seed="about:mail" radius={16} className={s.mailFrame} />
            <BrandIcon id="email" size={26} />
            {SITE.links.email}
          </CopyMail>
          <SocialLinks ids={['github', 'velog', 'linkedin']} size={28} className={s.channels} />
        </div>
        <NightHill />
        <Torn seed={64} side="bottom" />
      </section>
    </div>
  );
}
