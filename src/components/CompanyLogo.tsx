'use client';
/**
 * 회사가 공개한 로고 파일을 원래 비율과 색 그대로 보여 줍니다. 어두운 화면에서도 색이 묻히지 않게 밝은 종이 위에 둡니다.
 * 로고를 그리거나 색을 바꾸지 않습니다. 파일이 없거나 읽지 못하면 회사 이름을 글자로 보여 줍니다.
 */
import { useCallback, useState } from 'react';
import clsx from 'clsx';
import s from './CompanyLogo.module.css';

export default function CompanyLogo({ src, name, className }: { src?: string; name: string; className?: string }) {
  const [broken, setBroken] = useState<string>();
  // 화면이 붙기 전에 이미 읽기에 실패한 그림은 onError 가 오지 않으므로 처음에 한 번 확인합니다.
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && !img.naturalWidth) setBroken(img.getAttribute('src') ?? undefined);
  }, []);
  if (!src || broken === src) return <span className={clsx(s.word, className)}>{name}</span>;
  return (
    <span className={clsx(s.paper, className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={check} src={src} alt={name} onError={() => setBroken(src)} />
    </span>
  );
}
