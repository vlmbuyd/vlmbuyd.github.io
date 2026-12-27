/**
 * 본문 그림(스케치)의 설계도 형식.
 * AI는 좌표나 색을 정하지 않고 무엇을 어떤 순서로 보여 줄지만 적습니다. 배치와 손그림 결은 코드가 맡습니다.
 * 글에서는 ```sketch 코드 블록 안에 이 JSON을 그대로 넣습니다.
 */
import { z } from 'zod';

const text = z.string().trim().min(1, '빈 글자는 쓸 수 없어요.').max(80, '한 칸의 글자는 80자 안으로 줄여 주세요.');
const note = z.string().trim().max(60, '손글씨 메모는 60자 안으로 줄여 주세요.').optional();
const sub = z.string().trim().max(60, '작은 설명은 60자 안으로 줄여 주세요.').optional();

/** 강조할 칸. 순서(0부터) 또는 id, 여럿이면 배열 */
const highlight = z.union([z.number().int().min(0), z.string(), z.array(z.union([z.number().int().min(0), z.string()]))]).optional();

const common = {
  /** 그림 아래 설명. 그림이 무엇을 말하는지 한 문장으로. 화면 읽기 프로그램도 이 문장을 읽습니다. */
  caption: z.string().trim().min(1).max(120),
  /** 바탕 색연필 이름 (blue, sky, sage, ochre, rose, lavender, clay, oat). 비우면 글 분류에 맞춰 고릅니다. */
  color: z.string().optional(),
  highlight,
};

const step = z.object({ id: z.string().optional(), label: text, sub, note, dash: z.boolean().optional() });

export const flowSchema = z.object({
  kind: z.literal('flow'),
  ...common,
  steps: z.array(step).min(2, '단계는 둘 이상이어야 해요.').max(7, '단계가 일곱 개를 넘으면 그림을 둘로 나눠 주세요.'),
  /** 기본은 단계 수와 글자 길이로 고릅니다. */
  /** wrap 은 한 줄에 세 단계씩 놓고 다음 줄로 이어 갑니다. 다섯, 여섯 단계를 짧은 말로 보여 줄 때 */
  direction: z.enum(['row', 'column', 'wrap']).optional(),
});

export const layersSchema = z.object({
  kind: z.literal('layers'),
  ...common,
  layers: z
    .array(z.object({ id: z.string().optional(), label: text, items: z.array(z.string().trim().min(1).max(30)).max(6).optional(), note }))
    .min(2)
    .max(6, '층은 여섯 개까지만 그려요.'),
  /** 층 옆에 그을 화살표 방향. 위에서 아래로 의존하면 down */
  arrow: z.enum(['down', 'up', 'none']).optional(),
  arrowNote: note,
});

export const compareSchema = z.object({
  kind: z.literal('compare'),
  ...common,
  columns: z
    .array(z.object({ id: z.string().optional(), title: text, items: z.array(z.string().trim().min(1).max(60)).min(1).max(6) }))
    .min(2)
    .max(3, '비교는 세 칸까지만 나란히 놓아요.'),
  /** 칸 사이에 화살표를 그어 '전에서 후로'를 보여 줍니다. */
  arrow: z.boolean().optional(),
});

export const cycleSchema = z.object({
  kind: z.literal('cycle'),
  ...common,
  steps: z.array(step).min(3, '순환은 세 단계 이상이어야 해요.').max(6, '순환은 여섯 단계까지만 그려요.'),
  center: z.string().trim().max(24).optional(),
});

export const graphSchema = z.object({
  kind: z.literal('graph'),
  ...common,
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        label: text,
        sub,
        /** 0.5 를 쓰면 두 칸 사이 가운데에 놓입니다. */
        col: z.number().multipleOf(0.5).min(0).max(3),
        row: z.number().int().min(0).max(6),
        note,
        /** 점선 상자: 아직 없는 것, 머릿속 그림, 가상의 것 */
        dash: z.boolean().optional(),
        shape: z.enum(['box', 'pill']).optional(),
      }),
    )
    .min(2)
    .max(10, '상자가 열 개를 넘으면 그림을 둘로 나눠 주세요.'),
  edges: z
    .array(z.object({ from: z.string(), to: z.string(), label: z.string().trim().max(24).optional(), dash: z.boolean().optional() }))
    .max(14),
  /** 칸이 다른 상자끼리 직각으로 꺾인 선으로 잇습니다. 갈래가 많거나 묶음이 있는 흐름에 씁니다. */
  elbow: z.boolean().optional(),
  /** 함께 묶어 보여 줄 상자들. 선의 from, to 에 묶음 id 를 적으면 묶음 테두리로 이어집니다. elbow 와 함께 씁니다. band 는 층처럼 가로로 두르고 이름과 설명(sub)을 왼쪽 칸에 적습니다. 이때 상자는 col 1 부터 놓습니다. */
  groups: z.array(z.object({ id: z.string().min(1), label: z.string().trim().min(1).max(40), nodes: z.array(z.string()).min(1), band: z.boolean().optional(), sub })).max(4).optional(),
});

export const barsSchema = z.object({
  kind: z.literal('bars'),
  ...common,
  unit: z.string().max(4).optional(),
  max: z.number().positive().optional(),
  bars: z.array(z.object({ id: z.string().optional(), label: text, value: z.number().min(0), note })).min(1).max(8),
});

/** 단계마다 줄어드는 사람 수나 비율. before 를 적으면 개선 전후 두 퍼널을 나란히 놓고 차이를 적습니다. */
export const funnelSchema = z.object({
  kind: z.literal('funnel'),
  ...common,
  title: text.optional(),
  sub,
  unit: z.string().max(4).optional(),
  /** 줄어든 양 뒤에 붙는 단위. 비율이면 %p */
  dropUnit: z.string().max(4).optional(),
  /** drop 은 줄어든 양을 다르게 적을 때 (예: 앞 단계의 몇 %가 떠났는지). 없으면 앞 단계와의 차이를 셉니다. quiet 는 눈여겨보지 않을 만큼 조금 줄어든 단계 */
  steps: z
    .array(z.object({ label: text, value: z.number().min(0), before: z.number().min(0).optional(), drop: z.string().trim().max(8).optional(), quiet: z.boolean().optional() }))
    .min(2)
    .max(8),
  /** 두 퍼널을 견줄 때 위에 적는 이름과 기간 */
  before: z.object({ title: text, sub }).optional(),
  after: z.object({ title: text, sub }).optional(),
  /** 지금 이야기하는 단계(0부터). 나머지는 흐리게 물립니다. */
  focus: z.array(z.number().int().min(0)).min(1).optional(),
});

/** 사람들이 깔때기를 지나며 줄어드는 장면. 퍼널이 무엇인지 처음 설명할 때 */
export const crowdSchema = z.object({
  kind: z.literal('crowd'),
  ...common,
  counts: z.array(z.number().int().min(1).max(12)).min(3).max(5),
  start: text,
  end: text,
  left: text,
  /** 가장 좁아지는 자리(몇 번째 칸 다음인지, 0부터)와 손글씨 */
  narrow: z.object({ at: z.number().int().min(0), label: z.string().trim().max(20) }).optional(),
});

/** 질문에 답하며 내려가는 판단 흐름. on 쪽 답이면 옆으로 빠지고, 아니면 다음 질문으로 내려갑니다. */
export const decisionSchema = z.object({
  kind: z.literal('decision'),
  ...common,
  steps: z
    .array(z.object({ ask: text, on: z.enum(['YES', 'NO']), then: text, loop: z.boolean().optional() }))
    .min(1)
    .max(5, '질문이 다섯 개를 넘으면 그림을 둘로 나눠 주세요.'),
  otherwise: text,
});

const ICONS = ['browser', 'server', 'dns', 'db', 'person', 'people', 'doc'] as const;
export type IconName = (typeof ICONS)[number];

/** 누가 누구에게 무엇을 보내는지 시간 순서로. 네트워크 요청과 응답 */
export const sequenceSchema = z.object({
  kind: z.literal('sequence'),
  ...common,
  actors: z.array(z.object({ id: z.string().min(1), label: text, icon: z.enum(ICONS).optional() })).min(2).max(4, '세로줄은 네 개까지만 세워요.'),
  /** to 가 없으면 그 자리에서 혼자 하는 일입니다. */
  steps: z.array(z.object({ from: z.string(), to: z.string().optional(), label: text, dash: z.boolean().optional() })).min(1).max(12),
  /** 순서대로 번호를 붙입니다. */
  numbered: z.boolean().optional(),
});

const treeText = z.string().trim().min(1).max(160).regex(/^[\p{L}\p{N}_*?(),\s-]+$/u, '트리는 main(h1, div) 처럼 괄호로 적어 주세요.');

/**
 * 트리가 바뀌는 모습. 트리는 글자로 적습니다: "root(main(h1, div))".
 * 이름 없이 동그라미만 그릴 때는 o, 바뀐 마디는 뒤에 *, 그대로라 비워 둘 마디는 뒤에 ? 를 붙입니다. "o(o*(o*), o)"
 */
export const treesSchema = z.object({
  kind: z.literal('trees'),
  ...common,
  rows: z
    .array(
      z.object({
        label: text.optional(),
        /** arrow 는 다음 트리로 가는 화살표에 적는 말 */
        trees: z.array(z.object({ title: text.optional(), tree: treeText, arrow: z.string().trim().max(10).optional() })).min(1).max(3),
        /** 다음 줄로 내려가는 화살표에 적는 말 */
        arrow: z.string().trim().max(10).optional(),
      }),
    )
    .min(1)
    .max(2),
});

/** 한 칸을 열면 다음 묶음이 나오는 쌓기. 폴더 계층처럼 안으로 들어가는 구조 */
export const stacksSchema = z.object({
  kind: z.literal('stacks'),
  ...common,
  stacks: z
    .array(z.object({ title: text, items: z.array(z.string().trim().min(1).max(16)).min(1).max(8), /** 다음 묶음으로 열리는 칸 */ open: z.string().optional(), /** 지금은 쓰지 않는 칸 */ gone: z.array(z.string()).optional() }))
    .min(2)
    .max(3),
});

/** 폴더 속 파일을 나란히 펼쳐, 고칠 일이 하나 생겼을 때 어느 파일이 바뀌는지 견줍니다. 바뀌는 파일은 뒤에 * 를 붙입니다. */
export const foldersSchema = z.object({
  kind: z.literal('folders'),
  ...common,
  columns: z
    .array(
      z.object({
        id: z.string().optional(),
        title: text,
        folders: z.array(z.object({ name: z.string().trim().min(1).max(30), files: z.array(z.string().trim().min(1).max(32)).min(1).max(6) })).min(1).max(5),
        note,
      }),
    )
    .length(2, '폴더 비교는 두 칸으로 나란히 놓아요.'),
});

/** 사람마다 받아들일 수 있는 범위와 가장 원하는 지점 */
export const rangeSchema = z.object({
  kind: z.literal('range'),
  ...common,
  ticks: z.array(z.number()).min(2).max(8),
  rows: z.array(z.object({ label: text, from: z.number(), to: z.number(), best: z.number(), other: z.boolean().optional() })).min(1).max(7),
  /** 모두가 만나는 자리 */
  mark: z.object({ at: z.number(), label: z.string().trim().max(24) }).optional(),
  bestLabel: text,
  rangeLabel: text,
});

const WORK_PENCILS = ['blue', 'sky', 'sage', 'ochre', 'rose', 'lavender', 'clay', 'oat'] as const;

/**
 * 도구와 사람이 이어 가는 작업 흐름. 왼쪽에서 오른쪽으로 읽습니다.
 * 칸의 이름과 설명은 또렷하게 두고, 테두리와 화살표, 칠한 면, 짧은 메모에 연필과 색연필 느낌을 얹습니다. 서비스는 공식 로고로 알아보게 합니다.
 */
export const workflowSchema = z.object({
  kind: z.literal('workflow'),
  ...common,
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        label: text,
        sub,
        /** 왼쪽부터 0. 0.5 를 쓰면 두 칸 사이에 놓입니다. */
        col: z.number().multipleOf(0.5).min(0).max(7),
        row: z.number().multipleOf(0.5).min(0).max(4),
        icon: z.enum(['chat', 'plan', 'doc', 'code', 'test', 'branch', 'check', 'notion', 'figma', 'github']).optional(),
        /** 아이콘과 이어지는 선의 색연필. 같은 일을 하는 칸은 같은 색으로 */
        tone: z.enum(WORK_PENCILS).optional(),
        /** step 은 아이콘이 위에 있는 칸, tool 은 로고가 왼쪽에 있는 낮은 칸, plain 은 글자만 있는 칸 */
        look: z.enum(['step', 'tool', 'plain']).optional(),
        no: z.number().int().min(1).optional(),
        /** 흐름이 시작되는 칸 */
        start: z.boolean().optional(),
        /** 칸 안의 알약 글씨. 누가 정하는지처럼 눈에 띄어야 하는 말 */
        badge: z.string().trim().min(1).max(20).optional(),
        /** 칸 아래에서 칸으로 들어가는 알약 글씨. 때에 따라 더해지는 일 */
        tag: z.string().trim().min(1).max(20).optional(),
        /** 칸 아래 설명 줄 */
        notes: z.array(z.string().trim().min(1).max(30)).max(2).optional(),
      }),
    )
    .min(2)
    .max(12, '칸이 열두 개를 넘으면 그림을 둘로 나눠 주세요.'),
  /** turn 은 자리가 다른 칸을 잇는 길. side 는 옆으로 나가 옆으로 들어가고(기본), drop 은 아래로 나가 위로 들어가고, corner 는 아래로 나가 옆으로 들어갑니다. */
  edges: z.array(z.object({ from: z.string(), to: z.string(), label: z.string().trim().max(24).optional(), tone: z.enum(WORK_PENCILS).optional(), turn: z.enum(['side', 'drop', 'corner']).optional() })).max(16),
  groups: z.array(z.object({ id: z.string().min(1), label: z.string().trim().min(1).max(40), nodes: z.array(z.string()).min(1), tone: z.enum(WORK_PENCILS).optional() })).max(4).optional(),
});

export const sketchSchema = z.discriminatedUnion('kind', [
  flowSchema,
  layersSchema,
  compareSchema,
  cycleSchema,
  graphSchema,
  barsSchema,
  funnelSchema,
  crowdSchema,
  decisionSchema,
  sequenceSchema,
  treesSchema,
  stacksSchema,
  foldersSchema,
  rangeSchema,
  workflowSchema,
]);

export type SketchSpec = z.infer<typeof sketchSchema>;
export type SketchKind = SketchSpec['kind'];

export const SKETCH_KINDS: Record<SketchKind, string> = {
  flow: '차례대로 이어지는 단계 (요청 흐름, 처리 순서, 사용자 여정)',
  layers: '위아래로 쌓인 층 (아키텍처 계층, 콜 스택, 폴더 구조)',
  compare: '나란히 놓고 견주기 (개선 전과 후, 두 방식의 차이)',
  cycle: '한 바퀴 돌아 다시 처음으로 (가설 검증 사이클, 이벤트 루프, 회고 주기)',
  graph: '상자와 화살표로 잇는 관계 (컴포넌트 트리, 상태 전이, 분기)',
  bars: '숫자를 막대로 견주기 (개선 전후 수치, 두 집단의 비율)',
  funnel: '단계마다 줄어드는 퍼널 (단계별 전환율, 개선 전후 퍼널, 지금 이야기하는 단계만 밝히기)',
  crowd: '사람들이 깔때기를 지나며 줄어드는 장면 (퍼널이 무엇인지 처음 설명할 때)',
  decision: '질문에 답하며 내려가는 판단 흐름 (언제 무엇을 고를지 정리할 때)',
  sequence: '누가 누구에게 무엇을 보내는지 시간 순서로 (네트워크 요청과 응답, 핸드셰이크)',
  trees: '트리와 트리가 바뀌는 모습 (가상 DOM 비교, 컴포넌트 트리)',
  stacks: '한 칸을 열면 다음 묶음이 나오는 구조 (폴더 계층, 레이어와 슬라이스)',
  folders: '폴더마다 바뀌는 파일을 견주기 (흩어진 수정과 한 폴더에서 끝나는 수정)',
  range: '사람마다 다른 범위와 원하는 지점 (의견 차이, 허용 범위)',
  workflow: '도구와 사람이 이어 가는 작업 흐름. 왼쪽에서 오른쪽으로, 노션, 피그마, GitHub 은 로고로 (팀 워크플로우, 배포 과정)',
};

export type ParseResult = { spec?: SketchSpec; errors: string[] };

/** AI 답이나 코드 블록 글자에서 JSON을 꺼내 형식을 확인합니다. */
export function parseSketch(input: string | unknown): ParseResult {
  let data: unknown = input;
  if (typeof input === 'string') {
    const raw = extractJson(input);
    if (!raw) return { errors: ['JSON을 찾지 못했어요. { 로 시작하는 설계도가 필요해요.'] };
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return { errors: [`JSON을 읽지 못했어요: ${(e as Error).message}`] };
    }
  }
  const res = sketchSchema.safeParse(data);
  if (res.success) return { spec: res.data, errors: [] };
  return { errors: res.error.issues.map((i) => `${i.path.join('.') || '설계도'}: ${i.message}`) };
}

/** ```json 이나 ```sketch 로 감싼 블록, 또는 글 속 첫 { ... } 덩어리를 꺼냅니다. */
export function extractJson(text: string): string | undefined {
  const fence = /```(?:json|sketch)?\s*\n([\s\S]*?)```/.exec(text);
  const body = (fence ? fence[1] : text).trim();
  const start = body.search(/[[{]/);
  if (start < 0) return undefined;
  const open = body[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inStr = false;
  for (let i = start; i < body.length; i++) {
    const c = body[i];
    if (inStr) {
      if (c === '\\') i++;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return body.slice(start, i + 1);
  }
  return undefined;
}
