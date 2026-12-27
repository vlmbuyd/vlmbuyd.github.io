/** 사례 옆에 놓는 화면, 그림, 앞뒤 비율 막대. paper 는 PDF 용으로, 영상 대신 첫 장면을 놓습니다. */
import clsx from 'clsx';
import Screen from '@/components/Screen';
import { vars } from '@/lib/css';
import { sketchSvg } from '@ds/visuals/sketch';
import type { PartMedia } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import WorkflowMap from './WorkflowMap';
import s from './CaseMedia.module.css';

type Media = PartMedia;

/** 흐름도처럼 가로로 긴 그림은 옆 칸에 두면 글자를 읽을 수 없어, 위에 넓게 놓습니다. */
export function isWide({ src, diagram }: Media) {
  if (diagram) return true;
  const { width, height } = src ? photoSize(src) : {};
  return !!width && !!height && width / height > 2.5;
}

/** 단계마다 앞(회색)과 뒤(포인트 색)를 한 줄씩 견줍니다. 숫자를 모두 적어 막대를 못 봐도 표로 읽힙니다. */
function Compare({ data, title }: { data: NonNullable<Media['compare']>; title: string }) {
  return (
    <table className={s.compare}>
      <caption className="sr-only">{title}</caption>
      <thead>
        <tr>
          <th scope="col" className="sr-only">
            단계
          </th>
          <th scope="col">
            <i className={s.before} aria-hidden="true" />
            {data.before}
          </th>
          <th scope="col">
            <i className={s.after} aria-hidden="true" />
            {data.after}
          </th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            <td>
              <i className={s.before} style={vars({ '--v': r.before })} aria-hidden="true" />
              <span>{r.before}%</span>
            </td>
            <td>
              <i className={s.after} style={vars({ '--v': r.after })} aria-hidden="true" />
              <span>{r.after}%</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function CaseMedia({ media, field, paper, className }: { media: Media; field?: string; paper?: boolean; className?: string }) {
  const { alt = '', compare, caption, spec, diagram } = media;
  const src = diagram ? undefined : media.src;
  const video = src?.endsWith('.mp4');
  const still = video ? src!.replace(/\.mp4$/, '.webp') : src;
  return (
    <figure className={clsx(s.media, className)}>
      {spec && <div className={s.sketch} dangerouslySetInnerHTML={{ __html: sketchSvg(spec) }} />}
      {diagram && <WorkflowMap alt={alt} paper={paper} />}
      {compare && <Compare data={compare} title={caption} />}
      {src && video && !paper && <Screen src={src} alt={alt} className={s.screen} />}
      {src && (!video || paper) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={still} alt={alt} {...photoSize(still!)} loading={paper ? 'eager' : 'lazy'} decoding="async" className={s.still} />
      )}
      <figcaption data-page-field={field && !spec && `${field}.caption`}>{caption}</figcaption>
    </figure>
  );
}
