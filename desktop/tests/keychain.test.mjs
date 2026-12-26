// 토큰 맡기기: 키체인에 넣고 꺼내기, 예전 자리에서 옮기기. 진짜 키체인은 쓰지 않고 security 를 흉내 냅니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import token from '../token.cjs';

const fake = () => {
  const box = { value: null, calls: [], broken: 0 };
  box.run = async (args, input = '') => {
    box.calls.push(args.join(' '));
    if (box.broken) return { code: box.broken, out: '' };
    if (args[0] === '-i') box.value = Buffer.from(/ -X ([0-9a-f]+)\n$/.exec(input)[1], 'hex').toString();
    else if (box.value === null) return { code: 44, out: '' };
    else if (args[0] === 'delete-generic-password') box.value = null;
    return { code: 0, out: args[0] === 'find-generic-password' ? box.value : '' };
  };
  return box;
};
const shelf = (value = '') => ({ value, async read() { return this.value; }, async write(v) { this.value = v; }, async remove() { this.value = ''; } });

test('넣고, 꺼내고, 지운다. 토큰은 명령줄에 드러나지 않는다', async () => {
  const box = fake();
  const chain = token.keychain('test', 'test', box.run);
  assert.equal(await chain.read(), '');
  const odd = `ghp_"'\\$\`x y`.replace(' ', '');
  await chain.write(odd);
  assert.equal(await chain.read(), odd);
  assert.ok(!box.calls.join('\n').includes(odd));
  await chain.remove();
  await chain.remove();
  assert.equal(await chain.read(), '');
});
test('읽지 못한 것과 저장한 것이 없는 것을 나눈다', async () => {
  const box = fake();
  box.broken = 36;
  await assert.rejects(token.keychain('test', 'test', box.run).read());
  await assert.rejects(token.keychain('test', 'test', box.run).write('ghp_0000000000'));
  await assert.rejects(token.keychain('test', 'test', box.run).remove());
});
test('예전 자리의 토큰을 한 번만 옮기고, 옮기지 못하면 예전 것을 남긴다', async () => {
  const [now, before] = [shelf(), shelf('ghp_before')];
  const store = token.moving(now, before);
  assert.equal(await store.read(), 'ghp_before');
  assert.deepEqual([now.value, before.value], ['ghp_before', '']);
  before.read = () => assert.fail('다시 읽지 않습니다');
  assert.equal(await store.read(), 'ghp_before');

  const kept = shelf('ghp_kept');
  await assert.rejects(token.moving({ ...shelf(), write: async () => { throw new Error('keychain'); } }, kept).read());
  assert.equal(kept.value, 'ghp_kept');
});
test('새로 연결하거나 끊으면 두 자리를 모두 맞춘다', async () => {
  const [now, before] = [shelf(), shelf('ghp_old')];
  const store = token.moving(now, before);
  await store.write('ghp_new');
  assert.deepEqual([now.value, before.value], ['ghp_new', '']);
  before.value = 'ghp_left';
  await store.remove();
  assert.equal(await store.read(), '');
});
test('파일 자리는 암호화해서 쓴다', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'token-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const safe = { isEncryptionAvailable: () => true, encryptString: s => Buffer.from(s).reverse(), decryptString: b => Buffer.from(b).reverse().toString() };
  const store = token.file(path.join(dir, 'github.bin'), safe);
  assert.equal(await store.read(), '');
  await store.write('ghp_file');
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'github.bin'), 'utf8'), /ghp/);
  assert.equal(await store.read(), 'ghp_file');
  await store.remove();
  assert.equal(await store.read(), '');
});
