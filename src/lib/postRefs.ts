/**
 * 글 하나는 여러 페이지에 함께 보입니다. 제목, 설명, 썸네일은 빌드할 때 글 머리말에서 바로 읽으므로
 * 글만 고치면 저절로 같이 바뀝니다. 다른 파일이 글을 가리키는 자리는 둘뿐입니다.
 *
 * - 글 주소(파일 이름): 시리즈 목록, 처음 화면, 포트폴리오, 다른 글의 링크가 주소로 글을 찾습니다.
 * - 다른 글 본문의 링크 글자: [글 제목](/posts/주소/) 처럼 제목을 그대로 적은 링크입니다.
 *
 * 편집기에서 글 주소나 제목을 바꾸면 이 파일의 함수로 그 자리들을 같은 커밋에서 함께 고칩니다.
 * 어떤 파일이 어떤 글을 가리키는지는 빌드할 때 /post-refs.json 으로 적어 둡니다(src/app/post-refs.json).
 * 브라우저와 빌드에서 함께 쓰므로 node 모듈을 불러오지 않습니다.
 */

import { desktop } from './desktop';

// 앱에는 빌드할 때의 목록이 들어 있지 않아, 지금 사이트에 있는 목록을 읽습니다.
const SITE_URL = 'https://vlmbuyd.github.io';

/** 글을 가리킬 수 있는 파일. 일기, 글, 활동, 프로젝트, 서재와 화면 코드, 데이터입니다. */
export const REF_FILE = /^(content\/.+\.md|src\/(app|components|data|lib)\/.+\.(tsx?|json))$/;

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 글 주소가 글을 가리키는 자리만 고릅니다. 같은 낱말이 문장 속에 쓰인 곳은 건드리지 않습니다.
 * - 어디서나: /posts/주소 처럼 글 주소로 쓰인 링크
 * - 코드, 데이터, 머리말: '주소' 나 "주소" 처럼 따옴표로 감싼 아이디 (시리즈 목록, 처음 화면, 행성 그림)
 * velog 원문 주소(@vlmbuyd/...)와 올려 둔 그림 폴더(/images/...)는 주소가 바뀌어도 그대로라 고르지 않습니다.
 */
function slugPattern(slug: string, quoted: boolean) {
  const forms = [...new Set([slug, encodeURIComponent(slug)])].map(escape).join('|');
  const link = `(?<=/posts/)(?:${forms})(?=[/?#'")\\s\\]}>,]|$)`;
  const ids = `(?<=')(?:${escape(slug)})(?=')|(?<=")(?:${escape(slug)})(?=")`;
  return new RegExp(quoted ? `${link}|${ids}` : link, 'g');
}

/** 마크다운은 머리말에서만 따옴표 아이디를 찾고, 본문에서는 링크만 봅니다. */
function eachPart(text: string, path: string, fn: (part: string, quoted: boolean) => string) {
  if (!path.endsWith('.md')) return fn(text, true);
  const head = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(text)?.[0] ?? '';
  return fn(head, true) + fn(text.slice(head.length), false);
}

export function mentionsPost(text: string, slug: string, path: string) {
  let found = false;
  eachPart(text, path, (part, quoted) => {
    found ||= slugPattern(slug.normalize('NFC'), quoted).test(part);
    return part;
  });
  return found;
}

/** 글 주소가 바뀌면 그 주소를 쓰던 자리를 새 주소로 바꿉니다. */
export function renameSlug(text: string, from: string, to: string, path: string) {
  if (from === to) return text;
  const encoded = encodeURIComponent(from);
  return eachPart(text, path, (part, quoted) =>
    part.replace(slugPattern(from.normalize('NFC'), quoted), (hit) => (hit === encoded ? encodeURIComponent(to) : to)),
  );
}

function decoded(url: string) {
  try {
    return decodeURIComponent(url).normalize('NFC').toLowerCase();
  } catch {
    return url.normalize('NFC').toLowerCase();
  }
}

/** 글 제목을 그대로 적은 링크 글자만 새 제목으로 바꿉니다. 직접 다르게 부른 링크는 그대로 둡니다. */
export function retitleLinks(text: string, slugs: string[], from: string, to: string) {
  if (!from.trim() || from === to) return text;
  const keys = slugs.map((s) => s.normalize('NFC').toLowerCase());
  const want = from.normalize('NFC').trim();
  return text.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (link, label: string, url: string) => {
    if (label.normalize('NFC').trim() !== want) return link;
    const at = decoded(url);
    return keys.some((key) => at.includes(key)) ? `[${to}](${url})` : link;
  });
}

export type PostChange = { fromSlug: string; toSlug: string; fromTitle?: string; toTitle?: string };

export function syncPostRefs(text: string, change: PostChange, path: string) {
  const moved = renameSlug(text, change.fromSlug, change.toSlug, path);
  return change.fromTitle && change.toTitle ? retitleLinks(moved, [change.fromSlug, change.toSlug], change.fromTitle, change.toTitle) : moved;
}

/** 머리말의 title 값. 따옴표로 감싼 값도 읽습니다. */
export function frontTitle(markdown: string) {
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown)?.[1];
  const raw = head && /^title:[ \t]*(.+?)[ \t]*$/m.exec(head)?.[1];
  if (!raw) return undefined;
  if (raw.startsWith('"')) {
    try {
      return JSON.parse(raw) as string;
    } catch {
      return raw.slice(1, -1);
    }
  }
  if (raw.startsWith("'")) return raw.slice(1, -1).replace(/''/g, "'");
  return raw;
}

/**
 * 바뀐 글을 가리키는 파일들을 함께 고칩니다. read 는 저장소의 지금 파일을 돌려주고,
 * 돌려준 목록을 같은 커밋에 넣으면 됩니다. 목록은 빌드 때 적어 둔 /post-refs.json 을 따르고,
 * 그 사이 생긴 파일이 있을 수 있어 known 에 있는 파일만 읽습니다.
 */
export async function postRefEdits(
  change: PostChange,
  read: (path: string) => Promise<string | undefined>,
  skip: string[] = [],
  index?: Record<string, string[]>,
) {
  if (change.fromSlug === change.toSlug && (!change.fromTitle || change.fromTitle === change.toTitle)) return [];
  const refs = index ?? (await loadRefIndex());
  const paths = (refs[change.fromSlug.normalize('NFC')] ?? []).filter((p) => REF_FILE.test(p) && !skip.includes(p));
  const edits: { path: string; before: string; text: string }[] = [];
  for (const path of paths) {
    const before = await read(path);
    if (before === undefined) continue;
    const text = syncPostRefs(before, change, path);
    if (text !== before) edits.push({ path, before, text });
  }
  return edits;
}

export async function loadRefIndex(): Promise<Record<string, string[]>> {
  try {
    const res = await fetch(`${desktop ? SITE_URL : ''}/post-refs.json`, { cache: 'no-store' });
    return res.ok ? ((await res.json()) as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}
