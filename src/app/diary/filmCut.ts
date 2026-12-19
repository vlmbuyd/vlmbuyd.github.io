/**
 * 일기장의 해를 넘길 때 화면 앞을 지나가는 필름 한 줄.
 * 양 끝이 릴에 감긴 것처럼 살짝 둥글게 말린 필름이, 들어오는 쪽 끝은 말려 있다가 풀리며 사르륵 감기고
 * 다음 해의 대표 사진 칸에서 탁 멈춥니다. 그 칸에서 다음 해를 불러오는 동안 아주 잠깐 머물렀다가,
 * 양 끝이 다시 말려 들어가며 옅어지듯 걷힙니다.
 *
 * 페이지가 바뀌어도 남아 있어야 해서 React 바깥에서 body 에 바로 붙였다가 떼어 냅니다.
 * 칸마다 따로 휘어야 해서 움직임은 Web Animations 로 그리고, 색과 크기는 diary.module.css 에 둡니다.
 */
import s from './diary.module.css';

export type FilmYear = { year: number; title: string; photo?: string };

/** 필름이 들어와 다음 칸에 서기까지, 그 칸에 머무는 가장 짧은 시간, 걷히는 시간 */
const IN_MS = 640;
const HOLD_MS = 420;
const OUT_MS = 360;

/** 멈춰 선 필름의 양 끝이 말린 정도(도). 들어오는 쪽 끝은 처음에 ROLLED 만큼 감겨 있다가 풀립니다. */
const REST = 16;
const ROLLED = 74;
/** 감기다가 멈추는 자리. 이때 몇 픽셀 지나쳤다가 제자리에 붙어 탁 멈춘 느낌을 줍니다. */
const STOP = 0.84;

/** 천천히 출발해 빠르게 감기다 끝에서 짧게 붙잡히는 곡선, 제자리에 붙는 곡선, 걷힐 때의 곡선 */
const RUN = 'cubic-bezier(0.6, 0, 0.18, 1)';
const SETTLE = 'cubic-bezier(0.3, 0, 0.3, 1)';
const LEAVE = 'cubic-bezier(0.4, 0, 0.7, 0.2)';

function frame(y: FilmYear | undefined, target = false) {
  const fig = document.createElement('figure');
  fig.className = s.filmFrame;
  const pic = document.createElement('div');
  pic.className = s.filmPic;
  fig.append(pic);
  if (!y) return fig;
  if (y.photo) {
    const img = document.createElement('img');
    img.src = y.photo;
    img.alt = '';
    img.decoding = 'sync';
    pic.append(img);
  }
  const cap = document.createElement('figcaption');
  const year = document.createElement('b');
  year.className = 'hand';
  year.textContent = String(y.year);
  cap.append(year);
  if (target && y.title) {
    const title = document.createElement('span');
    title.textContent = y.title;
    cap.append(title);
  }
  pic.append(cap);
  if (target) {
    fig.dataset.target = '';
    const load = document.createElement('i');
    load.className = s.filmLoad;
    pic.append(load);
  }
  return fig;
}

/** 왼쪽 칸은 오른쪽 이음매를, 오른쪽 칸은 왼쪽 이음매를 축으로 화면 안쪽으로 말립니다. */
const curl = (side: 'left' | 'right', deg: number) => `rotateY(${side === 'left' ? -deg : deg}deg)`;
const keep = (duration: number, easing?: string): KeyframeAnimationOptions => ({ duration, easing, fill: 'forwards' });

/**
 * 필름을 띄우고, 다음 칸에 서면 covered 가 풀립니다. 그 뒤 close() 를 부르면 걷힙니다.
 * close 는 다음 칸에 선 뒤 HOLD_MS 가 지나기 전이면 그만큼 기다렸다가 걷습니다.
 */
export function openFilm(from: FilmYear, to: FilmYear, beyond?: FilmYear) {
  const dir = to.year > from.year ? 'next' : 'prev';
  const root = document.createElement('div');
  root.className = s.film;
  root.dataset.dir = dir;
  root.setAttribute('aria-hidden', 'true');
  const strip = document.createElement('div');
  strip.className = s.filmStrip;
  // 다음 해로 갈 때는 필름이 왼쪽으로 감기고, 앞 해로 갈 때는 오른쪽으로 감깁니다.
  const [left, middle, right] =
    dir === 'next' ? [frame(from), frame(to, true), frame(beyond)] : [frame(beyond), frame(to, true), frame(from)];
  strip.append(left, middle, right);
  root.append(strip);
  document.body.append(root);

  // 한 칸 길이만큼 옆에서 출발해 가운데 칸이 화면 가운데에 섭니다.
  const step = middle.offsetWidth;
  const sign = dir === 'next' ? 1 : -1;
  const nudge = Math.round(step * 0.012) + 2;
  // 들어오는 쪽 끝은 감겨 있다가 풀리고, 나가는 쪽 끝은 지나가며 살짝 더 말렸다가 제자리로 돌아옵니다.
  const [inSide, outSide] = dir === 'next' ? (['right', 'left'] as const) : (['left', 'right'] as const);
  const incoming = dir === 'next' ? right : left;
  const outgoing = dir === 'next' ? left : right;

  // 한 번 그려 둔 뒤 상태를 바꿔야 배경이 흐려지는 전환이 시작됩니다.
  void root.offsetWidth;
  root.dataset.stage = 'in';
  strip.animate(
    [
      { transform: `translateX(${sign * step}px) scale(0.94)`, easing: RUN },
      { offset: STOP, transform: `translateX(${-sign * nudge}px) scale(1)`, easing: SETTLE },
      { transform: 'translateX(0) scale(1)' },
    ],
    keep(IN_MS),
  );
  incoming.animate(
    [
      { transform: curl(inSide, ROLLED), easing: RUN },
      { offset: STOP, transform: curl(inSide, REST - 5), easing: SETTLE },
      { transform: curl(inSide, REST) },
    ],
    keep(IN_MS),
  );
  outgoing.animate(
    [
      { transform: curl(outSide, 6) },
      { offset: 0.5, transform: curl(outSide, REST + 14) },
      { offset: STOP, transform: curl(outSide, REST - 4), easing: SETTLE },
      { transform: curl(outSide, REST) },
    ],
    keep(IN_MS),
  );

  let coveredAt = 0;
  const covered = new Promise<void>((resolve) =>
    setTimeout(() => {
      coveredAt = performance.now();
      root.dataset.stage = 'hold';
      resolve();
    }, IN_MS),
  );
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    const wait = Math.max(0, HOLD_MS - (performance.now() - coveredAt));
    setTimeout(() => {
      root.dataset.stage = 'out';
      // 양 끝이 릴 쪽으로 다시 말려 들어가며 필름 전체가 옅어집니다.
      strip.animate(
        [
          { transform: 'translateX(0) scale(1)', opacity: 1 },
          { transform: 'translateX(0) scale(0.97)', opacity: 0 },
        ],
        keep(OUT_MS, LEAVE),
      );
      left.animate([{ transform: curl('left', REST) }, { transform: curl('left', REST + 30) }], keep(OUT_MS, LEAVE));
      right.animate([{ transform: curl('right', REST) }, { transform: curl('right', REST + 30) }], keep(OUT_MS, LEAVE));
      setTimeout(() => root.remove(), OUT_MS + 40);
    }, coveredAt ? wait : IN_MS + HOLD_MS);
  };
  return { covered, close };
}
