import { pageList } from '@/lib/pages';

export const dynamic = 'force-static';

/** 글에서 링크로 걸 수 있는 페이지 목록. 편집기가 고르는 목록과 카드 미리보기에 씁니다(lib/pageIndex.ts). */
export const GET = () => Response.json(pageList());
