/**
 * 라이팅 스킬(vlmbuyd/writing-skill, 비공개 저장소)을 쓸 때마다 읽어 옵니다.
 * 공개 블로그 저장소에는 스킬 내용을 하나도 넣지 않고, 이 브라우저의 IndexedDB 에만 사본을 둡니다.
 *
 * 읽는 길은 두 가지입니다.
 * 1. GitHub 토큰: 작업실 토큰이 writing-skill 도 읽을 수 있으면 그대로, 아니면 설정에 넣은 읽기 전용 토큰
 * 2. 폴더 고르기: 컴퓨터에 받아 둔 writing-skill 폴더를 직접 고릅니다. (토큰이 필요 없습니다)
 */
import { desktop } from '@/lib/desktop';
import { OWNER, token } from '@/app/maps/github';
import { kvGet, kvSet } from './store';

export const SKILL_REPO = 'writing-skill';
export const SKILL_TOKEN_KEY = 'blog-writer:skill-token';
const SITE_TOKEN_KEY = 'site-editor:github-token';

export const SKILL_FILES = [
  'SKILL.md',
  'voice/profile.md',
  'voice/revisions.md',
  'references/banned-patterns.md',
  'references/editor.md',
  'references/technical-writing.md',
  'references/modes/essay.md',
  'references/modes/retrospective.md',
  'references/modes/tech-blog.md',
  'references/modes/polish.md',
  'scripts/rules.mjs',
] as const;

export type Mode = 'essay' | 'retrospective' | 'tech-blog' | 'polish';
export const MODE_LABEL: Record<Mode, string> = { essay: '에세이', retrospective: '회고', 'tech-blog': '기술 글', polish: '짧게 다듬기' };

export function modeFor(category: string): Mode {
  if (category === 'journal') return 'retrospective';
  if (category === 'review') return 'essay';
  return 'tech-blog';
}

export type Skill = { files: Record<string, string>; version: string; loadedAt: number; from: 'github' | 'folder' | 'local' };

const KV = 'writing-skill';

export async function cachedSkill() {
  const stored = await kvGet<Skill>(KV);
  if (desktop && (!stored || stored.from === 'local')) return loadLocalSkill();
  return stored;
}

export async function loadLocalSkill(): Promise<Skill | undefined> {
  const files = await window.studio.writing();
  if (!files) return;
  return { files, version: 'Mac', loadedAt: Date.now(), from: 'local' };
}

export async function useLocalSkill() {
  const skill = await loadLocalSkill();
  if (skill) await kvSet(KV, { ...skill, files: {} });
  return skill;
}

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

async function tryToken(secret: string) {
  const head = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${secret}`, 'X-GitHub-Api-Version': '2022-11-28' };
  const base = `https://api.github.com/repos/${OWNER}/${SKILL_REPO}`;
  const ref = await fetch(`${base}/commits/HEAD`, { headers: head, cache: 'no-store' });
  if (!ref.ok) return { status: ref.status } as const;
  const { sha } = (await ref.json()) as { sha: string };
  const files: Record<string, string> = {};
  for (const path of SKILL_FILES) {
    const res = await fetch(`${base}/contents/${path}?ref=${sha}`, { headers: { ...head, Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' });
    if (res.ok) files[path] = await res.text();
  }
  if (!files['SKILL.md']) return { status: 404 } as const;
  return { status: 200, skill: { files, version: sha.slice(0, 7), loadedAt: Date.now(), from: 'github' } satisfies Skill } as const;
}

/** GitHub 에서 새로 읽어 옵니다. 실패하면 사람이 읽을 이유를 돌려줍니다. */
export async function loadSkillFromGitHub(): Promise<Skill | string> {
  const tokens = (desktop ? [token()] : [read(SKILL_TOKEN_KEY), read(SITE_TOKEN_KEY)]).filter(Boolean);
  if (!tokens.length) return 'GitHub 토큰이 없어요. 설정에서 writing-skill 을 읽을 수 있는 토큰을 넣거나 폴더를 골라 주세요.';
  let last = 0;
  for (const t of tokens) {
    try {
      const r = await tryToken(t);
      if (r.status === 200 && r.skill) {
        await kvSet(KV, r.skill);
        return r.skill;
      }
      last = r.status;
    } catch {
      last = 0;
    }
  }
  if (last === 404 || last === 403) return '지금 토큰으로는 writing-skill 저장소를 읽을 수 없어요. 그 저장소에 Contents 읽기 권한이 있는 토큰이 필요해요.';
  if (last === 401) return '토큰이 만료되었거나 잘못되었어요.';
  return 'GitHub에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
}

/** 폴더 고르기로 받은 파일들에서 스킬을 꺼냅니다. */
export async function loadSkillFromFiles(list: FileList): Promise<Skill | string> {
  const files: Record<string, string> = {};
  for (const f of Array.from(list)) {
    // webkitRelativePath 는 "writing-skill/voice/profile.md" 처럼 고른 폴더 이름부터 시작합니다.
    const rel = (f.webkitRelativePath || f.name).split('/').slice(1).join('/');
    if ((SKILL_FILES as readonly string[]).includes(rel)) files[rel] = await f.text();
  }
  if (!files['SKILL.md']) return '고른 폴더에서 SKILL.md 를 찾지 못했어요. writing-skill 폴더 자체를 골라 주세요.';
  const skill: Skill = { files, version: '폴더', loadedAt: Date.now(), from: 'folder' };
  await kvSet(KV, skill);
  return skill;
}

/** 퇴고에 넘길 지침. 모드에 맞는 파일만 골라 붙입니다. */
export function skillPrompt(skill: Skill, mode: Mode) {
  const pick = ['SKILL.md', 'voice/profile.md', `references/modes/${mode}.md`, 'references/banned-patterns.md', 'voice/revisions.md'];
  if (mode === 'tech-blog') pick.push('references/technical-writing.md');
  return pick
    .filter((p) => skill.files[p])
    .map((p) => `<file path="${p}">\n${skill.files[p]}\n</file>`)
    .join('\n\n');
}

/* ───────────────────────── 금지 표현 검사 ───────────────────────── */

export type Finding = { line: number; col: number; match: string; id: string; fix: string; level: 'error' | 'check' };

// 검사 코드는 스킬의 rules.mjs 와 함께 별도 작업자(Worker)에서 돌립니다. 작업자는 토큰이 든 localStorage 를 볼 수 없습니다.
const LINT = `
const blank = (s) => s.replace(/[^\\n]/g, " ");
const mask = (text) => text
  .replace(/^---\\n[\\s\\S]*?\\n---\\n/, blank)
  .replace(/\`\`\`[\\s\\S]*?\`\`\`/g, blank)
  .replace(/\`[^\`\\n]+\`/g, blank)
  .replace(/^\\s*\\|?(\\s*:?-{3,}:?\\s*\\|)+\\s*:?-*:?\\s*$/gm, blank)
  .replace(/^\\s*-{3,}\\s*$/gm, blank);
self.onmessage = (ev) => {
  const { id, text } = ev.data;
  const found = [];
  mask(text).split("\\n").forEach((line, i) => {
    for (const rule of rules) {
      rule.re.lastIndex = 0;
      for (const m of line.matchAll(rule.re)) found.push({ line: i + 1, col: m.index + 1, match: m[0], id: rule.id, fix: rule.fix, level: rule.level });
    }
  });
  self.postMessage({ id, found });
};
`;

let worker: Worker | undefined;
let workerVersion = '';
let seq = 0;
const waiting = new Map<number, (f: Finding[]) => void>();

export function lint(skill: Skill, text: string): Promise<Finding[]> {
  const rules = skill.files['scripts/rules.mjs'];
  if (!rules) return Promise.resolve([]);
  if (!worker || workerVersion !== skill.version + skill.loadedAt) {
    worker?.terminate();
    const url = URL.createObjectURL(new Blob([rules, '\n', LINT], { type: 'text/javascript' }));
    worker = new Worker(url, { type: 'module' });
    workerVersion = skill.version + skill.loadedAt;
    worker.onmessage = (ev: MessageEvent<{ id: number; found: Finding[] }>) => {
      waiting.get(ev.data.id)?.(ev.data.found);
      waiting.delete(ev.data.id);
    };
    worker.onerror = () => {
      waiting.forEach((done) => done([]));
      waiting.clear();
    };
  }
  const id = ++seq;
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    worker!.postMessage({ id, text });
    setTimeout(() => {
      if (waiting.delete(id)) resolve([]);
    }, 4000);
  });
}
