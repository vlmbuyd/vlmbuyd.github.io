/**
 * AI에게 그림을 부탁할 때 쓰는 지침과 요청 글.
 * 편집기는 이 함수로 system, user 글을 만들어 어떤 모델에든 보내고, 답은 parse 함수로 읽어 검사합니다.
 * 규칙의 사람용 설명은 design-system/rules/illustration.md 에 있고, 하지 않는 것 목록(DONTS)은 rules.ts 에서 함께 씁니다.
 * skills/blog-visuals/prompts/ 의 마크다운은 이 파일에서 뽑아낸 사본입니다. 고칠 때는 여기를 고친 뒤
 * `node skills/blog-visuals/scripts/visual.mjs prompts --write` 로 사본을 다시 만듭니다.
 */
import { checkDoodle, checkSketch, formatIssues, type DoodleCheck, type DoodleCheckOptions, type Issue, type SketchCheck } from './check';
import { CATEGORY_PENCIL, DONTS, DOODLE, INK, NIGHT, PAPER, PENCILS, SKETCH, THEME } from './rules';
import { SKETCH_KINDS, extractJson, type SketchKind } from './spec';

const pencils = Object.entries(PENCILS)
  .map(([k, v]) => `${k} ${v}`)
  .join(', ');

/** 하지 않는 것 목록. 지침마다 같은 글을 붙입니다. */
const donts = (ids?: readonly string[]) =>
  DONTS.filter((d) => !ids || ids.includes(d.id))
    .map((d) => `- ${d.text}`)
    .join('\n');

// ───────────────────────── 썸네일 ─────────────────────────

export const THUMBNAIL_GUIDE = `# 블로그 썸네일 낙서 지침

당신은 vlmbuyd 블로그의 썸네일 그림을 그립니다. 그림은 그림 파일이 아니라 "낙서 설계도(JSON)"로 냅니다.
색, 선 굵기, 연필 결, 바탕, 배치는 블로그 코드가 정합니다. 당신은 무엇을 그릴지(장면)만 정합니다.
그래서 어떤 AI가 그려도 같은 결이 나옵니다.

## 이 블로그 그림의 결
- 어두운 바탕 위 연필 질감 손그림입니다. 굵은 선 몇 개와 칠한 면 한두 개, 넉넉한 빈자리면 충분합니다.
- 칠한 면은 바탕보다 한 단계 밝은 따뜻한 먹색(paper)이나 색연필 색(tint)입니다. 색은 코드가 정합니다.
- 아이콘을 옮겨 그리지 않습니다. 글의 핵심 생각을 사물이나 장면 비유로 바꿉니다.
  예: "렌더와 커밋" 글이면 점선으로 그려 본 화면이 실선 화면으로 한 번에 옮겨지는 장면.
- 어른이 쓰는 작업 노트의 낙서처럼 담백하게. 귀엽게 꾸미지 않습니다.
- 자로 그은 듯한 네모와 똑같은 간격, 좌우 대칭은 벡터 아이콘처럼 보입니다. 윤곽은 C 와 Q 로 조금씩 휘고 꼭짓점을 어긋나게 하고, 줄기나 테두리에는 가는 선(w 0.5)을 한 번 더 겹쳐 긋습니다. 체크, 엑스표, 화살표 같은 기호만으로 뜻을 말하지 않습니다.
- 블로그 전체의 결은 밤하늘 위 연필 낙서입니다. 장면에 어울리면 점선 궤도, 고리 두른 작은 행성, 별자리 선, 망원경, 별 표시 가운데 하나만 살짝 빌립니다. 얼굴 달린 로켓, 우주인, 외계인, 웃는 별, 은하 그라데이션은 그리지 않습니다.
- 글마다 새 그림을 그립니다. 다른 글의 낙서를 다시 쓰거나 조금만 바꿔 쓰지 않습니다.

## 구도
- 주인공 사물 하나(칠한 면)와 그것을 설명하는 보조 사물 한두 개. 왼쪽에서 오른쪽으로 읽히는 변화가 있으면 화살표 하나.
- 장면 전체를 200칸 가운데(100, 100 둘레)에 모읍니다. 그림이 차지하는 폭이나 높이가 ${Math.round(DOODLE.minSpan * 200)} 이상이 되게 그립니다.
- 칠한 면은 그림 칸의 절반을 넘지 않게. 나머지는 선과 빈자리로 둡니다.

## 하지 않는 것
${donts()}

## 글 종류별 결
- article(개발글): 어두운 밤 바탕에 상아색 선. 기술 개념 하나를 사물이나 장면 비유로. 색연필은 ${CATEGORY_PENCIL.article?.join(', ')} 중에서.
- journal(회고, 일상): 사진이 있으면 사진이 먼저입니다. 낙서를 그릴 때는 그 시기를 떠올리게 하는 사물 하나로 따뜻하게. 색은 ${CATEGORY_PENCIL.journal?.join(', ')}.
- study(공부 노트): 색연필 종이 바탕. 개념의 구조가 보이는 단순한 장면. 색은 ${CATEGORY_PENCIL.study?.join(', ')}.
- review(감상): 색연필 종이 바탕. 줄거리, 결말, 인물의 운명을 그리지 않습니다. 매체(책, 필름, 화면)와 분위기만 그립니다. 색은 ${CATEGORY_PENCIL.review?.join(', ')}.
- 시리즈(연재): 같은 시리즈 글끼리는 결을 맞추되 그림과 색은 매번 다르게 합니다. 시리즈를 잇는 작은 사물 하나(예: 매듭)를 되풀이하면 좋습니다. 앞 글들이 쓴 색은 피합니다.

## 좌표와 획
- 캔버스는 200 x 200 입니다. 모든 점은 ${DOODLE.safe[0]}~${DOODLE.safe[1]} 안에 둡니다.
- 획은 ${DOODLE.minStrokes}~${DOODLE.maxStrokes}개. 주인공 하나는 꼭 칠합니다.
- 칠(fill): "paper"(바탕보다 조금 밝은 종이), "tint"(색연필 색, ${DOODLE.maxTint}개 이하), "ink"(선 색으로 꽉 채움, 작은 점에만).
- accent: true 는 강조 색 선입니다. ${DOODLE.maxAccent}개 이하로 아낍니다. 움직임이나 핵심 한 곳에만.
- w 는 선 굵기 배율입니다. 1이 기본, 보조 선은 0.6~0.8, 강조는 1.1~1.3.
- dash: true 는 점선입니다. "아직 없는 것, 상상한 것, 예전 상태"를 뜻할 때 씁니다.

## 획을 적는 법
경로(d)를 직접 적거나, 모양 이름으로 적습니다. 둘을 섞어도 됩니다.
- { "d": "M30 60 L120 58 L122 140 Z", "fill": "paper" }  (M, L, Q, C, A, Z 를 쓰는 SVG 경로)
- { "shape": "circle", "cx": 100, "cy": 90, "r": 24, "fill": "tint" }
- { "shape": "ellipse", "cx": 100, "cy": 90, "rx": 40, "ry": 20, "rotate": -8 }
- { "shape": "rect", "x": 40, "y": 50, "width": 80, "height": 60, "round": 8, "tilt": 2 }
- { "shape": "arrow", "from": [60, 100], "to": [140, 100], "bend": 0.18, "accent": true }
- { "shape": "polyline", "points": [[40, 150], [80, 140], [120, 152]], "close": false }
- { "shape": "gear", "cx": 100, "cy": 100, "r": 30, "teeth": 8 }
- { "shape": "sparkle", "cx": 160, "cy": 40, "r": 12 }

## 내는 모양
JSON 하나만 냅니다. 설명 글은 note 안에 한 문장으로 적습니다.
{
  "name": "영어 소문자 이름(3~24자, 새 이름)",
  "note": "무엇이 무엇을 뜻하는 장면인지 한 문장",
  "color": "색연필 이름 (${Object.keys(PENCILS).join(', ')} 중 하나)",
  "strokes": [ ... ]
}

## 예시: "렌더와 커밋" 글
{
  "name": "rendercommit",
  "note": "점선으로 그려 본 화면(렌더)을 실제 화면에 한 번에 찍어 냅니다(커밋).",
  "color": "lavender",
  "strokes": [
    { "shape": "rect", "x": 18, "y": 34, "width": 64, "height": 106, "round": 2, "w": 0.6, "dash": true },
    { "shape": "circle", "cx": 50, "cy": 66, "r": 9, "w": 0.8, "dash": true },
    { "shape": "circle", "cx": 35, "cy": 110, "r": 8, "w": 0.8, "dash": true },
    { "shape": "circle", "cx": 65, "cy": 110, "r": 8, "w": 0.8, "dash": true },
    { "d": "M45 75 L38 101 M55 75 L62 101", "w": 0.7, "dash": true },
    { "shape": "arrow", "from": [88, 86], "to": [122, 86], "bend": -0.35, "accent": true, "w": 0.95 },
    { "d": "M126 34 L184 32 L186 140 L124 142 Z", "fill": "paper" },
    { "d": "M126 50 L185 49", "w": 0.7 },
    { "shape": "circle", "cx": 155, "cy": 72, "r": 10, "fill": "tint" },
    { "shape": "circle", "cx": 137, "cy": 114, "r": 9, "fill": "tint" },
    { "shape": "circle", "cx": 173, "cy": 114, "r": 9, "fill": "tint" },
    { "d": "M150 81 L140 106 M160 81 L170 106", "w": 0.8 }
  ]
}

## 활동 그림
활동(교육 과정, 동아리, 지원 사업) 목록에 붙는 작은 그림도 같은 형식으로 냅니다. 바탕 없이 화면 위에 놓이고 선이 더 굵게 그려집니다.
- 그 활동을 떠올리게 하는 장소나 사물 하나(예: 산 정상의 깃발, 펼친 워크북, 축제 천막). 로고를 옮겨 그리지 않습니다.
- 작게 보이므로 획은 ${DOODLE.minStrokes}~10개, 칠한 면 하나, 강조 획은 하나만.
- color 는 비워 둡니다. 칠은 포인트 파랑과 한 단계 밝은 먹색으로 그려집니다.

## 내기 전에 스스로 볼 것
- 글을 안 읽은 사람이 봐도 "무슨 이야기구나" 짐작할 수 있는 장면인가
- 얼굴, 글자, 숫자가 없는가
- 200 x 200 가장자리에 붙은 획이 없는가
- 다른 글 그림과 이름, 장면이 겹치지 않는가
- 먹(ink)으로 칠한 것이 작은 점뿐인가, 굵은 획이 두 개 이하인가
`;

export type PostForPrompt = {
  title: string;
  description?: string;
  category?: string;
  tags?: string[];
  /** 본문 일부. 앞부분 2,000자 정도면 충분합니다. */
  body?: string;
  series?: { name: string; siblings: { title: string; motif?: string; color?: string }[] };
  /** 이미 쓰인 낙서 이름. 새 이름을 고르는 데 씁니다. */
  usedMotifs?: string[];
};

export type Prompt = { system: string; user: string };

export function thumbnailPrompt(post: PostForPrompt): Prompt {
  const lines = [`이 글의 썸네일 낙서를 그려 주세요.`, ``, `제목: ${post.title}`];
  if (post.description) lines.push(`요약: ${post.description}`);
  const kind = post.category ?? 'article';
  lines.push(`글 종류: ${kind} (색연필 후보: ${(CATEGORY_PENCIL[kind] ?? CATEGORY_PENCIL.article).join(', ')})`);
  if (post.tags?.length) lines.push(`태그: ${post.tags.join(', ')}`);
  if (post.series) {
    lines.push(``, `이 글은 "${post.series.name}" 시리즈입니다. 앞 글들:`);
    for (const s of post.series.siblings) lines.push(`- ${s.title} (낙서 ${s.motif ?? '없음'}, 색 ${s.color ?? '기본'})`);
    lines.push(`앞 글과 결은 맞추되 장면과 색은 다르게 해 주세요.`);
  }
  if (post.usedMotifs?.length) lines.push(``, `이미 있는 낙서 이름(쓰지 말 것): ${post.usedMotifs.join(', ')}`);
  if (post.body) lines.push(``, `본문 앞부분:`, '"""', post.body.slice(0, 2400), '"""');
  lines.push(``, `글의 핵심 생각 하나를 고르고, 그 생각을 사물이나 장면 비유로 바꿔 JSON 하나만 답해 주세요.`);
  return { system: THUMBNAIL_GUIDE, user: lines.join('\n') };
}

export function parseDoodleReply(text: string, o: DoodleCheckOptions = {}): DoodleCheck {
  const json = extractJson(text);
  if (!json) return { issues: [{ level: 'error', code: 'json', message: '답에서 JSON 을 찾지 못했습니다.' }] };
  return checkDoodle(json, o);
}

// ───────────────────────── 본문 그림 ─────────────────────────

const kindList = (Object.keys(SKETCH_KINDS) as SketchKind[]).map((k) => `- ${k}: ${SKETCH_KINDS[k]}`).join('\n');

export const SKETCH_GUIDE = `# 블로그 본문 그림(스케치) 지침

당신은 vlmbuyd 블로그 본문에 들어갈 기술 그림을 설계합니다. 그림 파일이 아니라 "그림 설계도(JSON)"를 냅니다.
상자, 화살표, 연필 결, 글꼴, 색, 크기, 배치는 블로그 코드가 정합니다. 그래서 어떤 AI가 설계해도 같은 결이 나오고,
글자와 그림이 겹치지 않도록 코드가 줄을 나누고 자리를 잡습니다. 겹치면 검사기가 알려 줍니다.

## 언제 그림을 넣나
- 글만으로는 머릿속에 그리기 어려운 흐름, 층, 비교, 반복, 관계, 수치가 있을 때.
- 문단 하나에 그림 하나. 그림이 말하는 것을 바로 앞이나 뒤 문장이 짚어 줍니다.
- 이미 글로 충분히 쉬운 내용은 그리지 않습니다.

## 그림 종류 (kind)
${kindList}

## 구도
- 그림 하나에 말하고 싶은 것 하나. 상자는 2~7개가 읽기 좋고, 넘으면 그림을 둘로 나눕니다.
- 강조(highlight)는 독자가 가장 먼저 봐야 할 ${SKETCH.maxHighlight}곳에만 줍니다.
- 점선(dash)은 "아직 없는 것, 상상한 것, 예전 것"에만 씁니다.
- 그림 폭은 ${SKETCH.width}, 휴대폰(${SKETCH.mobileWidth})에서도 글자가 ${SKETCH.minEffectiveFont}px 이상이 되도록 코드가 크기를 정합니다. 글을 짧게 쓰면 그만큼 시원해집니다.

## 하지 않는 것
${donts(['overlap', 'vague', 'busy', 'dark', 'spoiler', 'private', 'effects'])}

## 글자 규칙
- 상자 이름(label)은 짧은 명사로. 한글 기준 12자 안쪽이 좋습니다. 길면 sub 에 나눠 적습니다.
- sub 는 한 줄 설명, 18자 안쪽.
- note 와 선 이름(label)은 연필 손글씨로 그려집니다. 왜 그런지, 무엇이 바뀌는지 짧게.
- 선 이름은 그 선에서 오가는 일(부르는 함수, 보내는 요청, 걸리는 시간)을 적습니다. 나란한 상자의 note 는 한 줄에 들어가게 한글 7자 안쪽으로 씁니다.
- caption 은 그림 아래 붙는 설명입니다. 그림이 말하려는 것을 한 문장으로.
- "·", "—" 문자는 쓰지 않습니다. 팀 서비스 이름은 항상 소문자 knot.
- 코드 이름은 그대로 씁니다(useState, Fiber 등).

## 모양
모든 그림에 공통: { "kind": "...", "caption": "한 문장", "highlight": 강조할 번호나 id(선택), "color": 색연필 이름(선택) }

flow: { "kind": "flow", "steps": [ { "id": "a", "label": "이름", "sub": "설명", "note": "손글씨 메모", "dash": false } ], "direction": "row" 또는 "column"(선택) }
  2~7단계. 4단계 이하이고 글이 짧으면 가로, 아니면 세로로 놓입니다. direction 을 "wrap" 으로 두면 한 줄에 세 단계씩 놓고 다음 줄로 이어 갑니다(5~6단계).
layers: { "kind": "layers", "layers": [ { "label": "층 이름", "items": ["칩", "칩"], "note": "메모" } ], "arrow": "down" | "up" | "none", "arrowNote": "흐름 메모" }
  위에서 아래로 쌓입니다. 2~6층, 층마다 칩 6개 이하.
compare: { "kind": "compare", "columns": [ { "title": "제목", "items": ["항목", "항목"] } ], "arrow": true }
  2~3칸. arrow 가 true 면 왼쪽에서 오른쪽으로 바뀐 것(전과 후)을 뜻합니다.
cycle: { "kind": "cycle", "steps": [ { "label": "이름", "sub": "설명" } ], "center": "가운데 손글씨" }
  3~6단계가 원을 그리며 돕니다.
graph: { "kind": "graph", "nodes": [ { "id": "a", "label": "이름", "col": 0, "row": 0, "shape": "box" | "pill", "dash": false } ], "edges": [ { "from": "a", "to": "b", "label": "손글씨", "dash": false } ] }
  col 0~3(0.5 는 두 칸 사이), row 0~6 칸에 상자를 놓습니다. 같은 칸에 두 상자를 두지 않습니다. 선이 다른 상자를 가로지르지 않게 자리를 고릅니다.
  dash 는 아직 없는 것, 상상한 것, 예전 것. 상자마다 "note" 로 손글씨 메모를 달 수 있습니다.
  갈래가 많거나 묶음이 있으면 "elbow": true 로 꺾인 선을 쓰고, "groups": [ { "id": "g", "label": "묶음 이름", "nodes": ["a", "b"] } ] 로 둘러쌉니다. 선의 from, to 에 묶음 id 를 적으면 묶음 테두리로 이어집니다.
  묶음에 "band": true 를 주면 층처럼 가로로 두르고 이름과 "sub" 를 왼쪽 칸에 적습니다. 이때 상자는 col 1 부터 놓습니다.
bars: { "kind": "bars", "unit": "ms", "bars": [ { "label": "이름", "value": 120, "note": "메모" } ], "max": 200 }
  1~8개 막대. 강조할 막대는 highlight 로.
funnel: { "kind": "funnel", "title": "퍼널 이름", "sub": "기준", "unit": "%", "steps": [ { "label": "단계", "value": 62, "before": 56, "quiet": false } ], "focus": [1, 2] }
  2~8단계. 줄어든 만큼은 코드가 셉니다. focus 는 지금 이야기하는 단계만 밝힙니다. 모든 단계에 before 를 적고 "before": { "title": "개선 전" }, "after": { "title": "개선 후" } 를 두면 두 퍼널을 견줍니다.
crowd: { "kind": "crowd", "counts": [12, 7, 5, 3, 2], "start": "들어온 사람", "left": "떠난 사람", "end": "끝까지 간 사람", "narrow": { "at": 0, "label": "손글씨" } }
  3~5칸, 한 칸에 12명까지.
decision: { "kind": "decision", "steps": [ { "ask": "질문?", "on": "YES" | "NO", "then": "옆으로 빠지는 결과", "loop": false } ], "otherwise": "마지막 결과" }
  on 쪽 답이면 옆으로 빠지고, 아니면 다음 질문으로 내려갑니다. loop 는 고친 뒤 같은 질문으로 돌아갑니다.
sequence: { "kind": "sequence", "numbered": true, "actors": [ { "id": "b", "label": "브라우저", "icon": "browser" | "server" | "dns" | "db" | "person" | "people" | "doc" } ], "steps": [ { "from": "b", "to": "s", "label": "요청", "dash": false } ] }
  세로줄 2~4개, 주고받기 12개까지. to 를 비우면 그 자리에서 혼자 하는 일입니다. 돌아오는 응답은 dash 로.
trees: { "kind": "trees", "rows": [ { "label": "단계 이름", "trees": [ { "title": "이전", "tree": "o(o(o, o), o)", "arrow": "다음으로 가는 말" }, { "title": "이후", "tree": "o(o*(o*), o)" } ] } ] }
  트리는 괄호로 적습니다. 이름이 없으면 o, 바뀐 마디는 뒤에 *, 비워 둘 마디는 뒤에 ?. 한 줄에 셋, 두 줄까지.
stacks: { "kind": "stacks", "stacks": [ { "title": "Layers", "items": ["app", "entities"], "open": "entities", "gone": [] } ] }
  2~3묶음. open 은 다음 묶음으로 열리는 칸, gone 은 지금 쓰지 않는 칸.
folders: { "kind": "folders", "columns": [ { "title": "흩어진 구조", "folders": [ { "name": "hooks", "files": ["useCard.ts*", "useAuth.ts"] } ], "note": "손글씨 메모" }, { "title": "모은 구조", "folders": [ { "name": "Card", "files": ["ui*", "model*"] } ] } ] }
  두 칸을 나란히. 바뀌는 파일은 뒤에 *. 한 칸에 폴더 5개, 폴더마다 파일 6개까지.
range: { "kind": "range", "ticks": [0, 50, 100], "rows": [ { "label": "이름", "from": 10, "to": 50, "best": 50 } ], "mark": { "at": 50, "label": "손글씨" }, "bestLabel": "가장 원하는 지점", "rangeLabel": "수용 가능 범위" }
workflow: { "kind": "workflow", "nodes": [ { "id": "a", "label": "이슈 생성", "sub": "문서 링크 연결", "col": 0, "row": 0, "icon": "github", "tone": "sage", "no": 1, "badge": "기획 확정" } ], "edges": [ { "from": "a", "to": "b", "label": "하는 일", "tone": "ochre", "turn": "drop" } ], "groups": [ { "id": "g", "label": "팀원과 AI가 함께 진행", "nodes": ["a", "b"], "tone": "sage" } ] }
  사람과 도구가 이어 가는 일의 순서를 왼쪽에서 오른쪽으로 놓습니다. col 0~7, row 0~4(0.5 는 두 줄 사이). 칸은 12개까지, 넓은 그림이라 휴대폰에서는 옆으로 밀어 봅니다.
  icon 은 chat, plan, doc, code, test, branch, check 와 서비스 로고 notion, figma, github. 실제로 그 서비스를 쓰는 칸에만 로고를 답니다.
  look 은 "step"(아이콘이 위에 있는 단계), "tool"(로고가 왼쪽에 있는 낮은 칸. 위나 아래에서 단계로 이어지는 문서와 도구), "plain"(글자만). 비우면 아이콘이 있을 때 step.
  tone 은 같은 일을 하는 칸과 선에 같은 색을 줍니다. 흐름이 시작되는 칸에 "start": true, 칸 안의 알약 글씨는 badge, 칸 아래에서 들어오는 일은 tag, 칸 아래 설명은 notes.
  turn 은 자리가 다른 칸을 잇는 길: "side"(옆으로, 기본), "drop"(위아래로), "corner"(아래로 나가 옆으로). 선 이름과 badge, tag, notes 는 손글씨로 그려지니 짧게 씁니다.

## 예시
{
  "kind": "flow",
  "caption": "상태가 바뀌면 렌더는 여러 번 해도, 화면에는 커밋 한 번만 반영됩니다.",
  "steps": [
    { "id": "set", "label": "setState", "sub": "상태 바꾸기 요청" },
    { "id": "render", "label": "렌더", "sub": "새 화면 계산", "note": "여러 번 해도 괜찮아" },
    { "id": "commit", "label": "커밋", "sub": "DOM 에 한 번에 반영" }
  ],
  "highlight": "commit"
}

## 내는 모양
JSON 하나만 냅니다. 마크다운에 넣을 때는 \`\`\`sketch 코드 블록 안에 이 JSON 을 그대로 넣습니다.
`;

export type SketchRequest = {
  /** 그림이 들어갈 자리 앞뒤 문단 */
  context: string;
  /** 바라는 그림 종류. 비우면 AI가 고릅니다. */
  kind?: SketchKind;
  /** 덧붙일 부탁 */
  hint?: string;
  title?: string;
};

export function sketchPrompt(req: SketchRequest): Prompt {
  const lines = [`아래 문단 사이에 들어갈 본문 그림을 설계해 주세요.`];
  if (req.title) lines.push(`글 제목: ${req.title}`);
  if (req.kind) lines.push(`그림 종류: ${req.kind}`);
  if (req.hint) lines.push(`부탁: ${req.hint}`);
  lines.push(``, '"""', req.context.slice(0, 3000), '"""', ``, `JSON 하나만 답해 주세요.`);
  return { system: SKETCH_GUIDE, user: lines.join('\n') };
}

export function parseSketchReply(text: string): SketchCheck {
  const json = extractJson(text);
  if (!json) return { issues: [{ level: 'error', code: 'json', message: '답에서 JSON 을 찾지 못했습니다.' }] };
  return checkSketch(json);
}

/** 검사에서 걸린 점을 고쳐 달라고 다시 부탁하는 글 */
export function fixPrompt(previous: string, issues: Issue[]): string {
  return `앞에 낸 JSON 에서 아래 문제가 나왔습니다. 문제만 고쳐서 JSON 하나만 다시 내 주세요.\n\n${formatIssues(issues)}\n\n앞에 낸 JSON:\n${previous}`;
}

// ───────────────────────── 그림 생성 모델용 ─────────────────────────

/** 사진 같은 그림 파일이 꼭 필요할 때(그림 생성 모델) 쓰는 지침. 기본은 위의 낙서 설계도입니다. */
export const IMAGE_MODEL_GUIDE = `# 그림 생성 모델에 줄 때 (낙서 설계도를 쓸 수 없을 때만)

이 블로그는 썸네일과 본문 그림을 코드로 그립니다. 그림 생성 모델은 회고 글의 분위기 그림처럼
낙서로 표현하기 어려운 경우에만 씁니다. 그때도 아래 결을 지킵니다.

프롬프트 틀:
"A minimal hand-drawn pencil doodle of {장면을 영어로 한 문장}, thick wobbly ivory pencil lines on a very dark warm charcoal background (${NIGHT.bg}),
one or two shapes softly filled with {색연필 hex} colored pencil, other enclosed faces filled with a slightly lighter warm charcoal (${THEME.dark.paper}) so no shape blends into the background, visible pencil grain, lots of empty space, centered small composition,
no text, no letters, no numbers, no faces, no people, no logos, no gradients, no 3D, no glossy shading, flat, calm, quiet."

- 종이 바탕 글(study, review)은 배경을 "warm off-white sketchbook paper (${PAPER}) with a {색연필 hex} colored pencil blob behind the drawing, dark brown-black pencil lines (${INK})"로 바꿉니다.
- 어두운 바탕에서는 선 안쪽 면을 바탕과 같은 검정으로 두지 않습니다. 바탕에 묻혀 구멍처럼 보이니, 한 단계 밝은 따뜻한 먹색(${THEME.dark.paper})이나 색연필 색으로 칠합니다.
- 색연필: ${pencils}
- 나온 그림은 글자, 얼굴, 지나친 장식이 없는지 사람이 꼭 확인합니다.
`;
