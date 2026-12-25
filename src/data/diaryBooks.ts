import copy from './page-copy.json';

/**
 * 한 시기의 일기만 모은 책. 일기는 content/notebook 한 곳에만 있고, 책은 날짜를 보고 그 일기를 불러옵니다.
 * 그래서 일기를 쓰거나 고치면 연도 페이지와 책이 함께 바뀝니다. 끝(until)이 없는 책은 지금 쓰는 중이라, 새로 쓴 일기가 저절로 들어갑니다.
 * 시기가 끝나면 until 을 적고, 새 시기는 아래에 한 권을 더합니다. 기간 안의 일기 가운데 이 책의 이야기가 아닌 것은 except 에 적습니다.
 */
export type DiaryBook = {
  id: 'military' | 'woowacourse' | 'jobhunt';
  /** 책 이름. page-copy.json 의 '/diary' 에서 '이름 제목', '이름 소개' 를 찾습니다. */
  name: string;
  title: string;
  note: string;
  from: string;
  until?: string;
  except?: string[];
  /** 표지 종이와 그림, 책갈피 끈의 색 */
  paper: string;
  accent: string;
};

const text = copy['/diary'];

export const DIARY_BOOKS: DiaryBook[] = [
  { id: 'military', name: '군대 일기', title: text['군대 일기 제목'], note: text['군대 일기 소개'], from: '2021-03-09', until: '2022-07-31', paper: '#bcc4a2', accent: '#6d7d4b' },
  // 프리코스 과제를 하던 때부터 레벨 4가 끝난 날까지
  { id: 'woowacourse', name: '우아한테크코스', title: text['우아한테크코스 제목'], note: text['우아한테크코스 소개'], from: '2025-10-16', until: '2026-11-13', paper: '#aecbd3', accent: '#2f7d86' },
  // 레벨 4가 끝난 다음 월요일부터
  { id: 'jobhunt', name: '취준 일기', title: text['취준 일기 제목'], note: text['취준 일기 소개'], from: '2026-11-16', paper: '#e3c79b', accent: '#b8603f' },
];

/** 파일 이름(2026-11-13-2)만 보고 어느 책의 일기인지 정합니다. */
export const inDiaryBook = (book: Pick<DiaryBook, 'from' | 'until' | 'except'>, id: string) => {
  const day = id.slice(0, 10);
  return day >= book.from && (!book.until || day <= book.until) && !book.except?.includes(id);
};
