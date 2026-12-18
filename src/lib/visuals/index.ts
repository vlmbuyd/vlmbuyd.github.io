/**
 * 블로그 그림 도구 모음. 편집기와 스킬 스크립트는 여기서 꺼내 씁니다.
 * 모두 브라우저와 Node 양쪽에서 돌아가는 순수 함수입니다(서버 전용 모듈을 쓰지 않습니다).
 *
 * 썸네일:  thumbnailPrompt → (AI) → parseDoodleReply → thumbnailSvg 로 미리보기 → toEntry + upsertDoodle 로 src/data/doodles.json 에 저장
 * 본문 그림: sketchPrompt → (AI) → parseSketchReply → sketchFigure 로 미리보기 → sketchFence 로 마크다운에 넣기
 */
export * from './rules';
export * from './spec';
export * from './doodle';
export * from './sketch';
export * from './check';
export * from './prompts';
export { PENCIL_FILTERS, PAPER_GRAIN, hexMix } from './pencil';
