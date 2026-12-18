// 블로그 그림 도구 검사. 실행: node --import ./skills/blog-visuals/scripts/register.mjs --test tests/visuals.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const v = await import('../src/lib/visuals/index.ts');
const { DOODLES } = await import('../src/lib/doodles.ts');
const EX = path.resolve('skills/blog-visuals/examples');

test('예시 본문 그림은 모두 겹침 없이 그려진다', () => {
  for (const f of fs.readdirSync(EX).filter((f) => !f.startsWith('thumb-'))) {
    const r = v.checkSketch(fs.readFileSync(path.join(EX, f), 'utf8'));
    assert.deepEqual(r.issues, [], f);
    const svg = v.sketchSvg(r.spec);
    assert.match(svg, /^<svg /);
    assert.match(svg, /url\(#pencil\)/);
  }
});

test('글자가 겹치는 설계도는 잡아낸다', () => {
  const r = v.checkSketch({
    kind: 'graph',
    caption: '겹침',
    nodes: [
      { id: 'a', label: '가', col: 0, row: 0 },
      { id: 'b', label: '나', col: 0, row: 0 },
    ],
    edges: [],
  });
  assert.ok(r.issues.some((i) => i.code === 'same-cell'));
  assert.ok(r.issues.some((i) => i.code === 'text-overlap' || i.code === 'text-in-box'));
});

test('가운뎃점, 긴 줄표, 대문자 KNOT 은 쓰지 않는다', () => {
  const r = v.checkSketch({ kind: 'flow', caption: 'KNOT 소개 — 끝', steps: [{ label: '가·나' }, { label: '다' }] });
  const codes = r.issues.map((i) => i.code);
  assert.ok(codes.includes('banned-char'));
  assert.ok(codes.includes('knot-case'));
});

test('긴 낱말은 camelCase 자리에서 나눈다', () => {
  assert.deepEqual(v.wrap('workInProgress', 22, 120, 'sans', 600), ['workIn', 'Progress']);
});

test('사이트 화면에서는 테마 색을 따르고, 파일로 뽑을 때는 색을 굳힌다', () => {
  const spec = v.parseSketch(fs.readFileSync(path.join(EX, 'flow-render-commit.json'), 'utf8')).spec;
  assert.match(v.sketchSvg(spec), /var\(--text\)/);
  const dark = v.sketchSvg(spec, { theme: 'dark' });
  assert.doesNotMatch(dark, /var\(--/);
  assert.match(dark, /<filter id="pencil"/);
});

test('```sketch 블록이 틀려도 빌드를 멈추지 않는다', () => {
  assert.match(v.sketchBlockHtml('{ "kind": "flow" '), /sketch-error/);
  assert.match(v.sketchBlockHtml(fs.readFileSync(path.join(EX, 'cycle-hypothesis.json'), 'utf8')), /<figure class="sketch"/);
});

test('낙서 검사: 모양 획을 경로로 바꾸고 규칙을 본다', () => {
  const draft = JSON.parse(fs.readFileSync(path.join(EX, 'thumb-rendercommit.json'), 'utf8'));
  const ok = v.checkDoodle(draft, { existing: Object.keys(DOODLES), update: true });
  assert.deepEqual(ok.issues, []);
  assert.ok(ok.strokes.every((s) => typeof s.d === 'string'));
  const taken = v.checkDoodle(draft, { existing: Object.keys(DOODLES) });
  assert.ok(taken.issues.some((i) => i.code === 'name-taken'));
  const out = v.checkDoodle({ ...draft, name: 'outside', strokes: [...draft.strokes, { shape: 'circle', cx: 199, cy: 100, r: 20 }] });
  assert.ok(out.issues.some((i) => i.code === 'out-of-box'));
});

test('기존 낙서는 모두 200칸 안에 있다 (검사기의 좌표 읽기가 맞는지)', () => {
  for (const [name, strokes] of Object.entries(DOODLES)) {
    for (const s of strokes) {
      for (const [x, y] of v.pathPoints(s.d)) assert.ok(x >= -4 && y >= -4 && x <= 204 && y <= 204, `${name}: ${x},${y}`);
    }
  }
});

test('썸네일 함수는 사이트와 같은 크기와 바탕을 쓴다', () => {
  const svg = v.thumbnailSvg({ strokes: DOODLES.rendercommit, seed: 'a', category: 'article', shape: 'wide' });
  assert.match(svg, /viewBox="0 0 480 240"/);
  assert.match(svg, /#121315/i);
});

test('낙서 저장은 한 줄에 하나씩, 다른 낙서는 그대로 둔다', () => {
  const a = v.upsertDoodle('{}', 'alpha', { note: '첫째', strokes: [{ d: 'M0 0 L1 1' }] });
  const b = v.upsertDoodle(a, 'beta', { note: '둘째', strokes: [{ d: 'M0 0 L2 2' }] });
  assert.equal(b.split('\n').length, 5);
  assert.deepEqual(Object.keys(JSON.parse(b)), ['alpha', 'beta']);
});

test('AI 답에서 JSON 을 꺼내 읽는다', () => {
  const reply = '이렇게 그려 봤어요.\n```json\n{"kind":"compare","caption":"전과 후","columns":[{"title":"전","items":["느림"]},{"title":"후","items":["빠름"]}]}\n```';
  assert.equal(v.parseSketchReply(reply).spec.kind, 'compare');
  const p = v.thumbnailPrompt({ title: '렌더와 커밋', category: 'article' });
  assert.match(p.system, /200 x 200/);
  assert.match(p.user, /렌더와 커밋/);
});

test('skills/blog-visuals/prompts 사본이 prompts.ts 와 같다', () => {
  const head = (f) => fs.readFileSync(path.resolve('skills/blog-visuals/prompts', f), 'utf8');
  assert.ok(head('thumbnail.md').includes(v.THUMBNAIL_GUIDE.trimEnd()));
  assert.ok(head('sketch.md').includes(v.SKETCH_GUIDE.trimEnd()));
});
