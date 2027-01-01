/** 배포할 때마다 scripts/portfolio-pdf.mjs 가 새로 뽑는 PDF 의 주소. 화면의 내려받기와 스크립트가 같은 주소를 씁니다. */
export const projectPdf = (id: string) => `/portfolio/kim-yean-${id}.pdf`;
export const applicationPdf = (id: string) => (id === 'base' ? '/portfolio/kim-yean-portfolio.pdf' : `/portfolio/${id}/kim-yean-${id}.pdf`);
/** 페이지 주소. 공통 포트폴리오는 /portfolio, 회사별은 /portfolio/<파일 이름> 입니다. */
export const applicationPath = (id: string) => (id === 'base' ? '/portfolio/' : `/portfolio/${id}/`);
/** 개발자가 아닌 분께 보여 주는 포트폴리오와 이력서. 내용은 둘 다 content/profiles/story.md 에 있습니다. */
export const STORY_PATH = '/portfolio/story/';
export const STORY_RESUME = '/portfolio/story/kim-yean-resume.pdf';
