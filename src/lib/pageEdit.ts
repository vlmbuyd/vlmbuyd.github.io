/** 소유자 메뉴와 편집기가 공유하는 주소 목록. URL로 임의의 저장소 경로를 지정할 수 없습니다. */
const pages = new Map([
  ['/', '첫 화면'], ['/posts', '글'], ['/activities', '활동'], ['/projects', '프로젝트'],
  ['/shelf', '서재'], ['/shelf/notes', '학습 노트'], ['/shelf/series', '시리즈'],
  ['/diary', '생각들'], ['/portfolio', '포트폴리오'],
]);

export type PageSource = {
  path: string;
  title: string;
  copy?: string;
  part?: number;
  year?: string;
};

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
