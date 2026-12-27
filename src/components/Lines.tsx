import { Fragment } from 'react';

/** 직접 나눈 줄을 텍스트로 표시합니다. 사용자가 입력한 HTML은 해석하지 않습니다. */
export function lineBreaks(text: string) {
  if (!text.includes('\n')) return text;
  return text.split('\n').map((line, i) => <Fragment key={i}>{i > 0 && <br />}{line}</Fragment>);
}

/** 데이터 파일의 한 문장에서 **굵게** 만 풉니다. */
export const boldText = (text: string) => text.split('**').map((x, i) => (i % 2 ? <strong key={i}>{x}</strong> : x));

/** 직접 줄을 나누지 않은 소개글은 기존처럼 문장마다 줄 길이를 맞춥니다. */
export default function Lines({ text }: { text: string }) {
  if (text.includes('\n')) return lineBreaks(text);
  const sentences = text.split(/(?<=[.?!])\s+/).filter(Boolean);
  return sentences.map((line, i) => (
    <span key={i} className="intro-sentence">{line}</span>
  ));
}
