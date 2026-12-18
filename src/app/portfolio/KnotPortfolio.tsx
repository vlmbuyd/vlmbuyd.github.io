import type { ReactNode } from 'react';
import ProjectLogo from '@/components/ProjectLogo';
import { getProjects } from '@/lib/content';
import { SITE } from '@/data/site';
import { sketchFigure, type SketchSpec } from '@/lib/visuals';
import CaseNav from './CaseNav';
import CaseReader from './CaseReader';
import rightsSketch from './sketches/workflow-rights.json';
import flowSketch from './sketches/workflow-flow.json';
import '@/styles/portfolio.css';

const chapters = [
  ['knot', '프로젝트 소개'],
  ['first-use', '첫 사용 경험 설계'],
  ['stream', '끊겨도 이어지는 답변'],
  ['errors', '실패를 안내하고 먼저 알기'],
  ['qa', 'QA를 지키는 관문'],
  ['workflow', '팀 AI 워크플로우'],
] as const;
type ChapterId = (typeof chapters)[number][0];
type CaseId = Exclude<ChapterId, 'knot'>;

const repo = 'https://github.com/woowacourse-teams/2026-knot';
const talk = 'https://www.youtube.com/watch?v=8iYymePD_sg';
const posts = {
  ep1: '/posts/knot-ep-1-모두의-일을-각자의-책임으로-나누기까지/',
  ep2: '/posts/knot-망한-회의-100번-하고-만든-서비스/',
  ep3: '/posts/팀-ai-워크플로우를-만들고-결정권을-나누기까지/',
  ep4: '/posts/사용자의-84는-어디서-떠났을까/',
};

type Brief = { problem: string; action: string; result: string };

/** 사례마다 문제, 해결, 결과를 먼저 보여 줍니다. 자세한 과정은 그 아래에 이어집니다. */
const briefs: Record<CaseId, Brief & { tag: string }> = {
  'first-use': {
    tag: '첫 문서를 연 사용자 9% → 26%',
    problem: '혼자 워크스페이스를 만든 사용자의 84%가 일주일 안에 첫 회의 문서를 한 번도 열지 않고 떠났습니다.',
    action: '퍼널로 멈춘 단계를 찾고, 녹음 버튼을 음성 입력으로 오해한 것을 확인해 버튼 모양과 첫 안내를 바꿨습니다.',
    result: '녹음 버튼을 누른 비율이 56%에서 70%로, 같은 기간 첫 문서를 연 사용자가 9%에서 26%로 늘었습니다.',
  },
  stream: {
    tag: '끊긴 답변을 중복 없이 이어 받기',
    problem: '화면은 연결이 끊기면 실패로 보여 줬지만 서버는 답변을 계속 만들고 있어, 다시 시도한 요청이 거절됐습니다.',
    action: 'fetch 스트림을 직접 읽고, 질문을 다시 보내는 대신 접수된 답변을 답변 ID로 다시 구독해 이어 받았습니다.',
    result: '끊긴 답변을 중복 생성 없이 이어 받고, 다른 대화에 다녀오거나 새로고침해도 이어서 보여 줍니다.',
  },
  errors: {
    tag: '알림에는 고칠 수 있는 결함만',
    problem: '모든 오류를 보내면 실제 장애가 묻혔고, 녹음이 서버에서 끝나도 응답이 정상이라 어디에도 남지 않았습니다.',
    action: '“화면이 이미 사용자에게 안내했는가”로 보고 여부를 정하고, 고칠 코드가 없는 결과는 Issue 대신 지표로 셌습니다.',
    result: '공개 베타 4일 동안 236건을 보고하고 865건을 걸러 냈고, 운영에서 끝난 녹음 440건이 모두 업로드된 것을 확인했습니다.',
  },
  qa: {
    tag: '핵심 여정 4개를 E2E로',
    problem: '단위 테스트 260여 개가 PR에서 한 번도 실행되지 않은 채, 승인 하나로 병합되고 있었습니다.',
    action: 'PR마다 테스트를 돌리는 CI 관문을 만들고, QA 항목 296개를 E2E, AI 에이전트 QA, 사람 확인으로 나눴습니다.',
    result: '핵심 사용자 여정 4개를 Playwright E2E 7개로 지키고, 10번 반복 실행에서 70번 모두 통과했습니다.',
  },
  workflow: {
    tag: '기능 제안 25건 중 21건을 팀원이',
    problem: '기획과 디자인 결정이 모두 저에게 몰려, 작은 문구 하나를 바꿀 때도 팀원들이 제 확인을 기다렸습니다.',
    action: '결정권을 나누고, 요청 한 문장이 요구사항부터 PR까지 이어지는 AI 워크플로우를 만들었습니다.',
    result: '도입 후 3주 동안 기능 제안 25건 중 21건을 팀원이 직접 썼고, 각 영역 팀원의 승인으로 PR이 병합됐습니다.',
  },
};

/** 화면 안 한 영역이 실패했을 때 보여 주는 안내의 형식을 다시 그린 작은 예시 */
function ErrorMock() {
  return (
    <span className="pf-mock" aria-hidden="true">
      <span className="pf-mock-line">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3L2.5 20h19L12 3z" />
          <path d="M12 10v4.5M12 17.4v.1" />
        </svg>
        목록을 불러오지 못했습니다
      </span>
      <span className="pf-mock-button">다시 시도</span>
    </span>
  );
}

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

/** /portfolio 첫 장에서 다섯 사례를 한눈에 보고 바로 건너갈 수 있게 합니다. */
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

function Steps({ items }: { items: [string, string][] }) {
  return (
    <ol className="pf-steps">
      {items.map(([heading, detail]) => (
        <li key={heading}>
          <strong>{heading}</strong>
          {detail}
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

/** 전후 비교가 없는 결과 숫자를 나란히 보여 줍니다. */
function Facts({ items }: { items: [string, string][] }) {
  return (
    <dl className="pf-facts-row">
      {items.map(([value, label]) => (
        <div key={label}>
          <dd className="mono">{value}</dd>
          <dt>{label}</dt>
        </div>
      ))}
    </dl>
  );
}

function Figure({ src, alt, caption, width = 1440, height = 900, screenOnly }: { src: string; alt: string; caption: string; width?: number; height?: number; screenOnly?: boolean }) {
  return (
    <figure className={screenOnly ? 'pf-screen pf-screen-only' : 'pf-screen'}>
      <img src={src} width={width} height={height} alt={alt} loading="lazy" />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/**
 * blog-visuals 설계도를 블로그 코드가 연필 손그림으로 그립니다. 색은 사이트 테마를 따릅니다.
 * 종이에서는 각 장이 A4 한 장에 들어가야 해서, 화면 그림처럼 웹 페이지에서만 보여 줍니다.
 */
function Sketch({ spec }: { spec: unknown }) {
  return <div className="pf-sketch pf-screen-only" dangerouslySetInnerHTML={{ __html: sketchFigure(spec as SketchSpec, { theme: 'site' }) }} />;
}

const roles = ['제품 기획', '화면 디자인', 'QA', 'SSE 탐색 개발', '오류 관측', 'AI 워크플로우'];

/** 사례마다 대표 숫자 하나. 누르면 그 사례로 바로 내려갑니다. */
const numberCases: [string, string, CaseId][] = [
  ['9% → 26%', '일주일 안에 첫 문서를 연 사용자', 'first-use'],
  ['9 / 10', '일부러 바꾼 상태 처리 분기를 잡아낸 테스트', 'stream'],
  ['865건', '공개 베타 4일 동안 알림에서 걸러 낸 오류', 'errors'],
  ['70 / 70', '핵심 여정 E2E를 10번 반복 실행해 통과한 횟수', 'qa'],
  ['21 / 25', '도입 후 3주 동안 팀원이 직접 쓴 기능 제안', 'workflow'],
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

function FirstUseSheet() {
  return (
    <Sheet
      id="first-use"
      title="회의 녹음 버튼이 채팅 음성 입력처럼 보인다면"
      refs={[
        ['퍼널 분석과 화면 비교 글', posts.ep4],
        ['knot을 기획한 과정 글', posts.ep2],
      ]}
    >
      <p className="pf-lead">
        공개 후 2주 동안 새로 만든 워크스페이스 69개 중 55개는 혼자 쓰는 공간이었습니다. 그래서 팀 사용보다 혼자 쓰는 첫 경험을 먼저 고치기로 했습니다.
      </p>
      <Figure src="/archive/knot/knot-home.webp" alt="회의와 문서가 모이는 knot 팀 홈 화면" caption="회의와 문서가 모이는 팀 홈. 기획과 화면 디자인을 맡아 직접 그렸습니다." />
      <h3>버튼을 누르기 직전에 어디를 봤을까?</h3>
      <p>
        화면 녹화를 보니 다른 곳을 누르다 떠난 사용자들은 먼저 채팅 입력칸을 눌렀습니다. 마이크 아이콘이 채팅 음성 입력처럼 보인다는 의견도 있었습니다.
      </p>
      <p>
        마이크 아이콘을 녹화 버튼에 자주 쓰는 빨간 원으로 바꾸고 ‘회의 녹음하기’ 안내를 더했습니다. 익숙해진 뒤에는 안내가 방해될 수 있어 처음 세 번 방문할
        때만 보여 줬습니다.
      </p>
      <Comparison
        labels={['공개 첫 주', '그다음 주']}
        rows={[
          ['녹음 버튼을 누른 비율', '56%', '70%'],
          ['첫 문서를 연 비율', '9%', '26%'],
        ]}
      />
      <p>
        두 집단의 규모가 작고 같은 시기에 다른 개선도 진행해서, 첫 문서를 연 비율이 오른 이유를 버튼 하나로 설명하지는 않습니다.
      </p>
      <h3>맞지 않은 가설도 기록했습니다</h3>
      <p>
        녹음 버튼을 누르고도 시작하지 못한 사용자 대부분이 마이크 권한 안내에서 멈췄습니다. 안내를 자세히 바꿨지만, 안내를 본 뒤 30분 안에 녹음을 시작한
        비율은 30%에서 19%로 오히려 낮아져 검증하지 못한 가설로 남겼습니다.
      </p>
      <aside>
        <strong>문서 생성 오류 가설을 기각한 이유</strong>문서를 받지 못한 녹음을 하나씩 열어 보니 모두 30초가 안 되거나 소리 없는 시험 녹음이었습니다. 그래서
        실제 회의 전에도 문서를 받아 볼 수 있는 첫 녹음 안내를 다음 과제로 정했습니다.
      </aside>
    </Sheet>
  );
}

function StreamSheet() {
  return (
    <Sheet
      id="stream"
      title="연결이 끊겨도 같은 답변을 이어 받으려면"
      refs={[
        ['SSE 파서', 555],
        ['요청 구분', 614],
        ['재시도 답변 미표시', 905],
        ['스트림 복구', 908],
      ]}
    >
      <p className="pf-lead">
        답변이 한 글자씩 나오다 멈췄습니다. 다시 시도를 누르자 서버는 이미 답변을 만들고 있다며 요청을 거절했습니다. 브라우저가 연결을 잃은 순간에도 서버는
        여전히 일하고 있었습니다.
      </p>
      <Figure src="/archive/knot/knot-chat.webp" alt="knot에서 팀의 결정에 관해 질문하고 답변과 출처를 확인하는 화면" caption="탐색 화면. 질문하면 답변이 한 글자씩 이어서 나오고, 근거가 된 문서가 함께 붙습니다." />
      <h3>질문을 다시 보내지 않고 접수된 답변을 다시 구독했습니다</h3>
      <p>
        EventSource는 본문과 헤더를 보낼 수 없어 fetch 스트림을 직접 읽었습니다. 파서, 스트림, 요청을 async generator 세 계층으로 나눠, 화면은 이벤트를 받기만
        하고 연결의 세부 사항은 몰라도 되게 했습니다.
      </p>
      <Steps
        items={[
          ['질문 접수', '답변 ID 보관'],
          ['연결 복구', '같은 ID로 다시 구독'],
          ['본문 복원', '누적 본문 교체 후 이어 쓰기'],
        ]}
      />
      <p>
        스트림이 끝난 이유를 완료, 중지, 실패, 취소, 끊김으로 나누고 끊김일 때만 1초 간격으로 최대 세 번 다시 연결합니다. 서버가 지금까지 쓴 본문을 보내면
        화면의 텍스트를 통째로 바꾸고 이후 조각만 붙여, 같은 문장이 두 번 나타나지 않습니다.
      </p>
      <p>이벤트 이력을 다시 받는 표준 방식 대신 저장된 본문으로 복구해서, 생성 진행 단계까지 되살리지는 않습니다. 복구 중에는 ‘답변 만드는 중’이라고만 표시합니다.</p>
      <h3>이전 요청의 늦은 실패가 새 답변을 덮지 않도록</h3>
      <p>
        저장된 대화는 TanStack Query에, 수신 중인 답변은 Zustand에 두었습니다. 상태를 바꾸기 직전에 요청마다 만든 AbortController가 현재 요청의 것인지 확인해,
        취소한 요청의 결과가 새 답변을 실패로 바꾸지 못하게 했습니다.
      </p>
      <aside>
        <strong>테스트가 숨기고 있던 차이</strong>실패한 답변을 다시 시도하면 실제 서버에서만 답변이 보이지 않았습니다. 목 서버가 재시도 응답을 첫 질문 모양으로
        돌려줘 차이를 숨기고 있었습니다. 상태 처리 분기 10개를 일부러 하나씩 바꿔 보니 테스트가 9개를 잡아냈습니다.
      </aside>
    </Sheet>
  );
}

function ErrorsSheet() {
  return (
    <Sheet
      id="errors"
      title="실패는 사용자에게 안내하고, 장애는 먼저 알도록"
      refs={[
        ['에러 화면과 Query 오류 기준', 884],
        ['요청 오류 보고 기준', 888],
        ['녹음 결과 지표', 916],
        ['다시 시도 안내', 1025],
      ]}
    >
      <p className="pf-lead">
        탐색 대화 목록을 불러오지 못하면 사용자는 빈 목록을 보고 대화가 없다고 생각했습니다. 반대로 개발자에게는 취소와 입력 검증 실패까지 모두 오류로 쌓여,
        정작 고쳐야 할 장애가 묻혔습니다.
      </p>
      <h3>실패의 범위에 따라 안내할 곳을 정했습니다</h3>
      <p>
        화면 전체를 그릴 수 없을 때만 오류 페이지를 그리고, 한 영역의 실패는 그 자리에 안내와 다시 시도를 두고, 사용자의 동작이 실패하면 토스트로 알리도록
        했습니다. 이 기준으로 아무 안내 없이 실패하던 조회 다섯 곳에 다시 시도를 붙였습니다.
      </p>
      <Steps
        items={[
          ['화면 전체', '오류 페이지'],
          ['한 영역', '그 자리에 안내와 다시 시도'],
          ['동작 실패', '토스트로 알림'],
        ]}
      />
      <figure className="pf-screen pf-mock-figure">
        <ErrorMock />
        <figcaption>한 영역이 실패했을 때의 안내 형식. 경고 아이콘과 한 줄 문구, 그 아래 다시 시도 버튼을 둡니다.</figcaption>
      </figure>
      <h3>화면이 이미 안내했는지로 보고를 정했습니다</h3>
      <p>
        모든 4xx를 버리면 앱이 API를 잘못 부른 계약 위반을 놓칩니다. 그래서 상태 코드 대신 “화면이 이미 사용자에게 안내했는가”로 보고 여부를 정하는 함수 하나를
        만들고, React 루트 오류, React Query 실패, catch 경로에 같은 기준을 적용했습니다.
      </p>
      <h3>고칠 코드가 없는 결과는 지표로 셌습니다</h3>
      <p>
        녹음 중 연결이 끊겨 서버가 녹음을 끝낸 일이 있었지만, 응답이 정상이라 어디에도 남지 않았습니다. 고칠 코드가 있는 결함은 Sentry Issue로, 사용자
        네트워크처럼 고칠 코드가 없는 결과는 Sentry 지표로 세기로 정하고 ADR로 남겼습니다.
      </p>
      <Facts
        items={[
          ['236건', '공개 베타 4일 동안 보고한 오류'],
          ['865건', '같은 기간 걸러 낸 오류'],
          ['440 / 440', '운영에서 끝난 녹음 중 업로드를 마친 녹음'],
        ]}
      />
      <aside>
        <strong>토큰이 함께 모이지 않도록</strong>초대 링크의 토큰이 주소에 담겨 있어서, 초대 화면에서는 세션 리플레이를 기록하지 않고 소스맵도 공개 배포물에
        남기지 않았습니다.
      </aside>
    </Sheet>
  );
}

function QaSheet() {
  return (
    <Sheet
      id="qa"
      title="QA에서 내린 판단이 다음 PR을 지키도록"
      refs={[
        ['테스트 CI 관문', 455],
        ['Storybook 미리보기', 445],
        ['한글 입력 버그', 711],
        ['knot-qa와 핵심 여정 E2E', 855],
      ]}
    >
      <p className="pf-lead">
        저는 전체 서비스 QA를 맡았습니다. 그런데 QA 시트에서 한 번 확인한 동작도 다음 PR에서 다시 깨질 수 있었고, 그때마다 누군가 같은 화면을 다시 눌러 봐야
        했습니다.
      </p>
      <h3>PR마다 테스트가 먼저 돌도록</h3>
      <p>
        GitHub Actions에 PR마다 단위, 통합 테스트를 실행하는 관문을 더했습니다. 프론트엔드가 바뀔 때만 실행해, 필수 검사로 걸어도 백엔드 PR이 막히지 않게
        했습니다. 기대값을 일부러 틀린 커밋으로 관문이 실패를 잡는지도 확인했습니다.
      </p>
      <h3>무엇을 검사하는지 다시 정했습니다</h3>
      <p>
        테스트가 돌기 시작하자 E2E 16개 중 4개가 47일 동안 깨져 있던 것이 드러났습니다. QA 항목 296개를 E2E, AI 에이전트 QA, 사람 확인으로 나누고, 테스트
        이름에 붙인 QA 항목 ID를 PR 본문과 대조했습니다.
      </p>
      <Steps
        items={[
          ['QA 시트', '항목마다 확인 방법 정하기'],
          ['구현', 'E2E를 먼저 쓰고 구현'],
          ['PR 관문', '관련 QA의 E2E 실행'],
        ]}
      />
      <Facts
        items={[
          ['4개', 'E2E로 지키는 핵심 사용자 여정'],
          ['70 / 70', 'E2E 7개를 10번 반복 실행해 통과'],
          ['7 / 7', '기능을 일부러 망가뜨렸을 때 실패한 E2E'],
        ]}
      />
      <aside>
        <strong>jsdom을 두 번 통과한 한글 입력 버그</strong>접힌 입력 영역에서 한글을 치면 첫 글자가 자모로 갈라졌습니다. 입력기는 키를 누르는 순간 커서가
        입력창 안에 있어야 조합을 시작하는데, 접힌 영역에는 입력창이 없었습니다. 이후 브라우저 밖에 걸친 동작은 사람이 확인하도록 QA 시트에 규칙을 더했습니다.
      </aside>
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
        ['겹치는 제안 멈추기', 1017],
        ['구현 의도 먼저 묻기', 1019],
        ['팀 AI 워크플로우 글', posts.ep3],
        ['결정권을 나눈 회고 글', posts.ep1],
        ['테코톡 발표', talk],
      ]}
    >
      <p className="pf-lead">
        제가 모든 화면을 살필수록 각 기능의 맥락을 가장 잘 아는 사람이 오히려 결정을 내리기 어려워졌습니다. 그래서 결정권과 제 작업 방식을 함께 나눴습니다.
      </p>
      <h3>어디까지 직접 결정해도 되는지 정했습니다</h3>
      <p>
        맡은 기능의 판단과 구현은 그 기능을 맡은 팀원이 정하고, 저는 서비스 전체의 기획 기준과 요구사항 변경, 마지막 PR 확인만 맡기로 했습니다. 결정 지점마다
        누가 정하는지 표로 나눠 팀 Figma에 남겼습니다.
      </p>
      <Sketch spec={rightsSketch} />
      <h3>요청 한 문장이 PR까지 이어지도록</h3>
      <p>
        기능 하나를 바꾸려면 요구사항, API 명세, Figma 시안, QA 시트, 이슈를 모두 고쳐야 했고, 그 순서는 저만 알고 있었습니다. 그 순서를 Claude Code 서브
        에이전트 여섯 개로 정리해, 누가 요청해도 같은 순서로 진행되게 했습니다.
      </p>
      <Sketch spec={flowSketch} />
      <p>
        구현에 맞춘 테스트를 막으려고 테스트는 구현 전에 요구사항만 보고 쓰게 했습니다. 단계마다 결과를 정해진 형식으로 돌려받아 Python 검증기가 확인하고, 기획을
        확정하기 전에는 노션, Figma, 이슈를 바꾸지 못하게 했습니다.
      </p>
      <h3 className="pf-screen-only">효과는 어디까지 말할 수 있을까</h3>
      <p className="pf-screen-only">
        실행마다 단계별 시간과 재시도 같은 기록을 PR 본문에 남기고, 같은 정의로 다시 잴 수 있는 측정 도구를 만들었습니다. 도입 전후 병합된 PR 316건을 다시 재
        보니 이렇게 바뀌었습니다.
      </p>
      <Comparison
        labels={['도입 전 230건', '도입 후 86건']}
        rows={[
          ['첫 커밋부터 병합까지 중앙값', '8.0시간', '3.3시간'],
          ['3시간 안에 병합된 PR', '30%', '49%'],
          ['가장 오래 걸린 10%의 PR', '57.4시간', '71.7시간'],
        ]}
      />
      <p>
        리드 타임은 도입 전부터 줄고 있었고 같은 시기에 매일 배포도 시작돼, 이 차이를 워크플로우만의 효과로 보지 않습니다. 오래 걸리는 PR은 오히려 더
        길어졌습니다.
      </p>
      <aside>
        <strong>기획과 개발을 나눠 맡은 결과</strong>도입 후 PR의 83%가 이 워크플로우로 열렸고, 3주 동안 올라온 기능 제안 25건 중 21건을 팀원들이 썼습니다.
        백엔드 팀원은 프론트엔드 화면을, 저는 백엔드 API를 구현해 각 영역 팀원의 승인으로 병합했습니다.
      </aside>
    </Sheet>
  );
}

const sheets: Record<CaseId, () => ReactNode> = {
  'first-use': FirstUseSheet,
  stream: StreamSheet,
  errors: ErrorsSheet,
  qa: QaSheet,
  workflow: WorkflowSheet,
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
 * knot 프로젝트 페이지 안에서는(embedded) 대표 숫자 아래에 다섯 사례를 이어 두고, 따라오는 목차로 오갈 수 있게 합니다.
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
            기능의 SSE 수신과 오류 관측을 만들고, 팀이 요청 한 문장으로 기획부터 PR까지 이어 가도록 AI 워크플로우를 설계했습니다.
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
          <h3 className="pf-cases-title">이 포트폴리오에서 보여 드릴 다섯 가지</h3>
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
