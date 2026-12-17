'use client';
/**
 * 실제 화면을 기기 틀에 담아 보여 줍니다.
 * mp4는 화면에 들어오면 조용히 재생하고(view), 목록에서는 마우스를 올릴 때만 재생합니다(hover).
 * 움직임 줄이기 설정에서는 첫 장면만 보여 줍니다.
 */
import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import s from './Screen.module.css';

type Props = {
  src: string;
  alt: string;
  frame?: 'browser' | 'phone' | 'app' | 'bare';
  play?: 'view' | 'hover';
  eager?: boolean;
  className?: string;
};

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Screen({ src, alt, frame = 'browser', play = 'view', eager = false, className }: Props) {
  const ref = useRef<HTMLElement>(null);
  const isVideo = src.endsWith('.mp4');
  const poster = isVideo ? src.replace(/\.mp4$/, '.webp') : undefined;

  useEffect(() => {
    const el = ref.current;
    const v = el?.querySelector('video');
    if (!el || !v) return;
    if (play === 'view') {
      const io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting && !reduce()) v.play().catch(() => {});
          else v.pause();
        },
        { threshold: 0.35 },
      );
      io.observe(el);
      return () => io.disconnect();
    }
    const host = el.closest('a, [data-screen-host]') ?? el;
    const on = () => !reduce() && v.play().catch(() => {});
    const off = () => v.pause();
    host.addEventListener('pointerenter', on);
    host.addEventListener('pointerleave', off);
    return () => {
      host.removeEventListener('pointerenter', on);
      host.removeEventListener('pointerleave', off);
    };
  }, [play]);

  return (
    <figure ref={ref} className={clsx(s.screen, s[frame], className)}>
      {(frame === 'browser' || frame === 'app') && (
        <div className={clsx(s.bar, frame === 'app' && s.barApp)} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      )}
      <div className={s.glass}>
        {isVideo ? (
          <video src={src} poster={poster} muted loop playsInline preload="none" aria-label={alt} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
        )}
      </div>
    </figure>
  );
}
