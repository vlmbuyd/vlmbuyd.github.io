// npm run maps -- <Obsidian 보관함 경로>
// 두 캔버스만 로컬에서 렌더링합니다. 공개 전에 결과에 개인정보가 없는지 확인합니다.
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

if (!process.argv[2]) throw new Error('Obsidian 보관함 경로를 지정해 주세요.');
const vault = await realpath(process.argv[2]);
const sources = {
  'execution-context': 'Areas/Tech/Javascript/실행 컨텍스트 컨셉맵.canvas',
  'type-inference': 'Projects/타입추론 컨셉맵/타입 추론 컨셉맵.canvas',
};
const colors = ['#666563', '#ef7778', '#eda569', '#ddbc6c', '#83c78c', '#6fb9e0', '#b99be7'];
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

async function read(relative) {
  const file = await realpath(path.resolve(vault, relative));
  if (!file.startsWith(vault + path.sep)) throw new Error('보관함 외부 파일은 불러올 수 없습니다.');
  return readFile(file);
}

function bounds(nodes, axis, dimension) {
  const start = Math.min(...nodes.map(n => n[axis])) - 96;
  const end = Math.max(...nodes.map(n => n[axis] + n[dimension])) + 96;
  return [start, end - start];
}

const style = `
* { box-sizing: border-box }
body { margin: 0; background: #1b1b1b; color: #f1ede6; font: 18px/1.45 -apple-system, sans-serif }
svg, article, img { position: absolute }
article { padding: 9px 15px; display: flex; align-items: center; border: 2px solid var(--ink); border-radius: 12px;
  background: color-mix(in srgb, var(--ink) 9%, #222); overflow-wrap: anywhere; word-break: keep-all }
.group { background: color-mix(in srgb, var(--ink) 5%, #1b1b1b); border-style: dashed }
.group span { position: absolute; top: -44px; color: var(--ink); font-weight: 600; font-size: 24px }
.label { padding: 2px 6px; transform: translate(-50%, -50%); border: none; border-radius: 5px;
  white-space: pre; text-align: center; color: #d8d4cc; font-size: 15px; background: #1b1b1b }
.content { width: 100% }
h1,h2,h3,p,pre,ol,ul { margin: 0 }
h1,h2,h3 { color: #fff; font-weight: 650; line-height: 1.28 }
h1 { font-size: 1.8em } h2 { font-size: 1.43em } h3 { font-size: 1.19em }
.content > * + * { margin-top: .5em }
ul,ol { padding-left: 1.4em }
pre { background: #191a1d; padding: .55em; border-radius: 6px; white-space: pre-wrap; tab-size: 2 }
code { color: #b7d4ff; font: .93em/1.35 Menlo, monospace }
strong { color: #fff } img { object-fit: contain }
`;

// Obsidian의 각 연결선을 양 끝 카드의 지정된 면에 붙입니다.
function anchor(node, side) {
  const dx = Number(side === 'right') - Number(side === 'left');
  const dy = Number(side === 'bottom') - Number(side === 'top');
  return { x: node.x + node.width * (1 + dx) / 2, y: node.y + node.height * (1 + dy) / 2, dx, dy };
}

// 다른 카드에 가려지는 선은 곡률을 바꾸고, 그래도 가려지면 연결할 면을 조정합니다.
function connect(start, fromSide, end, toSide, nodes) {
  const sides = ['top', 'bottom', 'left', 'right'];
  const pairs = [[fromSide, toSide], ...sides.map(s => [s, toSide]), ...sides.map(s => [fromSide, s])];
  for (const [from, to] of pairs) {
    const a = anchor(start, from);
    const b = anchor(end, to);
    const length = Math.hypot(a.x - b.x, a.y - b.y);
    const steps = [Math.min(220, length * .45), 80, 30, 12, length * .65, length, length * 1.4];
    for (const i of steps) for (const j of steps) {
      const x1 = a.x + a.dx * i, y1 = a.y + a.dy * i;
      const x2 = b.x + b.dx * j, y2 = b.y + b.dy * j;
      let clear = true;
      for (let k = 1; k < 100; k++) {
        const t = k / 100, u = 1 - t;
        const x = u**3*a.x + 3*t*u*u*x1 + 3*t*t*u*x2 + t**3*b.x;
        const y = u**3*a.y + 3*t*u*u*y1 + 3*t*t*u*y2 + t**3*b.y;
        if (nodes.some(n => n.type !== 'group' && x > n.x && x < n.x+n.width && y > n.y && y < n.y+n.height)) {
          clear = false;
          break;
        }
      }
      if (clear) return `M${a.x},${a.y} C${x1},${y1} ${x2},${y2} ${b.x},${b.y}`;
    }
  }
  throw new Error(`카드 사이에 연결선을 그릴 공간이 부족합니다. ${start.id} / ${end.id}`);
}

function links(nodes, edges, width, height) {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const lines = edges.map(e => {
    const start = byId.get(e.fromNode);
    const end = byId.get(e.toNode);
    const d = connect(start, e.fromSide, end, e.toSide, nodes);
    return `<path d="${d}" marker-start="${e.fromEnd === 'arrow' ? 'url(#tip)' : 'none'}"
      marker-end="${e.toEnd === 'none' ? 'none' : 'url(#tip)'}"/>`;
  });
  return `<svg width="${width}" height="${height}">
    <defs><marker id="tip" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto-start-reverse">
      <path d="M0 1 L7 4 L0 7Z" fill="#989591"/></marker></defs>
    <g fill="none" stroke="#989591" stroke-width="2">${lines.join('')}</g></svg>`;
}

async function exportMap(browser, name, file) {
  const { nodes, edges } = JSON.parse(await read(file));
  const [left, width] = bounds(nodes, 'x', 'width');
  const [top, height] = bounds(nodes, 'y', 'height');
  const layers = { group: [], text: [], file: [] };
  for (const n of nodes) {
    n.x -= left;
    n.y -= top;
    const pos = `left:${n.x}px;top:${n.y}px;width:${n.width}px;height:${n.height}px`;
    const ink = /^#[a-f0-9]{6}$/i.test(n.color) ? n.color : colors[n.color] ?? colors[0];
    if (n.type === 'file' && n.file.endsWith('.png')) {
      const png = await read(n.file);
      layers.file.push(`<img style="${pos}" src="data:image/png;base64,${png.toString('base64')}">`);
    } else if (n.type === 'group') {
      layers.group.push(`<article class="group" style="${pos};--ink:${ink}"><span>${escape(n.label)}</span></article>`);
    } else if (n.type === 'text') {
      const text = n.text.replaceAll('<br/>', '\n');
      const html = marked.parse(text, { breaks: true });
      const align = n.width < 75 ? 'padding:3px;text-align:center;word-break:break-all' : '';
      layers.text.push(`<article style="${pos};--ink:${ink};${align}"><div class="content">${html}</div></article>`);
    } else throw new Error(`지원하지 않는 카드가 있습니다. ${n.type}`);
  }
  const page = await browser.newPage({ viewport: { width, height }, javaScriptEnabled: false });
  try {
    await page.setContent(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
      <style>${style}</style>${layers.group.join('')}${links(nodes, edges, width, height)}
      ${layers.text.join('')}${layers.file.join('')}`);
    await page.evaluate(async labels => {
      await Promise.all(Array.from(document.images, img => img.decode()));
      const cards = [...document.querySelectorAll('.content')];
      for (const content of cards) {
        const box = content.parentElement;
        const image = [...document.images].find(img => img.offsetLeft >= box.offsetLeft &&
          img.offsetLeft < box.offsetLeft + box.offsetWidth && img.offsetTop > box.offsetTop &&
          img.offsetTop < box.offsetTop + box.offsetHeight);
        if (image) box.style.paddingBottom = box.offsetTop + box.offsetHeight - image.offsetTop + 8 + 'px';
        const room = box.clientHeight - parseFloat(getComputedStyle(box).paddingBottom) - 8;
        for (let size = 18; size >= 11; size--) {
          content.style.fontSize = size + 'px';
          if (content.offsetHeight <= room && content.scrollWidth <= content.clientWidth) break;
          if (size === 11) throw new Error('카드 크기를 확인해 주세요. ' + content.innerText.slice(0, 18));
        }
      }
      document.querySelectorAll('svg g path').forEach((path, i) => {
        if (!labels[i]) return;
        const point = path.getPointAtLength(path.getTotalLength() / 2);
        const label = document.createElement('article');
        label.className = 'label';
        label.textContent = labels[i];
        label.style.left = point.x + 'px';
        label.style.top = point.y + 'px';
        document.body.append(label);
      });
    }, edges.map(e => e.label));
    const snapshot = await page.screenshot({ timeout: 90000 });
    const target = 'public/maps/' + name;
    await sharp(snapshot).webp({ quality: 93 }).toFile(target + '.webp');
    await sharp(snapshot).resize(720).webp({ quality: 83 }).toFile(target + '-preview.webp');
    console.log(name, width, height, nodes.length, edges.length);
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
try {
  for (const [name, file] of Object.entries(sources)) await exportMap(browser, name, file);
} finally {
  await browser.close();
}
