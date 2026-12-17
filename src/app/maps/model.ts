import { z } from 'zod';
const side = z.enum(['top', 'right', 'bottom', 'left']);
const end = z.enum(['arrow', 'none']);
const color = z
  .string()
  .regex(/^(?:[1-6]|#[a-f0-9]{6})$/i)
  .optional();

export const canvasSchema = z.object({
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        x: z.number(),
        y: z.number(),
        width: z.number().positive(),
        height: z.number().positive(),
        type: z.enum(['group', 'text']),
        text: z.string().optional(),
        label: z.string().optional(),
        color,
      })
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

export function ink(color?: string) {
  const palette = ['var(--graphite)', '#f28383', '#eba272', '#d9b451', '#73bc9c', '#79b6f1', '#bf99f1'];
  if (!color || color === '#ffffff') return palette[0];
  return palette[Number(color)] ?? color;
}
