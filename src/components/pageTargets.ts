import { normalizeText, type PageText, type pageTexts } from '@/lib/pagePatches';
import { plainText } from '@/lib/inlineMarks';
import { canMark } from '@/lib/pageMarkdown';
import { inkInput, inkNodes, inkText, isBreak, type Pen } from './pageInk';

export const targetSelector = '[data-page-field], [data-page-run], [data-page-mark]';

// br로 줄을 합치면 브라우저가 문단 전체를 한 번에 줄 맞춤합니다.
// 직접 나눈 줄은 각각 따로 맞추되, 앞뒤 문장은 한 입력에서 이어 쓸 수 있게 합니다.
function diaryBreak() {
  const gap = document.createElement('span');
  gap.dataset.line = '';
  gap.dataset.pageBreak = '';
  return gap;
}

function prepareDiaryLines(main: HTMLElement) {
  const selector = '[data-page-entry] [data-page-body] span[data-line]';
  const inlineBreaks = new WeakSet<Node>(main.querySelectorAll(selector + ' > br'));
  for (const group of main.querySelectorAll<HTMLElement>(selector)) {
    if (!group.parentElement) continue;
    group.dataset.pageLines = '';
    while (group.nextSibling?.nodeType === Node.TEXT_NODE && group.nextSibling.textContent === '\n') {
      const line = group.nextSibling.nextSibling;
      if (!(line instanceof HTMLElement) || !line.hasAttribute('data-line')) break;
      group.nextSibling.remove();
      group.append(diaryBreak(), ...line.childNodes);
      line.remove();
    }
  }
  return () => {
    for (const group of main.querySelectorAll<HTMLElement>('[data-page-lines]')) {
      let line = document.createElement('span');
      line.dataset.line = '';
      for (const node of Array.from(group.childNodes)) {
        if (isBreak(node) && !inlineBreaks.has(node)) {
          group.before(line, '\n');
          line = document.createElement('span');
          line.dataset.line = '';
        } else line.append(node);
      }
      group.replaceWith(line);
    }
  };
}

const inkMarks = 'strong, em, del, .hand-mark';
const blockTags = 'p,ul,ol,li,h1,h2,h3,h4,h5,h6,blockquote,pre,table,figure,div,hr,details,section';

/** 글자와 표시로만 된 줄이면 한 칸으로 묶습니다. 원문을 읽는 쪽(markdownPieces 의 whole)과 같은 기준입니다. */
function plainInk(nodes: Node[]) {
  let marked = false;
  const ok = nodes.every(function test(node): boolean {
    if (node.nodeType === Node.TEXT_NODE || isBreak(node)) return true;
    if (!(node instanceof HTMLElement) || !node.matches(inkMarks)) return false;
    marked = true;
    const inside = node.matches('.hand-mark') ? node.querySelector(':scope > .hand-mark-text') : node;
    return !!inside && Array.from(inside.childNodes).every(test);
  });
  return ok && marked;
}

// 글자와 표시로만 된 문단은 통째로, 링크나 코드가 섞인 문단은 그 안팎을 따로 고칩니다. React가 관리하는
// 컴포넌트는 감싸지 않고 서버가 렌더링한 마크다운의 텍스트 노드만 감쌉니다.
function prepareBody(root: HTMLElement) {
  function visit(parent: HTMLElement, top = false) {
    let line: Node[] = [];
    for (const node of [...parent.childNodes, null]) {
      if (node && !(node instanceof HTMLElement && node.matches(blockTags + ', [data-page-lines]'))) {
        line.push(node);
        continue;
      }
      if (top && plainInk(line)) wrap(parent, line);
      else if (line.length) pieces(parent, line);
      line = [];
      if (node instanceof HTMLElement && !node.matches(skip)) visit(node, top);
    }
  }
  const skip = 'code, pre, table, script, style, button, [aria-hidden=true], .photo-frame, .question-label, .book-summary-tag, .book-summary-hint';
  function wrap(parent: HTMLElement, run: Node[]) {
    while (isBreak(run[0]) || (run[0]?.nodeType === Node.TEXT_NODE && !run[0].textContent!.trim() && isBreak(run[1]))) run.shift();
    while (isBreak(run.at(-1))) run.pop();
    const span = document.createElement('span');
    span.dataset.pageRun = '';
    parent.insertBefore(span, run[0]);
    span.append(...run);
  }
  function pieces(parent: HTMLElement, nodes: Node[]) {
    let run: Node[] = [];
    function flush() {
      // 강조에서 시작하거나 끝나는 줄의 경계는 편집할 원문 범위 밖에 있습니다.
      if (parent.hasAttribute('data-page-lines')) {
        while (isBreak(run[0])) run.shift();
        while (isBreak(run.at(-1))) run.pop();
      }
      if (run.some(n => n.textContent?.trim())) {
        const span = document.createElement('span');
        span.dataset.pageRun = '';
        parent.insertBefore(span, run[0]);
        span.append(...run);
        if (parent.hasAttribute('data-page-lines')) wrapFragments(span);
      }
      run = [];
    }
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE || isBreak(node)) {
        run.push(node);
      } else {
        flush();
        if (node instanceof HTMLElement && !node.matches(skip)) visit(node);
      }
    }
    flush();
  }
  root.querySelectorAll<HTMLElement>('p,li,h1,h2,h3,h4,h5,h6').forEach(block => {
    if (!block.parentElement?.closest('p,li,pre,table') && !block.closest('pre,table')) visit(block, true);
  });
}

// 강조 앞뒤처럼 한 줄의 일부만 차지하는 문구는 이웃과 같은 줄에 흐릅니다.
function wrapFragments(el: HTMLElement) {
  if (!el.querySelector('[data-page-break]') || el.matches(':only-child')) return;
  let part: HTMLElement | undefined;
  for (const node of Array.from(el.childNodes)) {
    if (isBreak(node)) part = undefined;
    else if (part) part.append(node);
    else if (node.textContent) {
      part = document.createElement('span');
      part.dataset.pageFragment = '';
      part.tabIndex = 0;
      el.insertBefore(part, node);
      part.append(node);
    }
  }
}

function visibleText(el: HTMLElement) {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('svg,.hand-mark-char,[aria-hidden="true"]').forEach(n => n.remove());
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
  // 쪽수는 같은 숫자나 빈칸이 여럿이라, 바로 위 문장이 원문 어디에 있는지로 찾습니다.
  for (const el of root.querySelectorAll<HTMLElement>('[data-page-mark]')) {
    const run = [...el.closest('figure')?.querySelectorAll<HTMLElement>('[data-page-run]') ?? []].find(r => bound.has(r));
    const start = run && bound.get(run)?.piece?.start;
    const page = texts.pages.find(p => start != null && p.from <= start && start < p.to);
    if (page && visibleText(el) === normalizeText(page.text.original)) bound.set(el, page.text);
    else el.dataset.pageUnbound = '';
  }
  return bound;
}

export function prepareTargets(main: HTMLElement) {
  main.dataset.pageEditing = '';
  const restoreDiaryLines = prepareDiaryLines(main);
  main.querySelectorAll<HTMLElement>('[data-page-body]').forEach(prepareBody);
  function mark(root: HTMLElement) {
    for (const el of root.querySelectorAll<HTMLElement>(targetSelector)) {
      if (!el.hasAttribute('tabindex') && !el.querySelector(':scope > [data-page-fragment]')) {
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
      if (el.hasAttribute('data-page-run')) {
        el.querySelectorAll('[data-page-fragment]').forEach(part => part.replaceWith(...part.childNodes));
        el.replaceWith(...el.childNodes);
      }
    }
    restoreDiaryLines();
  };
}

export function matchesField(el: HTMLElement, value: PageText) {
  const key = visibleText(el);
  return key === normalizeText(value.original) || key === normalizeText(plainText(value.text));
}

export function renderText(el: HTMLElement, text: string) {
  const run = el.closest('[data-page-run]');
  const parent = run?.parentElement;
  // 원래 한 줄이던 일기에 처음 Enter를 넣은 경우도 저장 직후부터 같은 방식으로 표시합니다.
  if (text.includes('\n') && parent?.matches('[data-page-entry] [data-page-body] p')) {
    const group = document.createElement('span');
    group.dataset.line = '';
    group.dataset.pageLines = '';
    group.append(...parent.childNodes);
    parent.append(group);
  }
  const diary = run?.parentElement?.hasAttribute('data-page-lines');
  el.replaceChildren(...inkNodes(text, () => diary ? diaryBreak() : document.createElement('br')), ...el.querySelectorAll(':scope > svg, :scope > [aria-hidden=true]'));
  if (diary && el.hasAttribute('data-page-run')) wrapFragments(el);
}

/** 저장에 성공한 뒤에만 삭제 표시를 걷고, 비어 버린 서식과 문단도 화면에서 없앱니다. */
export function applyDeletions(main: HTMLElement) {
  for (const el of main.querySelectorAll<HTMLElement>('[data-page-deleted]')) {
    if (el.matches('[data-page-field], [data-page-mark]')) {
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
    if (isBreak(target.nextSibling)) target.nextSibling?.remove();
    else if (isBreak(target.previousSibling)) target.previousSibling?.remove();
    target.remove();
  }
}

/** 고치는 칸 안에 글을 놓습니다. 일기는 나눈 줄마다 줄 맞춤이 그대로 유지되게 합니다. */
function fillInput(input: HTMLElement, text: string, diary: boolean) {
  input.replaceChildren(...inkNodes(text, () => diary ? diaryBreak() : document.createTextNode('\n'), true));
}

// 줄 끝 공백은 innerText에서 빠질 수 있고, 블록 사이의 개행은 textContent에서 빠집니다.
function inputText(input: HTMLElement) {
  return inkText(input, input.contentEditable === 'true' && !input.childElementCount ? input.textContent : input.innerText);
}

// 강조 양옆에 걸친 입력 전체를 인라인 상자 하나로 감싸면 양옆 줄까지 다시 접힙니다.
// 클릭한 줄만 입력으로 바꾸고, 줄 경계를 지울 때는 이어진 원문을 한 번에 편집합니다.
function editFragment(el: HTMLElement, input: HTMLElement, text: string, index: number, merged: (cursor: number) => void) {
  const lines = text.split('\n');
  const before = lines.slice(0, index);
  const after = lines.slice(index + 1);
  fillInput(input, lines[index], false);
  renderText(el, text);
  el.querySelectorAll('[data-page-fragment]')[index].replaceWith(input);

  const read = () => {
    const current = inputText(input).replace(/\n+$/, '');
    return [...before, ...(current.trim() ? [current] : []), ...after].join('\n');
  };
  input.addEventListener('beforeinput', e => {
    if (e.isComposing || !['deleteContentBackward', 'deleteContentForward'].includes(e.inputType)) return;
    const selection = window.getSelection();
    if (!selection?.isCollapsed || !selection.anchorNode) return;
    const range = document.createRange();
    range.selectNodeContents(input);
    const backward = e.inputType === 'deleteContentBackward';
    if (backward) range.setEnd(selection.anchorNode, selection.anchorOffset);
    else range.setStart(selection.anchorNode, selection.anchorOffset);
    if (range.toString() || !(backward ? before : after).length) return;
    const cursor = before.reduce((count, line) => count + plainText(line).length + 1, 0) + (backward ? 0 : plainText(inputText(input)).length);
    const full = [...before, inputText(input), ...after].join('\n');
    before.length = after.length = 0;
    for (const node of Array.from(el.childNodes)) if (node !== input) node.remove();
    fillInput(input, full, false);
    merged(cursor);
  });
  return read;
}

/** `pick` 은 누르기 전에 끌어서 골라 둔 글자들입니다(pickedLetters). */
export function startInput(el: HTMLElement, value: PageText, changed: () => void, click?: Pick<MouseEvent, 'clientX' | 'clientY' | 'detail'>, pick?: [number, number]) {
  const input = document.createElement('span');
  input.setAttribute('role', 'textbox');
  input.setAttribute('aria-label', value.field.label);
  input.setAttribute('aria-multiline', String(!value.field.single));
  input.contentEditable = 'plaintext-only';
  const fragments = [...el.querySelectorAll(':scope > [data-page-fragment]')];
  let read = () => inputText(input);
  let pen: Pen | undefined;
  if (fragments.length > 1 && fragments.length === value.text.split('\n').length) {
    const selected = click?.detail ? document.elementFromPoint(click.clientX, click.clientY) : document.activeElement;
    const index = Math.max(0, fragments.findIndex(part => part === selected));
    read = editFragment(el, input, value.text, index, cursor => { pen?.reset(); pen?.select(cursor, cursor); });
  } else {
    fillInput(input, value.text, !!el.parentElement?.hasAttribute('data-page-lines') && value.text.includes('\n'));
    el.replaceChildren(input, ...el.querySelectorAll(':scope > svg, :scope > [aria-hidden=true]'));
  }
  // Chromium은 plaintext-only에서 공백 처리를 강제로 바꿉니다. 강조 옆의
  // 공백도 읽을 때처럼 줄 끝에서 접고, 붙여 넣을 때는 글자만 받습니다.
  if (el.closest('[data-page-entry] [data-page-body]') && !el.matches(':only-child')) {
    input.contentEditable = 'true';
    input.addEventListener('paste', e => {
      e.preventDefault();
      const plain = e.clipboardData?.getData('text/plain');
      if (plain) document.execCommand('insertText', false, plain);
    });
    input.addEventListener('drop', e => e.preventDefault());
    input.addEventListener('beforeinput', e => {
      if (e.inputType.startsWith('format')) e.preventDefault();
    });
  }
  input.focus({ preventScroll: true });
  if (value.piece && !value.piece.page) pen = inkInput(input, changed);
  const selection = window.getSelection();
  if (pick && pen && fragments.length < 2) pen.pick(pick);
  else if (click?.detail) {
    const { clientX: x, clientY: y } = click;
    const point = document.caretPositionFromPoint?.(x, y);
    const range = !point ? document.caretRangeFromPoint?.(x, y) : null;
    const node = point?.offsetNode ?? range?.startContainer;
    if (node && input.contains(node)) selection?.collapse(node, point?.offset ?? range!.startOffset);
  } else {
    selection?.selectAllChildren(input);
    selection?.collapseToEnd();
  }
  return { input, read, pen, inkable: !!pen && canMark(value.piece!) };
}
