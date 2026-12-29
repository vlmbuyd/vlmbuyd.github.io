/** 앱을 닫거나 업데이트하기 전에, 열어 둔 모든 글을 저장합니다. 창을 닫아도 되는지는 Workspace 가 한 번만 답합니다. */
const saves = new Set<() => Promise<boolean>>();

export function beforeQuit(save: () => Promise<boolean>) {
  saves.add(save);
  return () => void saves.delete(save);
}
/** 하나라도 저장하지 못했으면 거짓 */
export const saveAll = async () => (await Promise.all([...saves].map((save) => save().catch(() => false)))).every(Boolean);
