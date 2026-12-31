/**
 * 발행할 때 일러스트가 없는 글에 낙서를 그려 함께 올립니다.
 * AI가 이어져 있으면 글을 읽고 그리게 하고, 없거나 늦거나 실패하면 src/lib/autoDoodle.ts 가 AI 없이 그립니다.
 * 어떤 경우에도 발행을 막지 않습니다. 이미 그림이 있는 글은 다시 그리지 않습니다.
 */
import { currentAI, desktop } from '@/lib/desktop';
import { autoDoodle, type AutoPost } from '@/lib/autoDoodle';
import { DOODLES } from '@/lib/doodles';
import { hasErrors, toEntry, type DoodleDraft, type DoodleEntry } from '@/lib/visuals';
import { chapterDrawn, seriesOf, type Place } from './place';
import type { Meta } from './frontmatter';

export type NewDoodle = { name: string; color?: string; entry: DoodleEntry };

/** AI가 그리는 것을 기다리는 시간 */
const WAIT = 60_000;

/**
 * 이 글만의 그림이 없는지. 시리즈에 새 글을 쓰면 시리즈의 낙서가 미리 채워지는데, 그것은 이 글의 그림으로 치지 않습니다.
 * 이미 올라간 글에 적힌 낙서는 시리즈와 같더라도 그대로 둡니다.
 */
export function needsDoodle(meta: Pick<Meta, 'motif' | 'extra'>, o: { first: boolean; own?: string; place?: Place }) {
  if (o.place && chapterDrawn(o.place, seriesOf(meta.extra).seriesOrder)) return false;
  if (!meta.motif) return true;
  return o.first && meta.motif !== o.own && meta.motif === o.place?.motif;
}

async function byAI(post: AutoPost, onStep: (step: string) => void): Promise<NewDoodle | undefined> {
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<undefined>((done) => {
    timer = setTimeout(() => {
      abort.abort();
      done(undefined);
    }, WAIT);
  });
  const draw = async () => {
    const { API_KEY, readSetting } = await import('./revise');
    const ready = desktop ? (await window.studio?.ai.state(currentAI().id))?.ok : !!readSetting(API_KEY);
    if (!ready || abort.signal.aborted) return undefined;
    onStep('글에 맞는 일러스트를 그리는 중');
    const { drawThumbnail } = await import('./visualsAI');
    const r = await drawThumbnail({ title: post.title, description: post.description ?? '', category: post.category, tags: post.tags ?? [], body: post.body }, { signal: abort.signal });
    if (!r.draft || !r.strokes || hasErrors(r.issues)) return undefined;
    const drawn: DoodleDraft = { ...r.draft, strokes: r.strokes };
    return { name: drawn.name, color: drawn.color, entry: toEntry(drawn) };
  };
  try {
    return await Promise.race([draw().catch(() => undefined), late]);
  } finally {
    clearTimeout(timer);
  }
}

export async function drawForPublish(post: AutoPost, onStep: (step: string) => void): Promise<NewDoodle> {
  const drawn = await byAI(post, onStep);
  if (drawn) return drawn;
  onStep('일러스트를 그려 넣는 중');
  const made = autoDoodle(post, DOODLES);
  return { name: made.name, color: made.color, entry: toEntry(made) };
}
