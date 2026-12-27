/** 서비스가 하는 일을 화면 녹화로 하나씩 크게 보여 줍니다. 프로젝트 페이지와 회사별 지원 페이지가 함께 씁니다. */
import { lineBreaks } from '@/components/Lines';
import Screen from '@/components/Screen';
import type { Project } from '@/lib/content';
import s from './FeatureScreens.module.css';

/** field 를 주면(features) 편집 모드에서 글을 바로 고칠 수 있습니다. */
export default function FeatureScreens({ features, field }: { features: Project['data']['features']; field?: string }) {
  const demos = features.filter((f) => f.src);
  if (demos.length === 0) return null;
  return (
    <ol className={s.features}>
      {demos.map((f, k) => (
        <li key={f.title}>
          <Screen src={f.src!} alt={f.alt ?? f.title} className={s.screen} />
          <div className={s.text}>
            <h3 data-page-field={field && `${field}.${k}.title`}>{f.title}</h3>
            <p data-page-field={field && `${field}.${k}.body`}>{lineBreaks(f.body)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
