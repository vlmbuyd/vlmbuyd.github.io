import type { Field, PageDocument } from './pageDocument';
import { editMarkdown, markdownPieces } from './pageMarkdown';

type Piece = ReturnType<typeof markdownPieces>[number];
export type PageText = { field: Field; piece?: Piece; original: string; text: string };

export function normalizeText(text: string) {
  return text.replace(/\s+/g, ' ').trim().normalize('NFC');
}

/** 주소나 서식은 건드리지 않고, 화면과 원문에서 모두 확인한 범위만 바꿉니다. */
export function pageTexts(doc: PageDocument) {
  const fields = new Map<string, PageText>();
  const runs = new Map<string, PageText[]>();
  for (const field of doc.fields) {
    if (!field.markdown) {
      fields.set(field.key, { field, original: field.value, text: field.value });
      continue;
    }
    for (const piece of markdownPieces(field.value)) {
      const key = normalizeText(piece.text);
      if (!runs.has(key)) runs.set(key, []);
      runs.get(key)!.push({ field, piece, original: piece.text, text: piece.text });
    }
  }
  return { fields, runs };
}

/** 본문과 설명 문구는 지울 수 있지만 제목, 기간 등 페이지 구성에 쓰는 값은 남깁니다. */
export function requiresText({ field, piece }: PageText) {
  return !piece && (field.single || field.key.endsWith('제목'));
}

export function patchPage(doc: PageDocument, edits: Iterable<PageText>) {
  const changes = new Map<string, string>();
  const bodies = new Map<Field, { piece: Piece; text: string }[]>();
  for (const edit of edits) {
    const { field, piece, original, text } = edit;
    if (text === original) continue;
    if (!text.trim() && requiresText(edit)) throw Error(field.label + '을 비워 둘 수 없어요.');
    if (piece) {
      if (!bodies.has(field)) bodies.set(field, []);
      bodies.get(field)!.push({ piece, text });
    } else changes.set(field.key, text.trim() ? text : '');
  }
  for (const [field, pieces] of bodies) changes.set(field.key, editMarkdown(field.value, pieces));
  return doc.serialize(changes);
}
