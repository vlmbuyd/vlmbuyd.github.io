import type { CSSProperties } from 'react';

/** CSS 변수(--d 같은)를 style 에 넣을 때 씁니다. */
export function vars(v: Record<string, string | number | undefined>): CSSProperties {
  return v as CSSProperties;
}
