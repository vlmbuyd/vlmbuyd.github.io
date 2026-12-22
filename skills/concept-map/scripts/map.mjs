#!/usr/bin/env node
// 블로그 컨셉 맵 명령줄. 어떤 AI 도구(Claude Code, Codex 등)든 이 명령으로 편집기와 같은 지침, 검사, 배치를 씁니다.
// 실행: node skills/concept-map/scripts/map.mjs <명령> ...  (블로그 저장소 뿌리에서, Node 22.18 이상)
//
//   guide [--write]                       지침을 보여 줍니다. --write 면 skills/concept-map/guide.md 사본을 다시 만듭니다.
//   list <글.md|지도.canvas>              글 속 컨셉 맵 목록 (번호, 줄, 제목, 카드 수)
//   show <글.md|지도.canvas> [--index N]  N번째 지도를 고치기 좋은 초안 JSON 으로 (기본 1)
//   check <초안.json|-> [--series]        초안 검사와 배치 결과 (--series: 시리즈 지도 파일 기준, 카드 80장까지)
//   build <초안.json|->                   글에 넣을 ```canvas 블록을 찍어 봅니다
//   put <글.md> <초안.json|-> (--index N | --after "문장 일부" | --before "문장 일부")
//                                         N번째 지도를 바꾸거나, 그 문장이 든 문단 뒤(앞)에 새 지도를 넣습니다
//   put <content/maps/이름.canvas> <초안.json|->
//                                         시리즈 페이지에 붙는 지도 파일을 만들거나 고칩니다 (series 앞머리 maps 에 id 로 적습니다)
//   request <글.md> [--after "…"] [--index N] [--hint "…"] [--layout flow|mind|steps|keep]
//                                         다른 AI 에게 줄 요청문 (편집기 AI 작업대와 같은 글)
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../..');
const SKILL = path.resolve(here, '..');
register(pathToFileURL(path.join(ROOT, 'design-system/scripts/hook.mjs')).href);
register(pathToFileURL(path.join(ROOT, 'skills/blog-visuals/scripts/hook.mjs')).href);

const d = await import(pathToFileURL(path.join(ROOT, 'src/lib/conceptMapDraft.ts')).href);
const cm = await import(pathToFileURL(path.join(ROOT, 'src/lib/conceptMap.ts')).href);

const args = process.argv.slice(2);
const cmd = args.shift();
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const val = args[i + 1];
  args.splice(i, val && !val.startsWith('--') ? 2 : 1);
  return val && !val.startsWith('--') ? val : true;
};
const read = (p) => (p === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(path.resolve(p), 'utf8'));
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

/** 글 속 ```canvas 블록들. 줄 번호는 1부터 셉니다. */
function blocks(text) {
  const lines = text.split('\n');
  const out = [];
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(`{3,}|~{3,})\s*([^\s`]*)/.exec(lines[i]);
    if (!fence && m) fence = { start: i, mark: m[2], lang: m[3], indent: m[1] };
    else if (fence && new RegExp(`^\\s*${fence.mark[0]}{${fence.mark.length},}\\s*$`).test(lines[i])) {
      if (fence.lang === cm.CANVAS_LANG) out.push({ start: fence.start, end: i, indent: fence.indent, source: lines.slice(fence.start + 1, i).join('\n') });
      fence = null;
    }
  }
  return out;
}

/** content/maps/*.canvas 처럼 파일 하나가 통째로 지도인 경우. 시리즈 페이지의 지도가 이렇게 저장됩니다. */
const isCanvasFile = (p) => typeof p === 'string' && p.endsWith('.canvas');

function pick(text, index, file) {
  if (isCanvasFile(file)) {
    const r = cm.readConceptMap(text);
    if (!r.ok) fail(`지도 파일을 읽지 못했습니다: ${r.error}`);
    return { block: null, map: r.map };
  }
  const all = blocks(text);
  const n = Number(index ?? 1);
  const b = all[n - 1];
  if (!b) fail(`${n}번째 컨셉 맵이 없습니다. 이 글에는 ${all.length}개가 있습니다.`);
  const r = cm.readConceptMap(b.source);
  if (!r.ok) fail(`${n}번째 컨셉 맵을 읽지 못했습니다: ${r.error}`);
  return { block: b, map: r.map };
}

function print(issues) {
  console.error(d.formatIssues(issues));
  if (d.hasErrors(issues)) process.exitCode = 1;
}

/** 지침 사본: Claude 앱처럼 저장소를 못 보는 곳에 스킬을 올릴 때 함께 갑니다. */
const guideCopy = () =>
  `<!-- src/lib/conceptMapDraft.ts 의 MAP_GUIDE 에서 뽑은 사본입니다. 고칠 때는 그 파일을 고친 뒤 \`node skills/concept-map/scripts/map.mjs guide --write\` 로 다시 만듭니다. -->\n\n${d.MAP_GUIDE}`;

/** 문장 일부가 든 문단의 끝(또는 처음) 줄. 코드 블록 안은 보지 않습니다. */
function paragraphAt(lines, needle, before) {
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const want = norm(needle);
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(`{3,}|~{3,})/.test(lines[i])) inFence = !inFence;
    if (inFence || !norm(lines[i]).includes(want)) continue;
    let k = i;
    if (before) while (k > 0 && lines[k - 1].trim()) k--;
    else while (k + 1 < lines.length && lines[k + 1].trim()) k++;
    return k;
  }
  return -1;
}

switch (cmd) {
  case 'guide': {
    const out = path.join(SKILL, 'guide.md');
    if (flag('write')) {
      fs.writeFileSync(out, guideCopy());
      console.log(`다시 만들었습니다: ${path.relative(ROOT, out)}`);
    } else console.log(d.MAP_GUIDE);
    break;
  }
  case 'list': {
    const file = args[0] ?? fail('글 파일을 주세요.');
    if (isCanvasFile(file)) {
      const { map } = pick(read(file), 1, file);
      console.log(`1. ${cm.mapTitle(map)}  (카드 ${map.nodes.filter((n) => n.type === 'text').length}장)`);
      break;
    }
    const all = blocks(read(file));
    if (!all.length) console.log('컨셉 맵이 없습니다.');
    all.forEach((b, i) => {
      const r = cm.readConceptMap(b.source);
      console.log(r.ok ? `${i + 1}. ${b.start + 1}줄  ${cm.mapTitle(r.map)}  (카드 ${r.map.nodes.filter((n) => n.type === 'text').length}장)` : `${i + 1}. ${b.start + 1}줄  읽지 못함: ${r.error}`);
    });
    break;
  }
  case 'show': {
    const index = flag('index');
    const file = args[0] ?? fail('글 파일을 주세요.');
    console.log(d.writeDraft(d.mapToDraft(pick(read(file), index, file).map)));
    break;
  }
  case 'check':
  case 'build': {
    const series = flag('series') === true;
    const r = d.parseMapReply(read(args[0] ?? '-'), undefined, { series });
    print(r.issues);
    if (!r.map) break;
    if (cmd === 'build') console.log('```canvas\n' + d.mapSource(r.map) + '\n```');
    else {
      const b = cm.mapBounds(r.map);
      console.log(`카드 ${r.map.nodes.filter((n) => n.type === 'text').length}장, 연결 ${r.map.edges.length}개, 지도 크기 ${Math.round(b.width)} x ${Math.round(b.height)}`);
    }
    break;
  }
  case 'put': {
    const index = flag('index');
    const after = flag('after');
    const before = flag('before');
    const [file, draftFile = '-'] = args;
    if (!file) fail('글 파일을 주세요.');
    if (isCanvasFile(file)) {
      const exists = fs.existsSync(path.resolve(file));
      const prev = exists ? pick(read(file), 1, file).map : undefined;
      const r = d.parseMapReply(read(draftFile), prev, { series: true });
      print(r.issues);
      if (!r.map || d.hasErrors(r.issues)) fail('검사를 넘지 못해 지도 파일을 바꾸지 않았습니다.');
      fs.writeFileSync(path.resolve(file), d.mapSource(r.map) + '\n');
      console.log(`${exists ? '지도 파일을 고쳤습니다' : '지도 파일을 만들었습니다'}: ${path.relative(ROOT, path.resolve(file))} (카드 ${r.map.nodes.filter((n) => n.type === 'text').length}장)`);
      break;
    }
    if (!index && !after && !before) fail('--index N, --after "문장 일부", --before "문장 일부" 가운데 하나를 주세요.');
    const text = read(file);
    const lines = text.split('\n');
    const prev = index ? pick(text, index) : undefined;
    const r = d.parseMapReply(read(draftFile), prev?.map);
    print(r.issues);
    if (!r.map || d.hasErrors(r.issues)) fail('검사를 넘지 못해 글을 바꾸지 않았습니다.');
    if (prev) {
      const { block } = prev;
      const body = d.mapSource(r.map).split('\n').map((l) => block.indent + l);
      lines.splice(block.start + 1, block.end - block.start - 1, ...body);
    } else {
      const at = paragraphAt(lines, after ?? before, !!before);
      if (at < 0) fail(`"${after ?? before}" 가 든 문단을 찾지 못했습니다.`);
      const fenced = ['', '```canvas', ...d.mapSource(r.map).split('\n'), '```', ''];
      if (before) lines.splice(at, 0, ...fenced.slice(1));
      else lines.splice(at + 1, 0, ...fenced.slice(0, -1));
    }
    fs.writeFileSync(path.resolve(file), lines.join('\n'));
    console.log(`${prev ? `${index}번째 지도를 바꿨습니다` : '새 지도를 넣었습니다'}: ${cm.mapTitle(r.map)} (카드 ${r.map.nodes.filter((n) => n.type === 'text').length}장)`);
    break;
  }
  case 'request': {
    const index = flag('index');
    const after = flag('after');
    const hint = flag('hint');
    const layout = flag('layout');
    const file = args[0] ?? fail('글 파일을 주세요.');
    const text = read(file);
    const title = /^title:\s*["']?(.+?)["']?\s*$/m.exec(text)?.[1];
    const body = text.replace(/^---\n[\s\S]*?\n---\n/, '');
    const lines = body.split('\n');
    let around = body.slice(0, 4000);
    let current;
    if (index) {
      const { block, map } = pick(body, index);
      current = map;
      around = [...lines.slice(Math.max(0, block.start - 30), block.start), ...lines.slice(block.end + 1, block.end + 30)].join('\n');
    } else if (after) {
      const at = paragraphAt(lines, after, false);
      if (at < 0) fail(`"${after}" 가 든 문단을 찾지 못했습니다.`);
      around = lines.slice(Math.max(0, at - 30), at + 30).join('\n');
    }
    console.log(d.mapRequestText({ context: around, current, hint: typeof hint === 'string' ? hint : undefined, layout, title }));
    break;
  }
  default:
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 14).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
}
