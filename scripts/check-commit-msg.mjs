#!/usr/bin/env node
/**
 * Commit messages in this repository are written in English only.
 * Used three ways:
 *   node scripts/check-commit-msg.mjs <file>     the git commit-msg hook (.githooks/commit-msg)
 *   node scripts/check-commit-msg.mjs --range A..B   every commit in a range (CI)
 *   COMMITS_JSON='[...]' node scripts/check-commit-msg.mjs --json   push payload commits (CI)
 * A message fails when it holds Korean, Japanese or Chinese characters. Lines starting with # are git comments and are skipped.
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const NON_ENGLISH = /[\u1100-\u11ff\u3130-\u318f\ua960-\ua97f\uac00-\ud7af\ud7b0-\ud7ff\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/u;

export function offending(message) {
  return message
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .filter((line) => NON_ENGLISH.test(line));
}

function report(label, lines) {
  console.error(`✗ ${label}: commit messages must be written in English.`);
  for (const l of lines) console.error(`    ${l}`);
}

const [mode, arg] = process.argv.slice(2);
let failed = 0;

if (mode === '--range') {
  const out = execFileSync('git', ['log', '--format=%H%x00%B%x01', arg], { encoding: 'utf8' });
  for (const rec of out.split('\x01')) {
    const [sha, body] = rec.replace(/^\n/, '').split('\x00');
    if (!sha || body == null) continue;
    const bad = offending(body);
    if (bad.length) { report(sha.slice(0, 7), bad); failed++; }
  }
} else if (mode === '--json') {
  const commits = JSON.parse(process.env.COMMITS_JSON || '[]');
  for (const c of commits) {
    const bad = offending(c.message || '');
    if (bad.length) { report(String(c.id || '').slice(0, 7), bad); failed++; }
  }
} else if (mode) {
  const bad = offending(readFileSync(mode, 'utf8'));
  if (bad.length) {
    report('this commit', bad);
    console.error('  Rewrite the message in English and commit again.');
    failed++;
  }
} else {
  console.error('usage: check-commit-msg.mjs <message-file> | --range A..B | --json');
  process.exit(2);
}

process.exit(failed ? 1 : 0);
