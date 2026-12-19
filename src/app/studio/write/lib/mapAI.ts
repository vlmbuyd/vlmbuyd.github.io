/**
 * 컨셉 맵을 Claude 에게 만들어 달라고 합니다. 지침, 검사, 배치는 src/lib/conceptMapDraft.ts 에 있고
 * 저장소의 명령줄(skills/concept-map/scripts/map.mjs)과 똑같이 씁니다.
 * 키가 있으면 바로 부탁하고(ask), 없으면 AI 작업대에 요청문을 보여 줍니다(mapRequestText).
 */
import { mapFixPrompt, mapPrompt, mapRequestText, parseMapReply, type DraftCheck, type MapRequest } from '@/lib/conceptMapDraft';
import { ask } from './visualsAI';

export { mapRequestText };

export function drawMap(req: MapRequest, opts: { signal?: AbortSignal; onTry?: (n: number) => void } = {}) {
  return ask<DraftCheck>(mapPrompt(req), (t) => parseMapReply(t, req.current), { ...opts, fix: mapFixPrompt, what: '컨셉 맵' });
}

export const checkMapReply = (text: string, req: MapRequest) => parseMapReply(text, req.current);
export const mapFixRequest = mapFixPrompt;
