import { aa as serializeCanvas, ab as parseCanvas } from "./atlas-shared.js";
import { ac, I, C, q, ad, ae, af, M, F, x, G, ag, L, ah, ai, aj, ak, al, a8, P, t, am, J, S, Q, E, N, an, b, D, ao, c, ap, a3, _, j, d, aq, ar, O, e, as, u, y, f, l, at, a1, T, g, U, au, av, aw, ax, ay, K, i, h, k, a4, H, az, m, V, n, a7, o, p, $, aA, a5, a9, r, aB, aC, B, aD, Z, a6, a0, a, Y, W, s, aE, a2, X, aF, aG, A, R, aH, v, w, aI, z } from "./atlas-shared.js";
const BLOG = {
  owner: "vlmbuyd",
  repo: "vlmbuyd.github.io",
  branch: "main",
  mapsDir: "content/maps",
  seriesDir: "content/series",
  site: "https://vlmbuyd.github.io"
};
const BLOG_AUTHOR = { name: "vlmbuyd", email: "vlmbuyd@users.noreply.github.com" };
const slugify = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const validSlug = (s2) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s2);
function checkForBlog(doc) {
  const out = [];
  if (!doc.nodes.length) out.push({ level: "block", text: "카드가 하나도 없어요." });
  const other = doc.nodes.filter((n2) => n2.type !== "text" && n2.type !== "group");
  if (other.length) {
    const kinds = [...new Set(other.map((n2) => n2.type === "link" ? "링크와 그림" : "파일"))].join(", ");
    out.push({ level: "block", text: `블로그는 아직 글 카드와 그룹만 읽어요. ${kinds} 카드 ${other.length}장을 빼거나 글 카드로 바꿔 주세요.` });
  }
  const badColor = [...doc.nodes, ...doc.edges].filter((x2) => x2.color && !/^(?:[1-6]|#[a-f0-9]{6})$/i.test(x2.color));
  if (badColor.length) out.push({ level: "block", text: `블로그가 읽지 못하는 색이 ${badColor.length}곳에 있어요.` });
  if (doc.nodes.some((n2) => n2.type === "text" && /\[\[[^\]]+\]\]/.test(n2.text))) out.push({ level: "warn", text: "[[위키 링크]]는 블로그에서 그냥 글자로 보여요." });
  return out;
}
function blogText(doc) {
  return serializeCanvas({
    ...doc,
    nodes: doc.nodes.map((n2) => n2.color ? { ...n2, color: n2.color.toLowerCase() } : n2),
    edges: doc.edges.map((e2) => e2.color ? { ...e2, color: e2.color.toLowerCase() } : e2)
  });
}
const mapPath = (id) => `${BLOG.mapsDir}/${id}.canvas`;
const seriesPath = (series) => `${BLOG.seriesDir}/${series}.md`;
const mapUrl = (id) => `${BLOG.site}/maps/${id}/`;
const FENCE = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;
const MAP_LINE = /^(\s*)-\s*(\{.*\})\s*$/;
class BlogFormatError extends Error {
}
function frontMatter(md) {
  const m2 = FENCE.exec(md);
  if (!m2) throw new BlogFormatError("시리즈 파일 맨 위에 머리말(---)이 없어요.");
  return { body: m2[1], start: m2.index + m2[0].indexOf(m2[1]), end: m2.index + m2[0].indexOf(m2[1]) + m2[1].length };
}
function parseFlowMap(src) {
  const s2 = src.trim().replace(/^\{/, "").replace(/\}$/, "");
  const out = {};
  let i2 = 0;
  const skip = () => {
    while (i2 < s2.length && /\s/.test(s2[i2])) i2++;
  };
  while (i2 < s2.length) {
    skip();
    const k2 = /^[A-Za-z_][\w-]*/.exec(s2.slice(i2));
    if (!k2) throw new BlogFormatError(`maps 목록 한 줄을 읽지 못했어요: ${src}`);
    i2 += k2[0].length;
    skip();
    if (s2[i2] !== ":") throw new BlogFormatError(`maps 목록 한 줄을 읽지 못했어요: ${src}`);
    i2++;
    skip();
    let v2 = "";
    if (s2[i2] === "'" || s2[i2] === '"') {
      const q2 = s2[i2++];
      while (i2 < s2.length) {
        if (s2[i2] === q2) {
          if (q2 === "'" && s2[i2 + 1] === "'") {
            v2 += "'";
            i2 += 2;
            continue;
          }
          i2++;
          break;
        }
        if (q2 === '"' && s2[i2] === "\\") {
          v2 += s2[i2 + 1];
          i2 += 2;
          continue;
        }
        v2 += s2[i2++];
      }
    } else {
      const start = i2;
      while (i2 < s2.length && s2[i2] !== ",") i2++;
      v2 = s2.slice(start, i2).trim();
    }
    out[k2[0]] = v2;
    skip();
    if (s2[i2] === ",") i2++;
  }
  return out;
}
const needsQuote = (v2) => v2 === "" || /[:,{}[\]#&*!|>'"%@`]/.test(v2) || v2 !== v2.trim() || /^(?:true|false|null|~|-?\d[\d.]*)$/i.test(v2);
const yamlValue = (v2) => needsQuote(v2) ? `'${v2.replace(/'/g, "''")}'` : v2;
function mapLine(m2, indent = "  ") {
  const parts = [`title: ${yamlValue(m2.title)}`];
  if (m2.note) parts.push(`note: ${yamlValue(m2.note)}`);
  parts.push(`id: ${m2.id}`);
  return `${indent}- { ${parts.join(", ")} }`;
}
function mapsBlock(lines) {
  const key = lines.findIndex((l2) => /^maps:/.test(l2));
  if (key < 0) return void 0;
  if (/^maps:\s*\[\s*\]\s*$/.test(lines[key])) return { key, from: key + 1, to: key + 1, inline: true };
  if (!/^maps:\s*$/.test(lines[key])) throw new BlogFormatError("maps 목록 모양이 예상과 달라요. 한 줄에 지도 하나씩 적힌 목록만 고칠 수 있어요.");
  let to = key + 1;
  while (to < lines.length && (/^\s+\S/.test(lines[to]) || lines[to].trim() === "")) to++;
  while (to > key + 1 && lines[to - 1].trim() === "") to--;
  for (let i2 = key + 1; i2 < to; i2++) if (!MAP_LINE.test(lines[i2])) throw new BlogFormatError("maps 목록에 한 줄짜리가 아닌 항목이 있어요. 직접 고쳐 주세요.");
  return { key, from: key + 1, to, inline: false };
}
function readSeries(id, md) {
  const { body } = frontMatter(md);
  const lines = body.split(/\r?\n/);
  const titleLine = lines.find((l2) => /^title:/.test(l2));
  const title = titleLine ? parseFlowMap(`{ ${titleLine} }`).title : id;
  const block = mapsBlock(lines);
  const maps = [];
  if (block)
    for (let i2 = block.from; i2 < block.to; i2++) {
      const v2 = parseFlowMap(MAP_LINE.exec(lines[i2])[2]);
      maps.push({ title: v2.title ?? v2.id, note: v2.note || void 0, id: v2.id });
    }
  return { id, title, maps };
}
function placeMap(md, entry, place = { at: "end" }) {
  var _a;
  if (!validSlug(entry.id)) throw new BlogFormatError("지도 id는 영어 소문자, 숫자, 하이픈(-)만 쓸 수 있어요.");
  if (!entry.title.trim()) throw new BlogFormatError("지도 제목이 비어 있어요.");
  const fm = frontMatter(md);
  const nl = md.includes("\r\n") ? "\r\n" : "\n";
  const lines = fm.body.split(/\r?\n/);
  const block = mapsBlock(lines);
  const clean = { title: entry.title.trim(), note: ((_a = entry.note) == null ? void 0 : _a.trim()) || void 0, id: entry.id };
  if (!block) {
    const at2 = lines.findIndex((l2) => /^chapters:/.test(l2));
    const add = ["maps:", mapLine(clean)];
    if (at2 < 0) lines.push(...add);
    else lines.splice(at2, 0, ...add);
  } else {
    if (block.inline) lines[block.key] = "maps:";
    const indent = block.to > block.from ? MAP_LINE.exec(lines[block.from])[1] : "  ";
    const ids = lines.slice(block.from, block.to).map((l2) => parseFlowMap(MAP_LINE.exec(l2)[2]).id);
    const same = ids.indexOf(clean.id);
    if (same >= 0) lines[block.from + same] = mapLine(clean, indent);
    else {
      let at2 = block.to;
      if ("at" in place && place.at === "start") at2 = block.from;
      if ("after" in place) {
        const i2 = ids.indexOf(place.after);
        if (i2 < 0) throw new BlogFormatError(`목록에 ${place.after} 지도가 없어요.`);
        at2 = block.from + i2 + 1;
      }
      lines.splice(at2, 0, mapLine(clean, indent));
    }
  }
  return md.slice(0, fm.start) + lines.join(nl) + md.slice(fm.end);
}
function unplaceMap(md, id) {
  const fm = frontMatter(md);
  const nl = md.includes("\r\n") ? "\r\n" : "\n";
  const lines = fm.body.split(/\r?\n/);
  const block = mapsBlock(lines);
  if (!block || block.inline) return md;
  const i2 = lines.slice(block.from, block.to).findIndex((l2) => parseFlowMap(MAP_LINE.exec(l2)[2]).id === id);
  if (i2 < 0) return md;
  lines.splice(block.from + i2, 1);
  if (block.to - block.from === 1) lines[block.key] = "maps: []";
  return md.slice(0, fm.start) + lines.join(nl) + md.slice(fm.end);
}
const LIMIT = 20 * 1024 * 1024;
async function pump(data, through, limit = Infinity) {
  const reader = new Blob([data]).stream().pipeThrough(through).getReader();
  const parts = [];
  let size = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error("지도가 너무 커서 열 수 없어요.");
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at2 = 0;
  for (const p2 of parts) out.set(p2, at2), at2 += p2.length;
  return out;
}
async function packCanvas(doc, title) {
  const compact = JSON.stringify({ ...JSON.parse(serializeCanvas(doc)), ...title ? { title } : {} });
  const bytes = await pump(new TextEncoder().encode(compact), new CompressionStream("deflate-raw"));
  let bin = "";
  for (let i2 = 0; i2 < bytes.length; i2 += 8192) bin += String.fromCharCode(...bytes.subarray(i2, i2 + 8192));
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
async function unpackCanvas(packed) {
  const bin = atob(packed.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(bin, (c2) => c2.charCodeAt(0));
  const { title, ...raw } = JSON.parse(new TextDecoder().decode(await pump(bytes, new DecompressionStream("deflate-raw"), LIMIT)));
  return { canvas: parseCanvas(raw).canvas, title: typeof title === "string" ? title : void 0 };
}
function forSharing(doc) {
  const gone = new Set(doc.nodes.filter((n2) => n2.type === "file" || n2.type === "link" && n2.url.startsWith("data:") && n2.url.length > 4e3).map((n2) => n2.id));
  if (!gone.size) return { doc, dropped: 0 };
  return { doc: { ...doc, nodes: doc.nodes.filter((n2) => !gone.has(n2.id)), edges: doc.edges.filter((e2) => !gone.has(e2.fromNode) && !gone.has(e2.toNode)) }, dropped: gone.size };
}
export {
  ac as AGENT_TOOLS,
  I as AssetsContext,
  BLOG,
  BLOG_AUTHOR,
  BlogFormatError,
  C as CARD,
  q as COLOR_NAMES,
  ad as CanvasError,
  ae as CanvasView,
  af as DRAW_TOOL,
  M as FAR,
  F as FONTS,
  x as GRID,
  G as Glide,
  ag as IMAGE_TOOL,
  L as LAYOUTS,
  ah as MAGNET,
  ai as MAX_ZOOM,
  aj as MIN_SIZE,
  ak as MIN_ZOOM,
  al as NodeCard,
  a8 as OPPOSITE,
  P as PRESET_COLORS,
  t as Pinch,
  am as SIDES,
  J as Scene,
  S as Speed,
  Q as align,
  E as anchor,
  N as arrange,
  an as bestSides,
  blogText,
  b as boundsOf,
  D as center,
  checkForBlog,
  ao as childrenMap,
  c as childrenOf,
  ap as clamp,
  a3 as colorBranches,
  _ as contains,
  j as cssColor,
  d as descendants,
  aq as describeMap,
  ar as diagramInsets,
  O as distribute,
  e as easeOut,
  as as emptyCanvas,
  u as fitBox,
  y as foldSides,
  f as foldedNodes,
  l as fontSizeOf,
  forSharing,
  at as freeSpot,
  a1 as fromOutline,
  T as gridBackground,
  g as groupBox,
  U as growSections,
  au as handArrow,
  av as handCorner,
  aw as handPath,
  ax as handSeed,
  ay as highlight,
  K as inkPath,
  i as isImagePath,
  h as isInk,
  k as isPlain,
  a4 as layoutTree,
  H as looseCurve,
  mapLine,
  mapPath,
  mapUrl,
  az as mixCamera,
  m as moveSet,
  V as nearestSide,
  n as newId,
  a7 as nextSpot,
  o as nodeText,
  p as nodeTitle,
  $ as overlaps,
  packCanvas,
  parseCanvas,
  placeMap,
  aA as placeNode,
  a5 as pointIn,
  readSeries,
  a9 as readingOrder,
  r as reducedMotion,
  aB as renderMarkdown,
  aC as roundedPath,
  B as routeEdge,
  aD as runAgentTool,
  Z as sectionAt,
  serializeCanvas,
  seriesPath,
  a6 as sideFor,
  a0 as sizeForNode,
  a as sizeForText,
  slugify,
  Y as snapMove,
  W as snapResize,
  s as snapToGrid,
  aE as stackNodes,
  a2 as styleEdge,
  X as styleNode,
  aF as tidyNew,
  aG as toOutline,
  A as toScreen,
  R as toWorld,
  unpackCanvas,
  unplaceMap,
  aH as useRoutes,
  v as useSize,
  w as useWheel,
  validSlug,
  aI as visibleBox,
  z as zoomAt
};
