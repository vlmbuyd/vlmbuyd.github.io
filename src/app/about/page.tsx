import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import clsx from 'clsx';
import Contact from '@/components/Contact';
import { lineBreaks } from '@/components/Lines';
import { CHAPTERS, LIKES, NUMBERS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { PRINCIPLES, SKILLS } from '@/data/resume';
import { SITE } from '@/data/site';
import { activityAnchor } from '@/lib/activity';
import { getActivities, getArchive } from '@/lib/content';
import { vars } from '@/lib/css';
import InkPortrait from './InkPortrait';
import NightHill from './NightHill';
import s from './about.module.css';

export const metadata: Metadata = {
  title: '소개',
  description: '연습장에 게임을 그리던 아이가 프로덕트 엔지니어가 되기까지, 김예안의 이야기를 처음부터 적었습니다.',
  alternates: { canonical: '/about/' },
};

const text = copy['/about'];
type Field = keyof typeof text;
const T = ({ field }: { field: Field }) => <span data-page-field={field}>{lineBreaks(text[field])}</span>;

/** 빌드할 때마다 같은 자리에 찍히도록 씨앗이 있는 난수를 씁니다. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** 손으로 찢은 종이 끝. 아래에 드러나는 면의 색으로 채우고, 찢긴 결을 따라 하얀 속지를 얇게 한 겹 더 둡니다. */
function Torn({ seed, className }: { seed: number; className?: string }) {
  const rnd = seeded(seed);
  let y = 26;
  const edge = Array.from({ length: 161 }, (_, i) => {
    y = Math.min(44, Math.max(10, y + (rnd() - 0.5) * 9));
    return [i * 9, y + (rnd() - 0.5) * 3.4] as const;
  });
  const path = (gap: (i: number) => number) => `M0 0${edge.map(([x, v], i) => `L${x} ${(v + gap(i)).toFixed(1)}`).join('')}L1440 0Z`;
  const pulp = path((i) => 2.5 + 3.5 * Math.abs(Math.sin(i * 0.37)) + rnd() * 2);
  return (
    <svg className={clsx(s.torn, className)} viewBox="0 0 1440 56" preserveAspectRatio="none" aria-hidden="true">
      <path d={pulp} className={s.pulp} />
      <path d={path(() => 0)} />
    </svg>
  );
}

const dust = (() => {
  const rnd = seeded(77);
  return Array.from({ length: 130 }, () => ({ x: (rnd() * 100).toFixed(2), y: (rnd() ** 1.25 * 88).toFixed(2), r: (0.5 + rnd() ** 3 * 1.7).toFixed(2), g: Math.floor(rnd() * 4) }));
})();

const STAR = 'M20 3C22 9 23.500 13 25 15.500C28 16 33 16 37 16.500C33 20 29.500 22.500 27.500 25C28.500 29 30 33 31 37C27 35 23 32 20 30C17 32 13 35 9.500 36.500C10.500 32 12 28.500 12.500 25C10 22.500 6.500 19.500 3 16.500C7.500 16 12 16 15 15.500C16.500 12.500 18 8 20 3Z';

export default function AboutPage() {
  for (const name of ['base', 'hair-1', 'bangs']) preload(`/about/me-${name}.webp`, { as: 'image', fetchPriority: name === 'base' ? 'high' : undefined });
  const woowa = getActivities().find((a) => a.id === 'woowacourse');
  const talkRecord = woowa?.data.records.find((r) => r.group === '발표');
  const talks = [...(woowa?.data.talk ? [{ title: woowa.data.talk.title, meta: woowa.data.talk.event }] : []), ...(talkRecord?.items ?? []).map((t) => ({ title: t.title, meta: t.meta }))];

  return (
    <div className={s.about}>
      <header className={s.cover}>
        <p className={s.word} aria-hidden="true">
          about
        </p>
        <div className={clsx('wrap', s.stage)}>
          <div className={s.hello}>
            <p className={s.hi}>
              <T field="인사" />
            </p>
            <h1>{SITE.name}입니다.</h1>
            <p className={s.lead}>
              <T field="소개" />
            </p>
          </div>
          <InkPortrait />
        </div>
        <Torn seed={41} className={s.paperEdge} />
      </header>

      <section className={s.night} aria-label="만드는 사람이 되기까지">
        <div className={s.sky} aria-hidden="true" />
        <svg className={s.dust} aria-hidden="true">
          {[0, 1, 2, 3].map((g) => (
            <g key={g} style={vars({ '--g': g })}>
              {dust.filter((d) => d.g === g).map((d) => (
                <circle key={d.x + d.y} cx={`${d.x}%`} cy={`${d.y}%`} r={d.r} />
              ))}
            </g>
          ))}
        </svg>
        <ol className={clsx('wrap', s.story)}>
          {CHAPTERS.map(({ x, links }, i) => {
            const n = i + 1;
            const next = CHAPTERS[i + 1];
            return (
              <li key={n} className={clsx(s.chapter, i % 2 === 1 && s.right)} data-draw="" style={vars({ '--x': `${x}%` })}>
                {next && (
                  <svg className={s.thread} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path d={`M${x} 0L${next.x} 100`} vectorEffect="non-scaling-stroke" />
                  </svg>
                )}
                {next && <span className={s.string} aria-hidden="true" />}
                <span className={s.star} aria-hidden="true">
                  <svg viewBox="0 0 40 40">
                    <path d={STAR} />
                  </svg>
                </span>
                <div className={s.words}>
                  <p className={s.when}>
                    <T field={`${n}장 때` as Field} />
                  </p>
                  <h2>
                    <T field={`${n}장 제목` as Field} />
                  </h2>
                  <p className={s.tale}>
                    <T field={`${n}장 이야기` as Field} />
                  </p>
                  <p className={s.doors}>
                    {links.map((l) => (
                      <Link key={l.href} href={l.href} data-ph="about_door" data-ph-to={l.href}>
                        {l.label}
                      </Link>
                    ))}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <NightHill />
        <Torn seed={93} className={s.pageEdge} />
      </section>

      <section className={clsx('wrap', s.likes)} aria-labelledby="likes-title">
        <figure className={s.photo} data-reveal="">
          <img src="/photos/yean-and-cat.webp" width={960} height={1200} alt="창가에서 삼색 고양이와 나란히 앉은 김예안" loading="lazy" />
          <figcaption>
            <T field="사진 설명" />
          </figcaption>
        </figure>
        <div>
          <h2 id="likes-title" data-reveal="">
            <T field="좋아하는 것 제목" />
          </h2>
          <ul className={s.likeList}>
            {LIKES.map(({ name, door }) => (
              <li key={name} data-reveal="">
                <strong>{name}</strong>
                <span>
                  <T field={name} />
                  {door && (
                    <Link href={door.href} className="arrow-link">
                      {door.label} <span className="arrow">→</span>
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={clsx('wrap', s.more)} aria-labelledby="more-title">
        <div className={s.moreHead} data-reveal="">
          <h2 id="more-title">
            <T field="자세히 제목" />
          </h2>
          <p>
            <T field="자세히 소개" />
          </p>
        </div>

        <div className={s.part}>
          <h3>
            <em>Numbers</em> 숫자로 보면
          </h3>
          <dl className={s.numbers}>
            {NUMBERS.map((n) => (
              <div key={n.label} data-reveal="">
                <dt>{n.label}</dt>
                <dd>
                  {n.value}
                  <small>{n.unit}</small>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={s.part}>
          <h3>
            <em>Ways</em> 일하는 방식
          </h3>
          <ol className={s.ways}>
            {PRINCIPLES.map((p) => (
              <li key={p.title} data-reveal="">
                <h4>{p.title}</h4>
                <p>{p.body}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className={s.part}>
          <h3>
            <em>Made</em> 만든 것들
          </h3>
          <ul className={s.rows}>
            {getArchive().map(({ id, data: p }) => (
              <li key={id} data-reveal="">
                <Link href={p.caseStudy ? `/projects/${id}` : '/projects'} data-ph="about_project" data-ph-project={id}>
                  <strong>{p.title}</strong>
                  <span>{lineBreaks(p.tagline)}</span>
                  <span className={clsx(s.meta, 'mono')}>{p.period}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.part}>
          <h3>
            <em>Talks</em> 나눈 이야기
          </h3>
          <ul className={s.rows}>
            {talks.map((t) => (
              <li key={t.title} data-reveal="">
                <Link href={`/activities/woowacourse/#${activityAnchor('발표')}`} className={s.talk}>
                  <strong>{t.title}</strong>
                  <span className={s.meta}>{t.meta}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.part}>
          <h3>
            <em>Tools</em> 다루는 것
          </h3>
          <dl className={s.tools}>
            {SKILLS.map((g) => (
              <div key={g.group} data-reveal="">
                <dt>{g.group}</dt>
                <dd>{g.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className={s.path} data-reveal="">
          <Link href="/#path" className="arrow-link">
            걸어온 길 보기 <span className="arrow">→</span>
          </Link>
        </p>
      </section>
      <Contact />
    </div>
  );
}
