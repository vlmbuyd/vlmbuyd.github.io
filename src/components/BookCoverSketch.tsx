import { useId, type ReactNode } from 'react';

/** 색연필 가루 사이에 옅은 밑색을 남겨 작은 표지에서도 선이 이어지게 합니다. */
export default function BookCoverSketch({ children }: { children: ReactNode }) {
  const id = useId();
  return (
    <>
      <defs>
        <g id={id}>{children}</g>
      </defs>
      <use href={`#${id}`} opacity="0.35" />
      <use href={`#${id}`} filter="url(#pencil)" />
    </>
  );
}
