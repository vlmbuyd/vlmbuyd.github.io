/**
 * 임시 저장에 무엇을 남길지 정하는 규칙.
 *
 * - 아직 발행하지 않은 글: 무언가 썼으면 남깁니다. 아무것도 쓰지 않은 빈 글은 남기지 않습니다.
 * - 이미 발행한 글: 열어 보기만 했거나, 고쳤다가 발행했으면 남기지 않습니다.
 *   발행된 글과 실제로 내용이 달라졌을 때만 '고친 내용' 으로 남깁니다.
 * - 임시 저장을 지워도 블로그에 올라간 글은 그대로입니다. 이 브라우저(IndexedDB)의 사본만 지웁니다.
 */
import { deleteDraft, listDrafts, putDraft, type Draft } from './store';
import { readMeta, writeMeta } from './frontmatter';
import { docToMarkdown, markdownToDoc } from './markdown';

export const excerptOf = (d: Pick<Draft, 'body'>) =>
  d.body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`=()[\]!_~|-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 제목도 설명도 본문도 태그도 없는, 아직 아무것도 쓰지 않은 새 글 */
export function isEmptyDraft(d: Draft) {
  if (d.path || d.repoDraft) return false;
  const m = readMeta(d.frontMatter);
  if (m.review?.title.trim() || m.review?.rating != null || m.photo || m.spoiler) return false;
  return !d.title.trim() && !m.description.trim() && !m.tags.length && !excerptOf(d) && !/!\[/.test(d.body);
}

/** 편집기가 쓰는 모양으로 맞춘 본문과 머리말. 글자 정리 차이만으로 '고쳤다' 고 보지 않게 합니다. */
export type Base = { body: string; frontMatter: string };
export function baseOf(p: Base): Base {
  return { body: docToMarkdown(markdownToDoc(p.body)), frontMatter: writeMeta(readMeta(p.frontMatter), p.frontMatter) };
}
export function differs(base: Base, body: string, frontMatter: string) {
  return base.body !== docToMarkdown(markdownToDoc(body)) || base.frontMatter !== writeMeta(readMeta(frontMatter), frontMatter);
}

/** 임시 저장 목록에 보일 글인지 */
export function isSaved(d: Draft) {
  if (d.path) return !!d.dirty;
  return !isEmptyDraft(d);
}

export const isEdit = (d: Draft) => !!d.path;

/**
 * 임시 저장 목록을 읽으면서, 남길 필요가 없는 사본(빈 새 글, 고친 것 없는 발행 글)은 지웁니다.
 * 지금 열어 둔 글(keep)은 건드리지 않습니다.
 * 예전 판에서 남은 '발행 뒤 고침' 사본은 발행된 글과 견줄 수 있으면(check) 견줘 보고, 같으면 지웁니다.
 */
export async function savedDrafts(keep?: string, check?: (path: string) => Promise<Base | undefined>) {
  const all = await listDrafts();
  const out: Draft[] = [];
  for (const d of all) {
    if (d.id === keep) continue;
    if (d.path && d.dirty && !d.published && check) {
      try {
        const pub = await check(d.path);
        if (pub) {
          const still = differs(baseOf(pub), d.body, d.frontMatter);
          const next = { ...d, published: pub, dirty: still };
          if (still) await putDraft(next);
          Object.assign(d, next);
        }
      } catch {
        /* 확인하지 못하면 그대로 남겨 둡니다. */
      }
    }
    if (isSaved(d)) out.push(d);
    else await deleteDraft(d.id);
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}
