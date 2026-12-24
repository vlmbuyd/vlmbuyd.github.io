import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import film from '../src/data/woowacourse-film.json' with { type: 'json' };
import copy from '../src/data/page-copy.json' with { type: 'json' };
import { PAGES } from '../src/app/about/toon/pages.ts';
import { TALES } from '../src/app/diary/story/tales.ts';

const cuts = (pages) => pages.flatMap((p) => p.cuts.map((c) => ({ ...c, ch: p.ch })));

test('이야기의 장마다 글이 있고, 읽어 줄 줄이 모두 어느 칸엔가 놓인다', () => {
  for (const [id, tale] of Object.entries(TALES)) {
    for (let ch = 1; ch <= tale.chapters; ch++) {
      for (const what of ['때', '제목', '이야기']) assert.ok(copy['/diary'][`${tale.before}${ch}장 ${what}`], `${id} ${ch}장 ${what}`);
      const lines = tale.text[`${tale.before}${ch}장 이야기`].split('\n').filter((l) => l.trim()).length;
      const said = new Set();
      for (const c of cuts(tale.pages).filter((c) => c.ch === ch && c.say)) for (let i = c.say[0]; i < Math.min(c.say[1], lines); i++) said.add(i);
      assert.equal(said.size, lines, `${id} ${ch}장에 보이지 않는 줄이 있습니다`);
    }
    for (const what of ['끝', '다음 단추']) assert.ok(copy['/diary'][tale.before + what], `${id} ${what}`);
  }
});

test('칸마다 그림과 멈춘 그림이 있고 이름이 겹치지 않는다', () => {
  const names = [...cuts(PAGES), ...Object.values(TALES).flatMap((t) => cuts(t.pages))].map((c) => c.name);
  assert.equal(new Set(names).size, names.length);
  for (const [id, tale] of Object.entries(TALES)) {
    const src = readFileSync(new URL(`../src/app/diary/story/${id}.ts`, import.meta.url), 'utf8');
    for (const { name } of cuts(tale.pages)) {
      assert.match(src, new RegExp(`^  ${name}: \\{ make`, 'm'), name);
      for (const tail of ['', '-s']) assert.ok(existsSync(new URL(`../public/about/toon/still-${name}${tail}.webp`, import.meta.url)), `still-${name}${tail}`);
    }
  }
});

test('우테코 영상의 자막은 줄마다 나올 때가 있고 서로 겹치지 않는다', () => {
  const chapters = film.chapters.filter((c) => c.say.length);
  let last = 0;
  chapters.forEach((c, i) => {
    const lines = copy['/diary'][`우테코 영상 ${i + 1}장 자막`]?.split('\n');
    assert.equal(lines?.length, c.say.length, `우테코 영상 ${i + 1}장`);
    c.say.forEach(([from, to], j) => {
      assert.ok(from >= last && to <= film.length, `${i + 1}장 ${j + 1}줄의 때`);
      assert.ok(to - from >= 1 + lines[j].length * 0.05, `${i + 1}장 ${j + 1}줄은 읽을 시간이 모자랍니다`);
      last = to;
    });
  });
  assert.equal(copy['/diary'][`우테코 영상 ${chapters.length + 1}장 자막`], undefined);
  for (const what of ['끝', '다음 단추']) assert.ok(copy['/diary'][`우테코 영상 ${what}`]);
  for (const file of ['woowacourse.mp4', 'woowacourse-poster.webp']) assert.ok(existsSync(new URL(`../public/diary/${file}`, import.meta.url)), file);
});

test('취준 일기에는 이야기를 만들지 않는다', () => assert.equal(TALES.jobhunt, undefined));
