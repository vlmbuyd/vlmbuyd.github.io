#!/usr/bin/env node
/**
 * 벨로그 글을 마크다운 파일로 가져옵니다.
 *
 *   npm run import:velog              # 새 글만 가져오기
 *   npm run import:velog -- --force   # 이미 있는 글도 다시 덮어쓰기
 *
 * - 글은 src/content/posts/<분류>/<slug>.md 에 저장합니다.
 * - 벨로그 시리즈는 src/content/series/velog-<slug>.md 로 만들고 글과 연결합니다.
 * - 직접 고친 글을 지키기 위해, 이미 있는 파일은 --force 없이는 건드리지 않습니다.
 */
import { mkdir, readdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const USERNAME = process.env.VELOG_USERNAME ?? 'vlmbuyd';
const ENDPOINT = 'https://v2.velog.io/graphql';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const POSTS_DIR = path.join(ROOT, 'src/content/posts');
const SERIES_DIR = path.join(ROOT, 'src/content/series');
const force = process.argv.includes('--force');

async function gql(query, variables) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`velog ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const LIST = `query Posts($cursor: ID, $username: String, $limit: Int) {
  posts(cursor: $cursor, username: $username, limit: $limit) {
    id title url_slug released_at is_private
  }
}`;

const READ = `query ReadPost($username: String, $url_slug: String) {
  post(username: $username, url_slug: $url_slug) {
    id title body short_description released_at updated_at tags url_slug is_private thumbnail
    series { id name url_slug series_posts { id post { id } } }
  }
}`;

/** 태그로 분류를 짐작합니다. 애매하면 아티클로 둡니다. */
function guessCategory(tags, title) {
  const text = [...tags, title].join(' ').toLowerCase();
  if (/회고|돌아보며|일기|diary/.test(text)) return 'journal';
  if (/영화|애니|서평|독후감|감상|리뷰|review/.test(text)) return 'review';
  if (/til|스터디|study|정리 노트/.test(text)) return 'study';
  return 'article';
}

const safeSlug = (s) =>
  decodeURIComponent(s)
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 80) || 'post';

const y = (v) => JSON.stringify(v ?? '');

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function existingSlugs() {
  const found = new Map();
  for (const dir of ['article', 'study', 'journal', 'review']) {
    const full = path.join(POSTS_DIR, dir);
    await mkdir(full, { recursive: true });
    for (const f of await readdir(full)) found.set(f.replace(/\.mdx?$/, ''), path.join(full, f));
  }
  return found;
}

/** 벨로그 마크다운을 이 블로그에서 그대로 쓸 수 있게 조금 다듬습니다. */
function cleanBody(body) {
  return (
    body
      .replace(/\r\n/g, '\n')
      // 제목 앞뒤 공백 정리
      .replace(/^(#{1,6})([^#\s])/gm, '$1 $2')
      .trim() + '\n'
  );
}

async function main() {
  console.log(`velog @${USERNAME} 글을 가져옵니다.`);
  const list = [];
  let cursor = null;
  for (;;) {
    const { posts } = await gql(LIST, { username: USERNAME, cursor, limit: 50 });
    if (!posts.length) break;
    list.push(...posts);
    cursor = posts[posts.length - 1].id;
    if (posts.length < 50) break;
  }
  const visible = list.filter((p) => !p.is_private);
  console.log(`공개 글 ${visible.length}개를 찾았습니다.`);

  const have = await existingSlugs();
  const series = new Map();
  let written = 0;

  for (const item of visible) {
    const { post } = await gql(READ, { username: USERNAME, url_slug: item.url_slug });
    if (!post || post.is_private) continue;
    const slug = safeSlug(post.url_slug);

    let seriesSlug;
    let seriesOrder;
    if (post.series) {
      seriesSlug = `velog-${safeSlug(post.series.url_slug)}`;
      series.set(seriesSlug, post.series);
      const idx = post.series.series_posts.findIndex((sp) => sp.post.id === post.id);
      if (idx >= 0) seriesOrder = idx + 1;
    }

    if (have.has(slug) && !force) {
      continue;
    }

    const category = guessCategory(post.tags ?? [], post.title);
    const file = have.get(slug) ?? path.join(POSTS_DIR, category, `${slug}.md`);
    const front = [
      '---',
      `title: ${y(post.title)}`,
      post.short_description ? `description: ${y(post.short_description.replace(/\s+/g, ' ').trim())}` : null,
      `date: ${post.released_at}`,
      post.updated_at && post.updated_at !== post.released_at ? `updated: ${post.updated_at}` : null,
      `category: ${category}`,
      `tags: [${(post.tags ?? []).map(y).join(', ')}]`,
      seriesSlug ? `series: ${seriesSlug}` : null,
      seriesOrder ? `seriesOrder: ${seriesOrder}` : null,
      `source: ${y(`https://velog.io/@${USERNAME}/${post.url_slug}`)}`,
      post.thumbnail ? `velogThumbnail: ${y(post.thumbnail)}` : null,
      '---',
      '',
    ]
      .filter((l) => l !== null)
      .join('\n');
    await writeFile(file, front + cleanBody(post.body ?? ''));
    written++;
    console.log(`  + ${category}/${slug}`);
    await new Promise((r) => setTimeout(r, 120));
  }

  await mkdir(SERIES_DIR, { recursive: true });
  let order = 50;
  for (const [slug, s] of series) {
    const file = path.join(SERIES_DIR, `${slug}.md`);
    if ((await exists(file)) && !force) continue;
    await writeFile(
      file,
      ['---', `title: ${y(s.name)}`, `description: ${y(`velog에서 이어 쓴 ${s.name} 시리즈입니다.`)}`, 'kind: writing', `order: ${order++}`, 'status: writing', '---', ''].join('\n'),
    );
    console.log(`  + series/${slug}`);
  }

  console.log(`완료: 새로 쓴 글 ${written}개, 시리즈 ${series.size}개`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
