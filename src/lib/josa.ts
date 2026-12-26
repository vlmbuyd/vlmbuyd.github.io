/** 끝소리에 맞춰 조사를 고릅니다. 한글이 아니면 숫자와 로마 숫자만 우리말로 읽어 봅니다(니체의 말Ⅰ은, 제2권 3은). */
const LAST = '013678';

function endsWithConsonant(word: string) {
  const last = word.replace(/[\s'"’”」』)\]?!.…]+$/, '').at(-1) ?? '';
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 > 0;
  const roman = code >= 0x2160 && code <= 0x2169 ? (code - 0x215f) % 10 : -1;
  const digit = roman >= 0 ? String(roman) : last;
  return digit !== '' && LAST.includes(digit);
}

export type Josa = '은' | '이' | '을' | '과';
const PAIR: Record<Josa, string> = { 은: '는', 이: '가', 을: '를', 과: '와' };

/** josa('이연', '이') 는 '이' 를, josa('에세이', '이') 는 '가' 를 돌려줍니다. */
export const josa = (word: string, withLast: Josa) => (endsWithConsonant(word) ? withLast : PAIR[withLast]);
