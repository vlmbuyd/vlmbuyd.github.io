var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var _a;
import { jsx, Fragment, jsxs } from "react/jsx-runtime";
import { createContext, memo, useMemo, useRef, useLayoutEffect, useContext, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from "react";
const SIDES$1 = ["top", "right", "bottom", "left"];
const ENDS = ["none", "arrow"];
const TYPES = ["text", "file", "link", "group"];
class CanvasError extends Error {
}
function newId() {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function emptyCanvas() {
  return { nodes: [], edges: [] };
}
const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v, fallback) => typeof v === "number" && Number.isFinite(v) ? v : fallback;
const color = (v) => typeof v === "string" && /^(?:[1-6]|#[0-9a-f]{6}|#[0-9a-f]{3})$/i.test(v) ? v : void 0;
function readNode(raw, warnings) {
  if (!isRecord(raw) || typeof raw.id !== "string" || !raw.id) {
    warnings.push("ID가 없는 카드를 건너뛰었어요.");
    return;
  }
  const type = TYPES.includes(raw.type) ? raw.type : void 0;
  if (!type) {
    warnings.push(`알 수 없는 종류의 카드(${String(raw.type)})를 건너뛰었어요.`);
    return;
  }
  const node = {
    ...raw,
    type,
    x: num(raw.x, 0),
    y: num(raw.y, 0),
    width: Math.max(1, num(raw.width, 250)),
    height: Math.max(1, num(raw.height, 60))
  };
  const c = color(raw.color);
  if (c) node.color = c;
  else delete node.color;
  if (type === "text" && typeof node.text !== "string") node.text = "";
  if (type === "file" && typeof node.file !== "string") node.file = "";
  if (type === "link" && typeof node.url !== "string") node.url = "";
  return node;
}
function readEdge(raw, ids, warnings) {
  if (!isRecord(raw) || typeof raw.id !== "string" || typeof raw.fromNode !== "string" || typeof raw.toNode !== "string") {
    warnings.push("형식이 맞지 않는 연결을 건너뛰었어요.");
    return;
  }
  if (!ids.has(raw.fromNode) || !ids.has(raw.toNode)) {
    warnings.push("없는 카드를 가리키는 연결을 건너뛰었어요.");
    return;
  }
  const edge = { ...raw };
  for (const key of ["fromSide", "toSide"]) if (!SIDES$1.includes(edge[key])) delete edge[key];
  for (const key of ["fromEnd", "toEnd"]) if (!ENDS.includes(edge[key])) delete edge[key];
  const c = color(raw.color);
  if (c) edge.color = c;
  else delete edge.color;
  if (typeof edge.label !== "string" || !edge.label) delete edge.label;
  return edge;
}
function parseCanvas(input) {
  let raw = input;
  if (typeof input === "string") {
    if (!input.trim()) return { canvas: emptyCanvas(), warnings: [] };
    try {
      raw = JSON.parse(input);
    } catch {
      throw new CanvasError("JSON 형식이 아니라서 열 수 없어요.");
    }
  }
  if (!isRecord(raw)) throw new CanvasError(".canvas 파일이 아니에요.");
  const warnings = [];
  const nodes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of Array.isArray(raw.nodes) ? raw.nodes : []) {
    const node = readNode(item, warnings);
    if (!node) continue;
    if (seen.has(node.id)) {
      warnings.push(`겹치는 ID(${node.id})를 새 ID로 바꿨어요.`);
      node.id = newId();
    }
    seen.add(node.id);
    nodes.push(node);
  }
  const edges = [];
  const edgeIds = /* @__PURE__ */ new Set();
  for (const item of Array.isArray(raw.edges) ? raw.edges : []) {
    const edge = readEdge(item, seen, warnings);
    if (!edge) continue;
    if (edgeIds.has(edge.id)) edge.id = newId();
    edgeIds.add(edge.id);
    edges.push(edge);
  }
  const { nodes: _n, edges: _e, ...extra } = raw;
  return { canvas: { ...extra, nodes, edges }, warnings };
}
function serializeCanvas(canvas) {
  const round = (n) => ({
    ...n,
    x: Math.round(n.x ?? 0),
    y: Math.round(n.y ?? 0),
    width: Math.round(n.width ?? 0),
    height: Math.round(n.height ?? 0)
  });
  const { nodes, edges, ...rest } = canvas;
  return JSON.stringify({ nodes: nodes.map(round), edges, ...rest }, null, "	") + "\n";
}
function nodeTitle(node) {
  switch (node.type) {
    case "text":
      return node.text.split("\n").map((l) => l.replace(/^#+\s*|[*_`>]/g, "").trim()).find(Boolean) ?? "빈 카드";
    case "group":
      return node.label || "그룹";
    case "link":
      return node.url;
    case "file":
      return node.file.split("/").pop() || node.file;
  }
}
function nodeText(node) {
  switch (node.type) {
    case "text":
      return node.text;
    case "group":
      return node.label ?? "";
    case "link":
      return node.url;
    case "file":
      return node.file;
  }
}
const DIRECTIONS = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
const SIDES = Object.keys(DIRECTIONS);
const OPPOSITE = { top: "bottom", bottom: "top", left: "right", right: "left" };
function anchor(box, side) {
  const [dx, dy] = DIRECTIONS[side];
  return { x: box.x + (1 + dx) * box.width / 2, y: box.y + (1 + dy) * box.height / 2, dx, dy };
}
function center(box) {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
function boundsOf(boxes) {
  if (!boxes.length) return;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const b of boxes) {
    left = Math.min(left, b.x);
    top = Math.min(top, b.y);
    right = Math.max(right, b.x + b.width);
    bottom = Math.max(bottom, b.y + b.height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}
function contains(outer, inner) {
  return outer.x <= inner.x && outer.y <= inner.y && outer.x + outer.width >= inner.x + inner.width && outer.y + outer.height >= inner.y + inner.height;
}
function overlaps(a, b) {
  return a.x < b.x + b.width && a.y < b.y + b.height && a.x + a.width > b.x && a.y + a.height > b.y;
}
function pointIn(box, p, pad = 0) {
  return p.x >= box.x - pad && p.y >= box.y - pad && p.x <= box.x + box.width + pad && p.y <= box.y + box.height + pad;
}
function nearestSide(box, p) {
  const d = {
    top: Math.abs(p.y - box.y),
    bottom: Math.abs(p.y - box.y - box.height),
    left: Math.abs(p.x - box.x),
    right: Math.abs(p.x - box.x - box.width)
  };
  return SIDES.reduce((a, b) => d[a] <= d[b] ? a : b);
}
function bestSides(a, b) {
  const ca = center(a), cb = center(b);
  const dx = (cb.x - ca.x) / ((a.width + b.width) / 2 || 1);
  const dy = (cb.y - ca.y) / ((a.height + b.height) / 2 || 1);
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? ["right", "left"] : ["left", "right"];
  return dy >= 0 ? ["bottom", "top"] : ["top", "bottom"];
}
const half = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
function intersects([a, p, q, b], box, gap, depth = 0) {
  const left = box.x - gap, top = box.y - gap, right = box.x + box.width + gap, bottom = box.y + box.height + gap;
  if (Math.max(a.x, p.x, q.x, b.x) <= left || Math.min(a.x, p.x, q.x, b.x) >= right || Math.max(a.y, p.y, q.y, b.y) <= top || Math.min(a.y, p.y, q.y, b.y) >= bottom)
    return false;
  if (depth === 10) return true;
  const ap = half(a, p), pq = half(p, q), qb = half(q, b);
  const l = half(ap, pq), r = half(pq, qb), m = half(l, r);
  if (m.x > left && m.x < right && m.y > top && m.y < bottom) return true;
  return intersects([a, ap, l, m], box, gap, depth + 1) || intersects([m, r, qb, b], box, gap, depth + 1);
}
function toPath([a, p, q, b], fromSide, toSide) {
  return {
    d: `M${a.x},${a.y} C${p.x},${p.y} ${q.x},${q.y} ${b.x},${b.y}`,
    mid: { x: (a.x + 3 * p.x + 3 * q.x + b.x) / 8, y: (a.y + 3 * p.y + 3 * q.y + b.y) / 8 },
    from: a,
    to: b,
    fromSide,
    toSide
  };
}
function looseCurve(from, fromSide, to, toSide) {
  const s = anchor(from, fromSide);
  const span = Math.hypot(to.x - s.x, to.y - s.y);
  const bend = Math.min(220, span * 0.45);
  const [ex, ey] = toSide ? DIRECTIONS[toSide] : [0, 0];
  return `M${s.x},${s.y} C${s.x + s.dx * bend},${s.y + s.dy * bend} ${to.x + ex * bend},${to.y + ey * bend} ${to.x},${to.y}`;
}
function routeEdge(a, b, edge, nodes) {
  const [autoFrom, autoTo] = bestSides(a, b);
  const fromSide = edge.fromSide ?? autoFrom;
  const toSide = edge.toSide ?? autoTo;
  const obstacles = nodes.filter((n) => n.type !== "group" && n.id !== a.id && n.id !== b.id && !contains(n, a) && !contains(n, b));
  let best;
  let fewest = Infinity;
  function route(from, to, thorough) {
    const start = anchor(a, from), end = anchor(b, to);
    const span = Math.hypot(start.x - end.x, start.y - end.y);
    if (span < 1) {
      if (from !== to) return;
      const { x, y, dx, dy } = start;
      return toPath([start, { x: x + 64 * dx - 36 * dy, y: y + 64 * dy + 36 * dx }, { x: x + 64 * dx + 36 * dy, y: y + 64 * dy - 36 * dx }, end], from, to);
    }
    const normal = Math.min(220, span * 0.45);
    const short = Math.min(8, span * 0.18);
    const long = Math.min(920, span * 0.9);
    const bends = thorough ? [
      [normal, normal],
      [short, short],
      [normal, short],
      [short, normal],
      [long, long]
    ] : [
      [normal, normal],
      [short, short],
      [long, long]
    ];
    for (const [u, v] of bends) {
      const curve = [start, { x: start.x + start.dx * u, y: start.y + start.dy * u }, { x: end.x + end.dx * v, y: end.y + end.dy * v }, end];
      let hits = 0;
      for (const node of obstacles) {
        if (!intersects(curve, node, 3)) continue;
        hits += 1;
        if (hits >= fewest) break;
      }
      if (hits === 0) return toPath(curve, from, to);
      if (hits < fewest) {
        best = { curve, from, to };
        fewest = hits;
      }
    }
  }
  const direct = route(fromSide, toSide, true);
  if (direct) return direct;
  if (!edge.fromSide || !edge.toSide) {
    const others = SIDES.flatMap((f) => SIDES.map((t) => ({ f, t }))).filter(({ f, t }) => (edge.fromSide ? f === edge.fromSide : true) && (edge.toSide ? t === edge.toSide : true) && (f !== fromSide || t !== toSide)).map(({ f, t }) => {
      const p = anchor(a, f), q = anchor(b, t);
      return { f, t, d: Math.hypot(q.x - p.x, q.y - p.y) };
    }).sort((x, y) => x.d - y.d);
    for (const { f, t } of others.slice(0, 6)) {
      const clear = route(f, t, false);
      if (clear) return clear;
    }
  }
  if (best) return toPath(best.curve, best.from, best.to);
  const s = anchor(a, fromSide), e = anchor(b, toSide);
  return toPath([s, s, e, e], fromSide, toSide);
}
function pointOnPath(d, t) {
  var _a2;
  const nums = ((_a2 = d.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/gi)) == null ? void 0 : _a2.map(Number)) ?? [];
  if (nums.length < 8) return { x: nums[0] ?? 0, y: nums[1] ?? 0 };
  const [ax, ay, px, py, qx, qy, bx, by] = nums;
  const u = 1 - t;
  return {
    x: u * u * u * ax + 3 * u * u * t * px + 3 * u * t * t * qx + t * t * t * bx,
    y: u * u * u * ay + 3 * u * u * t * py + 3 * u * t * t * qy + t * t * t * by
  };
}
const inside = (a, b) => a !== b && b.x >= a.x && b.y >= a.y && b.x + b.width <= a.x + a.width && b.y + b.height <= a.y + a.height;
function stackNodes(nodes) {
  const groups = nodes.filter((n) => n.type === "group");
  const depth = /* @__PURE__ */ new Map();
  for (const n of nodes) depth.set(n, nodes.reduce((d, m) => d + (inside(m, n) ? 1 : 0), 0));
  const backdrop = (n) => n.type === "group" || groups.some((g) => inside(n, g));
  const order = (list2) => list2.map((n, i) => ({ n, i })).sort((a, b) => depth.get(a.n) - depth.get(b.n) || a.i - b.i).map((x) => x.n);
  return { back: order(nodes.filter(backdrop)), front: order(nodes.filter((n) => !backdrop(n))) };
}
function diagramInsets(nodes) {
  const groups = nodes.filter((n) => n.type === "group");
  const out = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    if (n.type === "group") continue;
    let inset = 0;
    for (const g of groups) if (g.x >= n.x && g.x + g.width <= n.x + n.width && g.y > n.y && g.y + g.height <= n.y + n.height) inset = Math.max(inset, n.y + n.height - g.y);
    if (inset) out.set(n.id, inset);
  }
  return out;
}
const GRID = 20;
const MAGNET = 8;
const MIN_SIZE = { width: 40, height: 30 };
const snapToGrid = (v) => Math.round(v / GRID) * GRID;
const extent = { x: "width", y: "height" };
function childrenOf(group, nodes) {
  return nodes.filter((n) => n.id !== group.id && contains(group, n) && !(n.type === "group" && contains(n, group)));
}
function moveSet(nodes, ids) {
  const out = /* @__PURE__ */ new Set();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const stack = [...ids];
  while (stack.length) {
    const id = stack.pop();
    if (out.has(id)) continue;
    const n = byId.get(id);
    if (!n) continue;
    out.add(id);
    if (n.type === "group") for (const c of childrenOf(n, nodes)) stack.push(c.id);
  }
  return out;
}
function spanOf(axis, at, a, b) {
  const cross = axis === "x" ? "y" : "x";
  const size = extent[cross];
  return { at, from: Math.min(a[cross], b[cross]), to: Math.max(a[cross] + a[size], b[cross] + b[size]) };
}
const PAIRS = [
  [0, 0],
  [1, 1],
  [0.5, 0.5],
  [0, 1],
  [1, 0]
];
function snapMove(nodes, box, moving, delta, zoom, grid) {
  const guides = {};
  const result = { ...delta };
  for (const axis of ["x", "y"]) {
    const raw = box[axis] + delta[axis];
    let dest = grid ? snapToGrid(raw) : Math.round(raw);
    let near = Math.min(MAGNET / zoom, 40);
    const side = extent[axis];
    const cross = axis === "x" ? "y" : "x";
    const moved = { ...box, [axis]: raw, [cross]: box[cross] + delta[cross] };
    for (const n of nodes) {
      if (moving.has(n.id)) continue;
      if (n[cross] > moved[cross] + box[extent[cross]] + 1200 / zoom || n[cross] + n[extent[cross]] < moved[cross] - 1200 / zoom) continue;
      for (const [mine, theirs] of PAIRS) {
        const line = n[axis] + n[side] * theirs;
        const candidate = line - box[side] * mine;
        const distance = Math.abs(raw - candidate);
        if (distance >= near) continue;
        near = distance;
        dest = candidate;
        guides[axis] = spanOf(axis, line, { ...moved, [axis]: candidate }, n);
      }
    }
    result[axis] = dest - box[axis];
  }
  return { delta: result, guides };
}
function snapResize(nodes, card, handle, delta, zoom, grid, keepRatio = false) {
  const guides = {};
  const same = {};
  const near0 = Math.min(MAGNET / zoom, 40);
  const others = nodes.filter((n) => n.id !== card.id && n.type !== "group");
  let left = card.x, top = card.y, right = card.x + card.width, bottom = card.y + card.height;
  const moveEdge = (axis, value, fixed, low) => {
    const side = extent[axis];
    let dest = grid ? snapToGrid(value) : Math.round(value);
    let near = near0;
    let guide;
    for (const n of others) {
      for (const line of [n[axis], n[axis] + n[side]]) {
        const d = Math.abs(value - line);
        if (d >= near) continue;
        near = d;
        dest = line;
        guide = spanOf(axis, line, card, n);
      }
    }
    for (const n of others) {
      const line = low ? fixed - n[side] : fixed + n[side];
      const d = Math.abs(value - line);
      if (d > near || d === near && line !== dest) continue;
      near = d;
      dest = line;
      guide = void 0;
      same[side] = true;
    }
    if (!same[side] && guide) guides[axis] = guide;
    return dest;
  };
  if (handle.includes("e")) right = Math.max(left + MIN_SIZE.width, moveEdge("x", right + delta.x, left, false));
  if (handle.includes("w")) left = Math.min(right - MIN_SIZE.width, moveEdge("x", left + delta.x, right, true));
  if (handle.includes("s")) bottom = Math.max(top + MIN_SIZE.height, moveEdge("y", bottom + delta.y, top, false));
  if (handle.includes("n")) top = Math.min(bottom - MIN_SIZE.height, moveEdge("y", top + delta.y, bottom, true));
  if (keepRatio && handle.length === 2) {
    const ratio = card.width / card.height;
    const w = right - left;
    const h = w / ratio;
    if (handle.includes("n")) top = bottom - h;
    else bottom = top + h;
    same.height = false;
    delete guides.y;
  }
  return { box: { x: left, y: top, width: Math.round(right - left), height: Math.round(bottom - top) }, guides, same };
}
function align(nodes, ids, mode) {
  const roots = rootsOf(nodes, ids);
  const box = boundsOf(roots);
  if (!box || roots.length < 2) return nodes;
  const offsets = /* @__PURE__ */ new Map();
  for (const n of roots) {
    const d = { x: 0, y: 0 };
    if (mode === "left") d.x = box.x - n.x;
    if (mode === "right") d.x = box.x + box.width - n.x - n.width;
    if (mode === "center") d.x = Math.round(box.x + box.width / 2 - n.width / 2 - n.x);
    if (mode === "top") d.y = box.y - n.y;
    if (mode === "bottom") d.y = box.y + box.height - n.y - n.height;
    if (mode === "middle") d.y = Math.round(box.y + box.height / 2 - n.height / 2 - n.y);
    offsets.set(n.id, d);
  }
  return applyOffsets(nodes, roots, offsets);
}
function distribute(nodes, ids, axis) {
  const roots = rootsOf(nodes, ids).sort((a, b) => a[axis] - b[axis]);
  if (roots.length < 3) return nodes;
  const size = extent[axis];
  const first = roots[0], last = roots[roots.length - 1];
  const total = roots.reduce((s, n) => s + n[size], 0);
  const gap = (last[axis] + last[size] - first[axis] - total) / (roots.length - 1);
  let cursor = first[axis];
  const offsets = /* @__PURE__ */ new Map();
  for (const n of roots) {
    offsets.set(n.id, axis === "x" ? { x: Math.round(cursor - n.x), y: 0 } : { x: 0, y: Math.round(cursor - n.y) });
    cursor += n[size] + gap;
  }
  return applyOffsets(nodes, roots, offsets);
}
function arrange(nodes, ids, axis, gap = GRID * 2) {
  const roots = rootsOf(nodes, ids);
  if (roots.length < 2) return nodes;
  const cross = axis === "x" ? "y" : "x";
  roots.sort((a, b) => a[axis] - b[axis] || a[cross] - b[cross]);
  let cursor = Math.min(...roots.map((n) => n[axis]));
  const line = Math.min(...roots.map((n) => n[cross]));
  const offsets = /* @__PURE__ */ new Map();
  for (const n of roots) {
    const d = { x: 0, y: 0 };
    d[axis] = cursor - n[axis];
    d[cross] = line - n[cross];
    offsets.set(n.id, d);
    cursor += n[extent[axis]] + gap;
  }
  return applyOffsets(nodes, roots, offsets);
}
function rootsOf(nodes, ids) {
  const picked = nodes.filter((n) => ids.includes(n.id));
  return picked.filter((n) => !picked.some((o) => o !== n && o.type === "group" && contains(o, n)));
}
function applyOffsets(nodes, roots, offsets) {
  const owner = /* @__PURE__ */ new Map();
  for (const r of roots) {
    const d = offsets.get(r.id);
    for (const id of moveSet(nodes, [r.id])) if (!owner.has(id)) owner.set(id, d);
  }
  return nodes.map((n) => {
    const d = owner.get(n.id);
    return d && (d.x || d.y) ? { ...n, x: n.x + d.x, y: n.y + d.y } : n;
  });
}
function groupBox(nodes, ids, pad = 40) {
  const box = boundsOf(nodes.filter((n) => ids.includes(n.id)));
  if (!box) return;
  return { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 };
}
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 4;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const toWorld = (cam, p) => ({ x: (p.x - cam.x) / cam.k, y: (p.y - cam.y) / cam.k });
const toScreen = (cam, p) => ({ x: p.x * cam.k + cam.x, y: p.y * cam.k + cam.y });
function zoomAt(cam, factor, at, min = MIN_ZOOM, max = MAX_ZOOM) {
  const k = clamp(cam.k * factor, min, max);
  return { k, x: at.x - (at.x - cam.x) * k / cam.k, y: at.y - (at.y - cam.y) * k / cam.k };
}
function fitBox(box, view, pad = 48, maxK = 1) {
  const k = clamp(Math.min((view.width - pad * 2) / Math.max(box.width, 1), (view.height - pad * 2) / Math.max(box.height, 1), maxK), MIN_ZOOM, MAX_ZOOM);
  return { k, x: view.width / 2 - (box.x + box.width / 2) * k, y: view.height / 2 - (box.y + box.height / 2) * k };
}
function visibleBox(cam, view) {
  return { x: -cam.x / cam.k, y: -cam.y / cam.k, width: view.width / cam.k, height: view.height / cam.k };
}
const PRESET_COLORS = ["1", "2", "3", "4", "5", "6"];
const COLOR_NAMES = { "1": "빨강", "2": "주황", "3": "노랑", "4": "초록", "5": "청록", "6": "보라" };
function cssColor(color2) {
  if (!color2) return void 0;
  if (/^[1-6]$/.test(color2)) return `var(--atlas-c${color2})`;
  return color2;
}
function _getDefaults() {
  return {
    async: false,
    breaks: false,
    extensions: null,
    gfm: true,
    hooks: null,
    pedantic: false,
    renderer: null,
    silent: false,
    tokenizer: null,
    walkTokens: null
  };
}
var _defaults = _getDefaults();
function changeDefaults(newDefaults) {
  _defaults = newDefaults;
}
var noopTest = { exec: () => null };
function edit(regex, opt = "") {
  let source = typeof regex === "string" ? regex : regex.source;
  const obj = {
    replace: (name, val) => {
      let valSource = typeof val === "string" ? val : val.source;
      valSource = valSource.replace(other.caret, "$1");
      source = source.replace(name, valSource);
      return obj;
    },
    getRegex: () => {
      return new RegExp(source, opt);
    }
  };
  return obj;
}
var other = {
  codeRemoveIndent: /^(?: {1,4}| {0,3}\t)/gm,
  outputLinkReplace: /\\([\[\]])/g,
  indentCodeCompensation: /^(\s+)(?:```)/,
  beginningSpace: /^\s+/,
  endingHash: /#$/,
  startingSpaceChar: /^ /,
  endingSpaceChar: / $/,
  nonSpaceChar: /[^ ]/,
  newLineCharGlobal: /\n/g,
  tabCharGlobal: /\t/g,
  multipleSpaceGlobal: /\s+/g,
  blankLine: /^[ \t]*$/,
  doubleBlankLine: /\n[ \t]*\n[ \t]*$/,
  blockquoteStart: /^ {0,3}>/,
  blockquoteSetextReplace: /\n {0,3}((?:=+|-+) *)(?=\n|$)/g,
  blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm,
  listReplaceTabs: /^\t+/,
  listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g,
  listIsTask: /^\[[ xX]\] /,
  listReplaceTask: /^\[[ xX]\] +/,
  anyLine: /\n.*\n/,
  hrefBrackets: /^<(.*)>$/,
  tableDelimiter: /[:|]/,
  tableAlignChars: /^\||\| *$/g,
  tableRowBlankLine: /\n[ \t]*$/,
  tableAlignRight: /^ *-+: *$/,
  tableAlignCenter: /^ *:-+: *$/,
  tableAlignLeft: /^ *:-+ *$/,
  startATag: /^<a /i,
  endATag: /^<\/a>/i,
  startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i,
  endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i,
  startAngleBracket: /^</,
  endAngleBracket: />$/,
  pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/,
  unicodeAlphaNumeric: /[\p{L}\p{N}]/u,
  escapeTest: /[&<>"']/,
  escapeReplace: /[&<>"']/g,
  escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/,
  escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,
  unescapeTest: /&(#(?:\d+)|(?:#x[0-9A-Fa-f]+)|(?:\w+));?/ig,
  caret: /(^|[^\[])\^/g,
  percentDecode: /%25/g,
  findPipe: /\|/g,
  splitPipe: / \|/,
  slashPipe: /\\\|/g,
  carriageReturn: /\r\n|\r/g,
  spaceLine: /^ +$/gm,
  notSpaceStart: /^\S*/,
  endingNewline: /\n$/,
  listItemRegex: (bull) => new RegExp(`^( {0,3}${bull})((?:[	 ][^\\n]*)?(?:\\n|$))`),
  nextBulletRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`),
  hrRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}((?:- *){3,}|(?:_ *){3,}|(?:\\* *){3,})(?:\\n+|$)`),
  fencesBeginRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}(?:\`\`\`|~~~)`),
  headingBeginRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}#`),
  htmlBeginRegex: (indent) => new RegExp(`^ {0,${Math.min(3, indent - 1)}}<(?:[a-z].*>|!--)`, "i")
};
var newline = /^(?:[ \t]*(?:\n|$))+/;
var blockCode = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
var fences = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/;
var hr = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
var heading = /^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/;
var bullet = /(?:[*+-]|\d{1,9}[.)])/;
var lheadingCore = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |blockCode|fences|blockquote|heading|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/;
var lheading = edit(lheadingCore).replace(/bull/g, bullet).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/\|table/g, "").getRegex();
var lheadingGfm = edit(lheadingCore).replace(/bull/g, bullet).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex();
var _paragraph = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table| +\n)[^\n]+)*)/;
var blockText = /^[^\n]+/;
var _blockLabel = /(?!\s*\])(?:\\.|[^\[\]\\])+/;
var def = edit(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", _blockLabel).replace("title", /(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex();
var list = edit(/^( {0,3}bull)([ \t][^\n]+?)?(?:\n|$)/).replace(/bull/g, bullet).getRegex();
var _tag = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
var _comment = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
var html = edit(
  "^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n+|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>\\n*|$)|<![A-Z][\\s\\S]*?(?:>\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!script|pre|style|textarea)([a-z][\\w-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</(?!script|pre|style|textarea)[a-z][\\w-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))",
  "i"
).replace("comment", _comment).replace("tag", _tag).replace("attribute", / +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex();
var paragraph = edit(_paragraph).replace("hr", hr).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", _tag).getRegex();
var blockquote = edit(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace("paragraph", paragraph).getRegex();
var blockNormal = {
  blockquote,
  code: blockCode,
  def,
  fences,
  heading,
  hr,
  html,
  lheading,
  list,
  newline,
  paragraph,
  table: noopTest,
  text: blockText
};
var gfmTable = edit(
  "^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)"
).replace("hr", hr).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}	)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", _tag).getRegex();
var blockGfm = {
  ...blockNormal,
  lheading: lheadingGfm,
  table: gfmTable,
  paragraph: edit(_paragraph).replace("hr", hr).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("table", gfmTable).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", _tag).getRegex()
};
var blockPedantic = {
  ...blockNormal,
  html: edit(
    `^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`
  ).replace("comment", _comment).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(),
  def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/,
  heading: /^(#{1,6})(.*)(?:\n+|$)/,
  fences: noopTest,
  // fences not supported
  lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/,
  paragraph: edit(_paragraph).replace("hr", hr).replace("heading", " *#{1,6} *[^\n]").replace("lheading", lheading).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").getRegex()
};
var escape$2 = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
var inlineCode = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
var br = /^( {2,}|\\)\n(?!\s*$)/;
var inlineText = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
var _punctuation = /[\p{P}\p{S}]/u;
var _punctuationOrSpace = /[\s\p{P}\p{S}]/u;
var _notPunctuationOrSpace = /[^\s\p{P}\p{S}]/u;
var punctuation = edit(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, _punctuationOrSpace).getRegex();
var _punctuationGfmStrongEm = /(?!~)[\p{P}\p{S}]/u;
var _punctuationOrSpaceGfmStrongEm = /(?!~)[\s\p{P}\p{S}]/u;
var _notPunctuationOrSpaceGfmStrongEm = /(?:[^\s\p{P}\p{S}]|~)/u;
var blockSkip = /\[[^[\]]*?\]\((?:\\.|[^\\\(\)]|\((?:\\.|[^\\\(\)])*\))*\)|`[^`]*?`|<[^<>]*?>/g;
var emStrongLDelimCore = /^(?:\*+(?:((?!\*)punct)|[^\s*]))|^_+(?:((?!_)punct)|([^\s_]))/;
var emStrongLDelim = edit(emStrongLDelimCore, "u").replace(/punct/g, _punctuation).getRegex();
var emStrongLDelimGfm = edit(emStrongLDelimCore, "u").replace(/punct/g, _punctuationGfmStrongEm).getRegex();
var emStrongRDelimAstCore = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
var emStrongRDelimAst = edit(emStrongRDelimAstCore, "gu").replace(/notPunctSpace/g, _notPunctuationOrSpace).replace(/punctSpace/g, _punctuationOrSpace).replace(/punct/g, _punctuation).getRegex();
var emStrongRDelimAstGfm = edit(emStrongRDelimAstCore, "gu").replace(/notPunctSpace/g, _notPunctuationOrSpaceGfmStrongEm).replace(/punctSpace/g, _punctuationOrSpaceGfmStrongEm).replace(/punct/g, _punctuationGfmStrongEm).getRegex();
var emStrongRDelimUnd = edit(
  "^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)",
  "gu"
).replace(/notPunctSpace/g, _notPunctuationOrSpace).replace(/punctSpace/g, _punctuationOrSpace).replace(/punct/g, _punctuation).getRegex();
var anyPunctuation = edit(/\\(punct)/, "gu").replace(/punct/g, _punctuation).getRegex();
var autolink = edit(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
var _inlineComment = edit(_comment).replace("(?:-->|$)", "-->").getRegex();
var tag = edit(
  "^comment|^</[a-zA-Z][\\w:-]*\\s*>|^<[a-zA-Z][\\w-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>"
).replace("comment", _inlineComment).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
var _inlineLabel = /(?:\[(?:\\.|[^\[\]\\])*\]|\\.|`[^`]*`|[^\[\]\\`])*?/;
var link = edit(/^!?\[(label)\]\(\s*(href)(?:(?:[ \t]*(?:\n[ \t]*)?)(title))?\s*\)/).replace("label", _inlineLabel).replace("href", /<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]*/).replace("title", /"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex();
var reflink = edit(/^!?\[(label)\]\[(ref)\]/).replace("label", _inlineLabel).replace("ref", _blockLabel).getRegex();
var nolink = edit(/^!?\[(ref)\](?:\[\])?/).replace("ref", _blockLabel).getRegex();
var reflinkSearch = edit("reflink|nolink(?!\\()", "g").replace("reflink", reflink).replace("nolink", nolink).getRegex();
var inlineNormal = {
  _backpedal: noopTest,
  // only used for GFM url
  anyPunctuation,
  autolink,
  blockSkip,
  br,
  code: inlineCode,
  del: noopTest,
  emStrongLDelim,
  emStrongRDelimAst,
  emStrongRDelimUnd,
  escape: escape$2,
  link,
  nolink,
  punctuation,
  reflink,
  reflinkSearch,
  tag,
  text: inlineText,
  url: noopTest
};
var inlinePedantic = {
  ...inlineNormal,
  link: edit(/^!?\[(label)\]\((.*?)\)/).replace("label", _inlineLabel).getRegex(),
  reflink: edit(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", _inlineLabel).getRegex()
};
var inlineGfm = {
  ...inlineNormal,
  emStrongRDelimAst: emStrongRDelimAstGfm,
  emStrongLDelim: emStrongLDelimGfm,
  url: edit(/^((?:ftp|https?):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/, "i").replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![-_])/).getRegex(),
  _backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/,
  del: /^(~~?)(?=[^\s~])((?:\\.|[^\\])*?(?:\\.|[^\s~\\]))\1(?=[^~]|$)/,
  text: /^([`~]+|[^`~])(?:(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|https?:\/\/|ftp:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)))/
};
var inlineBreaks = {
  ...inlineGfm,
  br: edit(br).replace("{2,}", "*").getRegex(),
  text: edit(inlineGfm.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex()
};
var block = {
  normal: blockNormal,
  gfm: blockGfm,
  pedantic: blockPedantic
};
var inline = {
  normal: inlineNormal,
  gfm: inlineGfm,
  breaks: inlineBreaks,
  pedantic: inlinePedantic
};
var escapeReplacements = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};
var getEscapeReplacement = (ch) => escapeReplacements[ch];
function escape2(html2, encode) {
  if (encode) {
    if (other.escapeTest.test(html2)) {
      return html2.replace(other.escapeReplace, getEscapeReplacement);
    }
  } else {
    if (other.escapeTestNoEncode.test(html2)) {
      return html2.replace(other.escapeReplaceNoEncode, getEscapeReplacement);
    }
  }
  return html2;
}
function cleanUrl(href) {
  try {
    href = encodeURI(href).replace(other.percentDecode, "%");
  } catch {
    return null;
  }
  return href;
}
function splitCells(tableRow, count) {
  var _a2;
  const row = tableRow.replace(other.findPipe, (match, offset, str) => {
    let escaped = false;
    let curr = offset;
    while (--curr >= 0 && str[curr] === "\\") escaped = !escaped;
    if (escaped) {
      return "|";
    } else {
      return " |";
    }
  }), cells = row.split(other.splitPipe);
  let i = 0;
  if (!cells[0].trim()) {
    cells.shift();
  }
  if (cells.length > 0 && !((_a2 = cells.at(-1)) == null ? void 0 : _a2.trim())) {
    cells.pop();
  }
  if (count) {
    if (cells.length > count) {
      cells.splice(count);
    } else {
      while (cells.length < count) cells.push("");
    }
  }
  for (; i < cells.length; i++) {
    cells[i] = cells[i].trim().replace(other.slashPipe, "|");
  }
  return cells;
}
function rtrim(str, c, invert) {
  const l = str.length;
  if (l === 0) {
    return "";
  }
  let suffLen = 0;
  while (suffLen < l) {
    const currChar = str.charAt(l - suffLen - 1);
    if (currChar === c && true) {
      suffLen++;
    } else {
      break;
    }
  }
  return str.slice(0, l - suffLen);
}
function findClosingBracket(str, b) {
  if (str.indexOf(b[1]) === -1) {
    return -1;
  }
  let level = 0;
  for (let i = 0; i < str.length; i++) {
    if (str[i] === "\\") {
      i++;
    } else if (str[i] === b[0]) {
      level++;
    } else if (str[i] === b[1]) {
      level--;
      if (level < 0) {
        return i;
      }
    }
  }
  if (level > 0) {
    return -2;
  }
  return -1;
}
function outputLink(cap, link2, raw, lexer2, rules) {
  const href = link2.href;
  const title = link2.title || null;
  const text = cap[1].replace(rules.other.outputLinkReplace, "$1");
  lexer2.state.inLink = true;
  const token = {
    type: cap[0].charAt(0) === "!" ? "image" : "link",
    raw,
    href,
    title,
    text,
    tokens: lexer2.inlineTokens(text)
  };
  lexer2.state.inLink = false;
  return token;
}
function indentCodeCompensation(raw, text, rules) {
  const matchIndentToCode = raw.match(rules.other.indentCodeCompensation);
  if (matchIndentToCode === null) {
    return text;
  }
  const indentToCode = matchIndentToCode[1];
  return text.split("\n").map((node) => {
    const matchIndentInNode = node.match(rules.other.beginningSpace);
    if (matchIndentInNode === null) {
      return node;
    }
    const [indentInNode] = matchIndentInNode;
    if (indentInNode.length >= indentToCode.length) {
      return node.slice(indentToCode.length);
    }
    return node;
  }).join("\n");
}
var _Tokenizer = class {
  // set by the lexer
  constructor(options2) {
    __publicField(this, "options");
    __publicField(this, "rules");
    // set by the lexer
    __publicField(this, "lexer");
    this.options = options2 || _defaults;
  }
  space(src) {
    const cap = this.rules.block.newline.exec(src);
    if (cap && cap[0].length > 0) {
      return {
        type: "space",
        raw: cap[0]
      };
    }
  }
  code(src) {
    const cap = this.rules.block.code.exec(src);
    if (cap) {
      const text = cap[0].replace(this.rules.other.codeRemoveIndent, "");
      return {
        type: "code",
        raw: cap[0],
        codeBlockStyle: "indented",
        text: !this.options.pedantic ? rtrim(text, "\n") : text
      };
    }
  }
  fences(src) {
    const cap = this.rules.block.fences.exec(src);
    if (cap) {
      const raw = cap[0];
      const text = indentCodeCompensation(raw, cap[3] || "", this.rules);
      return {
        type: "code",
        raw,
        lang: cap[2] ? cap[2].trim().replace(this.rules.inline.anyPunctuation, "$1") : cap[2],
        text
      };
    }
  }
  heading(src) {
    const cap = this.rules.block.heading.exec(src);
    if (cap) {
      let text = cap[2].trim();
      if (this.rules.other.endingHash.test(text)) {
        const trimmed = rtrim(text, "#");
        if (this.options.pedantic) {
          text = trimmed.trim();
        } else if (!trimmed || this.rules.other.endingSpaceChar.test(trimmed)) {
          text = trimmed.trim();
        }
      }
      return {
        type: "heading",
        raw: cap[0],
        depth: cap[1].length,
        text,
        tokens: this.lexer.inline(text)
      };
    }
  }
  hr(src) {
    const cap = this.rules.block.hr.exec(src);
    if (cap) {
      return {
        type: "hr",
        raw: rtrim(cap[0], "\n")
      };
    }
  }
  blockquote(src) {
    const cap = this.rules.block.blockquote.exec(src);
    if (cap) {
      let lines = rtrim(cap[0], "\n").split("\n");
      let raw = "";
      let text = "";
      const tokens = [];
      while (lines.length > 0) {
        let inBlockquote = false;
        const currentLines = [];
        let i;
        for (i = 0; i < lines.length; i++) {
          if (this.rules.other.blockquoteStart.test(lines[i])) {
            currentLines.push(lines[i]);
            inBlockquote = true;
          } else if (!inBlockquote) {
            currentLines.push(lines[i]);
          } else {
            break;
          }
        }
        lines = lines.slice(i);
        const currentRaw = currentLines.join("\n");
        const currentText = currentRaw.replace(this.rules.other.blockquoteSetextReplace, "\n    $1").replace(this.rules.other.blockquoteSetextReplace2, "");
        raw = raw ? `${raw}
${currentRaw}` : currentRaw;
        text = text ? `${text}
${currentText}` : currentText;
        const top = this.lexer.state.top;
        this.lexer.state.top = true;
        this.lexer.blockTokens(currentText, tokens, true);
        this.lexer.state.top = top;
        if (lines.length === 0) {
          break;
        }
        const lastToken = tokens.at(-1);
        if ((lastToken == null ? void 0 : lastToken.type) === "code") {
          break;
        } else if ((lastToken == null ? void 0 : lastToken.type) === "blockquote") {
          const oldToken = lastToken;
          const newText = oldToken.raw + "\n" + lines.join("\n");
          const newToken = this.blockquote(newText);
          tokens[tokens.length - 1] = newToken;
          raw = raw.substring(0, raw.length - oldToken.raw.length) + newToken.raw;
          text = text.substring(0, text.length - oldToken.text.length) + newToken.text;
          break;
        } else if ((lastToken == null ? void 0 : lastToken.type) === "list") {
          const oldToken = lastToken;
          const newText = oldToken.raw + "\n" + lines.join("\n");
          const newToken = this.list(newText);
          tokens[tokens.length - 1] = newToken;
          raw = raw.substring(0, raw.length - lastToken.raw.length) + newToken.raw;
          text = text.substring(0, text.length - oldToken.raw.length) + newToken.raw;
          lines = newText.substring(tokens.at(-1).raw.length).split("\n");
          continue;
        }
      }
      return {
        type: "blockquote",
        raw,
        tokens,
        text
      };
    }
  }
  list(src) {
    let cap = this.rules.block.list.exec(src);
    if (cap) {
      let bull = cap[1].trim();
      const isordered = bull.length > 1;
      const list2 = {
        type: "list",
        raw: "",
        ordered: isordered,
        start: isordered ? +bull.slice(0, -1) : "",
        loose: false,
        items: []
      };
      bull = isordered ? `\\d{1,9}\\${bull.slice(-1)}` : `\\${bull}`;
      if (this.options.pedantic) {
        bull = isordered ? bull : "[*+-]";
      }
      const itemRegex = this.rules.other.listItemRegex(bull);
      let endsWithBlankLine = false;
      while (src) {
        let endEarly = false;
        let raw = "";
        let itemContents = "";
        if (!(cap = itemRegex.exec(src))) {
          break;
        }
        if (this.rules.block.hr.test(src)) {
          break;
        }
        raw = cap[0];
        src = src.substring(raw.length);
        let line = cap[2].split("\n", 1)[0].replace(this.rules.other.listReplaceTabs, (t) => " ".repeat(3 * t.length));
        let nextLine = src.split("\n", 1)[0];
        let blankLine = !line.trim();
        let indent = 0;
        if (this.options.pedantic) {
          indent = 2;
          itemContents = line.trimStart();
        } else if (blankLine) {
          indent = cap[1].length + 1;
        } else {
          indent = cap[2].search(this.rules.other.nonSpaceChar);
          indent = indent > 4 ? 1 : indent;
          itemContents = line.slice(indent);
          indent += cap[1].length;
        }
        if (blankLine && this.rules.other.blankLine.test(nextLine)) {
          raw += nextLine + "\n";
          src = src.substring(nextLine.length + 1);
          endEarly = true;
        }
        if (!endEarly) {
          const nextBulletRegex = this.rules.other.nextBulletRegex(indent);
          const hrRegex = this.rules.other.hrRegex(indent);
          const fencesBeginRegex = this.rules.other.fencesBeginRegex(indent);
          const headingBeginRegex = this.rules.other.headingBeginRegex(indent);
          const htmlBeginRegex = this.rules.other.htmlBeginRegex(indent);
          while (src) {
            const rawLine = src.split("\n", 1)[0];
            let nextLineWithoutTabs;
            nextLine = rawLine;
            if (this.options.pedantic) {
              nextLine = nextLine.replace(this.rules.other.listReplaceNesting, "  ");
              nextLineWithoutTabs = nextLine;
            } else {
              nextLineWithoutTabs = nextLine.replace(this.rules.other.tabCharGlobal, "    ");
            }
            if (fencesBeginRegex.test(nextLine)) {
              break;
            }
            if (headingBeginRegex.test(nextLine)) {
              break;
            }
            if (htmlBeginRegex.test(nextLine)) {
              break;
            }
            if (nextBulletRegex.test(nextLine)) {
              break;
            }
            if (hrRegex.test(nextLine)) {
              break;
            }
            if (nextLineWithoutTabs.search(this.rules.other.nonSpaceChar) >= indent || !nextLine.trim()) {
              itemContents += "\n" + nextLineWithoutTabs.slice(indent);
            } else {
              if (blankLine) {
                break;
              }
              if (line.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4) {
                break;
              }
              if (fencesBeginRegex.test(line)) {
                break;
              }
              if (headingBeginRegex.test(line)) {
                break;
              }
              if (hrRegex.test(line)) {
                break;
              }
              itemContents += "\n" + nextLine;
            }
            if (!blankLine && !nextLine.trim()) {
              blankLine = true;
            }
            raw += rawLine + "\n";
            src = src.substring(rawLine.length + 1);
            line = nextLineWithoutTabs.slice(indent);
          }
        }
        if (!list2.loose) {
          if (endsWithBlankLine) {
            list2.loose = true;
          } else if (this.rules.other.doubleBlankLine.test(raw)) {
            endsWithBlankLine = true;
          }
        }
        let istask = null;
        let ischecked;
        if (this.options.gfm) {
          istask = this.rules.other.listIsTask.exec(itemContents);
          if (istask) {
            ischecked = istask[0] !== "[ ] ";
            itemContents = itemContents.replace(this.rules.other.listReplaceTask, "");
          }
        }
        list2.items.push({
          type: "list_item",
          raw,
          task: !!istask,
          checked: ischecked,
          loose: false,
          text: itemContents,
          tokens: []
        });
        list2.raw += raw;
      }
      const lastItem = list2.items.at(-1);
      if (lastItem) {
        lastItem.raw = lastItem.raw.trimEnd();
        lastItem.text = lastItem.text.trimEnd();
      } else {
        return;
      }
      list2.raw = list2.raw.trimEnd();
      for (let i = 0; i < list2.items.length; i++) {
        this.lexer.state.top = false;
        list2.items[i].tokens = this.lexer.blockTokens(list2.items[i].text, []);
        if (!list2.loose) {
          const spacers = list2.items[i].tokens.filter((t) => t.type === "space");
          const hasMultipleLineBreaks = spacers.length > 0 && spacers.some((t) => this.rules.other.anyLine.test(t.raw));
          list2.loose = hasMultipleLineBreaks;
        }
      }
      if (list2.loose) {
        for (let i = 0; i < list2.items.length; i++) {
          list2.items[i].loose = true;
        }
      }
      return list2;
    }
  }
  html(src) {
    const cap = this.rules.block.html.exec(src);
    if (cap) {
      const token = {
        type: "html",
        block: true,
        raw: cap[0],
        pre: cap[1] === "pre" || cap[1] === "script" || cap[1] === "style",
        text: cap[0]
      };
      return token;
    }
  }
  def(src) {
    const cap = this.rules.block.def.exec(src);
    if (cap) {
      const tag2 = cap[1].toLowerCase().replace(this.rules.other.multipleSpaceGlobal, " ");
      const href = cap[2] ? cap[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "";
      const title = cap[3] ? cap[3].substring(1, cap[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : cap[3];
      return {
        type: "def",
        tag: tag2,
        raw: cap[0],
        href,
        title
      };
    }
  }
  table(src) {
    var _a2;
    const cap = this.rules.block.table.exec(src);
    if (!cap) {
      return;
    }
    if (!this.rules.other.tableDelimiter.test(cap[2])) {
      return;
    }
    const headers = splitCells(cap[1]);
    const aligns = cap[2].replace(this.rules.other.tableAlignChars, "").split("|");
    const rows = ((_a2 = cap[3]) == null ? void 0 : _a2.trim()) ? cap[3].replace(this.rules.other.tableRowBlankLine, "").split("\n") : [];
    const item = {
      type: "table",
      raw: cap[0],
      header: [],
      align: [],
      rows: []
    };
    if (headers.length !== aligns.length) {
      return;
    }
    for (const align2 of aligns) {
      if (this.rules.other.tableAlignRight.test(align2)) {
        item.align.push("right");
      } else if (this.rules.other.tableAlignCenter.test(align2)) {
        item.align.push("center");
      } else if (this.rules.other.tableAlignLeft.test(align2)) {
        item.align.push("left");
      } else {
        item.align.push(null);
      }
    }
    for (let i = 0; i < headers.length; i++) {
      item.header.push({
        text: headers[i],
        tokens: this.lexer.inline(headers[i]),
        header: true,
        align: item.align[i]
      });
    }
    for (const row of rows) {
      item.rows.push(splitCells(row, item.header.length).map((cell, i) => {
        return {
          text: cell,
          tokens: this.lexer.inline(cell),
          header: false,
          align: item.align[i]
        };
      }));
    }
    return item;
  }
  lheading(src) {
    const cap = this.rules.block.lheading.exec(src);
    if (cap) {
      return {
        type: "heading",
        raw: cap[0],
        depth: cap[2].charAt(0) === "=" ? 1 : 2,
        text: cap[1],
        tokens: this.lexer.inline(cap[1])
      };
    }
  }
  paragraph(src) {
    const cap = this.rules.block.paragraph.exec(src);
    if (cap) {
      const text = cap[1].charAt(cap[1].length - 1) === "\n" ? cap[1].slice(0, -1) : cap[1];
      return {
        type: "paragraph",
        raw: cap[0],
        text,
        tokens: this.lexer.inline(text)
      };
    }
  }
  text(src) {
    const cap = this.rules.block.text.exec(src);
    if (cap) {
      return {
        type: "text",
        raw: cap[0],
        text: cap[0],
        tokens: this.lexer.inline(cap[0])
      };
    }
  }
  escape(src) {
    const cap = this.rules.inline.escape.exec(src);
    if (cap) {
      return {
        type: "escape",
        raw: cap[0],
        text: cap[1]
      };
    }
  }
  tag(src) {
    const cap = this.rules.inline.tag.exec(src);
    if (cap) {
      if (!this.lexer.state.inLink && this.rules.other.startATag.test(cap[0])) {
        this.lexer.state.inLink = true;
      } else if (this.lexer.state.inLink && this.rules.other.endATag.test(cap[0])) {
        this.lexer.state.inLink = false;
      }
      if (!this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(cap[0])) {
        this.lexer.state.inRawBlock = true;
      } else if (this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(cap[0])) {
        this.lexer.state.inRawBlock = false;
      }
      return {
        type: "html",
        raw: cap[0],
        inLink: this.lexer.state.inLink,
        inRawBlock: this.lexer.state.inRawBlock,
        block: false,
        text: cap[0]
      };
    }
  }
  link(src) {
    const cap = this.rules.inline.link.exec(src);
    if (cap) {
      const trimmedUrl = cap[2].trim();
      if (!this.options.pedantic && this.rules.other.startAngleBracket.test(trimmedUrl)) {
        if (!this.rules.other.endAngleBracket.test(trimmedUrl)) {
          return;
        }
        const rtrimSlash = rtrim(trimmedUrl.slice(0, -1), "\\");
        if ((trimmedUrl.length - rtrimSlash.length) % 2 === 0) {
          return;
        }
      } else {
        const lastParenIndex = findClosingBracket(cap[2], "()");
        if (lastParenIndex === -2) {
          return;
        }
        if (lastParenIndex > -1) {
          const start = cap[0].indexOf("!") === 0 ? 5 : 4;
          const linkLen = start + cap[1].length + lastParenIndex;
          cap[2] = cap[2].substring(0, lastParenIndex);
          cap[0] = cap[0].substring(0, linkLen).trim();
          cap[3] = "";
        }
      }
      let href = cap[2];
      let title = "";
      if (this.options.pedantic) {
        const link2 = this.rules.other.pedanticHrefTitle.exec(href);
        if (link2) {
          href = link2[1];
          title = link2[3];
        }
      } else {
        title = cap[3] ? cap[3].slice(1, -1) : "";
      }
      href = href.trim();
      if (this.rules.other.startAngleBracket.test(href)) {
        if (this.options.pedantic && !this.rules.other.endAngleBracket.test(trimmedUrl)) {
          href = href.slice(1);
        } else {
          href = href.slice(1, -1);
        }
      }
      return outputLink(cap, {
        href: href ? href.replace(this.rules.inline.anyPunctuation, "$1") : href,
        title: title ? title.replace(this.rules.inline.anyPunctuation, "$1") : title
      }, cap[0], this.lexer, this.rules);
    }
  }
  reflink(src, links) {
    let cap;
    if ((cap = this.rules.inline.reflink.exec(src)) || (cap = this.rules.inline.nolink.exec(src))) {
      const linkString = (cap[2] || cap[1]).replace(this.rules.other.multipleSpaceGlobal, " ");
      const link2 = links[linkString.toLowerCase()];
      if (!link2) {
        const text = cap[0].charAt(0);
        return {
          type: "text",
          raw: text,
          text
        };
      }
      return outputLink(cap, link2, cap[0], this.lexer, this.rules);
    }
  }
  emStrong(src, maskedSrc, prevChar = "") {
    let match = this.rules.inline.emStrongLDelim.exec(src);
    if (!match) return;
    if (match[3] && prevChar.match(this.rules.other.unicodeAlphaNumeric)) return;
    const nextChar = match[1] || match[2] || "";
    if (!nextChar || !prevChar || this.rules.inline.punctuation.exec(prevChar)) {
      const lLength = [...match[0]].length - 1;
      let rDelim, rLength, delimTotal = lLength, midDelimTotal = 0;
      const endReg = match[0][0] === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd;
      endReg.lastIndex = 0;
      maskedSrc = maskedSrc.slice(-1 * src.length + lLength);
      while ((match = endReg.exec(maskedSrc)) != null) {
        rDelim = match[1] || match[2] || match[3] || match[4] || match[5] || match[6];
        if (!rDelim) continue;
        rLength = [...rDelim].length;
        if (match[3] || match[4]) {
          delimTotal += rLength;
          continue;
        } else if (match[5] || match[6]) {
          if (lLength % 3 && !((lLength + rLength) % 3)) {
            midDelimTotal += rLength;
            continue;
          }
        }
        delimTotal -= rLength;
        if (delimTotal > 0) continue;
        rLength = Math.min(rLength, rLength + delimTotal + midDelimTotal);
        const lastCharLength = [...match[0]][0].length;
        const raw = src.slice(0, lLength + match.index + lastCharLength + rLength);
        if (Math.min(lLength, rLength) % 2) {
          const text2 = raw.slice(1, -1);
          return {
            type: "em",
            raw,
            text: text2,
            tokens: this.lexer.inlineTokens(text2)
          };
        }
        const text = raw.slice(2, -2);
        return {
          type: "strong",
          raw,
          text,
          tokens: this.lexer.inlineTokens(text)
        };
      }
    }
  }
  codespan(src) {
    const cap = this.rules.inline.code.exec(src);
    if (cap) {
      let text = cap[2].replace(this.rules.other.newLineCharGlobal, " ");
      const hasNonSpaceChars = this.rules.other.nonSpaceChar.test(text);
      const hasSpaceCharsOnBothEnds = this.rules.other.startingSpaceChar.test(text) && this.rules.other.endingSpaceChar.test(text);
      if (hasNonSpaceChars && hasSpaceCharsOnBothEnds) {
        text = text.substring(1, text.length - 1);
      }
      return {
        type: "codespan",
        raw: cap[0],
        text
      };
    }
  }
  br(src) {
    const cap = this.rules.inline.br.exec(src);
    if (cap) {
      return {
        type: "br",
        raw: cap[0]
      };
    }
  }
  del(src) {
    const cap = this.rules.inline.del.exec(src);
    if (cap) {
      return {
        type: "del",
        raw: cap[0],
        text: cap[2],
        tokens: this.lexer.inlineTokens(cap[2])
      };
    }
  }
  autolink(src) {
    const cap = this.rules.inline.autolink.exec(src);
    if (cap) {
      let text, href;
      if (cap[2] === "@") {
        text = cap[1];
        href = "mailto:" + text;
      } else {
        text = cap[1];
        href = text;
      }
      return {
        type: "link",
        raw: cap[0],
        text,
        href,
        tokens: [
          {
            type: "text",
            raw: text,
            text
          }
        ]
      };
    }
  }
  url(src) {
    var _a2;
    let cap;
    if (cap = this.rules.inline.url.exec(src)) {
      let text, href;
      if (cap[2] === "@") {
        text = cap[0];
        href = "mailto:" + text;
      } else {
        let prevCapZero;
        do {
          prevCapZero = cap[0];
          cap[0] = ((_a2 = this.rules.inline._backpedal.exec(cap[0])) == null ? void 0 : _a2[0]) ?? "";
        } while (prevCapZero !== cap[0]);
        text = cap[0];
        if (cap[1] === "www.") {
          href = "http://" + cap[0];
        } else {
          href = cap[0];
        }
      }
      return {
        type: "link",
        raw: cap[0],
        text,
        href,
        tokens: [
          {
            type: "text",
            raw: text,
            text
          }
        ]
      };
    }
  }
  inlineText(src) {
    const cap = this.rules.inline.text.exec(src);
    if (cap) {
      const escaped = this.lexer.state.inRawBlock;
      return {
        type: "text",
        raw: cap[0],
        text: cap[0],
        escaped
      };
    }
  }
};
var _Lexer = class __Lexer {
  constructor(options2) {
    __publicField(this, "tokens");
    __publicField(this, "options");
    __publicField(this, "state");
    __publicField(this, "tokenizer");
    __publicField(this, "inlineQueue");
    this.tokens = [];
    this.tokens.links = /* @__PURE__ */ Object.create(null);
    this.options = options2 || _defaults;
    this.options.tokenizer = this.options.tokenizer || new _Tokenizer();
    this.tokenizer = this.options.tokenizer;
    this.tokenizer.options = this.options;
    this.tokenizer.lexer = this;
    this.inlineQueue = [];
    this.state = {
      inLink: false,
      inRawBlock: false,
      top: true
    };
    const rules = {
      other,
      block: block.normal,
      inline: inline.normal
    };
    if (this.options.pedantic) {
      rules.block = block.pedantic;
      rules.inline = inline.pedantic;
    } else if (this.options.gfm) {
      rules.block = block.gfm;
      if (this.options.breaks) {
        rules.inline = inline.breaks;
      } else {
        rules.inline = inline.gfm;
      }
    }
    this.tokenizer.rules = rules;
  }
  /**
   * Expose Rules
   */
  static get rules() {
    return {
      block,
      inline
    };
  }
  /**
   * Static Lex Method
   */
  static lex(src, options2) {
    const lexer2 = new __Lexer(options2);
    return lexer2.lex(src);
  }
  /**
   * Static Lex Inline Method
   */
  static lexInline(src, options2) {
    const lexer2 = new __Lexer(options2);
    return lexer2.inlineTokens(src);
  }
  /**
   * Preprocessing
   */
  lex(src) {
    src = src.replace(other.carriageReturn, "\n");
    this.blockTokens(src, this.tokens);
    for (let i = 0; i < this.inlineQueue.length; i++) {
      const next = this.inlineQueue[i];
      this.inlineTokens(next.src, next.tokens);
    }
    this.inlineQueue = [];
    return this.tokens;
  }
  blockTokens(src, tokens = [], lastParagraphClipped = false) {
    var _a2, _b, _c;
    if (this.options.pedantic) {
      src = src.replace(other.tabCharGlobal, "    ").replace(other.spaceLine, "");
    }
    while (src) {
      let token;
      if ((_b = (_a2 = this.options.extensions) == null ? void 0 : _a2.block) == null ? void 0 : _b.some((extTokenizer) => {
        if (token = extTokenizer.call({ lexer: this }, src, tokens)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          return true;
        }
        return false;
      })) {
        continue;
      }
      if (token = this.tokenizer.space(src)) {
        src = src.substring(token.raw.length);
        const lastToken = tokens.at(-1);
        if (token.raw.length === 1 && lastToken !== void 0) {
          lastToken.raw += "\n";
        } else {
          tokens.push(token);
        }
        continue;
      }
      if (token = this.tokenizer.code(src)) {
        src = src.substring(token.raw.length);
        const lastToken = tokens.at(-1);
        if ((lastToken == null ? void 0 : lastToken.type) === "paragraph" || (lastToken == null ? void 0 : lastToken.type) === "text") {
          lastToken.raw += "\n" + token.raw;
          lastToken.text += "\n" + token.text;
          this.inlineQueue.at(-1).src = lastToken.text;
        } else {
          tokens.push(token);
        }
        continue;
      }
      if (token = this.tokenizer.fences(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.heading(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.hr(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.blockquote(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.list(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.html(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.def(src)) {
        src = src.substring(token.raw.length);
        const lastToken = tokens.at(-1);
        if ((lastToken == null ? void 0 : lastToken.type) === "paragraph" || (lastToken == null ? void 0 : lastToken.type) === "text") {
          lastToken.raw += "\n" + token.raw;
          lastToken.text += "\n" + token.raw;
          this.inlineQueue.at(-1).src = lastToken.text;
        } else if (!this.tokens.links[token.tag]) {
          this.tokens.links[token.tag] = {
            href: token.href,
            title: token.title
          };
        }
        continue;
      }
      if (token = this.tokenizer.table(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.lheading(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      let cutSrc = src;
      if ((_c = this.options.extensions) == null ? void 0 : _c.startBlock) {
        let startIndex = Infinity;
        const tempSrc = src.slice(1);
        let tempStart;
        this.options.extensions.startBlock.forEach((getStartIndex) => {
          tempStart = getStartIndex.call({ lexer: this }, tempSrc);
          if (typeof tempStart === "number" && tempStart >= 0) {
            startIndex = Math.min(startIndex, tempStart);
          }
        });
        if (startIndex < Infinity && startIndex >= 0) {
          cutSrc = src.substring(0, startIndex + 1);
        }
      }
      if (this.state.top && (token = this.tokenizer.paragraph(cutSrc))) {
        const lastToken = tokens.at(-1);
        if (lastParagraphClipped && (lastToken == null ? void 0 : lastToken.type) === "paragraph") {
          lastToken.raw += "\n" + token.raw;
          lastToken.text += "\n" + token.text;
          this.inlineQueue.pop();
          this.inlineQueue.at(-1).src = lastToken.text;
        } else {
          tokens.push(token);
        }
        lastParagraphClipped = cutSrc.length !== src.length;
        src = src.substring(token.raw.length);
        continue;
      }
      if (token = this.tokenizer.text(src)) {
        src = src.substring(token.raw.length);
        const lastToken = tokens.at(-1);
        if ((lastToken == null ? void 0 : lastToken.type) === "text") {
          lastToken.raw += "\n" + token.raw;
          lastToken.text += "\n" + token.text;
          this.inlineQueue.pop();
          this.inlineQueue.at(-1).src = lastToken.text;
        } else {
          tokens.push(token);
        }
        continue;
      }
      if (src) {
        const errMsg = "Infinite loop on byte: " + src.charCodeAt(0);
        if (this.options.silent) {
          console.error(errMsg);
          break;
        } else {
          throw new Error(errMsg);
        }
      }
    }
    this.state.top = true;
    return tokens;
  }
  inline(src, tokens = []) {
    this.inlineQueue.push({ src, tokens });
    return tokens;
  }
  /**
   * Lexing/Compiling
   */
  inlineTokens(src, tokens = []) {
    var _a2, _b, _c;
    let maskedSrc = src;
    let match = null;
    if (this.tokens.links) {
      const links = Object.keys(this.tokens.links);
      if (links.length > 0) {
        while ((match = this.tokenizer.rules.inline.reflinkSearch.exec(maskedSrc)) != null) {
          if (links.includes(match[0].slice(match[0].lastIndexOf("[") + 1, -1))) {
            maskedSrc = maskedSrc.slice(0, match.index) + "[" + "a".repeat(match[0].length - 2) + "]" + maskedSrc.slice(this.tokenizer.rules.inline.reflinkSearch.lastIndex);
          }
        }
      }
    }
    while ((match = this.tokenizer.rules.inline.anyPunctuation.exec(maskedSrc)) != null) {
      maskedSrc = maskedSrc.slice(0, match.index) + "++" + maskedSrc.slice(this.tokenizer.rules.inline.anyPunctuation.lastIndex);
    }
    while ((match = this.tokenizer.rules.inline.blockSkip.exec(maskedSrc)) != null) {
      maskedSrc = maskedSrc.slice(0, match.index) + "[" + "a".repeat(match[0].length - 2) + "]" + maskedSrc.slice(this.tokenizer.rules.inline.blockSkip.lastIndex);
    }
    let keepPrevChar = false;
    let prevChar = "";
    while (src) {
      if (!keepPrevChar) {
        prevChar = "";
      }
      keepPrevChar = false;
      let token;
      if ((_b = (_a2 = this.options.extensions) == null ? void 0 : _a2.inline) == null ? void 0 : _b.some((extTokenizer) => {
        if (token = extTokenizer.call({ lexer: this }, src, tokens)) {
          src = src.substring(token.raw.length);
          tokens.push(token);
          return true;
        }
        return false;
      })) {
        continue;
      }
      if (token = this.tokenizer.escape(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.tag(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.link(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.reflink(src, this.tokens.links)) {
        src = src.substring(token.raw.length);
        const lastToken = tokens.at(-1);
        if (token.type === "text" && (lastToken == null ? void 0 : lastToken.type) === "text") {
          lastToken.raw += token.raw;
          lastToken.text += token.text;
        } else {
          tokens.push(token);
        }
        continue;
      }
      if (token = this.tokenizer.emStrong(src, maskedSrc, prevChar)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.codespan(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.br(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.del(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (token = this.tokenizer.autolink(src)) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      if (!this.state.inLink && (token = this.tokenizer.url(src))) {
        src = src.substring(token.raw.length);
        tokens.push(token);
        continue;
      }
      let cutSrc = src;
      if ((_c = this.options.extensions) == null ? void 0 : _c.startInline) {
        let startIndex = Infinity;
        const tempSrc = src.slice(1);
        let tempStart;
        this.options.extensions.startInline.forEach((getStartIndex) => {
          tempStart = getStartIndex.call({ lexer: this }, tempSrc);
          if (typeof tempStart === "number" && tempStart >= 0) {
            startIndex = Math.min(startIndex, tempStart);
          }
        });
        if (startIndex < Infinity && startIndex >= 0) {
          cutSrc = src.substring(0, startIndex + 1);
        }
      }
      if (token = this.tokenizer.inlineText(cutSrc)) {
        src = src.substring(token.raw.length);
        if (token.raw.slice(-1) !== "_") {
          prevChar = token.raw.slice(-1);
        }
        keepPrevChar = true;
        const lastToken = tokens.at(-1);
        if ((lastToken == null ? void 0 : lastToken.type) === "text") {
          lastToken.raw += token.raw;
          lastToken.text += token.text;
        } else {
          tokens.push(token);
        }
        continue;
      }
      if (src) {
        const errMsg = "Infinite loop on byte: " + src.charCodeAt(0);
        if (this.options.silent) {
          console.error(errMsg);
          break;
        } else {
          throw new Error(errMsg);
        }
      }
    }
    return tokens;
  }
};
var _Renderer = class {
  // set by the parser
  constructor(options2) {
    __publicField(this, "options");
    __publicField(this, "parser");
    this.options = options2 || _defaults;
  }
  space(token) {
    return "";
  }
  code({ text, lang, escaped }) {
    var _a2;
    const langString = (_a2 = (lang || "").match(other.notSpaceStart)) == null ? void 0 : _a2[0];
    const code = text.replace(other.endingNewline, "") + "\n";
    if (!langString) {
      return "<pre><code>" + (escaped ? code : escape2(code, true)) + "</code></pre>\n";
    }
    return '<pre><code class="language-' + escape2(langString) + '">' + (escaped ? code : escape2(code, true)) + "</code></pre>\n";
  }
  blockquote({ tokens }) {
    const body = this.parser.parse(tokens);
    return `<blockquote>
${body}</blockquote>
`;
  }
  html({ text }) {
    return text;
  }
  heading({ tokens, depth }) {
    return `<h${depth}>${this.parser.parseInline(tokens)}</h${depth}>
`;
  }
  hr(token) {
    return "<hr>\n";
  }
  list(token) {
    const ordered = token.ordered;
    const start = token.start;
    let body = "";
    for (let j = 0; j < token.items.length; j++) {
      const item = token.items[j];
      body += this.listitem(item);
    }
    const type = ordered ? "ol" : "ul";
    const startAttr = ordered && start !== 1 ? ' start="' + start + '"' : "";
    return "<" + type + startAttr + ">\n" + body + "</" + type + ">\n";
  }
  listitem(item) {
    var _a2;
    let itemBody = "";
    if (item.task) {
      const checkbox = this.checkbox({ checked: !!item.checked });
      if (item.loose) {
        if (((_a2 = item.tokens[0]) == null ? void 0 : _a2.type) === "paragraph") {
          item.tokens[0].text = checkbox + " " + item.tokens[0].text;
          if (item.tokens[0].tokens && item.tokens[0].tokens.length > 0 && item.tokens[0].tokens[0].type === "text") {
            item.tokens[0].tokens[0].text = checkbox + " " + escape2(item.tokens[0].tokens[0].text);
            item.tokens[0].tokens[0].escaped = true;
          }
        } else {
          item.tokens.unshift({
            type: "text",
            raw: checkbox + " ",
            text: checkbox + " ",
            escaped: true
          });
        }
      } else {
        itemBody += checkbox + " ";
      }
    }
    itemBody += this.parser.parse(item.tokens, !!item.loose);
    return `<li>${itemBody}</li>
`;
  }
  checkbox({ checked }) {
    return "<input " + (checked ? 'checked="" ' : "") + 'disabled="" type="checkbox">';
  }
  paragraph({ tokens }) {
    return `<p>${this.parser.parseInline(tokens)}</p>
`;
  }
  table(token) {
    let header = "";
    let cell = "";
    for (let j = 0; j < token.header.length; j++) {
      cell += this.tablecell(token.header[j]);
    }
    header += this.tablerow({ text: cell });
    let body = "";
    for (let j = 0; j < token.rows.length; j++) {
      const row = token.rows[j];
      cell = "";
      for (let k = 0; k < row.length; k++) {
        cell += this.tablecell(row[k]);
      }
      body += this.tablerow({ text: cell });
    }
    if (body) body = `<tbody>${body}</tbody>`;
    return "<table>\n<thead>\n" + header + "</thead>\n" + body + "</table>\n";
  }
  tablerow({ text }) {
    return `<tr>
${text}</tr>
`;
  }
  tablecell(token) {
    const content = this.parser.parseInline(token.tokens);
    const type = token.header ? "th" : "td";
    const tag2 = token.align ? `<${type} align="${token.align}">` : `<${type}>`;
    return tag2 + content + `</${type}>
`;
  }
  /**
   * span level renderer
   */
  strong({ tokens }) {
    return `<strong>${this.parser.parseInline(tokens)}</strong>`;
  }
  em({ tokens }) {
    return `<em>${this.parser.parseInline(tokens)}</em>`;
  }
  codespan({ text }) {
    return `<code>${escape2(text, true)}</code>`;
  }
  br(token) {
    return "<br>";
  }
  del({ tokens }) {
    return `<del>${this.parser.parseInline(tokens)}</del>`;
  }
  link({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    const cleanHref = cleanUrl(href);
    if (cleanHref === null) {
      return text;
    }
    href = cleanHref;
    let out = '<a href="' + href + '"';
    if (title) {
      out += ' title="' + escape2(title) + '"';
    }
    out += ">" + text + "</a>";
    return out;
  }
  image({ href, title, text, tokens }) {
    if (tokens) {
      text = this.parser.parseInline(tokens, this.parser.textRenderer);
    }
    const cleanHref = cleanUrl(href);
    if (cleanHref === null) {
      return escape2(text);
    }
    href = cleanHref;
    let out = `<img src="${href}" alt="${text}"`;
    if (title) {
      out += ` title="${escape2(title)}"`;
    }
    out += ">";
    return out;
  }
  text(token) {
    return "tokens" in token && token.tokens ? this.parser.parseInline(token.tokens) : "escaped" in token && token.escaped ? token.text : escape2(token.text);
  }
};
var _TextRenderer = class {
  // no need for block level renderers
  strong({ text }) {
    return text;
  }
  em({ text }) {
    return text;
  }
  codespan({ text }) {
    return text;
  }
  del({ text }) {
    return text;
  }
  html({ text }) {
    return text;
  }
  text({ text }) {
    return text;
  }
  link({ text }) {
    return "" + text;
  }
  image({ text }) {
    return "" + text;
  }
  br() {
    return "";
  }
};
var _Parser = class __Parser {
  constructor(options2) {
    __publicField(this, "options");
    __publicField(this, "renderer");
    __publicField(this, "textRenderer");
    this.options = options2 || _defaults;
    this.options.renderer = this.options.renderer || new _Renderer();
    this.renderer = this.options.renderer;
    this.renderer.options = this.options;
    this.renderer.parser = this;
    this.textRenderer = new _TextRenderer();
  }
  /**
   * Static Parse Method
   */
  static parse(tokens, options2) {
    const parser2 = new __Parser(options2);
    return parser2.parse(tokens);
  }
  /**
   * Static Parse Inline Method
   */
  static parseInline(tokens, options2) {
    const parser2 = new __Parser(options2);
    return parser2.parseInline(tokens);
  }
  /**
   * Parse Loop
   */
  parse(tokens, top = true) {
    var _a2, _b;
    let out = "";
    for (let i = 0; i < tokens.length; i++) {
      const anyToken = tokens[i];
      if ((_b = (_a2 = this.options.extensions) == null ? void 0 : _a2.renderers) == null ? void 0 : _b[anyToken.type]) {
        const genericToken = anyToken;
        const ret = this.options.extensions.renderers[genericToken.type].call({ parser: this }, genericToken);
        if (ret !== false || !["space", "hr", "heading", "code", "table", "blockquote", "list", "html", "paragraph", "text"].includes(genericToken.type)) {
          out += ret || "";
          continue;
        }
      }
      const token = anyToken;
      switch (token.type) {
        case "space": {
          out += this.renderer.space(token);
          continue;
        }
        case "hr": {
          out += this.renderer.hr(token);
          continue;
        }
        case "heading": {
          out += this.renderer.heading(token);
          continue;
        }
        case "code": {
          out += this.renderer.code(token);
          continue;
        }
        case "table": {
          out += this.renderer.table(token);
          continue;
        }
        case "blockquote": {
          out += this.renderer.blockquote(token);
          continue;
        }
        case "list": {
          out += this.renderer.list(token);
          continue;
        }
        case "html": {
          out += this.renderer.html(token);
          continue;
        }
        case "paragraph": {
          out += this.renderer.paragraph(token);
          continue;
        }
        case "text": {
          let textToken = token;
          let body = this.renderer.text(textToken);
          while (i + 1 < tokens.length && tokens[i + 1].type === "text") {
            textToken = tokens[++i];
            body += "\n" + this.renderer.text(textToken);
          }
          if (top) {
            out += this.renderer.paragraph({
              type: "paragraph",
              raw: body,
              text: body,
              tokens: [{ type: "text", raw: body, text: body, escaped: true }]
            });
          } else {
            out += body;
          }
          continue;
        }
        default: {
          const errMsg = 'Token with "' + token.type + '" type was not found.';
          if (this.options.silent) {
            console.error(errMsg);
            return "";
          } else {
            throw new Error(errMsg);
          }
        }
      }
    }
    return out;
  }
  /**
   * Parse Inline Tokens
   */
  parseInline(tokens, renderer = this.renderer) {
    var _a2, _b;
    let out = "";
    for (let i = 0; i < tokens.length; i++) {
      const anyToken = tokens[i];
      if ((_b = (_a2 = this.options.extensions) == null ? void 0 : _a2.renderers) == null ? void 0 : _b[anyToken.type]) {
        const ret = this.options.extensions.renderers[anyToken.type].call({ parser: this }, anyToken);
        if (ret !== false || !["escape", "html", "link", "image", "strong", "em", "codespan", "br", "del", "text"].includes(anyToken.type)) {
          out += ret || "";
          continue;
        }
      }
      const token = anyToken;
      switch (token.type) {
        case "escape": {
          out += renderer.text(token);
          break;
        }
        case "html": {
          out += renderer.html(token);
          break;
        }
        case "link": {
          out += renderer.link(token);
          break;
        }
        case "image": {
          out += renderer.image(token);
          break;
        }
        case "strong": {
          out += renderer.strong(token);
          break;
        }
        case "em": {
          out += renderer.em(token);
          break;
        }
        case "codespan": {
          out += renderer.codespan(token);
          break;
        }
        case "br": {
          out += renderer.br(token);
          break;
        }
        case "del": {
          out += renderer.del(token);
          break;
        }
        case "text": {
          out += renderer.text(token);
          break;
        }
        default: {
          const errMsg = 'Token with "' + token.type + '" type was not found.';
          if (this.options.silent) {
            console.error(errMsg);
            return "";
          } else {
            throw new Error(errMsg);
          }
        }
      }
    }
    return out;
  }
};
var _Hooks = (_a = class {
  constructor(options2) {
    __publicField(this, "options");
    __publicField(this, "block");
    this.options = options2 || _defaults;
  }
  /**
   * Process markdown before marked
   */
  preprocess(markdown) {
    return markdown;
  }
  /**
   * Process HTML after marked is finished
   */
  postprocess(html2) {
    return html2;
  }
  /**
   * Process all tokens before walk tokens
   */
  processAllTokens(tokens) {
    return tokens;
  }
  /**
   * Provide function to tokenize markdown
   */
  provideLexer() {
    return this.block ? _Lexer.lex : _Lexer.lexInline;
  }
  /**
   * Provide function to parse tokens
   */
  provideParser() {
    return this.block ? _Parser.parse : _Parser.parseInline;
  }
}, __publicField(_a, "passThroughHooks", /* @__PURE__ */ new Set([
  "preprocess",
  "postprocess",
  "processAllTokens"
])), _a);
var Marked = class {
  constructor(...args) {
    __publicField(this, "defaults", _getDefaults());
    __publicField(this, "options", this.setOptions);
    __publicField(this, "parse", this.parseMarkdown(true));
    __publicField(this, "parseInline", this.parseMarkdown(false));
    __publicField(this, "Parser", _Parser);
    __publicField(this, "Renderer", _Renderer);
    __publicField(this, "TextRenderer", _TextRenderer);
    __publicField(this, "Lexer", _Lexer);
    __publicField(this, "Tokenizer", _Tokenizer);
    __publicField(this, "Hooks", _Hooks);
    this.use(...args);
  }
  /**
   * Run callback for every token
   */
  walkTokens(tokens, callback) {
    var _a2, _b;
    let values = [];
    for (const token of tokens) {
      values = values.concat(callback.call(this, token));
      switch (token.type) {
        case "table": {
          const tableToken = token;
          for (const cell of tableToken.header) {
            values = values.concat(this.walkTokens(cell.tokens, callback));
          }
          for (const row of tableToken.rows) {
            for (const cell of row) {
              values = values.concat(this.walkTokens(cell.tokens, callback));
            }
          }
          break;
        }
        case "list": {
          const listToken = token;
          values = values.concat(this.walkTokens(listToken.items, callback));
          break;
        }
        default: {
          const genericToken = token;
          if ((_b = (_a2 = this.defaults.extensions) == null ? void 0 : _a2.childTokens) == null ? void 0 : _b[genericToken.type]) {
            this.defaults.extensions.childTokens[genericToken.type].forEach((childTokens) => {
              const tokens2 = genericToken[childTokens].flat(Infinity);
              values = values.concat(this.walkTokens(tokens2, callback));
            });
          } else if (genericToken.tokens) {
            values = values.concat(this.walkTokens(genericToken.tokens, callback));
          }
        }
      }
    }
    return values;
  }
  use(...args) {
    const extensions = this.defaults.extensions || { renderers: {}, childTokens: {} };
    args.forEach((pack) => {
      const opts = { ...pack };
      opts.async = this.defaults.async || opts.async || false;
      if (pack.extensions) {
        pack.extensions.forEach((ext) => {
          if (!ext.name) {
            throw new Error("extension name required");
          }
          if ("renderer" in ext) {
            const prevRenderer = extensions.renderers[ext.name];
            if (prevRenderer) {
              extensions.renderers[ext.name] = function(...args2) {
                let ret = ext.renderer.apply(this, args2);
                if (ret === false) {
                  ret = prevRenderer.apply(this, args2);
                }
                return ret;
              };
            } else {
              extensions.renderers[ext.name] = ext.renderer;
            }
          }
          if ("tokenizer" in ext) {
            if (!ext.level || ext.level !== "block" && ext.level !== "inline") {
              throw new Error("extension level must be 'block' or 'inline'");
            }
            const extLevel = extensions[ext.level];
            if (extLevel) {
              extLevel.unshift(ext.tokenizer);
            } else {
              extensions[ext.level] = [ext.tokenizer];
            }
            if (ext.start) {
              if (ext.level === "block") {
                if (extensions.startBlock) {
                  extensions.startBlock.push(ext.start);
                } else {
                  extensions.startBlock = [ext.start];
                }
              } else if (ext.level === "inline") {
                if (extensions.startInline) {
                  extensions.startInline.push(ext.start);
                } else {
                  extensions.startInline = [ext.start];
                }
              }
            }
          }
          if ("childTokens" in ext && ext.childTokens) {
            extensions.childTokens[ext.name] = ext.childTokens;
          }
        });
        opts.extensions = extensions;
      }
      if (pack.renderer) {
        const renderer = this.defaults.renderer || new _Renderer(this.defaults);
        for (const prop in pack.renderer) {
          if (!(prop in renderer)) {
            throw new Error(`renderer '${prop}' does not exist`);
          }
          if (["options", "parser"].includes(prop)) {
            continue;
          }
          const rendererProp = prop;
          const rendererFunc = pack.renderer[rendererProp];
          const prevRenderer = renderer[rendererProp];
          renderer[rendererProp] = (...args2) => {
            let ret = rendererFunc.apply(renderer, args2);
            if (ret === false) {
              ret = prevRenderer.apply(renderer, args2);
            }
            return ret || "";
          };
        }
        opts.renderer = renderer;
      }
      if (pack.tokenizer) {
        const tokenizer = this.defaults.tokenizer || new _Tokenizer(this.defaults);
        for (const prop in pack.tokenizer) {
          if (!(prop in tokenizer)) {
            throw new Error(`tokenizer '${prop}' does not exist`);
          }
          if (["options", "rules", "lexer"].includes(prop)) {
            continue;
          }
          const tokenizerProp = prop;
          const tokenizerFunc = pack.tokenizer[tokenizerProp];
          const prevTokenizer = tokenizer[tokenizerProp];
          tokenizer[tokenizerProp] = (...args2) => {
            let ret = tokenizerFunc.apply(tokenizer, args2);
            if (ret === false) {
              ret = prevTokenizer.apply(tokenizer, args2);
            }
            return ret;
          };
        }
        opts.tokenizer = tokenizer;
      }
      if (pack.hooks) {
        const hooks = this.defaults.hooks || new _Hooks();
        for (const prop in pack.hooks) {
          if (!(prop in hooks)) {
            throw new Error(`hook '${prop}' does not exist`);
          }
          if (["options", "block"].includes(prop)) {
            continue;
          }
          const hooksProp = prop;
          const hooksFunc = pack.hooks[hooksProp];
          const prevHook = hooks[hooksProp];
          if (_Hooks.passThroughHooks.has(prop)) {
            hooks[hooksProp] = (arg) => {
              if (this.defaults.async) {
                return Promise.resolve(hooksFunc.call(hooks, arg)).then((ret2) => {
                  return prevHook.call(hooks, ret2);
                });
              }
              const ret = hooksFunc.call(hooks, arg);
              return prevHook.call(hooks, ret);
            };
          } else {
            hooks[hooksProp] = (...args2) => {
              let ret = hooksFunc.apply(hooks, args2);
              if (ret === false) {
                ret = prevHook.apply(hooks, args2);
              }
              return ret;
            };
          }
        }
        opts.hooks = hooks;
      }
      if (pack.walkTokens) {
        const walkTokens2 = this.defaults.walkTokens;
        const packWalktokens = pack.walkTokens;
        opts.walkTokens = function(token) {
          let values = [];
          values.push(packWalktokens.call(this, token));
          if (walkTokens2) {
            values = values.concat(walkTokens2.call(this, token));
          }
          return values;
        };
      }
      this.defaults = { ...this.defaults, ...opts };
    });
    return this;
  }
  setOptions(opt) {
    this.defaults = { ...this.defaults, ...opt };
    return this;
  }
  lexer(src, options2) {
    return _Lexer.lex(src, options2 ?? this.defaults);
  }
  parser(tokens, options2) {
    return _Parser.parse(tokens, options2 ?? this.defaults);
  }
  parseMarkdown(blockType) {
    const parse2 = (src, options2) => {
      const origOpt = { ...options2 };
      const opt = { ...this.defaults, ...origOpt };
      const throwError = this.onError(!!opt.silent, !!opt.async);
      if (this.defaults.async === true && origOpt.async === false) {
        return throwError(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
      }
      if (typeof src === "undefined" || src === null) {
        return throwError(new Error("marked(): input parameter is undefined or null"));
      }
      if (typeof src !== "string") {
        return throwError(new Error("marked(): input parameter is of type " + Object.prototype.toString.call(src) + ", string expected"));
      }
      if (opt.hooks) {
        opt.hooks.options = opt;
        opt.hooks.block = blockType;
      }
      const lexer2 = opt.hooks ? opt.hooks.provideLexer() : blockType ? _Lexer.lex : _Lexer.lexInline;
      const parser2 = opt.hooks ? opt.hooks.provideParser() : blockType ? _Parser.parse : _Parser.parseInline;
      if (opt.async) {
        return Promise.resolve(opt.hooks ? opt.hooks.preprocess(src) : src).then((src2) => lexer2(src2, opt)).then((tokens) => opt.hooks ? opt.hooks.processAllTokens(tokens) : tokens).then((tokens) => opt.walkTokens ? Promise.all(this.walkTokens(tokens, opt.walkTokens)).then(() => tokens) : tokens).then((tokens) => parser2(tokens, opt)).then((html2) => opt.hooks ? opt.hooks.postprocess(html2) : html2).catch(throwError);
      }
      try {
        if (opt.hooks) {
          src = opt.hooks.preprocess(src);
        }
        let tokens = lexer2(src, opt);
        if (opt.hooks) {
          tokens = opt.hooks.processAllTokens(tokens);
        }
        if (opt.walkTokens) {
          this.walkTokens(tokens, opt.walkTokens);
        }
        let html2 = parser2(tokens, opt);
        if (opt.hooks) {
          html2 = opt.hooks.postprocess(html2);
        }
        return html2;
      } catch (e) {
        return throwError(e);
      }
    };
    return parse2;
  }
  onError(silent, async) {
    return (e) => {
      e.message += "\nPlease report this to https://github.com/markedjs/marked.";
      if (silent) {
        const msg = "<p>An error occurred:</p><pre>" + escape2(e.message + "", true) + "</pre>";
        if (async) {
          return Promise.resolve(msg);
        }
        return msg;
      }
      if (async) {
        return Promise.reject(e);
      }
      throw e;
    };
  }
};
var markedInstance = new Marked();
function marked$1(src, opt) {
  return markedInstance.parse(src, opt);
}
marked$1.options = marked$1.setOptions = function(options2) {
  markedInstance.setOptions(options2);
  marked$1.defaults = markedInstance.defaults;
  changeDefaults(marked$1.defaults);
  return marked$1;
};
marked$1.getDefaults = _getDefaults;
marked$1.defaults = _defaults;
marked$1.use = function(...args) {
  markedInstance.use(...args);
  marked$1.defaults = markedInstance.defaults;
  changeDefaults(marked$1.defaults);
  return marked$1;
};
marked$1.walkTokens = function(tokens, callback) {
  return markedInstance.walkTokens(tokens, callback);
};
marked$1.parseInline = markedInstance.parseInline;
marked$1.Parser = _Parser;
marked$1.parser = _Parser.parse;
marked$1.Renderer = _Renderer;
marked$1.TextRenderer = _TextRenderer;
marked$1.Lexer = _Lexer;
marked$1.lexer = _Lexer.lex;
marked$1.Tokenizer = _Tokenizer;
marked$1.Hooks = _Hooks;
marked$1.parse = marked$1;
marked$1.options;
marked$1.setOptions;
marked$1.use;
marked$1.walkTokens;
marked$1.parseInline;
_Parser.parse;
_Lexer.lex;
const escape$1 = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const KEYWORDS = new Set(
  "const let var function return if else for while do switch case break continue new class extends implements interface type enum import export from default as async await yield try catch finally throw typeof instanceof in of keyof readonly declare namespace abstract public private protected static get set satisfies infer is delete void this super null undefined true false".split(" ")
);
const PRIMITIVES = new Set("string number boolean bigint symbol object never unknown any".split(" "));
const CODE_LANGS = /* @__PURE__ */ new Set(["", "js", "jsx", "ts", "tsx", "javascript", "typescript", "mjs", "cjs"]);
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\[\s\S]|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\b\d[\d_]*(?:\.\d+)?n?\b)|([A-Za-z_$][\w$]*)|(=>|[=<>!+\-*/%&|^~?:]+)|([{}()[\];,.])/g;
function highlight(code, lang = "") {
  var _a2;
  if (!CODE_LANGS.has(lang.toLowerCase())) return escape$1(code);
  let out = "";
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index;
    out += escape$1(code.slice(last, at));
    last = at + m[0].length;
    const [text, comment, string, number, word, operator] = m;
    const wrap = (kind) => `<span class="tk-${kind}">${escape$1(text)}</span>`;
    if (comment) out += wrap("c");
    else if (string) out += wrap("s");
    else if (number) out += wrap("n");
    else if (word) {
      const next = (_a2 = code.slice(last).match(/^\s*(.)/)) == null ? void 0 : _a2[1];
      if (KEYWORDS.has(word)) out += wrap("k");
      else if (PRIMITIVES.has(word) || /^[A-Z]/.test(word)) out += wrap("t");
      else if (next === "(") out += wrap("f");
      else if (code[at - 1] === ".") out += wrap("p");
      else out += escape$1(text);
    } else if (operator) out += wrap("o");
    else out += wrap("u");
  }
  return out + escape$1(code.slice(last));
}
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const safeUrl = (href) => /^(?:https?:|mailto:|#|\/|\.{0,2}\/)/i.test(href.trim()) || !/^[a-z][a-z0-9+.-]*:/i.test(href.trim()) ? href.trim() : void 0;
const marked = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // 카드 안의 HTML은 실행하지 않고 글자로 보여 줍니다. 줄바꿈 태그만 살립니다.
    html: ({ text }) => /^<br\s*\/?>$/i.test(text.trim()) ? "<br>" : escape(text),
    link({ href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      const url = safeUrl(href);
      if (!url) return label;
      return `<a href="${escape(url)}"${title ? ` title="${escape(title)}"` : ""} target="_blank" rel="noopener noreferrer">${label}</a>`;
    },
    image({ href, text }) {
      const url = safeUrl(href);
      if (!url || !/^https?:/i.test(url)) return escape(text);
      return `<img src="${escape(url)}" alt="${escape(text)}" loading="lazy" draggable="false">`;
    },
    code: ({ text, lang }) => `<pre><code class="atlas-hl">${highlight(text, lang ?? "")}</code></pre>`,
    checkbox: ({ checked }) => `<span class="atlas-check" data-checked="${checked ? "true" : "false"}"></span>`
  }
});
const extras = (src) => src.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => `<span class="atlas-wikilink">${escape(alias ?? target)}</span>`);
const cache = /* @__PURE__ */ new Map();
function renderMarkdown(src) {
  const hit = cache.get(src);
  if (hit !== void 0) return hit;
  let html2 = marked.parse(src, { async: false });
  html2 = extras(html2).replace(/==([^=\n]+)==/g, "<mark>$1</mark>");
  if (cache.size > 2e3) cache.delete(cache.keys().next().value);
  cache.set(src, html2);
  return html2;
}
const AssetsContext = createContext({});
const IMAGE = /\.(?:png|jpe?g|gif|webp|avif|svg|bmp)$/i;
const isImagePath = (p) => IMAGE.test(p.split(/[?#]/)[0]) || /^data:image\//.test(p);
function useAsset(kind, path) {
  const assets = useContext(AssetsContext);
  const [value, setValue] = useState({ path, done: false });
  useEffect(() => {
    let live = true;
    const fn = kind === "url" ? assets.url : assets.text;
    if (!fn) {
      setValue({ path, done: true });
      return;
    }
    setValue({ path, done: false });
    fn(path).then((v) => live && setValue({ path, v, done: true })).catch(() => live && setValue({ path, done: true }));
    return () => {
      live = false;
    };
  }, [assets, kind, path]);
  return value.path === path ? value : { path, done: false };
}
const style = (n) => ({
  left: n.x,
  top: n.y,
  width: n.width,
  height: n.height,
  "--atlas-card": cssColor(n.color)
});
function Markdown({ text }) {
  const html2 = useMemo(() => renderMarkdown(text), [text]);
  return /* @__PURE__ */ jsx("div", { className: "atlas-md", dangerouslySetInnerHTML: { __html: html2 } });
}
function hostOf(url) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}
function LinkBody({ node }) {
  if (isImagePath(node.url)) return /* @__PURE__ */ jsx("img", { className: "atlas-image", src: node.url, alt: "", draggable: false, loading: "lazy" });
  const safe = /^https?:\/\//i.test(node.url);
  return /* @__PURE__ */ jsxs("div", { className: "atlas-link", children: [
    /* @__PURE__ */ jsx("div", { className: "atlas-link-host", children: hostOf(node.url) }),
    /* @__PURE__ */ jsx("div", { className: "atlas-link-url", children: node.url }),
    safe && /* @__PURE__ */ jsx("a", { className: "atlas-link-open", href: node.url, target: "_blank", rel: "noopener noreferrer", onPointerDown: (e) => e.stopPropagation(), children: "열기 ↗" })
  ] });
}
function FileImage({ node }) {
  const { v, done } = useAsset("url", node.file);
  if (!done) return /* @__PURE__ */ jsx("div", { className: "atlas-file-wait" });
  if (!v) return /* @__PURE__ */ jsx(Missing, { node });
  return /* @__PURE__ */ jsx("img", { className: "atlas-image", src: v, alt: "", draggable: false });
}
function FileNote({ node }) {
  var _a2;
  const { v, done } = useAsset("text", node.file);
  if (!done) return /* @__PURE__ */ jsx("div", { className: "atlas-file-wait" });
  if (v === void 0) return /* @__PURE__ */ jsx(Missing, { node });
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("div", { className: "atlas-file-name", children: (_a2 = node.file.split("/").pop()) == null ? void 0 : _a2.replace(/\.md$/i, "") }),
    /* @__PURE__ */ jsx(Markdown, { text: v.replace(/^---\n[\s\S]*?\n---\n/, "") })
  ] });
}
function Missing({ node }) {
  return /* @__PURE__ */ jsxs("div", { className: "atlas-file", children: [
    /* @__PURE__ */ jsx("div", { className: "atlas-file-name", children: node.file.split("/").pop() }),
    /* @__PURE__ */ jsx("div", { className: "atlas-file-path", children: node.file })
  ] });
}
function FileBody({ node }) {
  if (isImagePath(node.file)) return /* @__PURE__ */ jsx(FileImage, { node });
  if (/\.md$/i.test(node.file)) return /* @__PURE__ */ jsx(FileNote, { node });
  return /* @__PURE__ */ jsx(Missing, { node });
}
const NodeCard = memo(function NodeCard2({ node, state, editor, inset }) {
  const media = node.type === "link" && isImagePath(node.url) || node.type === "file" && isImagePath(node.file);
  return /* @__PURE__ */ jsx(
    "div",
    {
      className: "atlas-node atlas-node--" + node.type,
      "data-id": node.id,
      "data-color": node.color ? "" : void 0,
      "data-media": media || void 0,
      "data-selected": (state == null ? void 0 : state.selected) || void 0,
      "data-hovered": (state == null ? void 0 : state.hovered) || void 0,
      "data-target": (state == null ? void 0 : state.target) || void 0,
      "data-dim": (state == null ? void 0 : state.dim) || void 0,
      "data-editing": editor ? "" : void 0,
      "data-tiny": node.height < 48 || node.width < 105 || void 0,
      style: style(node),
      children: node.type === "group" ? /* @__PURE__ */ jsx(Fragment, { children: /* @__PURE__ */ jsx("div", { className: "atlas-group-label", children: editor ?? (node.label || " ") }) }) : /* @__PURE__ */ jsx("div", { className: "atlas-body", "data-scroll": (state == null ? void 0 : state.selected) || void 0, style: inset ? { paddingBottom: inset } : void 0, children: editor ?? (node.type === "text" ? /* @__PURE__ */ jsx(Markdown, { text: node.text }) : node.type === "link" ? /* @__PURE__ */ jsx(LinkBody, { node }) : /* @__PURE__ */ jsx(FileBody, { node })) })
    }
  );
});
const INWARD = { top: { x: 0, y: 1 }, bottom: { x: 0, y: -1 }, left: { x: 1, y: 0 }, right: { x: -1, y: 0 } };
function arrowHead(tip, side, size = 12) {
  const d = INWARD[side];
  const bx = tip.x - d.x * size, by = tip.y - d.y * size;
  const px = -d.y * size * 0.5, py = d.x * size * 0.5;
  return `M${tip.x},${tip.y}L${bx + px},${by + py}L${bx - px},${by - py}Z`;
}
function useRoutes(nodes, edges) {
  return useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const out = /* @__PURE__ */ new Map();
    for (const e of edges) {
      const a = byId.get(e.fromNode), b = byId.get(e.toNode);
      if (a && b) out.set(e.id, routeEdge(a, b, e, nodes));
    }
    return out;
  }, [nodes, edges]);
}
const EdgeShape = memo(function EdgeShape2({ edge, path, selected, dim }) {
  const color2 = cssColor(edge.color);
  const toArrow = (edge.toEnd ?? "arrow") === "arrow";
  const fromArrow = edge.fromEnd === "arrow";
  return /* @__PURE__ */ jsxs("g", { className: "atlas-edge", "data-edge": edge.id, "data-selected": selected || void 0, "data-dim": dim || void 0, style: { "--atlas-edge": color2 }, children: [
    /* @__PURE__ */ jsx("path", { className: "atlas-edge-hit", d: path.d }),
    /* @__PURE__ */ jsx("path", { className: "atlas-edge-line", d: path.d }),
    toArrow && /* @__PURE__ */ jsx("path", { className: "atlas-edge-arrow", d: arrowHead(path.to, path.toSide) }),
    fromArrow && /* @__PURE__ */ jsx("path", { className: "atlas-edge-arrow", d: arrowHead(path.from, path.fromSide) })
  ] });
});
function useFitText(layers, nodes, editing) {
  const on = !!layers;
  useLayoutEffect(() => {
    var _a2;
    if (!layers) return;
    const roots = layers.map((r) => r.current).filter((r) => !!r);
    const fit = () => {
      const items = roots.flatMap((root) => Array.from(root.querySelectorAll(".atlas-node--text:not([data-editing]) > .atlas-body > .atlas-md")));
      const rows = items.map((el) => {
        const body = el.parentElement;
        const cs = getComputedStyle(body);
        return { el, height: body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), lo: 4, hi: 19 };
      });
      for (let i = 0; i < 4; i++) {
        for (const r of rows) r.el.style.fontSize = Math.floor((r.lo + r.hi) / 2) + "px";
        for (const r of rows) {
          const mid = Math.floor((r.lo + r.hi) / 2);
          if (r.el.offsetHeight > r.height || r.el.scrollWidth > r.el.clientWidth + 1) r.hi = mid;
          else r.lo = mid;
        }
      }
      for (const r of rows) r.el.style.fontSize = r.lo + "px";
    };
    fit();
    let live = true;
    (_a2 = document.fonts) == null ? void 0 : _a2.ready.then(() => live && fit());
    return () => {
      live = false;
      for (const root of roots) for (const el of root.querySelectorAll(".atlas-md")) el.style.fontSize = "";
    };
  }, [on, nodes, editing]);
}
const Scene = memo(function Scene2(props) {
  const { nodes, edges, selectedNodes, selectedEdges, hovered, target, spotlight, editingId, renderEditor, editingEdgeId, renderEdgeEditor } = props;
  const routes = useRoutes(nodes, edges);
  const near = useMemo(() => {
    if (!spotlight) return void 0;
    const ids = /* @__PURE__ */ new Set([spotlight]);
    for (const e of edges) {
      if (e.fromNode === spotlight) ids.add(e.toNode);
      if (e.toNode === spotlight) ids.add(e.fromNode);
    }
    const spot = nodes.find((n) => n.id === spotlight);
    if (spot) {
      for (const n of nodes) if (n !== spot && contains(spot, n)) ids.add(n.id);
    }
    return ids;
  }, [spotlight, edges, nodes]);
  const { back, front } = useMemo(() => stackNodes(nodes), [nodes]);
  const insets = useMemo(() => props.fitText ? diagramInsets(nodes) : void 0, [nodes, props.fitText]);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  useFitText(props.fitText ? [backRef, frontRef] : void 0, nodes, editingId);
  const card = (n) => {
    const editing = n.id === editingId && renderEditor;
    return /* @__PURE__ */ jsx(
      NodeCard,
      {
        node: n,
        inset: insets == null ? void 0 : insets.get(n.id),
        editor: editing ? renderEditor(n) : void 0,
        state: {
          selected: (selectedNodes == null ? void 0 : selectedNodes.has(n.id)) || spotlight === n.id,
          hovered: hovered === n.id,
          target: target === n.id,
          dim: near ? !near.has(n.id) && n.type !== "group" : void 0
        }
      },
      n.id
    );
  };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("div", { ref: backRef, className: "atlas-layer atlas-layer--groups", children: back.map(card) }),
    /* @__PURE__ */ jsxs("svg", { className: "atlas-layer atlas-edges", "aria-hidden": "true", children: [
      edges.map((e) => {
        const path = routes.get(e.id);
        if (!path) return null;
        const lit = !!spotlight && (e.fromNode === spotlight || e.toNode === spotlight);
        const dim = near ? !lit : void 0;
        return /* @__PURE__ */ jsx(EdgeShape, { edge: e, path, selected: (selectedEdges == null ? void 0 : selectedEdges.has(e.id)) || lit, dim }, e.id);
      }),
      props.svgOverlay
    ] }),
    /* @__PURE__ */ jsx("div", { ref: frontRef, className: "atlas-layer atlas-layer--cards", children: front.map(card) }),
    /* @__PURE__ */ jsx("div", { className: "atlas-layer atlas-layer--labels", children: edges.map((e) => {
      const path = routes.get(e.id);
      if (!path) return null;
      const editing = e.id === editingEdgeId && renderEdgeEditor;
      if (!e.label && !editing) return null;
      return /* @__PURE__ */ jsx(
        "div",
        {
          className: "atlas-edge-label",
          "data-edge-label": e.id,
          "data-selected": (selectedEdges == null ? void 0 : selectedEdges.has(e.id)) || void 0,
          style: { left: path.mid.x, top: path.mid.y, "--atlas-edge": cssColor(e.color) },
          children: editing ? renderEdgeEditor(e) : e.label
        },
        e.id
      );
    }) }),
    props.children
  ] });
});
function useWheel(ref, handler, wheelZoom = false) {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const local = (e) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onWheel = (e) => {
      var _a2, _b;
      const target = e.target;
      if ((_a2 = target == null ? void 0 : target.closest) == null ? void 0 : _a2.call(target, "[data-ui]")) return;
      const scroller = (_b = target == null ? void 0 : target.closest) == null ? void 0 : _b.call(target, "[data-scroll]");
      if (scroller && !e.ctrlKey && scroller.scrollHeight > scroller.clientHeight + 1) {
        const atTop = scroller.scrollTop <= 0 && e.deltaY < 0;
        const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 && e.deltaY > 0;
        if (!atTop && !atEnd) return;
      }
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const dx = e.deltaX * unit, dy = e.deltaY * unit;
      if (e.ctrlKey || e.metaKey || wheelZoom && !e.shiftKey) {
        const factor = Math.exp(-Math.max(-60, Math.min(60, dy)) * (e.ctrlKey ? 0.01 : 25e-4));
        latest.current({ kind: "zoom", factor, at: local(e) });
      } else if (e.shiftKey && !dx) latest.current({ kind: "pan", dx: -dy, dy: 0 });
      else latest.current({ kind: "pan", dx: -dx, dy: -dy });
    };
    const touches = /* @__PURE__ */ new Set();
    const onDown = (e) => e.pointerType === "touch" && touches.add(e.pointerId);
    const onUp = (e) => touches.delete(e.pointerId);
    let lastScale = 1;
    const onGestureStart = (e) => {
      e.preventDefault();
      lastScale = 1;
    };
    const onGestureChange = (e) => {
      e.preventDefault();
      if (touches.size) return;
      const g = e;
      latest.current({ kind: "zoom", factor: g.scale / lastScale, at: local(g) });
      lastScale = g.scale;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("gesturestart", onGestureStart);
    el.addEventListener("gesturechange", onGestureChange);
    el.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onUp, true);
    return () => {
      el.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("gesturestart", onGestureStart);
      el.removeEventListener("gesturechange", onGestureChange);
    };
  }, [ref, wheelZoom]);
}
class Pinch {
  constructor() {
    __publicField(this, "pointers", /* @__PURE__ */ new Map());
    __publicField(this, "last");
  }
  down(id, p) {
    this.pointers.set(id, p);
    this.last = this.measure();
  }
  up(id) {
    this.pointers.delete(id);
    this.last = this.measure();
  }
  get active() {
    return this.pointers.size >= 2;
  }
  /** 핀치 중이면 확대 비율과 중심 이동량을 돌려줍니다. */
  move(id, p) {
    if (!this.pointers.has(id)) return;
    this.pointers.set(id, p);
    if (!this.active) return;
    const now = this.measure();
    const prev = this.last ?? now;
    this.last = now;
    return { factor: prev.dist ? now.dist / prev.dist : 1, center: now.center, dx: now.center.x - prev.center.x, dy: now.center.y - prev.center.y };
  }
  measure() {
    const [a, b] = [...this.pointers.values()];
    if (!a || !b) return;
    return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  }
}
function useSize(ref, onSize) {
  const latest = useRef(onSize);
  latest.current = onSize;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      latest.current({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
}
function gridBackground(cam) {
  let step = 20 * cam.k;
  while (step < 14) step *= 5;
  return { backgroundSize: `${step}px ${step}px`, backgroundPosition: `${cam.x}px ${cam.y}px` };
}
const UI = "a,button,input,textarea,select,[data-ui]";
const CanvasView = forwardRef(function CanvasView2(props, ref) {
  const {
    canvas,
    assets,
    className,
    style: style2,
    label,
    maxFitZoom = 1,
    minZoom,
    maxZoom = MAX_ZOOM,
    wheelZoom,
    controls = true,
    spotlight = true,
    focus,
    onFocusChange,
    onNodeClick,
    onBackgroundClick,
    onCameraChange,
    initialCamera,
    fitText,
    onKeyDown,
    theme,
    children
  } = props;
  const data = useMemo(() => typeof canvas === "string" ? parseCanvas(canvas).canvas : canvas, [canvas]);
  const root = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const sizeRef = useRef(size);
  const [cam, setCamState] = useState({ x: 0, y: 0, k: 1 });
  const camRef = useRef(cam);
  camRef.current = cam;
  const [ownFocus, setOwnFocus] = useState();
  const focused = focus === void 0 ? ownFocus : focus ?? void 0;
  const setFocus = (id) => {
    if (focus === void 0) setOwnFocus(id);
    onFocusChange == null ? void 0 : onFocusChange(id);
  };
  const ready = useRef(false);
  const bounds = useMemo(() => boundsOf(data.nodes), [data.nodes]);
  const pad = (view) => Math.min(48, view.width / 12);
  const limits = useRef({ min: MIN_ZOOM, max: maxZoom });
  limits.current = {
    min: minZoom === "fit" ? bounds && size.width ? Math.min(fitBox(bounds, size, pad(size), maxFitZoom).k * 0.8, 1) : MIN_ZOOM : minZoom ?? MIN_ZOOM,
    max: maxZoom
  };
  const setCam = useCallback((next) => {
    setCamState((c) => {
      const n = typeof next === "function" ? next(c) : next;
      const k = clamp(n.k, limits.current.min, limits.current.max);
      if (k === n.k) return n;
      const v = sizeRef.current;
      const cx = (v.width / 2 - n.x) / n.k, cy = (v.height / 2 - n.y) / n.k;
      return { k, x: v.width / 2 - cx * k, y: v.height / 2 - cy * k };
    });
  }, []);
  const zoom = (c, factor, at) => zoomAt(c, factor, at, limits.current.min, limits.current.max);
  const fit = useCallback(
    (view = sizeRef.current) => {
      if (!bounds || !view.width) return;
      setCamState(fitBox(bounds, view, pad(view), maxFitZoom));
    },
    [bounds, maxFitZoom]
  );
  const start = (view) => {
    const c = initialCamera == null ? void 0 : initialCamera(view, data);
    if (c) setCamState(c);
    else fit(view);
  };
  useSize(root, (s) => {
    const old = sizeRef.current;
    sizeRef.current = s;
    setSize(s);
    if (!s.width) return;
    if (!ready.current) {
      ready.current = true;
      start(s);
      return;
    }
    if (old.width) setCamState((c) => ({ ...c, x: c.x + (s.width - old.width) / 2, y: c.y + (s.height - old.height) / 2 }));
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (sizeRef.current.width) start(sizeRef.current);
  }, [data]);
  const notify = useRef(onCameraChange);
  notify.current = onCameraChange;
  useEffect(() => {
    var _a2;
    if (size.width) (_a2 = notify.current) == null ? void 0 : _a2.call(notify, cam, size);
  }, [cam, size]);
  useWheel(root, (w) => setCam((c) => w.kind === "zoom" ? zoom(c, w.factor, w.at) : { ...c, x: c.x + w.dx, y: c.y + w.dy }), wheelZoom);
  const pinch = useRef(new Pinch());
  const drag = useRef(null);
  const local = (e) => {
    const r = root.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function focusCamera(node) {
    const v = sizeRef.current;
    const k = Math.min(2, Math.max(0.6, Math.min((v.width - 48) / node.width, (v.height - 48) / node.height) * 0.9));
    return { k, x: v.width / 2 - (node.x + node.width / 2) * k, y: v.height / 2 - (node.y + node.height / 2) * k };
  }
  const nodeAt = (e) => {
    var _a2;
    const el = document.elementFromPoint(e.clientX, e.clientY) ?? e.target;
    const id = (_a2 = el.closest("[data-id]")) == null ? void 0 : _a2.dataset.id;
    return data.nodes.find((n) => n.id === id);
  };
  useImperativeHandle(ref, () => ({
    camera: () => camRef.current,
    view: () => sizeRef.current,
    setCamera: setCam,
    fit: () => fit(),
    frame(box, options) {
      const v = sizeRef.current;
      if (v.width) setCam(fitBox(box, v, (options == null ? void 0 : options.padding) ?? pad(v), (options == null ? void 0 : options.maxZoom) ?? maxZoom));
    },
    focusNode(id) {
      const node = data.nodes.find((n) => n.id === id);
      if (node) setCam(focusCamera(node));
    },
    zoomBy(factor, at) {
      const v = sizeRef.current;
      setCam((c) => zoom(c, factor, at ?? { x: v.width / 2, y: v.height / 2 }));
    },
    element: () => root.current
  }));
  const center2 = () => ({ x: size.width / 2, y: size.height / 2 });
  return /* @__PURE__ */ jsx(AssetsContext.Provider, { value: assets ?? {}, children: /* @__PURE__ */ jsxs(
    "div",
    {
      ref: root,
      className: "atlas-root atlas-viewport atlas-viewer" + (fitText ? " atlas-fit" : "") + (className ? " " + className : ""),
      "data-theme": theme,
      style: { ...gridBackground(cam), ...style2 },
      tabIndex: 0,
      role: "application",
      "aria-label": label,
      onPointerDown: (e) => {
        if (e.target.closest(UI)) return;
        root.current.setPointerCapture(e.pointerId);
        const p = local(e);
        pinch.current.down(e.pointerId, p);
        drag.current = pinch.current.active ? null : { id: e.pointerId, start: p, last: p, moved: false };
      },
      onPointerMove: (e) => {
        const p = local(e);
        const g = pinch.current.move(e.pointerId, p);
        if (g) {
          setCam((c) => {
            const z = zoom(c, g.factor, g.center);
            return { ...z, x: z.x + g.dx, y: z.y + g.dy };
          });
          return;
        }
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        if (!d.moved && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 4) return;
        d.moved = true;
        setCam((c) => ({ ...c, x: c.x + p.x - d.last.x, y: c.y + p.y - d.last.y }));
        d.last = p;
      },
      onPointerUp: (e) => {
        const d = drag.current;
        pinch.current.up(e.pointerId);
        drag.current = null;
        if (d && !d.moved && d.id === e.pointerId) {
          const node = nodeAt(e);
          if (node && node.type !== "group") {
            if (spotlight) setFocus(focused === node.id ? void 0 : node.id);
            onNodeClick == null ? void 0 : onNodeClick(node);
          } else {
            setFocus(void 0);
            onBackgroundClick == null ? void 0 : onBackgroundClick();
          }
        }
      },
      onPointerCancel: (e) => {
        pinch.current.up(e.pointerId);
        drag.current = null;
      },
      onDoubleClick: (e) => {
        if (e.target.closest(UI)) return;
        const node = nodeAt(e);
        if (node) setCam(focusCamera(node));
        else setCam((c) => zoom(c, 1.6, local(e)));
      },
      onKeyDown: (e) => {
        onKeyDown == null ? void 0 : onKeyDown(e);
        if (e.defaultPrevented || e.target !== e.currentTarget) return;
        const step = 80;
        if (e.key === "ArrowLeft") setCam((c) => ({ ...c, x: c.x + step }));
        else if (e.key === "ArrowRight") setCam((c) => ({ ...c, x: c.x - step }));
        else if (e.key === "ArrowUp") setCam((c) => ({ ...c, y: c.y + step }));
        else if (e.key === "ArrowDown") setCam((c) => ({ ...c, y: c.y - step }));
        else if (e.key === "+" || e.key === "=") setCam((c) => zoom(c, 1.25, center2()));
        else if (e.key === "-") setCam((c) => zoom(c, 0.8, center2()));
        else if (e.key === "0") fit();
        else if (e.key === "Escape") setFocus(void 0);
        else return;
        e.preventDefault();
      },
      children: [
        /* @__PURE__ */ jsx(
          "div",
          {
            className: "atlas-world",
            style: { transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`, "--atlas-k": cam.k, visibility: size.width ? void 0 : "hidden" },
            children: /* @__PURE__ */ jsx(Scene, { nodes: data.nodes, edges: data.edges, spotlight: focused, fitText })
          }
        ),
        controls && /* @__PURE__ */ jsxs("div", { className: "atlas-view-controls", "data-ui": true, onPointerDown: (e) => e.stopPropagation(), children: [
          /* @__PURE__ */ jsx("button", { type: "button", "aria-label": "축소", onClick: () => setCam((c) => zoom(c, 0.8, center2())), children: "−" }),
          /* @__PURE__ */ jsxs("button", { type: "button", "aria-label": "전체 보기", onClick: () => fit(), children: [
            Math.round(cam.k * 100),
            "%"
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", "aria-label": "확대", onClick: () => setCam((c) => zoom(c, 1.25, center2())), children: "+" })
        ] }),
        children
      ]
    }
  ) });
});
export {
  useRoutes as $,
  AssetsContext as A,
  looseCurve as B,
  COLOR_NAMES as C,
  moveSet as D,
  nearestSide as E,
  newId as F,
  GRID as G,
  nodeText as H,
  nodeTitle as I,
  overlaps as J,
  parseCanvas as K,
  pointIn as L,
  MAGNET as M,
  NodeCard as N,
  OPPOSITE as O,
  PRESET_COLORS as P,
  pointOnPath as Q,
  renderMarkdown as R,
  SIDES as S,
  routeEdge as T,
  serializeCanvas as U,
  snapMove as V,
  snapResize as W,
  snapToGrid as X,
  stackNodes as Y,
  toScreen as Z,
  toWorld as _,
  CanvasError as a,
  useSize as a0,
  useWheel as a1,
  visibleBox as a2,
  zoomAt as a3,
  CanvasView as b,
  MAX_ZOOM as c,
  MIN_SIZE as d,
  MIN_ZOOM as e,
  Pinch as f,
  Scene as g,
  align as h,
  anchor as i,
  arrange as j,
  arrowHead as k,
  bestSides as l,
  boundsOf as m,
  center as n,
  childrenOf as o,
  clamp as p,
  contains as q,
  cssColor as r,
  diagramInsets as s,
  distribute as t,
  emptyCanvas as u,
  fitBox as v,
  gridBackground as w,
  groupBox as x,
  highlight as y,
  isImagePath as z
};
