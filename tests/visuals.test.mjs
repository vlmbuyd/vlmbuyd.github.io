// 블로그 그림 도구와 디자인 시스템 검사. 실행: npm test
// (node --import ./skills/blog-visuals/scripts/register.mjs --test tests/visuals.test.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const v = await import('../design-system/visuals/index.ts');
const tokens = await import('../design-system/tokens.ts');
const { DOODLES } = await import('../src/lib/doodles.ts');
const EX = path.resolve('design-system/examples/good');
const BAD = path.resolve('design-system/examples/bad');
const TEMPLATES = path.resolve('design-system/templates');
const json = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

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

test('선 이름은 선 위에 얹지 않고 곁의 빈자리에 놓는다', () => {
  const r = v.checkSketch({
    kind: 'graph',
    caption: '가로선, 세로선, 대각선 이름이 모두 선을 비켜난다.',
    nodes: [
      { id: 'a', label: '판매원', col: 0, row: 0 },
      { id: 'b', label: '매표소', col: 2, row: 0 },
      { id: 'c', label: '관객', col: 0, row: 2 },
      { id: 'd', label: '가방', col: 2, row: 2 },
    ],
    edges: [
      { from: 'a', to: 'b', label: '팔아 달라' },
      { from: 'a', to: 'c', label: '보여 달라' },
      { from: 'b', to: 'd', label: '새 의존성' },
      { from: 'a', to: 'd', label: '꺼내 보기' },
    ],
  });
  assert.deepEqual(r.issues, []);
  const labels = r.scene.texts.filter((t) => t.font === 'hand');
  assert.equal(labels.length, 4);
  for (const t of labels) {
    assert.ok(!t.knockout, t.lines.join(' '));
    assert.ok(!r.scene.paths.some((p) => p.segs.some((s) => v.segHitsRect(s, t))), t.lines.join(' '));
  }
});

test('나란한 메모가 두 줄로 접힐 만큼 길면 세로로 놓아 이어져 읽히지 않게 한다', () => {
  const flow = (a, b) => v.checkSketch({ kind: 'flow', caption: '메모 둘', steps: [{ label: '액션', note: a }, { label: '계산', note: b }, { label: '데이터' }] });
  const long = flow('암묵적 입출력이 있다', '인자와 반환값만 쓴다');
  const notes = (r) => r.scene.texts.filter((t) => t.font === 'hand');
  assert.deepEqual(long.issues, []);
  assert.notEqual(notes(long)[0].y, notes(long)[1].y);
  const short = flow('늘 같다', '매번 다르다');
  assert.deepEqual(short.issues, []);
  assert.equal(notes(short)[0].y, notes(short)[1].y);
});

test('바짝 붙은 메모와 뜻을 알 수 없는 이름을 잡아낸다', () => {
  const note = (x, line) => ({ x, y: 100, w: 100, h: 32, lines: [line], size: 32, font: 'hand', weight: 400, tone: 'accent', anchor: 'middle' });
  const scene = (gap) => ({ width: 600, height: 200, boxes: [], paths: [], texts: [note(40, '입출력이 있다'), note(140 + gap, '반환값만 쓴다')] });
  assert.deepEqual(v.checkScene(scene(12)).map((i) => i.code), ['text-too-close']);
  assert.deepEqual(v.checkScene(scene(40)), []);
  assert.equal(v.checkLabel('건너뛴 화살표', '선')[0]?.code, 'drawing-word');
  assert.deepEqual(v.checkLabel('화살표 함수', '상자'), []);
});

test('가운뎃점, 긴 줄표, 대문자 KNOT 은 쓰지 않는다', () => {
  const r = v.checkSketch({ kind: 'flow', caption: 'KNOT 소개 — 끝', steps: [{ label: '가·나' }, { label: '다' }] });
  const codes = r.issues.map((i) => i.code);
  assert.ok(codes.includes('banned-char'));
  assert.ok(codes.includes('knot-case'));
});

test('작업 흐름 그림은 로고를 그대로 쓰고, 휴대폰에서는 줄이지 않고 옆으로 밀어 본다', () => {
  const r = v.checkSketch(json(TEMPLATES, 'workflow.json'));
  assert.deepEqual(r.issues, []);
  const svg = v.sketchSvg(r.spec);
  assert.match(svg, /#0acf83/);
  assert.match(svg, /url\(#pencil-fine\)/);
  // 이름과 설명은 연필 결을 입히지 않은 본문 글씨입니다.
  assert.match(svg, /<\/g>(<g transform=[^>]*>.*?<\/g>)*<text /);
  assert.doesNotMatch(svg.slice(svg.indexOf('<text')), /filter=/);
  const html = v.sketchFigure(r.spec);
  assert.match(html, /data-kind="workflow"/);
  assert.match(html, /class="sketch-scroll"/);
  assert.doesNotMatch(v.sketchSvg(r.spec, { theme: 'light' }), /color-mix|var\(--/);
  // 가운데 줄은 위아래 줄 사이에 놓입니다.
  const mid = v.layout({ kind: 'workflow', caption: '갈래', nodes: [{ id: 'a', label: '가', col: 0, row: 0.5 }, { id: 'b', label: '나', col: 1, row: 0 }, { id: 'c', label: '다', col: 1, row: 1 }], edges: [{ from: 'a', to: 'b' }, { from: 'a', to: 'c' }] });
  const at = (id) => { const b = mid.boxes.find((x) => x.id === `b${id}`); return b.y + b.h / 2; };
  assert.equal(at('a'), (at('b') + at('c')) / 2);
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

test('바탕 없이 놓는 그림의 칠한 면은 어두운 바탕에 묻히지 않는다', () => {
  const { THEME, NIGHT, MIN_FILL_CONTRAST, PENCILS } = v;
  // 예전처럼 바탕색 그대로 칠하면 걸리고, 한 단계 밝은 종이색은 통과합니다.
  assert.ok(v.contrast(THEME.dark.bg, THEME.dark.bg) < MIN_FILL_CONTRAST);
  assert.ok(v.contrast(THEME.dark.paper, THEME.dark.bg) >= MIN_FILL_CONTRAST);
  assert.ok(v.contrast(THEME.navy.paper, THEME.navy.bg) >= MIN_FILL_CONTRAST);
  assert.ok(v.contrast(THEME.dark.paper, NIGHT.bg) >= MIN_FILL_CONTRAST);
  for (const [name, c] of Object.entries(PENCILS)) assert.deepEqual(v.checkFillColor(c), [], name);
  // 사이트 색 토큰이 두 밤 테마와 인쇄용 종이에 모두 있고 rules.ts 와 같은 값인지
  const css = fs.readFileSync('design-system/tokens.css', 'utf8');
  const tokens = [...css.matchAll(/--paper-raised:\s*(#[0-9a-f]{6})/gi)].map((m) => m[1].toLowerCase());
  assert.deepEqual(tokens, [THEME.dark.paper, THEME.navy.paper, THEME.light.paper]);
});

test('본문 그림과 글 머리 그림은 바탕색이 아닌 종이색으로 칠한다', () => {
  const spec = { kind: 'flow', caption: '가에서 나로 갑니다.', steps: [{ label: '가' }, { label: '나' }] };
  assert.match(v.sketchSvg(spec), /var\(--paper-raised\)/);
  assert.match(v.sketchSvg(spec, { theme: 'dark' }), new RegExp(v.THEME.dark.paper));
  const bare = v.thumbnailSvg({ seed: 'hookbox', strokes: DOODLES.hookbox, bare: true, standalone: true });
  assert.match(bare, new RegExp(v.THEME.dark.paper, 'i'));
});

test('직접 고른 색이 너무 어두우면 고칠 것으로 알려 준다', () => {
  const r = v.checkSketch({ kind: 'flow', caption: '가에서 나로 갑니다.', color: '#151413', steps: [{ label: '가' }, { label: '나' }] });
  assert.ok(r.issues.some((i) => i.code === 'fill-too-dark'));
});

test('파일로 뽑는 그림에는 PNG 변환기가 못 읽는 color-mix 가 없다', () => {
  for (const look of ['night', 'paper']) {
    for (const bare of [true, false]) {
      const svg = v.thumbnailSvg({ seed: 'hookbox', look, strokes: DOODLES.hookbox, bare, standalone: true });
      assert.doesNotMatch(svg, /color-mix|var\(--/, `${look} bare=${bare}`);
    }
  }
  const spec = JSON.parse(fs.readFileSync(path.join(EX, 'graph-fiber.json'), 'utf8'));
  for (const theme of ['dark', 'navy', 'light']) assert.doesNotMatch(v.sketchSvg(spec, { theme }), /color-mix|var\(--/, theme);
});

// ───────────────────────── 디자인 시스템 ─────────────────────────

test('토큰 CSS, JSON 이 tokens.ts 와 같다', () => {
  execFileSync(process.execPath, ['design-system/scripts/tokens.mjs', '--check'], { stdio: 'pipe' });
});

test('남색 밤은 눈이 편할 만큼 차분하고, 글자는 모든 면에서 AA 대비를 넘는다', () => {
  const N = tokens.THEMES.navy;
  const hsl = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    return { s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), l };
  };
  // 사용자 피드백: 너무 퍼런 남색은 눈이 아픕니다. 바탕과 면의 채도를 낮게 둡니다.
  for (const k of ['bg', 'bgSoft', 'surface', 'surface2']) assert.ok(hsl(N[k]).s <= 0.35, `${k} 가 너무 퍼렇습니다`);
  // 그래도 먹빛과는 구분되게 남색 기운은 남깁니다.
  assert.ok(hsl(N.bg).s >= hsl(tokens.THEMES.dark.bg).s + 0.15, '먹빛과 너무 비슷합니다');
  for (const t of ['text', 'text2', 'text3', 'accent'])
    for (const b of ['bg', 'surface', 'surface2']) assert.ok(v.contrast(N[t], N[b]) >= 4.5, `${t} on ${b}`);
});

test('블로그 CSS 는 토큰 값을 따로 적지 않고 tokens.css 변수만 쓴다', () => {
  const global = fs.readFileSync('src/styles/global.css', 'utf8');
  for (const name of ['--bg', '--text', '--accent', '--paper-raised', '--font-sans', '--ease', '--radius'])
    assert.doesNotMatch(global, new RegExp(`${name}:`), `${name} 는 design-system/tokens.ts 에서만 정합니다`);
  const css = fs.readFileSync('design-system/tokens.css', 'utf8');
  assert.match(css, new RegExp(`--paper-raised: ${tokens.THEMES.dark.paperRaised}`));
  assert.match(css, new RegExp(`--night-bg: ${tokens.LOOKS.night.bg}`, 'i'));
  assert.match(fs.readFileSync('src/app/layout.tsx', 'utf8'), /import '@ds\/tokens\.css';\nimport '@\/styles\/global\.css';/);
});

test('글 목록의 밤하늘 카드 색은 그대로다', () => {
  assert.deepEqual({ ...tokens.LOOKS.night }, { bg: '#121315', ink: '#F4EDDD', tint: '#465E9A', paper: '#211F20', accent: '#99B6FF' });
  assert.equal(tokens.THEMES.dark.paperRaised, '#3b3833');
});

test('디자인 시스템 폴더는 블로그 코드, React, Next 를 부르지 않는다', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(ts|mjs)$/.test(e.name) ? [path.join(d, e.name)] : []));
  for (const f of walk('design-system')) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /from\s+['"](?:@\/|react|next)/, f);
});

test('틀은 모두 검사를 통과하지만, 틀을 그대로 낸 낙서는 돌려쓰기로 걸린다', () => {
  for (const f of fs.readdirSync(TEMPLATES)) {
    const t = json(TEMPLATES, f);
    const r = t.strokes ? v.checkDoodle(t, { existing: Object.keys(DOODLES), library: DOODLES }) : v.checkSketch(t);
    assert.deepEqual(r.issues, [], f);
  }
  const frame = json(TEMPLATES, 'thumbnail.json');
  const copied = v.checkDoodle({ ...frame, name: 'mycopy' }, { library: { frame: frame.strokes.map(v.toStroke) } });
  assert.ok(copied.issues.some((i) => i.code === 'reused-strokes'));
});

test('나쁜 예는 적어 둔 검사 코드로 걸린다', () => {
  for (const f of fs.readdirSync(BAD)) {
    const b = json(BAD, f);
    const r = b.strokes ? v.checkDoodle(b, { existing: Object.keys(DOODLES), library: DOODLES }) : v.checkSketch(b);
    const codes = r.issues.map((i) => i.code);
    for (const c of b.$expect) assert.ok(codes.includes(c), `${f}: ${c} 가 안 걸렸습니다 (${codes.join(', ')})`);
    assert.ok(v.hasErrors(r.issues) || r.issues.length, f);
  }
});

test('지금 쓰는 낙서는 새 검사(얼굴, 먹 칠, 돌려쓰기)에 고칠 것으로 걸리지 않는다', () => {
  for (const [name, strokes] of Object.entries(DOODLES)) {
    const errors = [...v.checkDoodleLook({ name, note: name, strokes }, strokes), ...v.checkReuse(strokes, DOODLES, name)].filter((i) => i.level === 'error');
    assert.deepEqual(errors, [], name);
  }
});

test('썸네일 함수와 사이트 컴포넌트는 같은 구도 함수를 쓴다', () => {
  const svg = v.thumbnailSvg({ strokes: DOODLES.rendercommit, seed: 'react-render-commit', category: 'article', color: 'lavender', shape: 'card' });
  assert.ok(svg.includes(`transform="${v.nightLayout('react-render-commit', 'card').transform}"`));
  const component = fs.readFileSync('src/components/Thumbnail.tsx', 'utf8');
  for (const fn of ['nightLayout', 'paperLayout', 'bareLayout', 'barePaint']) assert.match(component, new RegExp(`\\b${fn}\\(`), fn);
});

test('활동 그림 틀은 사이트 ActivityMark 와 같은 칠을 쓴다', () => {
  const svg = v.activitySvg({ strokes: DOODLES.summit, size: 'list' });
  assert.match(svg, /var\(--graphite\)/);
  assert.match(svg, /var\(--paper-raised\)/);
  assert.match(svg, new RegExp(`stroke-width="${tokens.STROKE.activity}"`));
  const file = v.activitySvg({ strokes: DOODLES.summit, theme: 'light' });
  assert.doesNotMatch(file, /var\(--/);
});

test('규칙 문서는 하지 않는 것을 모두 다루고, AI 지침에도 들어간다', () => {
  const doc = fs.readFileSync('design-system/rules/illustration.md', 'utf8');
  for (const d of v.DONTS) {
    assert.ok(doc.includes(`\`${d.id}\``), d.id);
    assert.ok(v.THUMBNAIL_GUIDE.includes(d.text), d.id);
  }
});
