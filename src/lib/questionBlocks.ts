/**
 * 공부 노트의 궁금한 점과 그 답을 한 묶음으로 잇습니다. 원문은 그대로 두고, 화면에 그릴 때만 묶습니다.
 * - 질문: `> [!question]` 의 첫 문단. 같은 상자에 답까지 적어 둔 옛 노트는 물음표로 끝나는 문단까지만 질문으로 봅니다.
 * - 풀이: 다음 제목이나 다음 질문이 나오기 전까지의 글
 * - 정리: 풀이 안에서 **정리하면** 으로 시작하는 문단부터 끝까지(**내 정리** 와 **결론** 도 알아봅니다). 없으면 풀이를 닫는 핵심이나 정리하면 콜아웃
 * 답이 아직 없거나 질문 안에 접는 칸이나 제목까지 든 것은 묶지 않고 콜아웃 그대로 둡니다.
 */
import type { Token, Tokens } from 'marked';
import { readCallout, type CalloutKind, type Fold } from './writingBoxes';

type Box = { kind: CalloutKind; label: string | null; color: Fold['color'] };
export type QuestionBlock = { type: 'qa'; raw: string; attrs: Box; question: Token[]; answer: Token[]; end: Token[] };

const ASKS = /[?？]["'”’)\]=*\s]*$/;
const isEnd = (t: Token) => t.type === 'paragraph' && /^\*\*(?:정리하면|내 정리|결론)\*\*/.test(t.raw);
/** 굵은 글씨만 있는 문단. 작은 제목처럼 쓰므로 답이 끝난 뒤에 나오면 새 이야기로 봅니다. */
const isSmallTitle = (t: Token) => t.type === 'paragraph' && /^\*\*(?:(?!\*\*)[^\n])+\*\*$/.test(t.raw.trim());

const questionOf = (t: Token) => {
  const callout = t.type === 'blockquote' ? readCallout(t.tokens ?? []) : undefined;
  return callout?.attrs.kind === 'question' ? callout : undefined;
};
const stops = (t: Token) => t.type === 'heading' || t.type === 'hr' || t.type === 'accordion' || !!questionOf(t) || (t.type === 'html' && /^<!-- ?\//.test(t.raw.trim()));

export function groupQuestions(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === 'accordion') token.tokens = groupQuestions(token.tokens ?? []);
    const callout = questionOf(token);
    if (!callout) {
      out.push(token);
      continue;
    }
    const blocks = callout.blocks.filter((b) => b.type !== 'space');
    if (blocks[0]?.type !== 'paragraph') {
      out.push(token);
      continue;
    }
    const asks = (b: Token) => b.type === 'paragraph' && ASKS.test(b.raw.trim());
    let cut = blocks.findIndex((b) => !asks(b));
    if (cut <= 0) cut = blocks.length;
    const written = blocks.slice(cut);

    let to = i + 1;
    const first = tokens.slice(to).find((t) => t.type !== 'space');
    const titled = !written.length && !!first && isSmallTitle(first);
    let filled = written.length > 0;
    for (; to < tokens.length && !stops(tokens[to]); to++) {
      if (filled && !titled && isSmallTitle(tokens[to])) break;
      filled ||= tokens[to].type !== 'space';
    }
    const rest = [...written, ...tokens.slice(i + 1, to)];
    if (!rest.some((t) => t.type !== 'space')) {
      out.push(token);
      continue;
    }
    let at = rest.findIndex(isEnd);
    if (at < 0) {
      const last = rest.findLastIndex((t) => t.type !== 'space');
      const closing = rest[last].type === 'blockquote' ? readCallout((rest[last] as Tokens.Blockquote).tokens)?.attrs.kind : undefined;
      if (last > 0 && (closing === 'conclusion' || closing === 'tip')) at = last;
    }
    out.push({
      type: 'qa',
      raw: '',
      attrs: callout.attrs,
      question: blocks.slice(0, cut),
      answer: at < 0 ? rest : rest.slice(0, at),
      end: at < 0 ? [] : rest.slice(at),
    } satisfies QuestionBlock as unknown as Token);
    i = to - 1;
  }
  return out;
}

/** 사례의 질문 하나와 답. label 은 묶음의 첫 질문에만 붙는 이름표입니다. */
export type Ask = { type: 'ask'; raw: string; label?: string; title: Tokens.Heading; answer: Token[] };

/**
 * 프로젝트 사례에서 묶음 제목(### 선택한 이유) 아래의 질문(#### 왜 ...?)들을 한 상자(askGroup)로 잇습니다.
 * 생김새는 공부 노트의 질문과 같고, 이름표에는 "궁금한 점" 대신 묶음의 이름을 씁니다.
 */
export function groupAsks(tokens: Token[]): Token[] {
  const depth = (t: Token | undefined) => (t?.type === 'heading' ? (t as Tokens.Heading).depth : 0);
  const asks = (t: Token | undefined) => depth(t) === 4 && (t as Tokens.Heading).text.trim().endsWith('?');
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    let at = i + 1;
    while (tokens[at]?.type === 'space') at++;
    if (depth(tokens[i]) !== 3 || !asks(tokens[at])) {
      out.push(tokens[i]);
      continue;
    }
    const label = (tokens[i] as Tokens.Heading).text;
    const items: Ask[] = [];
    while (asks(tokens[at])) {
      const title = tokens[at++] as Tokens.Heading;
      const from = at;
      while (at < tokens.length && (depth(tokens[at]) === 0 || depth(tokens[at]) > 4)) at++;
      items.push({ type: 'ask', raw: '', label: items.length ? undefined : label, title, answer: tokens.slice(from, at) });
    }
    out.push({ type: 'askGroup', raw: '', label, tokens: items as unknown as Token[] } as Tokens.Generic);
    i = at - 1;
  }
  return out;
}
