/**
 * 글을 저장소 main 에 한 번의 커밋으로 올립니다. (Git Data API)
 * 마크다운과 그림을 함께 묶어 올리므로, 반쯤 올라간 상태가 남지 않습니다.
 * 웹은 브라우저의 토큰을, 앱은 메인 프로세스가 관리하는 연결을 사용합니다.
 */
import { desktop } from '@/lib/desktop';
import { SITE } from '@/data/site';
import { GitHubError, OWNER, REPO, token } from '@/app/maps/github';
import { getImage } from './store';
import { extOf } from './images';
import { upsertDoodle, type DoodleEntry } from '@/lib/visuals';
import { mergePost, type PostClash } from './mergePost';
import { frontTitle, loadRefIndex, postRefEdits } from '@/lib/postRefs';

const BRANCH = 'main';
const SIGNATURE = { name: OWNER, email: `${OWNER}@users.noreply.github.com` };
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const DOODLES_FILE = 'src/data/doodles.json';

function explain(status: number) {
  if (status === 401) return '토큰이 만료되었거나 잘못되었어요. 설정에서 토큰을 다시 연결해 주세요.';
  if (status === 403 || status === 404) return '이 토큰으로는 저장소에 쓸 수 없어요. Contents 권한이 Read and write인지 확인해 주세요.';
  if (status === 0) return 'GitHub에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
  return `GitHub가 요청을 받지 않았어요. (${status})`;
}

async function gh<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path.startsWith('http') ? path : API + path, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch {
    throw new GitHubError(explain(0), 0);
  }
  if (!res.ok) throw new GitHubError(explain(res.status), res.status);
  return (await res.json()) as T;
}

const b64 = (bytes: Uint8Array) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

const decode = (base64: string) => new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/** git 이 파일에 붙이는 sha 를 직접 계산합니다. 다음 발행 때 그 사이 누가 고쳤는지 알아보는 데 씁니다. */
export async function gitBlobSha(text: string) {
  const body = new TextEncoder().encode(text);
  const head = new TextEncoder().encode(`blob ${body.length}\0`);
  const all = new Uint8Array(head.length + body.length);
  all.set(head);
  all.set(body, head.length);
  const hash = await crypto.subtle.digest('SHA-1', all);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

type TreeEntry = { path: string; mode: '100644'; type: 'blob'; sha: string | null };

/** 저장소의 글이 그 사이 바뀌어 멈춘 것. at 은 저장소에 있는 판이고, clashes 는 양쪽에서 다르게 고친 자리입니다. */
export class ConflictError extends Error {
  constructor(message: string, readonly at = '', readonly clashes?: PostClash[]) { super(message); }
}

export type PublishInput = {
  title: string;
  slug: string;
  category: string;
  /** 이미 올라간 글이면 그 경로와, 불러올 때의 sha */
  path?: string;
  sha?: string;
  /** 불러올 때의 글. 그 사이 저장소에서 바뀌었으면 이것과 견주어 양쪽에서 고친 것을 합칩니다. */
  base?: string;
  /** 머리말까지 붙인 완성 마크다운. 그림은 아직 draft-image:id 로 적혀 있습니다. */
  markdown: string;
  imageIds: string[];
  /** content/drafts 의 초안에서 시작한 글이면 그 경로. 발행 커밋에서 함께 지웁니다. */
  removePath?: string;
  removeSha?: string;
  /** 글쓴이가 보고 내 글로 정한 저장소의 판(ConflictError.at). 그 뒤에 또 바뀌었으면 다시 묻습니다. */
  accept?: string;
  /** 편집기에서 새로 그린 썸네일 낙서. 같은 커밋에 src/data/doodles.json 을 고쳐 넣습니다. */
  doodle?: { name: string; entry: DoodleEntry };
};

export type PublishResult = { path: string; sha: string; commit: string; markdown: string; url: string; /** 저장소의 글과 합쳤을 때만, 합치기 전에 내가 올린 글 */ sent?: string };

export async function publish(input: PublishInput, onStep?: (msg: string) => void): Promise<PublishResult> {
  const path = `content/posts/${input.category}/${input.slug}.md`;
  // 이미 올라간 글을 고칠 때만, 이 글을 가리키는 다른 파일 목록(빌드 때 만든 것)을 받아 둡니다.
  const refIndex = input.path ? await loadRefIndex() : {};
  if (desktop && input.path && input.path !== path && !Object.keys(refIndex).length) {
    throw new GitHubError('이 글로 이어지는 링크 목록을 사이트에서 읽지 못했어요. 주소를 바꾸면 링크가 끊길 수 있어 발행을 멈췄어요. 인터넷 연결을 확인해 주세요.', 0);
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    let markdown = input.markdown;
    let sent: string | undefined;
    onStep?.('저장소의 최신 상태를 확인하는 중');
    const ref = await gh<{ object: { sha: string } }>(`/git/ref/heads/${BRANCH}`);
    const head = await gh<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
    const tree = await gh<{ tree: { path: string; sha: string; type: string }[]; truncated: boolean }>(`/git/trees/${head.tree.sha}?recursive=1`);
    if (tree.truncated) throw new GitHubError('저장소 전체를 확인하지 못해 발행을 멈췄어요.', 409);
    const files = new Map(tree.tree.filter((t) => t.type === 'blob').map((t) => [t.path, t.sha]));

    // 같은 주소의 다른 글이 있으면 막습니다. 주소는 분류 폴더와 상관없이 파일 이름으로 정해집니다.
    const clash = [...files.keys()].find((p) => p !== input.path && p !== path && /^content\/posts\/.+\.md$/.test(p) && p.split('/').pop() === `${input.slug}.md`);
    if (clash) throw new GitHubError(`같은 주소(${input.slug})를 쓰는 글이 이미 있어요: ${clash}`, 422);
    if ((!input.path || (desktop && input.path !== path)) && files.has(path)) throw new GitHubError(`같은 이름의 파일이 이미 있어요: ${path}`, 422);
    if (input.path) {
      const now = files.get(input.path);
      if (!now) {
        if (input.accept !== '') throw new ConflictError('불러온 뒤로 저장소에서 이 글이 지워졌거나 옮겨졌어요.');
      } else if (input.sha && now !== input.sha) {
        // 다른 곳에서 먼저 고친 글이면 그쪽에서 고친 것도 함께 담아 올립니다.
        if (input.base) {
          const theirs = decode((await gh<{ content: string }>(`/git/blobs/${now}`)).content);
          const both = mergePost(input.base, markdown, theirs);
          if (both.clashes.length && input.accept !== now) throw new ConflictError('같은 곳을 다른 데서도 다르게 고쳤어요.', now, both.clashes);
          sent = markdown;
          markdown = both.text;
        } else if (input.accept !== now) throw new ConflictError('불러온 뒤로 저장소에서 이 글이 바뀌었어요.', now);
      }
    }

    if (desktop && input.removePath && (!input.removeSha || files.get(input.removePath) !== input.removeSha)) {
      throw new GitHubError('저장소의 초안이 변경되었거나 삭제됐어요. 최신 초안을 확인한 뒤 발행해 주세요.', 409);
    }
    const entries: TreeEntry[] = [];
    for (const [i, id] of input.imageIds.entries()) {
      const img = await getImage(id);
      if (!img) throw new GitHubError(`본문의 그림 하나를 이 브라우저에서 찾지 못했어요. (${id})`, 404);
      const file = `public/images/${input.slug}/${id}.${extOf(img.blob.type)}`;
      const src = file.slice('public'.length);
      markdown = markdown.replaceAll(`draft-image:${id}`, src);
      sent = sent?.replaceAll(`draft-image:${id}`, src);
      if (files.has(file)) continue;
      onStep?.(`그림 올리는 중 (${i + 1}/${input.imageIds.length})`);
      const blob = await gh<{ sha: string }>('/git/blobs', {
        method: 'POST',
        body: JSON.stringify({ content: b64(new Uint8Array(await img.blob.arrayBuffer())), encoding: 'base64' }),
      });
      entries.push({ path: file, mode: '100644', type: 'blob', sha: blob.sha });
    }

    if (input.doodle) {
      onStep?.('썸네일 낙서를 넣는 중');
      const sha = files.get(DOODLES_FILE);
      const before = sha ? decode((await gh<{ content: string }>(`/git/blobs/${sha}`)).content) : '{}\n';
      const after = upsertDoodle(before, input.doodle.name, input.doodle.entry);
      if (after !== before) {
        const blob = await gh<{ sha: string }>('/git/blobs', { method: 'POST', body: JSON.stringify({ content: after, encoding: 'utf-8' }) });
        entries.push({ path: DOODLES_FILE, mode: '100644', type: 'blob', sha: blob.sha });
      }
    }

    if (input.path) {
      // 글 주소나 제목이 바뀌면 시리즈 목록, 처음 화면, 다른 글의 링크처럼 이 글을 가리키는 자리를 같은 커밋에서 고칩니다.
      const real = (p: string) => (files.has(p) ? p : [...files.keys()].find((k) => k.normalize('NFC') === p.normalize('NFC')));
      const text = async (p: string) => {
        const at = real(p);
        const sha = at && files.get(at);
        return sha ? decode((await gh<{ content: string }>(`/git/blobs/${sha}`)).content) : undefined;
      };
      const before = await text(input.path);
      const change = {
        fromSlug: (input.path.split('/').pop() ?? '').replace(/\.md$/, '').normalize('NFC'),
        toSlug: input.slug.normalize('NFC'),
        fromTitle: before && frontTitle(before),
        toTitle: frontTitle(markdown) ?? input.title,
      };
      const skip = [path, input.path, input.removePath ?? '', DOODLES_FILE].map((p) => p.normalize('NFC'));
      const edits = await postRefEdits(change, text, skip, refIndex);
      if (edits.length) onStep?.(`이 글을 가리키는 다른 파일 ${edits.length}곳도 함께 고치는 중`);
      for (const edit of edits) {
        const blob = await gh<{ sha: string }>('/git/blobs', { method: 'POST', body: JSON.stringify({ content: edit.text, encoding: 'utf-8' }) });
        entries.push({ path: real(edit.path) ?? edit.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
    }

    onStep?.('글을 커밋하는 중');
    const md = await gh<{ sha: string }>('/git/blobs', { method: 'POST', body: JSON.stringify({ content: markdown, encoding: 'utf-8' }) });
    entries.push({ path, mode: '100644', type: 'blob', sha: md.sha });
    if (input.path && input.path !== path && files.has(input.path)) entries.push({ path: input.path, mode: '100644', type: 'blob', sha: null });
    if (input.removePath && input.removePath !== path && files.has(input.removePath)) entries.push({ path: input.removePath, mode: '100644', type: 'blob', sha: null });

    const nextTree = await gh<{ sha: string }>('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree: entries }) });
    // 커밋 메시지는 영어로만 씁니다(scripts/check-commit-msg.mjs). 한글 제목은 넣지 않고 파일 자리만 적습니다.
    const message = `${input.path ? 'Update post' : 'Publish post'} ${asciiPath(path)}`;
    const commit = await gh<{ sha: string }>('/git/commits', {
      method: 'POST',
      body: JSON.stringify({ message, tree: nextTree.sha, parents: [ref.object.sha], author: SIGNATURE, committer: SIGNATURE }),
    });
    try {
      await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });
    } catch (e) {
      // 그 사이 다른 커밋이 들어왔으면 처음부터 다시 쌓습니다.
      if (e instanceof GitHubError && e.status === 422) continue;
      throw e;
    }
    return { path, sha: md.sha, commit: commit.sha, markdown, url: `${desktop ? SITE.url : ''}/posts/${encodeURIComponent(input.slug)}/`, sent };
  }
  throw new GitHubError('저장소가 계속 바뀌고 있어서 올리지 못했어요. 잠시 뒤 다시 눌러 주세요.', 409);
}

/** 커밋 메시지에 넣을 파일 자리. 한글 파일 이름은 영어 커밋 규칙에 맞게 글자 대신 자리만 남깁니다. */
function asciiPath(path: string) {
  const dir = path.split('/').slice(0, -1).join('/');
  const name = path.split('/').pop() ?? '';
  return /^[\x20-\x7e]+$/.test(name) ? path : `in ${dir}`;
}

/** 이미 올라간 글 하나를 저장소에서 바로 읽어 옵니다. */
export async function fetchPost(path: string) {
  const res = await gh<{ sha: string; content: string }>(`/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${BRANCH}`);
  if (!res.content) throw new GitHubError('글의 원문을 불러오지 못했어요. 파일 크기를 확인해 주세요.', 413);
  return { sha: res.sha, text: decode(res.content) };
}

/** 저장소에 있는 글 목록. 빌드 때 만든 목록보다 최신입니다. */
export async function listRemotePosts(includeDrafts = false) {
  const ref = await gh<{ object: { sha: string } }>(`/git/ref/heads/${BRANCH}`);
  const head = await gh<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
  const tree = await gh<{ tree: { path: string; sha: string; type: string }[]; truncated: boolean }>(`/git/trees/${head.tree.sha}?recursive=1`);
  if (tree.truncated) throw new Error('저장소 목록을 모두 받지 못했어요.');
  return tree.tree.filter(t => t.type === 'blob' && (t.path.startsWith('content/posts/') || (includeDrafts && t.path.startsWith('content/drafts/')))
    && t.path.endsWith('.md') && !t.path.endsWith('.log.md') && !t.path.split('/').pop()!.startsWith('_'))
    .map(({ path, sha }) => ({ path: path.normalize('NFC'), sha }));
}

/**
 * 쓰는 중인 글을 발행하지 않고 저장소의 초안 자리(content/drafts)에 올립니다.
 * 블로그에 적은 메모를 Claude Code 같은 AI 가 읽고 정리할 수 있게 하는 길입니다. 빌드에는 들어가지 않습니다.
 * sha 는 마지막으로 주고받은 판입니다. 그 사이 AI 가 정리본을 올렸으면 409 로 막혀, 정리본을 덮어쓰지 않습니다.
 */
export async function saveRepoDraft(path: string, text: string, title: string, sha?: string) {
  try {
    const res = await gh<{ content: { sha: string } }>(`/contents/${path.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'PUT',
      body: JSON.stringify({
        message: `Send draft ${asciiPath(path)}`,
        content: b64(new TextEncoder().encode(text)),
        branch: BRANCH,
        ...(sha ? { sha } : {}),
        author: SIGNATURE,
        committer: SIGNATURE,
      }),
    });
    return res.content.sha;
  } catch (e) {
    if (e instanceof GitHubError && (e.status === 409 || e.status === 422)) {
      throw new ConflictError('저장소의 초안이 그 사이 바뀌었어요. AI 가 정리본을 올렸을 수 있으니 먼저 "정리본 받기" 를 눌러 주세요.');
    }
    throw e;
  }
}
