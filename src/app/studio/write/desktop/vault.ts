/**
 * 쓰는 글을 Mac의 문서 폴더에 마크다운으로도 남깁니다. 앱 안의 저장소가 원본이고 폴더의 파일은 사본입니다.
 * 글은 저장하고 2초 뒤에 옮기고, 지운 글의 사본은 휴지통으로 보냅니다.
 */
import { DRAFTS_CHANGED, getDraft, getImage, listDrafts, type Draft } from '../lib/store';
import { draftImageIds, extOf } from '../lib/images';
import { joinPost } from '../lib/frontmatter';
import { isEmptyDraft, isSaved } from '../lib/drafts';

/** 올라간 글을 고치는 사본도, 아직 발행하지 않은 글도 남깁니다. */
async function copy(d: Draft) {
  if (!isSaved(d) || isEmptyDraft(d)) return;
  let text = joinPost(d.frontMatter, d.body);
  const names = new Map<string, string>();
  for (const id of draftImageIds(text)) {
    const image = await getImage(id);
    if (!image) continue;
    const name = `${id}.${extOf(image.blob.type)}`;
    names.set(name, id);
    text = text.split(`draft-image:${id}`).join(`그림/${name}`);
  }
  const missing = await window.studio.vault.save({ id: d.id, title: d.title, text, images: [...names.keys()] });
  for (const name of missing) {
    const image = await getImage(names.get(name)!);
    if (image) await window.studio.vault.image(name, new Uint8Array(await image.blob.arrayBuffer()));
  }
}

export function watchVault(onError: (message: string) => void) {
  const waiting = new Map<string, ReturnType<typeof setTimeout>>();
  const fail = () => onError('문서 폴더의 보관함에 사본을 남기지 못했어요. 시스템 설정에서 문서 폴더 접근을 허용했는지 확인해 주세요.');
  const change = (e: Event) => {
    const { id, removed } = (e as CustomEvent<{ id: string; removed: boolean }>).detail;
    clearTimeout(waiting.get(id));
    waiting.delete(id);
    if (removed) return void window.studio.vault.remove(id).catch(fail);
    waiting.set(id, setTimeout(async () => {
      waiting.delete(id);
      const d = await getDraft(id);
      if (d) await copy(d).then(() => onError(''), fail);
    }, 2000));
  };
  window.addEventListener(DRAFTS_CHANGED, change);
  // 지난번에 닫으면서 미처 옮기지 못한 글까지 한 번 맞춥니다.
  void listDrafts().then(async (all) => {
    for (const d of all) await copy(d);
  }).catch(fail);
  return () => {
    window.removeEventListener(DRAFTS_CHANGED, change);
    waiting.forEach(clearTimeout);
  };
}
