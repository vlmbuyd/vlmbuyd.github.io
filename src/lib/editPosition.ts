/** 발행한 글과 편집기는 머리말과 사진 크기가 달라서 문서 전체의 스크롤 값 대신 읽던 블록을 찾습니다. */
type Target = { key: string; top: number; height: number };
type Position = { path: string; opened: string[]; visible: Target[]; progress: number };

// 같은 탭에서 '이 글 고치기'를 누를 때만 한 번 전달합니다. 본문은 주소나 저장소에 남기지 않습니다.
let pending: Position | undefined;

// 발행한 글의 접는 칸은 details 이고, 편집기의 토글은 본문처럼 고칠 수 있는 상자입니다.
const FOLD = 'details, .ProseMirror .book-summary';
function unfold(el: HTMLElement) {
  if (el instanceof HTMLDetailsElement) el.open = true;
  else el.dispatchEvent(new CustomEvent('blog-writer:open-toggle'));
}

function slideOffset(track: HTMLElement, photo: HTMLElement) {
  const row = track.getBoundingClientRect();
  const slide = photo.getBoundingClientRect();
  return (slide.left + slide.right - row.left - row.right) / 2;
}

function anchors(root: HTMLElement) {
  const blocks = new Map<string, HTMLElement>();
  const counts = new Map<string, number>();
  for (const el of root.querySelectorAll<HTMLElement>('p,h1,h2,h3,h4,h5,h6,li,pre,img,summary:not(.qa-question),figure.sketch,figure.concept-map')) {
    if (el.matches('p,li') && el.querySelector('img,p,ul,ol')) continue;
    const text = el instanceof HTMLImageElement ? el.src
      : el.querySelector('.book-summary-title,figcaption')?.textContent ?? el.textContent;
    const value = text?.replace(/[\s\u200b]+/g, '').normalize('NFC');
    if (!value) continue;
    // 같은 문장이 한 글에 반복되더라도 각 위치를 구별합니다. 접힌 본문도 순서에는 포함합니다.
    const key = el.tagName + ':' + value.slice(0, 160);
    const index = counts.get(key) ?? 0;
    counts.set(key, index + 1);
    blocks.set(index + ':' + key, el);
  }
  return blocks;
}

export function rememberEditPosition(path: string) {
  pending = undefined;
  const root = document.querySelector<HTMLElement>('[data-article] .prose');
  if (!root) return;
  const opened: string[] = [];
  const visible: Target[] = [];
  const slides = new Map<HTMLElement, Target & { offset: number }>();
  const line = innerHeight * 0.38;
  const bounds = root.getBoundingClientRect();
  for (const [key, el] of anchors(root)) {
    if (el.matches('details[open] > summary')) opened.push(key);
    const { top, bottom, height } = el.getBoundingClientRect();
    if (!height || bottom <= 0 || top >= innerHeight) continue;
    // 가로로 가려진 사진도 세로 위치는 같습니다. 한 줄에서 중앙에 가장 가까운 사진만 기억합니다.
    const track = el instanceof HTMLImageElement && el.closest<HTMLElement>('.img-row[data-film]:not([data-expanded])');
    if (track) {
      const offset = Math.abs(slideOffset(track, el));
      if (offset < (slides.get(track)?.offset ?? Infinity)) slides.set(track, { key, top, height, offset });
    } else visible.push({ key, top, height });
  }
  // 글 머리말을 보고 있다면 편집기의 제목과 설명도 그대로 보이게 둡니다.
  if (!scrollY || bounds.top > line) {
    if (opened.length || slides.size) pending = { path, opened, visible: [...slides.values()], progress: 0 };
    return;
  }
  visible.push(...slides.values());
  const distance = (t: Target) => Math.max(0, t.top - line, line - t.top - t.height);
  visible.sort((a, b) => distance(a) - distance(b));
  pending = { path, opened, visible, progress: Math.min(1, (line - bounds.top) / Math.max(bounds.height, 1)) };
}

export function takeEditPosition(path?: string) {
  const position = pending;
  pending = undefined;
  return position?.path === path ? position : undefined;
}

export function alignEditPosition(root: HTMLElement, position: Position) {
  const blocks = anchors(root);
  for (const key of position.opened) {
    const fold = blocks.get(key)?.closest<HTMLElement>(FOLD);
    if (fold) unfold(fold);
  }
  if (!position.progress && !position.visible.length) return;
  const target = position.progress > 0 ? position.visible.find(item => blocks.has(item.key)) : undefined;
  const anchor = target && blocks.get(target.key);
  // 펼쳐 본 사진첩도 편집기에서는 한 줄로 돌아옵니다. 읽던 위치에 가장 가까운 한 장을 맞춥니다.
  const slides = new Map<HTMLElement, HTMLElement>();
  for (const { key } of position.visible) {
    const photo = blocks.get(key);
    if (!(photo instanceof HTMLImageElement)) continue;
    const track = photo.closest<HTMLElement>('.ed-carousel');
    if (track && !slides.has(track)) slides.set(track, photo);
  }
  // 제목이 두 줄로 늘어나도 첫 줄을 맞춥니다. 윗부분이 이미 지나간 긴 블록만 읽던 비율을 맞춥니다.
  const fraction = target && target.top < 0 ? Math.min(1, (innerHeight * 0.38 - target.top) / target.height) : 0;
  // 임시 저장본에서 절의 이름이 바뀌었어도 읽고 있던 문단은 드러나야 합니다.
  for (let fold = anchor?.closest<HTMLElement>(FOLD); fold; fold = fold.parentElement?.closest<HTMLElement>(FOLD)) {
    if (anchor?.tagName !== 'SUMMARY' || anchor.closest(FOLD) !== fold) unfold(fold);
  }
  const ctl = new AbortController();
  let frame = 0;
  function align() {
    if (!root.isConnected || ctl.signal.aborted) return;
    for (const [track, photo] of slides) {
      const dx = slideOffset(track, photo);
      if (Math.abs(dx) >= 1) track.scrollLeft += dx;
    }
    if (!position.progress) return;
    const line = innerHeight * 0.38;
    const rect = (anchor ?? root).getBoundingClientRect();
    const delta = anchor && target
      ? rect.top - target.top + (rect.height - target.height) * fraction
      : rect.top + position.progress * (rect.height - parseFloat(getComputedStyle(root).paddingBottom)) - line;
    if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' });
  }
  // 이미지와 글꼴이 늦게 도착해도 위치를 유지합니다. 직접 움직이거나 쓰기 시작하면 곧바로 손을 뗍니다.
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(align);
  };
  const observer = new ResizeObserver(schedule);
  observer.observe(root);
  if (anchor) observer.observe(anchor);
  const stop = () => {
    ctl.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.clearTimeout(timeout);
  };
  const timeout = window.setTimeout(stop, 6000);
  const options = { signal: ctl.signal, capture: true, passive: true };
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'beforeinput']) window.addEventListener(event, stop, options);
  root.addEventListener('load', schedule, options);
  root.closest('.page-enter')?.addEventListener('animationend', schedule, options);
  document.fonts.addEventListener('loadingdone', schedule, options);
  align();
  return stop;
}
