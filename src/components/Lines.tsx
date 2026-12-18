import { Fragment } from 'react';

/** 소개 문단을 문장마다 줄을 바꿔 보여 줍니다. 한 문장이 길면 그 안에서만 자연스럽게 넘어갑니다. */
export default function Lines({ text }: { text: string }) {
  const sentences = text.split(/(?<=[.?!])\s+/).filter(Boolean);
  return (
    <>
      {sentences.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  );
}
