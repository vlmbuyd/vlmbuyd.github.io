/**
 * 발표용 슬라이드(content/slides)의 형식. 틀(type)마다 적을 칸이 정해져 있고, 색과 글자 크기와 움직임은 화면(src/app/slides)이 정합니다.
 * 한 장에 담는 양을 여기서 막아, 멀리서도 읽히고 말로 풀 여지가 남게 합니다.
 */
import { z } from 'zod';

const short = (max: number) => z.string().min(1).max(max, `${max}자를 넘었습니다. 줄이고 나머지는 memo 에 적어 주세요.`);
/** 발표 차례. 책 내용을 짧게 짚고, 내가 겪은 순서대로 이야기를 넓힙니다. */
export const PARTS = ['책에서 읽은 것', '헷갈렸던 것', '인상적이었던 것', '더 파고든 것', '같이 이야기할 것'] as const;
const base = {
  /** 말할 내용. 발표 화면에는 나오지 않고 메모 창에만 보입니다. */
  memo: z.string().min(1),
  /** 발표에서 지금 어디쯤인지 알려 주는 이름표. 이 차례대로 이야기합니다. */
  part: z.enum(PARTS).optional(),
  /** 이 장과 이어지는 노트의 제목(## 이나 ###). 글과 나란히 볼 때 이 자리로 따라갑니다. */
  see: z.string().optional(),
};
const title = short(28);
/** 마지막에 나타나는 한 줄 */
const end = short(48).optional();
const side = z.strictObject({ name: short(12), lines: z.array(short(36)).min(1).max(3) });
/** go: 왼쪽에서 오른쪽, back: 오른쪽에서 왼쪽, from, server: 그 자리에서 일어난 일. lost 는 가다가 사라진 메시지입니다. */
const message = z.union([
  z.strictObject({ go: short(30), lost: z.boolean().optional() }),
  z.strictObject({ back: short(30), lost: z.boolean().optional() }),
  z.strictObject({ client: short(24) }),
  z.strictObject({ server: short(24) }),
]);

export const slideSchema = z.discriminatedUnion('type', [
  z.strictObject({ ...base, type: z.literal('cover'), title: short(34), sub: short(40).optional() }),
  z.strictObject({ ...base, type: z.literal('point'), text: short(60), note: short(60).optional() }),
  z.strictObject({ ...base, type: z.literal('compare'), title, note: short(60).optional(), left: side, right: side, end }),
  z.strictObject({ ...base, type: z.literal('table'), title, by: z.enum(['row', 'column']).default('row'), head: z.array(short(12)).min(2).max(4), rows: z.array(z.array(short(36))).min(1).max(5), end }),
  z.strictObject({ ...base, type: z.literal('flow'), title, from: short(14), to: short(14), messages: z.array(message).min(1).max(5), end }),
  z.strictObject({ ...base, type: z.literal('code'), title, lang: z.string().default('js'), code: z.string().refine((c) => c.trimEnd().split('\n').length <= 12, '코드는 12줄까지 둡니다.'), end }),
  z.strictObject({ ...base, type: z.literal('talk'), title, questions: z.array(short(48)).min(1).max(4) }),
]);
export type Slide = z.infer<typeof slideSchema>;

export const deckSchema = z.strictObject({
  /** 슬라이드로 옮긴 글의 주소. 제목은 표지에서, 글로 돌아가는 길은 여기서 정해집니다. */
  post: z.string().regex(/^\/posts\/[^/]+\/$/),
  slides: z
    .array(slideSchema)
    .min(3)
    .max(12, '슬라이드는 12장까지 둡니다. 핵심만 남겨 주세요.')
    .refine((list) => list[0].type === 'cover', '첫 장은 cover 입니다.')
    .refine((list) => list.slice(1).every((x) => x.part), '표지 다음 장부터는 part 를 적습니다.')
    .refine((list) => {
      const order = list.slice(1).map((x) => PARTS.indexOf(x.part!));
      return order[0] === 0 && order.at(-1) === PARTS.length - 1 && order.every((n, i) => !i || n >= order[i - 1]);
    }, `part 는 ${PARTS.join(', ')} 차례로 두고, 처음과 끝은 빼지 않습니다.`)
    .refine((list) => list.every((x) => x.type !== 'table' || x.rows.every((r) => r.length === x.head.length)), '표의 칸 수가 머리줄과 다릅니다.'),
});
