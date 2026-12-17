// 기존 자료 두 개를 갱신하거나, 지정한 JSON Canvas 한 개를 추가합니다.
import { readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [, , base, id, source] = process.argv;
if (!base || Boolean(id) !== Boolean(source) || (id && !/^[a-z0-9-]+$/.test(id))) {
  throw new Error('사용법: npm run maps -- <보관함> [영문-id 상대경로.canvas]');
}
const root = await realpath(base);
const sources = id
  ? { [id]: source }
  : {
      'execution-context': 'Areas/Tech/Javascript/실행 컨텍스트 컨셉맵.canvas',
      'type-inference': 'Projects/타입추론 컨셉맵/타입 추론 컨셉맵.canvas',
    };
for (const [name, relative] of Object.entries(sources)) {
  const file = await realpath(path.resolve(root, relative));
  if (!file.startsWith(root + path.sep) || !file.endsWith('.canvas')) throw new Error('보관함 안의 .canvas 파일을 지정하세요.');
  const canvas = JSON.parse(await readFile(file, 'utf8'));
  // 원본 그림 다섯 장을 각각 독립적으로 움직이는 카드와 선으로 풀었습니다.
  const diagrams = name === 'type-inference' ? JSON.parse(await readFile(new URL('./type-inference-diagrams.json', import.meta.url))) : {};
  const nodes = [],
    children = [],
    edges = [...canvas.edges];
  for (const n of canvas.nodes) {
    if (n.type === 'file' && Object.hasOwn(diagrams, n.id)) {
      const diagram = diagrams[n.id];
      const origin = diagram.nodes[0];
      if (origin.width !== n.width || origin.height !== n.height) throw new Error('그림의 크기가 달라졌습니다. ' + n.id);
      for (const card of diagram.nodes) children.push({ ...card, x: card.x + n.x - origin.x, y: card.y + n.y - origin.y });
      edges.push(...diagram.edges);
    } else if (n.type === 'text' || n.type === 'group') {
      const { id, type, text, label, x, y, width, height, color } = n;
      nodes.push({ id, type, text, label, x, y, width, height, color });
    } else throw new Error('첨부 파일과 외부 링크는 자동 공개하지 않습니다. 카드로 변환하세요. ' + n.id);
  }
  nodes.push(...children);
  const output = JSON.stringify({ nodes, edges }, null, 2);
  if (/@[a-z0-9-]+\.[a-z]{2,}|\/Users\/|file:\/\/|010[- ]?\d{4}[- ]?\d{4}/i.test(output)) throw new Error('개인 정보가 포함된 카드를 확인하세요.');
  await writeFile(`content/maps/${name}.canvas`, output + '\n');
  console.log(name, nodes.length, 'nodes', edges.length, 'edges');
}
