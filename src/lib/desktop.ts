/** 일반 웹 빌드에는 앱 전용 기능을 켜지 않는다. */
export const desktop = process.env.NEXT_PUBLIC_DESKTOP === '1';

declare global {
  interface Window {
    studio: {
      status(): Promise<string>;
      ask(id: string, text: string): Promise<{ error: string } | { text: string }>;
      cancel(id: string): void;
      token(value?: string | null): Promise<boolean>;
      writing(): Promise<Record<string, string> | null>;
      onClose(save: () => Promise<boolean>): () => void;
    };
  }
}

export async function askClaude(text: string, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const id = crypto.randomUUID();
  const cancel = () => window.studio.cancel(id);
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const answer = await window.studio.ask(id, text);
    signal?.throwIfAborted();
    if ('error' in answer) throw new Error(answer.error);
    return answer.text;
  } finally {
    signal?.removeEventListener('abort', cancel);
  }
}
