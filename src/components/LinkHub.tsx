'use client';
/**
 * 늘어선 링크를 버튼 하나로 모아 둔 자리. 버튼에는 무엇이 들었는지 작은 아이콘을 겹쳐 보여 줍니다.
 * - 마우스는 올리면 열리고, 버튼에서 카드로 옮겨 가는 동안 닫히지 않게 조금 기다립니다. 누르면 마우스가 떠나도 열려 있습니다.
 * - 손가락은 누르면 열리고, 키보드는 Enter 나 Space 로 엽니다. Esc 나 바깥을 누르면 닫힙니다.
 * 인쇄할 때는 버튼 대신 링크를 모두 펼쳐 보여 줍니다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import BrandIcon, { type BrandId } from './BrandIcon';
import CopyLink from './CopyLink';
import LinkIcon, { type LinkKind } from './LinkIcon';
import SketchFrame from './sketch/SketchFrame';
import s from './LinkHub.module.css';

/** 연락처는 id(회사 표시), 글과 프로젝트는 kind(문서, 상자, 영상 그림)로 아이콘을 고릅니다. */
export type HubLink = { label: string; note: string; href: string } & ({ id: BrandId } | { kind: LinkKind });

const Icon = ({ link, size }: { link: HubLink; size: number }) =>
  'id' in link ? <BrandIcon id={link.id} size={size} /> : <LinkIcon kind={link.kind} size={size} />;

const iconOf = (l: HubLink) => ('id' in l ? l.id : l.kind);

/** 버튼과 카드 사이를 지나갈 시간(ms) */
const GRACE = 240;
/** 카드가 화면 끝에서 떨어져 있을 거리(px) */
const EDGE = 16;

/** quiet 는 본문 사이에 두는 작은 버튼. 둘레의 `data-hub-area` 에 마우스를 올리면 버튼이 또렷해집니다. */
export default function LinkHub({ label, links, quiet, className }: { label: string; links: HubLink[]; quiet?: boolean; className?: string }) {
  // 같은 아이콘은 버튼에 한 번만 겹칩니다.
  const stack = links.filter((l, i) => links.findIndex((x) => iconOf(x) === iconOf(l)) === i);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // hover 는 마우스가 떠나면 닫히고, pin 은 직접 닫을 때까지 열려 있습니다.
  const [mode, setMode] = useState<'closed' | 'hover' | 'pin'>('closed');
  const [shift, setShift] = useState(0);
  const [up, setUp] = useState(false);
  const open = mode !== 'closed';

  const wait = (then: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(then, ms);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // 카드가 오른쪽 화면 밖으로 나가면 넘친 만큼 왼쪽으로 당깁니다.
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      if (!root.current || !card.current) return;
      const right = root.current.getBoundingClientRect().left + card.current.offsetWidth;
      setShift(Math.min(0, document.documentElement.clientWidth - EDGE - right));
      // 아래에 자리가 없고 위에는 있으면 위로 엽니다.
      const { top, bottom } = root.current.getBoundingClientRect();
      const need = card.current.offsetHeight + EDGE;
      setUp(bottom + need > window.innerHeight && top - need > 0);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (card.current?.contains(document.activeElement)) button.current?.focus();
      setMode('closed');
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setMode('closed');
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={clsx(s.root, quiet && s.quiet, className)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && wait(() => setMode((m) => (m === 'closed' ? 'hover' : m)), 70)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && wait(() => setMode((m) => (m === 'hover' ? 'closed' : m)), GRACE)}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setMode('closed')}
    >
      <button
        ref={button}
        type="button"
        className={s.button}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label}: ${links.map((l) => l.label).join(', ')}`}
        onClick={() => {
          clearTimeout(timer.current);
          setMode((m) => (m === 'pin' ? 'closed' : 'pin'));
        }}
        data-ph="portfolio_links"
      >
        <span className={s.stack} aria-hidden="true">
          {stack.map((l) => (
            <Icon key={iconOf(l)} link={l} size={quiet ? 24 : 26} />
          ))}
        </span>
        <span>{label}</span>
        <svg className={s.arrow} viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.4 5.8 C5.2 7.4 6.6 9 8 10.8 C9.4 8.8 10.9 7.2 12.7 5.6" />
        </svg>
      </button>
      <div ref={card} id={id} className={s.card} data-open={open || undefined} data-up={up || undefined} inert={!open} style={vars({ '--shift': `${shift}px` })}>
        <SketchFrame seed={label} radius={14} fill drawn={open} />
        <ul>
          {links.map((l) => {
            const external = /^https?:/.test(l.href);
            return (
              <li key={l.href}>
                <a href={l.href} {...(external ? { target: '_blank', rel: 'noopener' } : { onClick: () => setMode('closed') })} data-ph={quiet ? 'portfolio_proof' : undefined}>
                  <Icon link={l} size={quiet ? 22 : 30} />
                  <span>
                    <strong>{l.label}</strong>
                    <small>{l.note}</small>
                  </span>
                </a>
                {!quiet && <CopyLink url={l.href} name={l.label} className={s.copy} />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
