import type { ReactNode } from 'react';
import ProjectLogo from '@/components/ProjectLogo';
import { getProjects } from '@/lib/content';
import { SITE } from '@/data/site';
import CaseNav from './CaseNav';
import CaseTabs from './CaseTabs';
import '@/styles/portfolio.css';

const chapters = [
  ['knot', '프로젝트 소개'],
  ['stream', '끊겨도 이어지는 답변'],
  ['errors', '실패를 안내하는 화면'],
  ['first-use', '첫 사용 경험 설계'],
  ['workflow', '팀 AI 워크플로우'],
  ['qa', 'QA를 지키는 관문'],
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
  stream: {
    tag: '끊겨도 같은 답변을 이어 받기',
    problem: '연결이 끊긴 뒤 다시 시도하면 서버가 이미 답변을 만들고 있다며 거절했습니다.',
    action: '질문 전송과 답변 수신을 나누고, 답변 ID로 다시 구독해 이어 썼습니다.',
    result: '연결이 끊겨도 최대 세 번 다시 연결해, 같은 답변을 문장 중복 없이 이어 받습니다.',
  },
  errors: {
    tag: '조용히 실패하던 다섯 곳에 안내를',
    problem: '목록을 불러오지 못해도 빈 화면만 남았고, 연결이 한 번 끊기면 화면의 API 수만큼 오류 Issue가 쌓였습니다.',
    action: '실패를 화면 전체, 한 영역, 잠깐 알림의 세 단계로 나눠 안내하고, 오류 보고는 원인별로 묶었습니다.',
    result: '안내 없이 실패하던 조회 다섯 곳에 다시 시도를 붙였고, 연결이 끊기면 원인마다 Issue 하나만 생깁니다.',
  },
  'first-use': {
    tag: '첫 문서 9% → 26%',
    problem: '혼자 시작한 사람 중 84%가 일주일 안에 첫 회의 문서를 열지 않았습니다.',
    action: '퍼널로 멈춘 곳을 찾고, 녹음 버튼을 녹화용 빨간 원으로 바꾸고 처음 세 번만 안내를 보여 줬습니다.',
    result: '녹음 버튼을 누른 비율이 56%에서 70%로, 첫 문서를 연 비율이 9%에서 26%로 올랐습니다.',
  },
  workflow: {
    tag: '기능 제안 25건 중 21건을 팀원이',
    problem: '작은 문구 하나를 바꿀 때도 팀원들이 제 결정을 기다렸습니다.',
    action: '결정권을 나누고, 요청 한 문장이 요구사항부터 PR까지 이어지는 AI 워크플로우를 만들었습니다.',
    result: '기획 문서를 연결한 PR이 240건 중 1건에서 80건 중 71건이 됐고, PR 병합 시간 중앙값이 7.5시간에서 2.4시간으로 줄었습니다.',
  },
  qa: {
    tag: '자동 테스트 296개 → 1,738개',
    problem: 'QA에서 확인한 동작도 다음 PR에서 다시 깨질 수 있었고, PR마다 테스트를 자동으로 돌리지 않았습니다.',
    action: 'PR마다 테스트를 돌리는 관문을 만들고, QA 시트의 행 ID를 E2E 테스트와 PR 본문에 이었습니다.',
    result: '핵심 사용자 여정 네 개 모두에 E2E가 생겼고, 프론트엔드 자동 테스트가 296개에서 1,738개로 늘었습니다.',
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

function StatMock({ from, to, label }: { from: string; to: string; label: string }) {
  return (
    <span className="pf-statmock" aria-hidden="true">
      <span className="pf-statmock-label">{label}</span>
      <span className="pf-statmock-num mono">
        <s>{from}</s> → <b>{to}</b>
      </span>
    </span>
  );
}

/** 사례 카드 위에 놓는 그림. 실제 화면이 있으면 화면을, 없으면 안내 형식이나 숫자를 그립니다. */
const visuals: Record<CaseId, ReactNode> = {
  stream: <img src="/archive/knot/knot-chat.webp" width="1440" height="900" alt="" loading="lazy" />,
  errors: <ErrorMock />,
  'first-use': <img src="/archive/knot/knot-home.webp" width="1440" height="900" alt="" loading="lazy" />,
  workflow: <img src="/archive/knot/harness-pipeline.webp" width="1600" height="900" alt="" loading="lazy" />,
  qa: <StatMock label="프론트엔드 자동 테스트" from="296" to="1,738" />,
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

/** 첫 장에서 다섯 사례를 그림과 함께 한눈에 보고 바로 건너갈 수 있게 합니다. */
function CaseIndex() {
  return (
    <ol className="pf-cases">
      {caseIds.map((id, i) => (
        <li key={id}>
          <a href={`#${id}`} data-ph="portfolio_case" data-ph-section={id}>
            <span className="pf-tab-visual">{visuals[id]}</span>
            <span className="pf-case-text">
              <span className="pf-case-no mono">0{i + 2}</span>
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

function Comparison({ rows, labels }: { rows: [string, string, string][]; labels: [string, string] }) {
  return (
    <table className="pf-compare">
      <thead>
        <tr>
          <th scope="col">비교 항목</th>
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

const roles = ['제품 기획', '화면 디자인', 'QA', 'SSE 탐색 개발', '오류 경험', 'AI 워크플로우'];

const stats: [string, string][] = [
  ['9% → 26%', '혼자 시작한 사용자 중 일주일 안에 첫 문서를 연 비율'],
  ['7.5h → 2.4h', 'AI 워크플로우 도입 전후 PR 병합 시간 중앙값'],
  ['21 / 25', '도입 후 3주 동안 팀원이 직접 쓴 기능 제안'],
  ['296 → 1,738', '프론트엔드 자동 테스트 수'],
];

/** 프로젝트 페이지 안에서 숫자를 누르면 그 숫자를 만든 사례가 바로 펼쳐집니다. */
const numberCases: [string, string, CaseId][] = [
  ['9% → 26%', '첫 문서를 연 사용자', 'first-use'],
  ['7.5h → 2.4h', 'PR 병합 시간 중앙값', 'workflow'],
  ['21 / 25', '팀원이 직접 쓴 기능 제안', 'workflow'],
  ['296 → 1,738', '프론트엔드 자동 테스트', 'qa'],
];

function KeyNumbers() {
  return (
    <ul className="pf-numbers" aria-label="숫자로 보는 결과">
      {numberCases.map(([value, label, id]) => (
        <li key={value}>
          <a href={`#${id}`} data-ph="portfolio_number" data-ph-section={id}>
            <span className="pf-numbers-value mono">{value}</span>
            <span className="pf-numbers-label">{label}</span>
            <span className="pf-numbers-go">{labelOf(id)} 사례 보기 <span aria-hidden="true">→</span></span>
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
        {stats.map(([value, label]) => (
          <div key={value}>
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
        ['SSE 파서', 555],
        ['요청 구분', 614],
        ['스트림 복구', 908],
      ]}
    >
      <p className="pf-lead">
        답변이 한 글자씩 나오다 멈췄습니다. 화면에 뜬 재시도 버튼을 누르자 서버는 이미 답변을 만들고 있다며 요청을 거절했습니다. 브라우저가 연결을 잃은
        순간에도 서버는 여전히 일하고 있었습니다.
      </p>
      <Figure src="/archive/knot/knot-chat.webp" alt="knot에서 팀의 결정에 관해 질문하고 답변과 출처를 확인하는 화면" caption="탐색 화면. 질문하면 답변이 한 글자씩 이어서 나오고, 근거가 된 문서가 함께 붙습니다." />
      <h3>질문 전송과 답변 수신을 분리했습니다</h3>
      <p>
        첫 질문은 본문과 CSRF 토큰을 함께 보내야 해서 fetch로 요청하고 응답을 SSE로 읽었습니다. 한글 한 글자나 이벤트 하나가 두 번에 나뉘어 들어올 수 있어
        디코더의 상태를 유지하고, 구분자가 올 때까지 남은 문자열을 모았습니다.
      </p>
      <Steps
        items={[
          ['질문 접수', '답변 ID 보관'],
          ['연결 복구', '같은 ID로 다시 구독'],
          ['본문 복원', '누적 본문 교체 후 이어 쓰기'],
        ]}
      />
      <p>
        질문을 접수한 뒤 연결이 끊기면 답변 ID로 최대 세 번 다시 연결합니다. 서버가 지금까지 쓴 본문을 보내면 화면의 텍스트를 통째로 바꾸고 이후에 들어오는
        조각만 붙입니다. 같은 문장이 두 번 나타나지 않도록 한 겁니다. 사용자가 직접 답변을 중지한 경우에는 다시 연결하지 않습니다.
      </p>
      <p>서버가 모든 이벤트를 저장할 필요는 없어졌지만 지난 진행 단계까지 되살릴 수는 없습니다. 그래서 복구 중에는 ‘답변 만드는 중’이라고만 표시합니다.</p>
      <h3>이전 요청의 실패가 새 답변을 지우는 문제</h3>
      <p>
        요청을 취소해도 뒤늦게 도착한 실패가 새 답변의 상태를 바꾸는 경우가 있었습니다. 저장된 대화는 TanStack Query에, 수신 중인 답변은 Zustand에 두고,
        상태를 바꾸기 직전에 요청마다 발급한 AbortController가 현재 요청의 것인지 확인했습니다.
      </p>
      <aside>
        <strong>테스트가 놓친 한 곳</strong>상태 처리 코드 열 곳을 한 곳씩 일부러 바꿔 보니 아홉 번은 테스트가 실패했습니다. 질문이 접수된 뒤 답변 생성에
        실패했을 때 해당 대화의 메시지를 다시 읽는 코드를 지워도 테스트가 통과했습니다. 화면에 오류가 보이는지만 확인하면 놓칠 수 있는 동작이었습니다.
      </aside>
    </Sheet>
  );
}

function ErrorsSheet() {
  return (
    <Sheet
      id="errors"
      title="실패해도 다음에 할 일을 알 수 있도록"
      refs={[
        ['에러 화면과 Query 오류 기준', 884],
        ['오류 보고 기준', 888],
        ['잡고 넘어간 오류 보고', 845],
        ['다시 시도 안내', 1025],
      ]}
    >
      <p className="pf-lead">
        탐색 대화 목록을 불러오지 못하면 사용자는 빈 목록을 보고 대화가 없다고 생각했습니다. 반대로 연결이 한 번 끊기면 화면에 떠 있던 API 수만큼 오류
        Issue가 생겨, 정작 고쳐야 할 오류가 묻혔습니다.
      </p>
      <h3>실패의 범위에 따라 안내할 곳을 정했습니다</h3>
      <p>
        조회 오류를 앱 루트의 ErrorBoundary로 넘기면 목록 하나가 실패해도 GNB와 독까지 오류 화면으로 바뀝니다. 그래서 화면 전체를 그릴 수 없을 때만 그
        화면이 오류 페이지를 그리고, 한 영역의 실패는 그 자리에 안내와 다시 시도를 두고, 사용자의 동작이 실패하면 토스트로 알리도록 기준을 세웠습니다.
      </p>
      <Steps
        items={[
          ['화면 전체', '오류 페이지 세 종류'],
          ['한 영역', '그 자리에 안내와 다시 시도'],
          ['동작 실패', '토스트로 알림'],
        ]}
      />
      <figure className="pf-screen pf-mock-figure">
        <ErrorMock />
        <figcaption>한 영역이 실패했을 때의 안내 형식. 경고 아이콘 하나와 한 줄 문구, 그 아래 다시 시도 버튼을 둡니다.</figcaption>
      </figure>
      <p>
        이 기준으로 아무 안내 없이 실패하던 조회 다섯 곳에 실패 안내와 다시 시도를 붙였습니다. Figma에서 다시 시도 안내와 오류 안내가 같은 모양이 되자, 코드에서도
        다시 시도 안내가 오류 안내를 그대로 그리게 해 시안이 바뀌면 한 곳만 고치도록 했습니다.
      </p>
      <h3>고칠 일 하나에 오류 Issue 하나가 되도록</h3>
      <p>
        응답을 받지 못한 실패는 API와 관계없이 원인별로 하나로 묶고, 느린 API를 찾을 수 있게 시간 초과만 API마다 나눴습니다. 떠나는 페이지나 숨긴 탭에서 끊긴
        요청은 보고하지 않고, 재시도가 이어지는 요청은 첫 실패와 마지막으로 포기한 실패만 보냅니다.
      </p>
      <Comparison
        labels={['바꾸기 전', '바꾼 뒤']}
        rows={[
          ['연결이 끊겼을 때 생기는 Issue', '화면의 API 수만큼', '원인마다 1개'],
          ['코드가 잡고 넘어간 실패', '보고되지 않음', '우선순위 높은 5곳 보고'],
        ]}
      />
      <aside>
        <strong>모든 403을 CSRF 실패로 보던 문제</strong>모든 403에 토큰을 다시 받아 요청을 반복하던 코드를, 서버가 CSRF 실패라고 알려 줄 때만 다시 보내도록
        고쳤습니다. 권한이 없는 요청은 한 번만 보내고 바로 실패로 안내합니다.
      </aside>
    </Sheet>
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
        공개 후 2주 동안 새로 만든 워크스페이스 69개 중 55개는 혼자 쓰는 공간이었습니다. 혼자 시작한 사람 중 84%가 일주일 안에 첫 회의 문서를 한 번도 열지
        않았습니다.
      </p>
      <Figure src="/archive/knot/knot-home.webp" alt="회의와 문서가 모이는 knot 팀 홈 화면" caption="회의와 문서가 모이는 팀 홈. 기획과 화면 디자인을 맡아 직접 그렸습니다." />
      <h3>버튼을 누르기 직전에 어디를 봤을까?</h3>
      <p>
        녹음 버튼을 찾지 못했을 수도 있고, 당장 녹음할 회의가 없었을 수도 있습니다. 화면 녹화를 보니 다른 곳을 누르다 떠난 사용자들은 먼저 채팅 입력칸을
        눌렀습니다. 마이크 아이콘이 채팅 음성 입력처럼 보인다는 의견도 있었습니다.
      </p>
      <p>
        마이크 아이콘을 녹화 버튼에 자주 쓰는 빨간 원으로 바꾸고 ‘회의 녹음하기’ 안내를 추가했습니다. 사용법을 익힌 뒤에는 안내가 방해될 수 있어서 처음 세
        번 방문할 때만 보여 줬습니다.
      </p>
      <Comparison
        labels={['공개 첫 주', '그다음 주']}
        rows={[
          ['녹음 버튼을 누른 비율', '56%', '70%'],
          ['첫 문서를 연 비율', '9%', '26%'],
        ]}
      />
      <p>
        혼자 시작한 사용자를 워크스페이스를 만든 주에 따라 나누고 각자 일주일 동안 어디까지 갔는지 비교했습니다. 두 집단의 규모가 작고 같은 시기에 다른
        개선도 진행해서, 첫 문서를 연 비율이 오른 이유를 버튼 하나로 설명하기는 어렵습니다.
      </p>
      <h3>마이크 권한 안내를 고치면 녹음을 더 많이 시작할까?</h3>
      <p>
        녹음 버튼을 누르고도 시작하지 못한 사용자 대부분이 마이크 권한 안내에서 멈췄습니다. 설정 과정을 더 자세히 보여 주고, 안내를 본 뒤 30분 안에 녹음을
        시작한 비율을 따로 비교했습니다.
      </p>
      <aside>
        <strong>30%에서 19%로</strong>전체 사용자 중 녹음을 시작한 비율은 높아졌지만, 권한 안내를 본 사람에게서는 같은 변화가 나타나지 않았습니다. 안내를
        쉽게 바꾸면 녹음을 더 많이 시작할 거라는 가설은 검증하지 못했다고 기록했습니다.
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
        작은 문구 하나를 바꿀 때도 팀원들은 제 결정을 기다렸습니다. 제가 모든 화면을 살필수록 각 기능의 맥락을 가장 잘 아는 사람이 오히려 결정을 내리기
        어려워졌습니다.
      </p>
      <h3>어디까지 직접 결정해도 되는지 정했습니다</h3>
      <p>
        담당 기능의 기획과 디자인은 그 도메인을 맡은 팀원이 결정하고, 저는 서비스 전체의 기획 기준과 최종 PR 컨펌을 맡기로 했습니다. 결정 지점마다 누가
        정하는지 표로 나눠 팀 Figma에 남겼습니다.
      </p>
      <Figure
        src="/archive/knot/harness-roles.webp"
        width={1600}
        height={900}
        alt="결정 지점마다 도메인 팀과 유월 중 누가 결정하는지 나눈 역할과 권한 표"
        caption="결정 지점마다 누가 정하는지 나눈 표. 도메인 팀이 기획과 디자인을 책임지고, 저는 최종 컨펌만 합니다."
      />
      <h3>요청 한 문장이 PR까지 이어지도록</h3>
      <p>
        ‘이 기능 구현해 줘’ 한 문장이 기능 요구사항, QA 시트, 이슈, 구현, 테스트, PR까지 이어지도록 입구 스킬 knot-feature와 문서 단계를 맡는 서브 에이전트
        여섯 개를 만들었습니다. 서브 에이전트끼리는 서로 부르지 못하고, 결과에 다음 단계를 적으면 입구가 부릅니다. 흐름이 한 곳에서만 갈라져서 어디서
        멈췄는지 바로 보입니다.
      </p>
      <Figure
        src="/archive/knot/harness-pipeline.webp"
        width={1600}
        height={900}
        alt="입구 스킬 하나가 기능 요구사항, 도메인 규칙, API 명세, 디자인, QA 시트, 이슈 단계를 부르는 허브 구조"
        caption="입구 스킬 하나가 문서 단계를 차례로 부르는 허브 구조"
        screenOnly
      />
      <p>
        두 사람이 같은 요구사항을 동시에 바꾸면 나중에 쓴 제안이 앞선 결정을 덮어쓸 수 있습니다. 초안을 만들기 전과 만든 직후에 충돌을 확인하고, 기존 제안과
        겹치면 뒤의 제안을 멈추도록 했습니다. 초안을 쓰기 전에는 무엇을 만들고 싶은지부터 묻고, 제안이 생기면 검토자와 담당자를 노션에 채워 알림이 빠지지
        않게 했습니다. 이 규칙들은 142개의 하네스 테스트로 지킵니다.
      </p>
      <Comparison
        labels={['도입 전', '도입 후']}
        rows={[
          ['기획 문서를 연결한 PR', '1 / 240건', '71 / 80건'],
          ['병합 시간 중앙값', '7.5시간', '2.4시간'],
        ]}
      />
      <p>
        AI로 PR을 대량 작성한 팀원 한 명의 기록을 양쪽에서 제외하고 develop에 병합한 PR을 비교했습니다. 팀의 배포 주기도 바뀌었고 병합 시간은 이미 줄고
        있어서, 시간 차이보다 누가 제안을 쓰기 시작했는지에 주목했습니다.
      </p>
      <aside>
        <strong>기획과 개발을 나눠 맡은 결과</strong>도입 후 3주 동안 올라온 기능 제안 25건 중 21건을 팀원들이 썼습니다. 백엔드 팀원이 프론트엔드 화면을
        구현하면, 그 영역을 맡은 동료가 변경 내용을 검토해 병합했습니다.
      </aside>
    </Sheet>
  );
}

function QaSheet() {
  return (
    <Sheet
      id="qa"
      title="QA 시트에서 내린 판단이 다음 PR을 지키도록"
      refs={[
        ['테스트 CI 관문', 455],
        ['Storybook 미리보기', 445],
        ['knot-qa와 핵심 여정 E2E', 855],
      ]}
    >
      <p className="pf-lead">
        저는 전체 서비스 QA를 맡았습니다. 그런데 QA 시트에서 한 번 확인한 동작도 다음 PR에서 다시 깨질 수 있었고, 그때마다 누군가 같은 화면을 다시 눌러 봐야
        했습니다.
      </p>
      <h3>PR마다 테스트가 먼저 돌도록</h3>
      <p>
        프론트엔드 코드가 바뀌는 PR마다 단위 테스트와 통합 테스트를 자동으로 돌리는 CI 관문을 만들었습니다. 브랜치마다 Storybook 미리보기도 배포해, 리뷰어가
        코드를 받지 않고도 바뀐 화면을 볼 수 있게 했습니다.
      </p>
      <Steps
        items={[
          ['QA 시트', '행마다 확인 방법 정하기'],
          ['구현', 'E2E를 먼저 쓰고 구현'],
          ['PR 관문', '관련 QA의 E2E 실행'],
        ]}
      />
      <h3>QA 시트의 행 ID를 테스트 이름에 붙였습니다</h3>
      <p>
        PR 본문의 ‘관련 QA’에 적힌 행 ID마다 그 ID를 붙인 E2E가 있어야 관문을 통과합니다. E2E로 확인할 수 없는 행은 이유를 적으면 넘어갑니다. 결과는 PR 댓글
        하나로 달고, 다시 돌면 같은 댓글을 고칩니다.
      </p>
      <p>
        QA 준비와 실행은 knot-qa 스킬로 만들어, 팀원 누구의 AI 에이전트든 같은 기준으로 노션 QA 시트에서 관련 행을 찾고 확인 방법을 나누게 했습니다.
      </p>
      <Comparison
        labels={['도입 전', '도입 후']}
        rows={[
          ['프론트엔드 자동 테스트', '296개', '1,738개'],
          ['E2E가 있는 핵심 여정', '0 / 4', '4 / 4'],
          ['PR마다 자동 실행', '없음', '모든 PR'],
        ]}
      />
      <aside>
        <strong>개수보다 중요했던 것</strong>테스트 수가 늘어난 데에는 AI와 함께 테스트를 쓰게 된 영향도 큽니다. 그래서 개수보다, QA에서 내린 판단이 사람의
        기억이 아니라 PR 관문으로 남게 된 점을 결과로 봤습니다.
      </aside>
    </Sheet>
  );
}

const sheets: Record<CaseId, () => ReactNode> = {
  stream: StreamSheet,
  errors: ErrorsSheet,
  'first-use': FirstUseSheet,
  workflow: WorkflowSheet,
  qa: QaSheet,
};

/**
 * knot 포트폴리오. /portfolio 에서는 표지부터 모든 사례를 차례로 보여 주고(PDF로도 뽑습니다),
 * knot 프로젝트 페이지 안에서는(embedded) 요약 위에 사례 카드를 두고 고른 사례 하나만 펼칩니다.
 */
export default function KnotPortfolio({ embedded = false }: { embedded?: boolean }) {
  const project = getProjects().find((p) => p.id === 'knot')!.data;

  if (embedded) {
    return (
      <div className="portfolio portfolio--embedded wrap">
        <KeyNumbers />
        <p className="pf-tabs-hint">사례를 고르면 문제와 해결, 결과가 먼저 보이고 자세한 과정은 그 아래에 이어집니다.</p>
        <CaseTabs
          cases={caseIds.map((id, i) => {
            const Body = sheets[id];
            return { id, no: `0${i + 1}`, label: labelOf(id), tag: briefs[id].tag, visual: visuals[id], panel: <Body /> };
          })}
        />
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
            기능의 SSE 수신과 오류 경험을 만들고, 팀이 요청 한 문장으로 기획부터 PR까지 이어 가도록 AI 워크플로우를 설계했습니다.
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
