/** 배포할 때마다 scripts/portfolio-pdf.mjs 가 새로 뽑는 PDF 의 주소. 화면의 내려받기와 스크립트가 같은 주소를 씁니다. */
export const projectPdf = (id: string) => `/portfolio/kim-yean-${id}.pdf`;
export const applicationPdf = (id: string) => (id === 'base' ? '/portfolio/kim-yean-portfolio.pdf' : `/portfolio/${id}/kim-yean-${id}.pdf`);
/** 페이지 주소. 공통 포트폴리오는 /portfolio, 회사별은 /portfolio/<파일 이름> 입니다. */
export const applicationPath = (id: string) => (id === 'base' ? '/portfolio/' : `/portfolio/${id}/`);
