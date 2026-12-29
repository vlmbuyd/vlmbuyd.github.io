/**
 * 브라우저 안(IndexedDB)에만 두는 임시 글 저장소.
 * 공개 저장소에는 아무것도 올리지 않고, 발행 버튼을 눌렀을 때만 글이 밖으로 나갑니다.
 *
 * drafts    : 쓰는 중인 글 하나하나 (머리말, 본문, 편집기 문서)
 * images    : 붙여 넣은 그림 원본. 발행할 때 public/images 로 올라갑니다.
 * snapshots : 되돌아갈 수 있는 지난 판. 글마다 최근 것만 남깁니다.
 * kv        : 설정과 라이팅 스킬 사본
 */
import type { JSONContent } from '@tiptap/core';
import type { DoodleEntry } from '@/lib/visuals';

export type Draft = {
  id: string;
  /** 이미 올라간 글을 고칠 때의 저장소 경로 */
  path?: string;
  /** content/drafts 에서 불러온 초안이면 그 경로. 발행할 때 같은 커밋에서 지웁니다. */
  repoDraft?: string;
  /** 저장소 초안을 마지막으로 주고받은 판의 sha. AI 가 정리본을 올렸는지 알아보는 데 씁니다. */
  repoSha?: string;
  /** 불러올 때의 파일 sha. 그 사이 누가 고쳤는지 알아보는 데 씁니다. */
  sha?: string;
  /** 빈 페이지로 시작해 아직 어디에 올릴지(분류나 시리즈) 정하지 않은 글. 정하기 전에는 발행할 수 없습니다. */
  unplaced?: boolean;
  /** 시리즈 글의 파일 이름 앞머리 (예: ts-39-). 제목으로 주소를 지을 때 앞에 붙입니다. */
  slugPrefix?: string;
  /** 주소에 쓰는 파일 이름 (확장자 없이) */
  slug: string;
  /** --- 사이의 머리말 원문 */
  frontMatter: string;
  body: string;
  doc?: JSONContent;
  title: string;
  createdAt: number;
  updatedAt: number;
  publishedAt?: number;
  /** 발행된 뒤로 고친 적이 있는지 (발행된 글과 내용이 다른지) */
  dirty?: boolean;
  /** 마지막으로 발행된 머리말과 본문. 열어 보기만 한 글을 '고친 내용' 으로 남기지 않게 견주는 데 씁니다. */
  published?: { frontMatter: string; body: string };
  /** 퇴고에서 내가 지키기로 한 문장들 */
  keep?: string[];
  /** 퇴고에서 받아들인 Claude 의 문장들. 내가 그 뒤에 손댄 문장을 알아보는 데 씁니다. */
  ai?: string[];
  /** 편집기에서 새로 그린 썸네일 낙서. 발행할 때 src/data/doodles.json 에 함께 올립니다. */
  doodle?: { name: string; entry: DoodleEntry };
};

export type Snapshot = { id?: number; draftId: string; at: number; label?: string; frontMatter: string; body: string };
export type StoredImage = { id: string; draftId: string; blob: Blob; width: number; height: number; name: string };

const DB = 'blog-writer';
let dbp: Promise<IDBDatabase> | undefined;

function open() {
  dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('drafts', { keyPath: 'id' });
      db.createObjectStore('images', { keyPath: 'id' }).createIndex('draftId', 'draftId');
      db.createObjectStore('snapshots', { keyPath: 'id', autoIncrement: true }).createIndex('draftId', 'draftId');
      db.createObjectStore('kv');
    };
    // 열지 못했거나 브라우저가 닫았으면, 다음에 저장할 때 새로 엽니다.
    const again = () => {
      dbp = undefined;
    };
    req.onsuccess = () => {
      req.result.onclose = again;
      resolve(req.result);
    };
    req.onerror = () => {
      again();
      reject(req.error);
    };
  });
  return dbp;
}

function wrap<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(store: string, mode: IDBTransactionMode = 'readonly') {
  return (await open()).transaction(store, mode).objectStore(store);
}

/* ── 글 ── */

export async function listDrafts() {
  const all = await wrap((await tx('drafts')).getAll() as IDBRequest<Draft[]>);
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}
export async function getDraft(id: string) {
  return wrap((await tx('drafts')).get(id) as IDBRequest<Draft | undefined>);
}
export async function putDraft(d: Draft) {
  const store = await tx('drafts', 'readwrite');
  await new Promise<void>((resolve, reject) => {
    store.transaction.oncomplete = () => resolve();
    store.transaction.onabort = () => reject(store.transaction.error);
    store.put(d);
  });
  changed(d.id);
}

/** 글이 바뀌었다고 화면에 알립니다. 앱의 사이드바와 보관함 사본이 듣습니다. */
export const DRAFTS_CHANGED = 'blog-writer:drafts';
function changed(id: string, removed = false) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DRAFTS_CHANGED, { detail: { id, removed } }));
}

export async function deleteDraft(id: string) {
  await wrap((await tx('drafts', 'readwrite')).delete(id));
  for (const store of ['images', 'snapshots']) {
    const s = await tx(store, 'readwrite');
    const keys = await wrap(s.index('draftId').getAllKeys(id));
    for (const k of keys) s.delete(k);
  }
  changed(id, true);
}

/* ── 지난 판 ── */

const KEEP_SNAPSHOTS = 40;

export async function addSnapshot(s: Snapshot) {
  const store = await tx('snapshots', 'readwrite');
  await wrap(store.add(s));
  // 오래된 것부터 지웁니다. 직접 이름 붙여 저장한 판은 남깁니다.
  const rows = await wrap(store.index('draftId').getAll(s.draftId) as IDBRequest<Snapshot[]>);
  const auto = rows.filter((r) => !r.label).sort((a, b) => a.at - b.at);
  for (const r of auto.slice(0, Math.max(0, rows.length - KEEP_SNAPSHOTS))) if (r.id != null) store.delete(r.id);
}
export async function listSnapshots(draftId: string) {
  const rows = await wrap((await tx('snapshots')).index('draftId').getAll(draftId) as IDBRequest<Snapshot[]>);
  return rows.sort((a, b) => b.at - a.at);
}

/* ── 그림 ── */

const urls = new Map<string, string>();

export async function putImage(img: StoredImage) {
  await wrap((await tx('images', 'readwrite')).put(img));
}
export async function getImage(id: string) {
  return wrap((await tx('images')).get(id) as IDBRequest<StoredImage | undefined>);
}
/** 편집기와 미리보기에서 그림을 보여 줄 주소. 한 번 만든 주소는 다시 씁니다. */
export async function imageURL(id: string) {
  const cached = urls.get(id);
  if (cached) return cached;
  const img = await getImage(id);
  if (!img) return undefined;
  const url = URL.createObjectURL(img.blob);
  urls.set(id, url);
  return url;
}

/* ── 설정 ── */

export async function kvGet<T>(key: string) {
  return wrap((await tx('kv')).get(key) as IDBRequest<T | undefined>);
}
export async function kvSet(key: string, value: unknown) {
  await wrap((await tx('kv', 'readwrite')).put(value, key));
}

/** 브라우저가 공간이 모자랄 때 임시 글을 지우지 않도록 부탁합니다. */
export async function askPersist() {
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) await navigator.storage.persist?.();
  } catch {
    /* 지원하지 않는 브라우저는 그냥 넘어갑니다. */
  }
}

export function newId() {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
}
