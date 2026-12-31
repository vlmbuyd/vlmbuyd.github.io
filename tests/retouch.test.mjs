// 그림에서 가릴 자리 찾기와, AI의 답에서 할 일 읽기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assistPrompt, parseAssist } from '../src/app/studio/write/lib/assist.ts';
import { findText, placesOf } from '../src/app/studio/write/lib/retouch.ts';

/** 낱말을 한 줄에 놓습니다. 글자 하나의 너비는 0.02 입니다. */
const line = (y, text) => {
  let x = 0;
  const words = text.split(' ').map((w) => {
    const box = [x, y, x + w.length * 0.02, y + 0.05];
    x = box[2] + 0.02;
    return { text: w, box };
  });
  return { box: [0, y, x, y + 0.05], words };
};
const near = (a, b) => assert(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6), `${a} / ${b}`);

test('같은 이름이 나오는 곳을 모두, 줄이 바뀌거나 띄어쓰기가 달라도 찾는다', () => {
  const lines = [line(0.1, '저는 푸른바다소프트에서 일해요'), line(0.2, '그래서 푸른 바다'), line(0.3, '소프트 채용은 BlueOcean, Inc. 에')];
  const boxes = findText(lines, '푸른바다소프트');
  assert.equal(boxes.length, 3);
  near(boxes[0], lines[0].words[1].box);
  near(boxes[1], [lines[1].words[1].box[0], 0.2, lines[1].words[2].box[2], 0.25]);
  near(boxes[2], lines[2].words[0].box);
  assert.equal(findText(lines, 'blueocean inc').length, 1);
  assert.equal(findText([line(0, '푸른바디소프트')], '푸른바다소프트').length, 1);
  assert.equal(findText(lines, '붉은바다').length, 0);
  assert.equal(findText(lines, '  ').length, 0);
});

test('글자를 다 찾았으면 AI가 어긋나게 짚은 자리는 쓰지 않고, 못 찾았을 때만 쓴다', () => {
  const lines = [line(0.1, '푸른바다소프트')];
  const op = { text: '푸른바다소프트', box: [0, 500, 100, 600] };
  assert.deepEqual(placesOf(op, lines).map((p) => p.rough), [false]);
  assert.deepEqual(placesOf(op, lines, 2).map((p) => p.rough), [false, true]);
  // 바꿔 쓸 때 조사를 남기려고 그 자리의 낱말을 그대로 알려 줍니다.
  assert.equal(placesOf(op, [line(0.1, '저는 푸른바다소프트에서')])[0].said, '푸른바다소프트에서');
  assert.deepEqual(placesOf(op, null), [{ box: [0, 0.5, 0.1, 0.6], rough: true }]);
  assert.deepEqual(placesOf({ box: [900, 900, 1200, 800] }, lines), [{ box: [0.9, 0.8, 1, 0.9], rough: true }]);
  assert.deepEqual(placesOf({ text: '없음' }, lines), []);
});

const pictures = [{ id: 'g1', src: 'draft-image:abc', alt: '대화', block: 2 }];
const input = { title: 'T', description: '', tags: [], body: '하나\n\n![대화](draft-image:abc)', blocks: ['하나', '![대화](draft-image:abc)'], pictures, keep: [], history: [], ask: '가려 줘' };

test('블록 번호와 그림 속 글자의 자리를 함께 적어 보낸다', () => {
  const before = assistPrompt(input);
  assert(before.includes('⟦2⟧\n![대화](draft-image:abc)') && before.includes('g1: 2번 블록, 설명 "대화" (아직 보지 않음)'));
  const seen = [{ ...pictures[0], width: 900, height: 520, lines: [line(0.1, '푸른바다소프트 채용')] }];
  assert(assistPrompt({ ...input, seen }).includes('[0, 100, 220, 150] 푸른바다소프트 채용'));
  assert(assistPrompt({ ...input, seen, blind: true }).includes('그림은 볼 수 없고'));
  assert(assistPrompt({ ...input, noPictures: true }).includes('보여 주지 않기로'));
  // 글을 붙이지 않았거나 홈에서 이야기할 때는 블록 일을 맡기지 않습니다.
  assert(!assistPrompt({ ...input, noPost: true }).includes('⟦'));
  assert(!assistPrompt({ ...input, home: true }).includes('"blocks"'));
});

test('모양이 다른 일은 빼고 나머지만 한다', () => {
  const r = parseAssist(JSON.stringify({
    reply: '했어요',
    blocks: [{ do: 'delete', block: '1' }, { do: 'fly' }, { do: 'draw', after: 1, ask: '흐름' }, { do: 'draw', ask: '자리 없음' }],
    images: [{ image: 'g1', do: [{ op: 'hide', text: '푸른바다' }, { op: '?' }] }, { image: 'g9', do: [{ op: 'hide', text: 'x' }] }, { image: 'g1', do: [{ op: 'turn', deg: 90 }] }],
    look: ['g1', 'g7'], open: 'format-disk', thumb: ' ',
  }), input);
  assert.deepEqual(r.blocks, [{ do: 'delete', from: 1, to: 1 }]);
  assert.deepEqual(r.draws, [{ ask: '흐름', after: 1, block: undefined }]);
  assert.deepEqual(r.images, [{ image: 'g1', ops: [{ op: 'hide', text: '푸른바다' }, { op: 'turn', deg: 90 }] }]);
  assert.deepEqual([r.look, r.open, r.thumb, r.dropped], [['g1'], undefined, undefined, 4]);
  assert.equal(parseAssist('{"reply":"a","blocks":[{"do":"delete","block":1}]}', { ...input, blocks: undefined }).blocks, undefined);
});
