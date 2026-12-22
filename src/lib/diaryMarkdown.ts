import type { Parser, RendererObject, Token } from 'marked';

// 직접 나눈 줄마다 브라우저가 따로 줄 길이를 맞추도록 같은 문단 안에서 구분합니다.
function diaryLines(parser: Parser, tokens: Token[]) {
  if (!tokens.some(token => token.type === 'br')) return parser.parseInline(tokens);
  const lines: Token[][] = [[]];
  for (const token of tokens) {
    if (token.type === 'br') lines.push([]);
    else lines[lines.length - 1].push(token);
  }
  return lines.map(line => `<span data-line>${parser.parseInline(line)}</span>`).join('\n');
}

export const diaryRenderer: RendererObject = {
  paragraph({ text, tokens }) {
    if (tokens.length === 1 && tokens[0].type === 'image') {
      return `<p data-diary-photo><span>${this.parser.parseInline(tokens)}</span></p>\n`;
    }
    const attr = text.startsWith('P.S. ') ? ' data-postscript' : '';
    return `<p${attr}>${diaryLines(this.parser, tokens)}</p>\n`;
  },
  // 목록 안에서 나눈 줄은 marked가 text 토큰으로 넘깁니다.
  text(token) {
    if ('tokens' in token && token.tokens) return diaryLines(this.parser, token.tokens);
    return false;
  },
};
