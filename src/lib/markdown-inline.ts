import type { MarkedExtension } from 'marked';
import { handMarkHtml } from './handmark';

/**
 * 블로그 마크다운의 인라인 문법(한국어 옆 굵게와 기울임, 손 밑줄, 손 동그라미, 손 낫표, 색연필 칠).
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
          // 굵은 글 안의 *기울인 말* 까지 함께 읽습니다.
          const m = /^\*\*(?!\s)((?:[^*\n]|\*(?![\s*])[^*\n]+\*(?!\*[^*]))+?)(?<!\s)\*\*/.exec(src);
          if (!m) return undefined;
          return { type: 'cjkStrong', raw: m[0], tokens: this.lexer.inlineTokens(m[1]) };
        },
        renderer(token) {
          return `<strong>${this.parser.parseInline(token.tokens ?? [])}</strong>`;
        },
      },
      {
        name: 'cjkEm',
        level: 'inline',
        start(src: string) {
          return src.indexOf('*');
        },
        // *"말"*은 처럼 따옴표나 마침표 바로 뒤에 조사가 붙으면 marked 가 놓칩니다. 굵은 글이 바로 이어질 때도 같습니다. 그 자리만 거들고 나머지는 원래 규칙에 맡깁니다.
        tokenizer(src: string) {
          const m = /^\*(?!\s)((?:[^*\n]|\*\*(?![\s*])[^*\n]+\*\*)+?)(?<!\s)\*(?:(?!\*)|(?=\*\*[^\s*]))/.exec(src);
          if (!m || !/[\p{L}\p{N}]/u.test(m[1])) return undefined;
          const before = /^[\p{P}\p{S}](?![a-z*])/iu.test(m[1]); // *.ts 같은 파일 이름은 둡니다.
          const after = /[\p{P}\p{S}]$/u.test(m[1]) && /^(?:[가-힣]|\*\*)/.test(src.slice(m[0].length));
          return before || after || m[1].includes('**') ? { type: 'em', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) } : undefined;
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
