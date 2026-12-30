import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { PAGES } from '../src/app/about/toon/pages.ts';

test('소개 페이지 이야기의 칸마다 멈춘 그림이 있고 이름이 겹치지 않는다', () => {
  const names = PAGES.flatMap((p) => p.cuts.map((c) => c.name));
  assert.equal(new Set(names).size, names.length);
  for (const name of names)
    for (const tail of ['', '-s']) assert.ok(existsSync(new URL(`../public/about/toon/still-${name}${tail}.webp`, import.meta.url)), `still-${name}${tail}`);
});
