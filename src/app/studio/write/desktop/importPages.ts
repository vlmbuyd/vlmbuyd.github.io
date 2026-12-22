/**
 * 마크다운 파일이나 노션에서 내보낸 폴더를 '내 페이지' 로 옮깁니다.
 * 노션은 페이지마다 `제목 32자리.md` 를 만들고, 하위 페이지는 같은 이름의 폴더에 넣습니다. 그 모양대로 안에 넣어 둡니다.
 */
import { readMeta, splitPost, writeMeta } from '../lib/frontmatter';

export type Source = { path: string; text: string };
export type Planned = {
  path: string;
  /** 이 페이지를 품는 페이지의 경로 */
  parent?: string;
  title: string;
  frontMatter: string;
  body: string;
  /** 머리말에 분류가 적혀 있으면 자리를 정한 글로 봅니다. */
  placed: boolean;
  /** 본문에 적힌 그림 주소와 실제 파일의 경로 */
  images: { ref: string; path: string }[];
};

const noExt = (path: string) => path.replace(/\.(md|markdown)$/i, '');
const noHash = (name: string) => name.replace(/[ _-]?[0-9a-f]{32}$/i, '').trim();
const dirOf = (path: string) => path.split('/').slice(0, -1).join('/');
const plainPath = (path: string) => path.split('/').map(noHash).join('/');

export function resolvePath(from: string, ref: string) {
  let name = ref;
  try {
    name = decodeURIComponent(ref);
  } catch {}
  const out = dirOf(from).split('/').filter(Boolean);
  for (const part of name.split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return out.join('/').normalize('NFC');
}

/** 노션의 콜아웃과 파일 링크처럼 블로그 편집기가 모르는 모양을 다듬습니다. 글은 고치지 않습니다. */
function tidy(body: string) {
  return body
    .replace(/^<aside>\n?([\s\S]*?)\n?<\/aside>$/gm, (_, inner: string) => inner.trim().split('\n').map((l) => `> ${l}`.trimEnd()).join('\n'))
    .replace(/(?<!!)\[([^\]]*)\]\((?!https?:|\/|#|mailto:)[^)]*\.(?:md|csv)(?:#[^)]*)?\)/gi, '$1');
}

export function planImport(sources: Source[], files: string[] = []): Planned[] {
  const all = new Set(files.map((f) => f.normalize('NFC')));
  const pages = sources.map((s) => ({ ...s, path: s.path.normalize('NFC') })).sort((a, b) => a.path.localeCompare(b.path));
  const exact = new Map(pages.map((p) => [noExt(p.path), p.path]));
  const loose = new Map(pages.map((p) => [plainPath(noExt(p.path)), p.path]));

  return pages.map(({ path, text }) => {
    const { frontMatter, body: raw } = splitPost(text.replace(/^\uFEFF/, ''));
    const meta = readMeta(frontMatter);
    const name = noHash(noExt(path.split('/').pop()!));
    const heading = /^\s*#[ \t]+(.+?)[ \t]*(?:\n|$)/.exec(raw);
    const title = meta.title.trim() || heading?.[1].trim() || name;
    // 제목 칸으로 옮긴 첫 제목은 본문에서 뺍니다.
    const body = tidy(heading && heading[1].trim() === title ? raw.slice(heading[0].length) : raw).trim() + '\n';

    // 바로 위 폴더부터 거슬러 올라가며 같은 이름의 페이지를 찾습니다.
    let parent: string | undefined;
    for (let dir = dirOf(path); dir && !parent; dir = dirOf(dir)) {
      const up = exact.get(dir) ?? loose.get(plainPath(dir));
      if (up && up !== path) parent = up;
    }

    const images: Planned['images'] = [];
    for (const [, ref] of body.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      if (/^(https?:|\/|data:|draft-image:)/.test(ref)) continue;
      const file = resolvePath(path, ref);
      if (all.has(file) && !images.some((i) => i.ref === ref)) images.push({ ref, path: file });
    }
    return { path, parent, title, frontMatter: writeMeta({ ...meta, title }, frontMatter), body, placed: /^category:/m.test(frontMatter), images };
  });
}
