/**
 * 내 블로그의 다른 페이지로 가는 링크 카드 블록. 저장 형식과 그리는 함수는 src/lib/pageLinks.ts 에 있습니다.
 * 블로그와 같은 카드를 그리고, 아래 단추로 글자 링크, 작은 카드, 큰 카드, 끼운 지도 사이를 바꿉니다.
 */
import { Node, type Editor } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import type { NodeView } from '@tiptap/pm/view';
import { desktop } from '@/lib/desktop';
import { SITE } from '@/data/site';
import { findPage, loadPages } from '@/lib/pageIndex';
import { isMapPath, pageLinkHtml, type PageInfo, type PageLinkAttrs, type PageLook } from '@/lib/pageLinks';

export type LinkLook = 'text' | PageLook;
const LOOKS: { id: LinkLook; label: string; hint: string }[] = [
  { id: 'text', label: '글자 링크', hint: '제목에 밑줄을 그은 보통 링크예요' },
  { id: 'small', label: '작은 카드', hint: '작은 그림과 제목을 한 줄에 담아요' },
  { id: 'big', label: '큰 카드', hint: '그림을 크게 보여 줘요' },
  { id: 'map', label: '지도 끼우기', hint: '글 안에서 움직여 보고, 크게도 볼 수 있어요' },
];
/** 이 주소로 고를 수 있는 모양. 지도 끼우기는 컨셉 맵에만 있습니다. */
export const looksFor = (href: string) => LOOKS.filter((l) => l.id !== 'map' || isMapPath(href));

/** 링크 글자가 있던 자리에 고른 모양의 링크를 놓습니다. 문장 속에서 카드를 고르면 카드는 그 문장 아래에 들어가고, keep 이면 문장의 링크도 남깁니다. */
export function placeLink(editor: Editor, { from, to }: { from: number; to: number }, look: LinkLook, page: Pick<PageInfo, 'href' | 'title'>, keep = false) {
  const { state, view } = editor;
  const { schema } = state;
  const tr = state.tr;
  if (look === 'text') {
    tr.replaceWith(from, to, schema.text(page.title, [schema.marks.link.create({ href: page.href })])).removeStoredMark(schema.marks.link);
  } else {
    const card = schema.nodes.pageLink.create({ href: page.href, title: page.title, look });
    const $at = state.doc.resolve(from);
    const line = $at.parent;
    const rest = line.textBetween(0, $at.parentOffset) + line.textBetween(to - $at.start(), line.content.size);
    const alone = line.type.name === 'paragraph' && !rest.trim() && !($at.node(-1).type.name === 'listItem' && $at.index(-1) === 0);
    if (alone) tr.replaceWith($at.before(), $at.after(), card);
    else {
      tr.insert($at.after(), card);
      if (!keep || !rest.trim()) tr.delete(from, to);
    }
    // 카드 다음 줄에서 이어 쓰게 합니다.
    const end = tr.mapping.map($at.after());
    if (!tr.doc.nodeAt(end)) tr.insert(end, schema.nodes.paragraph.create());
    tr.setSelection(TextSelection.near(tr.doc.resolve(end + 1)));
  }
  view.dispatch(tr.scrollIntoView());
  view.focus();
}

export const pageUrl = (href: string) => (desktop ? new URL(href, SITE.url).href : href);

class PageLinkView implements NodeView {
  dom = document.createElement('div');
  private figure = document.createElement('div');
  private name = document.createElement('span');
  private looks = new Map<LinkLook, HTMLButtonElement>();
  private drawn = '';
  private off?: () => void;
  private alive = true;

  constructor(private node: PMNode, private editor: Editor, private getPos: () => number | undefined) {
    this.dom.className = 'ed-sketch ed-page';
    this.dom.contentEditable = 'false';
    this.figure.className = 'ed-sketch-figure';
    const bar = document.createElement('div');
    bar.className = 'ed-sketch-bar';
    const group = document.createElement('div');
    group.className = 'ed-page-looks';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '링크 모양');
    for (const l of looksFor(node.attrs.href)) {
      const b = this.button(l.label, () => this.turn(l.id));
      b.dataset.look = l.id;
      b.title = l.hint;
      this.looks.set(l.id, b);
      group.append(b);
    }
    bar.append(
      this.name,
      group,
      this.button('열기', () => window.open(pageUrl(this.node.attrs.href), '_blank', 'noopener')),
      this.button('지우기', () => {
        const pos = this.getPos();
        if (pos != null) this.editor.chain().focus().deleteRange({ from: pos, to: pos + this.node.nodeSize }).run();
      }),
    );
    this.dom.append(this.figure, bar);
    // 카드를 눌러도 페이지로 가지 않고 블록만 고릅니다.
    this.figure.addEventListener('click', (e) => {
      e.preventDefault();
      const pos = this.getPos();
      if (pos == null) return;
      this.editor.view.dispatch(this.editor.state.tr.setSelection(NodeSelection.create(this.editor.state.doc, pos)));
      this.editor.view.focus();
    });
    this.draw();
    void loadPages().then(() => this.alive && this.draw());
  }

  private button(text: string, run: () => void) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', run);
    return b;
  }

  private turn(look: LinkLook) {
    const pos = this.getPos();
    if (pos == null) return;
    const { state, view } = this.editor;
    const { href, title } = this.node.attrs as PageLinkAttrs;
    if (look !== 'text') return view.dispatch(state.tr.setNodeMarkup(pos, undefined, { href, title, look }));
    const { schema } = state;
    const line = schema.nodes.paragraph.create(null, schema.text(title, [schema.marks.link.create({ href })]));
    const tr = state.tr.replaceWith(pos, pos + this.node.nodeSize, line);
    view.dispatch(tr.setSelection(TextSelection.create(tr.doc, pos + 1 + title.length)).removeStoredMark(schema.marks.link).scrollIntoView());
    view.focus();
  }

  private draw() {
    const attrs = this.node.attrs as PageLinkAttrs;
    const page = findPage(attrs.href);
    const html = pageLinkHtml(attrs, page);
    if (html === this.drawn) return;
    this.drawn = html;
    this.off?.();
    this.off = undefined;
    this.name.textContent = page?.label ?? '내 블로그';
    for (const [id, b] of this.looks) b.setAttribute('aria-pressed', String(id === attrs.look));
    this.figure.innerHTML = html;
    this.figure.querySelectorAll('a').forEach((a) => {
      a.tabIndex = -1;
      a.draggable = false;
    });
    const host = this.figure.querySelector<HTMLElement>('.concept-map-view');
    if (!host || !page?.map) return;
    // 편집기에서는 보기만 하는 지도를 놓습니다. 움직여 보는 것은 미리보기와 글에서 합니다.
    Promise.all([import('@/components/ConceptMapView'), fetch(page.map.src).then((r) => r.json())])
      .then(([{ mountInlineMap }, { canvas, concepts, title }]) => {
        if (this.alive && this.drawn === html) this.off = mountInlineMap(host, { ...canvas, title }, { still: true, road: !!concepts }).off;
      })
      .catch(() => {});
  }

  update(node: PMNode) {
    if (node.type !== this.node.type || node.attrs.href !== this.node.attrs.href) return false;
    this.node = node;
    this.draw();
    return true;
  }

  stopEvent(e: Event) {
    return !!(e.target as HTMLElement).closest?.('.ed-sketch-bar');
  }

  ignoreMutation() {
    return true;
  }

  destroy() {
    this.alive = false;
    this.off?.();
  }
}

export const PageLink = Node.create({
  name: 'pageLink',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes: () => ({ href: { default: '' }, title: { default: '' }, look: { default: 'small' } }),
  // 블로그 화면에서 복사한 카드도 그대로 카드로 붙습니다.
  parseHTML: () => [
    {
      tag: 'a[data-page-link]',
      priority: 1100,
      getAttrs: (el) => ({ href: el.getAttribute('href') ?? '', title: (el.querySelector('.page-card-title') ?? el).textContent?.trim() ?? '', look: el.getAttribute('data-page-link') === 'big' ? 'big' : 'small' }),
    },
    {
      tag: 'figure[data-page-link="map"]',
      priority: 1100,
      getAttrs: (el) => ({ href: el.getAttribute('data-map-href') ?? '', title: el.getAttribute('data-map-title') ?? '', look: 'map' }),
    },
  ],
  renderHTML: ({ node }) => {
    const { href, title, look } = node.attrs as PageLinkAttrs;
    return look === 'map' ? ['figure', { 'data-page-link': 'map', 'data-map-href': href, 'data-map-title': title }] : ['a', { 'data-page-link': look, href }, title];
  },
  renderText: ({ node }) => node.attrs.title,
  addNodeView() {
    return ({ node, editor, getPos }) => new PageLinkView(node, editor, getPos as () => number | undefined);
  },
});
