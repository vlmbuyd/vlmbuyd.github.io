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
import { CharacterCount } from '@tiptap/extensions';
import { BlogImage } from './photoView';
import { PageLink } from './pageLinkView';
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table';
import { closeHistory } from '@tiptap/pm/history';
import { NodeSelection, Plugin, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { DOMParser as PMParser, Fragment, type ResolvedPos } from '@tiptap/pm/model';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { currentUnit, unitAt, unitAtPoint } from './blocks';
import { BlockSelection, isPicked, pick } from './blockSelection';
import { checkUnits, deleteUnits, duplicateUnits, enterUnit, extendPick, pickAll, pickHere, shiftUnits, stepUnit } from './pick';
import { inQuote, backspaceKey, deleteKey, enterKey, shiftCode, shiftSelection, turnHere, turnSelection, type TurnId } from './nest';
import { switchAll, switchCurrent, Toggles } from './toggles';
import { isMac } from './keys';
import { boxColor, boxKind, boxSpec, boxView } from './boxView';
import { FindInBody } from './find';
import { Guides } from './guides';
import { HeadingFold } from './fold';
import { TableAlign } from './tableTools';
import { clearInk, flipInk } from './ink';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    blog: {
      toggleHandUnder: () => ReturnType;
      toggleHandCircle: () => ReturnType;
      toggleHandBracket: () => ReturnType;
      toggleHandShade: () => ReturnType;
      clearInk: () => ReturnType;
      turnInto: (id: TurnId) => ReturnType;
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
    return { toggleHandUnder: flipInk('handUnder') };
  },
  addKeyboardShortcuts() {
    return { 'Mod-u': () => this.editor.commands.toggleHandUnder(), 'Mod-Shift-h': () => this.editor.commands.toggleHandUnder() };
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
    return { toggleHandCircle: flipInk('handCircle') };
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
    return { toggleHandBracket: flipInk('handBracket') };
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
    return { toggleHandShade: flipInk('handShade') };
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
  addKeyboardShortcuts() {
    return { 'Mod-Shift-q': () => this.editor.commands.turnInto('question') };
  },
});

/** 토글의 제목. 본문과 같은 한 줄이라 그 자리에서 쓰고, 방향키와 Enter, Backspace 로 본문과 이어집니다. */
const AccordionTitle = Node.create({
  name: 'accordionTitle',
  content: 'text*',
  marks: '',
  defining: true,
  parseHTML: () => [{ tag: 'summary[data-toggle-title]' }],
  renderHTML: () => ['summary', { 'data-toggle-title': '' }, 0],
});

const Accordion = Node.create({
  name: 'accordion',
  group: 'block',
  content: 'accordionTitle block+',
  defining: true,
  addAttributes: () => ({
    tag: { default: '', parseHTML: el => el.dataset.boxTag ?? el.querySelector('.book-summary-tag')?.textContent ?? '' },
    color: { default: 'blue', parseHTML: el => boxColor(el.dataset.boxColor) },
    // 붙여 넣은 토글은 새 글의 다른 문단을 흡수하지 않도록 시작과 끝을 둘 다 명시합니다.
    legacy: { default: false, rendered: false },
    marker: { default: false, rendered: false },
  }),
  // 편집기에서 복사한 토글과 블로그 화면, 다른 앱의 <details> 를 모두 토글로 받습니다.
  parseHTML: () => [{
    tag: 'details',
    getContent(el, schema) {
      const source = el as HTMLElement;
      const summary = source.querySelector(':scope > summary');
      const title = source.dataset.boxTitle ?? (summary?.querySelector('.book-summary-title') ?? summary)?.textContent?.trim() ?? '';
      const body = (source.querySelector(':scope > .book-summary-body') ?? source).cloneNode(true) as HTMLElement;
      body.querySelector(':scope > summary')?.remove();
      const inner = PMParser.fromSchema(schema).parse(body).content;
      return Fragment.from(schema.nodes.accordionTitle.create(null, title ? schema.text(title) : null)).append(inner);
    },
  }],
  renderHTML: ({ node }) => boxSpec(node),
  addNodeView: () => boxView,
});

/** 문단 아래로 들여 쓴 블록 묶음 (노션의 Tab) */
const Indent = Node.create({
  name: 'indent',
  group: 'block',
  content: 'block+',
  parseHTML: () => [{ tag: 'div.indent' }],
  renderHTML: () => ['div', { class: 'indent' }, 0],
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

const BlockCommands = Extension.create({
  name: 'blockCommands',
  priority: 250,
  addCommands() {
    const run = (make: (state: EditorState) => Transaction | null) => ({ state, dispatch }: CommandProps) => {
      const tr = make(state);
      if (tr && dispatch) closeHistory(tr).scrollIntoView();
      return !!tr;
    };
    return {
      clearInk,
      moveBlock: (dir: -1 | 1) => run((state) => shiftUnits(state, dir)),
      duplicateBlock: () => run(duplicateUnits),
      deleteBlock: () => run(deleteUnits),
      toggleTaskItem:
        (mode = 'format') =>
        ({ state, dispatch, chain }: CommandProps) => {
          if (mode === 'check' && checkUnits(state)) return true;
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
          return chain().turnInto('task').run();
        },
      turnInto:
        (id: TurnId) =>
        ({ state, dispatch }: CommandProps) => {
          const next = turnSelection(state, id);
          if (next && dispatch) closeHistory(next).scrollIntoView();
          return !!next;
        },
    };
  },
  addKeyboardShortcuts() {
    // 맨 위나 맨 아래라 옮길 곳이 없어도, 글자를 끝까지 고르는 브라우저의 기본 동작이 나오지 않게 받아 둡니다.
    const move = (dir: 1 | -1) => () => {
      this.editor.commands.moveBlock(dir);
      return true;
    };
    return {
      'Mod-Shift-ArrowUp': move(-1),
      'Mod-Shift-ArrowDown': move(1),
      'Alt-ArrowUp': move(-1),
      'Alt-ArrowDown': move(1),
      'Mod-d': () => this.editor.commands.duplicateBlock(),
      'Mod-Enter': () => {
        if (checkUnits(this.editor.state)) return this.editor.commands.toggleTaskItem('check');
        const { $from } = this.editor.state.selection;
        const unit = unitAt($from);
        if (unit?.node.attrs.checked == null && switchCurrent(this.editor.view)) return true;
        return this.editor.isActive('listItem') && !this.editor.isActive('codeBlock') ? this.editor.commands.toggleTaskItem('check') : false;
      },
      'Mod-Alt-t': () => switchAll(this.editor.view),
    };
  },
});

/* ───────────────────────── 노션처럼 ───────────────────────── */

/** 노션의 Tab, Enter, Backspace. 목록의 키보다 먼저 돕니다. (규칙은 nest.ts) */
const BlockKeys = Extension.create({
  name: 'blockKeys',
  priority: 200,
  addKeyboardShortcuts() {
    const run = (make: (state: EditorState) => Transaction | null) => {
      const { state, view } = this.editor;
      const tr = make(state);
      // 이어서 빠르게 친 글과 섞이지 않고 되돌리기 한 번에 이 동작만 풀립니다.
      if (tr) view.dispatch(closeHistory(tr).scrollIntoView());
      return !!tr;
    };
    const shift = (dir: 1 | -1) => () => {
      if (this.editor.isActive('table') || this.editor.isActive('rawBlock')) return false;
      if (!run((state) => shiftCode(state, dir))) run((state) => shiftSelection(state, dir));
      // 더 옮길 곳이 없어도 화면 밖으로 초점이 빠지지 않게 받아 둡니다.
      return true;
    };
    return {
      Tab: shift(1),
      'Shift-Tab': shift(-1),
      Enter: () => run(enterKey),
      // 제목은 한 줄이라 줄을 바꾸지 않습니다.
      'Shift-Enter': () => this.editor.isActive('accordionTitle'),
      Delete: () => run(isPicked(this.editor.state) ? deleteUnits : deleteKey),
      Backspace: () => {
        const { selection } = this.editor.state;
        if (isPicked(this.editor.state)) return run(deleteUnits);
        if (!selection.empty || selection.$from.parentOffset > 0) return false;
        // 자동으로 바뀐 직후라면 친 글자로 되돌리는 것이 먼저입니다.
        if (this.editor.can().undoInputRule()) return this.editor.commands.undoInputRule();
        return run(backspaceKey);
      },
    };
  },
  addInputRules() {
    /** 줄 맨 앞에서 치면 그 블록이 통째로 바뀌는 규칙 */
    const rule = (find: RegExp, id: TurnId | ((match: RegExpMatchArray) => TurnId), when: (own: string, $from: ResolvedPos) => boolean, opts?: (match: RegExpMatchArray) => { language?: string | null; checked?: boolean }) =>
      new InputRule({
        find,
        handler: ({ state, range, match }) => {
          const { tr } = state;
          const unit = unitAt(tr.selection.$from);
          if (!unit || !when(unit.node.type.name, tr.selection.$from)) return null;
          tr.delete(range.from, range.to);
          if (!turnHere(tr, typeof id === 'string' ? id : id(match), opts?.(match))) return null;
        },
      });
    // 콜아웃의 첫 줄에서는 콜아웃을 풀지 않고 그 안에 목록과 제목을 만듭니다. (그 밖의 줄은 각 블록의 기본 규칙이 맡습니다)
    const own = (name: string) => name === 'listItem' || name === 'blockquote';
    const line = (name: string) => own(name) || name === 'paragraph';
    // 제목이나 토글 앞에서 쳐도 노션처럼 그 블록이 바뀝니다.
    const boxed = (name: string) => own(name) || name === 'accordion' || name === 'heading';
    const any = (name: string) => boxed(name) || name === 'paragraph';
    const quoted = (_: string, $from: ResolvedPos) => inQuote($from);
    return [
      // 노션에서 > 는 토글이고 " 와 | 가 인용입니다. 제목 앞에서도 > 를 치면 그 제목이 토글이 됩니다.
      rule(/^>\s$/, 'accordion', (name) => line(name) || name === 'heading'),
      rule(/^["“”|]\s$/, 'quote', any),
      rule(/^\?\?\s$/, 'question', any),
      rule(/^\[( |x)?\]\s$/i, 'task', any, (m) => ({ checked: m[1]?.toLowerCase() === 'x' })),
      rule(/^(#{1,4})\s$/, (m) => `h${m[1].length}` as TurnId, own),
      rule(/^[-*+]\s$/, 'ul', boxed),
      rule(/^(?:1|a|i)[.)]\s$/, 'ol', boxed),
      // 인용 안에서 Shift-Enter 로 나눈 줄의 맨 앞에서도 목록이 시작됩니다.
      rule(/(?<=\n|%leaf%)[-*+]\s$/, 'ul', quoted),
      rule(/(?<=\n|%leaf%)(?:1|a|i)[.)]\s$/, 'ol', quoted),
      rule(/(?<=\n|%leaf%)\[( |x)?\]\s$/i, 'task', quoted, (m) => ({ checked: m[1]?.toLowerCase() === 'x' })),
      rule(/^```([a-z0-9+#-]+)?[\s\n]$/, 'code', own, (m) => ({ language: m[1] ?? null })),
    ];
  },
});

/** 커서가 있는 빈 줄의 안내 글. 노션처럼 목록과 인용 안에서는 그 블록의 이름을 보여 줍니다. */
const Placeholders = Extension.create<{ first?: string }>({
  name: 'placeholder',
  addOptions: () => ({ first: undefined }),
  addProseMirrorPlugins() {
    const { first = "글을 쓰거나 '/' 를 눌러 블록 고르기" } = this.options;
    const hint = ($from: ResolvedPos) => {
      const node = $from.parent;
      if (node.childCount || node.attrs.guide) return '';
      if (node.type.name === 'heading') return `제목 ${node.attrs.level}`;
      if (node.type.name !== 'paragraph') return '';
      const box = $from.node(-1);
      if (/^table/.test(box.type.name)) return '';
      if ($from.index(-1) === 0) {
        if (box.type.name === 'listItem') return box.attrs.checked == null ? '목록' : '할 일';
        if (box.type.name === 'blockquote') return '인용';
      }
      return $from.pos === 1 ? first : "'/' 를 눌러 블록 고르기";
    };
    return [new Plugin({
      props: {
        decorations: ({ doc, selection }) => {
          const only = doc.childCount === 1 && doc.firstChild!.type.name === 'paragraph';
          const $from = only ? doc.resolve(1) : selection.$from;
          if ((!only && !selection.empty) || !$from.parent.isTextblock) return null;
          const text = hint($from);
          return text ? DecorationSet.create(doc, [Decoration.node($from.before(), $from.after(), { class: only ? 'is-empty is-editor-empty' : 'is-empty', 'data-placeholder': text })]) : null;
        },
      },
    })];
  },
});

const turnByDigit: Record<string, TurnId> = { 0: 'p', 1: 'h1', 2: 'h2', 3: 'h3', 4: 'task', 5: 'ul', 6: 'ol', 7: 'accordion', 8: 'code' };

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
          // 블록을 고른 뒤에는 방향키로 블록을 오가고, Shift 와 함께 누르면 범위를 넓히고, Enter 나 Esc 로 그 블록의 글에 들어갑니다.
          if (isPicked(view.state) && !event.metaKey && !event.ctrlKey && !event.altKey) {
            const dir = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
            const into = (event.key === 'Enter' || event.key === 'Escape') && !event.shiftKey;
            const tr = dir ? (event.shiftKey ? extendPick : stepUnit)(view.state, dir) : into ? enterUnit(view.state) : null;
            if (tr) view.dispatch(tr);
            // 더 갈 블록이 없어도 고른 것이 풀리지 않게 받아 둡니다.
            if (tr || (dir && view.state.selection instanceof BlockSelection)) return true;
          }
          const alt = event.altKey && !event.shiftKey && (isMac() ? event.metaKey : event.ctrlKey);
          const shift = !isMac() && event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey;
          if (!alt && !shift) return false;
          // 한글 키보드나 Shift와 조합했을 때 event.key가 기호여도 같은 숫자 키를 씁니다.
          const digit = /^Digit([0-8])$/.exec(event.code)?.[1];
          if (digit == null || editor.isActive('rawBlock')) return false;
          return editor.commands.turnInto(turnByDigit[digit]);
        },
        // 고른 블록이라는 표시. 덮어 보이는 색은 PickedArea 가 그립니다.
        decorations({ doc, selection }) {
          const units = selection instanceof BlockSelection ? selection.units : selection instanceof NodeSelection && selection.node.isBlock ? [{ pos: selection.from, node: selection.node }] : null;
          return units && DecorationSet.create(doc, units.map((u) => Decoration.node(u.pos, u.pos + u.node.nodeSize, { class: 'ed-picked' })));
        },
        handleDOMEvents: {
          mousedown(view, event) {
            const { state } = view;
            if (event.button !== 0) return false;
            // 블록을 고른 채 Shift 를 누르고 클릭하면 그 사이의 블록을 모두 고릅니다.
            if (event.shiftKey && isPicked(state)) {
              const hit = unitAtPoint(view, event.clientY, true);
              if (!hit) return false;
              event.preventDefault();
              view.dispatch(state.tr.setSelection(pick(state.doc, state.selection.anchor, hit.unit.pos)));
              return true;
            }
            // 노션처럼 ⌘ 와 Shift 를 함께 누르고 클릭하면 커서 대신 그 블록을 통째로 고릅니다.
            if (event.shiftKey && (event.metaKey || event.ctrlKey)) {
              const hit = unitAtPoint(view, event.clientY, true);
              if (!hit) return false;
              event.preventDefault();
              view.dispatch(state.tr.setSelection(pick(state.doc, hit.unit.pos)));
              view.focus();
              return true;
            }
            // 글 아래의 빈 곳을 누르면 맨 끝에 새 줄을 시작합니다. 이미 빈 줄이면 그 줄로 갑니다.
            const last = view.dom.lastElementChild;
            if (event.target !== view.dom || !last || event.clientY <= last.getBoundingClientRect().bottom) return false;
            event.preventDefault();
            const { tr, doc, schema } = state;
            if (doc.lastChild!.type.name !== 'paragraph' || doc.lastChild!.childCount) tr.insert(doc.content.size, schema.nodes.paragraph.create());
            view.dispatch(tr.setSelection(TextSelection.atEnd(tr.doc)).scrollIntoView());
            view.focus();
            return true;
          },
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
      'Mod-a': () => {
        const { state, view } = ed();
        const { $from, $to } = state.selection;
        if (ed().isActive('table')) return false;
        // 한 번 더 누르면 모든 블록을 고릅니다. 그대로 옮기거나 종류를 바꾸고 지울 수 있습니다.
        if (!$from.parent.isTextblock || !$from.sameParent($to) || ($from.pos === $from.start() && $to.pos === $to.end())) {
          view.dispatch(pickAll(state));
          return true;
        }
        view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, $from.start(), $to.end())));
        return true;
      },
      // Esc: 지금 블록을 통째로 고릅니다. 고른 뒤 ⌘C, ⌘D, 지우기, ⌘⇧↑↓ 가 블록 단위로 움직여요.
      Escape: () => {
        const { state, view } = ed();
        if (state.selection instanceof NodeSelection) return false;
        const tr = pickHere(state);
        if (tr) view.dispatch(tr);
        return !!tr;
      },
    };
  },
  addInputRules() {
    return [
      wrappingInputRule({ find: /^[ai]\.\s$/, type: this.editor.schema.nodes.orderedList }),
      markInputRule({ find: /(?:^|\s)~(?![~\s])([^~\n]+?)(?<!\s)~$/, type: this.editor.schema.marks.strike }),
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
      // 기본 규칙의 > 는 노션에서 토글입니다. 인용은 " 로 시작합니다.
      addInputRules: () => [],
      addKeyboardShortcuts() {
        return { 'Mod-Shift-b': () => this.editor.commands.turnInto('quote') };
      },
      addAttributes: () => ({
        color: { default: null, parseHTML: el => boxColor(el.dataset.boxColor) },
      }),
      renderHTML: ({ node }) => boxSpec(node),
      addNodeView: () => boxView,
    }),
    BlogCodeBlock,
    // 기존 글의 굵은 글자나 손 밑줄 안에 있는 인라인 코드도 서식을 보존합니다.
    Code.extend({
      excludes: '',
      addCommands() {
        return { ...this.parent?.(), toggleCode: flipInk('code') };
      },
    }),
    // 한국어 바로 옆에서도 **굵게** 와 *기울임* 이 되도록 앞에 빈칸이 없어도 받는 규칙을 더합니다.
    Bold.extend({
      addCommands() {
        return { ...this.parent?.(), toggleBold: flipInk('bold') };
      },
      addInputRules() {
        return [...(this.parent?.() ?? []), markInputRule({ find: /(?<![*\\\s])\*\*(?![\s*])([^*\n]+?)(?<!\s)\*\*$/, type: this.type })];
      },
    }),
    Extension.create({
      name: 'italicAnywhere',
      // 기본 명령보다 나중에 등록해 덮어씁니다.
      addCommands: () => ({ toggleItalic: flipInk('italic'), toggleStrike: flipInk('strike') }),
      addInputRules() {
        return [markInputRule({ find: /(?<![*\\\s])\*(?![\s*])([^*\n]+?)(?<![\s*])\*$/, type: this.editor.schema.marks.italic })];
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
    Placeholders.configure({ first: opts.placeholder }),
    CharacterCount,
    HandUnder,
    HandCircle,
    HandBracket,
    HandShade,
    QuestionCallout,
    AccordionTitle,
    Accordion,
    Indent,
    RawBlock,
    PageLink,
    InlineHtml,
    SoftBreak,
    BlogImage,
    Table.extend({
      addAttributes() {
        return { ...this.parent?.(), align: { default: null, rendered: false } };
      },
    }).configure({ resizable: false, allowTableNodeSelection: true, HTMLAttributes: { class: 'ed-table' } }),
    TableRow,
    TableHeader,
    TableCell,
    TableAlign,
    Guides,
    FindInBody,
    HeadingFold,
    BlockCommands,
    BlockKeys,
    Toggles,
    NotionKeys,
  ];
}

export type { Editor };
