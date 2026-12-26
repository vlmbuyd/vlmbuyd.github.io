/**
 * 글쓰기 편집기의 문서 구조.
 *
 * 블로그 마크다운에 있는 것은 모두 편집기 안에서도 하나의 블록이나 글자 모양으로 들고 다닙니다.
 * 손 밑줄(==), 손 동그라미((( ))), 색연필 칠({{ }}), 궁금한 점 상자(> [!question])처럼 블로그에만 있는 것도 여기서 정합니다.
 * 편집기가 모르는 HTML은 rawBlock 과 inlineHtml 에 원문 그대로 담아 두었다가 그대로 내보냅니다.
 */
import { Extension, InputRule, Mark, Node, mergeAttributes, markInputRule, textInputRule, wrappingInputRule, type CommandProps, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Blockquote from '@tiptap/extension-blockquote';
import { BlogCodeBlock } from './sketchView';
import Bold from '@tiptap/extension-bold';
import Code from '@tiptap/extension-code';
import { BulletList, OrderedList, ListItem } from '@tiptap/extension-list';
import { Placeholder, CharacterCount } from '@tiptap/extensions';
import { BlogImage } from './photoView';
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table';
import { NodeSelection, Plugin, TextSelection, type EditorState } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import { currentUnit, indentUnit, itemOfFirstParagraph, outdentUnit, turnItemTo, type TurnId } from './blocks';
import { isMac } from './keys';
import { boxColor, boxKind, boxSpec, boxView } from './boxView';
import { FindInBody } from './find';
import { Guides } from './guides';
import { HeadingFold } from './fold';
import { TableAlign } from './tableTools';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    blog: {
      toggleHandUnder: () => ReturnType;
      toggleHandCircle: () => ReturnType;
      toggleHandBracket: () => ReturnType;
      toggleHandShade: () => ReturnType;
      toggleQuestion: () => ReturnType;
      insertRawBlock: () => ReturnType;
      moveBlock: (dir: -1 | 1) => ReturnType;
      duplicateBlock: () => ReturnType;
      deleteBlock: () => ReturnType;
      toggleTaskItem: (mode?: 'format' | 'check') => ReturnType;
    };
  }
}

/* ───────────────────────── 손 밑줄과 동그라미 ───────────────────────── */

const HandUnder = Mark.create({
  name: 'handUnder',
  priority: 1100,
  inclusive: false,
  parseHTML: () => [{ tag: 'span[data-hand="under"]' }, { tag: 'span.hand-mark--under', contentElement: '.hand-mark-text' }],
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { 'data-hand': 'under', class: 'ed-hand ed-hand--under' }), 0],
  addCommands() {
    return { toggleHandUnder: () => ({ commands }) => commands.toggleMark(this.name) };
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-h': () => this.editor.commands.toggleHandUnder() };
  },
  addInputRules() {
    // 앞 글자를 지우지 않도록 앞쪽 조건은 lookbehind 로만 겁니다. (한국어 바로 옆에서도 쓸 수 있게)
    return [markInputRule({ find: /(?<![=\\])==(?![\s=])([^=\n]+?)(?<!\s)==$/, type: this.type })];
  },
});

const HandCircle = Mark.create({
  name: 'handCircle',
  priority: 1090,
  inclusive: false,
  parseHTML: () => [{ tag: 'span[data-hand="circle"]' }, { tag: 'span.hand-mark--circle', contentElement: '.hand-mark-text' }],
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { 'data-hand': 'circle', class: 'ed-hand ed-hand--circle' }), 0],
  addCommands() {
    return { toggleHandCircle: () => ({ commands }) => commands.toggleMark(this.name) };
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-o': () => this.editor.commands.toggleHandCircle() };
  },
  addInputRules() {
    return [markInputRule({ find: /(?<![(\\])\(\((?![\s(])([^()\n]{1,24}?)(?<!\s)\)\)$/, type: this.type })];
  },
});

/** <<작품 이름>> 을 감싸는 연필 낫표(「 」). 영화, 책, 애니 같은 작품 이름에 씁니다. */
const HandBracket = Mark.create({
  name: 'handBracket',
  priority: 1080,
  inclusive: false,
  parseHTML: () => [{ tag: 'span[data-hand="bracket"]' }, { tag: 'span.hand-mark--bracket', contentElement: '.hand-mark-text' }],
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { 'data-hand': 'bracket', class: 'ed-hand ed-hand--bracket' }), 0],
  addCommands() {
    return { toggleHandBracket: () => ({ commands }) => commands.toggleMark(this.name) };
  },
  addInputRules() {
    return [markInputRule({ find: /(?<![<\\])<<(?![\s<])([^<>\n]{1,40}?)(?<!\s)>>$/, type: this.type })];
  },
});

/** {{이렇게}} 쓰면 글자 뒤를 색연필로 칠합니다. 서평에서 칠한 구절은 서재의 전체 보기에서 한 줄씩 꺼내 보여 줍니다. */
const HandShade = Mark.create({
  name: 'handShade',
  priority: 1110,
  inclusive: false,
  parseHTML: () => [{ tag: 'span[data-hand="shade"]' }, { tag: 'span.hand-mark--shade', contentElement: '.hand-mark-text' }],
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { 'data-hand': 'shade', class: 'ed-hand ed-hand--shade' }), 0],
  addCommands() {
    return { toggleHandShade: () => ({ commands }) => commands.toggleMark(this.name) };
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-e': () => this.editor.commands.toggleHandShade() };
  },
  addInputRules() {
    return [markInputRule({ find: /(?<![{\\])\{\{(?![\s{])([^{}\n]+?)(?<!\s)\}\}$/, type: this.type })];
  },
});

/* ───────────────────────── 궁금한 점 상자 ───────────────────────── */

const QuestionCallout = Node.create({
  name: 'questionCallout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes: () => ({
    kind: { default: 'question', parseHTML: el => boxKind(el.dataset.callout ?? '') },
    label: { default: null, parseHTML: el => el.dataset.boxLabel || null },
    color: { default: null, parseHTML: el => boxColor(el.dataset.boxColor) },
  }),
  parseHTML: () => [{ tag: 'aside[data-callout]', contentElement: '[data-callout-body]' }],
  renderHTML: ({ node }) => boxSpec(node),
  addNodeView: () => boxView,
  addCommands() {
    return {
      toggleQuestion:
        () =>
        ({ commands, editor }) =>
          !editor.isActive('table') && (editor.isActive(this.name) ? commands.lift(this.name) : commands.wrapIn(this.name)),
    };
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-q': () => this.editor.commands.toggleQuestion() };
  },
  addInputRules() {
    return [wrappingInputRule({
      find: text => /^\?\?\s$/.test(text) && !this.editor.isActive('table') ? { text, index: 0 } : null,
      type: this.type,
      joinPredicate: () => false,
    })];
  },
});

const Accordion = Node.create({
  name: 'accordion',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes: () => ({
    title: { default: '', parseHTML: el => el.dataset.boxTitle ?? el.querySelector('.book-summary-title')?.textContent ?? '' },
    tag: { default: '', parseHTML: el => el.dataset.boxTag ?? el.querySelector('.book-summary-tag')?.textContent ?? '' },
    color: { default: 'blue', parseHTML: el => boxColor(el.dataset.boxColor) },
    // 붙여 넣은 토글은 새 글의 다른 문단을 흡수하지 않도록 시작과 끝을 둘 다 명시합니다.
    legacy: { default: false, rendered: false },
    marker: { default: false, rendered: false },
  }),
  parseHTML: () => [{ tag: 'details.book-summary', contentElement: '.book-summary-body' }],
  renderHTML: ({ node }) => boxSpec(node),
  addNodeView: () => boxView,
});

/* ───────────────────────── 원문 그대로 두는 HTML ───────────────────────── */

const RawBlock = Node.create({
  name: 'rawBlock',
  group: 'block',
  content: 'text*',
  marks: '',
  code: true,
  defining: true,
  parseHTML: () => [{ tag: 'pre[data-raw]', preserveWhitespace: 'full' }],
  renderHTML: ({ HTMLAttributes }) => ['pre', mergeAttributes(HTMLAttributes, { 'data-raw': '', class: 'ed-raw', spellcheck: 'false' }), ['code', 0]],
  addCommands() {
    return {
      insertRawBlock:
        () =>
        ({ commands }) =>
          commands.setNode(this.name),
    };
  },
  addKeyboardShortcuts() {
    return {
      // 원문 블록 안의 Tab 은 들여쓰기로 씁니다.
      Tab: () => (this.editor.isActive(this.name) ? this.editor.commands.insertContent('  ') : false),
      // 빈 원문 블록에서 지우기를 누르면 문단으로 돌아갑니다.
      Backspace: () => {
        const { $from, empty } = this.editor.state.selection;
        if (!empty || $from.parent.type.name !== this.name || $from.parent.textContent.length) return false;
        return this.editor.commands.setParagraph();
      },
    };
  },
});

const SAFE_IMG_ATTRS = ['src', 'alt', 'title', 'width', 'height'];

const InlineHtml = Node.create({
  name: 'inlineHtml',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes: () => ({ html: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-inline-html]', getAttrs: (el) => ({ html: (el as HTMLElement).getAttribute('data-inline-html') ?? '' }) }],
  renderHTML: ({ node }) => ['span', { 'data-inline-html': node.attrs.html, class: 'ed-ihtml' }, node.attrs.html],
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement('span');
      dom.className = 'ed-ihtml';
      dom.setAttribute('data-inline-html', node.attrs.html);
      const html: string = node.attrs.html;
      if (/^<img\b/i.test(html.trim())) {
        // 그림 태그는 안전한 속성만 옮겨 실제 그림으로 보여 줍니다.
        const parsed = new DOMParser().parseFromString(html, 'text/html').querySelector('img');
        const img = document.createElement('img');
        for (const name of SAFE_IMG_ATTRS) {
          const v = parsed?.getAttribute(name);
          if (v && !(name === 'src' && /^\s*javascript:/i.test(v))) img.setAttribute(name, v);
        }
        dom.classList.add('ed-ihtml--img');
        dom.append(img);
      } else {
        dom.textContent = html;
      }
      return { dom };
    };
  },
});

/** marked 가 글자 사이의 줄바꿈으로 남긴 자리. 블로그 글은 벨로그처럼 이 자리에서 줄을 바꾸므로 편집기에서도 줄을 바꿔 보여 줍니다. */
const SoftBreak = Node.create({
  name: 'softBreak',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: false,
  parseHTML: () => [{ tag: 'span[data-soft-break]' }],
  renderHTML: () => ['span', { 'data-soft-break': '', class: 'ed-soft' }, ' '],
  renderText: () => '\n',
});

/* ───────────────────────── 목록과 표에 붙는 정보 ───────────────────────── */

const tightAttr = {
  tight: {
    default: true,
    parseHTML: (el: HTMLElement) => el.getAttribute('data-tight') !== 'false',
    renderHTML: (attrs: Record<string, unknown>) => (attrs.tight ? {} : { 'data-tight': 'false' }),
  },
};

/**
 * 블록 하나. 목록 안에서는 목록 항목 하나가, 목록 항목 안의 코드나 인용 같은 하위 블록은 그 블록 하나가 한 칸입니다. (blocks.ts)
 */
export function currentBlock(state: EditorState) {
  return currentUnit(state);
}

function restoreSelection(state: EditorState, tr: import('@tiptap/pm/state').Transaction, oldPos: number, newPos: number) {
  const sel = state.selection;
  if (sel instanceof NodeSelection) {
    tr.setSelection(NodeSelection.create(tr.doc, newPos));
    return;
  }
  const shift = newPos - oldPos;
  const clamp = (n: number) => Math.max(0, Math.min(tr.doc.content.size, n));
  tr.setSelection(TextSelection.create(tr.doc, clamp(sel.anchor + shift), clamp(sel.head + shift)));
}

const BlockCommands = Extension.create({
  name: 'blockCommands',
  priority: 250,
  addCommands() {
    return {
      moveBlock:
        (dir: -1 | 1) =>
        ({ state, dispatch }: CommandProps) => {
          const b = currentBlock(state);
          if (!b) return false;
          const $pos = state.doc.resolve(b.pos);
          const index = $pos.index();
          const target = index + dir;
          if (target < 0 || target >= $pos.parent.childCount) return false;
          // 목록 항목 안의 하위 블록은 그 항목의 첫 문단 위로 올라가지 않습니다.
          if ($pos.parent.type.name === 'listItem' && target === 0) return false;
          if (dispatch) {
            const sibling = $pos.parent.child(target);
            const tr = state.tr;
            tr.delete(b.pos, b.pos + b.node.nodeSize);
            const at = dir < 0 ? b.pos - sibling.nodeSize : b.pos + sibling.nodeSize;
            tr.insert(at, b.node);
            restoreSelection(state, tr, b.pos, at);
            dispatch(tr.scrollIntoView());
          }
          return true;
        },
      duplicateBlock:
        () =>
        ({ state, dispatch }: CommandProps) => {
          const b = currentBlock(state);
          if (!b) return false;
          if (dispatch) {
            const at = b.pos + b.node.nodeSize;
            const tr = state.tr.insert(at, b.node.copy(b.node.content));
            restoreSelection(state, tr, b.pos, at);
            dispatch(tr.scrollIntoView());
          }
          return true;
        },
      deleteBlock:
        () =>
        ({ state, dispatch }: CommandProps) => {
          const b = currentBlock(state);
          if (!b) return false;
          if (dispatch) {
            const tr = state.tr.delete(b.pos, b.pos + b.node.nodeSize);
            if (tr.doc.childCount === 0) tr.insert(0, state.schema.nodes.paragraph.create());
            const pos = Math.min(b.pos, tr.doc.content.size - 1);
            tr.setSelection(TextSelection.near(tr.doc.resolve(Math.max(0, pos))));
            dispatch(tr.scrollIntoView());
          }
          return true;
        },
      toggleTaskItem:
        (mode = 'format') =>
        ({ state, dispatch, chain }: CommandProps) => {
          const { $from } = state.selection;
          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d);
            if (node.type.name !== 'listItem') continue;
            if (dispatch) {
              // 체크를 풀어도 할 일로 남겨 두고, 서식 명령을 다시 누를 때만 일반 목록으로 돌립니다.
              const next = node.attrs.checked == null ? false : mode === 'check' ? !node.attrs.checked : null;
              dispatch(state.tr.setNodeMarkup($from.before(d), undefined, { ...node.attrs, checked: next }));
            }
            return true;
          }
          // 목록 밖이면 할 일 목록을 새로 만듭니다.
          return chain().toggleBulletList().updateAttributes('listItem', { checked: false }).run();
        },
    };
  },
  addKeyboardShortcuts() {
    return {
      'Mod-Shift-ArrowUp': () => this.editor.commands.moveBlock(-1),
      'Mod-Shift-ArrowDown': () => this.editor.commands.moveBlock(1),
      'Alt-ArrowUp': () => this.editor.commands.moveBlock(-1),
      'Alt-ArrowDown': () => this.editor.commands.moveBlock(1),
      'Mod-d': () => this.editor.commands.duplicateBlock(),
      'Mod-Enter': () => (this.editor.isActive('listItem') && !this.editor.isActive('codeBlock') ? this.editor.commands.toggleTaskItem('check') : false),
    };
  },
});

/* ───────────────────────── 노션처럼 ───────────────────────── */

/**
 * 노션의 들여쓰기 키. 목록의 Tab 보다 먼저 돕니다. (규칙은 blocks.ts)
 *   Tab         목록 바로 뒤의 블록은 그 목록 마지막 항목의 하위로. 코드 블록 안에서는 빈칸 두 개.
 *   Shift-Tab   목록 항목 안의 하위 블록은 한 단계 바깥으로. 맨 바깥 목록 항목은 그대로 둡니다(노션처럼 글로 바뀌지 않음).
 *   Backspace   목록 항목 맨 앞에서 누르면 같은 들여쓰기의 글로 바뀝니다.
 */
const IndentKeys = Extension.create({
  name: 'indentKeys',
  priority: 200,
  addKeyboardShortcuts() {
    const ed = () => this.editor;
    const inTable = () => ed().isActive('table');
    return {
      Tab: () => {
        if (inTable() || ed().isActive('rawBlock')) return false;
        const { state, view } = ed();
        if (ed().isActive('codeBlock')) return ed().commands.insertContent('  ');
        const tr = indentUnit(state);
        if (tr) {
          view.dispatch(tr.scrollIntoView());
          return true;
        }
        // 목록 항목이면 목록의 Tab(하위로)에 맡기고, 그 밖에서는 화면 밖으로 초점이 빠지지 않게 받아 둡니다.
        return !ed().isActive('listItem');
      },
      'Shift-Tab': () => {
        if (inTable() || ed().isActive('rawBlock')) return false;
        const { state, view } = ed();
        const tr = outdentUnit(state);
        if (tr) {
          view.dispatch(tr.scrollIntoView());
          return true;
        }
        const item = itemOfFirstParagraph(state);
        if (item != null && state.doc.resolve(item).depth === 1) return true;
        return !ed().isActive('listItem') || ed().isActive('codeBlock');
      },
      Backspace: () => {
        const { state, view } = ed();
        const sel = state.selection;
        if (!sel.empty || sel.$from.parentOffset !== 0) return false;
        const item = itemOfFirstParagraph(state);
        if (item == null) return false;
        if (ed().can().undoInputRule()) return ed().commands.undoInputRule();
        const tr = turnItemTo(state, item, 'p');
        if (!tr) return false;
        view.dispatch(tr.scrollIntoView());
        return true;
      },
    };
  },
  addInputRules() {
    // 목록 항목 첫 줄에서 ``` 를 치면 그 들여쓰기 그대로 코드 블록이 됩니다. (목록 밖은 코드 블록 확장의 규칙이 맡습니다)
    return [
      new InputRule({
        find: /^```([a-z0-9+#-]+)?[\s\n]$/,
        handler: ({ state, range, match }) => {
          const item = itemOfFirstParagraph(state);
          if (item == null) return null;
          const { tr } = state;
          tr.delete(range.from, range.to);
          if (!turnItemTo(tr, item, 'code', match[1] ?? null)) return null;
        },
      }),
    ];
  },
});

const turnByDigit: Partial<Record<string, TurnId>> = { 0: 'p', 1: 'h1', 2: 'h2', 3: 'h3', 8: 'code' };

/** 번호 키는 제목 확장보다 먼저 처리합니다. ⌘⌥4가 제목 4와 겹칩니다. */
const NotionKeys = Extension.create({
  name: 'notionKeys',
  priority: 1110,
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [new Plugin({
      props: {
        handleKeyDown(view, event) {
          if (event.isComposing || view.composing || event.keyCode === 229) return false;
          const alt = event.altKey && !event.shiftKey && (isMac() ? event.metaKey : event.ctrlKey);
          const shift = !isMac() && event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey;
          if (!alt && !shift) return false;
          // 한글 키보드나 Shift와 조합했을 때 event.key가 기호여도 같은 숫자 키를 씁니다.
          const digit = /^Digit([0-68])$/.exec(event.code)?.[1];
          if (digit == null || editor.isActive('rawBlock')) return false;
          const { state } = view;
          const item = itemOfFirstParagraph(state);
          const turn = turnByDigit[digit];
          if (turn && item != null && state.selection.$from.sameParent(state.selection.$to)) {
            const tr = turnItemTo(state, item, turn);
            if (tr) view.dispatch(tr.scrollIntoView());
            return !!tr;
          }
          switch (digit) {
            case '0': return editor.commands.setParagraph();
            case '1':
            case '2':
            case '3': return editor.commands.toggleHeading({ level: Number(digit) as 1 | 2 | 3 });
            case '4': return editor.commands.toggleTaskItem();
            case '5': return editor.commands.toggleBulletList();
            case '6': return editor.commands.toggleOrderedList();
            case '8': return editor.commands.toggleCodeBlock();
            default: return false;
          }
        },
        handleClickOn(view, _pos, node, pos, event) {
          if (node.type.name !== 'listItem' || node.attrs.checked == null) return false;
          const li = view.nodeDOM(pos);
          if (!(li instanceof HTMLElement) || event.target !== li) return false;
          // ::before는 목록 본문 왼쪽 여백에 그립니다. 글자나 하위 목록 클릭은 건드리지 않습니다.
          const rect = li.getBoundingClientRect();
          const em = parseFloat(getComputedStyle(li).fontSize);
          if (event.clientX >= rect.left || event.clientX < rect.left - 1.8 * em || event.clientY > rect.top + 1.9 * em) return false;
          view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, checked: !node.attrs.checked }));
          return true;
        },
      },
    })];
  },
  addKeyboardShortcuts() {
    const ed = () => this.editor;
    return {
      'Mod-u': () => ed().commands.toggleHandUnder(),
      'Mod-a': () => {
        const { state, view } = ed();
        const { $from, $to } = state.selection;
        if (!$from.parent.isTextblock || !$from.sameParent($to) || ed().isActive('table')) return false;
        if ($from.pos === $from.start() && $to.pos === $to.end()) return false;
        view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, $from.start(), $to.end())));
        return true;
      },
      // Esc: 지금 블록을 통째로 고릅니다. 고른 뒤 ⌘C, ⌘D, 지우기, ⌘⇧↑↓ 가 블록 단위로 움직여요.
      Escape: () => {
        const { state, view } = ed();
        if (state.selection instanceof NodeSelection) return false;
        const b = currentBlock(state);
        if (!b) return false;
        view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, b.pos)));
        return true;
      },
    };
  },
  addInputRules() {
    const quote = this.editor.schema.nodes.blockquote;
    return [
      // [] 띄어쓰기 → 할 일 목록 ([x] 는 체크된 채로)
      new InputRule({
        find: /^\[( |x)?\]\s$/i,
        handler: ({ state, range, match, chain }) => {
          const checked = match[1]?.toLowerCase() === 'x';
          const item = itemOfFirstParagraph(state);
          if (item != null) {
            const node = state.doc.nodeAt(item)!;
            state.tr.delete(range.from, range.to).setNodeMarkup(item, undefined, { ...node.attrs, checked });
          } else {
            chain().deleteRange(range).toggleBulletList().updateAttributes('listItem', { checked }).run();
          }
        },
      }),
      wrappingInputRule({ find: /^[ai]\.\s$/, type: this.editor.schema.nodes.orderedList }),
      markInputRule({ find: /(?:^|\s)~(?![~\s])([^~\n]+?)(?<!\s)~$/, type: this.editor.schema.marks.strike }),
      // " 띄어쓰기 → 인용 (노션의 인용 규칙)
      ...(quote ? [wrappingInputRule({ find: /^["“]\s$/, type: quote })] : []),
      // 노션처럼 -> 를 치는 순간 → 로, <- 는 ← 로 바뀝니다. ← 뒤에 > 를 치면 ↔ 가 됩니다.
      // 바로 뒤에 지우기를 누르면 친 글자 그대로 돌아갑니다. 코드 블록과 인라인 코드 안에서는 바꾸지 않습니다.
      textInputRule({ find: /->$/, replace: '→' }),
      textInputRule({ find: /<-$/, replace: '←' }),
      textInputRule({ find: /←>$/, replace: '↔' }),
    ];
  },
});

/* ───────────────────────── 모두 묶기 ───────────────────────── */

export function blogExtensions(opts: { placeholder?: string } = {}) {
  return [
    StarterKit.configure({
      blockquote: false,
      underline: false,
      trailingNode: {},
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: { openOnClick: false, autolink: true, linkOnPaste: true, defaultProtocol: 'https', HTMLAttributes: { rel: null, target: null } },
      dropcursor: { color: 'var(--accent)', width: 2 },
      bold: false,
      code: false,
      bulletList: false,
      orderedList: false,
      listItem: false,
      codeBlock: false,
    }),
    Blockquote.extend({
      addAttributes: () => ({
        color: { default: null, parseHTML: el => boxColor(el.dataset.boxColor) },
      }),
      renderHTML: ({ node }) => boxSpec(node),
      addNodeView: () => boxView,
    }),
    BlogCodeBlock,
    // 기존 글의 굵은 글자나 손 밑줄 안에 있는 인라인 코드도 서식을 보존합니다.
    Code.extend({ excludes: '' }),
    // 한국어 바로 옆에서도 **굵게** 가 되도록 앞에 빈칸이 없어도 받는 규칙을 더합니다.
    Bold.extend({
      addInputRules() {
        return [...(this.parent?.() ?? []), markInputRule({ find: /(?<![*\\\s])\*\*(?![\s*])([^*\n]+?)(?<!\s)\*\*$/, type: this.type })];
      },
    }),
    BulletList.extend({ addAttributes: () => ({ ...tightAttr }) }),
    OrderedList.extend({
      addAttributes() {
        return { ...this.parent?.(), ...tightAttr };
      },
    }),
    ListItem.extend({
      addKeyboardShortcuts() {
        return {
          ...this.parent?.(),
          Enter: () => {
            const { $from } = this.editor.state.selection;
            const task = $from.depth > 1 && $from.node(-1).attrs.checked != null;
            return this.editor.commands.splitListItem(this.name, task ? { checked: false } : {});
          },
        };
      },
      addAttributes: () => ({
        checked: {
          default: null,
          parseHTML: (el: HTMLElement) => (el.hasAttribute('data-checked') ? el.getAttribute('data-checked') === 'true' : null),
          renderHTML: (attrs: Record<string, unknown>) => (attrs.checked == null ? {} : { 'data-checked': String(attrs.checked) }),
        },
      }),
    }),
    Placeholder.configure({
      includeChildren: false,
      placeholder: ({ node, pos }) => {
        if (node.attrs.guide) return '';
        if (node.type.name === 'heading') return `제목 ${node.attrs.level}`;
        if (node.type.name === 'paragraph') return pos === 0 ? (opts.placeholder ?? "글을 쓰거나 '/' 를 눌러 블록 고르기") : "'/' 를 눌러 블록 고르기";
        return '';
      },
    }),
    CharacterCount,
    HandUnder,
    HandCircle,
    HandBracket,
    HandShade,
    QuestionCallout,
    Accordion,
    RawBlock,
    InlineHtml,
    SoftBreak,
    BlogImage,
    Table.extend({
      addAttributes() {
        return { ...this.parent?.(), align: { default: null, rendered: false } };
      },
    }).configure({ resizable: false, HTMLAttributes: { class: 'ed-table' } }),
    TableRow,
    TableHeader,
    TableCell,
    TableAlign,
    Guides,
    FindInBody,
    HeadingFold,
    BlockCommands,
    IndentKeys,
    NotionKeys,
  ];
}

export type { Editor };
