import type { Slide } from './slidesSchema';

/** 한 장이 몇 번에 나누어 나타나는지. 0 은 처음부터 보이는 것입니다. */
export function stepsOf(x: Slide) {
  const end = 'end' in x && x.end ? 1 : 0;
  switch (x.type) {
    case 'cover':
    case 'point':
      return 0;
    case 'compare':
      return 2 + end;
    case 'table':
      return (x.by === 'column' ? x.head.length - 1 : x.rows.length) + end;
    case 'flow':
      return x.messages.length + end;
    case 'code':
      return end;
    case 'talk':
      return x.questions.length;
  }
}
