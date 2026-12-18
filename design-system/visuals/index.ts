/**
 * 그림 도구 모음. 블로그(`@/lib/visuals`), 편집기, 스킬 스크립트가 여기서 꺼내 씁니다.
 * 모두 브라우저와 Node 양쪽에서 돌아가는 순수 함수이고, 이 폴더 밖(블로그 코드)을 불러오지 않습니다.
 *
 * 썸네일:  thumbnailPrompt → (AI) → parseDoodleReply → thumbnailSvg 로 미리보기 → toEntry + upsertDoodle 로 낙서 저장
 * 본문 그림: sketchPrompt → (AI) → parseSketchReply → sketchFigure 로 미리보기 → sketchFence 로 마크다운에 넣기
 * 활동 그림: 썸네일과 같은 낙서 설계도 → checkDoodle → activitySvg 로 미리보기
 */
export * from './rules';
export * from './spec';
export * from './doodle';
export * from './thumbnail';
export * from './sketch';
export * from './check';
export * from './prompts';
export * from './hash';
export { PENCIL_FILTERS, PAPER_GRAIN, cssMix, hexMix, pencilDefs } from './pencil';
