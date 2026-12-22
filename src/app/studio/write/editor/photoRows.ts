import { closeHistory } from '@tiptap/pm/history';
import { Fragment, type Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, type EditorState, type Transaction } from '@tiptap/pm/state';

export type PhotoAction = 'joinPrevious' | 'joinNext' | 'split' | 'left' | 'right' | 'carousel' | 'carouselRow' | 'rows';
export const rowLimit = 4;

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

function isCarousel(photos: PMNode[]) {
  return photos.length > 1 && photos.every(photo => photo.attrs.photo?.carousel === true);
}

export function isPhotoCarousel(node: PMNode): boolean {
  return isCarousel(readRow(node)?.photos ?? []);
}

type PhotoParagraph = { node: PMNode; pos: number; count: number; stack: boolean; carousel: boolean; plain: boolean };

/** 읽기 화면의 img-stack에 해당하는 문단을 찾되, 문서 구조와 커서 위치는 바꾸지 않습니다. */
export function photoParagraphs(doc: PMNode) {
  const rows: PhotoParagraph[] = [];
  function visit(parent: PMNode, start: number) {
    let first = rows.length;
    let hasGroup = false;
    function finish() {
      if (hasGroup && rows.length - first > 1) {
        for (let i = first; i < rows.length; i++) rows[i].stack = true;
      }
      hasGroup = false;
    }
    parent.forEach((node, offset) => {
      const pos = start + offset;
      const photos = readRow(node)?.photos;
      if (photos) {
        const plain = !photos.some(photo => photo.attrs.photo);
        // 설정이 없는 링크 이미지는 읽기 화면에서도 링크를 따로 유지합니다.
        if (!plain || !photos.some(photo => photo.marks.some(mark => mark.type.name === 'link'))) {
          hasGroup ||= photos.length > 1;
          rows.push({ node, pos, count: photos.length, stack: false, carousel: isCarousel(photos), plain });
          return;
        }
      }
      finish();
      if (!node.isLeaf && !node.inlineContent) visit(node, pos + 1);
      first = rows.length;
    });
    finish();
  }
  visit(doc, 0);
  return rows;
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

/** 같은 부모의 연속된 사진만 합칩니다. 글, 다른 캐러셀, 메타데이터를 넣을 수 없는 HTML은 건드리지 않습니다. */
function consecutive(state: EditorState, row: Row) {
  const { photos, start, node, index } = row;
  if (isCarousel(photos) || photos.some(photo => photo.type.name !== 'image')) return null;
  const at = state.doc.resolve(start);
  let first = at.index();
  let after = first + 1;
  const above: PMNode[][] = [];
  const below: PMNode[][] = [];
  for (const step of [-1, 1]) {
    for (let i = at.index() + step; i >= 0 && i < at.parent.childCount; i += step) {
      const sibling = at.parent.child(i);
      if (!sibling.sameMarkup(node)) break;
      if (!sibling.childCount) continue;
      const group = readRow(sibling)?.photos;
      if (!group || group.some(photo => photo.type.name !== 'image' || photo.attrs.photo?.carousel)) break;
      if (step < 0) {
        above.push(group);
        first = i;
      } else {
        below.push(group);
        after = i + 1;
      }
    }
  }
  const before = above.reverse().flat();
  return { from: at.posAtIndex(first), to: at.posAtIndex(after), photos: [...before, ...photos, ...below.flat()], index: before.length + index };
}

/** 두 사진 사이의 빈 문단은 합치기를 실행할 때만 걷어 냅니다. */
function neighbor(state: EditorState, row: Row, step: -1 | 1) {
  const at = state.doc.resolve(row.start);
  for (let i = at.index() + step; i >= 0 && i < at.parent.childCount; i += step) {
    const node = at.parent.child(i);
    if (!node.sameMarkup(row.node)) return null;
    if (!node.childCount) continue;
    const photos = readRow(node)?.photos;
    if (!photos || isCarousel(photos)) return null;
    if (isCarousel(row.photos) ? photos.some(p => p.type.name !== 'image') : photos.length + row.photos.length > rowLimit) return null;
    return { node, photos, start: at.posAtIndex(i) };
  }
  return null;
}

export function photoRowState(state: EditorState, pos: number) {
  const row = rowAt(state, pos);
  const count = row?.photos.length ?? 0;
  return {
    count,
    carousel: !!row && isCarousel(row.photos),
    adjacentCount: row ? consecutive(state, row)?.photos.length ?? 0 : 0,
    canJoinPrevious: !!row && !!neighbor(state, row, -1),
    canJoinNext: !!row && !!neighbor(state, row, 1),
    canSplit: count > 1,
    canMoveLeft: !!row && row.index > 0,
    canMoveRight: !!row && row.index < count - 1,
  };
}

function layout(photo: PMNode, horizontal: boolean, carousel: boolean) {
  if (photo.type.name !== 'image') return photo;
  const next = { ...photo.attrs.photo };
  if (carousel) next.carousel = true;
  else {
    if (!horizontal && next.width === 100 && !next.carousel) delete next.width;
    delete next.carousel;
    if (horizontal && !Object.keys(next).length) next.width = 100;
  }
  return photo.type.create({ ...photo.attrs, photo: Object.keys(next).length ? next : null }, photo.content, photo.marks);
}

function paragraph(template: PMNode, photos: PMNode[], carousel = false, reorder = false) {
  const { schema } = template.type;
  const children: PMNode[] = [];
  // 순서만 바꿀 때는 원본 비율로 나뉜 사진을 같은 폭으로 덮어쓰지 않습니다.
  const preserve = reorder && photos.every(p => !p.marks.some(mark => mark.type.name === 'link'));
  // 첫 줄이 <img> 태그 하나면 Markdown이 뒤의 사진까지 원시 HTML 블록으로 읽습니다.
  const space = photos[0].type.name === 'inlineHtml';
  for (const photo of photos) {
    if (children.length) children.push(space ? schema.text(' ') : schema.nodes.softBreak?.create() ?? schema.text(' '));
    children.push(preserve ? photo : layout(photo, photos.length > 1, carousel && photos.length > 1));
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
  // 사진 사이의 구분자는 한 칸, 문단 경계는 두 칸입니다.
  let pos = start + 1 + selected * 2;
  for (const block of blocks) {
    const count = (block.childCount + 1) / 2;
    if (selected < count) break;
    selected -= count;
    pos++;
  }
  return tr.setSelection(NodeSelection.create(tr.doc, pos));
}

export function arrangePhotos(state: EditorState, pos: number, action: PhotoAction): Transaction | null {
  const row = rowAt(state, pos);
  if (!row) return null;
  const { start, node, photos, index } = row;
  const end = start + node.nodeSize;
  const tr = closeHistory(state.tr);
  const carousel = isCarousel(photos);
  if (action === 'carousel' || action === 'carouselRow') {
    const group = action === 'carousel' ? consecutive(state, row) : { photos, index, from: start, to: end };
    if (!group || carousel || group.photos.length < 2 || group.photos.some(p => p.type.name !== 'image')) return null;
    return replace(tr, group.from, group.to, [paragraph(node, group.photos, true)], group.index);
  }
  if (action === 'rows') {
    if (!carousel) return null;
    // 다섯 장을 네 장과 한 장으로 나누면 마지막 한 장만 크게 보입니다. 각 행의 수를 비슷하게 맞춥니다.
    const blocks: PMNode[] = [];
    for (let i = 0; i < photos.length;) {
      const remaining = photos.length - i;
      const size = Math.ceil(remaining / Math.ceil(remaining / rowLimit));
      blocks.push(paragraph(node, photos.slice(i, i + size)));
      i += size;
    }
    return replace(tr, start, end, blocks, index);
  }
  if (action === 'split') {
    if (photos.length < 2) return null;
    return replace(tr, start, end, photos.map(photo => paragraph(node, [photo])), index);
  }
  if (action === 'left' || action === 'right') {
    const next = index + (action === 'left' ? -1 : 1);
    if (!photos[next]) return null;
    [photos[index], photos[next]] = [photos[next], photos[index]];
    return replace(tr, start, end, [paragraph(node, photos, carousel, true)], next);
  }
  const before = action === 'joinPrevious';
  const other = neighbor(state, row, before ? -1 : 1);
  if (!other) return null;
  const joined = before ? [...other.photos, ...photos] : [...photos, ...other.photos];
  return replace(tr, before ? other.start : start, before ? end : other.start + other.node.nodeSize,
    [paragraph(node, joined, carousel)], before ? other.photos.length + index : index);
}

/** 사진 한 장을 다른 사진 옆으로 옮깁니다. 다른 행으로 갈 때도 빼기와 넣기를 한 번에 되돌립니다. */
export function placeBeside(state: EditorState, from: number, to: number, side: 'left' | 'right'): Transaction | null {
  const source = rowAt(state, from);
  const target = rowAt(state, to);
  if (!source || !target || from === to) return null;
  const tr = closeHistory(state.tr);
  let index = target.index + (side === 'right' ? 1 : 0);
  const carousel = isCarousel(target.photos);
  const wasCarousel = isCarousel(source.photos);
  const [photo] = source.photos.splice(source.index, 1);
  if (source.start === target.start) {
    if (source.index < index) index--;
    if (source.index === index) return null;
    target.photos = source.photos;
  } else {
    if (carousel ? photo.type.name !== 'image' : target.photos.length >= rowLimit) return null;
    const at = state.doc.resolve(source.start);
    const rest = source.photos.length ? Fragment.from(paragraph(source.node, source.photos, wasCarousel)) : Fragment.empty;
    if (!at.parent.canReplace(at.index(), at.index() + 1, rest)) return null;
    tr.replaceWith(source.start, source.start + source.node.nodeSize, rest);
  }
  target.photos.splice(index, 0, photo);
  const start = tr.mapping.map(target.start);
  const moved = paragraph(target.node, target.photos, carousel, source.start === target.start);
  return replace(tr, start, start + target.node.nodeSize, [moved], index);
}

/** 여러 파일을 골라도 순서를 지키고 통째로 되돌릴 수 있게 한 트랜잭션으로 추가합니다. */
export function addPhotos(state: EditorState, pos: number, sources: string[], carousel: boolean) {
  const row = rowAt(state, pos);
  if (!row || !sources.length) return null;
  const { node, photos, start, index } = row;
  if (carousel ? photos.some(p => p.type.name !== 'image') : isCarousel(photos) || photos.length + sources.length > rowLimit) return null;
  const added = sources.map(src => state.schema.nodes.image.create({ src, alt: '' }));
  photos.splice(index + 1, 0, ...added);
  return replace(closeHistory(state.tr), start, start + node.nodeSize, [paragraph(node, photos, carousel)], index + added.length);
}

export function removeFromRow(state: EditorState, pos: number) {
  const row = rowAt(state, pos);
  if (!row || row.photos.length < 2) return null;
  const { node, photos, start, index } = row;
  const carousel = isCarousel(photos);
  photos.splice(index, 1);
  return replace(closeHistory(state.tr), start, start + node.nodeSize, [paragraph(node, photos, carousel)], Math.min(index, photos.length - 1));
}

/** 사진을 별도 문단으로 끌어냈다면, 이동한 사진과 원래 자리에 혼자 남은 사진을 함께 정리합니다. */
export function clearDetachedCarousel(tr: Transaction, from: number) {
  if (!tr.before.nodeAt(from)?.attrs.photo?.carousel) return;
  const origin = tr.mapping.map(tr.before.resolve(from).before());
  for (const pos of [origin + 1, tr.selection.from]) {
    if (pos >= tr.doc.content.size) continue;
    const photo = tr.doc.nodeAt(pos);
    if (photo?.attrs.photo?.carousel && tr.doc.resolve(pos).parent.childCount === 1) {
      tr.setNodeAttribute(pos, 'photo', layout(photo, false, false).attrs.photo);
    }
  }
}
