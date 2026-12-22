import { z } from 'zod';
const side = z.enum(['top', 'right', 'bottom', 'left']);
const end = z.enum(['arrow', 'none']);
const color = z
  .string()
  .regex(/^(?:[1-6]|#[a-f0-9]{6})$/i)
  .optional();

/**
 * 그림 카드(type: file)가 가리킬 수 있는 그림. 블로그의 public 폴더에 둔 그림(/map-media/…)이나 https 그림 주소만 받습니다.
 * 지도는 공개 저장소의 글이라, 다른 형식의 파일이나 스크립트가 될 수 있는 주소는 처음부터 막습니다.
 */
export const MAP_IMAGE = /^(?:\/(?!\/)[\w\-./%]+|https:\/\/[^\s"'<>()]+)\.(?:png|jpe?g|webp|gif|svg|avif)$/i;

export const canvasSchema = z.object({
  nodes: z
    .array(
      z
        .object({
          id: z.string().min(1),
          x: z.number(),
          y: z.number(),
          width: z.number().positive(),
          height: z.number().positive(),
          type: z.enum(['group', 'text', 'file']),
          text: z.string().optional(),
          label: z.string().optional(),
          /** 그림 카드의 그림 주소 */
          file: z.string().regex(MAP_IMAGE, '그림 카드에는 /map-media/ 아래 그림이나 https 그림 주소만 넣을 수 있어요.').optional(),
          color,
        })
        .refine((n) => n.type !== 'file' || !!n.file, '그림 카드에 그림 주소(file)가 없어요.')
    )
    .min(1),
  edges: z.array(
    z.object({
      id: z.string().min(1),
      fromNode: z.string(),
      toNode: z.string(),
      fromSide: side.default('right'),
      toSide: side.default('left'),
      fromEnd: end.default('none'),
      toEnd: end.default('arrow'),
      label: z.string().optional(),
      color,
    })
  ),
});
export type Canvas = z.infer<typeof canvasSchema>;
export type Card = Canvas['nodes'][number] & { html: string; plain: string; inset: number };
export type Board = { origin: { x: number; y: number }; nodes: Card[]; edges: Canvas['edges']; width: number; height: number };

/** atlas 뷰어와 편집기가 그림 카드의 주소를 찾을 때 씁니다. 지도 파일에 적힌 주소를 그대로 씁니다. */
export const MAP_ASSETS = {
  url: async (path: string) => (MAP_IMAGE.test(path) ? path : undefined),
};

export function ink(color?: string) {
  const palette = ['var(--graphite)', '#f28383', '#eba272', '#d9b451', '#73bc9c', '#79b6f1', '#bf99f1'];
  if (!color || color === '#ffffff') return palette[0];
  return palette[Number(color)] ?? color;
}
