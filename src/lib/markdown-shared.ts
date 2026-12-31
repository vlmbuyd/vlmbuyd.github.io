/**
 * 마크다운을 HTML로 바꿉니다. 빌드할 때와 글쓰기 편집기의 미리보기가 같은 코드를 씁니다.
 * - 코드 블록은 shiki로 칠합니다. 색은 CSS 변수(--shiki-dark)로 넣어 두고 prose.css 에서 칠합니다.
 * - 제목에는 목차에서 쓸 id를 붙입니다.
 * - 바깥 링크는 새 탭으로, 이미지는 화면에 들어올 때 불러옵니다.
 */
import { Marked, type RendererObject, type Token, type Tokens } from 'marked';
import { escapePhotoText, photoFrameHtml, readPhotoComment } from './photoLayout';
import GithubSlugger from 'github-slugger';
import { codeToHtml } from 'shiki';
import { CALLOUTS, foldBlocks, readCallout, readQuote, type CalloutKind, type Fold } from './writingBoxes';
import { groupAsks, groupQuestions, type Ask, type QuestionBlock } from './questionBlocks';
import { blogInlineExtensions } from './markdown-inline';
import { sketchBlockHtml } from '@ds/visuals/sketch';
import { CANVAS_LANG, conceptMapHtml } from './conceptMap';
import { pageLinkHtml, readPageLinks, type PageInfo, type PageLinkAttrs } from './pageLinks';

function urlAttribute(url: string) {
  if (/^(?:javascript|vbscript|data):/i.test(url.replace(/[\u0000-\u0020]+/g, ''))) return '';
  return escapePhotoText(url);
}

export type Heading = { depth: number; slug: string; text: string };

const THEMES = { dark: 'catppuccin-mocha' } as const;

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

type MarkdownOptions = {
  resolveLink?: (href: string) => string;
  headingIds?: boolean;
  breaks?: boolean;
  /** 공부 노트의 큰 부분(책 내용, 내 정리, 스터디 이야기, 출처)마다 머리를 달아 본문의 작은 제목과 구분합니다. */
  parts?: boolean;
  /** 프로젝트 사례의 질문을 묶음별 상자로 보여 줍니다(questionBlocks.ts 의 groupAsks). */
  asks?: boolean;
  /** 링크 카드에 넣을 설명과 그림을 주소로 찾습니다(pageLinks.ts). 없으면 제목만 있는 카드가 됩니다. */
  findPage?: (href: string) => PageInfo | undefined;
  renderer?: RendererObject;
};

/** 카드로 보일 링크만 있는 문단을 카드로 바꿉니다. 목록과 인용 안쪽도 같이 봅니다. */
function pageCards(tokens: Token[]): Token[] {
  return tokens.flatMap((token) => {
    if (token.type === 'list') for (const item of token.items) item.tokens = pageCards(item.tokens);
    else if (token.type === 'blockquote') token.tokens = pageCards(token.tokens ?? []);
    else if (token.type === 'paragraph' || (token.type === 'text' && 'tokens' in token)) {
      const links = readPageLinks(token.tokens);
      if (links) return links.map((link) => ({ type: 'pageLink', raw: token.raw, link }) as Token);
    }
    return [token];
  });
}

function foldTokens(tokens: Token[], root = false): Token[] {
  for (const token of tokens) {
    if (token.type === 'blockquote') token.tokens = foldTokens(token.tokens ?? []);
    if (token.type === 'list') {
      for (const item of token.items) item.tokens = foldTokens(item.tokens);
    }
  }
  return foldBlocks(
    tokens,
    (t) => t.type === 'html' ? t.raw : '',
    root ? (t) => t.type === 'heading' && t.depth === 2 ? t.text : undefined : undefined,
    (attrs, inner) => ({ type: 'accordion', raw: '', attrs, tokens: inner }),
    (inner) => ({ type: 'indent', raw: '', tokens: inner }),
  );
}

function boxTint(color: Fold['color']) {
  return color ? ` data-box-color="${color}"` : '';
}

/** 공부 노트의 큰 부분과 그 위에 다는 작은 영문 꼬리표. 여기 없는 제목은 본문의 작은 제목으로 봅니다. */
const PARTS: Record<string, string> = {
  '책 내용 정리': 'From the book',
  '읽으며 생각한 것': 'Thoughts',
  '한눈에 복습': 'Review',
  '스터디에서 나눈 이야기': 'Study talk',
  '남은 질문': 'Open questions',
  출처: 'Sources',
};
const partAttr = (title: string) => (Object.hasOwn(PARTS, title) ? ` data-part="${PARTS[title]}"` : '');

/** 책 내용이 끝나고 내 정리가 시작되는 자리에 머리를 답니다. 원문에는 없는 표시라 화면 낭독과 편집에서는 뺍니다. */
function openMine(tokens: Token[], parts?: boolean) {
  const book = parts ? tokens.findIndex((t) => t.type === 'accordion' && (t.attrs as Fold).title === '책 내용 정리') : -1;
  const next = book < 0 ? undefined : tokens.slice(book + 1).find((t) => t.type !== 'space' && t.type !== 'html');
  if (!next || next.type === 'accordion' || (next.type === 'heading' && partAttr(next.text))) return tokens;
  const text = '<div class="part-head" data-part="My notes" aria-hidden="true">공부하며 정리한 것</div>\n';
  return tokens.toSpliced(book + 1, 0, { type: 'html', raw: text, text, block: true, pre: false } as Tokens.HTML);
}

function calloutLabel(kind: CalloutKind, label: string | null) {
  return `<div class="question-label hand"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" filter="url(#pencil)"><path d="${CALLOUTS[kind].icon}"/></svg>${escapePhotoText(label ?? CALLOUTS[kind].label)}</div>`;
}

export async function renderMarkdown(md: string, opts: MarkdownOptions = {}) {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let foldDepth = 0;
  const marked = new Marked({ gfm: true, breaks: opts.breaks ?? false, async: true });

  marked.use(blogInlineExtensions());

  marked.use({
    async: true,
    hooks: { processAllTokens: (tokens) => openMine(groupQuestions(foldTokens(pageCards(opts.asks ? groupAsks(tokens) : tokens), true)), opts.parts) },
    extensions: [{
      name: 'pageLink',
      renderer(token) {
        const link = token.link as PageLinkAttrs;
        const href = opts.resolveLink ? opts.resolveLink(link.href) : link.href;
        return pageLinkHtml({ ...link, href }, opts.findPage?.(href));
      },
    }, {
      name: 'accordion',
      renderer(token) {
        const attrs = token.attrs as Fold;
        const title = escapePhotoText(attrs.title.trim() ? attrs.title : '펼쳐 보기');
        const tag = attrs.tag ? `<span class="book-summary-tag hand">${escapePhotoText(attrs.tag)}</span>` : '';
        const cls = attrs.title === '스터디에서 나눈 이야기' ? 'book-summary study-talk' : 'book-summary';
        const part = opts.parts && foldDepth === 0 ? partAttr(attrs.title) : '';
        foldDepth++;
        const inner = this.parser.parse(token.tokens ?? []);
        foldDepth--;
        return `<details class="${cls}"${part}${boxTint(attrs.color)} data-box-title="${escapePhotoText(attrs.title)}" data-box-tag="${escapePhotoText(attrs.tag)}"><summary${part}><span class="book-summary-title">${title}</span>${tag}` +
          '<span class="book-summary-hint hand" aria-hidden="true">눌러서 펼치기</span></summary>' +
          `<div class="book-summary-body">${inner}</div></details>\n`;
      },
    }, {
      name: 'indent',
      renderer(token) {
        return `<div class="indent">${this.parser.parse(token.tokens ?? [])}</div>\n`;
      },
    }, {
      name: 'qa',
      childTokens: ['question', 'answer', 'end'],
      renderer(token) {
        const { attrs, question, answer, end } = token as unknown as QuestionBlock;
        return `<details class="qa"${boxTint(attrs.color)} open><summary class="qa-question">${calloutLabel(attrs.kind, attrs.label)}` +
          `<div class="qa-ask">${this.parser.parse(question)}</div></summary>` +
          `<div class="qa-body"><div class="qa-answer">${this.parser.parse(answer)}</div>` +
          (end.length ? `<div class="qa-end">${this.parser.parse(end)}</div>` : '') + '</div></details>\n';
      },
    }, {
      name: 'askGroup',
      renderer(token) {
        return `<section class="ask-group" aria-label="${escapePhotoText(token.label)}">${this.parser.parse(token.tokens ?? [])}</section>\n`;
      },
    }, {
      name: 'ask',
      childTokens: ['answer'],
      renderer(token) {
        const { label, title, answer } = token as unknown as Ask;
        const text = this.parser.parseInline(title.tokens);
        const id = slugger.slug(stripTags(text).trim());
        return `<details class="qa" id="${id}" open><summary class="qa-question">${label ? calloutLabel('question', label) : ''}` +
          `<div class="qa-ask" role="heading" aria-level="3">${text}</div></summary>` +
          `<div class="qa-body"><div class="qa-answer">${this.parser.parse(answer)}</div></div></details>`;
      },
    }],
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
        const callout = readCallout(tokens);
        if (callout) {
          const { kind, label, color } = callout.attrs;
          const title = escapePhotoText(label ?? CALLOUTS[kind].label);
          return `<aside class="study-question callout callout-${kind}"${boxTint(color)} aria-label="${title}" data-callout="${kind}" data-box-label="${escapePhotoText(label ?? '')}">` +
            calloutLabel(kind, label) +
            `<div data-callout-body="">${this.parser.parse(callout.blocks)}</div></aside>\n`;
        }
        const quote = readQuote(tokens);
        return `<blockquote${boxTint(quote.color)}>\n${this.parser.parse(quote.blocks)}</blockquote>\n`;
      },
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        if (opts.headingIds === false) return `<h${depth}>${inner}</h${depth}>\n`;
        const text = stripTags(inner).trim();
        const slug = slugger.slug(text);
        if (foldDepth === 0) headings.push({ depth, slug, text });
        return `<h${depth} id="${slug}"${opts.parts && depth === 2 && foldDepth === 0 ? partAttr(text) : ''}>${inner}</h${depth}>\n`;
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
    const carousel = imgs.length > 1 && imgs.every(item => {
      const comment = item.match(/<!--photo:[\w.%~]+-->/)?.[0];
      return comment && readPhotoComment(comment)?.carousel;
    });
    return `<span class="img-row" data-count="${imgs.length}"${carousel ? ' data-film' : ''}>${imgs.join('')}</span>`;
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
  return { html: framed, headings };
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
