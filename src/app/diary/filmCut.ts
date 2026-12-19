/**
 * 일기장의 해를 넘길 때 화면 앞을 지나가는 필름 한 줄.
 * 지금 해의 대표 사진이 필름 한 칸으로 줄어들고, 필름이 한 칸 감기며 다음 해의 대표 사진이 가운데에 섭니다.
 * 그 칸에서 다음 해를 불러오는 동안 아주 잠깐 머물렀다가, 사진이 화면으로 커지며 필름이 걷힙니다.
 *
 * 페이지가 바뀌어도 남아 있어야 해서 React 바깥에서 body 에 바로 붙였다가 떼어 냅니다.
 */
import s from './diary.module.css';

export type FilmYear = { year: number; title: string; photo?: string };

/** 필름이 들어와 다음 칸에 서기까지, 그 칸에 머무는 가장 짧은 시간, 걷히는 시간 */
const IN_MS = 720;
const HOLD_MS = 450;
const OUT_MS = 420;

function frame(y: FilmYear | undefined, target = false) {
  const fig = document.createElement('figure');
  fig.className = s.filmFrame;
  if (!y) return fig;
  if (y.photo) {
    const img = document.createElement('img');
    img.src = y.photo;
    img.alt = '';
    img.decoding = 'sync';
    fig.append(img);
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
  fig.append(cap);
  if (target) {
    fig.dataset.target = '';
    const load = document.createElement('i');
    load.className = s.filmLoad;
    fig.append(load);
  }
  return fig;
}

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
  const frames = dir === 'next' ? [frame(from), frame(to, true), frame(beyond)] : [frame(beyond), frame(to, true), frame(from)];
  strip.append(...frames);
  root.append(strip);
  document.body.append(root);
  // 다음 그림에서 들어오는 움직임이 시작되도록 한 번 그려 둔 뒤 상태를 바꿉니다.
  void root.offsetWidth;
  root.dataset.stage = 'in';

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
      setTimeout(() => root.remove(), OUT_MS + 40);
    }, coveredAt ? wait : IN_MS + HOLD_MS);
  };
  return { covered, close };
}
