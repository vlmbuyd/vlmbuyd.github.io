/**
 * 회사별 지원 포트폴리오(content/applications/<회사>.md)를 검사합니다.
 *   npm run apply:check            모든 파일
 *   npm run apply:check -- daangn  한 파일
 * 막음: 없는 사례나 질문, 프로젝트 파일에 없는 숫자, 전화번호, 채우지 않은 자리, 쓰지 않기로 한 문장 부호
 * 논의 기록(talks)은 프로젝트 파일에서 함께 봅니다. 팀원 이름이 원문에 남았는지는 사람이 읽어 확인합니다.
 * 살펴볼 것: PDF 에서 넘치기 쉬운 긴 문단, 사례로 이어지지 않은 답, 사례 수
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { resolveApplication } from '../../../src/lib/applications.ts';
import { applicationSchema, storySchema } from '../../../src/lib/schema.ts';
import { SHARE_NOTES, SHARE_PROJECTS, SHARE_TALKS } from '../../../src/data/shares.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dir = root + 'content/applications/';
export const applicationIds = () => fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));

/** 새 초안의 채울 자리. new.mjs 가 넣고, 남아 있으면 검사가 막습니다. */
export const BLANK = '[채우기]';

const read = (folder) =>
  fs.readdirSync(root + folder, { recursive: true }).filter((f) => String(f).endsWith('.md')).map((f) => fs.readFileSync(root + folder + '/' + f, 'utf8')).join('\n');

/** 숫자와 바로 뒤의 단위(69개, 7.5시간, 84%). 단위가 다르면 다른 사실로 봅니다. */
export const figures = (text) => [...text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?(%|[가-힣]{1,2})?/g)].map((m) => ({ all: m[0].trim(), n: m[1].replace(/,+$/, ''), unit: m[2] ?? '' }));

const hasFigure = (source, { n, unit }) => {
  const num = n.replace(/[.,]/g, (c) => '\\' + c);
  const alt = unit === '%' ? '\\s?%' : unit ? `\\s?${unit[0]}` : '';
  return new RegExp(`(?<![\\d.,])${num}${alt}(?!\\d)`).test(source);
};

/** 답에 건 링크([말](주소))에서 화면에 보이는 말만 남깁니다. */
const shown = (text) => text.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1');

const PHONE = /01[016-9][-.\s]?\d{3,4}[-.\s]?\d{4}|\+82/;

export function checkText(id, data) {
  const errors = [];
  const warnings = [];
  const mine = [
    ['headline', data.headline],
    ...data.intro.flatMap((x, i) => [x.title, x.body].map((t) => [`intro ${i + 1}`, t])),
    ...data.fit.map((x, i) => [`fit ${i + 1}`, `${x.title}\n${shown(x.answer)}`]),
    ...data.cases.map((x) => [`cases ${x.ref}`, x.angle ?? '']),
    ['moreLead', data.moreLead ?? ''],
    ...data.more.map((x) => {
      const known = SHARE_PROJECTS[x.ref];
      return [`more ${x.ref}`, [x.what ?? known?.what, x.did ?? known?.did, known?.number?.value].filter(Boolean).join('\n')];
    }),
    ...data.shares.talks.map((x) => [`shares ${x}`, `${SHARE_TALKS[x].title}\n${SHARE_TALKS[x].body}`]),
    ...data.shares.notes.map((x) => [`shares ${x}`, SHARE_NOTES.lines[x].line]),
  ];

  const everything = JSON.stringify(data);
  if (PHONE.test(everything)) errors.push('전화번호가 있습니다. 이력서에만 적고 공개 페이지에는 넣지 않습니다.');
  if (everything.includes(BLANK)) errors.push(`채우지 않은 자리(${BLANK})가 남아 있습니다.`);
  for (const [at, text] of mine) {
    if (/[·—–]/.test(text)) errors.push(`${at}: 가운뎃점이나 줄표가 있습니다. "${text.slice(0, 40)}"`);
    if (/\bKnot\b|\bKNOT\b/.test(text)) errors.push(`${at}: 서비스 이름은 소문자 knot 로 적습니다.`);
  }

  // 숫자는 프로젝트 파일에 있는 것만 씁니다. 회사마다 숫자가 달라지면 면접에서 설명할 수 없습니다.
  const refs = [...new Set([...data.cases.map((c) => c.ref.split('/')[0]), ...data.more.map((m) => m.ref)])];
  const allProjects = refs.map((r) => fs.readFileSync(`${root}content/projects/${r}.md`, 'utf8')).join('\n');
  const everywhere = () => allProjects + read('content/activities') + read('content/posts/article');
  for (const [at, text] of mine) {
    const source = at.startsWith('shares') ? everywhere() : allProjects;
    for (const f of figures(text)) if (!hasFigure(source, f)) errors.push(`${at}: "${f.all}" 이(가) 프로젝트 파일에 없습니다. 근거를 먼저 content/projects 에 적습니다.`);
  }

  data.fit.forEach((f, i) => {
    if (f.cases.length === 0) warnings.push(`fit ${i + 1}: 이어지는 사례가 없습니다.`);
    const { length } = shown(f.answer);
    if (length > 190) warnings.push(`fit ${i + 1}: 답이 ${length}자입니다. 세 문장 안쪽으로 줄이면 표가 한눈에 읽힙니다.`);
  });
  data.cases.forEach((c) => {
    if ((c.angle?.length ?? 0) > 190) warnings.push(`cases ${c.ref}: angle 이 ${c.angle.length}자입니다.`);
  });
  if (data.company && data.cases.length > 5) warnings.push(`사례가 ${data.cases.length}개입니다. 회사별 페이지는 공고에 맞는 서너 개에서 다섯 개가 읽기 좋습니다.`);
  if (data.company && data.talks.length > 3) warnings.push(`논의 기록이 ${data.talks.length}개입니다. 회사별 페이지에는 두세 개가 읽기 좋습니다.`);
  if (data.company && data.fit.length === 0) warnings.push('fit 이 비어 있습니다. 공고가 묻는 순서대로 한 일을 적으면 읽는 사람이 바로 판단할 수 있습니다.');
  if (data.company && !data.jd) warnings.push('jd(공고 주소)가 없습니다.');
  return { id, errors, warnings };
}

export function checkApplication(id) {
  const parsed = applicationSchema.safeParse(matter(fs.readFileSync(`${dir}${id}.md`, 'utf8')).data);
  if (!parsed.success) return { id, errors: parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`), warnings: [] };
  const data = parsed.data;
  try {
    resolveApplication({ id, data, body: '' });
  } catch (e) {
    return { id, errors: [e.message], warnings: [] };
  }
  const result = checkText(id, data);
  if (data.logo && !fs.existsSync(`${root}public${data.logo}`)) result.errors.push(`logo: public${data.logo} 파일이 없습니다. 공식 로고 파일을 먼저 넣거나 logo 를 비워 둡니다.`);
  if (data.company && !data.draft && !data.art?.motif) result.errors.push('art: 회사 공식 로고 심볼을 연필 낙서로 다시 그려 art 에 적어 주세요.');
  if (data.art?.motif) {
    const doodles = JSON.parse(fs.readFileSync(`${root}src/data/doodles.json`, 'utf8'));
    if (!doodles[data.art.motif]) result.errors.push(`art: ${data.art.motif} 낙서가 src/data/doodles.json 에 없습니다.`);
  }
  return { ...result, draft: data.draft };
}

/** 개발자가 아닌 분께 보여 주는 소개와 이력서(content/profiles/story.md). 숫자는 프로젝트, 활동, 글에 적힌 것만 씁니다. */
export function checkStory(source = fs.readFileSync(`${root}content/profiles/story.md`, 'utf8')) {
  const parsed = storySchema.safeParse(matter(source).data);
  const id = 'story';
  if (!parsed.success) return { id, errors: parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`), warnings: [] };
  const errors = [];
  if (PHONE.test(source)) errors.push('전화번호가 있습니다. 직접 낼 PDF 에만 --phone 으로 넣습니다.');
  const { works, more, can, craft, startup, path, ...about } = parsed.data;
  // 글의 날짜(2025-07-07)도 기간(2025.07)의 근거로 봅니다.
  const places = (read('content/activities') + read('content/posts')).replace(/(\d{4})-(\d{2})-\d{2}/g, '$1.$2');
  const project = (ref) => {
    const file = `${root}content/projects/${ref}.md`;
    if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
    errors.push(`${ref}: content/projects 에 없는 프로젝트입니다.`);
    return '';
  };
  const parts = [
    ['소개', about, read('content/projects')],
    ...[...works, ...more].map(({ ref, ...x }) => [ref, x, project(ref)]),
    ...can.map(({ href, ...x }) => [x.title, x, places + read('content/projects')]),
    ...craft.map(({ href, ...x }) => [x.title, x, read('content/projects')]),
    ['창업', startup, places + read('content/projects')],
    ...path.map(({ href, ...x }) => [x.title, x, places + read('content/projects') + fs.readFileSync(`${root}src/data/resume.ts`, 'utf8')]),
  ];
  const words = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => (k === 'src' ? [] : words(v))) : []);
  for (const [at, x, facts] of parts)
    for (const text of words(x)) {
      if (/[·—–]/.test(text)) errors.push(`${at}: 가운뎃점이나 줄표가 있습니다. "${text.slice(0, 40)}"`);
      if (/\bKnot\b|\bKNOT\b/.test(text)) errors.push(`${at}: 서비스 이름은 소문자 knot 로 적습니다.`);
      for (const f of figures(text)) if (!hasFigure(facts, f)) errors.push(`${at}: "${f.all}" 의 근거를 찾지 못했습니다.`);
    }
  return { id, errors, warnings: [] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : [...applicationIds(), 'story'];
  let bad = false;
  for (const id of ids) {
    const { errors, warnings, draft } = id === 'story' ? checkStory() : checkApplication(id);
    console.log(`\n${id}${draft ? ' (초안, 배포하지 않음)' : ''}: ${errors.length ? `막음 ${errors.length}개` : '통과'}`);
    errors.forEach((e) => console.log('  막음  ' + e));
    warnings.forEach((w) => console.log('  살펴볼 것  ' + w));
    bad ||= errors.length > 0;
  }
  if (bad) process.exitCode = 1;
}
