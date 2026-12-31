'use client';

/**
 * '/' 를 누르면 뜨는 블록 고르기 메뉴와, '[[' 를 누르면 뜨는 내 페이지 고르기 메뉴.
 * 메뉴 상태는 편집기 플러그인이 바꾸고, 화면은 React 가 그립니다.
 */
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Extension, type Editor, type Range } from '@tiptap/react';
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from '@tiptap/suggestion';
import { PluginKey } from '@tiptap/pm/state';
import clsx from 'clsx';
import s from '../write.module.css';
import { keyLabel } from './keys';
import { chooseBlock, isTurnId, leaveTitle, type TurnId } from './nest';
import { pagePath, type PageInfo } from '@/lib/pageLinks';
import { findPages, oneUrl } from '../lib/linkInfo';

export type BlockItem = {
  id: string;
  label: string;
  hint: string;
  icon: string;
  /** 찾을 때 함께 맞춰 볼 말 */
  keys: string;
  shortcut?: string;
  run: (editor: Editor) => void;
};

const turn = (id: TurnId) => (e: Editor) => void e.chain().focus().turnInto(id).run();

export const BLOCKS: BlockItem[] = [
  { id: 'p', label: '본문', hint: '보통 문단', icon: '¶', keys: 'text paragraph 본문 문단 글', shortcut: '⌘⌥0', run: turn('p') },
  { id: 'h1', label: '제목 1', hint: '# 본문에서 가장 큰 제목', icon: 'H1', keys: 'h1 1 heading1 title1 제목1', shortcut: '⌘⌥1', run: turn('h1') },
  { id: 'h2', label: '큰 제목', hint: '## 목차에 나오는 제목', icon: 'H2', keys: 'h2 heading title 제목 큰제목', shortcut: '⌘⌥2', run: turn('h2') },
  { id: 'h3', label: '중간 제목', hint: '### 목차에 나오는 작은 제목', icon: 'H3', keys: 'h3 heading 제목 중간', shortcut: '⌘⌥3', run: turn('h3') },
  { id: 'h4', label: '작은 제목', hint: '#### 목차에는 안 나와요', icon: 'H4', keys: 'h4 heading 제목 작은', run: turn('h4') },
  { id: 'ul', label: '글머리 목록', hint: '줄 앞에 - 입력 후 띄어쓰기', icon: '•', keys: 'ul bullet list 목록 글머리 글머리기호 불릿', shortcut: '⌘⌥5', run: turn('ul') },
  { id: 'ol', label: '번호 목록', hint: '줄 앞에 1. 입력 후 띄어쓰기', icon: '1.', keys: 'ol ordered number list 번호 목록 숫자', shortcut: '⌘⌥6', run: turn('ol') },
  { id: 'task', label: '할 일 목록', hint: '줄 앞에 [] 입력 후 띄어쓰기', icon: '☐', keys: 'todo task check 할일 체크', shortcut: '⌘⌥4', run: turn('task') },
  { id: 'quote', label: '인용', hint: '" 또는 | 입력 후 띄어쓰기', icon: '❝', keys: 'quote blockquote 인용', shortcut: '⌘⇧B', run: turn('quote') },
  { id: 'accordion', label: '토글', hint: '> 입력 후 띄어쓰기. 내용을 접고 펼쳐요', icon: '▸', keys: 'accordion toggle list details 접기 접기블록 펼치기 접었다 토글목록 토글 아코디언 아코디온 요약 책내용정리 스터디', shortcut: '⌘⌥7', run: turn('accordion') },
  { id: 'question', label: '콜아웃', hint: '궁금한 점, 핵심 등 종류와 색을 골라요', icon: '?', keys: 'question callout tip warning note conclusion open 질문 궁금 상자 핵심 덧붙임 경고 팁 책속문장 정리하면 결론 남은질문', shortcut: '⌘⇧Q', run: turn('question') },
  { id: 'code', label: '코드', hint: '``` 코드 블록', icon: '{}', keys: 'code codeblock 코드 코드블록', shortcut: '⌘⌥8', run: turn('code') },
  { id: 'hr', label: '구분선', hint: '--- 가로줄', icon: '─', keys: 'hr divider line 구분선 가로줄', run: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: 'table', label: '표', hint: '3 x 3 표', icon: '▦', keys: 'table 표', run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { id: 'sketch', label: '본문 그림', hint: '앞뒤 문단을 읽고 손그림 도표를 그려요', icon: '✎', keys: 'sketch diagram figure 그림 도표 다이어그램 도식 시각화', run: () => {} },
  { id: 'map', label: '컨셉 맵', hint: '카드와 선으로 개념을 잇는 지도', icon: '◎', keys: 'map concept canvas mindmap 컨셉맵 개념 지도 캔버스 마인드맵 관계도', run: () => {} },
  { id: 'map-ai', label: 'AI 컨셉 맵', hint: '앞뒤 문단을 읽고 AI 가 지도를 만들어요', icon: '◉', keys: 'ai map concept canvas mindmap 컨셉맵 개념 지도 캔버스 마인드맵 관계도 에이아이 자동', run: () => {} },
  { id: 'link', label: '내 글 링크', hint: '글, 컨셉 맵, 프로젝트를 글자나 카드로 걸어요. [[ 를 쳐도 돼요', icon: '↗', keys: 'link post card 링크 내글 글링크 다른글 연결 주소 카드 링크카드 북마크 시리즈 프로젝트 활동', run: (e) => e.chain().focus().insertContent('[[').run() },
  { id: 'map-link', label: '컨셉 맵 끼우기', hint: '올려 둔 컨셉 맵을 글 안에서 움직여 보게 넣어요', icon: '◎', keys: 'map embed concept link 컨셉맵 지도 끼우기 임베드 임베딩 링크', run: (e) => e.chain().focus().insertContent('[[컨셉맵 ').run() },
  { id: 'image', label: '사진', hint: '사진을 골라 넣어요. 붙여 넣기와 끌어 놓기도 돼요', icon: '▣', keys: 'image photo picture 사진 그림 이미지', run: () => {} },
  { id: 'html', label: 'HTML 원문', hint: '마크다운으로 쓸 수 없는 것을 그대로', icon: '</>', keys: 'html raw 원문 태그', run: (e) => e.chain().focus().insertRawBlock().run() },
  { id: 'duplicate', label: '복제', hint: '지금 블록을 아래에 하나 더 놓아요', icon: '⧉', keys: 'duplicate copy 복제 복사', shortcut: '⌘D', run: (e) => e.chain().focus().duplicateBlock().run() },
  { id: 'delete', label: '삭제', hint: '지금 블록을 지워요', icon: '✕', keys: 'delete remove 삭제 지우기', run: (e) => e.chain().focus().deleteBlock().run() },
  { id: 'help', label: '단축키와 쓰는 법', hint: '줄바꿈과 마크다운 입력 예시', icon: '?', keys: 'help shortcut keyboard 단축키 도움말 사용법 마크다운', shortcut: '⌘⇧/', run: () => {} },
];

/** 한글 자모를 떼지 않아도 찾을 수 있도록 공백만 무시하고 맞춰 봅니다. */
export function findBlocks(query: string, items = BLOCKS) {
  const normalized = query.toLowerCase().replace(/\s+/g, '');
  const q = normalized.replace(/^(?:turn|전환|바꾸기)/, '').replace(/^(?:제목|heading)?([1-4])$/, 'h$1');
  const choices = /^(?:turn|전환|바꾸기)/.test(normalized) ? items.filter((i) => isTurnId(i.id)) : items;
  if (!q) return choices;
  return choices.filter((i) => i.label.replace(/\s+/g, '').toLowerCase().includes(q) || i.keys.includes(q));
}

/* ── 메뉴 상태 ── */

type MenuProps = SuggestionProps<BlockItem, BlockItem>;
type MenuState = { props: MenuProps | null; items: BlockItem[]; index: number; empty: string };
const NO_BLOCK = '맞는 블록이 없어요. Esc로 닫을 수 있어요.';
const closed: MenuState = { props: null, items: [], index: 0, empty: NO_BLOCK };
let menu = closed;
export const isSlashOpen = () => menu.props !== null;
const listeners = new Set<() => void>();
function setMenu(next: Partial<MenuState>) {
  menu = { ...menu, ...next };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
/** 목록을 띄우고 방향키, Enter, Tab 으로 고르는 일은 두 메뉴가 같습니다. */
function menuOf(find: (props: MenuProps) => BlockItem[], empty = NO_BLOCK) {
  const update = (props: MenuProps) => {
    if (props.query === menu.props?.query && menu.props.range.from === props.range.from) return;
    setMenu({ props, items: find(props), index: 0, empty });
  };
  return {
    onStart: update,
    onUpdate: update,
    onExit: () => setMenu(closed),
    onKeyDown: ({ event, view }: SuggestionKeyDownProps) => {
      if (!menu.props || event.isComposing || view.composing || event.keyCode === 229 || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return false;
      const n = menu.items.length;
      if (!n) return false;
      if (event.key === 'ArrowDown') return setMenu({ index: (menu.index + 1) % n }), true;
      if (event.key === 'ArrowUp') return setMenu({ index: (menu.index - 1 + n) % n }), true;
      if (event.key === 'Enter' || event.key === 'Tab') {
        const item = menu.items[menu.index];
        if (!item) return false;
        menu.props.command(item);
        return true;
      }
      return false;
    },
  };
}
/** 새 블록을 넣지 않고 지금 블록에 하는 일. 표 안에서는 표 전체가 바뀌므로 보이지 않습니다. */
const ACTIONS = ['duplicate', 'delete'];
// 마크다운의 표 안에는 여러 문단을 품은 상자를 넣을 수 없습니다.
const slashItems = (props: MenuProps) => findBlocks(props.query, props.editor.isActive('table') ? BLOCKS.filter((b) => !['question', 'accordion', ...ACTIONS].includes(b.id)) : BLOCKS);

/* ── 내 글과 컨셉 맵으로 가는 링크 ── */

/** 넣은 링크 글자의 자리. 바로 이어서 카드로 볼지 고르게 할 때 씁니다. */
export type Placed = { from: number; to: number; href: string };
const linkTo = (href: string, text: string) => (e: Editor): Placed => {
  e.chain().focus().insertContent([{ type: 'text', text, marks: [{ type: 'link', attrs: { href } }] }]).unsetMark('link').run();
  const to = e.state.selection.from;
  return { from: to - text.length, to, href };
};
const PAGE_ICON: Record<PageInfo['kind'], string> = { post: '↗', map: '◎', series: '▤', project: '◆', activity: '☆', 'open-source': '⑂' };
type PageItem = BlockItem & { place: (e: Editor) => Placed };
const pageItem = (p: PageInfo): PageItem => ({
  id: `page-${pagePath(p.href).slice(1).replace(/\//g, '-')}`,
  label: p.title,
  hint: [p.label, p.date].filter(Boolean).join(', '),
  icon: PAGE_ICON[p.kind],
  keys: '',
  run: () => {},
  place: linkTo(p.href, p.title),
});

export const PostLink = Extension.create<{ pages: () => PageInfo[]; onPlaced: (at: Placed) => void }>({
  name: 'postLink',
  priority: 1190,
  addOptions: () => ({ pages: () => [], onPlaced: () => {} }),
  addProseMirrorPlugins() {
    const items = ({ query }: MenuProps): BlockItem[] => {
      const q = query.replace(/]+$/, '');
      const url = oneUrl(q);
      return url ? [{ id: 'url', label: url, hint: '이 주소로 링크를 걸어요', icon: '↗', keys: '', run: linkTo(url, url) }] : findPages(q, this.options.pages()).map(pageItem);
    };
    return [
      Suggestion<BlockItem, BlockItem>({
        editor: this.editor,
        pluginKey: new PluginKey('postLink'),
        char: '[[',
        allowSpaces: true,
        allowedPrefixes: null,
        floatingUi: { strategy: 'fixed' },
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        command: ({ editor, range, props }: { editor: Editor; range: Range; props: BlockItem }) => {
          editor.commands.deleteRange(range);
          if ('place' in props) this.options.onPlaced((props as PageItem).place(editor));
          else props.run(editor);
        },
        render: () => menuOf(items, '맞는 페이지가 없어요. 제목의 다른 낱말로 찾아보거나 Esc로 닫아 주세요.'),
      }),
    ];
  },
});

export const SlashCommand = Extension.create<{ onImage: () => void; onSketch: () => void; onMap: () => void; onMapAI: () => void; onHelp: () => void }>({
  name: 'slashCommand',
  priority: 1200,
  addOptions: () => ({ onImage: () => {}, onSketch: () => {}, onMap: () => {}, onMapAI: () => {}, onHelp: () => {} }),
  addProseMirrorPlugins() {
    const onImage = () => this.options.onImage();
    const onSketch = () => this.options.onSketch();
    const onMap = () => this.options.onMap();
    const onMapAI = () => this.options.onMapAI();
    return [
      Suggestion<BlockItem, BlockItem>({
        editor: this.editor,
        pluginKey: new PluginKey('slashCommand'),
        char: '/',
        allowSpaces: false,
        floatingUi: { strategy: 'fixed' },
        allow: ({ state, range }) => {
          const pos = state.doc.resolve(range.from);
          return !pos.parent.type.spec.code && !state.selection.$from.marks().some((mark) => mark.type.spec.code || mark.type.name === 'link');
        },
        command: ({ editor, range, props }: { editor: Editor; range: Range; props: BlockItem }) => {
          // 문단 끝에서 ' /h2'로 바꿨다면 명령을 위해 띄운 한 칸도 지웁니다.
          const pos = editor.state.doc.resolve(range.from);
          const turning = /^\/(?:turn|전환|바꾸기)/.test(editor.state.doc.textBetween(range.from, range.to));
          const removeSpace = pos.parentOffset > 0 && pos.nodeBefore?.text?.endsWith(' ') && range.to === pos.end();
          editor.commands.deleteRange({ from: range.from - (removeSpace ? 1 : 0), to: range.to });
          if (isTurnId(props.id)) {
            const tr = chooseBlock(editor.state, props.id, turning);
            if (tr) editor.view.dispatch(tr.scrollIntoView());
            editor.view.focus();
            return;
          }
          const down = props.id === 'help' || ACTIONS.includes(props.id) ? null : leaveTitle(editor.state);
          if (down) editor.view.dispatch(down);
          if (props.id === 'help') this.options.onHelp();
          else if (props.id === 'image') onImage();
          else if (props.id === 'sketch') onSketch();
          else if (props.id === 'map') onMap();
          else if (props.id === 'map-ai') onMapAI();
          else props.run(editor);
        },
        render: () => menuOf(slashItems),
      }),
    ];
  },
});

export function SlashMenu() {
  const state = useSyncExternalStore(subscribe, () => menu, () => closed);
  const list = useRef<HTMLDivElement>(null);
  const { props, items, index, empty } = state;
  useLayoutEffect(() => {
    const el = list.current;
    if (!props || !el) return;
    // Tiptap이 스크롤이나 키보드 높이 변화를 추적합니다. 보이는 화면 양옆에 여백을 남깁니다.
    return props.mount(el, {
      onPosition: ({ x, y }) => {
        const vv = window.visualViewport;
        const top = vv?.offsetTop ?? 0;
        const height = vv?.height ?? window.innerHeight;
        const width = vv?.width ?? window.innerWidth;
        el.style.maxHeight = `${Math.min(340, height * 0.45)}px`;
        el.style.left = `${Math.max(8, Math.min(x, width - el.offsetWidth - 8))}px`;
        el.style.top = `${Math.max(top + 8, Math.min(y, top + height - el.offsetHeight - 8))}px`;
        el.style.visibility = 'visible';
      },
    });
  }, [props]);
  useEffect(() => {
    if (!props) return;
    const dom = props.editor.view.dom;
    dom.setAttribute('aria-controls', 'editor-block-options');
    if (items[index]) dom.setAttribute('aria-activedescendant', `editor-block-${items[index].id}`);
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    return () => {
      dom.removeAttribute('aria-controls');
      dom.removeAttribute('aria-activedescendant');
    };
  }, [index, items, props]);
  if (!props) return null;
  return (
    <div id="editor-block-options" className={s.slash} role="listbox" aria-label="블록 고르기" ref={list} onMouseDown={(e) => e.preventDefault()}>
      {items.length === 0 ? (
        <p className={s.slashEmpty} role="option" aria-disabled="true">{empty}</p>
      ) : (
        items.map((item, i) => (
          <button
            key={item.id}
            id={`editor-block-${item.id}`}
            tabIndex={-1}
            type="button"
            role="option"
            aria-selected={i === state.index}
            className={clsx(s.slashItem, i === state.index && s.active)}
            onMouseMove={() => i !== index && setMenu({ index: i })}
            onClick={() => props.command(item)}
          >
            <span className={s.slashIcon}>{item.icon}</span>
            <span className={s.slashText}>
              <b>{item.label}</b>
              <small>{item.hint}</small>
            </span>
            {item.shortcut && <kbd>{keyLabel(item.shortcut)}</kbd>}
          </button>
        ))
      )}
    </div>
  );
}
