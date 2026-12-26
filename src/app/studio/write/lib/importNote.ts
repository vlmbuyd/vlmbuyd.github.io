/**
 * AI 와 나눈 공부 대화를 노트 초안으로 바꿉니다.
 *
 * 1. 붙여 넣은 글이 이미 노트 형식(--- 머리말로 시작)이면 그대로 초안이 됩니다. 사이드패널 AI 가 공부 짝 지침대로 뽑아 준 경우입니다.
 * 2. 대화를 통째로 붙여 넣었으면, 이 편집기의 Anthropic 키로 Claude 에게 같은 지침을 주고 노트로 바꿔 달라고 합니다.
 *
 * 지침은 http-study 저장소의 공부 짝 스킬에 있고(https://vlmbuyd.github.io/http-study/study/guide.md), 편집기가 읽어 와 넘겨줍니다.
 */
import { desktop, askAI } from '@/lib/desktop';
import { aiName, josa } from './ai';
import Anthropic from '@anthropic-ai/sdk';
import { API_KEY, MODEL_KEY, MODELS, ReviseError, explainApiError, readSetting } from './revise';
import { splitPost } from './frontmatter';

/** 사람이 아직 채우지 않은 내 정리 자리. 남아 있으면 발행을 막습니다. */
export const PLACEHOLDER = '(여기에 내 말로';

/**
 * 붙여 넣은 글에서 노트만 꺼냅니다. 코드 블록으로 감싸 왔거나 앞뒤에 인사말이 붙어 있어도 됩니다.
 * 노트 형식이 아니면 null 을 돌려줍니다.
 */
export function extractNote(pasted: string): { frontMatter: string; body: string } | null {
  let text = pasted.replace(/\r\n/g, '\n').trim();
  // ````markdown ... ```` 로 감싼 것을 벗깁니다. 안쪽 코드 블록과 헷갈리지 않도록 여는 울타리와 똑같은 마지막 줄까지를 노트로 봅니다.
  const open = /^(`{3,}|~{3,})(?:markdown|md)?[ \t]*\n(?=---\n)/m.exec(text);
  if (open) {
    const rest = text.slice(open.index + open[0].length);
    const lines = rest.split('\n');
    let end = lines.length;
    for (let i = lines.length - 1; i >= 0; i--) {
      if (lines[i].trim() === open[1]) {
        end = i;
        break;
      }
    }
    text = lines.slice(0, end).join('\n').trim();
  }
  const start = text.search(/^---\n(?:[^\n]*\n)*?title:/m);
  if (start < 0) return null;
  const { frontMatter, body } = splitPost(text.slice(start));
  if (!frontMatter || !/^title:/m.test(frontMatter)) return null;
  // 편집기가 채우는 칸과 velog 전용 칸은 걷어 냅니다.
  const fm = frontMatter
    .split('\n')
    .filter((l) => !/^(date|updated|source|draft):/.test(l))
    .join('\n');
  return { frontMatter: fm, body: body.replace(/\s+$/, '') + '\n' };
}

/** 대화를 Claude 에게 보내 노트로 바꿉니다. 요금은 키 주인의 API 계정으로 나갑니다. */
export async function noteFromConversation(conversation: string, prompt: string, signal?: AbortSignal) {
  if (desktop) {
    const reply = await askAI(`<guide>${prompt}</guide>\n<conversation>${conversation}</conversation>\n이미 끝난 대화입니다. 지침의 '4. 노트로 정리'에 따라 노트 전체만 마크다운 코드 블록 하나로 보내 주세요.`, signal);
    const result = extractNote(reply);
    if (!result) throw new ReviseError('노트 형식을 확인하지 못했어요. 다시 요청해 주세요.');
    return result;
  }
  const apiKey = readSetting(API_KEY);
  if (!apiKey) throw new ReviseError('대화를 바로 정리하려면 처음 설정에서 Anthropic API 키를 넣어 주세요.');
  const model = readSetting(MODEL_KEY) || MODELS[0].id;
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
  let text = '';
  try {
    const message = await client.messages
      .stream(
        {
          model,
          max_tokens: 16000,
          system: [{ type: 'text', text: '너는 공부 대화를 블로그 공부 노트로 정리하는 사람이다. 사용자가 준 지침의 형식만 지킨다.', cache_control: { type: 'ephemeral' } }],
          messages: [{ role: 'user', content: `<guide>\n${prompt}\n</guide>\n\n<conversation>\n${conversation}\n</conversation>\n\n위 대화는 이미 끝났다. 지침의 '4. 노트로 정리' 만 지금 해서, 노트 전체를 코드 블록 하나로 보내라.` }],
        },
        { signal },
      )
      .finalMessage();
    text = message.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
  } catch (e) {
    explainApiError(e, '노트 정리');
  }
  const note = extractNote(text);
  if (!note) throw new ReviseError(josa(aiName(), ['이', '가']) + ' 노트 형식으로 답하지 않았어요. 한 번 더 눌러 보세요.');
  return note;
}
