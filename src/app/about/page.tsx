import '@fontsource-variable/hahmlet';
import '@fontsource-variable/chivo-mono';
import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import clsx from 'clsx';
import BrandIcon from '@/components/BrandIcon';
import HandMark from '@/components/HandMark';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import { TRAITS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { SKILLS } from '@/data/resume';
import { SITE } from '@/data/site';
import { getAlbum } from '@/lib/album';
import { getArchive } from '@/lib/content';
import { sheetUrl } from './puppet/sheets';
import AlbumDoor from './AlbumDoor';
import Cover from './Cover';
import NightClosing from './NightClosing';
import OneScroll from './OneScroll';
import Story from './Story';
import Rest from '@/components/room/Rest';
import RestShelf from './RestShelf';
import { Moving, Thinking } from './Scenes';
import SelfStory, { type Shot } from './SelfStory';
import Torn, { tornClip } from './Torn';
import WorkBox from './WorkBox';
import WorkCard from './WorkCard';
import s from './about.module.css';

export const metadata: Metadata = {
  title: '소개',
  description: '연습장에 게임을 그리던 아이가 프로덕트 엔지니어가 되기까지, 김예안의 이야기를 처음부터 적었습니다.',
  alternates: { canonical: '/about/' },
};

const text = copy['/about'];
type Field = keyof typeof text;
const T = ({ field }: { field: Field }) => <span data-page-field={field}>{lineBreaks(text[field])}</span>;

/** 만드는 이야기에 앞서 어떤 사람인지 적은 긴 글. 문단마다 한 칸이고, mark 는 손으로 긋는 말, photo 는 그 문단을 읽는 동안 곁에 놓이는 사진입니다. */
const SELF: { field: Field; mark?: string; kind?: 'under' | 'circle'; photo: Shot }[] = [
  { field: '말 1', photo: { src: '/photos/yean-sheep.webp', width: 768, height: 1024, alt: '양 우리 앞에 쪼그려 앉아 양과 눈을 맞추는 김예안' } },
  { field: '말 2', mark: '나만의 한 문장', photo: { src: '/photos/yean-with-camera.webp', width: 768, height: 1024, alt: '공원 광장에서 작은 카메라를 눈에 대고 사진을 찍는 김예안' } },
  { field: '말 3', photo: { src: '/photos/diary-2023.webp', width: 724, height: 1086, alt: '나무가 우거진 돌계단에 앉아 옆을 바라보는 김예안' } },
  { field: '말 4', photo: { src: '/photos/diary/2023-05-27.webp', width: 1154, height: 1600, alt: '흐린 날 청보리밭 사이를 걷는 뒷모습' } },
  { field: '말 5', mark: '약한 모습', kind: 'circle', photo: { src: '/photos/diary-2024.webp', width: 1100, height: 1281, alt: '밤하늘의 달과 그 아래 핀 벚꽃' } },
  { field: '말 6', photo: { src: '/photos/yean-lanterns.webp', width: 768, height: 1024, alt: '붉고 흰 등이 줄지어 걸린 회랑에 가방을 메고 선 김예안' } },
];

/** 글을 고쳐 그을 말이 사라지면 표시 없이 글만 보입니다. */
function Marked({ field, mark, kind }: Omit<(typeof SELF)[number], 'photo'>) {
  const at = mark ? text[field].indexOf(mark) : -1;
  if (!mark || at < 0) return <T field={field} />;
  return (
    <span data-page-field={field}>
      {lineBreaks(text[field].slice(0, at))}
      <HandMark kind={kind} seed={mark}>{mark}</HandMark>
      {lineBreaks(text[field].slice(at + mark.length))}
    </span>
  );
}

type N = keyof typeof TRAITS;
const PROOFS: Record<N, React.ReactNode> = {
  1: <Thinking />,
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
      <Moving />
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
      <div className={clsx(s.print, s.tilt)}>
        <img src="/archive/falling/picket.webp" width={1064} height={1234} alt="축제 현장에서 주황색 티셔츠를 입고 QR 피켓을 든 채 서비스를 알리는 모습" loading="lazy" decoding="async" />
        <figcaption>
          <T field="5 사진" />
        </figcaption>
      </div>
      <p className={s.big}>
        <span className={s.what}>
          <T field="5 숫자" />
        </span>
        <T field="5 사람" />
      </p>
    </>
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

/** 위에서 이미 이야기한 프로젝트. 나머지는 모두 아래 상자에 저절로 꽂힙니다. */
const TOLD = ['knot', 'hanjari', 'ouch', 'falling'];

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
        <SelfStory
          head={
            <header className={s.selfHead} data-reveal="">
              <p className={s.name}>
                <T field="나 이름" />
              </p>
              <h2 id="me-title">
                <T field="말 제목" />
              </h2>
            </header>
          }
          paragraphs={SELF.map(({ photo, ...one }) => ({ key: one.field, text: <Marked {...one} />, photo }))}
        />
        <div className={s.meHead} data-reveal="">
          <p className={s.name}>
            <T field="나 시작" />
          </p>
          <h2>
            <T field="나 제목" />
          </h2>
          <p className={s.essay}>
            <T field="나 이야기" />
          </p>
        </div>
        <Trait n={1} />
        <Trait n={4} />
        <Trait n={5} />
        <Trait n={2} />
        <Trait n={3} />

        <div className={s.more}>
          <WorkBox
            title={<T field="그 밖에" />}
            works={getArchive()
              .filter((p) => !TOLD.includes(p.id))
              .map((p) => ({ id: p.id, title: p.data.title, tagline: p.data.tagline, href: p.data.caseStudy ? `/projects/${p.id}` : '/projects/#archive', card: <WorkCard project={p} /> }))}
          />
          <div className={s.toolbox} data-reveal="">
            <h3>
              <T field="도구" />
            </h3>
            <dl>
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
        </div>
      </section>

      <Rest name={<T field="쉼 이름" />} title={<T field="쉼 제목" />} go={<T field="쉼 단추" />}>
        <T field="쉼 이야기" />
      </Rest>
      <RestShelf title={<T field="쉼 책장" />} />

      <AlbumDoor title={<T field="사진첩 제목" />} go={<T field="사진첩 단추" />} {...getAlbum()} />

      <NightClosing />
    </div>
  );
}
