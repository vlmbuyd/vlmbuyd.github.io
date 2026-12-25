/**
 * 아직 올리지 않은 사진과 고친 내용을 이 브라우저에만 적어 둡니다.
 * 휴대폰은 다른 앱에 다녀오면 화면을 새로 여는 일이 잦아, 적던 코멘트가 사라지지 않게 하려는 것입니다.
 */
import type { Photo, Place } from '@/lib/albumEdit';

export type NewPhoto = Photo & { blob: Blob; w: number; h: number; taken?: string };
export type Draft = { places: Place[]; added: NewPhoto[]; edits: Record<string, Partial<Photo>>; removed: string[] };
export const EMPTY: Draft = { places: [], added: [], edits: {}, removed: [] };

/** 사진첩에서 바로 붙여 넣은 사진을 편집 화면으로 넘겨줍니다. */
export const handed: { files: File[] } = { files: [] };

const run = <T,>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('album-editor', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('draft');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('draft', mode);
      const req = act(tx.objectStore('draft'));
      tx.oncomplete = () => (open.result.close(), resolve(req.result));
      tx.onabort = tx.onerror = () => (open.result.close(), reject(tx.error));
    };
  });

export const loadDraft = () => run<Draft | undefined>('readonly', (s) => s.get('now')).catch(() => undefined);
export const saveDraft = (draft: Draft) => run('readwrite', (s) => s.put(draft, 'now'));
