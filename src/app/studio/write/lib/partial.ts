/** 아직 다 오지 않은 JSON 답에서 보여 줄 말만 먼저 꺼냅니다. */
function field(text: string, name: string) {
  const m = new RegExp(`"${name}"\\s*:\\s*"((?:[^"\\\\]|\\\\[^])*)`).exec(text);
  if (!m) return '';
  // 따옴표 안의 줄바꿈과, 잘린 \u 글자는 그대로 읽을 수 없습니다.
  const raw = m[1].replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t');
  for (const s of [raw, raw.replace(/\\u[0-9a-f]{0,3}$/i, '')]) {
    try {
      return JSON.parse(`"${s}"`) as string;
    } catch {}
  }
  return '';
}

export type Partial_ = { reply: string; insert: string };

export function partialReply(text: string): Partial_ {
  const at = text.search(/[{`]/);
  // JSON 대신 말로 답하고 있으면 그 말을 보여 줍니다.
  if (at < 0 || text.slice(0, at).trim()) return { reply: at < 0 ? text.trim() : text.slice(0, at).trim(), insert: '' };
  return { reply: field(text, 'reply'), insert: field(text, 'insert') };
}
