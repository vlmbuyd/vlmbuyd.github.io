/**
 * 썸네일 낙서와 본문 그림을 Claude 에게 그려 달라고 합니다. (src/lib/visuals 의 지침과 검사를 그대로 씁니다)
 * 퇴고와 같은 API 키를 쓰고, 검사에서 걸리면 걸린 점을 알려 주며 두 번까지 다시 부탁합니다.
 * 요금은 키 주인의 API 계정으로 나갑니다.
 */
import { desktop, askAI } from '@/lib/desktop';
import { aiName } from './ai';
import Anthropic from '@anthropic-ai/sdk';
import {
  extractJson,
  fixPrompt,
  hasErrors,
  parseDoodleReply,
  parseSketchReply,
  sketchPrompt,
  thumbnailPrompt,
  type DoodleCheck,
  type Issue,
  type PostForPrompt,
  type Prompt,
  type SketchCheck,
  type SketchRequest,
} from '@/lib/visuals';
import { DOODLES, MOTIF_NAMES } from '@/lib/doodles';
import { API_KEY, MODEL_KEY, MODELS, ReviseError, explainApiError, readSetting } from './revise';

/** 처음 한 번 + 고쳐 달라는 부탁 두 번 */
const MAX_TRIES = 3;

type Parsed = { issues: Issue[] };

export type VisualRun<T extends Parsed> = T & { tries: number; model: string };

/** 지침과 부탁을 보내고, 답을 parse 로 검사해 걸리면 고쳐 달라고 다시 부탁합니다. 컨셉 맵(mapAI.ts)도 이 길로 부탁합니다. */
export async function ask<T extends Parsed>(
  prompt: Prompt,
  parse: (text: string) => T,
  opts: { signal?: AbortSignal; onTry?: (n: number) => void; fix?: (previous: string, issues: Issue[]) => string; what?: string },
): Promise<VisualRun<T>> {
  const what = opts.what ?? '그림';
  if (desktop) {
    const request = requestText(prompt);
    let next = request;
    for (let n = 1; ; n++) {
      opts.onTry?.(n);
      const answer = await askAI(next, opts.signal);
      const result = parse(answer);
      if (!hasErrors(result.issues) || n === MAX_TRIES) return { ...result, tries: n, model: aiName() };
      next = `${request}\n\n${opts.fix ? opts.fix(answer, result.issues) : fixPrompt(extractJson(answer) ?? answer, result.issues)}`;
    }
  }
  const apiKey = readSetting(API_KEY);
  if (!apiKey) throw new ReviseError(what === '그림' ? '그림을 그리려면 설정에서 Anthropic API 키를 넣어 주세요.' : `${what}을 만들려면 설정에서 Anthropic API 키를 넣어 주세요.`);
  const model = readSetting(MODEL_KEY) || MODELS[0].id;
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });

  // 대화는 뒤에 덧붙이기만 합니다. 앞의 답(생각 블록 포함)을 그대로 돌려줘야 캐시와 생각이 이어집니다.
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: prompt.user }];
  let last: T | null = null;
  for (let n = 1; n <= MAX_TRIES; n++) {
    opts.onTry?.(n);
    let message: Anthropic.Beta.BetaMessage;
    try {
      message = await client.beta.messages
        .stream(
          {
            model,
            max_tokens: 16000,
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            output_config: { effort: 'medium' },
            system: [{ type: 'text', text: prompt.system, cache_control: { type: 'ephemeral' } }],
            messages,
          },
          { signal: opts.signal },
        )
        .finalMessage();
    } catch (e) {
      explainApiError(e, what === '그림' ? '그림 그리기' : `${what} 만들기`);
    }
    if (message.stop_reason === 'refusal') throw new ReviseError(what === '그림' ? 'Claude 가 이 그림은 그리지 않겠다고 했어요.' : `Claude 가 이 ${what}은 만들지 않겠다고 했어요.`);
    const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n');
    last = parse(text);
    if (!hasErrors(last.issues)) return { ...last, tries: n, model: message.model };
    if (n === MAX_TRIES) break;
    messages.push({ role: 'assistant', content: message.content as Anthropic.Beta.BetaContentBlockParam[] });
    messages.push({ role: 'user', content: opts.fix ? opts.fix(text, last.issues) : fixPrompt(extractJson(text) ?? text, last.issues) });
  }
  return { ...(last as T), tries: MAX_TRIES, model };
}

export type ThumbnailAsk = Omit<PostForPrompt, 'usedMotifs'> & { hint?: string };

export function drawThumbnail(post: ThumbnailAsk, opts: { signal?: AbortSignal; onTry?: (n: number) => void } = {}) {
  const prompt = thumbnailPrompt({ ...post, usedMotifs: MOTIF_NAMES });
  if (post.hint) prompt.user += `\n\n글쓴이의 부탁: ${post.hint}`;
  return ask<DoodleCheck>(prompt, (t) => parseDoodleReply(t, { existing: MOTIF_NAMES, library: DOODLES }), opts);
}

export function drawSketch(req: SketchRequest, opts: { signal?: AbortSignal; onTry?: (n: number) => void } = {}) {
  return ask<SketchCheck>(sketchPrompt(req), parseSketchReply, opts);
}

/* ───────────── 키 없이: 작업대에서 복사하고 붙여 넣기 ───────────── */

/** 지침과 부탁을 한 덩어리로. Claude 앱이나 브라우저 확장에 그대로 붙여 넣습니다. */
export function requestText(p: Prompt) {
  return `<지침>\n${p.system}\n</지침>\n\n${p.user}\n\n답은 JSON 하나만 냅니다. 설명이나 인사는 붙이지 않습니다.`;
}

export function thumbnailRequest(post: ThumbnailAsk) {
  const prompt = thumbnailPrompt({ ...post, usedMotifs: MOTIF_NAMES });
  if (post.hint) prompt.user += `\n\n글쓴이의 부탁: ${post.hint}`;
  return requestText(prompt);
}

export function sketchRequest(req: SketchRequest) {
  return requestText(sketchPrompt(req));
}

export function checkThumbnailReply(text: string) {
  return parseDoodleReply(text, { existing: MOTIF_NAMES, library: DOODLES });
}

export const checkSketchReply = parseSketchReply;

/** 검사에서 걸렸을 때 다시 붙여 넣을 고쳐 달라는 글 */
export function fixRequest(text: string, issues: Issue[]) {
  return fixPrompt(extractJson(text) ?? text, issues);
}
