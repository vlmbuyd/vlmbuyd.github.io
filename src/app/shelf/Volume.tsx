import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import { artFor, type Series } from '@/lib/content';
import { personalSeries } from '@/lib/shelf';
import s from './library.module.css';

export default function Volume({ series, number }: { series: Series; number?: number }) {
  const { kind, title, motif, color } = series.data;
  const art = artFor({ seed: series.id, kind, motif, color, look: personalSeries(series) ? 'night' : 'paper' });
  return (
    <div className={clsx(s.volume, art.look === 'night' && s.night)}>
      <Thumbnail art={art} shape="cover" />
      <span className={s.number}>{number ? 'VOL. ' + String(number).padStart(2, '0') : 'SERIES'}</span>
      <span className={s.label}>{title}</span>
    </div>
  );
}
