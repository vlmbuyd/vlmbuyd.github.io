import type { ReactNode } from 'react';
import ProjectLogo from '@/components/ProjectLogo';
import { getProjects } from '@/lib/content';
import { SITE } from '@/data/site';
import CaseNav from './CaseNav';
import '@/styles/portfolio.css';

const chapters = [
  ['knot', '프로젝트 소개'],
  ['stream', '실시간 답변 복구'],
  ['record', '녹음 장애 추적'],
  ['first-use', '첫 사용 경험'],
  ['team', '팀 녹음 현황'],
  ['workflow', '팀의 개발 방식'],
] as const;
const repo = 'https://github.com/woowacourse-teams/2026-knot';

type Brief = { problem: string; action: string; result: string };

/** 사례마다 문제, 한 일, 결과를 먼저 보여 줍니다. 자세한 과정은 그 아래에 이어집니다. */
const briefs: Record<string, Brief & { tag: string }> = {
  stream: {
    tag: '끊겨도 이어 받는 답변',
    problem: '연결이 끊긴 뒤 다시 시도하면 서버가 이미 답변을 만들고 있다며 거절했습니다.',
    action: '질문 전송과 답변 수신을 나누고, 답변 ID로 다시 구독해 이어 썼습니다.',
    result: '연결이 끊겨도 최대 세 번 다시 연결해, 같은 답변을 문장 중복 없이 이어 받습니다.',
  },
  record: {
    tag: '보이지 않던 녹음 실패',
    problem: '녹음이 끊겼는데 요청은 HTTP 200으로 성공해 오류로 남지 않았습니다.',
    action: '코드 오류는 Sentry로, 녹음 진행은 시작, 종료, 업로드 단계별로 따로 기록했습니다.',
    result: '보내지 못한 조각 수까지 집계하고, 초대 링크가 화면 녹화에 남지 않도록 막았습니다.',
  },
  'first-use': {
    tag: '첫 문서 9% → 26%',
    problem: '혼자 시작한 사람 중 84%가 일주일 안에 첫 회의 문서를 열지 않았습니다.',
    action: '녹음 버튼을 녹화용 빨간 원으로 바꾸고, 처음 세 번만 회의 녹음 안내를 보여 줬습니다.',
    result: '녹음 버튼을 누른 비율이 56%에서 70%로, 첫 문서를 연 비율이 9%에서 26%로 올랐습니다.',
  },
  team: {
    tag: '매초 요청 없이 초 단위로',
    problem: '회의가 끝나기 전에는 팀원이 녹음을 시작했는지 알기 어려웠습니다.',
    action: '진행 중인 녹음만 돌려주는 읽기 전용 API와 녹음 현황 카드를 만들었습니다.',
    result: '30초마다 조회하고 화면에서 흐른 시간을 더해, 매초 요청하지 않고도 초 단위로 보여 줍니다.',
  },
  workflow: {
    tag: '제안 25건 중 21건을 팀원이',
    problem: '작은 문구 하나를 바꿀 때도 팀원들이 제 결정을 기다렸습니다.',
    action: '담당 기능의 변경안은 팀원이 직접 쓰고, 기획 문서를 PR에 연결해 함께 리뷰했습니다.',
    result: '기획 문서를 연결한 PR이 240건 중 1건에서 80건 중 71건이 됐고, 기능 제안 25건 중 21건을 팀원이 썼습니다.',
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

/** 첫 장에서 다섯 사례를 한눈에 보고 바로 건너갈 수 있게 합니다. */
function CaseIndex() {
  return (
    <ol className="pf-cases">
      {chapters.slice(1).map(([id, label], i) => (
        <li key={id}>
          <a href={`#${id}`} data-ph="portfolio_case" data-ph-section={id}>
            <span className="pf-case-no mono">0{i + 2}</span>
            <span className="pf-case-label">{label}</span>
            <strong>{briefs[id].tag}</strong>
            <span className="pf-case-problem">{briefs[id].problem}</span>
            <span className="pf-case-go" aria-hidden="true">
              →
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

function Sheet({ id, title, children, refs }: { id: (typeof chapters)[number][0]; title?: string; children: ReactNode; refs: [string, string | number][] }) {
  const i = chapters.findIndex(([anchor]) => id === anchor);
  return (
    <section id={id} className="pf-sheet" aria-label={chapters[i][1]}>
      <div className="pf-folio">
        <span>knot &nbsp;/&nbsp; {chapters[i][1]}</span>
        <span>
          {SITE.name} &nbsp; 0{i + 1} / 0{chapters.length}
        </span>
      </div>
      {title && <h2>{title}</h2>}
      {briefs[id] && <BriefRow brief={briefs[id]} />}
      {children}
      <footer>
        {refs.map(([label, link]) => (
          <a key={link} href={typeof link === 'number' ? `${repo}/pull/${link}` : link} target="_blank" rel="noopener">
            {label}
            {typeof link === 'number' && ` #${link}`} <span aria-hidden="true">↗</span>
          </a>
        ))}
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

/**
 * knot 포트폴리오. /portfolio 에서는 표지부터 모두 보여 주고,
 * knot 프로젝트 페이지 안에서는(embedded) 표지 대신 다섯 사례만 이어 붙입니다.
 */
export default function KnotPortfolio({ embedded = false }: { embedded?: boolean }) {
  const project = getProjects().find((p) => p.id === 'knot')!.data;
  return (
    <div className={embedded ? 'portfolio portfolio--embedded wrap' : 'portfolio wrap'}>
      <CaseNav chapters={chapters} />
      <article className="pf-body">
        <Sheet
          id="knot"
          refs={[
            ['서비스', 'https://knoted.kr'],
            ['저장소', repo],
            ['GitHub', SITE.links.github],
            [SITE.links.email, `mailto:${SITE.links.email}`],
          ]}
        >
          {!embedded && (
            <>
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
          <figure className="pf-screen">
            <img src="/archive/knot/knot-chat.webp" width="1440" height="900" alt="knot에서 팀의 결정에 관해 질문하고 답변과 출처를 확인하는 화면" />
          </figure>
          <h3>프론트엔드 개발자 김예안</h3>
          <p>
            다섯 명이 함께 만든 서비스에서 기획과 디자인을 맡았습니다. 대화로 문서를 찾는 탐색 기능을 개발하고, 사용자가 녹음부터 첫 문서까지 어느 단계에서
            멈추는지 분석했습니다. 팀원이 기획 변경을 직접 제안하고 테스트할 수 있도록 개발 절차도 바꿨습니다.
          </p>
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
            </>
          )}
          <h3 className="pf-cases-title">{embedded ? 'knot에서 풀어 온 다섯 가지 문제' : '이 포트폴리오에서 보여 드릴 다섯 가지'}</h3>
          <CaseIndex />
        </Sheet>

        <Sheet
          id="stream"
          title="연결이 끊겨도 같은 답변을 이어 받으려면"
          refs={[
            ['요청 구분', 614],
            ['응답 형식 수정', 905],
            ['스트림 복구', 908],
          ]}
        >
          <p className="pf-lead">
            답변이 한 글자씩 나오다 멈췄습니다. 화면에 뜬 재시도 버튼을 누르자 서버는 이미 답변을 만들고 있다며 요청을 거절했습니다. 브라우저가 연결을 잃은
            순간에도 서버는 여전히 일하고 있었습니다.
          </p>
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

        <Sheet
          id="record"
          title="녹음이 멈췄는데 요청은 성공했습니다"
          refs={[
            ['녹음 결과 수집', 916],
            ['초대 경로 보호', 840],
            ['중복 보고 방지', 845],
          ]}
        >
          <p className="pf-lead">
            연결이 끊겨 서버에서 녹음이 끝났습니다. 브라우저가 종료 상태를 받아 온 요청은 HTTP 200으로 성공했고, 2분 뒤에는 전송 기한을 넘긴 녹음 조각 여섯 개가
            사라졌다는 보고가 남았습니다.
          </p>
          <h3>사용자가 녹음을 마쳤는지 따로 셌습니다</h3>
          <p>
            종료 상태를 정상적으로 받아 온 요청마다 오류를 기록하면 코드 결함을 찾기 어려워집니다. 그래서 코드에서 고쳐야 할 오류는 Sentry로 추적하고, 사용자가
            어디까지 녹음했는지는 단계별로 따로 기록했습니다.
          </p>
          <Steps
            items={[
              ['시작', '녹음을 시작했는가'],
              ['종료', '무엇 때문에 멈췄는가'],
              ['업로드', '보내지 못한 조각은 몇 개인가'],
            ]}
          />
          <p>
            같은 녹음의 종료를 여러 경로에서 감지해도 한 번만 집계하고, 기한이 지나 전송하지 못한 조각 수를 기록했습니다. 집계 코드를 지우면 테스트가 실패하는지도
            확인했습니다. 탭을 닫으면 종료 기록이 빠질 수 있어 시작 건수와 종료 건수만으로는 완주율을 정확히 알기 어렵습니다.
          </p>
          <h3>초대 링크가 화면 녹화에 남지 않도록</h3>
          <p>
            오류를 보낼 때 URL에서 초대 토큰을 지워도 Sentry의 세션 녹화는 그 필터를 거치지 않았습니다. 사용자가 초대 경로에 들어오면 녹화를 멈추고, 전송 전이던
            녹화 내용도 버리도록 했습니다.
          </p>
          <p>
            녹화 모듈을 불러오는 사이에 사용자가 초대 링크를 열 수도 있습니다. 모듈을 다 불러온 시점에 경로를 다시 확인하고, 그 순서로 화면을 이동했을 때 녹화가
            시작되지 않는지 테스트했습니다.
          </p>
          <aside>
            <strong>한 번의 장애에 한 번의 보고</strong>여러 요청이 동시에 401을 받으면 토큰 재발급 한 번이 실패해도 여러 화면이 영향을 받습니다. 재발급 실패를
            한 번만 보고하도록 해 원인을 추적할 때 같은 장애를 여러 건으로 세지 않게 했습니다.
          </aside>
        </Sheet>

        <Sheet
          id="first-use"
          title="회의 녹음 버튼이 채팅 음성 입력처럼 보인다면"
          refs={[
            ['녹음 버튼과 첫 안내', 904],
            ['분석 과정과 화면 비교', '/posts/사용자의-84는-어디서-떠났을까/'],
          ]}
        >
          <p className="pf-lead">
            공개 후 2주 동안 새로 만든 워크스페이스 69개 중 55개는 혼자 쓰는 공간이었습니다. 혼자 시작한 사람 중 84%가 일주일 안에 첫 회의 문서를 한 번도 열지
            않았습니다.
          </p>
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
            쉽게 바꾸면 녹음을 더 많이 시작할 거라는 가설은 검증하지 못했습니다.
          </aside>
        </Sheet>

        <Sheet
          id="team"
          title="팀원도 녹음 현황을 볼 수 있도록"
          refs={[
            ['팀 녹음 조회 API', 1129],
            ['녹음 현황 카드', 1130],
          ]}
        >
          <p className="pf-lead">
            회의가 끝나기 전에는 팀원이 녹음을 시작했는지 확인하기 어려웠습니다. 같은 팀에서 진행 중인 녹음은 함께 볼 수 있게 하되, 멈추거나 끝내는 권한은
            녹음을 시작한 사람에게 두었습니다.
          </p>
          <h3>누구의 녹음인지에 따라 API를 나눴습니다</h3>
          <p>
            기존 API는 내가 제어할 수 있는 녹음을 돌려줍니다. 여기에 다른 사람의 녹음을 섞으면 화면마다 권한을 구분해야 합니다. 팀 소속을 확인한 뒤 진행 중인
            녹음만 돌려주는 읽기 전용 API를 따로 만들고, 프론트엔드에서 그 결과를 보여 주는 카드까지 구현했습니다.
          </p>
          <Comparison
            labels={['서버에서 조회', '화면에서 표시']}
            rows={[
              ['녹음 중', '30초마다', '매초 갱신'],
              ['일시정지', '30초마다', '누적 시간 유지'],
            ]}
          />
          <h3>초 단위로 보여 주려면 매초 요청해야 할까?</h3>
          <p>
            녹음 시간은 매초 변하지만, 누가 녹음 중인지는 그만큼 자주 바뀌지 않습니다. 서버에서 받은 누적 시간에 응답을 받은 뒤 흐른 시간을 더했습니다. 일시정지
            상태라면 누적 시간만 보여 줍니다.
          </p>
          <p>
            팀원이 방금 녹음을 멈췄다면 다음 조회까지는 이전 상태가 보일 수 있습니다. 대신 다른 팀원의 녹음 시간을 표시하기 위해 매초 서버에 요청할 필요가
            없습니다.
          </p>
          <h3>한 목록을 읽지 못해도 나머지는 볼 수 있도록</h3>
          <p>
            지난 회의 내용을 보러 온 사람에게는 지금 누가 녹음하는지보다 끝난 녹음 목록이 더 중요합니다. 진행 중인 녹음을 불러오지 못해도 끝난 녹음은 계속 볼 수
            있도록 두 목록의 로딩과 오류 처리를 분리했습니다.
          </p>
          <aside>
            <strong>검증 범위</strong>녹음 상태에 따라 카드에 보이는 정보와 동작을 확인하는 통합 테스트 여섯 개를 추가했습니다. 서버와 브라우저의 시간을 나눠
            다룬 만큼, 실제 연결이 끊겼다가 돌아왔을 때의 시각 차이는 별도로 확인할 문제입니다.
          </aside>
        </Sheet>

        <Sheet
          id="workflow"
          title="제가 자리를 비워도 팀이 일을 이어 가려면"
          refs={[
            ['변경 충돌 검사', 1017],
            ['프론트엔드 테스트', 455],
            ['팀의 개발 방식에 관한 글', '/posts/팀-ai-워크플로우를-만들고-결정권을-나누기까지/'],
          ]}
        >
          <p className="pf-lead">
            작은 문구 하나를 바꿀 때도 팀원들은 제 결정을 기다렸습니다. 제가 모든 화면을 살필수록 각 기능의 맥락을 가장 잘 아는 사람이 오히려 결정을 내리기
            어려워졌습니다.
          </p>
          <h3>어디까지 직접 결정해도 되는지 정했습니다</h3>
          <p>
            담당 기능의 변경안은 팀원이 직접 작성하고, 저는 서비스 전체의 방향과 기획 변경을 확정하기로 했습니다. 팀원이 제안하면 AI가 관련 요구사항을 찾아
            초안을 쓰고, 사람이 검토한 내용을 구현과 QA에 쓸 수 있도록 작업 순서를 정리했습니다.
          </p>
          <p>
            두 사람이 같은 요구사항을 동시에 바꾸면 나중에 쓴 제안이 앞선 결정을 덮어쓸 수 있습니다. 초안을 만들기 전과 만든 직후에 충돌을 확인하고, 기존 제안과
            겹치면 뒤의 제안을 멈추도록 했습니다.
          </p>
          <h3>코드 리뷰에서 변경 이유와 테스트 결과를 함께 봤습니다</h3>
          <p>
            변경한 기획 문서를 PR에 연결했습니다. 프론트엔드 코드가 바뀌면 단위 테스트와 통합 테스트를 자동으로 실행하게 해 리뷰어가 변경 의도와 동작을 함께
            확인할 수 있도록 했습니다.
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
            <strong>기획과 개발을 나눠 맡은 결과</strong>도입 후 3주 동안 올라온 기능 제안 25건 중 21건을 팀원들이 썼습니다. 백엔드 팀원이 화면을 구현하고 제가 팀 녹음
            조회 API를 만드는 동안, 서로의 영역을 맡은 동료가 변경 내용을 검토했습니다.
          </aside>
        </Sheet>
      </article>
    </div>
  );
}
