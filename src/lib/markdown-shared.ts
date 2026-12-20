/**
 * 마크다운을 HTML로 바꿉니다. 빌드할 때와 글쓰기 편집기의 미리보기가 같은 코드를 씁니다.
 * - 코드 블록은 shiki로 칠합니다. 밝은 화면과 어두운 화면 색을 함께 넣어 두고 CSS로 고릅니다.
 * - 제목에는 목차에서 쓸 id를 붙입니다.
 * - 바깥 링크는 새 탭으로, 이미지는 화면에 들어올 때 불러옵니다.
 */
import { Marked, type RendererObject, type Tokens } from 'marked';
import { escapePhotoText, photoFrameHtml, readPhotoComment } from './photoLayout';
import GithubSlugger from 'github-slugger';
import { codeToHtml } from 'shiki';
import { blogInlineExtensions } from './markdown-inline';
import { sketchBlockHtml } from '@ds/visuals/sketch';
import { CANVAS_LANG, conceptMapHtml } from './conceptMap';

function urlAttribute(url: string) {
  if (/^(?:javascript|vbscript|data):/i.test(url.replace(/[\u0000-\u0020]+/g, ''))) return '';
  return escapePhotoText(url);
}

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

/**
 * 학습 노트의 콜아웃. 인용 블록 첫 줄에 `[!question]` 처럼 표지를 두면 손글씨 이름표가 달린 상자로 그립니다.
 * note 는 글쓴이가 아니라 정리하며 덧붙인 설명에만 씁니다.
 */
const CALLOUTS = {
  question: { label: '궁금한 점', icon: 'M20 3C1-2-4 28 15 29S34 4 18 3M11 12C10 5 24 7 19 14Q15 17 15 19M15 23v.7' },
  quote: { label: '책 속 문장', icon: 'M5 22c-1-6 2-11 8-13M5 22a3 3 0 1 0 6 0a3 3 0 1 0-6 0M17 22c-1-6 2-11 8-13M17 22a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
  tip: { label: '핵심', icon: 'M16 3l2.8 8.6 9 .4-7.1 5.6 2.5 8.7L16 21.2l-7.4 5.1 2.6-8.7-7.1-5.6 9.1-.4z' },
  warning: { label: '헷갈리기 쉬운 점', icon: 'M16 4C12 11 7 19 3.5 27c8 1 17 1 25 0C25 19 20 11 16 4M16 12.5v7.5M16 24v.6' },
  note: { label: '덧붙임', icon: 'M5 27l2.5-8.5L22 4l6 6-14.5 14.5zM18.5 7.5l6 6M7.5 18.5l6 6' },
  conclusion: { label: '정리된 결론', icon: 'M4 17c3 2 6 5 8 8C16 17 21 10 28 5' },
  open: { label: '남은 질문', icon: 'M5 17c1-1 2 0 1.5 1M15 17c1-1 2 0 1.5 1M25 17c1-1 2 0 1.5 1' },
} as const;
type CalloutKind = keyof typeof CALLOUTS;
const CALLOUT_RE = /^\[!(\w+)\]\n?/i;

type MarkdownOptions = {
  resolveLink?: (href: string) => string;
  headingIds?: boolean;
  breaks?: boolean;
  renderer?: RendererObject;
};

export async function renderMarkdown(md: string, opts: MarkdownOptions = {}) {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  const marked = new Marked({ gfm: true, breaks: opts.breaks ?? false, async: true });

  marked.use(blogInlineExtensions());

  marked.use({
    async: true,
    async walkTokens(token) {
      if (token.type !== 'code') return;
      const code = token as Tokens.Code;
      const lang = code.lang ? code.lang.split(/\s/)[0] : guessLang(code.text);
      // ```sketch 블록은 블로그 톤의 손그림 도표로 그립니다 (src/lib/visuals, skills/blog-visuals).
      // ```canvas 블록은 글 속 컨셉 맵으로 그립니다 (src/lib/conceptMap.ts). 누르면 전체 화면으로 커집니다.
      const html = lang === 'sketch' ? sketchBlockHtml(code.text) : lang === CANVAS_LANG ? conceptMapHtml(code.text) : await highlight(code.text, lang);
      Object.assign(token, { type: 'html', raw: code.raw, text: html, pre: false, block: true });
    },
    renderer: {
      blockquote({ tokens }) {
        // 첫 줄의 표지만 걷어 내고, 인라인 코드와 강조 표시는 본문과 같은 방식으로 그린다.
        const first = tokens[0];
        const marker = first?.type === 'paragraph' && first.tokens?.[0];
        const kind = marker && marker.type === 'text' ? CALLOUT_RE.exec(marker.text)?.[1]?.toLowerCase() : undefined;
        if (first?.type === 'paragraph' && marker && marker.type === 'text' && kind && kind in CALLOUTS) {
          const body = marker.text.replace(CALLOUT_RE, '');
          const rest = first.tokens?.slice(1) ?? [];
          if (body) rest.unshift({ ...marker, text: body });
          const blocks = tokens.slice(1);
          if (rest.length) blocks.unshift({ ...first, tokens: rest });
          const c = CALLOUTS[kind as CalloutKind];
          return `<aside class="study-question callout callout-${kind}" aria-label="${c.label}"><div class="question-label hand"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" filter="url(#pencil)"><path d="${c.icon}"/></svg>${c.label}</div>${this.parser.parse(blocks)}</aside>\n`;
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
        const t = title ? ` title="${escapePhotoText(title)}"` : '';
        const external = /^https?:\/\//.test(to);
        return `<a href="${urlAttribute(to)}"${t}${external ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
      },
      image({ href, title, text }) {
        const t = title ? ` title="${escapePhotoText(title)}"` : '';
        const id = /^draft-image:([a-z0-9]+)$/.exec(href)?.[1];
        const draft = id ? ` data-draft-image="${id}"` : '';
        const alt = escapePhotoText(text).replace(/&amp;((?:#\d+|#x[\da-f]+|[a-z]+);)/gi, '&$1');
        return `<img src="${urlAttribute(href)}" alt="${alt}"${t}${draft} loading="lazy" decoding="async" />`;
      },
    },
  });

  if (opts.renderer) marked.use({ renderer: opts.renderer });
  const html = ((await marked.parse(md)) as string).replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" decoding="async" ');
  // 그림이 두 장 이상 바로 이어지면 세로로 길게 쌓이지 않도록 한 줄에 나란히 놓습니다.
  // 빈 줄은 줄을 나누는 자리로 봅니다. 빈 줄 없이 이어진 그림만 한 줄로 묶습니다.
  // 링크와 설정 주석까지 한 장으로 묶고, 줄을 다 나눈 뒤에만 사진 테두리를 그립니다.
  const image = /(<img\b[^>]*>)(<!--photo:[\w.%~]+-->)?/g;
  const item = `(?:<a\\b[^>]*>${image.source}</a>|${image.source})`;
  const row = `<span class="img-row"[^>]*>(?:${item})+</span>`;
  const space = /(?:[ \t]|\n(?![ \t]*\n)|<br\s*\/?>)*/;
  const makeRow = (run: string) => {
    const imgs = run.match(new RegExp(item, 'g')) ?? [];
    return `<span class="img-row" data-count="${imgs.length}">${imgs.join('')}</span>`;
  };
  const rowed = html.replace(new RegExp(`${item}(?:${space.source}${item})+`, 'g'), (run) =>
    run.includes('<a ') && !run.includes('<!--photo:') ? run : makeRow(run));
  // 빈 줄을 사이에 둔 사진들 중 가로로 묶인 줄이 있으면 사진첩으로 그립니다.
  const unit = `(?:<p>\\s*)?(?:${row}|${item})(?:\\s*</p>)?`;
  const stack = new RegExp(`${unit}(?:\\s*${unit})+`, 'g');
  const stacked = rowed.replace(stack, (run) => {
    if (!run.includes('class="img-row"')) return run;
    const rows = run.match(new RegExp(unit, 'g')) ?? [];
    return `<div class="img-stack">${rows.map(makeRow).join('')}</div>`;
  });
  const linkedPhoto = new RegExp(`(<a\\b[^>]*>)?${image.source}`, 'g');
  const framed = stacked.replace(new RegExp(`${row}|${image.source}`, 'g'), (part) => {
    if (!part.includes('<!--photo:')) return part;
    return part.replace(linkedPhoto, (_match, link: string | undefined, img: string, comment?: string) => {
      const photo = comment ? readPhotoComment(comment) : null;
      // 링크가 있는 사진은 링크 자체가 행의 폭을 차지해야 키보드로도 이동할 수 있습니다.
      const open = link && photo?.width ? link.slice(0, -1) + ` style="--photo-width:${photo.width}">` : link ?? '';
      return open + photoFrameHtml(img, photo);
    });
  });
  return foldBookSummary(framed, headings);
}

/** 학습 노트에서 접어 두는 절. 책 내용 정리는 내가 정리한 책 내용, 스터디에서 나눈 이야기는 함께 논의한 기록입니다. */
const FOLDS = [
  { title: '책 내용 정리', cls: 'book-summary', tag: '' },
  { title: '스터디에서 나눈 이야기', cls: 'book-summary study-talk', tag: '함께 논의한 내용' },
] as const;

/**
 * 학습 노트의 ‘책 내용 정리’와 ‘스터디에서 나눈 이야기’ 절은 접어 둡니다. 노트를 열면 내가 남긴 질문과 생각이 먼저 보이고,
 * 책이 말한 내용과 스터디 논의는 필요할 때 펼쳐 봅니다. 접힌 곳의 제목은 목차에서도 뺍니다.
 */
function foldBookSummary(html: string, headings: Heading[]) {
  let out = html;
  let hs = headings;
  for (const f of FOLDS) {
    const start = out.search(new RegExp(`<h2 id="[^"]*">${f.title}</h2>`));
    if (start < 0) continue;
    const open = out.indexOf('</h2>', start) + '</h2>'.length;
    // 접는 절 뒤에 제목 없이 본문이 이어지는 노트는 <!-- /절 이름 --> 으로 접을 범위를 끝냅니다.
    const marker = `<!-- /${f.title} -->`;
    const stop = [out.indexOf(marker, open), out.indexOf('<h2', open), out.indexOf('<details class="book-summary', open)].filter((i) => i >= 0);
    const end = stop.length ? Math.min(...stop) : out.length;
    const inner = out.slice(open, end);
    const hidden = new Set([...inner.matchAll(/<h[1-6] id="([^"]+)"/g)].map((m) => m[1]));
    const tag = f.tag ? `<span class="book-summary-tag hand">${f.tag}</span>` : '';
    const folded =
      `<details class="${f.cls}"><summary><span class="book-summary-title">${f.title}</span>${tag}` +
      `<span class="book-summary-hint hand" aria-hidden="true">눌러서 펼치기</span></summary>` +
      `<div class="book-summary-body">${inner}</div></details>\n`;
    out = out.slice(0, start) + folded + out.slice(end).replace(marker, '');
    hs = hs.filter((h) => !hidden.has(h.slug) && h.text !== f.title);
  }
  return { html: out, headings: hs };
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
