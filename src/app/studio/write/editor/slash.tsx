'use client';

/**
 * '/' 를 누르면 뜨는 블록 고르기 메뉴.
 * 메뉴 상태는 편집기 플러그인이 바꾸고, 화면은 React 가 그립니다.
 */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Extension, type Editor, type Range } from '@tiptap/react';
import Suggestion from '@tiptap/suggestion';
import { PluginKey } from '@tiptap/pm/state';
import clsx from 'clsx';
import s from '../write.module.css';
import { keyLabel } from './keys';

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

export const BLOCKS: BlockItem[] = [
  { id: 'p', label: '본문', hint: '보통 문단', icon: '¶', keys: 'text paragraph 본문 문단 글', shortcut: '⌘⌥0', run: (e) => e.chain().focus().setParagraph().run() },
  { id: 'h2', label: '큰 제목', hint: '## 목차에 나오는 제목', icon: 'H2', keys: 'h2 heading title 제목 큰제목', shortcut: '⌘⌥2', run: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
  { id: 'h3', label: '중간 제목', hint: '### 목차에 나오는 작은 제목', icon: 'H3', keys: 'h3 heading 제목 중간', shortcut: '⌘⌥3', run: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
  { id: 'h4', label: '작은 제목', hint: '#### 목차에는 안 나와요', icon: 'H4', keys: 'h4 heading 제목 작은', shortcut: '⌘⌥4', run: (e) => e.chain().focus().setHeading({ level: 4 }).run() },
  { id: 'ul', label: '글머리 목록', hint: '- 로 시작하는 목록', icon: '•', keys: 'ul bullet list 목록 글머리', shortcut: '⌘⇧8', run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: 'ol', label: '번호 목록', hint: '1. 로 시작하는 목록', icon: '1.', keys: 'ol ordered number list 번호 목록', shortcut: '⌘⇧7', run: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: 'task', label: '할 일 목록', hint: '- [ ] 체크 상자', icon: '☐', keys: 'todo task check 할일 체크', shortcut: '⌘↵', run: (e) => e.chain().focus().toggleTaskItem().run() },
  { id: 'quote', label: '인용', hint: '> 로 시작하는 인용', icon: '❝', keys: 'quote blockquote 인용', shortcut: '⌘⇧B', run: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: 'question', label: '궁금한 점', hint: '학습 노트의 질문 상자 (?? 띄어쓰기)', icon: '?', keys: 'question callout 질문 궁금 상자', shortcut: '⌘⇧Q', run: (e) => e.chain().focus().toggleQuestion().run() },
  { id: 'code', label: '코드', hint: '``` 코드 블록', icon: '{}', keys: 'code codeblock 코드', shortcut: '⌘⌥C', run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { id: 'hr', label: '구분선', hint: '--- 가로줄', icon: '─', keys: 'hr divider line 구분선 가로줄', run: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: 'table', label: '표', hint: '3 x 3 표', icon: '▦', keys: 'table 표', run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { id: 'sketch', label: '본문 그림', hint: '앞뒤 문단을 읽고 손그림 도표를 그려요', icon: '✎', keys: 'sketch diagram figure 그림 도표 다이어그램 도식 시각화', run: () => {} },
  { id: 'map', label: '컨셉 맵', hint: '카드와 선으로 개념을 잇는 지도', icon: '◎', keys: 'map concept canvas mindmap 컨셉맵 개념 지도 캔버스 마인드맵 관계도', run: () => {} },
  { id: 'map-ai', label: 'AI 컨셉 맵', hint: '앞뒤 문단을 읽고 AI 가 지도를 만들어요', icon: '◉', keys: 'ai map concept canvas mindmap 컨셉맵 개념 지도 캔버스 마인드맵 관계도 에이아이 자동', run: () => {} },
  { id: 'image', label: '사진', hint: '사진을 골라 넣어요. 붙여 넣기와 끌어 놓기도 돼요', icon: '▣', keys: 'image photo picture 사진 그림 이미지', run: () => {} },
  { id: 'html', label: 'HTML 원문', hint: '마크다운으로 쓸 수 없는 것을 그대로', icon: '</>', keys: 'html raw 원문 태그', run: (e) => e.chain().focus().insertRawBlock().run() },
];

/** 한글 자모를 떼지 않아도 찾을 수 있도록 공백만 무시하고 맞춰 봅니다. */
export function findBlocks(query: string, items = BLOCKS) {
  const q = query.trim().toLowerCase().replace(/\s+/g, '');
  if (!q) return items;
  return items.filter((i) => (i.label + i.keys).toLowerCase().replace(/\s+/g, '').includes(q));
}

/* ── 메뉴 상태 ── */

type MenuState = { open: boolean; items: BlockItem[]; index: number; rect: DOMRect | null; pick?: (item: BlockItem) => void };
let menu: MenuState = { open: false, items: [], index: 0, rect: null };
const listeners = new Set<() => void>();
function setMenu(next: Partial<MenuState>) {
  menu = { ...menu, ...next };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
const closed: MenuState = { open: false, items: [], index: 0, rect: null };

export const SlashCommand = Extension.create<{ onImage: () => void; onSketch: () => void; onMap: () => void; onMapAI: () => void }>({
  name: 'slashCommand',
  addOptions: () => ({ onImage: () => {}, onSketch: () => {}, onMap: () => {}, onMapAI: () => {} }),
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
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        items: ({ query }) => findBlocks(query),
        command: ({ editor, range, props }: { editor: Editor; range: Range; props: BlockItem }) => {
          editor.chain().focus().deleteRange(range).run();
          if (props.id === 'image') onImage();
          else if (props.id === 'sketch') onSketch();
          else if (props.id === 'map') onMap();
          else if (props.id === 'map-ai') onMapAI();
          else props.run(editor);
        },
        render: () => ({
          onStart: (p) => setMenu({ open: true, items: p.items, index: 0, rect: p.clientRect?.() ?? null, pick: p.command }),
          onUpdate: (p) => setMenu({ items: p.items, index: Math.min(menu.index, Math.max(0, p.items.length - 1)), rect: p.clientRect?.() ?? null, pick: p.command }),
          onExit: () => setMenu({ open: false }),
          onKeyDown: ({ event }) => {
            if (!menu.open) return false;
            const n = menu.items.length;
            if (event.key === 'ArrowDown') return setMenu({ index: n ? (menu.index + 1) % n : 0 }), true;
            if (event.key === 'ArrowUp') return setMenu({ index: n ? (menu.index - 1 + n) % n : 0 }), true;
            if (event.key === 'Enter' || event.key === 'Tab') {
              const item = menu.items[menu.index];
              if (!item) return false;
              menu.pick?.(item);
              return true;
            }
            if (event.key === 'Escape') return setMenu({ open: false }), true;
            return false;
          },
        }),
      }),
    ];
  },
});

export function SlashMenu() {
  const state = useSyncExternalStore(subscribe, () => menu, () => closed);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [state.index]);
  if (!state.open || !state.rect) return null;
  // 화면 아래쪽이 모자라면 위로 띄웁니다. (휴대폰 키보드가 올라와 있을 때)
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const below = vh - state.rect.bottom > 280;
  const style = below ? { top: state.rect.bottom + 6, left: state.rect.left } : { bottom: vh - state.rect.top + 6, left: state.rect.left };
  return (
    <div className={s.slash} style={{ ...style, left: Math.min(style.left, window.innerWidth - 300) }} role="listbox" aria-label="블록 고르기" ref={list} onMouseDown={(e) => e.preventDefault()}>
      {state.items.length === 0 ? (
        <p className={s.slashEmpty}>맞는 블록이 없어요</p>
      ) : (
        state.items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={i === state.index}
            className={clsx(s.slashItem, i === state.index && s.active)}
            onMouseEnter={() => setMenu({ index: i })}
            onClick={() => state.pick?.(item)}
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
