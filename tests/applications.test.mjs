// 회사별 지원 포트폴리오가 없는 사례를 가리키거나, 근거 없는 숫자나 개인정보를 담지 않게 지킵니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import matter from 'gray-matter';
import { applicationSchema } from '../src/lib/schema.ts';
import { getProjects, makePostFinder, projectParts } from '../src/lib/content.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';
import { pickQuestions, resolveApplication } from '../src/lib/applications.ts';
import { inOrder, parseStates, readListed, stateCounts } from '../src/lib/applicationNotes.ts';
import { applicationIds, checkApplication, checkStory, checkText } from '../skills/job-portfolio/scripts/check.mjs';
import { availableCases, availableTalks, draft } from '../skills/job-portfolio/scripts/new.mjs';

const load = (id) => applicationSchema.parse(matter(fs.readFileSync(`content/applications/${id}.md`, 'utf8')).data);

test('올린 지원 포트폴리오는 모두 검사를 통과한다', () => {
  assert.ok(applicationIds().includes('base'));
  for (const id of applicationIds()) {
    const { errors, draft: writing } = checkApplication(id);
    if (!writing) assert.deepEqual(errors, [], id);
  }
});

test('근거 없는 숫자, 전화번호, 쓰지 않기로 한 부호를 막는다', () => {
  const data = load('daangn');
  const broken = (change) => checkText('x', change(structuredClone(data))).errors.join('\n');
  assert.match(broken((d) => ((d.fit[0].answer = '사용자 4,000명이 썼습니다.'), d)), /4,000명/);
  assert.match(broken((d) => ((d.cases[0].angle = '첫 문서까지 연 사용자가 26%에서 31%로 늘었습니다.'), d)), /31%/);
  assert.match(broken((d) => ((d.headline = '연락처 010-0000-0000'), d)), /전화번호/);
  assert.match(broken((d) => ((d.intro[0].body = '설계 — 구현'), d)), /줄표/);
  assert.match(broken((d) => ((d.headline = 'Knot를 만들었습니다'), d)), /소문자/);
});

test('사례의 질문은 본문에 있는 제목만 가리킨다', () => {
  for (const project of getProjects()) for (const part of projectParts(project).parts) assert.doesNotThrow(() => pickQuestions(part, part.deep), project.id);
  const part = projectParts(getProjects().find((p) => p.id === 'knot')).parts[0];
  assert.throws(() => pickQuestions(part, ['없는 질문인가요?']), /질문이 없습니다/);
});

test('사례는 문제에서 시작해 결과로 끝난다', () => {
  for (const c of availableCases()) {
    assert.equal(c.flow[0].step, '문제', c.ref);
    // 결과를 보고 정한 일이 있으면 그 뒤에 '다음 결정', 배운 점이 있으면 '레슨런' 한 줄만 더 붙습니다.
    const last = ['다음 결정', '레슨런'].includes(c.flow.at(-1).step) ? c.flow.at(-2) : c.flow.at(-1);
    assert.equal(last.step, '결과', c.ref);
    assert.ok(c.questions.length > 0, c.ref);
  }
});

test('사례의 질문은 묶음 이름이 있고, 목록과 사례 페이지가 같은 묶음과 주소를 쓴다', async () => {
  for (const c of availableCases()) {
    const { html } = await renderMarkdown(c.body, { breaks: true, asks: true });
    for (const q of c.questions) {
      assert.ok(q.group && q.group !== '궁금한 점', `${c.ref} ${q.title}`);
      assert.ok(html.includes(`<details class="qa" id="${q.slug}"`), `${c.ref} ${q.slug}`);
    }
    const labels = [...html.matchAll(/class="ask-group" aria-label="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(labels, [...new Set(c.questions.map((q) => q.group))], c.ref);
  }
});

test('논의 기록은 고른 것과 버린 것의 득실을 함께 적고, 회사별 페이지는 있는 기록만 가리킨다', () => {
  const talks = availableTalks();
  assert.equal(new Set(talks.map((t) => t.ref)).size, talks.length);
  for (const t of talks) {
    const options = t.flow.flatMap((f) => f.options);
    assert.ok(options.some((o) => o.mark === 'pick') && options.some((o) => o.mark === 'drop'), t.ref);
    assert.ok(options.every((o) => o.gain && o.cost), t.ref);
  }
  const data = { ...load('base'), talks: ['knot/nothing-here'] };
  assert.throws(() => resolveApplication({ id: 'x', data, body: '' }), /논의 기록이 없습니다/);
});

test('소개와 답에 건 링크는 모두 있는 곳으로 가고, 사례 뒤의 기록은 목차 한 줄로 묶인다', () => {
  const find = makePostFinder();
  const projects = new Set(getProjects().map((p) => p.id));
  for (const id of applicationIds()) {
    const data = load(id);
    const { fit, contents, cases } = resolveApplication({ id, data, body: '' });
    const hrefs = [...data.intro.flatMap((x) => x.links), ...fit.flatMap((f) => f.answer.map((p) => p.to ?? {}))].flatMap((l) => ('href' in l ? [l.href] : []));
    for (const href of hrefs) {
      const project = href.match(/^\/projects\/([^/]+)\//)?.[1];
      assert.ok(/^https:/.test(href) || (project ? projects.has(project) : find(href)), `${id} ${href}`);
    }
    assert.ok(fit.length <= 4, id);
    for (const f of fit) assert.ok(f.answer.some((p) => p.to), `${id} ${f.title}`);
    assert.deepEqual(contents.filter((c) => !c.no).map((c) => c.key).sort(), ['records'], id);
    assert.equal(contents.filter((c) => c.no).length, cases.length);
  }
  const broken = load('daangn');
  broken.fit[0].answer = '[없는 기록](#talk/nothing)';
  assert.throws(() => resolveApplication({ id: 'x', data: broken, body: '' }), /talks 에 없습니다/);
});

test('새 초안은 배포되지 않고, 다 채우기 전에는 검사를 통과하지 못한다', () => {
  const text = draft({ company: '새 회사', position: 'Frontend', jd: 'https://example.com/jobs/1', from: fs.readFileSync('content/applications/base.md', 'utf8') });
  const data = applicationSchema.parse(matter(text).data);
  assert.equal(data.draft, true);
  assert.ok(data.more.length && data.shares.talks.length && data.intro.length);
  assert.match(checkText('new', data).errors.join('\n'), /채우지 않은 자리/);
  for (const c of availableCases()) assert.ok(text.includes(`# ${c.ref} `), c.ref);
  for (const t of availableTalks()) assert.ok(text.includes(`# ${t.ref} `), t.ref);
});

test('관리 화면은 회사 파일을 그대로 목록으로 읽고, 제출 상태는 이 브라우저의 기록에서만 읽는다', () => {
  const list = applicationIds().map((id) => readListed(id, fs.readFileSync(`content/applications/${id}.md`, 'utf8')));
  for (const a of list) assert.ok(a.id === 'base' || (a.company && a.position), a.id);
  assert.deepEqual(readListed('x', '---\n: [\n---\n'), { id: 'x', company: undefined, position: undefined, logo: undefined, art: undefined, draft: false });
  assert.deepEqual(readListed('daangn', '---\nart: { motif: daangncarrot, color: clay }\n---\n').art, { motif: 'daangncarrot', color: 'clay' });
  assert.deepEqual(parseStates('{깨진 글자'), {});
  assert.deepEqual(parseStates('{"a":"제출함","b":{"state":"합격","date":"2026-12-27","memo":"옛 메모"},"c":"없는 상태","d":null,"e":"준비 중","f":"완료"}'), { a: '완료', b: '완료', e: '준비 중', f: '완료' });
  const rows = ['base', 'sent', 'new'].map((id) => ({ id }));
  assert.deepEqual(inOrder(rows, { sent: '완료' }).map((a) => a.id), ['new', 'sent', 'base']);
  assert.deepEqual(stateCounts(rows, { sent: '완료' }), [{ state: '준비 중', count: 1 }, { state: '완료', count: 1 }]);
  assert.deepEqual(stateCounts(rows, {}).map((x) => x.count), [2, 0]);
});

test('회사 로고는 저장소에 있는 파일만 가리킨다', () => {
  const data = load('daangn');
  assert.equal(applicationSchema.safeParse({ ...data, logo: '/brand/companies/daangn.svg' }).success, true);
  for (const logo of ['https://example.com/logo.svg', '/brand/companies/../knot.svg', 'daangn.svg']) {
    assert.equal(applicationSchema.safeParse({ ...data, logo }).success, false, logo);
    assert.equal(readListed('x', `---\nlogo: ${logo}\n---\n`).logo, undefined, logo);
  }
});

test('쉽게 읽는 포트폴리오와 이력서는 근거 있는 숫자만 쓰고 전화번호를 담지 않는다', () => {
  const source = fs.readFileSync('content/profiles/story.md', 'utf8');
  assert.deepEqual(checkStory(source).errors, []);
  assert.match(checkStory(source.replace('3,216명', '4,999명')).errors.join(), /4,999명/);
  assert.match(checkStory(source.replace('headline: ', 'headline: 010-0000-0000 ')).errors.join(), /전화번호/);
  // 회사 파일이 같은 주소(/portfolio/story/)를 쓰면 한쪽이 가려집니다.
  assert.ok(!applicationIds().includes('story'));
});
