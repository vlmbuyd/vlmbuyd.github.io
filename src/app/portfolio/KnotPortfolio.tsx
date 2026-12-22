import type { ReactNode } from 'react';
import ProjectLogo from '@/components/ProjectLogo';
import Screen from '@/components/Screen';
import { getProjects } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import { SITE } from '@/data/site';
import { sketchFigure, type SketchSpec } from '@/lib/visuals';
import CaseNav from './CaseNav';
import CaseReader from './CaseReader';
import rightsSketch from './sketches/workflow-rights.json';
import flowSketch from './sketches/workflow-flow.json';
import streamResumeSketch from './sketches/stream-resume.json';
import structureSketch from './sketches/structure-layers.json';
import verifySketch from './sketches/verify-group.json';
import teamSketch from './sketches/team-owner.json';
import '@/styles/portfolio.css';

const chapters = [
  ['knot', '프로젝트 소개'],
  ['stream', '끊겨도 이어지는 답변'],
  ['structure', '변경 이유로 나눈 구조'],
  ['first-use', '첫 사용 경험 개선'],
  ['verify', '먼저 발견하는 검증'],
  ['workflow', '팀 AI 워크플로우'],
  ['team', '결정 책임과 역할'],
] as const;
type ChapterId = (typeof chapters)[number][0];
type CaseId = Exclude<ChapterId, 'knot'>;

const repo = 'https://github.com/woowacourse-teams/2026-knot';
const talk = 'https://www.youtube.com/watch?v=8iYymePD_sg';
const feedback = 'https://ajar-relish-001.notion.site/419b43517522800f8893f9401cfb357f';
const posts = {
  ep1: '/posts/knot-ep-1-모두의-일을-각자의-책임으로-나누기까지/',
  ep2: '/posts/knot-망한-회의-100번-하고-만든-서비스/',
  ep3: '/posts/팀-ai-워크플로우를-만들고-결정권을-나누기까지/',
  ep4: '/posts/사용자의-84는-어디서-떠났을까/',
  arch: '/posts/디자이너도-기획자도-믿지-않는-아키텍처/',
  hook: '/posts/한-곳에서만-쓰는-훅은-어디에-둘까/',
};

type Brief = { problem: string; action: string; result: string };

/** 사례마다 문제, 해결, 결과를 먼저 보여 줍니다. 자세한 과정은 그 아래에 이어집니다. */
const briefs: Record<CaseId, Brief & { tag: string }> = {
  stream: {
    tag: '중복 생성 없이 이어 받기',
    problem: '화면은 연결 끊김을 실패로 보여 줬지만 서버는 답변을 계속 만들고 있어, 다시 시도한 요청이 거절됐습니다.',
    action: 'fetch 스트림을 직접 읽고, 질문을 다시 보내는 대신 접수된 답변을 최대 세 번까지 다시 조회했습니다.',
    result: '끊긴 답변을 중복 생성 없이 이어 받고, 다른 대화에 다녀오거나 새로고침해도 이어서 보여 줍니다.',
  },
  structure: {
    tag: '패널을 옮겨도 내부 수정 0줄',
    problem: '시안과 화면 배치가 자주 바뀌어, 변경이 다른 코드로 번지지 않는 구조가 필요했습니다.',
    action: '코드의 위치를 사용 횟수가 아닌 변경 이유로 정하고, 기능 컴포넌트가 데이터를 직접 조회하게 했습니다.',
    result: '답변 근거 패널을 공통 레이아웃으로 옮길 때 패널 내부와 조회 로직은 한 줄도 고치지 않았습니다.',
  },
  'first-use': {
    tag: '첫 문서를 연 사용자 9% → 26%',
    problem: '혼자 워크스페이스를 만든 사용자의 84%가 첫 문서를 한 번도 열지 않고 떠났습니다.',
    action: '퍼널로 멈춘 단계를 찾고, 녹음 버튼을 음성 입력으로 오해한 것을 확인해 버튼 모양과 첫 안내를 바꿨습니다.',
    result: '녹음 버튼을 누른 비율은 56%에서 70%로, 같은 기간 첫 문서까지 연 사용자는 9%에서 26%로 늘었습니다.',
  },
  verify: {
    tag: '실패한 PR 5건을 병합 전에 수정',
    problem: '테스트는 직접 실행해야만 돌았고, 연결이 한 번 끊겨도 오류가 API마다 쌓여 실제 장애를 가려내기 어려웠습니다.',
    action: '실패하면 병합할 수 없는 검사를 만들고, 놓치던 오류는 보고하고 겹치는 오류는 원인별로 묶었습니다.',
    result: '도입 뒤 집계한 프론트엔드 PR 76개 중 검사에 실패한 5건을 모두 고친 뒤 병합했습니다.',
  },
  workflow: {
    tag: '기능 제안 25건 중 21건을 팀원이',
    problem: '기획과 디자인 결정이 모두 저에게 몰려, 제 확인을 기다리는 동안 팀의 작업이 멈췄습니다.',
    action: '결정권을 나누고, 요청 한 문장이 요구사항부터 PR까지 이어지는 AI 워크플로우를 만들었습니다.',
    result: 'PR 생성부터 병합까지 걸린 시간의 중앙값이 7.5시간에서 2.4시간으로 줄었고, 기능 제안 25건 중 21건을 팀원이 썼습니다.',
  },
  team: {
    tag: '묻지 않고 문서에서 확인',
    problem: '다섯 명이 모든 것을 함께 정해 회의가 끝나지 않았고, 정한 내용을 끝까지 확인할 책임자도 없었습니다.',
    action: '반대했던 결정권자 제안을 다시 꺼내 팀을 설득하고, 말없이 챙기던 일에 역할과 이름을 붙였습니다.',
    result: '결정된 내용을 문서에서 바로 확인할 수 있어, 팀원들이 따로 묻지 않고 맡은 개발을 진행하게 됐습니다.',
  },
};

function BriefRow({ brief }: { brief: Brief }) {
  return (
    <dl className="pf-brief">
      <div>
        <dt>문제</dt>
        <dd>{brief.problem}</dd>
      </div>
      <div>
        <dt>해결</dt>
        <dd>{brief.action}</dd>
      </div>
      <div className="pf-brief-result">
        <dt>결과</dt>
        <dd>{brief.result}</dd>
      </div>
    </dl>
  );
}

const caseIds = chapters.slice(1).map(([id]) => id) as CaseId[];
const labelOf = (id: ChapterId) => chapters.find(([anchor]) => anchor === id)![1];
const caseNo = (id: CaseId) => `0${caseIds.indexOf(id) + 1}`;
/** 사례의 과정을 글로 길게 풀어 둔 페이지. 본문 순서(content/projects/knot.md)와 사례 순서를 맞춥니다. */
const partRef = (id: CaseId): Ref => ['이 사례를 긴 글로 읽기', `/projects/knot/${caseNo(id)}/`];

/** /portfolio 첫 장에서 여섯 사례를 한눈에 보고 바로 건너갈 수 있게 합니다. */
function CaseIndex() {
  return (
    <ol className="pf-cases">
      {caseIds.map((id) => (
        <li key={id}>
          <a href={`#${id}`} data-ph="portfolio_case" data-ph-section={id}>
            <span className="pf-case-text">
              <span className="pf-case-no mono">{caseNo(id)}</span>
              <span className="pf-case-label">{labelOf(id)}</span>
              <strong>{briefs[id].tag}</strong>
              <span className="pf-case-problem">{briefs[id].problem}</span>
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

type Ref = [string, string | number];

function Sheet({ id, title, children, refs }: { id: ChapterId; title?: string; children: ReactNode; refs: Ref[] }) {
  const i = chapters.findIndex(([anchor]) => id === anchor);
  const brief = id === 'knot' ? undefined : briefs[id];
  return (
    <section id={id} className="pf-sheet" aria-label={chapters[i][1]}>
      <div className="pf-folio">
        <span>knot &nbsp;/&nbsp; {chapters[i][1]}</span>
        <span>
          {SITE.name} &nbsp; 0{i + 1} / 0{chapters.length}
        </span>
      </div>
      {id !== 'knot' && (
        <p className="pf-eyebrow">
          <span className="mono">사례 {caseNo(id)}</span>
          {chapters[i][1]}
        </p>
      )}
      {title && <h2>{title}</h2>}
      {brief && <BriefRow brief={brief} />}
      {children}
      <footer>
        {refs.map(([label, link]) => {
          const pr = typeof link === 'number';
          const internal = !pr && link.startsWith('/');
          return (
            <a
              key={label}
              className={pr ? 'pf-ref' : 'pf-ref pf-ref--read'}
              href={pr ? `${repo}/pull/${link}` : link}
              {...(internal ? {} : { target: '_blank', rel: 'noopener' })}
            >
              {label}
              {pr && ` #${link}`} <span aria-hidden="true">{internal ? '→' : '↗'}</span>
            </a>
          );
        })}
      </footer>
    </section>
  );
}

function Steps({ items, arrow = true }: { items: [string, string][]; arrow?: boolean }) {
  return (
    <ol className="pf-steps">
      {items.map(([heading, detail]) => (
        <li key={heading}>
          <strong>{heading}</strong>
          {detail}
          {arrow && (
            <svg width="36" height="22" viewBox="0 0 36 22" aria-hidden="true">
              <path
                d="M3 13Q12 9 33 11M24 4L33 11 23 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#pencil)"
              />
            </svg>
          )}
        </li>
      ))}
    </ol>
  );
}

function Comparison({ rows, labels, head = '비교 항목' }: { rows: [string, string, string][]; labels: [string, string]; head?: string }) {
  return (
    <div className="pf-compare-wrap">
      <table className="pf-compare">
        <thead>
          <tr>
            <th scope="col">{head}</th>
            {labels.map((t) => (
              <th key={t} scope="col">
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, a, b]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 바탕까지 그려진 그림이라 상자를 덧씌우지 않습니다. 종이에서는 A4 한 장에 맞추려고 뺍니다. */
function Figure({ src, alt, caption, width, height }: { src: string; alt: string; caption: string; width: number; height: number }) {
  return (
    <figure className="pf-screen pf-screen--plain pf-screen-only">
      <img src={src} width={width} height={height} alt={alt} loading="lazy" />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** 실제 화면을 움직이는 그림으로 보여 줍니다. 화면에 들어오면 소리 없이 되풀이해 재생합니다. */
function Movie({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure className="pf-movie pf-screen-only">
      <Screen src={src} alt={alt} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** 팀원이 남긴 말을 그대로 옮깁니다. */
function Quote({ when, children }: { when: string; children: ReactNode }) {
  return (
    <figure className="pf-quote">
      <blockquote>“{children}”</blockquote>
      <figcaption>
        {when}{' '}
        <a href={feedback} target="_blank" rel="noopener">
          원문 <span aria-hidden="true">↗</span>
        </a>
      </figcaption>
    </figure>
  );
}

/** 훑어볼 때는 접어 두고, 더 알고 싶은 사람만 펼쳐 읽는 자리입니다. */
function Deep({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="pf-deep pf-screen-only">
      <summary>
        <span className="pf-deep-tag">더 깊이</span>
        <span className="pf-deep-title">{title}</span>
      </summary>
      <div className="pf-deep-body">{children}</div>
    </details>
  );
}

async function Code({ children }: { children: string }) {
  const { html } = await renderMarkdown('```ts\n' + children + '\n```');
  return <div className="prose pf-code" dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * blog-visuals 설계도를 블로그 코드가 연필 손그림으로 그립니다. 색은 사이트 테마를 따릅니다.
 * 종이에서는 각 장이 A4 한 장에 들어가야 해서, 화면 그림처럼 웹 페이지에서만 보여 줍니다.
 */
function Sketch({ spec }: { spec: unknown }) {
  return <div className="pf-sketch pf-screen-only" dangerouslySetInnerHTML={{ __html: sketchFigure(spec as SketchSpec, { theme: 'site' }) }} />;
}

const roles = ['제품 기획', '화면 디자인', '탐색 기능 개발', '디자인 시스템', 'QA', 'AI 워크플로우'];

/** 사례마다 대표 숫자 하나. 누르면 그 사례로 바로 내려갑니다. */
const numberCases: [string, string, CaseId][] = [
  ['9 / 10', '일부러 바꾼 상태 처리 분기를 잡아낸 테스트', 'stream'],
  ['0줄', '패널을 옮기며 고친 패널 내부 코드', 'structure'],
  ['9% → 26%', '첫 문서까지 연 사용자', 'first-use'],
  ['5 / 76', '검사가 막아 고친 뒤 병합한 PR', 'verify'],
  ['7.5 → 2.4시간', 'PR 생성부터 병합까지 걸린 시간의 중앙값', 'workflow'],
  ['3가지', '회의를 끝내기 전에 확인하는 항목', 'team'],
];

function KeyNumbers() {
  return (
    <ul className="pf-numbers" aria-label="숫자로 보는 결과">
      {numberCases.map(([value, label, id]) => (
        <li key={id}>
          <a href={`#${id}`} data-ph="portfolio_number" data-ph-section={id}>
            <span className="pf-numbers-case">
              <span className="mono">{caseNo(id)}</span> {labelOf(id)}
            </span>
            <span className="pf-numbers-value mono">{value}</span>
            <span className="pf-numbers-label">{label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Summary() {
  return (
    <div className="pf-summary">
      <ul className="pf-roles" aria-label="맡은 역할">
        {roles.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <dl className="pf-stats">
        {numberCases.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="mono">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 사례로 다루지 않았지만 화면과 사용 경험을 다듬은 일 */
const otherWork: [string, number[]][] = [
  ['탭을 옮길 때 화면이 순간이동하거나 깜빡이지 않도록 탭 전환 모션을 설계했습니다.', [882]],
  ['모달, 팝오버, 메뉴, 독에 열림과 닫힘 애니메이션을 더했습니다.', [757]],
  ['태블릿과 모바일에서도 레이아웃이 깨지지 않도록 반응형으로 다듬었습니다.', [897]],
  ['서비스 주소에 공개 랜딩 페이지를 만들고, 기술 소개 장면을 더했습니다.', [709, 975]],
];

function OtherWork() {
  return (
    <section className="pf-other" aria-labelledby="pf-other-title">
      <h3 id="pf-other-title">그 밖에 화면과 경험을 다듬은 일</h3>
      <ul>
        {otherWork.map(([text, prs]) => (
          <li key={text}>
            <span>{text}</span>
            {prs.map((n) => (
              <a key={n} href={`${repo}/pull/${n}`} target="_blank" rel="noopener" className="mono">
                #{n}
              </a>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

function StreamSheet() {
  return (
    <Sheet
      id="stream"
      title="연결이 끊겨도 같은 답변을 이어 받으려면"
      refs={[
        ['수신 상태 설계', 614],
        ['끊긴 답변 이어 받기', 908],
        partRef('stream'),
      ]}
    >
      <p className="pf-lead">
        답변이 한 글자씩 나오다 멈췄습니다. 다시 시도를 누르자 서버는 이미 답변을 만들고 있다며 요청을 거절했습니다. 브라우저가 연결을 잃은 순간에도 서버는
        여전히 일하고 있었습니다.
      </p>
      <Movie
        src="/archive/knot/knot-answer-resume.mp4"
        alt="답변을 받다가 연결이 끊긴 뒤, 질문을 다시 보내지 않고 같은 답변을 이어 받는 knot 탐색 화면"
        caption="연결이 끊긴 뒤 같은 답변을 이어 받는 화면입니다. 목 서버로 끊김을 재현했고, 위쪽 색 표시는 설명을 위해 덧붙였습니다."
      />
      <h3>질문은 한 번만 보내고 답변만 다시 조회했습니다</h3>
      <p>
        질문을 다시 보내면 답변이 중복으로 만들어집니다. 그래서 스트림이 끝난 이유를 완료, 중지, 실패, 취소, 끊김으로 나누고, <b>끊김일 때만</b> 접수된 답변을
        GET 스트림으로 최대 세 번까지 다시 조회했습니다.
      </p>
      <Sketch spec={streamResumeSketch} />
      <h3>저장된 대화와 받는 중인 답변을 나눴습니다</h3>
      <p>
        저장된 대화는 React Query, 받는 중인 답변은 Zustand가 맡습니다. Context는 답변 글자가 올 때마다 그 값을 읽는 컴포넌트를 모두 다시 렌더링해서
        제외했습니다.
      </p>
      <h3>이전 요청의 늦은 실패가 새 답변을 덮었습니다</h3>
      <p>
        새 질문을 보내면, 취소한 이전 요청의 늦은 결과가 <b>새 답변을 실패로 덮어쓰는 경쟁 조건</b>이 있었습니다. 요청마다 만든 AbortController를 식별자로
        사용해, 현재 요청의 결과만 상태에 반영했습니다.
      </p>
      <h3>일부러 망가뜨려 테스트를 확인했습니다</h3>
      <p>
        상태 처리 분기 열 곳을 하나씩 일부러 바꿔 보니 테스트가 아홉 곳을 잡아냈고, 놓친 한 곳은 테스트를 보강했습니다. 이제 다른 대화에 다녀오거나
        새로고침해도 답변을 이어서 보여 줍니다.
      </p>
      <aside>
        <strong>포기한 것</strong>이벤트 이력을 다시 받는 표준 방식 대신 저장된 답변 본문으로 복구합니다. 지난 진행 단계까지는 되살리지 못해, 복구 중에는
        ‘답변 만드는 중’이라고만 표시합니다.
      </aside>
      <Deep title="코드로 보는 스트림 읽기와 타입 설계">
        <h4>EventSource 대신 fetch 스트림을 직접 읽은 이유</h4>
        <p>
          EventSource는 요청 본문과 헤더를 보낼 수 없습니다. 첫 질문은 본문과 CSRF 토큰을 함께 보내야 해서 fetch 스트림을 직접 파싱했습니다. 한글 한 글자나
          이벤트 하나가 조각 경계에서 잘려 들어올 수 있어, 디코더 상태를 유지하고 남은 문자열을 버퍼에 모았습니다.
        </p>
        <Code>{`const { done, value } = await reader.read();

// stream: true 여야 한글처럼 여러 바이트인 글자가 조각 경계에서 깨지지 않습니다.
const chunk = done
  ? \`\${decoder.decode()}\\n\\n\`
  : decoder.decode(value, { stream: true });

const parsed = parseSseEvents({ buffer, chunk });
buffer = parsed.buffer;`}</Code>
        <h4>상태를 바꾸기 직전에 현재 요청인지 확인합니다</h4>
        <Code>{`const isCurrent = (controller: AbortController) =>
  get().controller === controller;

applyEvent: (controller, event) => {
  if (!isCurrent(controller)) return;
  set(reduceSearchStreamEvent(get(), event));
},`}</Code>
        <h4>이벤트 타입은 요청 함수에서 추론합니다</h4>
        <p>이벤트 타입을 따로 적지 않고 요청 함수에서 추론한 뒤, 이벤트 이름으로 좁혀 데이터를 다뤘습니다. 응답 모양이 바뀌면 쓰는 곳에서 바로 타입 오류가 납니다.</p>
        <Code>{`export type SearchAnswerStage = Extract<
  SearchAnswerStreamEvent,
  { event: "progress" }
>["data"]["stage"];`}</Code>
      </Deep>
    </Sheet>
  );
}

function StructureSheet() {
  return (
    <Sheet
      id="structure"
      title="시안이 바뀌어도 기능 코드는 그대로 두려면"
      refs={[
        ['디자이너도 기획자도 믿지 않는 아키텍처', posts.arch],
        ['한 곳에서만 쓰는 훅은 어디에 둘까', posts.hook],
        partRef('structure'),
      ]}
    >
      <p className="pf-lead">
        제품 방향을 찾는 단계라 시안과 화면 배치가 자주 바뀌었습니다. 이전 프로젝트에서 파일 유형별 구조와 FSD를 모두 써 봤지만, 새 파일을 만들 때마다 “이걸
        어디에 둬야 하지?”를 다시 고민했습니다. 구조보다 <b>위치를 판단할 기준</b>이 먼저 필요했습니다.
      </p>
      <h3>몇 번 쓰는지가 아니라 무엇 때문에 바뀌는지로 나눴습니다</h3>
      <p>
        개발을 시작하기 전부터 팀원들과 논의해 기준을 정했습니다. pages는 화면 배치만 맡고, 도메인과 데이터는 기능 컴포넌트가 직접 조회합니다. 그래서 화면
        배치가 바뀌어도 기능 컴포넌트는 고치지 않아도 됩니다.
      </p>
      <Sketch spec={structureSketch} />
      <Figure src="/archive/knot/home-sections.webp" width={1800} height={1162} alt="홈 화면을 pages, widgets, features로 나눈 모습" caption="홈 화면을 나눈 모습. pages는 위치만 정하고 카드마다 자기 데이터를 조회합니다." />
      <h3>패널을 옮겨도 패널 코드는 그대로였습니다</h3>
      <p>
        답변의 근거를 보여 주는 ‘찾은 기록’ 패널을 탐색 페이지에서 공통 레이아웃으로 옮겼습니다. 패널은 어느 답변의 기록을 보여 줄지 props가 아니라 주소에서
        읽습니다. 놓는 곳만 바꾸면 됐고, <b>패널 내부와 조회 로직은 한 줄도 고치지 않았습니다.</b>
      </p>
      <Movie
        src="/archive/knot/knot-evidence-panel.mp4"
        alt="답변 아래 버튼을 누르면 주소의 messageId가 바뀌고, 오른쪽 찾은 기록 패널이 그 답변의 문서를 보여 주는 화면"
        caption="버튼은 주소만 바꾸고, 패널은 주소를 읽어 스스로 조회합니다. 위쪽 주소 표시는 설명을 위해 덧붙였습니다."
      />
      <aside>
        <strong>대신 감수한 것</strong>기능 컴포넌트가 데이터를 직접 조회하니, 테스트와 Storybook에도 라우터와 서버 캐시 환경을 갖춰야 합니다. 그래도 리뷰에서
        “어디서 쓰나요?” 대신 “무엇 때문에 바뀌나요?”를 묻게 됐습니다.
      </aside>
      <Deep title="패널을 옮긴 구조와 코드">
        <Figure src="/archive/knot/panel-move.webp" width={1800} height={1316} alt="찾은 기록 패널이 탐색 페이지 안에서 워크스페이스 레이아웃 오른쪽으로 옮겨진 전후 구조" caption="옮기기 전과 후. SearchEvidenceList는 자리만 바뀌었습니다." />
        <p>패널은 props를 받지 않습니다. 워크스페이스와 대화는 주소에서, 근거 문서는 훅에서 읽습니다. 그래서 어느 페이지나 레이아웃에 놓아도 똑같이 동작합니다.</p>
        <Code>{`export default function SearchEvidenceList() {
  const { workspaceId = "" } = useParams();
  const { conversationId } = useConversationId();
  const { evidences } = useOpenedSearchEvidences({ conversationId });

  if (evidences.length === 0) return null;
  // ...
}`}</Code>
      </Deep>
    </Sheet>
  );
}

function FirstUseSheet() {
  return (
    <Sheet
      id="first-use"
      title="회의 녹음 버튼이 채팅 음성 입력처럼 보인다면"
      refs={[
        ['사용자의 84%는 어디서 떠났을까', posts.ep4],
        partRef('first-use'),
      ]}
    >
      <p className="pf-lead">
        공개 후 2주 동안 만들어진 워크스페이스 69개 중 55개(80%)는 혼자 쓰는 공간이었습니다. 그래서 팀 사용보다 <b>혼자 쓰는 첫 경험</b>을 먼저 고치기로
        했습니다.
      </p>
      <Figure src="/archive/knot/first-use-funnel.webp" width={1896} height={824} alt="혼자 쓰는 사용자 100명 가운데 단계마다 남은 사람 수를 나타낸 퍼널. 녹음 버튼 누르기에서 38명이 떠났습니다." caption="혼자 쓰는 사용자 100명을 기준으로, 일주일 안에 단계마다 남은 사람 수. 녹음 버튼에서 가장 크게 줄었습니다." />
      <h3>버튼을 누르기 직전에 어디를 봤을까요?</h3>
      <p>
        화면 녹화를 보니 떠난 사용자들은 녹음 버튼 대신 채팅 입력칸을 먼저 눌렀습니다. “녹음 버튼이 음성 입력처럼 보인다”는 피드백도 있었습니다. 마이크 아이콘을
        녹화 버튼에 흔히 쓰는 빨간 원으로 바꾸고, 첫 안내에 ‘회의 녹음하기’를 넣었습니다.
      </p>
      <Figure src="/archive/knot/record-button.webp" width={1896} height={1216} alt="바꾸기 전과 후의 녹음 버튼" caption="바꾸기 전과 후의 녹음 버튼. 말풍선이 새로 넣은 첫 안내입니다." />
      <h3>결과는 같은 퍼널로 다시 쟀습니다</h3>
      <Comparison
        labels={['공개 첫 주', '그다음 주']}
        rows={[
          ['녹음 버튼을 누른 비율', '56%', '70%'],
          ['첫 문서까지 연 비율', '9%', '26%'],
        ]}
      />
      <p>
        두 집단의 규모가 작고 같은 시기에 다른 개선도 함께 배포했습니다. 그래서 전체 상승을 버튼 하나의 효과로 단정하지 않았습니다.
      </p>
      <h3>틀린 가설도 결과로 남겼습니다</h3>
      <p>
        마이크 권한 안내를 자세히 바꿨지만, 안내를 본 뒤 30분 안에 녹음을 시작한 비율은 30%에서 19%로 오히려 낮아졌습니다. 검증에 실패한 가설로
        기록했습니다.
      </p>
      <aside>
        <strong>문서 생성 오류 가설을 기각한 이유</strong>문서를 받지 못한 녹음을 하나씩 열어 보니 모두 30초가 안 되거나 소리 없는 시험 녹음이었습니다. 그래서
        실제 회의 전에도 문서를 받아 볼 수 있는 첫 녹음 안내를 다음 과제로 정했습니다.
      </aside>
      <Deep title="단계마다 달라진 두 주의 퍼널">
        <Figure src="/archive/knot/first-use-weeks.webp" width={1896} height={884} alt="공개 첫 주와 그다음 주에 혼자 시작한 사용자의 단계별 퍼널 비교" caption="공개 첫 주와 그다음 주에 혼자 시작한 사용자의 퍼널" />
        <p>원인을 찾기 전에 단계마다 기대하는 비율과, 개선됐다고 판단할 기준부터 정했습니다. 그다음 발견, 가설, 관찰, 개선, 결과의 순서로 한 단계씩 확인했습니다.</p>
      </Deep>
    </Sheet>
  );
}

function VerifySheet() {
  return (
    <Sheet
      id="verify"
      title="깨진 코드와 놓친 오류를 먼저 발견하려면"
      refs={[
        ['병합 검사', 455],
        ['놓친 오류 보고', 845],
        ['보고 기준', 888],
        ['한글 입력', 711],
        partRef('verify'),
      ]}
    >
      <p className="pf-lead">
        테스트는 누군가 직접 실행해야만 돌았습니다. 오류 알림은 반대로 너무 많았습니다. 연결이 한 번만 끊겨도 API마다 오류가 쌓여, 실제 장애를 가려내기
        어려웠습니다.
      </p>
      <h3>실패한 코드는 병합할 수 없게 했습니다</h3>
      <p>
        PR마다 단위, 통합 테스트를 자동으로 실행하고 필수 검사로 등록했습니다. 프론트엔드가 바뀌지 않은 PR에서는 테스트 단계만 건너뛰어, 백엔드 PR이 막히지
        않습니다. 도입 뒤 집계한 프론트엔드 PR 76개 중 <b>검사에 실패한 5건을 모두 고친 뒤 병합했습니다.</b>
      </p>
      <h3>놓치던 오류는 보고하고, 겹치는 오류는 묶었습니다</h3>
      <p>
        토큰 재발급 실패처럼 코드가 잡고 넘어가 기록되지 않던 실패 다섯 곳을 Sentry로 보고했습니다. 응답을 받지 못한 실패는 원인별로 한 건으로 묶고, 시간
        초과만 API마다 나눴습니다.
      </p>
      <Sketch spec={verifySketch} />
      <h3>테스트를 통과한 뒤에도 다시 나타난 한글 입력 오류</h3>
      <p>
        접힌 입력창에서 바로 글자를 치면 ‘안’이 ‘ㅇㅏㄴ’으로 갈라졌습니다. 한글은 키를 누르는 순간 커서가 입력창 안에 있어야 조합되는데, 접힌 상태에는
        입력창이 없었습니다. 보이지 않는 입력창을 미리 두고 글자가 들어오면 그대로 펼치게 고쳤습니다.
      </p>
      <Movie
        src="/archive/knot/knot-hangul-dock.mp4"
        alt="접힌 입력창에서 바로 한글을 치면 첫 글자부터 조합되며 입력창이 펼쳐지는 화면"
        caption="접힌 입력창에서 바로 ‘지난 회의 결론’을 치는 화면입니다. 목 서버에서 한글 조합 입력을 재현했습니다."
      />
      <aside>
        <strong>사람이 확인할 것도 정했습니다</strong>이 오류는 테스트를 통과한 뒤에도 실제 브라우저에서 다시 나타났습니다. 그래서 테스트로 재현할 수 없는
        동작은 사람이 직접 확인하도록 나눴습니다.
      </aside>
      <Deep title="오류를 묶는 기준과 재전송 제한">
        <h4>응답이 없는 실패는 원인으로, 시간 초과는 API로 묶습니다</h4>
        <Code>{`if (networkReason === "timeout") return [method, path, networkReason];
if (networkReason) return [NETWORK_FINGERPRINT, networkReason];`}</Code>
        <h4>403을 모두 다시 보내지 않습니다</h4>
        <p>
          모든 403에서 토큰을 다시 받아 요청을 재전송하고 있었습니다. CSRF 토큰 오류를 뜻하는 코드일 때만 한 번 더 보내도록 좁혔습니다.
        </p>
        <h4>테스트가 정말 지키는지 확인했습니다</h4>
        <p>새로 보고하는 실패마다 핵심 줄을 되돌려 보고, 그때 해당 테스트만 실패하는 것을 확인했습니다.</p>
      </Deep>
    </Sheet>
  );
}

function WorkflowSheet() {
  return (
    <Sheet
      id="workflow"
      title="제가 자리를 비워도 팀이 일을 이어 가려면"
      refs={[
        ['knot-feature 도입', 910],
        ['팀 AI 워크플로우 글', posts.ep3],
        ['테코톡 발표', talk],
        partRef('workflow'),
      ]}
    >
      <p className="pf-lead">
        기획과 디자인 결정이 모두 저에게 몰려, 제 확인을 기다리는 동안 팀의 작업이 멈췄습니다. 결정을 혼자 맡고 있던 제가 병목이었습니다.
      </p>
      <Quote when="도입 전에 받은 피드백">함께 분담할 수 있는 작업은 팀원들에게 적극적으로 위임해도 좋을 것 같습니다.</Quote>
      <h3>결정권부터 나눴습니다</h3>
      <p>
        요구사항 변경만 기획 담당이 확정하고, 기능의 판단과 구현은 그 기능을 가장 잘 아는 담당 팀원이 맡도록 했습니다.
      </p>
      <Sketch spec={rightsSketch} />
      <h3>요청 한 문장이 PR까지 이어지게 했습니다</h3>
      <p>
        기능 하나를 바꾸려면 요구사항, API 명세, Figma 시안, QA 시트, 이슈를 모두 고쳐야 했고, 그 순서는 저만 알고 있었습니다. 그 순서를 Claude Code 서브
        에이전트 여섯 개로 정리했습니다. 문서 갱신과 구현은 AI가, <b>기획 확정과 PR 승인은 사람이</b> 맡습니다.
      </p>
      <Sketch spec={flowSketch} />
      <h3>팀원이 기획부터 직접 제안하기 시작했습니다</h3>
      <Comparison
        labels={['도입 전', '도입 후']}
        rows={[
          ['PR 생성부터 병합까지 중앙값', '7.5시간', '2.4시간'],
          ['첫 커밋부터 병합까지 중앙값', '8.0시간', '3.3시간'],
          ['3시간 안에 병합된 PR', '30%', '49%'],
        ]}
      />
      <p>
        도입 후 3주 동안 올라온 기능 제안 25건 중 <b>21건을 팀원이 썼습니다.</b> 백엔드 팀원은 프론트엔드 화면을, 저는 백엔드 API를 구현해 각 영역 팀원의
        승인으로 병합했습니다.
      </p>
      <Quote when="도입 후에 받은 피드백">기획까지 주도성을 팀원에게 준 것 덕분에 정말 많이 성장할 수 있었다.</Quote>
      <Deep title="측정한 방법과 감수한 것">
        <h4>수치를 이렇게 쟀습니다</h4>
        <p>
          PR 생성부터 병합까지는 도입 전 240건과 도입 후 80건, 첫 커밋부터 병합까지와 3시간 안에 병합된 비율은 도입 전 230건과 도입 후 86건을 비교했습니다. 재기
          시작하는 시점이 다른 두 지표라 함께 적었습니다.
        </p>
        <p>
          리드 타임은 도입 전부터 줄고 있었고 같은 시기에 매일 배포도 시작돼, 이 차이를 워크플로우만의 효과로 보지 않습니다. 가장 오래 걸린 10%의 PR은 57.4시간에서
          71.7시간으로 오히려 길어졌습니다.
        </p>
        <h4>기다리는 시간이 새로 생겼습니다</h4>
        <p>작은 변경도 제안과 확정을 거쳐야 합니다. 그래도 PR을 반려하고 되돌리는 비용보다 작다고 판단했습니다.</p>
        <h4>구현에 맞춘 테스트를 막았습니다</h4>
        <p>테스트는 구현하기 전에 요구사항만 보고 쓰게 했습니다.</p>
        <Figure src="/archive/knot/two-days.webp" width={1896} height={1530} alt="배포 직전 이틀 동안 기획, 디자인, 개발, QA를 오가며 한 일의 목록" caption="워크플로우를 만들기 전, 배포 직전 이틀 동안 제가 한 일입니다." />
      </Deep>
    </Sheet>
  );
}

function TeamSheet() {
  return (
    <Sheet
      id="team"
      title="끝나지 않는 회의를 끝낼 수 있게 하려면"
      refs={[
        ['모두의 일을 각자의 책임으로 나누기까지', posts.ep1],
        ['망한 회의 100번 하고 만든 서비스', posts.ep2],
        partRef('team'),
      ]}
    >
      <p className="pf-lead">
        다섯 명이 모든 것을 함께 정하다 보니 회의가 끝나지 않았습니다. 겨우 합의해도 다음 날 서로 다르게 이해하고 있었고, 정한 내용을 끝까지 확인할 책임자도
        없었습니다.
      </p>
      <Sketch spec={teamSketch} />
      <h3>반대했던 제안을 제가 다시 꺼냈습니다</h3>
      <p>
        처음에 결정권자를 두자는 제안이 나왔을 때는 저도 반대했습니다. 그 제안을 다시 꺼내 팀을 설득했고, 의견은 누구나 내되 <b>기획과 제품의 최종 결정은 제가
        책임지기로</b> 했습니다. 혼자 정할 수 있는 안건은 기준을 세워 먼저 결정하고, 내용과 이유를 문서로 공유했습니다.
      </p>
      <h3>말없이 챙기던 일에 이름을 붙였습니다</h3>
      <Steps
        items={[
          ['스크럼 마스터', '데일리 스크럼과 일정 관리'],
          ['회고 주도', '매일 체크아웃과 주간 회고'],
          ['회의 주도', '안건별 시간과 회의록'],
        ]}
        arrow={false}
      />
      <p>
        다음 날 회의록 맨 위에 녹음 여부, 진행 시간, 완료 조건 체크리스트가 생겼습니다. 결정된 내용은 문서에서 바로 확인할 수 있어, 팀원들이 따로 묻지 않고 맡은
        개발을 진행하게 됐습니다.
      </p>
      <Quote when="함께한 팀원의 피드백">
        회의를 깔끔하게 이끌어 준 덕분에 꼭 필요한 회의만 열게 됐고, 회의마다 무엇을 논의해야 하는지가 명확했다.
      </Quote>
    </Sheet>
  );
}

const sheets: Record<CaseId, () => ReactNode> = {
  stream: StreamSheet,
  structure: StructureSheet,
  'first-use': FirstUseSheet,
  verify: VerifySheet,
  workflow: WorkflowSheet,
  team: TeamSheet,
};

/** 사례 끝에서 위로 올라가지 않고 이전, 다음 사례로 넘어갑니다. */
function CasePager({ id }: { id: CaseId }) {
  const i = caseIds.indexOf(id);
  const prev = caseIds[i - 1];
  const next = caseIds[i + 1];
  return (
    <nav className="pf-pager" aria-label="이전, 다음 사례">
      {prev ? (
        <a href={`#${prev}`} className="pf-pager-prev" data-ph="portfolio_pager" data-ph-section={prev}>
          <span className="pf-pager-dir">← 이전 사례</span>
          <span className="pf-pager-label">{labelOf(prev)}</span>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a href={`#${next}`} className="pf-pager-next" data-ph="portfolio_pager" data-ph-section={next}>
          <span className="pf-pager-dir">다음 사례 →</span>
          <span className="pf-pager-label">{labelOf(next)}</span>
        </a>
      ) : (
        <a href="#portfolio" className="pf-pager-next" data-ph="portfolio_pager" data-ph-section="top">
          <span className="pf-pager-dir">처음으로 ↑</span>
          <span className="pf-pager-label">사례 목록 다시 보기</span>
        </a>
      )}
    </nav>
  );
}

/**
 * knot 포트폴리오. /portfolio 에서는 표지부터 모든 사례를 차례로 보여 주고(PDF로도 뽑습니다),
 * knot 프로젝트 페이지 안에서는(embedded) 대표 숫자 아래에 여섯 사례를 이어 두고, 따라오는 목차로 오갈 수 있게 합니다.
 */
export default function KnotPortfolio({ embedded = false }: { embedded?: boolean }) {
  const project = getProjects().find((p) => p.id === 'knot')!.data;

  if (embedded) {
    return (
      <div className="portfolio portfolio--embedded wrap">
        <KeyNumbers />
        <CaseReader cases={caseIds.map((id) => ({ id, no: caseNo(id), label: labelOf(id), tag: briefs[id].tag }))}>
          {caseIds.map((id) => {
            const Body = sheets[id];
            return (
              <div className="pf-case" key={id}>
                <Body />
                <CasePager id={id} />
              </div>
            );
          })}
        </CaseReader>
        <OtherWork />
      </div>
    );
  }

  return (
    <div className="portfolio wrap">
      <CaseNav chapters={chapters} />
      <article className="pf-body">
        <Sheet
          id="knot"
          refs={[
            ['서비스', 'https://knoted.kr'],
            ['저장소', repo],
            ['테코톡 발표', talk],
            ['GitHub', SITE.links.github],
            [SITE.links.email, `mailto:${SITE.links.email}`],
          ]}
        >
          <div className="pf-signature">
            <ProjectLogo id="knot" className="pf-logo" />
            <span>knot</span>
          </div>
          <h1>
            회의에서 내린 결정,
            <br />
            다시 찾을 수 있을까요?
          </h1>
          <p className="pf-lead">
            “우리 그때 왜 그렇게 하기로 했더라?” 회의 날짜는 잊어도 무엇을 논의했는지는 기억합니다. knot은 회의 녹음에서 팀이 내린 결정을 찾아 주제별로
            정리합니다. 궁금한 점을 물으면 답변과 함께 근거가 된 문서를 보여 줍니다.
          </p>
          <figure className="pf-screen pf-cover">
            <img src="/archive/knot/knot-chat.webp" width="1440" height="900" alt="knot에서 팀의 결정에 관해 질문하고 답변과 출처를 확인하는 화면" />
          </figure>
          <h3>{SITE.role} 김예안</h3>
          <p>
            다섯 명이 함께 만든 서비스에서 제품 기획과 화면 디자인을 맡아 방향을 정했고, 전체 서비스 QA를 책임졌습니다. 개발에서는 대화로 문서를 찾는 탐색
            기능의 SSE 수신과 검증 체계를 만들고, 팀이 요청 한 문장으로 기획부터 PR까지 이어 가도록 AI 워크플로우를 설계했습니다.
          </p>
          <Summary />
          <dl className="pf-facts">
            <div>
              <dt>기간</dt>
              <dd>{project.period}</dd>
            </div>
            <div>
              <dt>팀 구성</dt>
              <dd>우아한테크코스, 프론트엔드 3명과 백엔드 2명</dd>
            </div>
            <div>
              <dt>기술</dt>
              <dd>{project.stack.join(', ')}</dd>
            </div>
          </dl>
          <h3 className="pf-cases-title">이 포트폴리오에서 보여 드릴 여섯 가지</h3>
          <CaseIndex />
          <OtherWork />
        </Sheet>
        {caseIds.map((id) => {
          const Body = sheets[id];
          return <Body key={id} />;
        })}
      </article>
    </div>
  );
}
