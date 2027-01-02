/**
 * 제품을 만들 때의 나. 표지의 나와 고양이(cover.ts)가 헤드폰을 쓰고 한 가지 일에만 빠져 있습니다.
 * 두드리기를 오래 하고, 가끔 한 모금 마시거나 머리를 긁거나 노래를 흥얼거립니다. 고양이는 곁에서 쉽니다.
 */
import { Cover } from './cover';
import { rand, type Script } from './painter';

export class Focus extends Cover {
  private nth = 0;
  private catNth = 0;

  constructor() {
    super();
    this.me.s.set({ phones: 1 });
  }
  protected next(): Script {
    const act = [() => this.sip(), () => this.scratch(), () => this.hum()][this.nth++ % 3];
    const typing = this.typing(rand(9, 14));
    return (function* (): Script {
      yield* act();
      yield* typing;
    })();
  }
  protected nextCat(): Script {
    return [() => this.groom(), () => this.rest(rand(5, 8)), () => this.nap()][this.catNth++ % 3]();
  }
}
