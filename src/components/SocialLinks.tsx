import clsx from 'clsx';
import BrandIcon, { type BrandId } from './BrandIcon';
import CopyMail from './CopyMail';
import { SITE } from '@/data/site';
import s from './SocialLinks.module.css';

const ALL: { id: BrandId; label: string; href: string }[] = [
  { id: 'github', label: 'GitHub', href: SITE.links.github },
  { id: 'velog', label: 'velog 블로그', href: SITE.links.velog },
  { id: 'linkedin', label: 'LinkedIn', href: SITE.links.linkedin },
  { id: 'email', label: `메일 주소 복사 (${SITE.links.email})`, href: SITE.links.email ? `mailto:${SITE.links.email}` : '' },
];

/** 손으로 그린 연락처 아이콘을 글자 없이 나란히 둡니다. 이름은 툴팁과 스크린 리더로 읽히고, 메일은 주소를 복사합니다. */
export default function SocialLinks({ ids = ['github', 'velog', 'linkedin', 'email'], size = 30, className }: { ids?: BrandId[]; size?: number; className?: string }) {
  const items = ids.map((id) => ALL.find((l) => l.id === id)).filter((l): l is (typeof ALL)[number] => !!l && !!l.href);
  return (
    <ul className={clsx(s.list, className)}>
      {items.map((l) => {
        const external = l.href.startsWith('http');
        if (l.id === 'email')
          return (
            <li key={l.id}>
              <CopyMail className={s.link} title={l.label} data-ph="social_email">
                <BrandIcon id={l.id} size={size} />
              </CopyMail>
            </li>
          );
        return (
          <li key={l.id}>
            <a
              href={l.href}
              className={s.link}
              aria-label={l.label}
              title={l.label}
              data-ph={`social_${l.id}`}
              {...(external ? { target: '_blank', rel: 'noopener me' } : {})}
            >
              <BrandIcon id={l.id} size={size} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
