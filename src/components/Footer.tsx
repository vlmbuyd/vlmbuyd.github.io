import Link from 'next/link';
import clsx from 'clsx';
import PluckLine from './PluckLine';
import Mascot from './Mascot';
import BrandIcon, { type BrandId } from './BrandIcon';
import ToTop from './ToTop';
import { SITE, SITEMAP } from '@/data/site';
import s from './Footer.module.css';

const links = [
  { id: 'github', label: 'GitHub', href: SITE.links.github },
  { id: 'velog', label: 'velog', href: SITE.links.velog },
  { id: 'linkedin', label: 'LinkedIn', href: SITE.links.linkedin },
  { id: 'email', label: '메일', href: SITE.links.email ? `mailto:${SITE.links.email}` : '' },
  { id: 'rss', label: 'RSS', href: '/rss.xml' },
].filter((l) => l.href) as { id: BrandId; label: string; href: string }[];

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
              <span className={clsx(s.role, 'mono')}>{SITE.role}</span>
            </span>
          </Link>

          <nav className={s.map} aria-label="바닥글 메뉴">
            {SITEMAP.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
          </nav>

          <ul className={s.icons}>
            {links.map((l) => {
              const external = l.href.startsWith('http');
              return (
                <li key={l.id}>
                  <a href={l.href} className={s.icon} data-brand={l.id} aria-label={l.label} title={l.label} target={external ? '_blank' : undefined} rel={external ? 'noopener' : undefined}>
                    <BrandIcon id={l.id} size={19} />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <div className={s.bottom}>
          <p className="mono">
            © {new Date().getFullYear()} {SITE.name}
            <Link href="/notebook" className={clsx(s.secret, 'hand')} title="개발 이야기가 아닌 곳">
              공책
            </Link>
          </p>
          <ToTop className={clsx(s.top, 'mono')} />
        </div>
      </div>
    </footer>
  );
}
