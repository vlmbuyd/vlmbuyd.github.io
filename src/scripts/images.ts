/**
 * 사이트의 모든 그림을 같은 방식으로 다룹니다.
 * - 아직 받는 중인 그림 자리에는 은은하게 흐르는 빈 종이를 깔아 둡니다.
 * - 다 받으면 흐릿한 상태에서 또렷하게 떠오릅니다.
 * - 끝내 받지 못하면 깨진 그림 대신 손그림 안내 그림으로 바꿉니다.
 * 마크다운 본문처럼 컴포넌트 밖에서 그린 그림까지 한곳에서 처리하려고 문서 단위로 듣습니다.
 */
const FALLBACK = '/img-fallback.svg';

/** 사진첩(.img-stack) 속 그림은 받은 뒤 실제 비율을 적어 두어, 줄마다 같은 높이로 나란히 맞춥니다. */
function ratio(img: HTMLImageElement) {
  if (!img.naturalWidth || img.dataset.img === 'broken') return;
  if (img.closest('.img-stack')) {
    const item = img.closest<HTMLElement>('.photo-frame') ?? img;
    item.style.setProperty('--ar', String(img.naturalWidth / img.naturalHeight));
    return;
  }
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

function mark(img: HTMLImageElement) {
  if (img.complete) ratio(img);
  if (img.dataset.img) return;
  if (img.complete) {
    if (img.naturalWidth === 0 && img.getAttribute('src')) fail(img);
    return;
  }
  img.dataset.img = 'loading';
}

function fail(img: HTMLImageElement) {
  if (img.src.endsWith(FALLBACK)) return;
  img.dataset.img = 'broken';
  img.removeAttribute('srcset');
  img.src = FALLBACK;
  if (!img.alt) img.alt = '이미지를 불러오지 못했습니다';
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
      if (img.dataset.img === 'loading' || (img.dataset.img === 'broken' && !img.src.endsWith(FALLBACK))) img.dataset.img = 'ready';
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
