/**
 * 책장에 꽂힌 책 한 권. 책등에 제목이 세로로 적혀 있고, 마우스를 올리면 책이 쑥 올라오며
 * 기울어지고, 사이에 끼워 둔 쪽지가 튀어나와 한 줄 메모를 보여 줍니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import { vars } from '@/lib/css';
import { pencil } from '@/lib/palette';
import styles from './Spine.module.css';

type Props = {
  href: string;
  title: string;
  /** 책등 아래쪽 작은 글씨 (지은이, 글 수) */
  sub?: string;
  /** 쪽지에 적힐 한 줄 */
  note?: string;
  /** 쪽지 위 작은 머리말 */
  noteHead?: string;
  color?: string;
  /** 0.72 ~ 1 */
  height?: number;
  motif?: string;
  index?: number;
  /** 책 두께 */
  thick?: 'thin' | 'normal' | 'thick';
  ribbon?: boolean;
};

export default function Spine({ href, title, sub, note, noteHead, color, height = 0.9, motif, index = 0, thick = 'normal', ribbon }: Props) {
  const tint = pencil(color) ?? color ?? 'var(--accent)';
  const tilt = ((index * 37) % 5) - 2;
  return (
    <Link
      href={href}
      className={clsx(styles.spine, styles[thick], 'dance-on-hover')}
      style={vars({ '--tint': tint, '--h': height, '--tilt': `${tilt * 0.6}deg`, '--d': index })}
      data-reveal=""
      data-ph="shelf_book"
      data-ph-title={title}
    >
      <span className={styles.body}>
        <span className={styles.band} aria-hidden="true" />
        {motif && (
          <span className={styles.motif} aria-hidden="true">
            <Doodle name={motif} ink="#1C1B19" paper="#F3EEE3" tint="#F3EEE3" weight={6} boil="none" className="dancer" />
          </span>
        )}
        <span className={styles.title}>{title}</span>
        {sub && <span className={styles.sub}>{sub}</span>}
        <span className={clsx(styles.band, styles.bandLow)} aria-hidden="true" />
        {ribbon && <span className={styles.ribbon} aria-hidden="true" />}
      </span>
      {note && (
        <span className={styles.slip} role="note">
          {noteHead && <span className={styles.slipHead}>{noteHead}</span>}
          <span className={styles.slipText}>{note}</span>
        </span>
      )}
    </Link>
  );
}

/** 책을 세워 두는 선반. 아래에 나무 판을 깔아 줍니다. */
export function ShelfRow({ children, label, className }: { children: React.ReactNode; label?: string; className?: string }) {
  return (
    <div className={clsx(styles.row, className)}>
      <div className={styles.books}>{children}</div>
      <div className={styles.board} aria-hidden="true">
        {label && <span className={styles.boardLabel}>{label}</span>}
      </div>
    </div>
  );
}
