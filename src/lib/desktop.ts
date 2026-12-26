/** 일반 웹 빌드에는 앱 전용 기능을 켜지 않는다. */
export const desktop = process.env.NEXT_PUBLIC_DESKTOP === '1';

export type SiteState = { url: string; title: string; loading: boolean; back: boolean; forward: boolean; failed?: boolean };
export type SiteAction = 'back' | 'forward' | 'reload' | 'browser';
/** 채팅이 참고하려고 읽은 블로그 화면. 일기를 쓰고 있으면 그 글도 함께 옵니다. */
export type SitePage = { path: string; title: string; text: string; picked: string; diary: { title: string; body: string; date: string } | null };
export type ClaudeTrouble = 'install' | 'login' | 'limit' | 'timeout' | 'busy' | 'network' | 'stop' | 'other';
export type Release = { version: string; url: string };

declare global {
  interface Window {
    studio: {
      status(): Promise<string>;
      ask(id: string, text: string, model?: string): Promise<{ error: string; code?: ClaudeTrouble } | { text: string }>;
      /** 답이 오는 동안 지금까지 온 글 */
      onPart(run: (id: string, text: string) => void): () => void;
      cancel(id: string): void;
      token(value?: string | null): Promise<boolean>;
      writing(): Promise<Record<string, string> | null>;
      onClose(save: () => Promise<boolean>): () => void;
      /** 앱 메뉴와 블로그 화면에서 온 부탁 (새 페이지, 설정, 편집기로 열기) */
      onCommand(run: (name: string, arg?: string) => void): () => void;
      /** 앱 안에 띄운 실제 블로그. 자리(bounds)를 비우면 숨깁니다. */
      site: {
        open(path: string): void;
        bounds(rect: { x: number; y: number; width: number; height: number } | null): void;
        go(action: SiteAction): void;
        /** 보던 화면을 사진으로 받습니다. */
        shot(rect: { x: number; y: number; width: number; height: number }): Promise<string>;
        read(): Promise<SitePage | null>;
        /** 쓰고 있는 일기의 제목과 본문을 바꾸고 전에 있던 글을 돌려줍니다. 본문이 expect 와 다르면 바꾸지 않습니다. */
        diary(patch: { title?: string; body?: string; expect?: string }): Promise<{ title: string; body: string } | { changed: true } | null>;
        onState(run: (state: SiteState) => void): () => void;
      };
      /** 쓰는 글의 마크다운 사본을 두는 폴더 */
      vault: {
        save(note: { id: string; title: string; text: string; images: string[] }): Promise<string[]>;
        image(name: string, bytes: Uint8Array): Promise<void>;
        remove(id: string): Promise<void>;
        open(): Promise<string>;
      };
      /** 붙여 넣은 주소의 제목, 설명, 미리보기 그림 */
      link(url: string, withImage: boolean): Promise<{ error: string } | { title: string; description: string; site: string; image?: { type: string; bytes: Uint8Array } }>;
      version(): Promise<string>;
      update(): Promise<Release | null>;
      /** 새 버전을 확인해 받고, 저장한 뒤 바꿔 끼워 다시 켭니다. */
      install(): Promise<{ latest: true } | { version: string } | { error: string }>;
      /** 받은 만큼(%). 저장하지 못해 멈췄으면 null */
      onInstall(run: (percent: number | null) => void): () => void;
    };
  }
}

/** Claude Code 가 받는 모델 별칭. 별칭은 늘 그 계열의 최신 모델을 가리킵니다. */
export const CLAUDE_MODELS = [
  { value: 'sonnet', label: 'Sonnet (기본, 빠르고 고르게)' },
  { value: 'opus', label: 'Opus (긴 글과 어려운 부탁)' },
  { value: 'haiku', label: 'Haiku (가장 빠르게)' },
  { value: 'fable', label: 'Fable (가장 꼼꼼하게)' },
] as const;
export type ClaudeModel = (typeof CLAUDE_MODELS)[number]['value'];

const MODEL = 'desktop:claude-model';
const QUICK = 'desktop:ask-before-update';

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function claudeModel(): ClaudeModel {
  const saved = read(MODEL);
  return CLAUDE_MODELS.find((m) => m.value === saved)?.value ?? 'sonnet';
}
export const setClaudeModel = (model: ClaudeModel) => write(MODEL, model);

/** 이미 올라간 글을 고쳤을 때 확인 창 없이 바로 올릴지. 새 글은 늘 확인 창을 거칩니다. */
export const quickUpdate = () => read(QUICK) !== '1';
export const setQuickUpdate = (on: boolean) => write(QUICK, on ? '0' : '1');

export class ClaudeError extends Error {
  constructor(message: string, readonly code: ClaudeTrouble) {
    super(message);
  }
}

/** onText 를 주면 답이 오는 동안 지금까지 온 글을 받습니다. */
export async function askClaude(text: string, signal?: AbortSignal, onText?: (text: string) => void) {
  signal?.throwIfAborted();
  const id = crypto.randomUUID();
  const cancel = () => window.studio.cancel(id);
  signal?.addEventListener('abort', cancel, { once: true });
  const quiet = onText && window.studio.onPart((from, part) => from === id && !signal?.aborted && onText(part));
  try {
    const answer = await window.studio.ask(id, text, claudeModel());
    signal?.throwIfAborted();
    if ('error' in answer) throw new ClaudeError(answer.error, answer.code ?? 'other');
    return answer.text;
  } finally {
    quiet?.();
    signal?.removeEventListener('abort', cancel);
  }
}
