import type { Field, PageDocument } from './pageDocument';
import { dropEmptyQuotes, editMarkdown, markdownPieces, quotePages } from './pageMarkdown';

type Piece = ReturnType<typeof markdownPieces>[number];
/** `body` 는 쪽수처럼 본문 안에 있지만 따로 이름을 붙인 칸이 들어 있는 본문입니다. */
export type PageText = { field: Field; body?: Field; piece?: Piece; original: string; text: string };

export function normalizeText(text: string) {
  return text.replace(/\s+/g, ' ').trim().normalize('NFC');
}

/** 주소나 서식은 건드리지 않고, 화면과 원문에서 모두 확인한 범위만 바꿉니다. */
export function pageTexts(doc: PageDocument) {
  const fields = new Map<string, PageText>();
  const runs = new Map<string, PageText[]>();
  const pages: { from: number; to: number; text: PageText }[] = [];
  for (const field of doc.fields) {
    if (!field.markdown) {
      fields.set(field.key, { field, original: field.value, text: field.value });
      continue;
    }
    if (doc.quotes) for (const { piece, from, to } of quotePages(field.value)) pages.push({ from, to, text: {
      field: { key: 'page.' + from, label: '쪽수', section: field.section, value: piece.text, single: true },
      body: field, piece, original: piece.text, text: piece.text,
    } });
    for (const piece of markdownPieces(field.value)) {
      const key = normalizeText(piece.text);
      if (!runs.has(key)) runs.set(key, []);
      runs.get(key)!.push({ field, piece, original: piece.text, text: piece.text });
    }
  }
  return { fields, runs, pages };
}

/** 본문과 설명 문구는 지울 수 있지만 제목, 기간 등 페이지 구성에 쓰는 값은 남깁니다. */
export function requiresText({ field, piece }: PageText) {
  return !piece && (field.single || field.key.endsWith('제목'));
}

export function patchPage(doc: PageDocument, edits: Iterable<PageText>) {
  const changes = new Map<string, string>();
  const bodies = new Map<Field, { piece: Piece; text: string }[]>();
  for (const edit of edits) {
    const { piece, original, text } = edit;
    const field = edit.body ?? edit.field;
    if (text === original) continue;
    if (!text.trim() && requiresText(edit)) throw Error(field.label + '을 비워 둘 수 없어요.');
    if (piece) {
      if (!bodies.has(field)) bodies.set(field, []);
      bodies.get(field)!.push({ piece, text });
    } else changes.set(field.key, text.trim() ? text : '');
  }
  for (const [field, pieces] of bodies) {
    const body = editMarkdown(field.value, pieces);
    changes.set(field.key, doc.quotes ? dropEmptyQuotes(body) : body);
  }
  return doc.serialize(changes);
}
