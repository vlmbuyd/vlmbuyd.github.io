#!/usr/bin/env node
/**
 * study-notes 스킬의 도구.
 *
 *   node skills/study-notes/scripts/note.mjs check <노트.md>          노트 형식 검사
 *   node skills/study-notes/scripts/note.mjs where <쪽 번호>          그 쪽이 들어 있는 절과 링크
 *   node skills/study-notes/scripts/note.mjs sync-http-study <경로>    http-study 저장소에서 쪽수표를 다시 만들기
 *   node skills/study-notes/scripts/note.mjs start <범위...>             공부 시작: 범위의 책 본문을 읽고, 편집기 링크와 기록 파일을 알려 줌
 *   node skills/study-notes/scripts/note.mjs read <범위...>              범위의 책 본문(교정본, AI 카드, 쪽 표시 포함)만 출력
 *       범위: u2, 2.1, 3장, 'URL과 상대 경로' 처럼. 여러 개를 함께 줄 수 있음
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
// 브라우저 확장, 채팅 AI 가 자바스크립트 없이 읽을 수 있도록 절마다 글자만 뽑아 블로그에 함께 올리는 자리
const TEXT_DIR = path.join(ROOT, 'public/study-notes/http');
const TEXT_URL = 'https://vlmbuyd.github.io/study-notes/http/';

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

async function syncHttpStudy(repo) {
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

  process.env.HTTP_STUDY_DIR = repo;
  const site = await loadStudySite();
  fs.rmSync(TEXT_DIR, { recursive: true, force: true });
  fs.rmSync(path.join(TEXT_DIR, '..', 'http-book.md'), { force: true });
  fs.mkdirSync(TEXT_DIR, { recursive: true });
  site.META.forEach((_, i) => fs.writeFileSync(path.join(TEXT_DIR, `u${i}.md`), unitText(site, i)));
  // 채팅 AI 프로젝트(ChatGPT 프로젝트나 GPT, Claude 프로젝트)에 지식 파일로 한 번 올려 두는 책 한 권짜리 파일
  const book = [
    '# HTTP 완벽 가이드 스터디판 본문 (공부 짝 지식 파일)',
    '',
    `절마다 \`# u번호\` 제목으로 시작한다. 쪽 링크는 ${SITE}#p쪽번호, 절 링크는 ${SITE}#u번호.`,
    '',
    ...site.META.map((_, i) => unitText(site, i)),
  ].join('\n');
  fs.writeFileSync(path.join(TEXT_DIR, '..', 'http-book.md'), book);
  console.log(`절마다 읽기용 글 ${site.META.length}개를 ${path.relative(ROOT, TEXT_DIR)} 에 적었습니다. 주소: ${TEXT_URL}u번호.md`);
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

/* ── 책 본문 읽기 ──
 * 스터디판 페이지(site/index.html)에 들어 있는 교정된 본문과 AI 카드를 꺼냅니다.
 * 내 컴퓨터에 http-study 저장소가 있으면(블로그 옆 폴더, 또는 HTTP_STUDY_DIR) 그 파일을, 없으면 공개 사이트를 읽습니다.
 */
async function loadStudySite() {
  const local = [process.env.HTTP_STUDY_DIR, path.join(ROOT, '../http-study'), path.join(ROOT, '../../http-study')]
    .filter(Boolean)
    .map((d) => path.join(d, 'site/index.html'))
    .find((f) => fs.existsSync(f));
  const html = local ? fs.readFileSync(local, 'utf8') : await (await fetch(SITE)).text();
  const get = (name) => {
    const m = new RegExp(`const ${name}=(.*?);\\n`).exec(html);
    if (!m) throw new Error(`스터디판에서 ${name} 를 찾지 못했습니다. ${local ?? SITE}`);
    return JSON.parse(m[1]);
  };
  return { META: get('META'), HTML: get('HTML'), NOTES: get('NOTES'), from: local ?? SITE };
}

const unescapeHtml = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
function toText(html) {
  return unescapeHtml(
    html
      .replace(/<button class="pg"[^>]*>[\s\S]*?(\d+)쪽<\/button>/g, ' [$1쪽] ')
      .replace(/<section class="ai-card[^"]*"[^>]*>/g, '\n> [스터디판 AI 카드] ')
      .replace(/<\/section>/g, '\n')
      .replace(/<code>/g, '`').replace(/<\/code>/g, '`')
      .replace(/<\/(p|li|h\d|pre|div|tr|figcaption)>/g, '\n')
      .replace(/<br\s*\/?>/g, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

function pickUnits(META, args) {
  const out = new Set();
  for (const raw of args) {
    const a = raw.trim();
    const u = /^u(\d+)$/i.exec(a);
    const ch = /^(\d+)장$/.exec(a);
    const sec = /^(\d+)\.(\d+)/.exec(a);
    META.forEach((m, i) => {
      if (u && i === Number(u[1])) out.add(i);
      else if (ch && (m.sec === `${ch[1]}장` || m.sec.startsWith(`${ch[1]}.`))) out.add(i);
      else if (sec && m.sec.split(/[–~-]/)[0].startsWith(`${sec[1]}.`) && sec[1] === m.sec.split('.')[0] && (() => {
        const [lo, hi] = m.sec.split(/[–~]/).map((x) => x.trim());
        const v = (x) => x.split('.').map(Number);
        const cmp = (x, y) => { for (let k = 0; k < Math.max(x.length, y.length); k++) { const d = (x[k] ?? 0) - (y[k] ?? 0); if (d) return d; } return 0; };
        const t = v(a);
        return cmp(t, v(lo)) >= 0 && cmp(t.slice(0, v(hi ?? lo).length), v(hi ?? lo)) <= 0;
      })()) out.add(i);
      else if (!u && !ch && !sec && a.length >= 2 && (m.title.includes(a) || a.includes(m.title))) out.add(i);
    });
  }
  return [...out].sort((x, y) => x - y);
}

/** 한 절의 본문을 AI 가 읽기 좋은 글자로. read 출력과 public/study-notes/http/u번호.md 가 같은 모양입니다. */
function unitText({ META, HTML, NOTES }, i) {
  const m = META[i];
  const out = [`# u${i} ${m.sec} ${m.title} (${m.p0}~${m.p1}쪽)`, '', `스터디판: ${SITE}#u${i}`, `쪽 링크: ${SITE}#p쪽번호`, ''];
  if (NOTES[i]) out.push('## 스터디판이 덧붙인 지금 기준', '', toText(NOTES[i]), '');
  out.push('## 책 본문 ([N쪽] 은 그 쪽이 시작하는 자리)', '', toText(HTML[i]), '');
  return out.join('\n');
}

async function read(args, { quiet = false } = {}) {
  if (!args.length) throw new Error('범위를 주세요. 예: read u2 u3, read 2.1 3.1, read "URL과 상대 경로"');
  const { META, HTML, NOTES, from } = await loadStudySite();
  const units = pickUnits(META, args);
  if (!units.length) throw new Error(`그런 범위를 찾지 못했습니다. 절 목록은 skills/study-notes/references/http-study.md 에 있습니다.`);
  if (!quiet) console.log(`<!-- 출처: ${from} -->`);
  for (const i of units) console.log('\n' + unitText({ META, HTML, NOTES }, i));
  return units.map((i) => ({ u: i, ...META[i] }));
}

/** 공부 시작: 다음 노트 번호와 편집기 링크, 기록 파일을 알려 주고 범위의 본문을 출력합니다. */
async function start(args) {
  const posts = [];
  for (const dir of ['content/posts/study', 'content/drafts/study']) {
    const d = path.join(ROOT, dir);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) if (f.endsWith('.md') && !f.endsWith('.log.md')) posts.push({ f, text: fs.readFileSync(path.join(d, f), 'utf8') });
  }
  const orders = posts.filter((p) => /^series:\s*network\s*$/m.test(p.text)).map((p) => Number(/^seriesOrder:\s*(\d+)/m.exec(p.text)?.[1] ?? 0));
  const next = Math.max(0, ...orders) + 1;
  const prefix = `http-${String(next).padStart(2, '0')}-`;
  const topic = `${prefix.slice(0, -1)}`;
  const q = new URLSearchParams({ new: '', category: 'study', series: 'network', seriesOrder: String(next), motif: 'network', color: 'sky', slugPrefix: prefix });
  const units = await read(args, { quiet: true });
  console.log(`\n---\n# 공부 준비\n`);
  console.log(`- 범위: ${units.map((u) => `${u.sec} ${u.title} (${u.p0}~${u.p1}쪽)`).join(', ')}`);
  console.log(`- 노트 번호: 네트워크 시리즈 ${next}번째 (파일 이름 앞머리 ${prefix})`);
  console.log(`- 블로그에 메모 시작: https://vlmbuyd.github.io/studio/write/?${q.toString()}`);
  console.log(`- 질문 기록: node skills/study-notes/scripts/note.mjs log ${topic} "질문" "답 요약" ["내 정리"] ["근거"]`);
  console.log(`- 스터디판: ${units.map((u) => `${SITE}#u${u.u}`).join(' ')}`);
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
  if (cmd === 'start') await start(process.argv.slice(3));
  else if (cmd === 'read') await read(process.argv.slice(3));
  else if (cmd === 'prompt') printPrompt();
  else if (cmd === 'log') log(...process.argv.slice(3));
  else if (cmd === 'check' && arg) check(arg);
  else if (cmd === 'where' && arg) where(arg);
  else if (cmd === 'sync-http-study') await syncHttpStudy(arg);
  else {
    console.log('쓰는 법: note.mjs start <범위...> | read <범위...> | prompt | log <주제> "질문" "답" ["내 정리"] ["근거"] | check <노트.md> | where <쪽> | sync-http-study <http-study 경로>');
    process.exitCode = 2;
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
