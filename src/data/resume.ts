/**
 * 이력 데이터.
 * 나중에 모아(moa-career)에서 관리하는 이력과 맞출 수 있도록 화면과 분리해 두었습니다.
 * 이 파일을 갱신하면 소개 페이지와 첫 화면에 함께 반영됩니다.
 */

/** 걸어온 길 끝에 붙는 학력. 활동은 content/activities 에서 읽습니다. */
export const EDUCATION = { period: '2020.03 ~ 2026.02', title: '한양대학교 ERICA', detail: 'ICT융합학부 미디어테크놀로지 전공', mark: 'hanyang' } as const;

/** 소개 페이지 끝에 작게 적는 도구. 묶음마다 한 줄입니다. */
export const SKILLS = [
  { group: '주로 쓰는 것', items: ['TypeScript', 'React', 'TanStack Query', 'Zustand', 'Vitest', 'Playwright'] },
  { group: '함께 다뤄 본 것', items: ['Next.js', 'Emotion', 'Webpack', 'Vite', 'Storybook', 'MSW', 'Electron', 'PWA'] },
  { group: '일하는 방식', items: ['Claude Code', 'Figma', 'GitHub', 'Jira', 'Notion'] },
];
