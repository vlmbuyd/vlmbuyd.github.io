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
  direction: z.enum(['row', 'column']).optional(),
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
        col: z.number().int().min(0).max(3),
        row: z.number().int().min(0).max(5),
        /** 점선 상자: 아직 없는 것, 머릿속 그림, 가상의 것 */
        dash: z.boolean().optional(),
        shape: z.enum(['box', 'pill']).optional(),
      }),
    )
    .min(2)
    .max(10, '상자가 열 개를 넘으면 그림을 둘로 나눠 주세요.'),
  edges: z
    .array(z.object({ from: z.string(), to: z.string(), label: z.string().trim().max(16).optional(), dash: z.boolean().optional() }))
    .max(14),
});

export const barsSchema = z.object({
  kind: z.literal('bars'),
  ...common,
  unit: z.string().max(4).optional(),
  max: z.number().positive().optional(),
  bars: z.array(z.object({ id: z.string().optional(), label: text, value: z.number().min(0), note })).min(1).max(8),
});

export const sketchSchema = z.discriminatedUnion('kind', [flowSchema, layersSchema, compareSchema, cycleSchema, graphSchema, barsSchema]);

export type SketchSpec = z.infer<typeof sketchSchema>;
export type SketchKind = SketchSpec['kind'];

export const SKETCH_KINDS: Record<SketchKind, string> = {
  flow: '차례대로 이어지는 단계 (요청 흐름, 처리 순서, 사용자 여정)',
  layers: '위아래로 쌓인 층 (아키텍처 계층, 콜 스택, 폴더 구조)',
  compare: '나란히 놓고 견주기 (개선 전과 후, 두 방식의 차이)',
  cycle: '한 바퀴 돌아 다시 처음으로 (가설 검증 사이클, 이벤트 루프, 회고 주기)',
  graph: '상자와 화살표로 잇는 관계 (컴포넌트 트리, 상태 전이, 분기)',
  bars: '숫자를 막대로 견주기 (퍼널 단계별 인원, 개선 전후 수치)',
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
