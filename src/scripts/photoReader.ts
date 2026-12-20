import { lockPage, openLayer } from '@/lib/historyLayer';

const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const behavior = () => motion() ? 'smooth' : 'instant';

function button(label: string, text: string, click: () => void) {
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', label);
  el.textContent = text;
  el.onclick = click;
  return el;
}

function counter() {
  const el = document.createElement('span');
  el.className = 'photo-count mono';
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  return el;
}

function carousel(row: HTMLElement, signal: AbortSignal) {
  const slides = Array.from(row.children) as HTMLElement[];
  const controls = document.createElement('span');
  controls.className = 'film-nav';
  const total = slides.length;
  const count = counter();
  let index = 0;
  function show(i: number, smooth = true) {
    index = Math.min(total - 1, Math.max(0, i));
    const slide = slides[index];
    const left = slide.offsetLeft + (slide.offsetWidth - row.clientWidth) / 2;
    row.scrollTo({ left, behavior: smooth ? behavior() : 'instant' });
    refresh();
  }
  const prev = button('이전 사진', '‹', () => show(index - 1));
  const next = button('다음 사진', '›', () => show(index + 1));
  const expand = button('사진 모두 펼치기', '모두 펼치기', () => {
    const top = expand.getBoundingClientRect().top;
    const full = row.toggleAttribute('data-expanded');
    expand.textContent = full ? '한 장씩 보기' : '모두 펼치기';
    expand.setAttribute('aria-label', full ? '사진 한 장씩 보기' : '사진 모두 펼치기');
    expand.setAttribute('aria-expanded', String(full));
    if (!full) show(index, false);
    // 사진이 많아도 다시 접는 버튼을 찾으러 화면을 끝까지 내릴 필요가 없습니다.
    if (!full) window.scrollBy({ top: expand.getBoundingClientRect().top - top, behavior: 'instant' });
  });
  expand.setAttribute('aria-expanded', 'false');
  controls.append(prev, count, next, expand);
  row.before(controls);
  row.tabIndex = 0;
  row.setAttribute('role', 'region');
  row.setAttribute('aria-label', '사진 ' + total + '장');
  row.setAttribute('aria-roledescription', '캐러셀');
  function refresh() {
    prev.disabled = index === 0;
    next.disabled = index === total - 1;
    const text = (index + 1) + ' / ' + total;
    if (count.textContent !== text) count.textContent = text;
  }
  refresh();
  row.addEventListener('scroll', () => {
    if (row.hasAttribute('data-expanded')) return;
    const center = row.scrollLeft + row.clientWidth / 2;
    const distance = (el: HTMLElement) => Math.abs(el.offsetLeft + el.offsetWidth / 2 - center);
    index = slides.reduce((best, slide, i) => distance(slide) < distance(slides[best]) ? i : best, 0);
    refresh();
  }, { signal, passive: true });
  row.addEventListener('keydown', e => {
    if (row.hasAttribute('data-expanded') || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = ({ ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: total - 1 } as Record<string, number>)[e.key];
    if (i == null) return;
    e.preventDefault();
    show(i);
    if (e.target !== row) slides[index].querySelector<HTMLElement>('img')?.focus({ preventScroll: true });
  }, { signal });
  signal.addEventListener('abort', () => {
    controls.remove();
    for (const key of ['data-expanded','tabindex','role','aria-label','aria-roledescription']) row.removeAttribute(key);
  });
}

function view(group: HTMLImageElement[], selected: HTMLImageElement, signal: AbortSignal) {
  let index = group.indexOf(selected);
  if (index < 0) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'photo-reader';
  dialog.setAttribute('aria-label', '사진 크게 보기');
  const stage = document.createElement('div');
  stage.className = 'reader-stage';
  const caption = document.createElement('p');
  caption.className = 'reader-caption';
  const count = counter();
  const controls = document.createElement('div');
  controls.className = 'reader-controls';
  const close = button('사진 닫기', '×', () => dismiss());
  const prev = button('이전 사진', '‹', () => show(index - 1));
  const next = button('다음 사진', '›', () => show(index + 1));
  const zoom = button('사진 더 확대하기', '＋', () => toggleZoom());
  function toggleZoom(x = .5, y = .5) {
    const large = stage.toggleAttribute('data-large');
    zoom.textContent = large ? '−' : '＋';
    zoom.setAttribute('aria-label', large ? '화면에 맞추기' : '사진 더 확대하기');
    // 사진을 누른 곳을 가운데에 둡니다. 도구 막대에서는 사진 중심을 기준으로 합니다.
    stage.scrollTo({
      left: large ? stage.scrollWidth * x - stage.clientWidth / 2 : 0,
      top: large ? stage.scrollHeight * y - stage.clientHeight / 2 : 0,
      behavior: 'instant',
    });
  }
  controls.append(prev, count, next, zoom, close);
  if (group.length === 1) prev.hidden = next.hidden = count.hidden = true;
  dialog.append(stage, caption, controls);
  document.body.append(dialog);
  const unlock = lockPage('reading-photo');
  const layer = openLayer('photo', () => dismiss(true));
  let closing = false;
  function dismiss(back = false) {
    if (closing) return;
    closing = true;
    if (!back) layer.close();
    const end = () => {
      dialog.close();
      dialog.remove();
      unlock();
      if (!signal.aborted) selected.focus({ preventScroll: true });
      signal.removeEventListener('abort', cleanup);
    };
    if (motion() && !signal.aborted) {
      dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).finished.then(end, end);
    } else end();
  }
  function cleanup() { layer.dispose(); dismiss(true); }
  signal.addEventListener('abort', cleanup, { once: true });
  function show(i: number) {
    if (closing || i < 0 || i >= group.length) return;
    const source = group[i];
    const direction = Math.sign(i - index);
    index = i;
    const frame = source.closest<HTMLElement>('.photo-frame');
    const photo = new Image();
    photo.alt = source.alt;
    photo.draggable = false;
    const clip = document.createElement('span');
    clip.className = 'reader-clip';
    // 확대하더라도 글쓴이가 잘라 둔 영역을 그대로 보여 줍니다.
    if (frame?.hasAttribute('data-crop')) {
      for (const prop of ['--photo-x', '--photo-y', '--photo-scale']) clip.style.setProperty(prop, frame.style.getPropertyValue(prop));
    }
    const size = () => {
      const ratio = Number(frame?.style.getPropertyValue('--photo-ratio')) ||
        source.naturalWidth / source.naturalHeight || photo.naturalWidth / photo.naturalHeight;
      if (ratio > 0) clip.style.setProperty('--ratio', String(ratio));
    };
    size();
    photo.onload = size;
    photo.src = source.currentSrc || source.src;
    clip.append(photo);
    stage.removeAttribute('data-large');
    zoom.textContent = '＋';
    zoom.setAttribute('aria-label', '사진 더 확대하기');
    stage.replaceChildren(clip);
    stage.scrollTo(0, 0);
    if (motion()) clip.animate([
      { opacity: 0, transform: direction ? 'translateX(' + direction * 32 + 'px)' : 'scale(.95)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 270, easing: getComputedStyle(dialog).getPropertyValue('--ease').trim() || 'ease-out' });
    caption.textContent = frame?.querySelector('.photo-caption')?.textContent || source.alt || '';
    caption.scrollTop = 0;
    count.textContent = (i + 1) + ' / ' + group.length;
    // 끝 장에서 누른 버튼이 비활성화돼도 키보드 초점은 사진 창에 남깁니다.
    const active = document.activeElement;
    prev.disabled = i === 0;
    next.disabled = i === group.length - 1;
    if (active === prev && prev.disabled) next.focus({ preventScroll: true });
    if (active === next && next.disabled) prev.focus({ preventScroll: true });
  }
  // 터치는 브라우저의 기본 스크롤을 이용하고, 마우스로는 확대한 사진을 끌어서 봅니다.
  let drag: { id: number; x: number; y: number; left: number; top: number } | undefined;
  let moved = false;
  stage.onpointerdown = e => {
    drag = undefined;
    moved = false;
    if (e.pointerType === 'touch' || e.button !== 0 || !stage.hasAttribute('data-large') || !(e.target instanceof HTMLImageElement)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop };
  };
  stage.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId || !(e.buttons & 1)) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    if (!moved) stage.setPointerCapture(e.pointerId);
    moved = true;
    stage.scrollLeft = drag.left - dx;
    stage.scrollTop = drag.top - dy;
  };
  stage.onpointerup = stage.onpointercancel = () => { drag = undefined; };
  dialog.oncancel = e => { e.preventDefault(); dismiss(); };
  dialog.onclick = e => {
    if (moved && stage.contains(e.target as Node)) return;
    if (e.target === dialog || e.target === stage) dismiss();
    else if (e.target instanceof HTMLImageElement) {
      const clip = e.target.parentElement!.getBoundingClientRect();
      toggleZoom((e.clientX - clip.left) / clip.width, (e.clientY - clip.top) / clip.height);
    }
  };
  dialog.onkeydown = e => {
    e.stopPropagation();
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      show(index + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  };
  let start: Touch | undefined;
  stage.ontouchstart = e => {
    start = e.touches.length === 1 && !stage.hasAttribute('data-large') && (window.visualViewport?.scale ?? 1) <= 1
      ? e.touches[0] : undefined;
  };
  stage.ontouchcancel = () => { start = undefined; };
  stage.ontouchend = e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      moved = true;
      if (e.cancelable) e.preventDefault();
      show(index + (dx < 0 ? 1 : -1));
    }
    start = undefined;
  };
  dialog.showModal();
  close.focus({ preventScroll: true });
  show(index);
}

/** 글 본문과 편집기의 미리보기만 대상입니다. 이미지 링크와 기존 인터랙션은 유지합니다. */
export function attachPhotoReader(root: HTMLElement) {
  const controller = new AbortController();
  const { signal } = controller;
  const eligible = (img: HTMLImageElement) => !img.closest('a,button,pre,dialog,[contenteditable],.concept-map,[data-view-open]') && img.dataset.img !== 'broken';
  const images = Array.from(root.querySelectorAll<HTMLImageElement>('img')).filter(eligible);
  for (const row of root.querySelectorAll<HTMLElement>('.img-row[data-film]')) carousel(row, signal);
  const reset = images.map(img => {
    const attrs = ['role', 'tabindex', 'aria-label', 'aria-haspopup'].map(k => [k, img.getAttribute(k)] as const);
    img.setAttribute('role','button');
    img.setAttribute('aria-haspopup','dialog');
    img.tabIndex = 0;
    img.setAttribute('aria-label', (img.alt ? img.alt + ' ' : '') + '사진 크게 보기');
    const open = () => {
      if (!eligible(img) || document.querySelector('dialog.photo-reader')) return;
      // 사진첩에는 여러 줄이 있습니다. 같은 줄의 끝에서도 다음 줄 사진으로 계속 넘깁니다.
      const scope = img.closest('.img-stack') ?? img.closest('.img-row') ?? root;
      const group = images.filter(photo => scope.contains(photo) && eligible(photo) &&
        (photo.currentSrc || photo.getAttribute('src')) && photo.getClientRects().length > 0);
      view(group, img, signal);
    };
    img.addEventListener('click', open, { signal });
    img.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      open();
    }, { signal });
    return () => {
      for (const [key, val] of attrs) {
        if (val == null) img.removeAttribute(key);
        else img.setAttribute(key, val);
      }
    };
  });
  return () => {
    controller.abort();
    reset.forEach(fn => fn());
  };
}
