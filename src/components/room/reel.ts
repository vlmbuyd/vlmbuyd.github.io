/**
 * 영화 보는 밤(home.ts 의 film)에 걸린 스크린에서 돌아가는 필름. 볼 때마다 순서가 섞입니다.
 * 컷 그림은 서재 감상평의 상영관과 함께 쓰는 film/cuts.ts 에 있고, 연필 결과 필름의 떨림은 scenery.ts 의 FILM 셰이더가 입힙니다.
 */
import { Bag, CUT, CUTS, Projector, type CutName } from '@/components/film/cuts';

/** 섞어 거는 컷에서 빼는 것. 상어는 순서가 따로 있고, 나머지 셋은 상영관에서만 틉니다. */
const APART: CutName[] = ['shark', 'heroes', 'gorilla', 'hole'];

/** 스크린에 걸 필름 한 통. 상어는 늘 세 번째에 나와, 보던 사람과 고양이가 함께 놀랍니다. */
export class Reel {
  /** 지금 컷과 그 컷이 시작되고 지난 시간 */
  name: CutName = 'bike';
  at = 0;
  private bag = new Bag((Object.keys(CUTS) as CutName[]).filter((n) => !APART.includes(n)));
  private count = 0;
  private film: Projector | null = null;
  private wait = 0;

  /** 처음부터 다시 겁니다. 지난번에 못 본 컷부터 나옵니다. */
  load() {
    this.count = 0;
    this.advance();
  }
  private advance() {
    this.name = ++this.count === 3 ? 'shark' : this.bag.next();
    this.at = 0;
    this.wait = 0;
  }
  step(dt: number) {
    this.at += dt;
    this.wait -= dt;
    if (this.at >= CUT) this.advance();
  }
  /** 다음 칸을 그릴 때가 되었으면 그려서 돌려줍니다. 필름처럼 1초에 24칸입니다. */
  frame() {
    if (this.wait > 0) return null;
    this.wait = 1 / 24;
    this.film ??= new Projector(document.createElement('canvas'), 4);
    this.film.draw(this.name, this.at);
    return this.film.canvas;
  }
}
