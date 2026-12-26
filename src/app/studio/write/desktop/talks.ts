/**
 * Claude 와 나눈 이야기를 이 Mac 에 보관합니다 (앱 전용).
 * 초안, 설정, 보관함 폴더와 섞이지 않게 데이터베이스를 따로 둡니다. 밖으로 보내지 않습니다.
 */
import type { Thread } from './chat';

const DB = 'blog-chat';
let dbp: Promise<IDBDatabase> | undefined;

function open() {
  dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('talks', { keyPath: 'key' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}
async function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  const req = run((await open()).transaction('talks', mode).objectStore('talks'));
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const readThreads = () => store<Thread[]>('readonly', (s) => s.getAll());
export const writeThread = (t: Thread) => store('readwrite', (s) => s.put(t));
export const eraseThread = (key: string) => store('readwrite', (s) => s.delete(key));
