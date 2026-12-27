/**
 * 프로젝트를 나타내는 그림. 색을 옅게 깐 무대 위에 실제 화면을 놓고, 연필로 다시 그린 로고를 귀퉁이에 붙입니다.
 * 프로젝트 탭의 카드와 지원 포트폴리오의 카드가 함께 써서 어디서나 같은 모양으로 보입니다.
 * 카드 전체를 감싼 링크에 손을 올리면 화면과 로고가 살짝 들립니다.
 */
import clsx from 'clsx';
import type { Project } from '@/lib/content';
import Screen from './Screen';
import ProjectLogo, { isLogo } from './ProjectLogo';
import Doodle from './Doodle';
import s from './ProjectVisual.module.css';

export default function ProjectVisual({ project, eager, className }: { project: Project; eager?: boolean; className?: string }) {
  const { title, cover, frame, logo, motif } = project.data;
  return (
    <div className={clsx(s.visual, frame === 'phone' && s.isPhone, className)}>
      <div className={s.stage}>
        {cover ? <Screen src={cover} alt={`${title} 화면`} frame={frame === 'phone' ? 'phone' : frame === 'app' ? 'app' : frame === 'bare' ? 'bare' : 'browser'} play="hover" eager={eager} className={s.screen} /> : <div className={s.blank} />}
      </div>
      <span className={clsx(s.sticker, motif === 'hanyangi' && s.mascot)} aria-hidden="true">
        {isLogo(logo) ? <ProjectLogo id={logo} className="dancer" /> : <Doodle name={motif ?? 'pencil'} className="dancer" weight={4.4} />}
      </span>
    </div>
  );
}
