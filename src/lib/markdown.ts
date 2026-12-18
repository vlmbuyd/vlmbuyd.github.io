/**
 * 마크다운을 빌드할 때 HTML로 바꿉니다.
 * - 코드 블록은 shiki로 칠합니다. 밝은 화면과 어두운 화면 색을 함께 넣어 두고 CSS로 고릅니다.
 * - 제목에는 목차에서 쓸 id를 붙입니다.
 * - 바깥 링크는 새 탭으로, 이미지는 화면에 들어올 때 불러옵니다.
 */
import 'server-only';
import { Marked, type Tokens } from 'marked';
import GithubSlugger from 'github-slugger';
import { codeToHtml } from 'shiki';
import { handMarkHtml } from './handmark';

export type Heading = { depth: number; slug: string; text: string };

const THEMES = { light: 'catppuccin-latte', dark: 'catppuccin-mocha' } as const;

/** velog에서 옮겨 온 코드 블록은 언어 표시가 없는 경우가 많아, 내용을 보고 언어를 짐작합니다. */
function guessLang(code: string) {
  if (/\b(public|private)\s+(static\s+)?(class|void|final)|System\.out|@Override/.test(code)) return 'java';
  if (/^\s*(\$ |npm |yarn |pnpm |git |cd |npx )/m.test(code)) return 'bash';
  if (/^\s*[{[]/.test(code) && /^\s*"[^"]+"\s*:/m.test(code) && !/[;=]/.test(code)) return 'json';
  const jsx = /<\/?[A-Z][\w.]*[\s>/]|<\/?(div|span|button|ul|li|p|input|form|section)[\s>/]|className=/.test(code);
  const ts = /:\s*(string|number|boolean|void|unknown|any|never)\b|\binterface\s+\w|\btype\s+\w+\s*=|<\w+>\(|\bas\s+const\b|\bsatisfies\b/.test(code);
  if (jsx) return ts ? 'tsx' : 'jsx';
  if (ts) return 'ts';
  if (/\b(const|let|var|function|return|import|export|=>|async|await)\b/.test(code)) return 'js';
  if (/^\s*[.#]?[\w-]+\s*\{[^}]*:[^}]*;/m.test(code)) return 'css';
  return 'text';
}

async function highlight(code: string, lang: string) {
  try {
    return await codeToHtml(code, { lang, themes: THEMES, defaultColor: false });
  } catch {
    return codeToHtml(code, { lang: 'text', themes: THEMES, defaultColor: false });
  }
}

const stripTags = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

export async function renderMarkdown(md: string, opts: { resolveLink?: (href: string) => string; headingIds?: boolean; breaks?: boolean } = {}) {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  const marked = new Marked({ gfm: true, breaks: opts.breaks ?? false, async: true });

  // 한국어 바로 옆에 붙은 **굵게** 는 CommonMark 규칙상 굵게 처리되지 않는 경우가 있어, 따로 잡아 줍니다.
  marked.use({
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
      // ==이렇게== 쓰면 손으로 그은 밑줄, ((이렇게)) 쓰면 손으로 두른 동그라미가 됩니다.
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
    ],
  });

  marked.use({
    async: true,
    async walkTokens(token) {
      if (token.type !== 'code') return;
      const code = token as Tokens.Code;
      const lang = code.lang ? code.lang.split(/\s/)[0] : guessLang(code.text);
      const html = await highlight(code.text, lang);
      Object.assign(token, { type: 'html', raw: code.raw, text: html, pre: false, block: true });
    },
    renderer: {
      blockquote({ tokens }) {
        // 첫 줄의 표지만 걷어 내고, 인라인 코드와 강조 표시는 본문과 같은 방식으로 그린다.
        const first = tokens[0];
        const marker = first?.type === 'paragraph' && first.tokens?.[0];
        if (marker && marker.type === 'text' && /^\[!question\](?:\n|$)/i.test(marker.text)) {
          const body = marker.text.replace(/^\[!question\]\n?/i, '');
          const rest = first.tokens?.slice(1) ?? [];
          if (body) rest.unshift({ ...marker, text: body });
          const blocks = tokens.slice(1);
          if (rest.length) blocks.unshift({ ...first, tokens: rest });
          return `<aside class="study-question" aria-label="내 질문"><div class="question-label hand"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" filter="url(#pencil)"><path d="M20 3C1-2-4 28 15 29S34 4 18 3M11 12C10 5 24 7 19 14Q15 17 15 19M15 23v.7"/></svg>궁금한 점</div>${this.parser.parse(blocks)}</aside>\n`;
        }
        return `<blockquote>\n${this.parser.parse(tokens)}</blockquote>\n`;
      },
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        if (opts.headingIds === false) return `<h${depth}>${inner}</h${depth}>\n`;
        const text = stripTags(inner).trim();
        const slug = slugger.slug(text);
        headings.push({ depth, slug, text });
        return `<h${depth} id="${slug}">${inner}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const to = opts.resolveLink ? opts.resolveLink(href) : href;
        const t = title ? ` title="${title}"` : '';
        const external = /^https?:\/\//.test(to);
        return `<a href="${to}"${t}${external ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
      },
      image({ href, title, text }) {
        const t = title ? ` title="${title}"` : '';
        return `<img src="${href}" alt="${text}"${t} loading="lazy" decoding="async" />`;
      },
    },
  });

  const html = ((await marked.parse(md)) as string).replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" decoding="async" ');
  // 그림이 두 장 이상 바로 이어지면 세로로 길게 쌓이지 않도록 한 줄에 나란히 놓습니다.
  const rowed = html.replace(/<img\b[^>]*>(?:(?:\s|<br\s*\/?>)*<img\b[^>]*>)+/g, (run) => {
    const imgs = run.match(/<img\b[^>]*>/g) ?? [];
    return `<span class="img-row" data-count="${imgs.length}">${imgs.join('')}</span>`;
  });
  return foldBookSummary(rowed, headings);
}

const SUMMARY_TITLE = '책 내용 정리';

/**
 * 학습 노트의 ‘책 내용 정리’ 절은 접어 둡니다. 노트를 열면 내가 남긴 질문과 생각이 먼저 보이고,
 * 책이 말한 내용은 필요할 때 펼쳐 봅니다. 접힌 곳의 제목은 목차에서도 뺍니다.
 */
function foldBookSummary(html: string, headings: Heading[]) {
  const start = html.search(new RegExp(`<h2 id="[^"]*">${SUMMARY_TITLE}</h2>`));
  if (start < 0) return { html, headings };
  const open = html.indexOf('</h2>', start) + '</h2>'.length;
  // 정리 바로 뒤에 제목 없이 본문이 이어지는 노트는 <!-- /책 내용 정리 --> 로 접을 범위를 끝냅니다.
  const marker = `<!-- /${SUMMARY_TITLE} -->`;
  const stop = [html.indexOf(marker, open), html.indexOf('<h2', open)].filter((i) => i >= 0);
  const end = stop.length ? Math.min(...stop) : html.length;
  const inner = html.slice(open, end);
  const hidden = new Set([...inner.matchAll(/<h[1-6] id="([^"]+)"/g)].map((m) => m[1]));
  const folded =
    `<details class="book-summary"><summary><span class="book-summary-title">${SUMMARY_TITLE}</span>` +
    `<span class="book-summary-hint hand" aria-hidden="true">눌러서 펼치기</span></summary>` +
    `<div class="book-summary-body">${inner}</div></details>\n`;
  return {
    html: html.slice(0, start) + folded + html.slice(end).replace(marker, ''),
    headings: headings.filter((h) => !hidden.has(h.slug) && h.text !== SUMMARY_TITLE),
  };
}

/**
 * 한 문단짜리 글을 감싸는 p 없이 HTML 로 바꿉니다. 글 안의 줄바꿈은 <br> 로 살립니다.
 * 책 기록처럼 문단 단위로 나눠 그릴 때 씁니다.
 */
export async function renderInline(text: string) {
  // 숫자로 시작하는 문단이 목록으로 바뀌지 않도록 마침표를 막아 둡니다.
  const safe = text.replace(/^(\d+)\.\s/, '$1\\. ').replace(/\n/g, '  \n');
  const { html } = await renderMarkdown(safe);
  return html.trim().replace(/^<p>/, '').replace(/<\/p>$/, '');
}
