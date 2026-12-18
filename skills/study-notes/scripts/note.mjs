#!/usr/bin/env node
/**
 * study-notes 스킬의 도구.
 *
 *   node skills/study-notes/scripts/note.mjs check <노트.md>          노트 형식 검사
 *   node skills/study-notes/scripts/note.mjs where <쪽 번호>          그 쪽이 들어 있는 절과 링크
 *   node skills/study-notes/scripts/note.mjs sync-http-study <경로>    http-study 저장소에서 쪽수표를 다시 만들기
 *   node skills/study-notes/scripts/note.mjs prompt                   공부 짝 지침 출력 (어떤 터미널 AI에든 붙여 넣기: | pbcopy)
 *   node skills/study-notes/scripts/note.mjs log <주제> "질문" "답 요약" ["내 정리"] ["근거"]
 *                                                                    대화 기록 한 건을 content/drafts/study/<주제>.log.md 에 덧붙이기
 *
 * 블로그 저장소 뿌리에서 실행합니다. 의존성 없이 Node 만으로 돕니다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const DATA = path.join(ROOT, 'src/data/http-study.json');
const TABLE = path.join(ROOT, 'skills/study-notes/references/http-study.md');
const SITE = 'https://vlmbuyd.github.io/http-study/';

const [cmd, arg] = process.argv.slice(2);

function loadData() {
  return JSON.parse(fs.readFileSync(DATA, 'utf8'));
}

/** 쪽 번호로 절을 찾습니다. 두 절에 걸친 쪽은 앞 절을 돌려줍니다. */
function findPage(data, no) {
  for (const u of data.units) {
    const hit = u.pages.find((p) => p[0] === no);
    if (hit) return { unit: u, pid: hit[1] };
  }
  return null;
}

function syncHttpStudy(repo) {
  if (!repo) throw new Error('http-study 저장소 경로를 주세요. 예: sync-http-study ../http-study');
  const units = JSON.parse(fs.readFileSync(path.join(repo, 'data/units.json'), 'utf8'));
  const weeks = JSON.parse(fs.readFileSync(path.join(repo, 'data/studyWeeks.json'), 'utf8'));
  const data = {
    site: SITE,
    note: 'skills/study-notes/scripts/note.mjs sync-http-study 로 http-study 저장소의 data/units.json 에서 만듭니다. 손으로 고치지 않습니다.',
    units: units.map((u, i) => ({ u: i, sec: u.sec, title: u.title, group: u.group, pages: u.pages.map((p) => [p[0], p[3]]) })),
    weeks: weeks.map((w, i) => ({ week: i + 1, name: w[0], units: w[1] })),
  };
  fs.writeFileSync(DATA, JSON.stringify(data) + '\n');

  const range = (u) => {
    const nos = u.pages.map((p) => p[0]);
    return `${Math.min(...nos)}~${Math.max(...nos)}쪽`;
  };
  const lines = [
    '# http-study 쪽수표',
    '',
    '`note.mjs sync-http-study` 가 만든 표입니다. 손으로 고치지 않습니다.',
    '',
    `- 절 링크: \`${SITE}#u번호\` (아래 표의 u 값)`,
    `- 쪽 링크: \`${SITE}#p쪽번호\` (블로그가 그 쪽의 원문 대조 버튼 자리로 바꿔 줍니다)`,
    '',
    '| u | 절 | 제목 | 쪽 |',
    '| --- | --- | --- | --- |',
    ...data.units.map((u) => `| ${u.u} | ${u.sec} | ${u.title} | ${range(u)} |`),
    '',
    '## 주차',
    '',
    '| 주차 | 이름 | 절(u) |',
    '| --- | --- | --- |',
    ...data.weeks.map((w) => `| ${w.week} | ${w.name} | ${w.units.join(', ')} |`),
    '',
  ];
  fs.writeFileSync(TABLE, lines.join('\n'));
  console.log(`절 ${data.units.length}개, 주차 ${data.weeks.length}개를 적었습니다.`);
}

/* ── 검사 ── */

function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z]\w*):\s*(.*)$/.exec(line);
    if (kv) out[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1');
  }
  return { fields: out, body: text.slice(m[0].length) };
}

function check(file) {
  const text = fs.readFileSync(file, 'utf8');
  const errors = [];
  const warns = [];
  const fm = frontMatter(text);
  if (!fm) {
    errors.push('맨 위에 --- 로 감싼 머리말이 없습니다.');
  } else {
    const f = fm.fields;
    if (!f.title) errors.push('머리말에 title 이 없습니다.');
    if (f.category !== 'study') errors.push('category 는 study 여야 합니다.');
    if (!f.description) warns.push('description 이 비어 있습니다.');
    if (f.date) warns.push('date 는 발행할 때 편집기가 채웁니다. 지워도 됩니다.');
    if (f.source) errors.push('source 칸은 velog 원문 전용입니다. 책과 대화 출처는 본문 ## 출처 에 적습니다.');
  }
  const body = fm ? fm.body : text;
  if (!/^## 책 내용 정리\s*$/m.test(body)) errors.push('## 책 내용 정리 절이 없습니다.');
  else if (!body.includes('<!-- /책 내용 정리 -->')) errors.push('책 내용 정리 끝에 <!-- /책 내용 정리 --> 표시가 없습니다.');
  const questions = (body.match(/^> \[!question\]/gm) ?? []).length;
  if (!questions) errors.push('> [!question] 으로 적은 질문이 하나도 없습니다.');
  const mine = (body.match(/\*\*내 정리\*\*/g) ?? []).length;
  if (mine < questions) warns.push(`질문은 ${questions}개인데 **내 정리** 는 ${mine}개입니다.`);
  if (!/^## 출처\s*$/m.test(body)) errors.push('## 출처 절이 없습니다.');
  if (/\(여기에 내 말로/.test(body)) warns.push('아직 채우지 않은 내 정리 자리가 있습니다. 발행 전에 내 말로 채웁니다.');
  if (text.includes('·')) errors.push('가운뎃점(·)을 쓰지 않습니다.');
  if (text.includes('—')) errors.push('줄표(—)를 쓰지 않습니다.');
  if (/KNOT|노트 서비스/.test(text)) warns.push('서비스 이름은 소문자 knot 로 씁니다.');
  const marks = (body.match(/==[^=\n]+==/g) ?? []).length + (body.match(/\(\([^()\n]+\)\)/g) ?? []).length;
  if (marks > 4) warns.push(`손 표시(==, (( )))가 ${marks}곳입니다. 세 곳 안팎으로 줄입니다.`);

  const data = loadData();
  for (const m of body.matchAll(/https:\/\/vlmbuyd\.github\.io\/http-study\/#([^)\s]+)/g)) {
    const hash = m[1];
    const page = /^(?:u(\d+)\/)?p(\d+)$/.exec(hash);
    const unit = /^u(\d+)$/.exec(hash);
    if (page) {
      const no = Number(page[2]);
      const u = page[1] != null ? data.units[Number(page[1])] : findPage(data, no)?.unit;
      if (!u || !u.pages.some((p) => p[0] === no)) errors.push(`#${hash}: http-study 에 ${no}쪽이 없습니다.`);
    } else if (unit) {
      if (!data.units[Number(unit[1])]) errors.push(`#${hash}: 그런 절이 없습니다.`);
    } else warns.push(`#${hash}: 알아보지 못한 http-study 링크입니다. #u번호 나 #p쪽번호 로 씁니다.`);
  }

  for (const e of errors) console.log(`틀림  ${e}`);
  for (const w of warns) console.log(`살핌  ${w}`);
  if (!errors.length) console.log(`통과  질문 ${questions}개${warns.length ? `, 살필 것 ${warns.length}개` : ''}`);
  process.exitCode = errors.length ? 1 : 0;
}

function where(no) {
  const n = Number(no);
  const data = loadData();
  const hits = data.units.filter((u) => u.pages.some((p) => p[0] === n));
  if (!hits.length) return console.log(`${n}쪽은 스터디판에 없습니다.`);
  for (const u of hits) console.log(`${u.sec} ${u.title}  ${SITE}#u${u.u}  쪽 링크 ${SITE}#p${n}`);
}

function printPrompt() {
  process.stdout.write(fs.readFileSync(path.join(ROOT, 'skills/study-notes/prompts/chat-prompt.md'), 'utf8'));
}

/** 질문 하나가 끝날 때마다 기록을 쌓습니다. 정리할 때 이 파일을 읽어 노트를 씁니다. */
function log(topic, question, answer, mine = '', basis = '') {
  if (!topic || !question || !answer) throw new Error('쓰는 법: log <주제> "질문" "답 요약" ["내 정리"] ["근거"]');
  const dir = path.join(ROOT, 'content/drafts/study');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${topic}.log.md`);
  const head = fs.existsSync(file) ? '' : `# ${topic} 공부 기록\n\n블로그 노트로 정리하기 전까지 쌓아 두는 질문과 답입니다. 빌드에 들어가지 않습니다.\n`;
  const entry = [``, `## ${question}`, ``, `- 답 요약: ${answer}`, `- 내 정리: ${mine || '(아직 없음)'}`, `- 근거: ${basis || '(없음)'}`, ``].join('\n');
  fs.appendFileSync(file, head + entry);
  console.log(`기록했습니다: ${path.relative(ROOT, file)}`);
}

try {
  if (cmd === 'prompt') printPrompt();
  else if (cmd === 'log') log(...process.argv.slice(3));
  else if (cmd === 'check' && arg) check(arg);
  else if (cmd === 'where' && arg) where(arg);
  else if (cmd === 'sync-http-study') syncHttpStudy(arg);
  else {
    console.log('쓰는 법: note.mjs prompt | log <주제> "질문" "답" ["내 정리"] ["근거"] | check <노트.md> | where <쪽> | sync-http-study <http-study 경로>');
    process.exitCode = 2;
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
