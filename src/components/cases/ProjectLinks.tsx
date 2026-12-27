/**
 * 프로젝트 소개 옆의 바로 가기. 작은 그림과 이름만 한 줄로 두어 제목보다 먼저 눈에 띄지 않게 하고, 이름만 읽어도 어디로 가는지 알 수 있게 합니다.
 * 서비스 그림은 그리지 않고 공식 로고 파일을 씁니다. 로고 파일이 없으면 창 모양 아이콘을 둡니다.
 */
import Link from 'next/link';
import BrandIcon from '@/components/BrandIcon';
import LinkIcon, { linkKind } from '@/components/LinkIcon';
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

export default function ProjectLinks({ project, last }: Props) {
  const { data: d, id } = project;
  const track = { 'data-ph': 'project_link', 'data-ph-project': id };
  const logo = LOGOS[id];
  return (
    <ul className={s.links}>
      {d.links.map((l) => {
        const github = linkKind(l.href) === 'github';
        return (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noopener" className={s.link} {...track}>
              {github ? (
                <BrandIcon id="github" size={24} />
              ) : logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img {...logo} alt="" />
              ) : (
                <LinkIcon kind="site" size={22} />
              )}
              {github ? 'GitHub' : `${d.title} 써 보기`}
              <span className="sr-only"> 새 창에서 열기</span>
            </a>
          </li>
        );
      })}
      <li>
        {last.kind === 'page' ? (
          <Link href={`/projects/${id}`} className={s.link}>
            <BrandIcon id="page" size={24} />
            프로젝트 페이지
          </Link>
        ) : (
          <a href={last.href} download={last.file} className={s.link} data-ph="portfolio_download" data-ph-project={id}>
            <BrandIcon id="pdf" size={24} />
            PDF로 받기
          </a>
        )}
      </li>
    </ul>
  );
}
