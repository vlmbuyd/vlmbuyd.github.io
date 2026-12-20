import type { Field, PageDocument } from './pageDocument';
import { markdownPieces, replacePiece } from './pageMarkdown';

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

export function patchPage(doc: PageDocument, edits: Iterable<PageText>) {
  const changes = new Map<string, string>();
  const sorted = Array.from(edits).sort((a, b) => (b.piece?.start ?? 0) - (a.piece?.start ?? 0));
  for (const { field, piece, original, text } of sorted) {
    if (text === original) continue;
    if (!text.trim()) throw Error('비어 있는 문구를 채워 주세요.');
    const value = changes.get(field.key) ?? field.value;
    changes.set(field.key, !piece ? text :
      value.slice(0, piece.start) + replacePiece(piece, text) + value.slice(piece.end));
  }
  return doc.serialize(changes);
}
