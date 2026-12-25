/**
 * 서평에 적어 둔 순서대로 받은 조각을, 넘겨 보는 창의 한 장 단위로 묶습니다.
 * - 한 장은 인용 블록 하나와 거기에 단 메모입니다. 날짜를 달리해 이어 쓴 메모도 같은 장에 둡니다.
 * - 쪽수 없이 바로 이어 적은 구절은 앞 구절을 끊어 적은 것이므로 앞 구절과 한 장에 둡니다. 사이에 메모가 있으면 새 장입니다.
 * - 구절 없이 쓴 글은 한 덩어리가 한 장입니다.
 */
/** from 은 이 조각을 옮겨 온 자리입니다. 묶음은 첫 조각의 자리를 가집니다. */
export type Piece = { kind: 'head' | 'quote' | 'mine'; html: string; text: string; page?: string; date?: string; from?: number };
export type Note = { html: string; date?: string };
export type Group = { kind: 'quote' | 'mine'; html: string; text: string; section: string; page: string; date?: string; from?: number; notes: Note[] };

export function memoGroups(pieces: Piece[]): Group[] {
  const groups: Group[] = [];
  let section = '';
  let now: Group | null = null; // 메모나 이어 적은 구절이 붙을 수 있는 구절
  for (const { kind, html, text, page = '', date, from } of pieces) {
    if (kind === 'head') {
      section = text;
      now = null;
    } else if (kind === 'mine' && now) {
      now.notes.push({ html, date });
    } else if (kind === 'quote' && now && !page && !now.notes.length) {
      now.html += html;
      now.text += `\n${text}`;
    } else {
      const group: Group = { kind, html, text, section, page, date, from, notes: [] };
      groups.push(group);
      now = kind === 'quote' ? group : null;
    }
  }
  return groups;
}
