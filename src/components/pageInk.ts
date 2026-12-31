/**
 * 클릭해서 고치는 칸 안에서 글자에 표시(굵게, 밑줄, 동그라미, 색연필…)를 입히고 걷습니다.
 * 칸 안의 글을 '글자 하나와 그 표시'의 줄로 풀었다가 다시 그리므로, 표시를 넘나들며 골라도 어긋나지 않습니다.
 */
import { MARKS, bit, nestInk, readInk, writeInk, type Ink, type Mark } from '@/lib/inlineMarks';
import { circleImage, handMarkHtml, underlineImage } from '@/lib/handmark';

/** 글자 또는 줄을 나누는 요소 하나 */
type Atom = { ch: string; on: number; node?: Node };
const ALL = MARKS.reduce((all, mark) => all | bit(mark), 0);
type Shot = { atoms: Atom[]; from: number; to: number };

const TAGS: Partial<Record<Mark, string>> = { bold: 'strong', italic: 'em', strike: 'del' };
export const isBreak = (node: Node | null | undefined) =>
  node?.nodeName === 'BR' || (node instanceof HTMLElement && node.hasAttribute('data-page-break'));

/** 화면에 그려진 표시. 읽는 화면의 `<strong>`, 손 밑줄과 칸 안의 `[data-ink]` 를 모두 알아봅니다. */
function markOf(el: Element) {
  const own = (el as HTMLElement).dataset?.ink as Mark | undefined;
  if (own) return bit(own);
  if (el.matches('strong')) return bit('bold');
  if (el.matches('em')) return bit('italic');
  if (el.matches('del')) return bit('strike');
  const kind = (['under', 'circle', 'bracket', 'shade'] as const).find(k => el.classList.contains('hand-mark--' + k));
  return kind ? bit(kind) : 0;
}

// 표시가 끝난 자리에서 이어 칠 때 커서를 표시 밖에 세워 두는, 폭이 없는 글자. 글로는 세지 않습니다.
const GAP = '\u200b';
const letterCount = (text: string) => text.replaceAll(GAP, '').length;

function atomsOf(root: Node, on = 0): Atom[] {
  const out: Atom[] = [];
  for (const node of root.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) for (const ch of node.textContent!.replaceAll(GAP, '').split('')) out.push({ ch, on });
    else if (isBreak(node)) out.push({ ch: '\n', on: 0, node });
    else if (node instanceof Element && !node.matches('svg, .hand-mark-char, [aria-hidden=true]')) out.push(...atomsOf(node, on | markOf(node)));
  }
  return out;
}

function build(atoms: Atom[], wrap: (mark: Mark, inner: Node[], atoms: Atom[]) => Node): Node[] {
  const out: Node[] = [];
  let part: Atom[] = [];
  const flush = () => {
    out.push(...nestInk<Atom, Node>(part, list => document.createTextNode(list.map(a => a.ch).join('')), wrap));
    part = [];
  };
  for (const atom of atoms) {
    if (atom.node) { flush(); out.push(atom.node); } else part.push(atom);
  }
  flush();
  return out;
}

const textOf = (atoms: Ink[]) => atoms.map(a => a.ch).join('');

function inputMark(mark: Mark, inner: Node[], atoms: Atom[]) {
  const el = document.createElement(TAGS[mark] ?? 'span');
  el.dataset.ink = mark;
  if (mark === 'under' || mark === 'circle') el.style.setProperty('--ink', (mark === 'under' ? underlineImage : circleImage)(textOf(atoms)));
  el.append(...inner);
  return el;
}

/** 읽는 화면과 똑같은 표시를 그립니다. */
function pageMark(mark: Mark, inner: Node[], atoms: Atom[]) {
  const tag = TAGS[mark];
  let el: Element;
  if (tag) el = document.createElement(tag);
  else {
    const holder = document.createElement('div');
    holder.innerHTML = handMarkHtml(mark as 'under', '', textOf(atoms));
    el = holder.firstElementChild!;
  }
  (tag ? el : el.querySelector('.hand-mark-text')!).append(...inner);
  return el;
}

/** 저장할 글을 화면의 조각으로 그립니다. `gap` 은 줄을 나누는 요소입니다. */
export function inkNodes(text: string, gap: () => Node, typing = false) {
  return build(readInk(text).map(ink => ink.ch === '\n' ? { ...ink, node: gap() } : ink), typing ? inputMark : pageMark);
}

/** 화면의 글자(innerText)는 그대로 믿고, 표시만 DOM 에서 차례대로 옮겨 붙입니다. 빈칸은 양옆이 이어진 표시일 때만 함께 묶습니다. */
export function inkText(root: HTMLElement, shown: string) {
  const text = shown.replaceAll(GAP, '');
  const marks = atomsOf(root).filter(a => a.ch.trim());
  let i = 0;
  const out: Ink[] = text.split('').map(ch => ({ ch, on: ch.trim() && marks[i]?.ch === ch ? marks[i++].on : 0 }));
  for (let a = 0; a < out.length; a++) {
    if (out[a].ch.trim() || !a) continue;
    let b = a;
    while (b < out.length && !out[b].ch.trim()) b++;
    const on = b < out.length ? out[a - 1].on & out[b].on : 0;
    for (; a < b; a++) out[a].on = on;
  }
  return writeInk(out);
}

const letters = (node: Node) => atomsOf(node).filter(a => a.ch.trim()).length;

/** 누르기 전에 끌어서 고른 범위를, 칸이 열린 뒤에도 같은 글자에 다시 놓기 위해 글자 수로 적어 둡니다. */
export function pickedLetters(el: HTMLElement): [number, number] | undefined {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (!range.intersectsNode(el)) return;
  const count = (edge: 'start' | 'end') => {
    const head = document.createRange();
    head.selectNodeContents(el);
    const [node, offset] = edge === 'start' ? [range.startContainer, range.startOffset] : [range.endContainer, range.endOffset];
    if (head.comparePoint(node, offset) < 0) return 0;
    if (head.comparePoint(node, offset) === 0) head.setEnd(node, offset);
    return letters(head.cloneContents());
  };
  const [from, to] = [count('start'), count('end')];
  return from < to ? [from, to] : undefined;
}

export type Pen = ReturnType<typeof inkInput>;

/** 마크다운에 익숙한 손을 위해, 칸 안에서 `==말==` 처럼 치면 그 자리에서 표시로 바꿉니다. */
const TYPED: [Mark, RegExp][] = [
  ['bold', /\*\*(?![\s*])([^*\n]+?)(?<!\s)\*\*$/],
  ['italic', /(?<!\*)\*(?![\s*])([^*\n]+?)(?<![\s*])\*$/],
  ['under', /(?<!=)==(?![\s=])([^=\n]+?)(?<!\s)==$/],
  ['circle', /\(\((?![\s(])([^()\n]{1,24}?)(?<!\s)\)\)$/],
  ['bracket', /<<(?![\s<])([^<>\n]{1,40}?)(?<!\s)>>$/],
  ['shade', /\{\{(?![\s{])([^{}\n]+?)(?<!\s)\}\}$/],
];

export function inkInput(input: HTMLElement, changed: () => void) {
  let past: Shot[] = [];
  let next: Shot[] = [];
  let kind = '';
  let at = 0;

  function caret(): [number, number] {
    const selection = window.getSelection();
    if (!selection?.rangeCount) return [0, 0];
    const range = selection.getRangeAt(0);
    if (!input.contains(range.startContainer) || !input.contains(range.endContainer)) return [0, 0];
    const head = document.createRange();
    head.selectNodeContents(input);
    head.setEnd(range.startContainer, range.startOffset);
    const from = atomsOf(head.cloneContents()).length;
    head.setEnd(range.endContainer, range.endOffset);
    return [from, atomsOf(head.cloneContents()).length];
  }

  function spot(index: number): [Node, number] {
    let left = index;
    let last: [Node, number] = [input, input.childNodes.length];
    const walk = (root: Node): [Node, number] | undefined => {
      for (const node of root.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent!;
          const size = letterCount(text);
          if (left <= size && size) {
            let i = 0;
            for (let n = left; n || text[i] === GAP; i++) if (text[i] !== GAP) n--;
            return [node, i];
          }
          left -= size;
          last = [node, text.length];
        } else if (isBreak(node)) {
          const i = Array.prototype.indexOf.call(root.childNodes, node);
          if (!left) return [root, i];
          left--;
          last = [root, i + 1];
        } else {
          const found = walk(node);
          if (found) return found;
        }
      }
    };
    return walk(input) ?? last;
  }

  function select(from: number, to: number) {
    window.getSelection()?.setBaseAndExtent(...spot(from), ...spot(to));
  }

  function draw({ atoms, from, to }: Shot) {
    input.replaceChildren(...build(atoms, inputMark));
    select(from, to);
  }

  const shot = (): Shot => { const [from, to] = caret(); return { atoms: atomsOf(input), from, to }; };
  const same = (a: Atom[], b: Atom[]) => a.length === b.length && a.every((x, i) => x.ch === b[i].ch && x.on === b[i].on);
  let now = shot();

  // 이어서 친 글자는 한 번에 되돌립니다.
  function record(group: string) {
    const shown = shot();
    if (same(shown.atoms, now.atoms)) return;
    const time = performance.now();
    if (group !== kind || !group || time - at > 900 || !past.length) past.push(now);
    [kind, at, next, now] = [group, time, [], shown];
  }

  function move(from: Shot[], to: Shot[]) {
    const back = from.pop();
    if (!back) return;
    to.push(now);
    [now, kind] = [back, ''];
    draw(back);
    changed();
  }

  /**
   * 그 단추가 다루는 표시들. 굵은 글자 밑에도 연필 선을 긋는 화면에서는, 굵은 구절을 끝까지 고르면 밑줄 단추가 그 선까지 지웁니다.
   * 굵은 문장의 일부만 골랐을 때는 그 말에만 밑줄을 더 긋거나 걷습니다. (글쓰기 편집기의 ink.ts 와 같은 규칙)
   */
  function seen(mark: Mark) {
    const [from, to] = caret();
    if (mark !== 'under' || from === to) return bit(mark);
    const { atoms } = shot();
    const within = [from, to].some(i => (atoms[i - 1]?.on ?? 0) & (atoms[i]?.on ?? 0) & bit('bold'));
    const bold = within ? null : input.querySelector('[data-ink=bold]');
    return bit('under') | (bold && getComputedStyle(bold).backgroundImage !== 'none' ? bit('bold') : 0);
  }

  /** 고른 글자의 범위. 고른 것이 없으면 커서가 놓인 표시를 봅니다. */
  function range(marks: number): [number, number] {
    const [from, to] = caret();
    if (from !== to) return [from, to];
    const { atoms } = shot();
    const has = (i: number) => !!((atoms[i]?.on ?? 0) & marks);
    let [a, b] = [from, from];
    while (has(a - 1)) a--;
    while (has(b)) b++;
    return [a, b];
  }

  /** 고른 글자가 모두 입고 있으면 벗기고, 아니면 입힙니다. 표시를 주지 않으면 입힌 것을 모두 벗깁니다. */
  function toggle(mark?: Mark) {
    const marks = mark ? seen(mark) : ALL;
    const [from, to] = range(marks);
    const before = shot();
    const picked = before.atoms.slice(from, to).filter(a => a.ch.trim());
    if (!picked.length) return true;
    const off = !mark || picked.every(a => a.on & marks);
    if (off && !picked.some(a => a.on & marks)) return true;
    const add = mark ? bit(mark) : 0;
    const atoms = before.atoms.map((a, i) => i < from || i >= to || a.node ? a : { ...a, on: off ? a.on & ~marks : a.on | add });
    // 줄 바꿈과 양 끝 빈칸을 덜어 낸, 저장될 모습 그대로 다시 입힙니다.
    const fitted = readInk(writeInk(atoms));
    if (!off && !fitted.slice(from, to).some(a => a.on & add)) return false;
    record('');
    past.push(now);
    now = { atoms: atoms.map((a, i) => a.node ? a : { ...a, on: fitted[i].on }), from, to };
    [next, kind] = [[], ''];
    draw(now);
    if (before.from === before.to) select(before.from, before.to);
    changed();
    return true;
  }

  function typed() {
    const [from, to] = caret();
    if (from !== to) return;
    const { atoms } = shot();
    const line = textOf(atoms.slice(0, from)).split('\n').at(-1)!;
    for (const [mark, rule] of TYPED) {
      const found = line.match(rule);
      if (!found) continue;
      const start = from - found[0].length;
      const size = mark === 'italic' ? 1 : 2;
      const inner = atoms.slice(start + size, from - size).map(a => ({ ...a, on: a.on | bit(mark) }));
      record('');
      past.push(now);
      now = { atoms: [...atoms.slice(0, start), ...inner, ...atoms.slice(from)], from: from - size * 2, to: from - size * 2 };
      [next, kind] = [[], ''];
      draw(now);
      return;
    }
  }

  // 표시 바로 뒤에서 이어 치는 글은 표시 밖에 놓습니다. 한글을 조합하기 시작하기 전에 커서를 옮겨 둡니다.
  // 표시의 끝 글자를 지우고 다시 칠 때는 고치는 중이므로 그대로 둡니다.
  function leave(e: KeyboardEvent) {
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || kind === 'delete' || (e.key.length !== 1 && e.keyCode !== 229)) return;
    const selection = window.getSelection();
    if (!selection?.isCollapsed) return;
    const [at] = caret();
    const { atoms } = shot();
    if (!at || !(atoms[at - 1].on & ~(atoms[at]?.on ?? 0))) return;
    let mark = (selection.anchorNode instanceof Element ? selection.anchorNode : selection.anchorNode?.parentElement)?.closest<HTMLElement>('[data-ink]');
    if (!mark || !input.contains(mark)) return;
    const keep = atoms[at]?.on ?? 0;
    while (mark.parentElement?.closest<HTMLElement>('[data-ink]') && !(markOf(mark.parentElement) & keep)) mark = mark.parentElement;
    const gap = document.createTextNode(GAP);
    mark.after(gap);
    selection.collapse(gap, 1);
  }
  input.addEventListener('beforeinput', e => {
    if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
      e.preventDefault();
      if (e.inputType === 'historyUndo') move(past, next); else move(next, past);
    } else if (!e.isComposing) [now.from, now.to] = caret();
  });
  input.addEventListener('input', e => {
    const { isComposing, inputType, data } = e as InputEvent;
    if (isComposing) return;
    if (inputType === 'insertText' && data && /[=)>*}]$/.test(data)) typed();
    record(inputType === 'insertText' ? 'type' : inputType?.startsWith('delete') ? 'delete' : '');
  });
  input.addEventListener('compositionend', () => record('type'));

  return {
    toggle, select, leave,
    undo: () => move(past, next),
    redo: () => move(next, past),
    /** 칸 안의 글을 통째로 다시 놓은 뒤에는, 그 전으로 되돌아가지 않습니다. */
    reset: () => { past = []; next = []; now = shot(); },
    pick([from, to]: [number, number]) {
      const { atoms } = shot();
      const spots = atoms.flatMap((a, i) => a.ch.trim() ? [i] : []);
      if (spots[from] != null) select(spots[from], spots[Math.min(to, spots.length) - 1] + 1);
    },
    state() {
      const [from, to] = caret();
      const picked = shot().atoms.slice(from, to).filter(a => a.ch.trim());
      return { any: picked.length > 0, on: MARKS.filter(mark => picked.length && picked.every(a => a.on & seen(mark))), some: picked.some(a => a.on) };
    },
    /** 커서가 글의 맨 앞이나 맨 뒤에 있는지 */
    edge(way: 'start' | 'end') {
      const [from, to] = caret();
      const { atoms } = shot();
      return from === to && !(way === 'start' ? atoms.slice(0, from) : atoms.slice(to)).some(a => a.ch !== '\n');
    },
  };
}
