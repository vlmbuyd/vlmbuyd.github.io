/** 상자에 꽂는 카드 한 장. 실제 화면을 담고, 위쪽 가장자리에 연필로 다시 그린 로고를 세워 둡니다. */
import clsx from 'clsx';
import Doodle from '@/components/Doodle';
import ProjectLogo, { isLogo } from '@/components/ProjectLogo';
import Screen from '@/components/Screen';
import type { Project } from '@/lib/content';
import s from './work-box.module.css';

export default function WorkCard({ project }: { project: Project }) {
  const { title, cover, frame, logo, motif } = project.data;
  return (
    <>
      <span className={s.mark} aria-hidden="true">
        {isLogo(logo) ? <ProjectLogo id={logo} /> : <Doodle name={motif ?? 'pencil'} weight={4.4} />}
      </span>
      <div className={s.stage}>{cover && <Screen src={cover} alt={`${title} 화면`} frame={frame ?? 'browser'} play="hover" className={clsx(s.screen, frame === 'phone' && s.phone)} />}</div>
    </>
  );
}
