import type { MarkedExtension } from 'marked';
import { handMarkHtml } from './handmark';

/**
 * 블로그 마크다운의 인라인 문법(한국어 옆 굵게, 손 밑줄, 손 동그라미, 손 낫표, 색연필 칠).
 * 렌더러와 글쓰기 편집기의 마크다운 변환이 같은 규칙을 씁니다.
 */
export function blogInlineExtensions(): MarkedExtension {
  return {
    extensions: [
      {
        name: 'cjkStrong',
        level: 'inline',
        start(src: string) {
          return src.indexOf('**');
        },
        tokenizer(src: string) {
          const m = /^\*\*(?!\s)([^*\n]+?)(?<!\s)\*\*/.exec(src);
          if (!m) return undefined;
          return { type: 'cjkStrong', raw: m[0], tokens: this.lexer.inlineTokens(m[1]) };
        },
        renderer(token) {
          return `<strong>${this.parser.parseInline(token.tokens ?? [])}</strong>`;
        },
      },
      // ==이렇게== 쓰면 손으로 그은 밑줄, ((이렇게)) 쓰면 손으로 두른 동그라미, <<이렇게>> 쓰면 작품 이름을 감싸는 손 낫표(「 」)가 됩니다.
      {
        name: 'handUnder',
        level: 'inline',
        start(src: string) {
          return src.indexOf('==');
        },
        tokenizer(src: string) {
          const m = /^==(?![\s=])([^=\n]+?)(?<!\s)==/.exec(src);
          if (!m) return undefined;
          return { type: 'handUnder', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
        },
        renderer(token) {
          return handMarkHtml('under', this.parser.parseInline(token.tokens ?? []), token.text);
        },
      },
      {
        name: 'handCircle',
        level: 'inline',
        start(src: string) {
          return src.indexOf('((');
        },
        tokenizer(src: string) {
          const m = /^\(\((?!\s)([^()\n]{1,24}?)(?<!\s)\)\)/.exec(src);
          if (!m) return undefined;
          return { type: 'handCircle', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
        },
        renderer(token) {
          return handMarkHtml('circle', this.parser.parseInline(token.tokens ?? []), token.text);
        },
      },
      {
        name: 'handBracket',
        level: 'inline',
        start(src: string) {
          return src.indexOf('<<');
        },
        tokenizer(src: string) {
          const m = /^<<(?![\s<])([^<>\n]{1,40}?)(?<!\s)>>/.exec(src);
          if (!m) return undefined;
          return { type: 'handBracket', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
        },
        renderer(token) {
          return handMarkHtml('bracket', this.parser.parseInline(token.tokens ?? []), token.text);
        },
      },
      // {{이렇게}} 쓰면 글자 뒤를 색연필로 칠합니다. 긴 구절에도 쓰므로 길이를 재지 않고, 문단 안에서 줄이 바뀌어도 이어 칠합니다.
      {
        name: 'handShade',
        level: 'inline',
        start(src: string) {
          return src.indexOf('{{');
        },
        tokenizer(src: string) {
          const m = /^\{\{(?!\s)([^{}]+?)(?<!\s)\}\}/.exec(src);
          if (!m) return undefined;
          return { type: 'handShade', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
        },
        renderer(token) {
          return handMarkHtml('shade', this.parser.parseInline(token.tokens ?? []), token.text);
        },
      },
    ],
  };
}
