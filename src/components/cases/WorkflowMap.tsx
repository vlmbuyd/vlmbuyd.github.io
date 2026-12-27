/**
 * 요청 한 문장이 PR 이 되기까지의 일곱 단계와, 그동안 함께 쓰는 Notion, Figma, QA 시트.
 * 읽기 쉬움이 먼저라 글자와 화살표는 또렷한 본문 글꼴과 곧은 선으로 두고, 연필 결은 칸의 테두리와 아이콘에만 옅게 입힙니다.
 * 색은 화면의 변수를 따라가므로 두 밤 화면과 PDF 가 같은 그림을 씁니다. 좁은 화면에서는 글자를 줄이지 않고 옆으로 밀어 봅니다.
 * 사례 본문에 넣는 그림(public/archive/knot/workflow-flow.webp)도 이 그림을 찍은 것입니다. 고친 뒤에는 사이트를 띄우고 `node scripts/workflow-picture.mjs <주소>` 로 다시 찍습니다.
 */
import s from './WorkflowMap.module.css';

const W = 154;
const STEP = 181;
const TOP = 158;
const H = 168;
const at = (i: number) => 1 + STEP * i;
const mid = (i: number) => at(i) + W / 2;

const ICONS = {
  chat: 'M-10 -7.5h20a2 2 0 0 1 2 2v9.5a2 2 0 0 1 -2 2h-11l-5.5 4.6v-4.6h-3.5a2 2 0 0 1 -2 -2v-9.5a2 2 0 0 1 2 -2zM-5 -0.6h0.1M0 -0.6h0.1M5 -0.6h0.1',
  plan: 'M-9.5 -9h19v14.5h-13.5l-5.5 5zM-4.8 -4h9.6M-4.8 0.6h6.4',
  doc: 'M-8 -11h10.5l5.5 5.5v16.5h-16zM2.5 -11v5.5h5.5M-4 0h8M-4 4.8h8',
  code: 'M-5.5 -6.5l-6 6.5l6 6.5M5.5 -6.5l6 6.5l-6 6.5M2 -9.5l-4 19',
  test: 'M-10 -9.5h20v19h-20zM-10 -4h20M-4 2.6l3 3l5.4 -5.6',
  branch:
    'M-5.5 -5v10.5M-5.5 0c0 0 1 1 6 1c4 0 5 -1.5 5 -3.5M-8.3 -8a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0M-8.3 8.4a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0M2.7 -5.3a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0',
} as const;

/** Notion 공식 로고(256x268). 로고 모음 gilbarbara/logos(CC0) 의 파일 그대로이고, 모양과 비율, 색을 바꾸지 않습니다. */
const NOTION = {
  face: 'M16.092 11.538L164.09.608c18.179-1.56 22.85-.508 34.28 7.801l47.243 33.282C253.406 47.414 256 48.975 256 55.207v182.527c0 11.439-4.155 18.205-18.696 19.24L65.44 267.378c-10.913.517-16.11-1.043-21.825-8.327L8.826 213.814C2.586 205.487 0 199.254 0 191.97V29.726c0-9.352 4.155-17.153 16.092-18.188',
  line: 'M164.09.608L16.092 11.538C4.155 12.573 0 20.374 0 29.726v162.245c0 7.284 2.585 13.516 8.826 21.843l34.789 45.237c5.715 7.284 10.912 8.844 21.825 8.327l171.864-10.404c14.532-1.035 18.696-7.801 18.696-19.24V55.207c0-5.911-2.336-7.614-9.21-12.66l-1.185-.856L198.37 8.409C186.94.1 182.27-.952 164.09.608M69.327 52.22c-14.033.945-17.216 1.159-25.186-5.323L23.876 30.778c-2.06-2.086-1.026-4.69 4.163-5.207l142.274-10.395c11.947-1.043 18.17 3.12 22.842 6.758l24.401 17.68c1.043.525 3.638 3.637.517 3.637L71.146 52.095zm-16.36 183.954V81.222c0-6.767 2.077-9.887 8.3-10.413L230.02 60.93c5.724-.517 8.31 3.12 8.31 9.879v153.917c0 6.767-1.044 12.49-10.387 13.008l-161.487 9.361c-9.343.517-13.489-2.594-13.489-10.921M212.377 89.53c1.034 4.681 0 9.362-4.681 9.897l-7.783 1.542v114.404c-6.758 3.637-12.981 5.715-18.18 5.715c-8.308 0-10.386-2.604-16.609-10.396l-50.898-80.079v77.476l16.1 3.646s0 9.362-12.989 9.362l-35.814 2.077c-1.043-2.086 0-7.284 3.63-8.318l9.351-2.595V109.823l-12.98-1.052c-1.044-4.68 1.55-11.439 8.826-11.965l38.426-2.585l52.958 81.113v-71.76l-13.498-1.552c-1.043-5.733 3.111-9.896 8.3-10.404z',
};

const STEPS: { name: string; sub?: string; icon: keyof typeof ICONS; tone: string; badge?: string }[] = [
  { name: '기능 요청', sub: '자연어 한 문장', icon: 'chat', tone: 'plain' },
  { name: '기획 구체화', sub: '기존 요구사항과 대조', icon: 'plan', tone: 'sage' },
  { name: '검토 문서', icon: 'doc', tone: 'sage', badge: '기획 확정' },
  { name: '이슈 생성', sub: '문서 링크 연결', icon: 'doc', tone: 'sage' },
  { name: '구현', sub: '단위, 통합 테스트', icon: 'code', tone: 'clay' },
  { name: 'E2E 검증', sub: 'QA 시나리오 실행', icon: 'test', tone: 'ochre' },
  { name: 'Pull Request', sub: '자동 검사 결과', icon: 'branch', tone: 'blue', badge: '변경 시 최종 확인' },
];

/** 채운 면은 매끈하게, 테두리만 연필로 긋습니다. */
function Box({ x, y, w, h, r = 14, className }: { x: number; y: number; w: number; h: number; r?: number; className?: string }) {
  return (
    <g className={className}>
      <rect x={x} y={y} width={w} height={h} rx={r} className={s.fill} />
      <rect x={x} y={y} width={w} height={h} rx={r} className={s.edge} filter="url(#pencil-fine)" />
    </g>
  );
}

/** 끝에 삼각형이 붙은 곧은 화살표. dir 은 끝이 향하는 쪽입니다. */
function Arrow({ d, to: [x, y], dir, tone }: { d: string; to: [number, number]; dir: 'right' | 'down' | 'up'; tone?: string }) {
  const turn = { right: 0, down: 90, up: -90 }[dir];
  return (
    <g className={s.arrow} data-tone={tone}>
      <path d={d} />
      <path d="M0 0L-9 -5V5Z" className={s.head} transform={`translate(${x} ${y}) rotate(${turn})`} />
    </g>
  );
}

function Tool({ x, y, w, name, sub, tone, mark }: { x: number; y: number; w: number; name: string; sub: string; tone?: string; mark: React.ReactNode }) {
  return (
    <g data-tone={tone}>
      <Box x={x} y={y} w={w} h={68} className={s.card} />
      <g transform={`translate(${x + 36} ${y + 34})`}>{mark}</g>
      <text x={x + 66} y={y + 30} className={s.tool}>
        {name}
      </text>
      <text x={x + 66} y={y + 51} className={s.sub}>
        {sub}
      </text>
    </g>
  );
}

const icon = (name: keyof typeof ICONS) => <path d={ICONS[name]} className={s.icon} filter="url(#pencil-fine)" />;

/** paper 는 PDF 용. 밀어 볼 수 없는 종이라 폭에 맞추고, 대신 작은 글자를 키웁니다. */
export default function WorkflowMap({ alt, paper }: { alt: string; paper?: boolean }) {
  const bottom = TOP + H;
  const sheetY = 402;
  return (
    <>
      {!paper && <p className={s.hint}>옆으로 밀면 다음 단계가 이어집니다.</p>}
      <div className={paper ? s.paper : s.scroll} {...(!paper && { tabIndex: 0, role: 'group', 'aria-label': '옆으로 밀어 볼 수 있는 그림' })}>
        <svg viewBox={`0 0 ${at(6) + W + 1} 474`} role="img" aria-label={alt} className={s.map}>
          <g data-tone="sage">
            <rect x={at(1) - 13} y={114} width={STEP * 2 + W + 26} height={bottom - 114 + 14} rx={20} className={s.group} />
            <text x={mid(2)} y={142} className={s.groupName}>
              팀원과 AI가 함께 진행
            </text>
          </g>

          <Arrow d={`M${mid(1) - 60} 70V94H${mid(0)}V${TOP - 14}`} to={[mid(0), TOP - 5]} dir="down" tone="sage" />
          <Arrow d={`M${mid(1)} 70V${TOP - 14}`} to={[mid(1), TOP - 5]} dir="down" tone="sage" />
          <Arrow d={`M${mid(1) + 60} 70V94H${mid(3)}V${TOP - 14}`} to={[mid(3), TOP - 5]} dir="down" tone="sage" />
          <Arrow d={`M${mid(4)} 70V${TOP - 14}`} to={[mid(4), TOP - 5]} dir="down" tone="clay" />
          <Arrow d={`M${mid(4)} 356V${bottom + 14}`} to={[mid(4), bottom + 5]} dir="up" tone="clay" />
          <Arrow d={`M${mid(2)} ${bottom}V${sheetY + 34 - 10}Q${mid(2)} ${sheetY + 34} ${mid(2) + 10} ${sheetY + 34}H${at(5) - 46 - 14}`} to={[at(5) - 46 - 5, sheetY + 34]} dir="right" tone="ochre" />
          <Arrow d={`M${mid(5)} ${sheetY}V${bottom + 14}`} to={[mid(5), bottom + 5]} dir="up" tone="ochre" />
          {STEPS.slice(1).map((_, i) => (
            <Arrow key={i} d={`M${at(i) + W} ${TOP + 52}H${at(i + 1) - 12}`} to={[at(i + 1) - 4, TOP + 52]} dir="right" />
          ))}

          <Tool
            x={mid(1) - 121}
            y={2}
            w={242}
            name="Notion"
            sub="기능 요구사항, API 명세"
            mark={
              <g transform="translate(-17.2 -18) scale(0.1344)">
                <path d={NOTION.face} fill="#fff" />
                <path d={NOTION.line} fill="#000" />
              </g>
            }
          />
          <Tool
            x={mid(4) - 88}
            y={2}
            w={176}
            name="Figma"
            sub="화면과 정책"
            mark={
              <g transform="translate(-10 -15)">
                <path d="M5 0h5v10H5A5 5 0 0 1 5 0z" fill="#f24e1e" />
                <path d="M10 0h5a5 5 0 0 1 0 10h-5z" fill="#ff7262" />
                <path d="M5 10h5v10H5a5 5 0 0 1 0-10z" fill="#a259ff" />
                <circle cx={15} cy={15} r={5} fill="#1abcfe" />
                <path d="M5 20h5v5a5 5 0 1 1-5-5z" fill="#0acf83" />
              </g>
            }
          />
          <Tool
            x={at(5) - 46}
            y={sheetY}
            w={270}
            name="QA 시트"
            sub="구현 전에 만든 검증 시나리오"
            tone="ochre"
            mark={
              <>
                <rect x={-19} y={-19} width={38} height={38} rx={9} className={s.disc} />
                {icon('doc')}
              </>
            }
          />

          {STEPS.map((x, i) => (
            <g key={x.name} data-tone={x.tone}>
              <Box x={at(i)} y={TOP} w={W} h={H} className={x.tone === 'blue' ? s.goal : i === 0 ? s.first : s.card} />
              <text x={at(i) + 13} y={TOP + 24} className={s.no}>
                {i + 1}
              </text>
              <g transform={`translate(${mid(i)} ${TOP + 44})`}>
                <circle r={25} className={s.disc} />
                {icon(x.icon)}
              </g>
              <text x={mid(i)} y={TOP + 96} className={s.name}>
                {x.name}
              </text>
              {x.sub && (
                <text x={mid(i)} y={TOP + 119} className={s.center}>
                  {x.sub}
                </text>
              )}
              {x.badge && (
                <g data-tone={x.tone === 'blue' ? 'blue' : 'ochre'} transform={x.sub ? undefined : 'translate(0 -22)'}>
                  <rect x={mid(i) - x.badge.length * 5.9 - 10} y={TOP + 130} width={x.badge.length * 11.8 + 20} height={26} rx={13} className={s.badge} />
                  <text x={mid(i)} y={TOP + 147.5} className={s.badgeText}>
                    {x.badge}
                  </text>
                </g>
              )}
            </g>
          ))}

          <g data-tone="clay">
            <rect x={at(4)} y={352} width={W} height={30} rx={15} className={s.badge} />
            <text x={mid(4)} y={372} className={s.badgeText}>
              화면 변경 시 디자인
            </text>
          </g>
          <text x={(mid(2) + at(5) - 46) / 2 - 40} y={sheetY + 22} className={s.label}>
            확정한 요구사항으로 작성
          </text>
          <text x={mid(5) + 12} y={372} className={s.label} data-start="">
            E2E 테스트로 실행
          </text>
        </svg>
      </div>
    </>
  );
}
