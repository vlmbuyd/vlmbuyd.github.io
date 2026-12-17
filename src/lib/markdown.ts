/**
 * 외부에서 가져온 마크다운(스터디 답변, 정리 글)을 빌드할 때 HTML로 바꿉니다.
 * 코드 블록은 본문과 같은 shiki 테마로 칠합니다.
 */
import { Marked } from 'marked';
import { codeToHtml } from 'shiki';

const marked = new Marked({ gfm: true, breaks: false, async: true });

marked.use({
  async: true,
  async walkTokens(token) {
    if (token.type !== 'code') return;
    const lang = (token.lang || 'text').split(/\s/)[0];
    let html: string;
    try {
      html = await codeToHtml(token.text, {
        lang,
        themes: { light: 'github-light', dark: 'vesper' },
        defaultColor: false,
      });
    } catch {
      html = await codeToHtml(token.text, {
        lang: 'text',
        themes: { light: 'github-light', dark: 'vesper' },
        defaultColor: false,
      });
    }
    Object.assign(token, { type: 'html', raw: token.raw, text: html, pre: false, block: true });
  },
  renderer: {
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const t = title ? ` title="${title}"` : '';
      return `<a href="${href}"${t} target="_blank" rel="noopener">${text}</a>`;
    },
  },
});

export async function renderMarkdown(md: string) {
  return (await marked.parse(md)) as string;
}
