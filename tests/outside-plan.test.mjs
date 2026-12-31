// 다른 AI가 MCP로 보낸 고치기. 하나라도 맞지 않으면 아무것도 고치지 않아야 합니다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { callerName, changedText, pageText, planEdits } from '../src/app/studio/write/desktop/outsidePlan.ts';

const page = ['## 시작', '캐시는 빠릅니다. 캐시는 어렵습니다.', '둘째 문단입니다.', '![그림](/a.png)'];

test('문장 일부, 블록, 옮기기, 지우기를 한 번에 한다', () => {
  assert.deepEqual(planEdits(page, [
    { do: 'text', old: '캐시는 빠릅니다', new: '캐시는 정말 빠릅니다' },
    { do: 'text', old: '어렵습니다', new: '까다롭습니다' },
    { do: 'insert', after: 0, markdown: '여는 말' },
    { do: 'delete', block: 3 },
    { do: 'move', block: 4, after: 1 },
  ]), ['여는 말', '## 시작', '![그림](/a.png)', '캐시는 정말 빠릅니다. 캐시는 까다롭습니다.']);
});
test('찾지 못하거나 여러 곳이면 까닭을 알리고 고치지 않는다', () => {
  const bad = (edits, why, kept) => assert.throws(() => planEdits(page, edits, kept), why);
  bad([{ do: 'text', old: '없는 말', new: 'x' }], /찾지 못했습니다/);
  bad([{ do: 'text', old: '니다', new: 'x' }], /2, 3번 블록/);
  bad([{ do: 'text', old: '캐시는', new: 'x' }], /여러 번/);
  bad([{ do: 'delete', block: 9 }], /9번 블록이 없습니다/);
  bad([{ do: 'replace', block: 1, markdown: '  ' }], /비어 있습니다/);
  bad([{ do: 'insert', after: 1, markdown: '![x](draft-image:abc123)' }], /그림 주소/);
  bad([{ do: 'replace', block: 3, markdown: '새 글' }, { do: 'delete', block: 3 }], /한 가지 일만/);
  bad([{ do: 'text', old: '둘째', new: '셋째' }], /그대로 두기로/, ['둘째 문단입니다.']);
});
test('문장을 모두 비우면 그 블록을 지운다', () => {
  assert.deepEqual(planEdits(['가', '나'], [{ do: 'text', old: '나', new: '' }]), ['가']);
});
test('긴 글은 나눠 읽고 이어 읽을 자리를 알린다', () => {
  const long = Array.from({ length: 30 }, (_, i) => `${i + 1}` + '가'.repeat(1000));
  const text = pageText({ id: 'x', state: '내 페이지', meta: { title: '글', description: '', tags: [] }, blocks: long, version: 'v1' });
  const next = Number(/from 에 (\d+)/.exec(text)[1]);
  assert.ok(next > 1 && text.includes(`⟦${next - 1}⟧`) && !text.includes(`⟦${next}⟧`));
  const rest = pageText({ id: 'x', state: '', meta: { title: '글', description: '', tags: [] }, blocks: long, version: 'v1' }, next);
  assert.ok(rest.includes('⟦30⟧') && !rest.includes('이어서 읽으려면'));
});
test('달라진 블록만 보여 주고 부른 프로그램의 이름을 안다', () => {
  assert.equal(changedText(['가', '나'], ['가', '다']), '⟦2⟧\n다');
  assert.deepEqual(['claude-ai', 'codex-mcp-client', 'ChatGPT', 'xx'].map(callerName), ['Claude', 'ChatGPT', 'ChatGPT', '다른 AI']);
});
