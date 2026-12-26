/**
 * 문단이나 고른 부분만 Claude 에게 보내 퇴고 제안을 받습니다.
 * 글 전체가 아니라 고칠 곳과 그 앞뒤 문단만 보내고, 라이팅 스킬 지침은 캐시해 두 번째부터는 싸게 읽힙니다.
 * API 키는 이 브라우저에만 있고, 요금은 키 주인의 API 계정으로 나갑니다.
 */
import { desktop, askAI } from '@/lib/desktop';
import { aiName } from './ai';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod/v4';
import { extractJson } from '@/lib/visuals';
import { MODE_LABEL, skillPrompt, type Finding, type Mode, type Skill } from './skill';

export const API_KEY = 'blog-writer:anthropic-key';
export const MODEL_KEY = 'blog-writer:model';

export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (기본)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (빠르고 싸게)' },
  { id: 'claude-fable-5-2', label: 'Claude Fable 5.2 (가장 꼼꼼하게, 비쌈)' },
] as const;

export function readSetting(key: string) {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

const Edits = z.object({
  edits: z
    .array(
      z.object({
        original: z.string().describe('TARGET 안에 글자 그대로 있는 고칠 부분. 문장 하나나 구절 하나만큼만'),
        replacement: z.string().describe('바꿀 글. 마크다운 표시(** == (( [](), 백틱)는 그대로 둔다'),
        reason: z.string().describe('왜 고쳤는지 한 줄. 지침의 어느 기준인지'),
      }),
    )
    .describe('앞에서부터 차례대로. 서로 겹치지 않게'),
  note: z.string().optional().describe('고치지 않고 글쓴이에게 제안만 할 것이 있으면 한두 문장'),
});

export type Edit = z.infer<typeof Edits>['edits'][number];

const RULES = `너는 블로그 글쓰기 편집기 안에서 일하는 퇴고 담당이다. 아래 <skill> 의 지침을 그대로 따른다.

이 편집기에서 지킬 것:
- 고칠 수 있는 것은 <target> 안의 글뿐이다. <before>, <after> 는 흐름을 읽기 위한 앞뒤 문맥이고 고치지 않는다.
- <keep> 에 있는 문장은 글쓴이가 직접 고쳤거나 그대로 두기로 한 문장이다. 그 문장은 한 글자도 바꾸지 않는다. 문제가 있어 보이면 note 에 제안만 한다.
- 다듬기다. 걸린 곳과 어색한 곳만 고치고 문장을 통째로 새로 쓰지 않는다. 고칠 것이 없으면 edits 를 비워 둔다.
- 사실, 숫자, 고유명사, 큰따옴표 안 직접 인용, 코드, 링크 주소는 바꾸지 않는다.
- 마크다운 표시(**굵게**, ==밑줄==, ((동그라미)), {{색연필}}, [링크](주소), \`코드\`, 줄 앞의 - > #)는 그대로 둔다.
- original 은 <target> 안에 글자 그대로 한 번만 나오는 부분이어야 한다. 가장 작은 단위(구절이나 문장 하나)로 자른다.
- reason 은 한국어 한 줄로, 어떤 기준 때문인지 쓴다. 가운뎃점(·)과 긴 줄표(—)는 쓰지 않는다.
- <lint> 에 금지 표현 검사 결과가 있으면 error 는 고치고, check 는 문맥을 보고 판단한다.`;

export type ReviseInput = {
  skill: Skill;
  mode: Mode;
  target: string;
  before: string;
  after: string;
  keep: string[];
  findings: Finding[];
  ask?: string;
  signal?: AbortSignal;
};

export class ReviseError extends Error {}

/** SDK 오류를 사람이 읽을 문장으로 바꿔 다시 던집니다. what 은 '퇴고', '그림 그리기' 처럼 하던 일 */
export function explainApiError(e: unknown, what: string): never {
  if (e instanceof Anthropic.AuthenticationError) throw new ReviseError('API 키가 맞지 않아요. 설정에서 키를 다시 확인해 주세요.');
  if (e instanceof Anthropic.PermissionDeniedError) throw new ReviseError('이 API 키로는 고른 모델을 쓸 수 없어요. 설정에서 다른 모델을 골라 보세요.');
  if (e instanceof Anthropic.RateLimitError) throw new ReviseError('요청이 많아 잠시 막혔어요. 조금 뒤 다시 눌러 주세요.');
  if (e instanceof Anthropic.APIUserAbortError) throw new ReviseError(`${what}를 멈췄어요.`);
  if (e instanceof Anthropic.APIConnectionError) throw new ReviseError('Claude API 에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
  if (e instanceof Anthropic.APIError && e.status === 402) throw new ReviseError('API 계정의 크레딧이 부족해요.');
  if (e instanceof Anthropic.APIError) throw new ReviseError(`Claude API 가 요청을 받지 않았어요. (${e.status})`);
  throw e;
}

/** 퇴고 요청의 지침(system)과 본문(user). API 로 보낼 때와 작업대에서 복사할 때 같은 글을 씁니다. */
export function buildRevise(input: Omit<ReviseInput, 'signal'>) {
  const lintText = input.findings.length
    ? input.findings.map((f) => `[${f.level} ${f.id}] "${f.match}" → ${f.fix}`).join('\n')
    : '걸린 것 없음';
  const user = [
    `모드: ${input.mode} (${MODE_LABEL[input.mode]})`,
    input.ask ? `글쓴이의 부탁: ${input.ask}` : '',
    `<before>\n${input.before || '(없음)'}\n</before>`,
    `<target>\n${input.target}\n</target>`,
    `<after>\n${input.after || '(없음)'}\n</after>`,
    `<keep>\n${input.keep.length ? input.keep.join('\n') : '(없음)'}\n</keep>`,
    `<lint>\n${lintText}\n</lint>`,
  ]
    .filter(Boolean)
    .join('\n\n');
  return { system: `${RULES}\n\n<skill>\n${skillPrompt(input.skill, input.mode)}\n</skill>`, user };
}

const REPLY_SHAPE = `답은 아래 모양의 JSON 하나만 냅니다. 설명이나 인사는 붙이지 않습니다.
{
  "edits": [
    { "original": "<target> 안에 글자 그대로 있는 고칠 부분", "replacement": "바꿀 글", "reason": "왜 고쳤는지 한 줄" }
  ],
  "note": "고치지 않고 제안만 할 것이 있으면 한두 문장 (없으면 이 줄을 뺀다)"
}
고칠 곳이 없으면 "edits": [] 로 냅니다.`;

/** 작업대에 보여 줄 퇴고 요청문 한 덩어리. Claude 앱이나 브라우저 확장에 그대로 붙여 넣습니다. */
export function reviseRequestText(input: Omit<ReviseInput, 'signal'>) {
  const p = buildRevise(input);
  return `<지침>\n${p.system}\n</지침>\n\n${p.user}\n\n${REPLY_SHAPE}`;
}

/** 원문에 그대로 있고, 지키기로 한 문장을 건드리지 않는 제안만 남깁니다. */
function keepValid(edits: Edit[], input: Pick<ReviseInput, 'target' | 'keep'>) {
  const keep = input.keep.filter((k) => k.trim());
  return edits.filter(
    (e) =>
      e.original &&
      e.original !== e.replacement &&
      input.target.includes(e.original) &&
      !keep.some((k) => k.includes(e.original) || e.original.includes(k)),
  );
}

/** 작업대에 붙여 넣은 답을 읽습니다. 읽지 못하면 ReviseError 를 던집니다. */
export function parseReviseReply(text: string, input: Pick<ReviseInput, 'target' | 'keep'>) {
  const raw = extractJson(text);
  if (!raw) throw new ReviseError('답에서 JSON 을 찾지 못했어요. 요청문 끝의 모양대로 JSON 하나만 붙여 넣어 주세요.');
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new ReviseError('답의 JSON 이 중간에 잘린 것 같아요. 답 전체를 다시 복사해 붙여 넣어 주세요.');
  }
  const r = Edits.safeParse(json);
  if (!r.success) throw new ReviseError('답의 모양이 달라요. edits 안에 original, replacement, reason 이 모두 있어야 해요.');
  const edits = keepValid(r.data.edits, input);
  return { edits, note: r.data.note, dropped: r.data.edits.length - edits.length };
}

export async function revise(input: ReviseInput) {
  if (desktop) {
    const answer = await askAI(reviseRequestText(input), input.signal);
    return { ...parseReviseReply(answer, input), model: aiName(), usage: undefined };
  }
  const apiKey = readSetting(API_KEY);
  if (!apiKey) throw new ReviseError('퇴고하려면 설정에서 Anthropic API 키를 넣어 주세요.');
  const model = readSetting(MODEL_KEY) || MODELS[0].id;
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
  const prompt = buildRevise(input);

  let message;
  try {
    message = await client.beta.messages.parse(
      {
        model,
        max_tokens: 8000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: betaZodOutputFormat(Edits) },
        system: [{ type: 'text', text: prompt.system, cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: prompt.user }],
      },
      { signal: input.signal },
    );
  } catch (e) {
    explainApiError(e, '퇴고');
  }
  if (message.stop_reason === 'refusal') throw new ReviseError('Claude 가 이 부분은 퇴고하지 않겠다고 했어요.');
  const parsed = message.parsed_output;
  if (!parsed) throw new ReviseError('퇴고 결과를 읽지 못했어요. 다시 눌러 주세요.');
  return { edits: keepValid(parsed.edits, input), note: parsed.note, usage: message.usage, model: message.model };
}
