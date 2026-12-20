import { normalizeText, type PageText, type pageTexts } from '@/lib/pagePatches';

export const targetSelector = '[data-page-field], [data-page-run]';

// 일기는 줄마다 별도 span을 씁니다. 편집할 때만 줄 사이를 일반 본문과 같은
// br로 바꿔, 다음 줄에 밑줄이나 링크가 있어도 그 앞의 문장을 함께 고칩니다.
function prepareDiaryLines(main: HTMLElement) {
  const groups: HTMLElement[] = [];
  const selector = '[data-page-entry] [data-page-body] span[data-line]';
  const inlineBreaks = new WeakSet<Node>(main.querySelectorAll(selector + ' > br'));
  for (const group of main.querySelectorAll<HTMLElement>(selector)) {
    if (!group.parentElement) continue;
    groups.push(group);
    group.removeAttribute('data-line');
    while (group.nextSibling?.nodeType === Node.TEXT_NODE && group.nextSibling.textContent === '\n') {
      const line = group.nextSibling.nextSibling;
      if (!(line instanceof HTMLElement) || !line.hasAttribute('data-line')) break;
      group.nextSibling.remove();
      group.append(document.createElement('br'), ...line.childNodes);
      line.remove();
    }
  }
  return () => {
    for (const group of groups) {
      let line = document.createElement('span');
      line.dataset.line = '';
      for (const node of Array.from(group.childNodes)) {
        if (node.nodeName === 'BR' && !inlineBreaks.has(node)) {
          group.before(line, '\n');
          line = document.createElement('span');
          line.dataset.line = '';
        } else line.append(node);
      }
      group.replaceWith(line);
    }
  };
}

// 본문에서 링크·강조·손 밑줄 안쪽과 바깥쪽은 따로 고칩니다. React가 관리하는
// 컴포넌트는 감싸지 않고 서버가 렌더링한 마크다운의 텍스트 노드만 감쌉니다.
function prepareBody(root: HTMLElement) {
  function visit(parent: HTMLElement) {
    const nodes = Array.from(parent.childNodes);
    let run: Node[] = [];
    function flush() {
      if (run.some(n => n.textContent?.trim())) {
        const span = document.createElement('span');
        span.dataset.pageRun = '';
        parent.insertBefore(span, run[0]);
        span.append(...run);
      }
      run = [];
    }
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE || node.nodeName === 'BR') {
        run.push(node);
      } else {
        flush();
        if (node instanceof HTMLElement && !node.matches('code, pre, table, script, style, button, [aria-hidden=true], .photo-frame, .question-label, .book-summary-tag, .book-summary-hint')) visit(node);
      }
    }
    flush();
  }
  root.querySelectorAll<HTMLElement>('p,li,h1,h2,h3,h4,h5,h6').forEach(block => {
    if (!block.parentElement?.closest('p,li,pre,table') && !block.closest('pre,table')) visit(block);
  });
}

function visibleText(el: HTMLElement) {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('svg,[aria-hidden="true"]').forEach(n => n.remove());
  clone.querySelectorAll('br,.intro-sentence,[data-line]').forEach(n => n.after('\n'));
  return normalizeText(clone.textContent ?? '');
}

export function bindBody(root: HTMLElement, texts: ReturnType<typeof pageTexts>) {
  const groups = new Map<string, HTMLElement[]>();
  const bound = new Map<HTMLElement, PageText>();
  for (const el of root.querySelectorAll<HTMLElement>('[data-page-run]')) {
    if (el.closest('[data-page-entry]') && el.closest('[data-page-entry]') !== root) continue;
    const key = visibleText(el);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(el);
  }
  // 배포 직전 다른 곳에서 고친 문장을 옛 화면의 순서나 부분 일치로 덮어쓰지 않습니다.
  for (const [key, elements] of groups) {
    const pieces = texts.runs.get(key);
    if (pieces?.length === elements.length) elements.forEach((el, i) => bound.set(el, pieces[i]));
    else elements.forEach(el => el.dataset.pageUnbound = '');
  }
  return bound;
}

export function prepareTargets(main: HTMLElement) {
  main.dataset.pageEditing = '';
  const restoreDiaryLines = prepareDiaryLines(main);
  main.querySelectorAll<HTMLElement>('[data-page-body]').forEach(prepareBody);
  function mark(root: HTMLElement) {
    for (const el of root.querySelectorAll<HTMLElement>(targetSelector)) {
      if (!el.hasAttribute('tabindex')) {
        el.dataset.pageTab = '';
        el.tabIndex = 0;
      }
    }
  }
  mark(main);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.target instanceof HTMLElement && Array.from(record.addedNodes).some(n => n instanceof HTMLElement && (n.matches(targetSelector) || n.querySelector(targetSelector)))) mark(record.target);
    }
  });
  observer.observe(main, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    delete main.dataset.pageEditing;
    for (const el of main.querySelectorAll<HTMLElement>(targetSelector)) {
      if (el.hasAttribute('data-page-tab')) el.removeAttribute('tabindex');
      delete el.dataset.pageTab;
      delete el.dataset.pageChanged;
      delete el.dataset.pageDeleted;
      delete el.dataset.pageUnbound;
      if (el.hasAttribute('data-page-run')) el.replaceWith(...el.childNodes);
    }
    restoreDiaryLines();
  };
}

export function matchesField(el: HTMLElement, value: PageText) {
  const key = visibleText(el);
  return key === normalizeText(value.original) || key === normalizeText(value.text);
}

export function renderText(el: HTMLElement, text: string) {
  const parts: Node[] = [];
  for (const line of text.split('\n')) {
    if (parts.length) parts.push(document.createElement('br'));
    parts.push(document.createTextNode(line));
  }
  el.replaceChildren(...parts, ...el.querySelectorAll(':scope > svg, :scope > [aria-hidden=true]'));
}

/** 저장에 성공한 뒤에만 삭제 표시를 걷고, 비어 버린 서식과 문단도 화면에서 없앱니다. */
export function applyDeletions(main: HTMLElement) {
  for (const el of main.querySelectorAll<HTMLElement>('[data-page-deleted]')) {
    if (el.hasAttribute('data-page-field')) {
      delete el.dataset.pageDeleted;
      renderText(el, '');
      continue;
    }
    let target = el;
    const block = el.closest('p,li,h1,h2,h3,h4,h5,h6');
    while (target !== block && target.parentElement) {
      const parent = target.parentElement;
      if (!block?.contains(parent) || parent.querySelector('img,video,audio,code,pre,table,ul,ol,button')) break;
      if (Array.from(parent.childNodes).some(n => n !== target && n.textContent?.trim() &&
        !(n instanceof Element && n.matches('.hand-mark-char,[aria-hidden=true]')))) break;
      target = parent;
    }
    if (target.nextSibling?.nodeName === 'BR') target.nextSibling.remove();
    else if (target.previousSibling?.nodeName === 'BR') target.previousSibling.remove();
    target.remove();
  }
}

export function startInput(el: HTMLElement, value: PageText, click?: MouseEvent) {
  const input = document.createElement('span');
  input.setAttribute('role', 'textbox');
  input.setAttribute('aria-label', value.field.label);
  input.setAttribute('aria-multiline', String(!value.field.single));
  input.contentEditable = 'plaintext-only';
  input.textContent = value.text;
  el.replaceChildren(input, ...el.querySelectorAll(':scope > svg, :scope > [aria-hidden=true]'));
  input.focus({ preventScroll: true });
  const selection = window.getSelection();
  if (click?.detail) {
    const { clientX: x, clientY: y } = click;
    const point = document.caretPositionFromPoint?.(x, y);
    const range = !point ? document.caretRangeFromPoint?.(x, y) : null;
    const node = point?.offsetNode ?? range?.startContainer;
    if (node && input.contains(node)) selection?.collapse(node, point?.offset ?? range!.startOffset);
  } else {
    selection?.selectAllChildren(input);
    selection?.collapseToEnd();
  }
  return input;
}
