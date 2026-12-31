/**
 * 사이트의 모든 그림을 같은 방식으로 다룹니다.
 * - 아직 받는 중인 그림 자리에는 흐린 미리보기와 옅은 밤안개를 깔아 둡니다(global.css 의 "그림 불러오기").
 * - 다 받으면 받은 차례대로 인화되듯 떠오릅니다. 여러 장이 한꺼번에 도착하면 화면에 놓인 순서로 조금씩 엇갈려 띄웁니다.
 * - 끝내 받지 못하면 깨진 그림 대신 손그림 안내 그림으로 바꿉니다.
 * 마크다운 본문처럼 컴포넌트 밖에서 그린 그림까지 한곳에서 처리하려고 문서 단위로 듣습니다.
 */
const FALLBACK = '/img-fallback.svg';

/** 사진첩(.img-stack)과 캐러셀([data-film]) 속 그림은 받은 뒤 실제 비율을 적어 두어, 줄의 높이나 칸의 폭을 사진에 맞춥니다. */
function ratio(img: HTMLImageElement) {
  if (img.dataset.img === 'broken') return;
  if (img.closest('.img-stack, .img-row[data-film]')) {
    const item = img.closest<HTMLElement>('.photo-frame') ?? img;
    const known = Number(img.style.getPropertyValue('--w')) / Number(img.style.getPropertyValue('--h'));
    const value = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : known;
    if (value > 0) item.style.setProperty('--ar', String(value));
    return;
  }
  if (!img.naturalWidth) return;
  fitRow(img);
}

/**
 * 나란히 놓은 사진(.img-row)도 칸을 사진 비율에 맞춥니다. 칸이 사진보다 넓으면 어두운 화면에서
 * 그림 뒤에 깐 종이색이 양옆에 테두리처럼 드러나기 때문입니다. 한 줄의 사진을 모두 받으면
 * 비율의 합(--ar-sum)을 적어, 같은 높이로 줄을 꽉 채우고 줄의 폭은 높이 한도에 맞춰 줄입니다.
 */
function fitRow(img: HTMLImageElement) {
  const row = img.parentElement;
  if (!row?.matches('.img-row:not([data-stack], [data-film])')) return;
  img.style.setProperty('--ar', String(img.naturalWidth / img.naturalHeight));
  const imgs = Array.from(row.children).filter((el): el is HTMLImageElement => el instanceof HTMLImageElement);
  if (imgs.length < 2 || imgs.length !== row.children.length) return;
  if (imgs.some((el) => !el.complete || !el.naturalWidth || el.dataset.img === 'broken')) return;
  const sum = imgs.reduce((total, el) => total + el.naturalWidth / el.naturalHeight, 0);
  row.style.setProperty('--ar-sum', String(sum));
  row.style.setProperty('--ar-gaps', String(imgs.length - 1));
  row.dataset.fit = '';
}

/** 위성은 화면 안에 들어온 그림에서만 돕니다. 화면 밖 그림까지 계속 칠하면 화면을 옮길 때 버벅입니다. 로고처럼 이보다(px) 작은 그림에는 두지 않습니다. */
const ORBIT_MIN = 110;
let turn = 0;
let near: IntersectionObserver | undefined;

function mark(img: HTMLImageElement) {
  ratio(img);
  if (img.dataset.img) return; // 멈춘 그림처럼 처음부터 done 을 달아 둔 그림에는 기다리는 화면을 깔지 않습니다
  if (img.complete) {
    if (img.naturalWidth === 0 && img.getAttribute('src')) fail(img);
    // 스크립트가 붙기 전에 이미 다 받은 그림. 뒤에 깔린 미리보기만 걷고 움직이지 않습니다.
    else img.dataset.img = 'done';
    return;
  }
  img.dataset.img = 'loading';
  img.dataset.orbit = turn++ % 2 ? 'b' : 'a';
  near ??= new IntersectionObserver((list) => list.forEach((x) => x.target.toggleAttribute('data-near', x.isIntersecting && Math.min(x.boundingClientRect.width, x.boundingClientRect.height * 1.4) >= ORBIT_MIN)));
  near.observe(img);
}

function fail(img: HTMLImageElement) {
  near?.unobserve(img);
  if (img.src.endsWith(FALLBACK)) return;
  img.dataset.img = 'broken';
  img.removeAttribute('srcset');
  img.src = FALLBACK;
  if (!img.alt) img.alt = '이미지를 불러오지 못했습니다';
}

/** 한 번에 도착한 그림을 잠깐 모았다가, 위에서 아래로 왼쪽에서 오른쪽으로 이만큼(ms)씩 엇갈려 띄웁니다. */
const GATHER = 50;
const STEP = 80;
const MAX_STEPS = 6;
let arrived: HTMLImageElement[] = [];

function develop(img: HTMLImageElement) {
  arrived.push(img);
  if (arrived.length > 1) return;
  window.setTimeout(() => {
    const batch = arrived.map((el) => ({ el, r: el.getBoundingClientRect() }));
    arrived = [];
    batch.sort((a, b) => (Math.abs(a.r.top - b.r.top) > 24 ? a.r.top - b.r.top : a.r.left - b.r.left));
    batch.forEach(({ el }, i) => {
      near?.unobserve(el);
      el.style.setProperty('--img-delay', `${Math.min(i, MAX_STEPS) * STEP}ms`);
      el.dataset.img = 'ready';
    });
  }, GATHER);
}

let started = false;

export function watchImages() {
  if (started || typeof document === 'undefined') return;
  started = true;

  document.addEventListener(
    'load',
    (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      ratio(img);
      if (img.dataset.img === 'loading' || (img.dataset.img === 'broken' && !img.src.endsWith(FALLBACK))) develop(img);
    },
    true,
  );
  document.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (img instanceof HTMLImageElement) fail(img);
    },
    true,
  );

  document.querySelectorAll('img').forEach(mark);
  new MutationObserver((records) => {
    for (const r of records) {
      r.addedNodes.forEach((n) => {
        if (n instanceof HTMLImageElement) mark(n);
        else if (n instanceof Element) n.querySelectorAll('img').forEach(mark);
      });
    }
  }).observe(document.body, { childList: true, subtree: true });
}
