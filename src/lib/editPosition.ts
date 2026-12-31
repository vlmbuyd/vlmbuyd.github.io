/** 발행한 글, 편집기, 미리보기는 머리말의 높이가 달라서 문서 전체의 스크롤 값 대신 읽던 블록을 찾습니다. */
import { frameOf, scrolledIn, scrollIn } from '@/app/studio/write/lib/scroller';

type Target = { key: string; top: number; height: number };
export type Position = {
  opened: string[];
  visible: Target[];
  /** 본문을 얼마나 읽었는지. 0이면 아직 머리말을 보고 있습니다. */
  progress: number;
  /** 머리말을 볼 때 내려온 거리 */
  scroll: number;
};

// 같은 탭에서 '이 글 고치기'를 누를 때만 한 번 전달합니다. 본문은 주소나 저장소에 남기지 않습니다.
let pending: (Position & { path: string }) | undefined;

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

/** 눈이 머무는 높이. 이 줄에 가장 가까운 블록을 맞춥니다. */
function lineOf(root: HTMLElement) {
  const { top, bottom } = frameOf(root);
  return top + (bottom - top) * 0.38;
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
  const position = root && readPosition(root);
  // 다른 화면으로 갈 때는 머리말의 스크롤까지 옮기지 않습니다.
  if (position && (position.opened.length || position.visible.length || position.progress)) pending = { ...position, path, scroll: 0 };
}

/** 지금 읽는 자리. 화면을 바꾸기 바로 전에 부릅니다. */
export function readPosition(root: HTMLElement): Position {
  const opened: string[] = [];
  const visible: Target[] = [];
  const slides = new Map<HTMLElement, Target & { offset: number }>();
  const frame = frameOf(root);
  const line = lineOf(root);
  const scroll = scrolledIn(root);
  const bounds = root.getBoundingClientRect();
  for (const [key, el] of anchors(root)) {
    if (el.matches('details[open] > summary')) opened.push(key);
    const { top, bottom, height } = el.getBoundingClientRect();
    if (!height || bottom <= frame.top || top >= frame.bottom) continue;
    // 가로로 가려진 사진도 세로 위치는 같습니다. 한 줄에서 중앙에 가장 가까운 사진만 기억합니다.
    const track = el instanceof HTMLImageElement && el.closest<HTMLElement>('.img-row[data-film]:not([data-expanded])');
    if (track) {
      const offset = Math.abs(slideOffset(track, el));
      if (offset < (slides.get(track)?.offset ?? Infinity)) slides.set(track, { key, top, height, offset });
    } else visible.push({ key, top, height });
  }
  // 글 머리말을 보고 있다면 편집기의 제목과 설명도 그대로 보이게 둡니다.
  if (!scroll || bounds.top > line) return { opened, visible: [...slides.values()], progress: 0, scroll };
  visible.push(...slides.values());
  const distance = (t: Target) => Math.max(0, t.top - line, line - t.top - t.height);
  visible.sort((a, b) => distance(a) - distance(b));
  return { opened, visible, progress: Math.min(1, (line - bounds.top) / Math.max(bounds.height, 1)), scroll };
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
  if (!position.progress && position.scroll) scrollIn(root, position.scroll - scrolledIn(root));
  if (!position.progress && !position.visible.length) return;
  const target = position.progress > 0 ? position.visible.find(item => blocks.has(item.key)) : undefined;
  let anchor = target && blocks.get(target.key);
  // 펼쳐 본 사진첩도 편집기에서는 한 줄로 돌아옵니다. 읽던 위치에 가장 가까운 한 장을 맞춥니다.
  const slides = new Map<HTMLElement, HTMLElement>();
  for (const { key } of position.visible) {
    const photo = blocks.get(key);
    if (!(photo instanceof HTMLImageElement)) continue;
    const track = photo.closest<HTMLElement>('.ed-carousel');
    if (track && !slides.has(track)) slides.set(track, photo);
  }
  // 제목이 두 줄로 늘어나도 첫 줄을 맞춥니다. 윗부분이 이미 지나간 긴 블록만 읽던 비율을 맞춥니다.
  const fraction = target && target.top < frameOf(root).top ? Math.min(1, (lineOf(root) - target.top) / target.height) : 0;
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
    // 편집기가 블록을 새로 그리면 잡아 둔 요소는 화면에서 빠지므로 다시 찾습니다.
    if (target && !anchor?.isConnected) anchor = anchors(root).get(target.key);
    const rect = (anchor ?? root).getBoundingClientRect();
    const delta = anchor && target
      ? rect.top - target.top + (rect.height - target.height) * fraction
      : rect.top + position.progress * (rect.height - parseFloat(getComputedStyle(root).paddingBottom)) - lineOf(root);
    if (Math.abs(delta) >= 1) scrollIn(root, delta);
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
