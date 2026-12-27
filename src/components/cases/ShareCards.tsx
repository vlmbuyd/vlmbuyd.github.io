/**
 * 회사별 페이지 맨 아래에 작게 두는 발표, 공부, 활동 카드. 사례보다 앞서 눈에 띄지 않게 그림을 작게 두고 한 줄로만 소개합니다.
 */
import SketchFrame from '@/components/sketch/SketchFrame';
import Doodle from '@/components/Doodle';
import type { Application } from '@/lib/content';
import { vars } from '@/lib/css';
import { photoSize } from '@/lib/markdown';
import { shareCards } from './ReadCards';
import s from './ShareCards.module.css';

export default function ShareCards({ groups }: { groups: Application['data']['shares'] }) {
  return (
    <div className={s.groups}>
      {groups.map((g, k) => (
        <section key={g.title} aria-labelledby={`share-${k}`}>
          <h2 id={`share-${k}`} className={s.title}>
            {g.title}
          </h2>
          <ul className={s.cards}>
            {shareCards(g.items).map((c) => {
              const external = /^https?:/.test(c.href);
              return (
                <li key={c.href}>
                  <a href={external ? c.href : encodeURI(c.href)} {...(external && { target: '_blank', rel: 'noopener' })} className={`${s.card} boil-on-hover dance-on-hover`} style={vars({ '--tint': c.art.bg })} data-ph="project_read">
                    <SketchFrame seed={`share-${c.href}`} radius={16} className={s.frame} />
                    <span className={s.art} aria-hidden="true">
                      {c.src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.src} alt="" {...photoSize(c.src)} loading="lazy" decoding="async" />
                      ) : (
                        <Doodle name={c.art.motif} ink="var(--text)" paper="var(--paper-raised)" tint={c.art.bg} accent={c.art.bg} weight={5} boil="hover" />
                      )}
                    </span>
                    <span className={s.text}>
                      <small>{c.kind}</small>
                      <strong>
                        {c.title} <i aria-hidden="true">{external ? '↗' : '→'}</i>
                      </strong>
                      <span>{c.desc}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
