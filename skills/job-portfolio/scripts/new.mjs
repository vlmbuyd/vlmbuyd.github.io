/**
 * 새 회사의 지원 포트폴리오 초안을 만듭니다.
 *   npm run apply:new -- toss --company 토스 --position "Frontend Developer" --jd https://... [--from base]
 * 고를 수 있는 사례와 질문을 주석으로 함께 적어 둡니다. 초안(draft: true)은 개발 서버에서만 보입니다.
 */
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { getProjects, projectParts } from '../../../src/lib/content.ts';
import { BLANK } from './check.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));

/** 지금 쓸 수 있는 사례를 모두 읽어 옵니다. 프로젝트 파일에 사례(flow)를 더하면 여기에도 저절로 나옵니다. */
export function availableCases() {
  return getProjects().flatMap((p) => projectParts(p).parts.filter((x) => x.flow.length > 0).map((x) => ({ ref: `${p.id}/${x.slug}`, ...x })));
}

/** 함께 보여 줄 수 있는 논의 기록 */
export const availableTalks = () => getProjects().flatMap((p) => p.data.talks.map((t) => ({ ref: `${p.id}/${t.id}`, ...t })));

export function draft({ company, position, jd, from }) {
  const tail = from.slice(from.search(/^(moreTitle|more):/m));
  const talks = availableTalks().map((t) => `# ${t.ref}  [${t.kind}] ${t.title}`).join('\n');
  const intro = from.slice(from.search(/^headline:/m), from.search(/^(fit|cases):/m));
  const list = availableCases()
    .map((c) => [`# ${c.ref}  [${c.short}] ${c.title}`, `#   ${c.numbers.map((n) => `${n.value} ${n.label}`).join(', ')}`, ...c.questions.map((q) => `#   - ${q.title}`)].join('\n'))
    .join('\n');
  return `---
draft: true # 다 쓰면 지웁니다. 지우기 전에는 배포되지 않습니다.
company: ${JSON.stringify(company)}
position: ${JSON.stringify(position)}
jd: ${JSON.stringify(jd)}
# 이 회사 공식 로고 심볼을 blog-visuals 로 연필 낙서로 다시 그려 art 에 적습니다. 관리 카드, 상세 페이지, PDF 표지가 같은 그림을 씁니다.
# art: { motif: 낙서이름, color: 색연필 }
# 이 회사에 내는 이력서의 첫 문장, 소개와 같은 말로 맞춥니다.
${intro}# want 는 공고 문장을 그대로 옮긴 메모이고 화면에는 나오지 않습니다. title 은 한 일을 짧은 문장으로, answer 는 이미 한 일로만 답하고 [말](주소)로 근거를 겁니다. 근거가 없는 항목은 적지 않습니다.
fit:
  - want: "${BLANK} 공고 문장"
    title: "${BLANK} 한 일"
    answer: "${BLANK} 한 일과 결과"
    cases: [knot/03]
# 이력서와 같은 순서로 서너 개를 고릅니다. angle 은 이 회사가 볼 점을 앞에 둔 한 문단, deep 은 PDF 에 함께 실을 질문입니다.
cases:
  - ref: knot/03
    angle: "${BLANK} 이 회사에 먼저 보여 줄 점"
# 고를 수 있는 사례와 질문
${list}
# 회의와 코드 리뷰에서 비교하고 결정한 기록. 공고가 묻는 것에 맞춰 두세 개를 고릅니다.
talks: []
${talks}
${tail}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: v, positionals: [id] } = parseArgs({
    allowPositionals: true,
    options: { company: { type: 'string' }, position: { type: 'string' }, jd: { type: 'string' }, from: { type: 'string', default: 'base' } },
  });
  if (!id || !/^[a-z0-9-]+$/.test(id) || !v.company || !v.position || !v.jd) {
    console.error('쓰는 법: npm run apply:new -- <영문 주소> --company <회사> --position <직무> --jd <공고 주소> [--from base]');
    process.exit(1);
  }
  const file = `${root}content/applications/${id}.md`;
  if (fs.existsSync(file)) {
    console.error(`이미 있습니다: content/applications/${id}.md`);
    process.exit(1);
  }
  fs.writeFileSync(file, draft({ ...v, from: fs.readFileSync(`${root}content/applications/${v.from}.md`, 'utf8') }));
  console.log(`초안을 만들었습니다: content/applications/${id}.md\n미리 보기: npm run dev 뒤에 /portfolio/${id}/\n검사: npm run apply:check -- ${id}`);
}
