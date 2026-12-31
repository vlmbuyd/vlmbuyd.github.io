/** 일반 웹 빌드에는 앱 전용 기능을 켜지 않는다. */
export const desktop = process.env.NEXT_PUBLIC_DESKTOP === '1';

export type SiteState = { url: string; title: string; loading: boolean; back: boolean; forward: boolean; failed?: boolean };
export type SiteAction = 'back' | 'forward' | 'reload' | 'browser' | 'focus';
/** 채팅이 참고하려고 읽은 블로그 화면. 일기를 쓰고 있으면 그 글도 함께 옵니다. */
export type SitePage = { path: string; title: string; text: string; picked: string; diary: { title: string; body: string; date: string } | null };
export type AITrouble = 'install' | 'login' | 'key' | 'model' | 'old' | 'limit' | 'timeout' | 'busy' | 'network' | 'stop' | 'other';
export type AIId = 'claude' | 'codex' | 'grok' | 'gemini' | 'muse' | 'custom';
/** 단추 하나로 6log를 등록해 주는 프로그램 */
export type MCPProgram = 'desktop' | 'codex' | 'claude';
export type AIModel = { value: string; label: string };
export type AIState = { ok: boolean; code?: 'install' | 'login' | 'key' | 'store'; url?: string };
/** AI에게 함께 보여 줄 그림. id 는 부탁하는 글에서 부르는 이름입니다. */
export type Picture = { id: string; type: string; bytes: Uint8Array };
/** [왼쪽, 위, 오른쪽, 아래] 그림의 왼쪽 위에서 잰 0~1 */
export type Box = [number, number, number, number];
export type SeenLine = { box: Box; words: { text: string; box: Box }[] };
export type Release = { version: string; url: string };

declare global {
  interface Window {
    studio: {
      ai: {
        state(ai: AIId): Promise<AIState>;
        /** first 는 처음 쓸 만한 모델 */
        models(ai: AIId): Promise<{ models: AIModel[]; first: string }>;
        /** 키를 확인하고 키체인에 넣습니다. null 이면 지웁니다. */
        key(ai: AIId, value: string | null, url?: string): Promise<{ error: string } | { models: AIModel[]; first: string }>;
      };
      /** 다른 AI 프로그램이 MCP 로 6log에 이어지는 방법과, 그 프로그램이 남긴 새 초안 */
      mcp: {
        setup(): Promise<Record<'claude' | 'codex' | 'grok' | 'json', string>>;
        /** 이 Mac에서 찾은 프로그램과, 6log가 등록되어 있는지 */
        state(): Promise<Record<MCPProgram, { found: boolean; linked: boolean }>>;
        connect(id: MCPProgram): Promise<{ error?: string }>;
        /** 다른 AI가 MCP로 부탁한 일. run 이 돌려준 것이 답으로 갑니다. */
        onCall(run: (call: { id: string; tool: string; args: Record<string, unknown>; client: string }) => Promise<unknown>): () => void;
        received(): Promise<{ name: string; id: string; title: string; body: string }[]>;
        taken(name: string): Promise<void>;
      };
      ask(id: string, text: string, ai: AIId, model: string, pictures?: Picture[]): Promise<{ error: string; code?: AITrouble } | { text: string }>;
      /** 그림(png) 속 글자와 그 자리를 이 Mac에서 읽습니다. 읽지 못하면 null */
      look(bytes: Uint8Array): Promise<SeenLine[] | null>;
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
const AI_IDS: AIId[] = ['claude', 'codex', 'grok', 'gemini', 'muse', 'custom'];

const AI = 'desktop:ai';
const modelKey = (ai: AIId) => `desktop:${ai}-model`;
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

/** 지금 글을 맡기는 AI와 모델. 모델은 AI마다 따로 기억합니다. */
export function currentAI(): { id: AIId; model: string } {
  const id = AI_IDS.find((x) => x === read(AI)) ?? 'claude';
  const model = read(modelKey(id)) ?? '';
  return { id, model: id === 'claude' && !CLAUDE_MODELS.some((m) => m.value === model) ? 'sonnet' : model };
}
export function setAI(id: AIId, model?: string) {
  write(AI, id);
  if (model !== undefined) write(modelKey(id), model);
}

/** 이미 올라간 글을 고쳤을 때 확인 창 없이 바로 올릴지. 새 글은 늘 확인 창을 거칩니다. */
export const quickUpdate = () => read(QUICK) !== '1';
export const setQuickUpdate = (on: boolean) => write(QUICK, on ? '0' : '1');

/** 그림을 받지 못하는 AI. 이 Mac에서 읽은 글자와 그 자리만 보냅니다. */
export const canSee = (ai: AIId) => ai !== 'grok';

export class AIError extends Error {
  readonly code: AITrouble;
  constructor(message: string, code: AITrouble) {
    super(message);
    this.code = code;
  }
}

/** onText 를 주면 답이 오는 동안 지금까지 온 글을 받습니다. */
export async function askAI(text: string, signal?: AbortSignal, onText?: (text: string) => void, pictures: Picture[] = []) {
  signal?.throwIfAborted();
  const id = crypto.randomUUID();
  const { id: ai, model } = currentAI();
  const cancel = () => window.studio.cancel(id);
  signal?.addEventListener('abort', cancel, { once: true });
  const quiet = onText && window.studio.onPart((from, part) => from === id && !signal?.aborted && onText(part));
  try {
    const answer = await window.studio.ask(id, text, ai, model, pictures);
    signal?.throwIfAborted();
    if ('error' in answer) throw new AIError(answer.error, answer.code ?? 'other');
    return answer.text;
  } finally {
    quiet?.();
    signal?.removeEventListener('abort', cancel);
  }
}
