import { DIARY_BOOKS, inDiaryBook } from '@/data/diaryBooks';

/** 소유자 메뉴와 편집기가 공유하는 주소 목록. URL로 임의의 저장소 경로를 지정할 수 없습니다. */
const pages = new Map([
  ['/', '첫 화면'], ['/posts', '글'], ['/posts/all', '전체 글'], ['/about', '소개'], ['/projects', '프로젝트'],
  ['/shelf', '서재'], ['/shelf/notes', '학습 노트'], ['/shelf/series', '시리즈'],
  ['/diary', '생각들'], ['/portfolio', '포트폴리오'],
]);

export type PageSource = {
  path: string;
  title: string;
  copy?: string;
  part?: number;
  year?: string;
  /** 다른 페이지에 빌려 보여 준 글 제목처럼, 글 파일의 머리말만 고칩니다. */
  post?: boolean;
};

const POST_FILE = /^content\/posts\/(article|journal|review|study)\/[0-9A-Za-z가-힣_-][0-9A-Za-z가-힣._-]*\.md$/;

/** 화면에 data-page-post 로 적힌 글 파일. 정해 둔 글 폴더 밖의 경로는 받지 않습니다. */
export function postSource(path: string | undefined): PageSource | undefined {
  const file = path?.normalize('NFC');
  return file && POST_FILE.test(file) ? { path: file, title: '글', post: true } : undefined;
}

export function pageSource(pathname: string, entry?: string): PageSource | undefined {
  let url: string;
  try {
    url = decodeURIComponent(pathname).normalize('NFC').replace(/\/$/, '') || '/';
  } catch {
    return;
  }
  const title = pages.get(url);
  if (title) return { title, copy: url, path: 'src/data/page-copy.json' };
  const year = url.match(/^\/diary\/(\d{4})$/)?.[1];
  if (year) {
    if (entry && (!/^\d{4}-\d{2}-\d{2}(-\d+)?$/.test(entry) || !entry.startsWith(year + '-'))) return;
    return { title: year + '년의 기록', year, path: entry ? 'content/notebook/' + entry + '.md' : '' };
  }
  const book = DIARY_BOOKS.find((b) => url === '/diary/books/' + b.id);
  if (book) {
    if (entry && (!/^\d{4}-\d{2}-\d{2}(-\d+)?$/.test(entry) || !inDiaryBook(book, entry))) return;
    return { title: book.name, year: book.id, path: entry ? 'content/notebook/' + entry + '.md' : '' };
  }
  const match = /^\/(projects|activities|shelf\/books|shelf)\/([a-zA-Z0-9가-힣-]+)(?:\/(\d{2}))?$/.exec(url);
  if (!match) return;
  const [, kind, id, part] = match;
  if (part && (kind !== 'projects' || Number(part) === 0)) return;
  const [folder, label] = {
    'shelf/books': ['books', '서평'], shelf: ['series', '서재'], activities: ['activities', '활동'], projects: ['projects', '프로젝트'],
  }[kind]!;
  return { path: 'content/' + folder + '/' + id + '.md', title: label, part: part ? Number(part) : undefined };
}

export const isPageEditable = (pathname: string) => !!pageSource(pathname);
