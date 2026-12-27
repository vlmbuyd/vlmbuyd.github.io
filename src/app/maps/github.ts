'use client';

import { desktop } from '@/lib/desktop';
import { useEffect, useSyncExternalStore } from 'react';

// 사이트 주인만 GitHub에 바로 저장할 수 있게 합니다.
// 토큰은 이 브라우저의 localStorage에만 두고, 저장소에는 절대 올리지 않습니다.
export const OWNER = 'vlmbuyd';
export const REPO = 'vlmbuyd.github.io';
const BRANCH = 'main';
const KEY = 'site-editor:github-token';
const SIGNATURE = { name: OWNER, email: `${OWNER}@users.noreply.github.com` };

export type OwnerState =
  | { status: 'unknown' | 'checking' | 'visitor' }
  | { status: 'owner'; login: string }
  /** refused 는 GitHub가 토큰을 거절했거나 다른 계정의 토큰일 때입니다. 연결이 끊겨 확인하지 못한 것과 나눕니다. */
  | { status: 'error'; message: string; refused?: boolean };

let state: OwnerState = { status: 'unknown' };
const listeners = new Set<() => void>();
const server: OwnerState = { status: 'unknown' };
function set(next: OwnerState) {
  state = next;
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let connected = false;
export function token() {
  if (desktop) return connected ? 'desktop-session' : '';
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function explain(status: number, write = false) {
  if (status === 401) return '토큰이 만료되었거나 잘못되었어요. 토큰을 다시 연결해 주세요.';
  if (status === 403 || (write && status === 404)) return '이 토큰으로는 저장소에 쓸 수 없어요. Contents 권한이 Read and write인지 확인해 주세요.';
  if (status === 409 || status === 422) return '다른 곳에서 먼저 바뀌었어요. 내보내기로 지금 작업을 받아 두고 새로 고친 뒤 다시 저장해 주세요.';
  if (status === 0) return 'GitHub에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
  return `GitHub가 요청을 받지 않았어요. (${status})`;
}

async function call(path: string, init: RequestInit = {}, secret = token()) {
  let res: Response;
  try {
    res = await fetch('https://api.github.com' + path, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${secret}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch {
    throw new GitHubError(explain(0), 0);
  }
  return res;
}

/** 붙여 넣은 글에서 토큰만 꺼냅니다. 줄바꿈, 따옴표, 눈에 안 보이는 글자가 섞여 와도 됩니다. */
export function tokenFrom(text: string) {
  const whole = /\b(github_pat_\w{82}|gh[opusr]_\w{36})\b/.exec(text);
  if (whole) return whole[0];
  const joined = text.normalize('NFKC').replace(/[\s\p{Cf}'"`]/gu, '').replace(/^(authorization:)?(bearer|token)(?=g)/i, '');
  return /(github_pat_|gh[opusr]_)[\w.-]+/.exec(joined)?.[0] ?? joined;
}

/** GitHub가 모르는 토큰이라고 답했을 때, 붙여 넣은 글자의 모양을 보고 짐작되는 까닭을 알려 줍니다. */
export function whyRefused(secret: string) {
  const usual = secret.startsWith('github_pat_') ? 93 : /^gh[opusr]_/.test(secret) ? 40 : 0;
  if (!usual && !/^[\da-f]{40}$/.test(secret)) return '토큰이 아닌 글자가 복사된 것 같아요. GitHub 토큰은 github_pat_ 나 ghp_ 로 시작해요. 토큰 목록에 보이는 것은 이름이라 붙여 넣어도 연결되지 않아요.';
  if (usual && secret.length < usual) return `복사가 잘린 것 같아요. 이 토큰은 보통 ${usual}자인데 ${secret.length}자만 붙여 넣었어요.`;
  return 'GitHub가 이 토큰을 더는 쓸 수 없다고 답했어요. 기간이 끝났거나 지운 토큰, 또는 GitHub에서 다시 만들어(Regenerate) 값이 바뀐 토큰이에요.';
}

async function check(secret: string, save = false) {
  set({ status: 'checking' });
  const res = await call('/user', {}, secret).catch((e: GitHubError) => e);
  if (res instanceof GitHubError) return set({ status: 'error', message: res.message }), false;
  if (!res.ok) return set({ status: 'error', message: save && res.status === 401 ? whyRefused(secret) : explain(res.status), refused: res.status === 401 }), false;
  const { login } = (await res.json()) as { login: string };
  if (login.toLowerCase() !== OWNER) {
    set({ status: 'error', message: `${login} 계정의 토큰이에요. 이 사이트는 ${OWNER} 계정만 편집할 수 있어요.`, refused: true });
    return false;
  }
  if (save && desktop) {
    try {
      connected = await window.studio.token(secret);
    } catch {
      set({ status: 'error', message: 'Mac에서 토큰을 암호화해 저장하지 못했어요.' });
      return false;
    }
  }
  set({ status: 'owner', login });
  return true;
}

/** 주인인지 확인한 결과를 여러 화면이 함께 씁니다. 처음 한 번만 GitHub에 물어봅니다. */
export function useOwner() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => server);
  useEffect(() => {
    if (state.status !== 'unknown') return;
    if (desktop) {
      set({ status: 'checking' });
      window.studio.token().then(hasToken => {
        connected = hasToken;
        if (connected) void check(token());
        else set({ status: 'visitor' });
      }).catch(() => set({ status: 'error', message: '저장해 둔 토큰을 Mac의 키체인에서 읽지 못했어요. 앱을 다시 켜고 키체인 창에서 항상 허용을 누르거나, 토큰을 다시 붙여 넣어 주세요.' }));
      return;
    }
    const secret = token();
    if (secret) check(secret);
    else set({ status: 'visitor' });
  }, []);
  return snapshot;
}

export async function connect(secret: string) {
  const trimmed = tokenFrom(secret);
  if (!trimmed) return false;
  const ok = await check(trimmed, true);
  if (desktop) return ok;
  if (ok) {
    try {
      localStorage.setItem(KEY, trimmed);
    } catch {
      set({ status: 'error', message: '브라우저가 토큰을 저장하지 못하게 막고 있어요. 사생활 보호 모드인지 확인해 주세요.' });
      return false;
    }
  }
  return ok;
}

/** 이 브라우저의 토큰을 6log 앱으로 옮길 때 씁니다. 누른 뒤 보여 줄 말을 돌려줍니다. */
export const copyToken = () =>
  navigator.clipboard.writeText(token()).then(
    () => '토큰을 복사했어요. 6log 앱의 설정에 붙여 넣고 연결을 눌러 주세요. 비밀번호와 같으니 다른 곳에는 붙여 넣지 마세요.',
    () => '브라우저가 복사를 막았어요. 이 페이지를 한 번 누른 뒤 다시 해 주세요.',
  );

export async function retryConnection() {
  if (state.status === 'error' && token()) await check(token());
}

export async function disconnect() {
  if (desktop) {
    try {
      await window.studio.token(null);
      connected = false;
    } catch {
      set({ status: 'error', message: '토큰을 삭제하지 못했어요.' });
      return;
    }
  }
  try {
    localStorage.removeItem(KEY);
  } catch {}
  set({ status: 'visitor' });
}

const toBase64 = (bytes: Uint8Array) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const encode = (text: string) => toBase64(new TextEncoder().encode(text));
const decode = (base64: string) => new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const route = (path: string) => `/repos/${OWNER}/${REPO}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;

/** 저장소의 최신 파일을 읽습니다. 파일이 없으면 undefined를 돌려줍니다. */
export async function readFile(path: string, ref = BRANCH) {
  const res = await call(`${route(path)}?ref=${ref}`);
  if (res.status === 404) return undefined;
  if (!res.ok) throw new GitHubError(explain(res.status), res.status);
  const body = (await res.json()) as { sha: string; content: string; encoding: string };
  if (body.encoding !== 'base64') throw new GitHubError('파일이 너무 커서 읽지 못했어요.', 413);
  return { sha: body.sha, text: decode(body.content) };
}

/** 폴더 바로 아래에 있는 파일 이름을 읽습니다. 폴더가 없으면 빈 목록을 돌려줍니다. */
export async function listFolder(path: string) {
  const res = await call(`${route(path)}?ref=${BRANCH}`);
  if (res.status === 404) return [];
  if (!res.ok) throw new GitHubError(explain(res.status), res.status);
  return ((await res.json()) as { name: string; type: string }[]).filter((f) => f.type === 'file').map((f) => f.name);
}

/** 파일을 main에 커밋합니다. sha가 없으면 새 파일로 만듭니다. 새 sha를 돌려줍니다. */
export async function writeFile(path: string, text: string, message: string, sha?: string) {
  const res = await call(route(path), {
    method: 'PUT',
    body: JSON.stringify({ message, content: encode(text), branch: BRANCH, sha, author: SIGNATURE, committer: SIGNATURE }),
  });
  if (!res.ok) {
    if (res.status === 422 && !sha) throw new GitHubError('같은 이름의 파일이 이미 있어요. 다른 주소를 골라 주세요.', 422);
    throw new GitHubError(explain(res.status, true), res.status);
  }
  const body = (await res.json()) as { content: { sha: string } };
  return body.content.sha;
}

async function gitData<T>(path: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
  const res = await call(`/repos/${OWNER}/${REPO}/git/${path}`, { method, body: body && JSON.stringify(body) });
  if (!res.ok) throw new GitHubError(explain(res.status, !!body), res.status);
  return res.json();
}

/** 여러 일기 중 일부만 먼저 발행되지 않도록 한 번의 커밋으로 저장합니다. */
export async function writePageFiles(files: { path: string; text: string; sha: string }[]): Promise<void> {
  if (!files.length) return;
  const conflict = () => new GitHubError('편집하는 동안 원본이 바뀌었어요. 수정한 내용을 복사한 뒤 새로고침해 주세요.', 409);
  if (files.some(f => !f.sha || !f.path) || new Set(files.map(f => f.path)).size !== files.length) throw conflict();
  if (files.length === 1) {
    const { path, text, sha } = files[0];
    await writeFile(path, text, 'Update page text from the blog editor', sha);
    return;
  }
  const current = async () => (await gitData<{ object: { sha: string } }>(`ref/heads/${BRANCH}`)).object.sha;
  const parent = await current();
  if (!parent) throw conflict();
  const head = await gitData<{ sha: string; tree: { sha: string } }>(`commits/${parent}`);
  if (head.sha !== parent || !head.tree.sha) throw conflict();
  type Entry = { path: string; sha: string; type: string; mode: string };
  const base = await gitData<{ sha: string; tree: Entry[]; truncated: boolean }>(`trees/${head.tree.sha}?recursive=1`);
  if (base.truncated || base.sha !== head.tree.sha) throw conflict();
  const blobs = new Map(base.tree.filter(item => item.type === 'blob').map(item => [item.path, item]));
  const tree = files.map(({ path, sha, text }) => {
    const blob = blobs.get(path);
    if (blob?.sha !== sha) throw conflict();
    return { path, mode: blob.mode, type: 'blob', content: text };
  });
  const next = await gitData<{ sha: string }>('trees', { base_tree: base.sha, tree });
  const commit = await gitData<{ sha: string }>('commits', {
    message: 'Update page text from the blog editor', tree: next.sha, parents: [parent],
    author: SIGNATURE, committer: SIGNATURE,
  });
  if (await current() !== parent) throw conflict();
  await gitData(`refs/heads/${BRANCH}`, { sha: commit.sha, force: false }, 'PATCH');
}

/** 글은 text, 그림은 blob 으로 적습니다. 둘 다 없으면 그 파일을 지웁니다. */
export type Change = { path: string; text?: string; blob?: Blob };

/**
 * 글과 그림 여러 개를 한 번의 커밋으로 올립니다.
 * 올리는 사이 다른 커밋이 먼저 들어오면 최신 파일을 다시 읽어 build 부터 새로 하므로, 다른 곳에서 고친 내용을 덮어쓰지 않습니다.
 */
export async function commitFiles(message: string, build: (read: (path: string) => Promise<string | undefined>) => Promise<Change[]>, onStep?: (done: number, all: number) => void) {
  const sent = new Map<Blob, string>();
  for (let attempt = 0; ; attempt++) {
    const parent = (await gitData<{ object: { sha: string } }>(`ref/heads/${BRANCH}`)).object.sha;
    const { tree: base } = await gitData<{ tree: { sha: string } }>(`commits/${parent}`);
    const changes = await build(async (path) => (await readFile(path, parent))?.text);
    const pictures = changes.filter((c) => c.blob && !sent.has(c.blob)).map((c) => c.blob!);
    let next = 0;
    let done = 0;
    onStep?.(0, pictures.length);
    const send = async () => {
      while (next < pictures.length) {
        const blob = pictures[next++];
        const { sha } = await gitData<{ sha: string }>('blobs', { content: toBase64(new Uint8Array(await blob.arrayBuffer())), encoding: 'base64' });
        sent.set(blob, sha);
        onStep?.(++done, pictures.length);
      }
    };
    await Promise.all([send(), send(), send()]);
    const entries = [];
    for (const { path, text, blob } of changes) {
      const file = { path, mode: '100644', type: 'blob' };
      if (text !== undefined) entries.push({ ...file, content: text });
      else if (blob) entries.push({ ...file, sha: sent.get(blob) });
      // 이미 없는 파일을 지우려 하면 커밋 전체가 거절되므로 먼저 있는지 봅니다.
      else if ((await call(`${route(path)}?ref=${parent}`)).ok) entries.push({ ...file, sha: null });
    }
    const tree = await gitData<{ sha: string }>('trees', { base_tree: base.sha, tree: entries });
    const commit = await gitData<{ sha: string }>('commits', { message, tree: tree.sha, parents: [parent], author: SIGNATURE, committer: SIGNATURE });
    try {
      await gitData(`refs/heads/${BRANCH}`, { sha: commit.sha, force: false }, 'PATCH');
      return;
    } catch (e) {
      if (!(e instanceof GitHubError && e.status === 422) || attempt >= 3) throw e;
    }
  }
}
