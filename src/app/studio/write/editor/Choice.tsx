'use client';

/**
 * 브라우저 기본 select 대신 쓰는 고르기 단추. 블로그 톤(선, 둥근 알약, 부드러운 그림자)에 맞춥니다.
 * 키보드: 열린 상태에서 ↑ ↓ 로 옮기고 Enter 로 고르고 Esc 로 닫습니다.
 */
import { useEffect, useId, useRef, useState } from 'react';
import clsx from 'clsx';
import s from './choice.module.css';

export type Option<T extends string> = { value: T; label: string; hint?: string };

export default function Choice<T extends string>({
  value,
  options,
  onChange,
  label,
  size = 'sm',
  align = 'start',
  id,
}: {
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  label: string;
  size?: 'sm' | 'md';
  align?: 'start' | 'end';
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    setHover(Math.max(0, options.findIndex((o) => o.value === value)));
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    requestAnimationFrame(() => list.current?.focus());
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, options, value]);

  const pick = (v: T) => {
    setOpen(false);
    if (v !== value) onChange(v);
    button.current?.focus();
  };

  return (
    <div ref={root} className={clsx(s.choice, s[size])}>
      <button
        ref={button}
        id={id}
        type="button"
        className={s.trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${current?.label ?? ''}`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{current?.label}</span>
        <svg className={s.chev} viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${listId}-${hover}`}
          className={clsx(s.list, align === 'end' && s.end)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHover((h) => (h + 1) % options.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHover((h) => (h - 1 + options.length) % options.length);
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pick(options[hover].value);
            } else if (e.key === 'Escape' || e.key === 'Tab') {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              button.current?.focus();
            }
          }}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={clsx(s.option, i === hover && s.hover)}
              onPointerEnter={() => setHover(i)}
              onClick={() => pick(o.value)}
            >
              <span className={s.text}>
                {o.label}
                {o.hint && <small>{o.hint}</small>}
              </span>
              {o.value === value && (
                <svg className={s.check} viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.5 6.2 5 8.5 9.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
