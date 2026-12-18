import Link from 'next/link';
import clsx from 'clsx';
import PluckLine from './PluckLine';
import Mascot from './Mascot';
import SocialLinks from './SocialLinks';
import ToTop from './ToTop';
import { SITE, SITEMAP } from '@/data/site';
import s from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={s.footer}>
      <div className="wrap">
        <PluckLine tone="play" />
        <div className={s.row}>
          <Link href="/" className={s.me} aria-label="홈으로">
            <Mascot size={40} mood="still" />
            <span>
              <strong>{SITE.name}</strong>
              <span className={s.role}>{SITE.role}</span>
              <span className={s.focus}>프론트엔드에 집중</span>
            </span>
          </Link>

          <nav className={s.map} aria-label="바닥글 메뉴">
            {SITEMAP.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
          </nav>

          <SocialLinks size={28} />
        </div>
        <div className={s.bottom}>
          <p className="mono">
            © {new Date().getFullYear()} {SITE.name}
            <Link href="/diary" className={clsx(s.secret, 'hand')} title="개발 이야기가 아닌 곳">
              일기
            </Link>
          </p>
          <ToTop className={clsx(s.top, 'mono')} />
        </div>
      </div>
    </footer>
  );
}
