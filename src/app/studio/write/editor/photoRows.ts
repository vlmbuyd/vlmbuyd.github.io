import { closeHistory } from '@tiptap/pm/history';
import { Fragment, type Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, type EditorState, type Transaction } from '@tiptap/pm/state';

export type PhotoAction = 'joinPrevious' | 'joinNext' | 'split' | 'left' | 'right';
const limit = 4;

// 사진 사이의 구분자만 허용합니다. 설명, 링크 텍스트, 의도적으로 남긴 빈 줄은 지우지 않습니다.
function readRow(node: PMNode, offset = -1) {
  if (node.type.name !== 'paragraph' || !node.childCount) return null;
  const photos: PMNode[] = [];
  let separator = true;
  let index = -1;
  let at = 0;
  for (const child of node.content.content) {
    const type = child.type.name;
    if (type === 'image' || (type === 'inlineHtml' && /^\s*<img\b[^<>]*>\s*$/i.test(child.attrs.html))) {
      if (at === offset) index = photos.length;
      photos.push(child);
      separator = false;
    } else {
      if (separator || child.marks.length) return null;
      if (type !== 'softBreak' && type !== 'hardBreak' && !(child.isText && /^[ \t]+$/.test(child.text!))) return null;
      separator = true;
    }
    at += child.nodeSize;
  }
  return separator ? null : { photos, index };
}

export function isPhotoRow(node: PMNode): boolean {
  return (readRow(node)?.photos.length ?? 0) > 1;
}

type Row = { node: PMNode; photos: PMNode[]; start: number; index: number };

function rowAt(state: EditorState, pos: number): Row | null {
  if (!Number.isInteger(pos) || pos < 1 || pos >= state.doc.content.size) return null;
  const $pos = state.doc.resolve(pos);
  const node = $pos.parent;
  // 같은 파일이 여러 번 들어갈 수 있으므로 주소나 노드의 동일성으로 위치를 찾지 않습니다.
  const row = readRow(node, $pos.parentOffset);
  if (!row || row.index < 0) return null;
  return { node, ...row, start: $pos.before() };
}

/** 같은 부모 안에서만 합칩니다. 두 사진 사이의 빈 문단은 합치기를 실행할 때만 걷어 냅니다. */
function neighbor(state: EditorState, row: Row, step: -1 | 1) {
  const at = state.doc.resolve(row.start);
  for (let i = at.index() + step; i >= 0 && i < at.parent.childCount; i += step) {
    const node = at.parent.child(i);
    if (!node.sameMarkup(row.node)) return null;
    if (!node.childCount) continue;
    const photos = readRow(node)?.photos;
    if (!photos || photos.length + row.photos.length > limit) return null;
    return { node, photos, start: at.posAtIndex(i) };
  }
  return null;
}

export function photoRowState(state: EditorState, pos: number) {
  const row = rowAt(state, pos);
  const count = row?.photos.length ?? 0;
  return {
    count,
    canJoinPrevious: !!row && !!neighbor(state, row, -1),
    canJoinNext: !!row && !!neighbor(state, row, 1),
    canSplit: count > 1,
    canMoveLeft: !!row && row.index > 0,
    canMoveRight: !!row && row.index < count - 1,
  };
}

function layout(photo: PMNode, horizontal: boolean) {
  if (photo.type.name !== 'image') return photo;
  const metadata = photo.attrs.photo;
  if (horizontal ? metadata != null : metadata?.width !== 100) return photo;
  const next = { ...metadata };
  if (horizontal) next.width = 100;
  else delete next.width;
  return photo.type.create({ ...photo.attrs, photo: Object.keys(next).length ? next : null }, photo.content, photo.marks);
}

function paragraph(template: PMNode, photos: PMNode[]) {
  const { schema } = template.type;
  const children: PMNode[] = [];
  // 첫 줄이 <img> 태그 하나면 Markdown이 뒤의 사진까지 원시 HTML 블록으로 읽습니다.
  const space = photos[0].type.name === 'inlineHtml';
  for (const photo of photos) {
    if (children.length) children.push(space ? schema.text(' ') : schema.nodes.softBreak?.create() ?? schema.text(' '));
    children.push(layout(photo, photos.length > 1));
  }
  return template.copy(Fragment.from(children));
}

/** 교체 범위 밖의 문단은 그대로 둡니다. 교체한 행에서 같은 사진을 다시 선택합니다. */
function replace(tr: Transaction, start: number, end: number, blocks: PMNode[], selected: number): Transaction | null {
  const from = tr.doc.resolve(start);
  const to = tr.doc.resolve(end);
  const content = Fragment.from(blocks);
  if (!from.sameParent(to) || !from.parent.canReplace(from.index(), to.index(), content)) return null;
  tr.replaceWith(start, end, content);
  // 각 사진과 구분자는 한 칸, 별도 문단은 여닫는 자리까지 세 칸입니다.
  const pos = start + 1 + selected * (blocks.length === 1 ? 2 : 3);
  return tr.setSelection(NodeSelection.create(tr.doc, pos));
}

export function arrangePhotos(state: EditorState, pos: number, action: PhotoAction): Transaction | null {
  const row = rowAt(state, pos);
  if (!row) return null;
  const { start, node, photos, index } = row;
  const end = start + node.nodeSize;
  const tr = closeHistory(state.tr);
  if (action === 'split') {
    if (photos.length < 2) return null;
    return replace(tr, start, end, photos.map(photo => paragraph(node, [photo])), index);
  }
  if (action === 'left' || action === 'right') {
    const next = index + (action === 'left' ? -1 : 1);
    if (!photos[next]) return null;
    [photos[index], photos[next]] = [photos[next], photos[index]];
    return replace(tr, start, end, [paragraph(node, photos)], next);
  }
  const before = action === 'joinPrevious';
  const other = neighbor(state, row, before ? -1 : 1);
  if (!other) return null;
  const joined = before ? [...other.photos, ...photos] : [...photos, ...other.photos];
  return replace(tr, before ? other.start : start, before ? end : other.start + other.node.nodeSize,
    [paragraph(node, joined)], before ? other.photos.length + index : index);
}

/** 사진 한 장을 다른 사진 옆으로 옮깁니다. 다른 행으로 갈 때도 빼기와 넣기를 한 번에 되돌립니다. */
export function placeBeside(state: EditorState, from: number, to: number, side: 'left' | 'right'): Transaction | null {
  const source = rowAt(state, from);
  const target = rowAt(state, to);
  if (!source || !target || from === to) return null;
  const tr = closeHistory(state.tr);
  let index = target.index + (side === 'right' ? 1 : 0);
  const [photo] = source.photos.splice(source.index, 1);
  if (source.start === target.start) {
    if (source.index < index) index--;
    if (source.index === index) return null;
    target.photos = source.photos;
  } else {
    if (target.photos.length >= limit) return null;
    const at = state.doc.resolve(source.start);
    const rest = source.photos.length ? Fragment.from(paragraph(source.node, source.photos)) : Fragment.empty;
    if (!at.parent.canReplace(at.index(), at.index() + 1, rest)) return null;
    tr.replaceWith(source.start, source.start + source.node.nodeSize, rest);
  }
  target.photos.splice(index, 0, photo);
  const start = tr.mapping.map(target.start);
  return replace(tr, start, start + target.node.nodeSize, [paragraph(target.node, target.photos)], index);
}
