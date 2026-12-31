/** AI의 답에 적힌 일을 합니다: 블록 바꾸기, 도표 그리기, 그림 고치기, 썸네일. 글에 넣는 일은 편집기(editor/putWork.ts)가 합니다. */
import { hasErrors, toEntry, type DoodleDraft, type DoodleEntry } from '@/lib/visuals';
import type { AssistInput, AssistReply } from './assist';
import { planBlocks, swapPictures, type BlockOp } from './blockPlan';
import { editPicture, type PictureResult } from './pictures';
import { drawSketch, drawThumbnail } from './visualsAI';

export type Work = {
  /** 부탁할 때의 블록들과 일을 마친 뒤의 블록들. 고친 글이 없으면 둘 다 비워 둡니다. */
  before: string[];
  after: string[];
  /** 글에서 바꾼 곳의 수 (그림은 따로 셉니다) */
  changed: number;
  pictures: PictureResult[];
  /** was 는 바꾸기 전의 썸네일. 되돌릴 때 씁니다. */
  thumb?: { name: string; color?: string; entry: DoodleEntry; was?: { motif?: string; color?: string; doodle?: { name: string; entry: DoodleEntry } } };
  /** 하지 못한 일과 확인할 것 */
  notes: string[];
};

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** 이미 올라간 그림은 새 그림으로 바꿔도 저장소에 남습니다. */
const PUBLISHED = /^(https:\/\/vlmbuyd\.github\.io)?\/images\//;

export async function doWork(reply: AssistReply, input: Omit<AssistInput, 'history' | 'ask'>, draftId: string, signal: AbortSignal, step: (text: string) => void): Promise<Work | undefined> {
  const asked = input.blocks;
  if (!asked) return;
  const notes: string[] = [];
  const ops: BlockOp[] = [...(reply.blocks ?? [])];
  for (const d of reply.draws ?? []) {
    step('도표를 그리고 있어요');
    const at = d.block ?? d.after!;
    try {
      const r = await drawSketch({ context: asked.slice(Math.max(0, at - 3), at + 2).join('\n\n').slice(0, 6000), hint: d.ask, title: input.title || undefined }, { signal });
      if (!r.spec || hasErrors(r.issues)) throw new Error('도표가 검사를 넘지 못했어요. 부탁을 조금 바꿔 다시 해 주세요.');
      const markdown = '```sketch\n' + JSON.stringify(r.spec, null, 2) + '\n```';
      ops.push(d.block !== undefined ? { do: 'replace', from: d.block, to: d.block, markdown } : { do: 'insert', after: d.after!, markdown });
    } catch (e) {
      signal.throwIfAborted();
      notes.push(why(e));
    }
  }
  const plan = planBlocks(asked, ops, input.keep);
  if (plan.dropped) notes.push(`없는 블록을 가리키거나 지키기로 한 문장을 건드린 일 ${plan.dropped}개는 하지 않았어요.`);

  const pictures: PictureResult[] = [];
  for (const job of reply.images ?? []) {
    const p = input.pictures?.find((x) => x.id === job.image);
    if (!p) continue;
    step(job.ops.some((o) => o.op === 'hide') ? '그림에서 찾은 곳을 가리고 있어요' : '그림을 고치고 있어요');
    try {
      pictures.push(await editPicture(p, job.ops, draftId, input.seen?.find((x) => x.id === p.id)));
    } catch (e) {
      signal.throwIfAborted();
      notes.push(`${input.pictures!.length > 1 ? `${input.pictures!.indexOf(p) + 1}번째 그림: ` : ''}${why(e)}`);
    }
  }
  if (pictures.some((p) => PUBLISHED.test(p.from))) notes.push('이미 올린 그림을 바꿨어요. 다시 발행하면 글에는 새 그림이 보이지만, 예전 그림 파일은 블로그 저장소에 남아 있어요.');

  let thumb: Work['thumb'];
  if (reply.thumb) {
    step('썸네일을 그리고 있어요');
    try {
      const r = await drawThumbnail({ title: input.title || '제목 없음', description: input.description, category: input.category ?? 'article', tags: input.tags, body: input.body, hint: reply.thumb }, { signal });
      if (!r.draft || !r.strokes || hasErrors(r.issues)) throw new Error('썸네일이 검사를 넘지 못했어요. 바라는 장면을 조금 바꿔 다시 해 주세요.');
      const draft: DoodleDraft & { strokes: DoodleEntry['strokes'] } = { ...r.draft, strokes: r.strokes };
      thumb = { name: draft.name, color: draft.color, entry: toEntry(draft) };
    } catch (e) {
      signal.throwIfAborted();
      notes.push(why(e));
    }
  }

  const after = pictures.length ? swapPictures(plan.blocks, pictures) : plan.blocks;
  const moved = after.length !== asked.length || after.some((md, i) => md !== asked[i]);
  if (!moved && !thumb && !notes.length) return;
  return { before: moved ? asked : [], after: moved ? after : [], changed: plan.done.length, pictures, thumb, notes };
}
