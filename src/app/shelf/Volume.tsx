import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import { artFor, type Series } from '@/lib/content';
import { personalSeries } from '@/lib/shelf';
import VolumeArt from './VolumeArt';
import s from './library.module.css';

export default function Volume({ series, number }: { series: Series; number?: number }) {
  const { kind, title, motif, color } = series.data;
  const personal = personalSeries(series);
  return (
    <div className={clsx(s.volume, personal && s.night)}>
      {kind === 'study' || ['velog-knot', 'velog-react'].includes(series.id) ? (
        <VolumeArt id={series.id} />
      ) : (
        <Thumbnail art={artFor({ seed: series.id, kind, motif, color, look: personal ? 'night' : 'paper' })} shape="cover" />
      )}
      <span className={s.number}>{number ? 'VOL. ' + String(number).padStart(2, '0') : 'SERIES'}</span>
      <span className={s.label}>{title}</span>
    </div>
  );
}
