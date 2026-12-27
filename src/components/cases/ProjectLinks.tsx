/**
 * 프로젝트 소개 옆의 바로 가기. 무엇을 하러 가는지는 그림과 제목으로, 어디로 가는지는 아래 작은 글씨로 알려 줍니다.
 * 맨 앞의 실제 서비스만 바탕을 칠해 먼저 눈에 띄게 하고, 밖으로 나가는 링크와 블로그 안 링크는 화살표 방향으로 나눕니다.
 * 서비스 그림은 그리지 않고 공식 로고 파일을 씁니다. 로고 파일이 없으면 창 모양 아이콘을 둡니다.
 */
import Link from 'next/link';
import BrandIcon from '@/components/BrandIcon';
import LinkIcon, { linkKind } from '@/components/LinkIcon';
import SketchFrame from '@/components/sketch/SketchFrame';
import type { Project } from '@/lib/content';
import s from './ProjectLinks.module.css';

/** 이름에 맞춰 넓이가 다른 공식 로고 */
const LOGOS: Record<string, { src: string; width: number; height: number }> = {
  knot: { src: '/brand/knot.svg', width: 330, height: 195 },
};

type Props = {
  project: Project;
  /** 마지막 자리에 둘 것. page 는 블로그의 프로젝트 페이지, pdf 는 내려받을 파일입니다. */
  last: { kind: 'page' } | { kind: 'pdf'; href: string; file: string };
};

const ARROWS = {
  out: 'M5.2 14.6 L14.4 5.4 M7 5.2 L14.6 5.2 L14.8 12.8',
  in: 'M3.4 10 L16.2 10 M11.2 4.8 L16.4 10 L11.2 15.2',
  down: 'M10 3.4 L10 16.2 M4.8 11.2 L10 16.4 L15.2 11.2',
};

const Inside = ({ icon, title, note, arrow, seed, main }: { icon: React.ReactNode; title: string; note: string; arrow: keyof typeof ARROWS; seed: string; main?: boolean }) => (
  <>
    <SketchFrame seed={seed} radius={12} fill={main} />
    <span className={s.icon}>{icon}</span>
    <span className={s.text}>
      <strong>{title}</strong>
      <small>{note}</small>
    </span>
    <svg className={s.arrow} data-to={arrow} viewBox="0 0 20 20" aria-hidden="true">
      <path d={ARROWS[arrow]} />
    </svg>
  </>
);

export default function ProjectLinks({ project, last }: Props) {
  const { data: d, id } = project;
  const track = { 'data-ph': 'project_link', 'data-ph-project': id };
  return (
    <div className={s.box}>
      <ul className={s.links}>
        {d.links.map((l) => {
          const github = linkKind(l.href) === 'github';
          const logo = LOGOS[id];
          return (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noopener" className={s.link} data-main={!github || undefined} {...track}>
                <Inside
                  seed={`${id}-${l.label}`}
                  main={!github}
                  arrow="out"
                  title={github ? '코드 보기' : `${d.title} 써 보기`}
                  note={github ? 'GitHub' : new URL(l.href).host}
                  icon={
                    github ? (
                      <BrandIcon id="github" size={32} />
                    ) : logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img {...logo} alt="" />
                    ) : (
                      <LinkIcon kind="site" size={28} />
                    )
                  }
                />
                <span className="sr-only"> 새 창에서 열기</span>
              </a>
            </li>
          );
        })}
        <li>
          {last.kind === 'page' ? (
            <Link href={`/projects/${id}`} className={s.link}>
              <Inside seed={`${id}-page`} arrow="in" title="자세히 보기" note="프로젝트 페이지" icon={<BrandIcon id="page" size={32} />} />
            </Link>
          ) : (
            <a href={last.href} download={last.file} className={s.link} data-ph="portfolio_download" data-ph-project={id}>
              <Inside seed={`${id}-pdf`} arrow="down" title="PDF로 받기" note="포트폴리오" icon={<BrandIcon id="pdf" size={32} />} />
            </a>
          )}
        </li>
      </ul>
    </div>
  );
}
