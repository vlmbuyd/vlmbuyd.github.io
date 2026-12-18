/** 소개글은 문장마다 줄을 바꾸고, 긴 문장은 문장 안에서 줄 길이를 맞춥니다. */
export default function Lines({ text }: { text: string }) {
  const sentences = text.split(/(?<=[.?!])\s+/).filter(Boolean);
  return sentences.map((line, i) => (
    <span key={i} className="intro-sentence">{line}</span>
  ));
}
