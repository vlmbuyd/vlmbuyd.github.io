/**
 * 글 카드의 그림과 글 머리의 그림을 같은 이름으로 묶습니다.
 * 카드를 누르면 그림이 제자리에서 커지며 글 머리로 옮겨 갑니다. 처음 Astro로 만들 때 있던 전환입니다.
 */
import { ViewTransition, type ReactNode } from 'react';
import { hash } from '@ds/visuals/hash';

export const thumbName = (id: string) => `post-thumb-${hash(id).toString(36)}`;

export default function SharedThumb({ id, children }: { id: string; children: ReactNode }) {
  return (
    <ViewTransition name={thumbName(id)} share="thumb-morph">
      {children}
    </ViewTransition>
  );
}
