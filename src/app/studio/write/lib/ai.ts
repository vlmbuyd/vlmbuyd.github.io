/**
 * 앱이 글을 맡길 AI. 채팅, 퇴고, 그림, 노트 정리가 모두 여기서 고른 AI 하나를 씁니다.
 * 계정은 이 Mac에 로그인해 둔 프로그램을 빌리고, 키는 메인 프로세스가 키체인에 두어 화면은 모릅니다.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { currentAI, setAI, type AIId, type AIState } from '@/lib/desktop';

export type AI = {
  id: AIId;
  name: string;
  /** 무엇으로 연결하는지 */
  by: string;
  /** 계정: 설치와 로그인 명령. 키: 키를 만드는 곳 */
  install?: string;
  login?: string;
  keys?: string;
};
export const AIS: AI[] = [
  { id: 'claude', name: 'Claude', by: '이 Mac에 로그인한 Claude Code 계정', install: 'curl -fsSL https://claude.ai/install.sh | bash', login: 'claude auth login' },
  { id: 'codex', name: 'Codex', by: 'ChatGPT 계정으로 로그인한 Codex', install: 'brew install --cask codex', login: 'codex login' },
  { id: 'grok', name: 'Grok', by: 'Grok 계정으로 로그인한 Grok 터미널 앱', install: 'curl -fsSL https://x.ai/cli/install.sh | bash', login: 'grok login' },
  { id: 'gemini', name: 'Gemini', by: 'Google AI Studio의 API 키', keys: 'https://aistudio.google.com/apikey' },
  { id: 'muse', name: 'Muse Spark', by: 'Meta의 API 키. 미국 밖에서는 아직 만들지 못할 수 있어요', keys: 'https://dev.meta.ai' },
  { id: 'custom', name: '다른 AI', by: '주소로 연결. OpenAI와 같은 방식이면 돼요' },
];
export const aiOf = (id: AIId) => AIS.find((x) => x.id === id)!;

/** 받침에 맞춰 조사를 붙입니다. 받침이 있는 이름은 Grok 뿐입니다. */
export const josa = (name: string, [withLast, without]: [string, string]) => name + (name.endsWith('Grok') ? withLast : without);

const watchers = new Set<() => void>();
const watch = (run: () => void) => (watchers.add(run), () => void watchers.delete(run));
export const useAI = () => useSyncExternalStore(watch, () => currentAI().id, () => 'claude' as const);
export const useModel = () => useSyncExternalStore(watch, () => currentAI().model, () => '');
export function chooseAI(id: AIId, model?: string) {
  setAI(id, model);
  watchers.forEach((run) => run());
}
/** 문장 속에서 부르는 이름 */
export const nameOfAI = (id: AIId) => (id === 'custom' ? '연결한 AI' : aiOf(id).name);
export const aiName = () => nameOfAI(currentAI().id);
export const useAIName = () => nameOfAI(useAI());

/** 이어져 있는지. 터미널에서 로그인하고 돌아오면 다시 봅니다. */
export function useAIState(id: AIId): [AIState | undefined, () => void] {
  const [found, setFound] = useState<{ id: AIId; state: AIState }>();
  const [again, look] = useState(0);
  useEffect(() => {
    let on = true;
    const see = () => void window.studio.ai.state(id).then((state) => on && setFound({ id, state })).catch(() => {});
    see();
    let last = Date.now();
    const back = () => {
      if (Date.now() - last < 5_000) return;
      last = Date.now();
      see();
    };
    window.addEventListener('focus', back);
    window.addEventListener('desktop:ai-changed', see);
    return () => {
      on = false;
      window.removeEventListener('focus', back);
      window.removeEventListener('desktop:ai-changed', see);
    };
  }, [id, again]);
  return [found?.id === id ? found.state : undefined, () => look((v) => v + 1)];
}
