/** 다른 AI가 MCP로 보낸 고치기를 살펴 블록 계산(lib/blockPlan.ts)으로 옮기고, 글을 읽을 수 있는 모양으로 적습니다. 화면과 저장소는 모릅니다. */
import { z } from 'zod/v4';
import type { Meta } from '../lib/frontmatter';
import { isBlank, picturesOf, planBlocks, readable, type BlockOp } from '../lib/blockPlan';

const at = z.number().int();
export const Edits = z.array(z.discriminatedUnion('do', [
  z.object({ do: z.literal('text'), old: z.string().min(1), new: z.string().default(''), block: at.optional() }),
  z.object({ do: z.literal('replace'), block: at, to: at.optional(), markdown: z.string() }),
  z.object({ do: z.literal('insert'), after: at, markdown: z.string() }),
  z.object({ do: z.literal('move'), block: at, to: at.optional(), after: at }),
  z.object({ do: z.literal('delete'), block: at, to: at.optional() }),
])).min(1);
export type Edit = z.infer<typeof Edits>[number];

const brief = (text: string) => `"${text.replace(/\s+/g, ' ').trim().slice(0, 60)}"`;
const times = (text: string, part: string) => text.split(part).length - 1;

/**
 * 고친 뒤의 블록들. 하나라도 할 수 없으면 아무것도 하지 않고 까닭을 담아 던집니다. 일부만 들어가면 AI와 글쓴이가 서로 다른 글을 보게 됩니다.
 * kept 는 글쓴이가 퇴고에서 그대로 두기로 한 문장들
 */
export function planEdits(blocks: string[], edits: Edit[], kept: string[] = []): string[] {
  const words = new Map<number, string>();
  const ops: BlockOp[] = [];
  const wrong = (i: number, why: string): never => {
    throw new Error(`${i + 1}번째 일을 할 수 없어 아무것도 고치지 않았습니다. ${why}`);
  };
  edits.forEach((e, i) => {
    for (const n of ['block' in e ? e.block : undefined, 'to' in e ? e.to : undefined]) if (n !== undefined && !(n >= 1 && n <= blocks.length)) wrong(i, `${n}번 블록이 없습니다. 이 글은 ${blocks.length}번까지 있습니다.`);
    if ('after' in e && !(e.after >= 0 && e.after <= blocks.length)) wrong(i, `after 는 0부터 ${blocks.length}까지입니다.`);
    if (e.do !== 'text') {
      if ('markdown' in e && !e.markdown.trim()) wrong(i, 'markdown 이 비어 있습니다. 지우려면 delete 를 씁니다.');
      return ops.push(e.do === 'insert' ? e : { ...e, from: e.block, to: e.to ?? e.block } as BlockOp);
    }
    // 같은 블록의 여러 곳을 고칠 때는 앞에서 고친 글에 이어서 고칩니다.
    const now = (n: number) => words.get(n) ?? readable(blocks[n - 1]);
    const places = (e.block ? [e.block] : blocks.map((_, k) => k + 1)).filter((n) => now(n).includes(e.old));
    if (!places.length) wrong(i, `${brief(e.old)} 을 ${e.block ? `${e.block}번 블록에서` : '글에서'} 찾지 못했습니다. 한 블록 안의 글을 read_page 에 보인 그대로 적어 주세요.`);
    if (places.length > 1) wrong(i, `${brief(e.old)} 이 ${places.join(', ')}번 블록에 있습니다. 앞뒤 글을 더 적거나 block 을 적어 주세요.`);
    const [n] = places;
    if (times(now(n), e.old) > 1) wrong(i, `${brief(e.old)} 이 ${n}번 블록에 여러 번 나옵니다. 앞뒤 글을 더 적어 주세요.`);
    words.set(n, now(n).split(e.old).join(e.new));
  });
  for (const [n, md] of words) ops.push(md.trim() ? { do: 'replace', from: n, to: n, markdown: md } : { do: 'delete', from: n, to: n });

  const plan = planBlocks(blocks, ops, kept);
  if (!plan.dropped) return plan.blocks;
  const op = ops.find((x) => !plan.done.includes(x))!;
  const where = 'from' in op ? `${op.from === op.to ? op.from : `${op.from}번부터 ${op.to}`}번 블록` : `${op.after}번 아래에 넣기`;
  const all = blocks.join('\n');
  const why = 'markdown' in op && [...op.markdown.matchAll(/draft-image:\w+/g)].some(([src]) => !all.includes(src))
    ? '글에 없는 그림 주소가 들어 있습니다. 그림은 add_picture 로 넣습니다.'
    : kept.length && !planBlocks(blocks, ops).dropped
      ? '글쓴이가 퇴고에서 그대로 두기로 한 문장이 들어 있습니다. 글쓴이가 그 문장을 콕 집어 고쳐 달라고 했다면 kept 를 true 로 적어 주세요.'
      : '한 블록에 두 가지 일을 함께 시켰거나, 옮길 자리가 옮기는 블록 안에 있습니다. 한 블록에는 한 가지 일만 적어 주세요.';
  throw new Error(`${where}: ${why} 아무것도 고치지 않았습니다.`);
}

/** 한 번에 보내는 글의 길이. 이보다 길면 나눠 읽습니다. */
const MOST = 20_000;
export const numbered = (md: string, n: number) => `⟦${n}⟧\n${isBlank(md) ? '(빈 줄)' : readable(md)}`;

export function pageText({ id, state, meta, blocks, version }: { id: string; state: string; meta: Pick<Meta, 'title' | 'description' | 'tags'>; blocks: string[]; version: string }, from = 1) {
  const pictures = picturesOf(blocks);
  const head = [
    `id: ${id}`, `상태: ${state}`, `version: ${version}`,
    `제목: ${meta.title.trim() || '(없음)'}`, `설명: ${meta.description.trim() || '(없음)'}`, `태그: ${meta.tags.join(', ') || '(없음)'}`,
    ...(pictures.length ? [`그림: ${pictures.map((p) => `${p.id} (${p.block}번 블록${p.alt ? `, ${p.alt}` : ''})`).join(', ')}`] : []),
  ];
  const rows: string[] = [];
  let size = 0;
  let next = Math.min(Math.max(1, from), Math.max(1, blocks.length));
  for (; next <= blocks.length; next++) {
    const row = numbered(blocks[next - 1], next);
    if (rows.length && size + row.length > MOST) break;
    rows.push(row);
    size += row.length;
  }
  if (next <= blocks.length) rows.push(`(글이 길어 여기서 끊었습니다. 모두 ${blocks.length}블록이고, 이어서 읽으려면 from 에 ${next} 을 적습니다.)`);
  return head.join('\n') + '\n\n' + rows.join('\n\n');
}

/** 고친 뒤 달라진 블록만 새 번호로 보여 줍니다. */
export function changedText(was: string[], now: string[]) {
  const old = new Set(was);
  const rows = now.flatMap((md, i) => (old.has(md) || isBlank(md) ? [] : [numbered(md, i + 1)]));
  const text = rows.join('\n\n');
  return text.length > 8000 ? text.slice(0, 8000) + '\n(뒤는 줄였습니다.)' : text;
}

/** MCP 로 이어진 프로그램을 글쓴이가 아는 이름으로 */
export function callerName(client: string) {
  if (/claude/i.test(client)) return 'Claude';
  if (/codex|chatgpt|openai/i.test(client)) return 'ChatGPT';
  if (/gemini/i.test(client)) return 'Gemini';
  if (/grok/i.test(client)) return 'Grok';
  if (/cursor/i.test(client)) return 'Cursor';
  return '다른 AI';
}
