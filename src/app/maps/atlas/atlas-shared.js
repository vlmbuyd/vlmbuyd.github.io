var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var _a;
import { jsxs, jsx, Fragment } from "react/jsx-runtime";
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
const validInk = (v) => isRecord(v) && Array.isArray(v.points) && v.points.every((n2) => Number.isFinite(n2)) && num(v.w, 0) > 0 && num(v.h, 0) > 0 && num(v.size, 0) > 0;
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
  if (node.styleAttributes !== void 0 && !isRecord(node.styleAttributes)) delete node.styleAttributes;
  if (node.type === "text" && node.ink !== void 0 && !validInk(node.ink)) delete node.ink;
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
  if (edge.styleAttributes !== void 0 && !isRecord(edge.styleAttributes)) delete edge.styleAttributes;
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
  const round = (n2) => ({
    ...n2,
    x: Math.round(n2.x ?? 0),
    y: Math.round(n2.y ?? 0),
    width: Math.round(n2.width ?? 0),
    height: Math.round(n2.height ?? 0)
  });
  const { nodes, edges, ...rest } = canvas;
  return JSON.stringify({ nodes: nodes.map(round), edges, ...rest }, null, "	") + "\n";
}
function nodeTitle(node) {
  switch (node.type) {
    case "text":
      if (node.ink) return "펜 그림";
      return node.text.split("\n").map((l) => l.replace(/^#+\s*|[*_`>]/g, "").trim()).find(Boolean) ?? "빈 카드";
    case "group":
      return node.label || "섹션";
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
const isPlain = (n2) => {
  var _a2;
  return n2.type === "text" && !n2.ink && ((_a2 = n2.styleAttributes) == null ? void 0 : _a2.border) === "invisible";
};
const isInk = (n2) => n2.type === "text" && !!n2.ink;
const FONTS = [
  { id: "hand", name: "손글씨", size: 30 },
  { id: "sign", name: "또박체", size: 26 },
  { id: void 0, name: "고딕", size: 20 },
  { id: "serif", name: "바탕", size: 21 },
  { id: "mono", name: "코드", size: 18 }
];
const fontSizeOf = (n2) => {
  var _a2, _b, _c, _d;
  const own = (_a2 = n2.styleAttributes) == null ? void 0 : _a2.fontSize;
  if (typeof own === "number" && Number.isFinite(own)) return Math.max(6, Math.min(400, own));
  if (isPlain(n2)) return ((_b = FONTS.find((f) => {
    var _a3;
    return f.id === ((_a3 = n2.styleAttributes) == null ? void 0 : _a3.font);
  })) == null ? void 0 : _b.size) ?? 20;
  return ((_c = n2.styleAttributes) == null ? void 0 : _c.font) === "hand" ? 23 : ((_d = n2.styleAttributes) == null ? void 0 : _d.font) === "sign" ? 19 : 16;
};
function merge(old, patch) {
  const next = Object.fromEntries(Object.entries({ ...old, ...patch }).filter(([, v]) => v !== void 0 && v !== false));
  return Object.keys(next).length ? next : void 0;
}
function styleNode(n2, patch) {
  const { styleAttributes, ...rest } = n2;
  const next = merge(styleAttributes, patch);
  return next ? { ...rest, styleAttributes: next } : rest;
}
function styleEdge(e, patch) {
  const { styleAttributes, ...rest } = e;
  const next = merge(styleAttributes, patch);
  return next ? { ...rest, styleAttributes: next } : rest;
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
    toSide,
    fromDir: inward(fromSide),
    toDir: inward(toSide)
  };
}
const inward = (side) => ({ x: -DIRECTIONS[side][0], y: -DIRECTIONS[side][1] });
function straight(a, b, fromSide, toSide) {
  const s = anchor(a, fromSide), e = anchor(b, toSide);
  const len = Math.hypot(e.x - s.x, e.y - s.y) || 1;
  const dir = { x: (e.x - s.x) / len, y: (e.y - s.y) / len };
  return { d: `M${s.x},${s.y} L${e.x},${e.y}`, mid: half(s, e), from: { x: s.x, y: s.y }, to: { x: e.x, y: e.y }, fromSide, toSide, fromDir: { x: -dir.x, y: -dir.y }, toDir: dir };
}
const STUB = 28;
const CORNER = 14;
function tidy(points) {
  const out = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.x - p.x) < 0.5 && Math.abs(last.y - p.y) < 0.5) continue;
    const prev = out[out.length - 2];
    if (prev && last && (Math.abs(prev.x - last.x) < 0.5 && Math.abs(last.x - p.x) < 0.5 || Math.abs(prev.y - last.y) < 0.5 && Math.abs(last.y - p.y) < 0.5)) out.pop();
    out.push(p);
  }
  return out;
}
function roundedPath(points, radius = CORNER) {
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], p = points[i], b = points[i + 1];
    const la = Math.hypot(p.x - a.x, p.y - a.y), lb = Math.hypot(b.x - p.x, b.y - p.y);
    const r = Math.min(radius, la / 2, lb / 2);
    if (r < 0.5) {
      d += ` L${p.x},${p.y}`;
      continue;
    }
    d += ` L${p.x + (a.x - p.x) / la * r},${p.y + (a.y - p.y) / la * r} Q${p.x},${p.y} ${p.x + (b.x - p.x) / lb * r},${p.y + (b.y - p.y) / lb * r}`;
  }
  const end = points[points.length - 1];
  return d + ` L${end.x},${end.y}`;
}
function halfway(points) {
  const lens = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
  let left = lens.reduce((s, l) => s + l, 0) / 2;
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i]) {
      const t = lens[i] ? left / lens[i] : 0;
      return { x: points[i].x + (points[i + 1].x - points[i].x) * t, y: points[i].y + (points[i + 1].y - points[i].y) * t };
    }
    left -= lens[i];
  }
  return points[0];
}
function elbow(a, b, fromSide, toSide, obstacles) {
  const s = anchor(a, fromSide), e = anchor(b, toSide);
  const facing = OPPOSITE[fromSide] === toSide;
  const room = facing ? (e.x - s.x) * s.dx + (e.y - s.y) * s.dy : Infinity;
  const stub = room > 0 ? Math.min(STUB, room / 2) : STUB;
  const p = { x: s.x + s.dx * stub, y: s.y + s.dy * stub }, q = { x: e.x + e.dx * stub, y: e.y + e.dy * stub };
  const xs = [(p.x + q.x) / 2, Math.min(a.x, b.x) - STUB, Math.max(a.x + a.width, b.x + b.width) + STUB];
  const ys = [(p.y + q.y) / 2, Math.min(a.y, b.y) - STUB, Math.max(a.y + a.height, b.y + b.height) + STUB];
  const routes = [
    ...xs.map((x) => [
      { x, y: p.y },
      { x, y: q.y }
    ]),
    ...ys.map((y) => [
      { x: p.x, y },
      { x: q.x, y }
    ]),
    [{ x: p.x, y: q.y }],
    [{ x: q.x, y: p.y }]
  ];
  let best = [];
  let low = Infinity;
  for (const middle of routes) {
    const points = tidy([{ x: s.x, y: s.y }, p, ...middle, q, { x: e.x, y: e.y }]);
    let cost = points.length * 30;
    for (let i = 1; i < points.length; i++) {
      const u = points[i - 1], v = points[i];
      cost += Math.abs(u.x - v.x) + Math.abs(u.y - v.y);
      const seg = { x: Math.min(u.x, v.x), y: Math.min(u.y, v.y), width: Math.abs(u.x - v.x) || 0.1, height: Math.abs(u.y - v.y) || 0.1 };
      for (const box of obstacles) if (overlaps(seg, box)) cost += 2e3;
      for (const box of [a, b]) if (overlaps(seg, { x: box.x + 1, y: box.y + 1, width: box.width - 2, height: box.height - 2 })) cost += 4e3;
      const w = points[i + 1];
      if (w && (v.x - u.x) * (w.x - v.x) + (v.y - u.y) * (w.y - v.y) < 0) cost += 3e3;
    }
    if (cost < low) {
      low = cost;
      best = points;
    }
  }
  return { d: roundedPath(best), mid: halfway(best), from: best[0], to: best[best.length - 1], fromSide, toSide, fromDir: inward(fromSide), toDir: inward(toSide), cost: low };
}
function looseCurve(from, fromSide, to, toSide) {
  const s = anchor(from, fromSide);
  const span = Math.hypot(to.x - s.x, to.y - s.y);
  const bend = Math.min(220, span * 0.45);
  const [ex, ey] = toSide ? DIRECTIONS[toSide] : [0, 0];
  return `M${s.x},${s.y} C${s.x + s.dx * bend},${s.y + s.dy * bend} ${to.x + ex * bend},${to.y + ey * bend} ${to.x},${to.y}`;
}
function routeEdge(a, b, edge, nodes) {
  var _a2;
  const [autoFrom, autoTo] = bestSides(a, b);
  const fromSide = edge.fromSide ?? autoFrom;
  const toSide = edge.toSide ?? autoTo;
  const method = (_a2 = edge.styleAttributes) == null ? void 0 : _a2.pathfindingMethod;
  if (method === "direct") return straight(a, b, fromSide, toSide);
  const obstacles = nodes.filter((n2) => n2.type !== "group" && !isInk(n2) && n2.id !== a.id && n2.id !== b.id && !contains(n2, a) && !contains(n2, b));
  if (method === "square") {
    if (edge.fromSide && edge.toSide) return elbow(a, b, fromSide, toSide, obstacles);
    const options = SIDES.flatMap((f) => SIDES.map((t) => [f, t])).filter(([f, t]) => (!edge.fromSide || f === edge.fromSide) && (!edge.toSide || t === edge.toSide));
    return options.map(([f, t]) => elbow(a, b, f, t, obstacles)).reduce((x, y) => y.cost < x.cost ? y : x);
  }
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
      let hits2 = 0;
      for (const node of obstacles) {
        if (!intersects(curve, node, 3)) continue;
        hits2 += 1;
        if (hits2 >= fewest) break;
      }
      if (hits2 === 0) return toPath(curve, from, to);
      if (hits2 < fewest) {
        best = { curve, from, to };
        fewest = hits2;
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
      const clear2 = route(f, t, false);
      if (clear2) return clear2;
    }
  }
  if (best) return toPath(best.curve, best.from, best.to);
  const s = anchor(a, fromSide), e = anchor(b, toSide);
  return toPath([s, s, e, e], fromSide, toSide);
}
const inside = (a, b) => a !== b && b.x >= a.x && b.y >= a.y && b.x + b.width <= a.x + a.width && b.y + b.height <= a.y + a.height;
function stackNodes(nodes) {
  const groups = nodes.filter((n2) => n2.type === "group");
  const depth = /* @__PURE__ */ new Map();
  for (const n2 of nodes) depth.set(n2, nodes.reduce((d, m) => d + (inside(m, n2) ? 1 : 0), 0));
  const backdrop = (n2) => n2.type === "group" || groups.some((g) => inside(n2, g));
  const order = (list2) => list2.map((n2, i) => ({ n: n2, i })).sort((a, b) => depth.get(a.n) - depth.get(b.n) || a.i - b.i).map((x) => x.n);
  return { back: order(nodes.filter(backdrop)), front: order(nodes.filter((n2) => !backdrop(n2))) };
}
function diagramInsets(nodes) {
  const groups = nodes.filter((n2) => n2.type === "group");
  const out = /* @__PURE__ */ new Map();
  for (const n2 of nodes) {
    if (n2.type === "group") continue;
    let inset = 0;
    for (const g of groups) if (g.x >= n2.x && g.x + g.width <= n2.x + n2.width && g.y > n2.y && g.y + g.height <= n2.y + n2.height) inset = Math.max(inset, n2.y + n2.height - g.y);
    if (inset) out.set(n2.id, inset);
  }
  return out;
}
function handSeed(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ h >>> 15, 2246822507);
    h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const at = ([a, p, q, b], t) => {
  const u = 1 - t;
  const f = (k) => u ** 3 * a[k] + 3 * u * u * t * p[k] + 3 * u * t * t * q[k] + t ** 3 * b[k];
  return { x: f("x"), y: f("y") };
};
const slope = ([a, p, q, b], t) => {
  const u = 1 - t;
  const f = (k) => 3 * u * u * (p[k] - a[k]) + 6 * u * t * (q[k] - p[k]) + 3 * t * t * (b[k] - q[k]);
  return { x: f("x"), y: f("y") };
};
const n = (v) => String(Math.round(v * 10) / 10);
function sway(curve, random) {
  const [a, p, q, b] = curve;
  const length = (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(p.x - a.x, p.y - a.y) + Math.hypot(q.x - p.x, q.y - p.y) + Math.hypot(b.x - q.x, b.y - q.y)) / 2;
  const end = ` ${n(b.x)},${n(b.y)}`;
  if (length < 24) return `C${n(p.x)},${n(p.y)} ${n(q.x)},${n(q.y)}${end}`;
  const parts = Math.max(2, Math.min(6, Math.round(length / 80)));
  const amount = Math.min(9, 0.7 + length * 75e-4);
  let side = random() < 0.5 ? 1 : -1;
  const off = Array.from({ length: parts + 1 }, (_, i) => {
    if (i === 0 || i === parts) return 0;
    side = random() < 0.75 ? -side : side;
    return side * amount * (0.35 + 0.65 * random());
  });
  const knots = off.map((v, i) => {
    const point = at(curve, i / parts), go = slope(curve, i / parts);
    const fast = Math.hypot(go.x, go.y) || 1;
    const across = { x: -go.y / fast, y: go.x / fast };
    const turn = (off[Math.min(parts, i + 1)] - off[Math.max(0, i - 1)]) * parts / 2;
    return { x: point.x + across.x * v, y: point.y + across.y * v, go: { x: go.x + across.x * turn, y: go.y + across.y * turn } };
  });
  const k = 1 / (3 * parts);
  let d = "";
  for (let i = 1; i <= parts; i++) {
    const s = knots[i - 1], e = knots[i];
    d += `C${n(s.x + s.go.x * k)},${n(s.y + s.go.y * k)} ${n(e.x - e.go.x * k)},${n(e.y - e.go.y * k)} ${n(e.x)},${n(e.y)} `;
  }
  return d.trimEnd();
}
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function handPath(d, seed) {
  const random = handSeed(seed);
  let out = "";
  let here = { x: 0, y: 0 };
  for (const [, command, rest] of d.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const v = (rest.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []).map(Number);
    const to = { x: v[v.length - 2], y: v[v.length - 1] };
    if (command === "M") out += `M${n(to.x)},${n(to.y)}`;
    else if (command === "Q") out += ` Q${n(v[0])},${n(v[1])} ${n(to.x)},${n(to.y)}`;
    else if (command === "L") out += " " + sway([here, mix(here, to, 1 / 3), mix(here, to, 2 / 3), to], random);
    else out += " " + sway([here, { x: v[0], y: v[1] }, { x: v[2], y: v[3] }, to], random);
    here = to;
  }
  return out;
}
function handArrow(tip, dir, size, seed) {
  const random = handSeed(seed + ">");
  const barb = (side, long) => {
    const back = size * long, wide = side * size * (0.5 + 0.12 * random());
    const end = { x: tip.x - dir.x * back - dir.y * wide, y: tip.y - dir.y * back + dir.x * wide };
    const bow = side * size * 0.1;
    const middle = mix(tip, end, 0.5);
    return { end, bend: { x: middle.x + dir.x * size * 0.06 - dir.y * bow, y: middle.y + dir.y * size * 0.06 + dir.x * bow } };
  };
  const first = random() < 0.5 ? 1 : -1;
  const a = barb(first, 1.08 + 0.12 * random()), b = barb(first === 1 ? -1 : 1, 0.88 + 0.1 * random());
  return `M${n(a.end.x)},${n(a.end.y)} Q${n(a.bend.x)},${n(a.bend.y)} ${n(tip.x)},${n(tip.y)} Q${n(b.bend.x)},${n(b.bend.y)} ${n(b.end.x)},${n(b.end.y)}`;
}
const handCorner = (id) => Math.floor(handSeed(id)() * 4);
const GRID = 20;
const MAGNET = 8;
const MIN_SIZE = { width: 40, height: 30 };
const snapToGrid = (v) => Math.round(v / GRID) * GRID;
const extent = { x: "width", y: "height" };
function childrenOf(group, nodes) {
  return nodes.filter((n2) => n2.id !== group.id && contains(group, n2) && !(n2.type === "group" && contains(n2, group)));
}
function moveSet(nodes, ids) {
  const out = /* @__PURE__ */ new Set();
  const byId = new Map(nodes.map((n2) => [n2.id, n2]));
  const stack = [...ids];
  while (stack.length) {
    const id = stack.pop();
    if (out.has(id)) continue;
    const n2 = byId.get(id);
    if (!n2) continue;
    out.add(id);
    if (n2.type === "group") for (const c of childrenOf(n2, nodes)) stack.push(c.id);
  }
  return out;
}
function spanOf(axis, at2, a, b) {
  const cross = axis === "x" ? "y" : "x";
  const size = extent[cross];
  return { at: at2, from: Math.min(a[cross], b[cross]), to: Math.max(a[cross] + a[size], b[cross] + b[size]) };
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
    for (const n2 of nodes) {
      if (moving.has(n2.id)) continue;
      if (n2[cross] > moved[cross] + box[extent[cross]] + 1200 / zoom || n2[cross] + n2[extent[cross]] < moved[cross] - 1200 / zoom) continue;
      for (const [mine, theirs] of PAIRS) {
        const line = n2[axis] + n2[side] * theirs;
        const candidate = line - box[side] * mine;
        const distance = Math.abs(raw - candidate);
        if (distance >= near) continue;
        near = distance;
        dest = candidate;
        guides[axis] = spanOf(axis, line, { ...moved, [axis]: candidate }, n2);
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
  const others = nodes.filter((n2) => n2.id !== card.id && n2.type !== "group");
  let left = card.x, top = card.y, right = card.x + card.width, bottom = card.y + card.height;
  const moveEdge = (axis, value, fixed, low) => {
    const side = extent[axis];
    let dest = grid ? snapToGrid(value) : Math.round(value);
    let near = near0;
    let guide;
    for (const n2 of others) {
      for (const line of [n2[axis], n2[axis] + n2[side]]) {
        const d = Math.abs(value - line);
        if (d >= near) continue;
        near = d;
        dest = line;
        guide = spanOf(axis, line, card, n2);
      }
    }
    for (const n2 of others) {
      const line = low ? fixed - n2[side] : fixed + n2[side];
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
  for (const n2 of roots) {
    const d = { x: 0, y: 0 };
    if (mode === "left") d.x = box.x - n2.x;
    if (mode === "right") d.x = box.x + box.width - n2.x - n2.width;
    if (mode === "center") d.x = Math.round(box.x + box.width / 2 - n2.width / 2 - n2.x);
    if (mode === "top") d.y = box.y - n2.y;
    if (mode === "bottom") d.y = box.y + box.height - n2.y - n2.height;
    if (mode === "middle") d.y = Math.round(box.y + box.height / 2 - n2.height / 2 - n2.y);
    offsets.set(n2.id, d);
  }
  return applyOffsets(nodes, roots, offsets);
}
function distribute(nodes, ids, axis) {
  const roots = rootsOf(nodes, ids).sort((a, b) => a[axis] - b[axis]);
  if (roots.length < 3) return nodes;
  const size = extent[axis];
  const first = roots[0], last = roots[roots.length - 1];
  const total = roots.reduce((s, n2) => s + n2[size], 0);
  const gap = (last[axis] + last[size] - first[axis] - total) / (roots.length - 1);
  let cursor = first[axis];
  const offsets = /* @__PURE__ */ new Map();
  for (const n2 of roots) {
    offsets.set(n2.id, axis === "x" ? { x: Math.round(cursor - n2.x), y: 0 } : { x: 0, y: Math.round(cursor - n2.y) });
    cursor += n2[size] + gap;
  }
  return applyOffsets(nodes, roots, offsets);
}
function arrange(nodes, ids, axis, gap = GRID * 2) {
  const roots = rootsOf(nodes, ids);
  if (roots.length < 2) return nodes;
  const cross = axis === "x" ? "y" : "x";
  roots.sort((a, b) => a[axis] - b[axis] || a[cross] - b[cross]);
  let cursor = Math.min(...roots.map((n2) => n2[axis]));
  const line = Math.min(...roots.map((n2) => n2[cross]));
  const offsets = /* @__PURE__ */ new Map();
  for (const n2 of roots) {
    const d = { x: 0, y: 0 };
    d[axis] = cursor - n2[axis];
    d[cross] = line - n2[cross];
    offsets.set(n2.id, d);
    cursor += n2[extent[axis]] + gap;
  }
  return applyOffsets(nodes, roots, offsets);
}
function rootsOf(nodes, ids) {
  const picked = nodes.filter((n2) => ids.includes(n2.id));
  return picked.filter((n2) => !picked.some((o) => o !== n2 && o.type === "group" && contains(o, n2)));
}
function applyOffsets(nodes, roots, offsets) {
  const owner = /* @__PURE__ */ new Map();
  for (const r of roots) {
    const d = offsets.get(r.id);
    for (const id of moveSet(nodes, [r.id])) if (!owner.has(id)) owner.set(id, d);
  }
  return nodes.map((n2) => {
    const d = owner.get(n2.id);
    return d && (d.x || d.y) ? { ...n2, x: n2.x + d.x, y: n2.y + d.y } : n2;
  });
}
function sectionAt(nodes, card, moving) {
  const x = card.x + card.width / 2, y = card.y + card.height / 2;
  return nodes.filter((n2) => n2.type === "group" && !moving.has(n2.id) && x > n2.x && x < n2.x + n2.width && y > n2.y && y < n2.y + n2.height).sort((a, b) => a.width * a.height - b.width * b.height)[0];
}
function growSections(nodes, moved, pad = 24) {
  const size = /* @__PURE__ */ new Map();
  const now = (n2) => size.get(n2.id) ?? n2;
  const grow = (g, inner) => {
    if (contains(now(g), inner)) return;
    const b = now(g);
    const x = Math.min(b.x, inner.x - pad), y = Math.min(b.y, inner.y - pad);
    const right = Math.max(b.x + b.width, inner.x + inner.width + pad), bottom = Math.max(b.y + b.height, inner.y + inner.height + pad);
    const outer = nodes.filter((o) => o.type === "group" && o.id !== g.id && !moved.has(o.id) && contains(now(o), b) && !contains(b, now(o)));
    size.set(g.id, { x, y, width: right - x, height: bottom - y });
    for (const o of outer) grow(o, now(g));
  };
  for (const n2 of nodes) {
    if (!moved.has(n2.id) || n2.type === "group") continue;
    if (nodes.some((g2) => g2.type === "group" && moved.has(g2.id) && contains(g2, n2))) continue;
    const g = sectionAt(nodes, n2, moved);
    if (g) grow(g, n2);
  }
  return size.size ? nodes.map((n2) => size.has(n2.id) ? { ...n2, ...size.get(n2.id) } : n2) : nodes;
}
function groupBox(nodes, ids, pad = 40) {
  const box = boundsOf(nodes.filter((n2) => ids.includes(n2.id)));
  if (!box) return;
  return { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 };
}
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 4;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const toWorld = (cam, p) => ({ x: (p.x - cam.x) / cam.k, y: (p.y - cam.y) / cam.k });
const toScreen = (cam, p) => ({ x: p.x * cam.k + cam.x, y: p.y * cam.k + cam.y });
function zoomAt(cam, factor, at2, min = MIN_ZOOM, max = MAX_ZOOM) {
  const k = clamp(cam.k * factor, min, max);
  return { k, x: at2.x - (at2.x - cam.x) * k / cam.k, y: at2.y - (at2.y - cam.y) * k / cam.k };
}
function fitBox(box, view, pad = 48, maxK = 1) {
  const k = clamp(Math.min((view.width - pad * 2) / Math.max(box.width, 1), (view.height - pad * 2) / Math.max(box.height, 1), maxK), MIN_ZOOM, MAX_ZOOM);
  return { k, x: view.width / 2 - (box.x + box.width / 2) * k, y: view.height / 2 - (box.y + box.height / 2) * k };
}
function visibleBox(cam, view) {
  return { x: -cam.x / cam.k, y: -cam.y / cam.k, width: view.width / cam.k, height: view.height / cam.k };
}
function mixCamera(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  if (Math.abs(b.k / a.k - 1) < 2e-3) return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, k: a.k + (b.k - a.k) * t };
  const k = a.k * Math.pow(b.k / a.k, t);
  const fx = (b.x * a.k - a.x * b.k) / (a.k - b.k), fy = (b.y * a.k - a.y * b.k) / (a.k - b.k);
  return { k, x: fx - (fx - a.x) * k / a.k, y: fy - (fy - a.y) * k / a.k };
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
var list$1 = edit(/^( {0,3}bull)([ \t][^\n]+?)?(?:\n|$)/).replace(/bull/g, bullet).getRegex();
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
  list: list$1,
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
  const row = tableRow.replace(other.findPipe, (match, offset, str2) => {
    let escaped = false;
    let curr = offset;
    while (--curr >= 0 && str2[curr] === "\\") escaped = !escaped;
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
function rtrim(str2, c, invert) {
  const l = str2.length;
  if (l === 0) {
    return "";
  }
  let suffLen = 0;
  while (suffLen < l) {
    const currChar = str2.charAt(l - suffLen - 1);
    if (currChar === c && true) {
      suffLen++;
    } else {
      break;
    }
  }
  return str2.slice(0, l - suffLen);
}
function findClosingBracket(str2, b) {
  if (str2.indexOf(b[1]) === -1) {
    return -1;
  }
  let level = 0;
  for (let i = 0; i < str2.length; i++) {
    if (str2[i] === "\\") {
      i++;
    } else if (str2[i] === b[0]) {
      level++;
    } else if (str2[i] === b[1]) {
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
  const text2 = cap[1].replace(rules.other.outputLinkReplace, "$1");
  lexer2.state.inLink = true;
  const token = {
    type: cap[0].charAt(0) === "!" ? "image" : "link",
    raw,
    href,
    title,
    text: text2,
    tokens: lexer2.inlineTokens(text2)
  };
  lexer2.state.inLink = false;
  return token;
}
function indentCodeCompensation(raw, text2, rules) {
  const matchIndentToCode = raw.match(rules.other.indentCodeCompensation);
  if (matchIndentToCode === null) {
    return text2;
  }
  const indentToCode = matchIndentToCode[1];
  return text2.split("\n").map((node) => {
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
      const text2 = cap[0].replace(this.rules.other.codeRemoveIndent, "");
      return {
        type: "code",
        raw: cap[0],
        codeBlockStyle: "indented",
        text: !this.options.pedantic ? rtrim(text2, "\n") : text2
      };
    }
  }
  fences(src) {
    const cap = this.rules.block.fences.exec(src);
    if (cap) {
      const raw = cap[0];
      const text2 = indentCodeCompensation(raw, cap[3] || "", this.rules);
      return {
        type: "code",
        raw,
        lang: cap[2] ? cap[2].trim().replace(this.rules.inline.anyPunctuation, "$1") : cap[2],
        text: text2
      };
    }
  }
  heading(src) {
    const cap = this.rules.block.heading.exec(src);
    if (cap) {
      let text2 = cap[2].trim();
      if (this.rules.other.endingHash.test(text2)) {
        const trimmed = rtrim(text2, "#");
        if (this.options.pedantic) {
          text2 = trimmed.trim();
        } else if (!trimmed || this.rules.other.endingSpaceChar.test(trimmed)) {
          text2 = trimmed.trim();
        }
      }
      return {
        type: "heading",
        raw: cap[0],
        depth: cap[1].length,
        text: text2,
        tokens: this.lexer.inline(text2)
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
      let text2 = "";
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
        text2 = text2 ? `${text2}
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
          text2 = text2.substring(0, text2.length - oldToken.text.length) + newToken.text;
          break;
        } else if ((lastToken == null ? void 0 : lastToken.type) === "list") {
          const oldToken = lastToken;
          const newText = oldToken.raw + "\n" + lines.join("\n");
          const newToken = this.list(newText);
          tokens[tokens.length - 1] = newToken;
          raw = raw.substring(0, raw.length - lastToken.raw.length) + newToken.raw;
          text2 = text2.substring(0, text2.length - oldToken.raw.length) + newToken.raw;
          lines = newText.substring(tokens.at(-1).raw.length).split("\n");
          continue;
        }
      }
      return {
        type: "blockquote",
        raw,
        tokens,
        text: text2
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
      const text2 = cap[1].charAt(cap[1].length - 1) === "\n" ? cap[1].slice(0, -1) : cap[1];
      return {
        type: "paragraph",
        raw: cap[0],
        text: text2,
        tokens: this.lexer.inline(text2)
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
        const text2 = cap[0].charAt(0);
        return {
          type: "text",
          raw: text2,
          text: text2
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
          const text22 = raw.slice(1, -1);
          return {
            type: "em",
            raw,
            text: text22,
            tokens: this.lexer.inlineTokens(text22)
          };
        }
        const text2 = raw.slice(2, -2);
        return {
          type: "strong",
          raw,
          text: text2,
          tokens: this.lexer.inlineTokens(text2)
        };
      }
    }
  }
  codespan(src) {
    const cap = this.rules.inline.code.exec(src);
    if (cap) {
      let text2 = cap[2].replace(this.rules.other.newLineCharGlobal, " ");
      const hasNonSpaceChars = this.rules.other.nonSpaceChar.test(text2);
      const hasSpaceCharsOnBothEnds = this.rules.other.startingSpaceChar.test(text2) && this.rules.other.endingSpaceChar.test(text2);
      if (hasNonSpaceChars && hasSpaceCharsOnBothEnds) {
        text2 = text2.substring(1, text2.length - 1);
      }
      return {
        type: "codespan",
        raw: cap[0],
        text: text2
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
      let text2, href;
      if (cap[2] === "@") {
        text2 = cap[1];
        href = "mailto:" + text2;
      } else {
        text2 = cap[1];
        href = text2;
      }
      return {
        type: "link",
        raw: cap[0],
        text: text2,
        href,
        tokens: [
          {
            type: "text",
            raw: text2,
            text: text2
          }
        ]
      };
    }
  }
  url(src) {
    var _a2;
    let cap;
    if (cap = this.rules.inline.url.exec(src)) {
      let text2, href;
      if (cap[2] === "@") {
        text2 = cap[0];
        href = "mailto:" + text2;
      } else {
        let prevCapZero;
        do {
          prevCapZero = cap[0];
          cap[0] = ((_a2 = this.rules.inline._backpedal.exec(cap[0])) == null ? void 0 : _a2[0]) ?? "";
        } while (prevCapZero !== cap[0]);
        text2 = cap[0];
        if (cap[1] === "www.") {
          href = "http://" + cap[0];
        } else {
          href = cap[0];
        }
      }
      return {
        type: "link",
        raw: cap[0],
        text: text2,
        href,
        tokens: [
          {
            type: "text",
            raw: text2,
            text: text2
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
  code({ text: text2, lang, escaped }) {
    var _a2;
    const langString = (_a2 = (lang || "").match(other.notSpaceStart)) == null ? void 0 : _a2[0];
    const code = text2.replace(other.endingNewline, "") + "\n";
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
  html({ text: text2 }) {
    return text2;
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
  tablerow({ text: text2 }) {
    return `<tr>
${text2}</tr>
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
  codespan({ text: text2 }) {
    return `<code>${escape2(text2, true)}</code>`;
  }
  br(token) {
    return "<br>";
  }
  del({ tokens }) {
    return `<del>${this.parser.parseInline(tokens)}</del>`;
  }
  link({ href, title, tokens }) {
    const text2 = this.parser.parseInline(tokens);
    const cleanHref = cleanUrl(href);
    if (cleanHref === null) {
      return text2;
    }
    href = cleanHref;
    let out = '<a href="' + href + '"';
    if (title) {
      out += ' title="' + escape2(title) + '"';
    }
    out += ">" + text2 + "</a>";
    return out;
  }
  image({ href, title, text: text2, tokens }) {
    if (tokens) {
      text2 = this.parser.parseInline(tokens, this.parser.textRenderer);
    }
    const cleanHref = cleanUrl(href);
    if (cleanHref === null) {
      return escape2(text2);
    }
    href = cleanHref;
    let out = `<img src="${href}" alt="${text2}"`;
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
  strong({ text: text2 }) {
    return text2;
  }
  em({ text: text2 }) {
    return text2;
  }
  codespan({ text: text2 }) {
    return text2;
  }
  del({ text: text2 }) {
    return text2;
  }
  html({ text: text2 }) {
    return text2;
  }
  text({ text: text2 }) {
    return text2;
  }
  link({ text: text2 }) {
    return "" + text2;
  }
  image({ text: text2 }) {
    return "" + text2;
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
const escape$1 = (text2) => text2.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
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
    const at2 = m.index;
    out += escape$1(code.slice(last, at2));
    last = at2 + m[0].length;
    const [text2, comment, string, number2, word, operator] = m;
    const wrap = (kind) => `<span class="tk-${kind}">${escape$1(text2)}</span>`;
    if (comment) out += wrap("c");
    else if (string) out += wrap("s");
    else if (number2) out += wrap("n");
    else if (word) {
      const next = (_a2 = code.slice(last).match(/^\s*(.)/)) == null ? void 0 : _a2[1];
      if (KEYWORDS.has(word)) out += wrap("k");
      else if (PRIMITIVES.has(word) || /^[A-Z]/.test(word)) out += wrap("t");
      else if (next === "(") out += wrap("f");
      else if (code[at2 - 1] === ".") out += wrap("p");
      else out += escape$1(text2);
    } else if (operator) out += wrap("o");
    else out += wrap("u");
  }
  return out + escape$1(code.slice(last));
}
const escape = (text2) => text2.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const safeUrl = (href) => /^(?:https?:|mailto:|#|\/|\.{0,2}\/)/i.test(href.trim()) || !/^[a-z][a-z0-9+.-]*:/i.test(href.trim()) ? href.trim() : void 0;
const UNDERLINE = '<svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><path d="M1 4.6C18 2.6 38 2 58 2.6S88 3.6 98.5 2.2C84 3.8 62 5 41 6.6"/></svg>';
const marked = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // 카드 안의 HTML은 실행하지 않고 글자로 보여 줍니다. 줄바꿈 태그만 살립니다.
    html: ({ text: text2 }) => /^<br\s*\/?>$/i.test(text2.trim()) ? "<br>" : escape(text2),
    link({ href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      const url = safeUrl(href);
      if (!url) return label;
      return `<a href="${escape(url)}"${title ? ` title="${escape(title)}"` : ""} target="_blank" rel="noopener noreferrer">${label}</a>`;
    },
    image({ href, text: text2 }) {
      const url = safeUrl(href);
      if (!url || !/^https?:/i.test(url)) return escape(text2);
      return `<img src="${escape(url)}" alt="${escape(text2)}" loading="lazy" draggable="false">`;
    },
    code: ({ text: text2, lang }) => `<pre><code class="atlas-hl">${highlight(text2, lang ?? "")}</code></pre>`,
    // 큰 제목 밑에는 펜으로 쓱 그은 밑줄을 둡니다. 지도에서 어디가 큰 개념인지 멀리서도 보입니다.
    heading({ tokens, depth, text: raw }) {
      const text2 = this.parser.parseInline(tokens);
      return `<h${depth}>${depth < 3 && /[\p{L}\p{N}]/u.test(raw) ? `<span class="atlas-under">${text2}${UNDERLINE}</span>` : text2}</h${depth}>
`;
    },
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
const CARD = { width: 260, height: 60 };
const WIDE = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u3040-\u30ff\u4e00-\u9fff]/;
const widthOf = (text2, wide = 15.5, narrow = 9) => [...text2].reduce((w, ch) => w + (WIDE.test(ch) ? wide : narrow), 0);
function sizeForText(text2, min = CARD.width) {
  const lines = text2.split("\n");
  const scale = (l) => /^#\s/.test(l) ? 1.75 : /^##\s/.test(l) ? 1.4 : /^###\s/.test(l) ? 1.2 : 1;
  const longest = Math.max(...lines.map((l) => widthOf(l.replace(/^#+\s*/, "")) * scale(l)));
  const width = Math.min(440, Math.max(min, snapToGrid(longest + 60)));
  let height = 34;
  for (const l of lines) {
    if (!l.trim()) {
      height += 10;
      continue;
    }
    const s = scale(l);
    height += Math.max(1, Math.ceil(widthOf(l.replace(/^#+\s*/, "")) * s / (width - 40))) * 25.6 * s;
  }
  return { width, height: Math.max(CARD.height, snapToGrid(height + 6)) };
}
function clear(nodes, spot, vertical) {
  const at2 = { ...spot };
  for (let i = 0; i < 60; i++) {
    const hit = nodes.find((n2) => n2.type !== "group" && overlaps(n2, { x: at2.x - 10, y: at2.y - 10, width: at2.width + 20, height: at2.height + 20 }));
    if (!hit) break;
    if (vertical) at2.y = hit.y + hit.height + 30;
    else at2.x = hit.x + hit.width + 40;
  }
  return { x: snapToGrid(at2.x), y: snapToGrid(at2.y) };
}
function nextSpot(nodes, from, side, size = CARD) {
  const gap = 80;
  const spot = { width: size.width, height: size.height, x: from.x + (from.width - size.width) / 2, y: from.y + (from.height - size.height) / 2 };
  if (side === "right") spot.x = from.x + from.width + gap;
  if (side === "left") spot.x = from.x - gap - size.width;
  if (side === "bottom") spot.y = from.y + from.height + gap;
  if (side === "top") spot.y = from.y - gap - size.height;
  return clear(nodes, spot, side === "left" || side === "right");
}
function freeSpot(nodes, size = CARD) {
  const box = boundsOf(nodes);
  if (!box) return { x: 0, y: 0 };
  return clear(nodes, { ...size, x: box.x + box.width + 100, y: box.y }, true);
}
const LAYOUTS = [
  { id: "mindmap", name: "마인드맵 (양쪽)" },
  { id: "right", name: "오른쪽으로 뻗기" },
  { id: "down", name: "아래로 뻗기" },
  { id: "radial", name: "가운데서 퍼지기" }
];
function childrenMap(doc) {
  const out = /* @__PURE__ */ new Map();
  for (const e of doc.edges) {
    const list2 = out.get(e.fromNode) ?? [];
    if (e.toNode !== e.fromNode && !list2.includes(e.toNode)) list2.push(e.toNode);
    out.set(e.fromNode, list2);
  }
  return out;
}
function descendants(doc, id, kids = childrenMap(doc)) {
  const seen = /* @__PURE__ */ new Set([id]);
  const queue = [id];
  while (queue.length) for (const c of kids.get(queue.shift()) ?? []) if (!seen.has(c)) seen.add(c), queue.push(c);
  seen.delete(id);
  return seen;
}
function foldedNodes(doc) {
  const hidden = /* @__PURE__ */ new Set();
  const counts = /* @__PURE__ */ new Map();
  const folded = doc.nodes.filter((n2) => n2.branchFolded);
  if (!folded.length) return { hidden, counts };
  const kids = childrenMap(doc);
  for (const n2 of folded) {
    const inside2 = descendants(doc, n2.id, kids);
    counts.set(n2.id, inside2.size);
    if (!hidden.has(n2.id)) for (const id of inside2) hidden.add(id);
  }
  return { hidden, counts };
}
function forest(doc, within, first) {
  const byId = new Map(doc.nodes.filter((n2) => within.has(n2.id)).map((n2) => [n2.id, n2]));
  const kids = childrenMap(doc);
  const incoming = new Set(doc.edges.filter((e) => within.has(e.fromNode) && e.fromNode !== e.toNode).map((e) => e.toNode));
  const seen = /* @__PURE__ */ new Set();
  const order = [...byId.values()].sort((a, b) => a.y - b.y || a.x - b.x);
  const starts = [...first ? [byId.get(first)] : [], ...order.filter((n2) => !incoming.has(n2.id)), ...order].filter((n2) => !!n2);
  const out = [];
  for (const root of starts) {
    if (seen.has(root.id)) continue;
    seen.add(root.id);
    const branch = { node: root, kids: [] };
    const queue = [branch];
    while (queue.length) {
      const b = queue.shift();
      for (const id of kids.get(b.node.id) ?? []) {
        const n2 = byId.get(id);
        if (!n2 || seen.has(id)) continue;
        seen.add(id);
        const k = { node: n2, kids: [] };
        b.kids.push(k);
        queue.push(k);
      }
    }
    out.push(branch);
  }
  return out;
}
const GAP = { along: 90, across: 26 };
function spread(root, down, sign, at2, spots, kids = root.kids) {
  const along = (n2) => down ? n2.height : n2.width;
  const cross = (n2) => down ? n2.width : n2.height;
  const span = (b) => Math.max(cross(b.node), stack(b.kids));
  const stack = (list2) => list2.reduce((s, k) => s + span(k), 0) + Math.max(0, list2.length - 1) * GAP.across;
  const place = (list2, edge, middle) => {
    let c = middle - stack(list2) / 2;
    for (const k of list2) {
      const size = span(k);
      const m = c + size / 2;
      const a = sign > 0 ? edge + GAP.along : edge - GAP.along - along(k.node);
      const b = m - cross(k.node) / 2;
      spots.set(k.node.id, down ? { x: b, y: a } : { x: a, y: b });
      place(k.kids, sign > 0 ? a + along(k.node) : a, m);
      c += size + GAP.across;
    }
  };
  place(kids, at2.along, at2.cross);
  return stack(kids);
}
function radial(root, spots) {
  const leaves = (b) => b.kids.length ? b.kids.reduce((s, k) => s + leaves(k), 0) : 1;
  const levels = [[root]];
  while (levels[levels.length - 1].some((b) => b.kids.length)) levels.push(levels[levels.length - 1].flatMap((b) => b.kids));
  const reach = ({ node }) => Math.hypot(node.width, node.height);
  const radius = [0];
  for (let i = 1; i < levels.length; i++) {
    const share = Math.min(...levels[i].map(leaves)) / leaves(root);
    const needed = Math.max(...levels[i].map(reach)) + GAP.across;
    const around = levels[i].length > 1 ? needed / (2 * Math.sin(Math.min(Math.PI / 2, Math.PI * share))) : 0;
    radius.push(Math.max(radius[i - 1] + Math.max(...levels[i - 1].map(reach)) / 2 + Math.max(...levels[i].map(reach)) / 2 + 40, around));
  }
  const cx = root.node.x + root.node.width / 2, cy = root.node.y + root.node.height / 2;
  const walk = (b, from, to, depth) => {
    const total = leaves(b);
    let a = from;
    for (const k of b.kids) {
      const slice = (to - from) * leaves(k) / total;
      const angle = a + slice / 2;
      spots.set(k.node.id, { x: cx + Math.cos(angle) * radius[depth] - k.node.width / 2, y: cy + Math.sin(angle) * radius[depth] - k.node.height / 2 });
      walk(k, a, a + slice, depth + 1);
      a += slice;
    }
  };
  walk(root, -Math.PI / 2, Math.PI * 1.5, 1);
}
function halves(kids) {
  const weight = (b) => Math.max(b.node.height, b.kids.reduce((s, k) => s + weight(k) + GAP.across, 0));
  const total = kids.reduce((s, k) => s + weight(k), 0);
  let sum = 0, cut = kids.length, low = Infinity;
  for (let i = 1; i <= kids.length; i++) {
    sum += weight(kids[i - 1]);
    const d = Math.abs(total - 2 * sum);
    if (d < low) low = d, cut = i;
  }
  return [kids.slice(0, cut), kids.slice(cut)];
}
function layoutTree(doc, mode, ids) {
  const movable = doc.nodes.filter((n2) => n2.type !== "group" && !isInk(n2));
  let within;
  if ((ids == null ? void 0 : ids.length) === 1) within = /* @__PURE__ */ new Set([ids[0], ...descendants(doc, ids[0])]);
  else if (ids == null ? void 0 : ids.length) within = new Set(ids);
  else {
    const linked = new Set(doc.edges.flatMap((e) => [e.fromNode, e.toNode]));
    within = new Set(movable.filter((n2) => linked.has(n2.id)).map((n2) => n2.id));
  }
  for (const n2 of doc.nodes) if (n2.type === "group" || isInk(n2)) within.delete(n2.id);
  const trees = forest(doc, within, (ids == null ? void 0 : ids.length) === 1 ? ids[0] : void 0);
  if (!trees.length) return doc;
  const spots = /* @__PURE__ */ new Map();
  let bottom = -Infinity;
  for (const tree of trees) {
    const own = /* @__PURE__ */ new Map([[tree.node.id, { x: tree.node.x, y: tree.node.y }]]);
    const r = tree.node;
    if (mode === "radial") radial(tree, own);
    else if (mode === "down") spread(tree, true, 1, { along: r.y + r.height, cross: r.x + r.width / 2 }, own);
    else {
      const [right, left] = mode === "mindmap" && tree.kids.length > 2 ? halves(tree.kids) : [tree.kids, []];
      spread(tree, false, 1, { along: r.x + r.width, cross: r.y + r.height / 2 }, own, right);
      spread(tree, false, -1, { along: r.x, cross: r.y + r.height / 2 }, own, left);
    }
    const boxes = [...own].map(([id, p]) => ({ ...p, width: doc.nodes.find((n2) => n2.id === id).width, height: doc.nodes.find((n2) => n2.id === id).height }));
    const box = boundsOf(boxes);
    const shift = trees.length > 1 && bottom > -Infinity ? Math.max(0, bottom + 80 - box.y) : 0;
    for (const [id, p] of own) spots.set(id, { x: p.x, y: p.y + shift });
    bottom = Math.max(bottom, box.y + box.height + shift);
  }
  const owned = new Map(doc.nodes.filter((n2) => n2.type === "group").map((g) => [g.id, doc.nodes.filter((n2) => n2.type !== "group" && contains(g, n2)).map((n2) => n2.id)]));
  let nodes = doc.nodes.map((n2) => {
    const p = spots.get(n2.id);
    return p ? { ...n2, x: snapToGrid(p.x), y: Math.round(p.y) } : n2;
  });
  const byId = new Map(nodes.map((n2) => [n2.id, n2]));
  nodes = nodes.map((n2) => {
    const kids = owned.get(n2.id);
    if (!(kids == null ? void 0 : kids.some((id) => spots.has(id)))) return n2;
    const b = boundsOf(kids.map((id) => byId.get(id)));
    return { ...n2, x: b.x - 40, y: b.y - 40, width: b.width + 80, height: b.height + 80 };
  });
  const edges = doc.edges.map((e) => {
    if (!spots.has(e.fromNode) || !spots.has(e.toNode)) return e;
    const { fromSide: _f, toSide: _t, ...rest } = e;
    if (mode === "radial") return rest;
    const a = byId.get(e.fromNode), b = byId.get(e.toNode);
    const sides = mode === "down" ? b.y >= a.y + a.height ? ["bottom", "top"] : void 0 : sideways(a, b);
    return sides ? { ...rest, fromSide: sides[0], toSide: sides[1] } : rest;
  });
  return { ...doc, nodes, edges };
}
function sideways(a, b) {
  if (b.x >= a.x + a.width) return ["right", "left"];
  if (b.x + b.width <= a.x) return ["left", "right"];
  return void 0;
}
function colorBranches(doc, rootId) {
  const linked = new Set(doc.edges.flatMap((e) => [e.fromNode, e.toNode]));
  const within = new Set(rootId ? [rootId, ...descendants(doc, rootId)] : linked);
  const colors = /* @__PURE__ */ new Map();
  const order = ["5", "2", "4", "6", "1", "3"];
  for (const tree of forest(doc, within, rootId)) {
    tree.kids.forEach((k, i) => {
      const queue = [k];
      while (queue.length) {
        const b = queue.shift();
        colors.set(b.node.id, order[i % order.length]);
        queue.push(...b.kids);
      }
    });
  }
  return {
    ...doc,
    nodes: doc.nodes.map((n2) => colors.has(n2.id) ? { ...n2, color: colors.get(n2.id) } : n2),
    edges: doc.edges.map((e) => within.has(e.fromNode) && colors.has(e.toNode) ? { ...e, color: colors.get(e.toNode) } : e)
  };
}
function readingOrder(doc) {
  const within = new Set(doc.nodes.filter((n2) => n2.type !== "group" && !isInk(n2)).map((n2) => n2.id));
  const out = [];
  const walk = (b, depth) => {
    out.push({ node: b.node, depth });
    b.kids.forEach((k) => walk(k, depth + 1));
  };
  forest(doc, within).forEach((t) => walk(t, 0));
  return out;
}
function toOutline(doc) {
  const lines = [];
  for (const { node, depth } of readingOrder(doc)) {
    const pad = "  ".repeat(depth);
    const text2 = node.type === "text" ? node.text : node.type === "link" ? node.url.startsWith("data:") ? "(그림)" : node.url : node.type === "file" ? node.file : "";
    const [head = "", ...rest] = text2.trim().split("\n");
    if (!head) continue;
    lines.push(`${pad}- ${head.replace(/^#+\s*/, "")}`);
    for (const l of rest) if (l.trim()) lines.push(`${pad}  ${l}`);
  }
  return lines.join("\n") + (lines.length ? "\n" : "");
}
function fromOutline(src, mode = "mindmap") {
  const items = [];
  let heading2 = 0;
  let code = false;
  for (const raw of src.replace(/\t/g, "  ").split("\n")) {
    if (/^\s*```/.test(raw)) code = !code;
    const h = !code && raw.match(/^(#{1,6})\s+(.+)/);
    const b = !code && raw.match(/^(\s*)(?:[-*+]|\d+[.)])\s+(.+)/);
    if (h) {
      heading2 = h[1].length;
      items.push({ level: heading2 * 100, text: [h[2]] });
    } else if (b) items.push({ level: heading2 * 100 + 1 + b[1].length, text: [b[2]] });
    else if (raw.trim() && items.length) items[items.length - 1].text.push(code || /^\s*```/.test(raw) ? raw : raw.trim());
    else if (raw.trim()) items.push({ level: 0, text: [raw.trim()] });
  }
  if (items.length < 2 || new Set(items.map((i) => i.level)).size < 2) return;
  const nodes = [];
  const edges = [];
  const stack = [];
  items.forEach((item, i) => {
    while (stack.length && stack[stack.length - 1].level >= item.level) stack.pop();
    const text2 = (stack.length ? "" : "## ") + item.text.join("\n");
    const node = { id: newId(), type: "text", text: text2, x: 0, y: i * 80, ...sizeForText(text2, 160) };
    nodes.push(node);
    const parent = stack[stack.length - 1];
    if (parent) edges.push({ id: newId(), fromNode: parent.id, toNode: node.id });
    stack.push({ level: item.level, id: node.id });
  });
  return colorBranches(layoutTree({ nodes, edges }, mode));
}
const str = (description) => ({ type: "string", description });
const COLOR = str("'1' 빨강, '2' 주황, '3' 노랑, '4' 초록, '5' 청록, '6' 보라, 또는 '#rrggbb'. 색을 없애려면 'none'");
const KIND = { type: "string", enum: ["card", "text", "pill", "circle", "diamond", "note"], description: "card 카드, text 테두리 없는 손글씨, pill 알약, circle 타원, diamond 마름모, note 메모지" };
const FONT = { type: "string", enum: ["hand", "sign", "sans", "serif", "mono"], description: "hand 손글씨, sign 또박체, sans 고딕, serif 바탕, mono 코드" };
const LINE = {
  color: COLOR,
  shape: { type: "string", enum: ["curve", "elbow", "straight"], description: "곡선, 직각, 직선" },
  dash: { type: "string", enum: ["solid", "dashed", "dotted"] },
  weight: { type: "string", enum: ["thin", "normal", "bold"] },
  arrow: { type: "string", enum: ["end", "both", "none"] }
};
const IDS = { type: "array", items: { type: "string" }, description: "카드 id 목록" };
const AGENT_TOOLS = [
  {
    name: "read_map",
    description: "지금 지도의 카드와 연결을 읽습니다. 긴 글은 줄여서 보여 주므로, 전체 글이 필요하면 ids를 줍니다.",
    input_schema: { type: "object", properties: { ids: { ...IDS, description: "전체 글을 읽을 카드 id. 비우면 지도 전체를 간추려 읽습니다." } } }
  },
  {
    name: "add_cards",
    description: "카드를 여러 장 만듭니다. parent를 주면 그 카드 옆 빈 자리에 놓고 화살표로 잇습니다. 같은 호출에서 먼저 만든 카드는 ref로 parent에 쓸 수 있습니다. 자리(x, y)는 꼭 필요할 때만 주고, 많이 만들었으면 끝에 arrange로 정리합니다.",
    input_schema: {
      type: "object",
      properties: {
        cards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              ref: str("다른 카드가 가리킬 때 쓸 짧은 이름"),
              text: str("마크다운 글. 제목은 ## 로 시작하고 설명은 짧게 씁니다. kind가 text면 마크다운 없이 글자만 씁니다."),
              kind: KIND,
              parent: str("이을 카드의 id나 ref"),
              edge_label: str("연결선에 붙일 짧은 말"),
              color: COLOR,
              font: FONT,
              url: str("https 주소. 주면 글 대신 링크 카드를 만듭니다."),
              x: { type: "number" },
              y: { type: "number" }
            }
          }
        }
      },
      required: ["cards"]
    }
  },
  {
    name: "update_cards",
    description: "카드의 글, 색, 모양, 글꼴, 자리, 크기를 바꿉니다. 적은 항목만 바뀝니다.",
    input_schema: {
      type: "object",
      properties: {
        cards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: str("카드 id"),
              text: str("새 글 전체. 그룹이면 그룹 이름"),
              kind: KIND,
              color: COLOR,
              font: FONT,
              folded: { type: "boolean", description: "이 카드에서 뻗은 가지를 접을지" },
              x: { type: "number" },
              y: { type: "number" },
              width: { type: "number" },
              height: { type: "number" }
            },
            required: ["id"]
          }
        }
      },
      required: ["cards"]
    }
  },
  { name: "delete_cards", description: "카드와 그 카드에 닿은 연결을 지웁니다. 사용자가 지우거나 바꾸어 달라고 한 것만 지웁니다.", input_schema: { type: "object", properties: { ids: IDS }, required: ["ids"] } },
  {
    name: "connect_cards",
    description: "있는 카드끼리 화살표로 잇습니다. 이미 이어져 있으면 그 선의 모양만 바꿉니다.",
    input_schema: {
      type: "object",
      properties: { links: { type: "array", items: { type: "object", properties: { from: str("시작 카드 id"), to: str("끝 카드 id"), label: str("선 위에 쓸 짧은 말"), ...LINE }, required: ["from", "to"] } } },
      required: ["links"]
    }
  },
  {
    name: "style_lines",
    description: "연결선의 모양을 바꿉니다. ids를 비우면 지도의 모든 선에 적용합니다.",
    input_schema: { type: "object", properties: { ids: { type: "array", items: { type: "string" }, description: "연결 id 목록" }, ...LINE } }
  },
  { name: "disconnect", description: "연결선을 지웁니다. 카드는 남습니다.", input_schema: { type: "object", properties: { ids: { type: "array", items: { type: "string" }, description: "연결 id 목록" } }, required: ["ids"] } },
  {
    name: "arrange",
    description: "연결을 따라 카드를 겹치지 않게 다시 놓습니다. root를 주면 그 카드에서 뻗은 가지만 정리합니다. color_branches를 켜면 가지마다 다른 색을 입힙니다.",
    input_schema: {
      type: "object",
      properties: { mode: { type: "string", enum: LAYOUTS.map((l) => l.id), description: "mindmap 양쪽으로, right 오른쪽으로, down 아래로, radial 가운데서 사방으로" }, root: str("정리할 가지의 뿌리 카드 id"), color_branches: { type: "boolean" } },
      required: ["mode"]
    }
  },
  { name: "group_cards", description: "카드들을 감싸는 이름 있는 상자(섹션, 그룹)를 만듭니다.", input_schema: { type: "object", properties: { ids: IDS, label: str("상자 이름"), color: COLOR }, required: ["ids", "label"] } },
  { name: "look_at", description: "화면을 옮겨 이 카드들을 보여 줍니다. ids를 비우면 지도 전체를 보여 줍니다.", input_schema: { type: "object", properties: { ids: IDS } } }
];
const DRAW_TOOL = {
  name: "draw_picture",
  description: "간단한 그림이나 도해를 SVG로 직접 그려 지도에 넣습니다. 구조도, 아이콘, 흐름 그림에 씁니다.",
  input_schema: {
    type: "object",
    properties: { svg: str("xmlns와 viewBox가 있는 완전한 <svg> 문서. 바깥 주소와 스크립트는 쓰지 않습니다."), title: str("그림 이름"), parent: str("이을 카드 id") },
    required: ["svg", "title"]
  }
};
const IMAGE_TOOL = {
  name: "generate_image",
  description: "이미지 모델로 그림을 만들어 지도에 넣습니다. 사진이나 삽화처럼 SVG로 그리기 어려운 그림에 씁니다. 비용이 드니 사용자가 그림을 바랄 때만 씁니다.",
  input_schema: {
    type: "object",
    properties: { prompt: str("무엇을 어떤 느낌으로 그릴지 자세히"), title: str("그림 이름"), parent: str("이을 카드 id"), shape: { type: "string", enum: ["square", "landscape", "portrait"] } },
    required: ["prompt", "title"]
  }
};
const rec = (v) => typeof v === "object" && v !== null && !Array.isArray(v) ? v : {};
const text = (v) => typeof v === "string" ? v : void 0;
const list = (v) => Array.isArray(v) ? v : [];
const texts = (v) => list(v).filter((x) => typeof x === "string");
const number = (v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e6 ? v : void 0;
const colorOf = (v) => v === "none" ? null : typeof v === "string" && /^(?:[1-6]|#[0-9a-f]{6})$/i.test(v) ? v : void 0;
function paint(item, value) {
  const c = colorOf(value);
  if (c === void 0) return item;
  const { color: _c, ...rest } = item;
  return c ? { ...rest, color: c } : rest;
}
function kindStyle(kind) {
  if (kind === "card") return { border: void 0, shape: void 0 };
  if (kind === "text") return { border: "invisible", shape: void 0 };
  if (kind === "pill" || kind === "circle" || kind === "diamond" || kind === "note") return { shape: kind, border: void 0 };
  return void 0;
}
const fontOf = (v) => v === "sans" ? { font: void 0 } : FONTS.some((f) => f.id === v) && v ? { font: v } : {};
function lineStyle(raw) {
  const out = {};
  if (raw.shape === "curve") out.pathfindingMethod = void 0;
  if (raw.shape === "elbow") out.pathfindingMethod = "square";
  if (raw.shape === "straight") out.pathfindingMethod = "direct";
  if (raw.dash === "solid") out.path = void 0;
  if (raw.dash === "dashed") out.path = "long-dashed";
  if (raw.dash === "dotted") out.path = "dotted";
  if (raw.weight === "normal") out.weight = void 0;
  if (raw.weight === "thin" || raw.weight === "bold") out.weight = raw.weight;
  return out;
}
function dressLine(e, raw) {
  let next = paint(styleEdge(e, lineStyle(raw)), raw.color);
  if (raw.arrow === "end") next = { ...next, fromEnd: "none", toEnd: "arrow" };
  if (raw.arrow === "both") next = { ...next, fromEnd: "arrow", toEnd: "arrow" };
  if (raw.arrow === "none") next = { ...next, fromEnd: "none", toEnd: "none" };
  const label = text(raw.label);
  if (label !== void 0) {
    const { label: _l, ...rest } = next;
    next = label ? { ...rest, label } : rest;
  }
  return next;
}
function sizeForNode(n2) {
  var _a2, _b, _c;
  if (n2.type !== "text") return { width: n2.width, height: n2.height };
  if (isPlain(n2)) {
    const size = ((_a2 = FONTS.find((f) => {
      var _a3;
      return f.id === ((_a3 = n2.styleAttributes) == null ? void 0 : _a3.font);
    })) == null ? void 0 : _a2.size) ?? 20;
    const lines = n2.text.split("\n");
    const longest = Math.max(1, ...lines.map((l) => [...l].reduce((w, ch) => w + (ch.charCodeAt(0) > 4352 ? 0.86 : 0.5), 0)));
    return { width: Math.ceil(longest * size + 12), height: Math.ceil(lines.length * size * 1.35 + 8) };
  }
  const s = sizeForText(n2.text, ((_b = n2.styleAttributes) == null ? void 0 : _b.shape) ? 140 : 180);
  const shape = (_c = n2.styleAttributes) == null ? void 0 : _c.shape;
  if (shape === "diamond") return { width: snapToGrid(s.width * 1.5), height: snapToGrid(Math.max(120, s.height * 1.9)) };
  if (shape === "circle") return { width: snapToGrid(s.width * 1.25), height: snapToGrid(Math.max(100, s.height * 1.5)) };
  if (shape === "note") return { width: Math.max(180, s.width), height: Math.max(140, s.height + 20) };
  return s;
}
function sideFor(doc, parent) {
  const up = doc.edges.find((e) => e.toNode === parent.id);
  const grand = up && doc.nodes.find((n2) => n2.id === up.fromNode);
  return grand && parent.x + parent.width <= grand.x ? "left" : "right";
}
function placeNode(doc, node, opts = {}) {
  var _a2, _b;
  const parent = doc.nodes.find((n2) => n2.id === opts.parent);
  const side = parent ? sideFor(doc, parent) : "right";
  const spot = parent ? nextSpot(doc.nodes, parent, side, node) : freeSpot(doc.nodes, node);
  const placed = { ...node, x: ((_a2 = opts.at) == null ? void 0 : _a2.x) ?? spot.x, y: ((_b = opts.at) == null ? void 0 : _b.y) ?? spot.y };
  const edges = [...doc.edges];
  if (parent) {
    const [fromSide, toSide] = placed.x >= parent.x + parent.width ? ["right", "left"] : placed.x + placed.width <= parent.x ? ["left", "right"] : bestSides(parent, placed);
    const edge = { id: newId(), fromNode: parent.id, fromSide, toNode: placed.id, toSide, ...opts.label ? { label: opts.label } : {}, ...placed.color ? { color: placed.color } : {} };
    edges.push(styleEdge(edge, opts.line ?? {}));
  }
  return { ...doc, nodes: [...doc.nodes, placed], edges };
}
const hits = (a, b) => a.x < b.x + b.width + 20 && b.x < a.x + a.width + 20 && a.y < b.y + b.height + 20 && b.y < a.y + a.height + 20;
function tidyNew(doc, made) {
  const fresh = new Set(made);
  const parentOf = new Map(doc.edges.filter((e) => fresh.has(e.toNode)).map((e) => [e.toNode, e.fromNode]));
  let next = doc;
  for (const root of made.filter((id) => !fresh.has(parentOf.get(id) ?? ""))) {
    const tree = /* @__PURE__ */ new Set([root]);
    for (const id of made) if (tree.has(parentOf.get(id) ?? "")) tree.add(id);
    if (tree.size < 2) continue;
    let laid = layoutTree(next, "right", [root]);
    const rest = laid.nodes.filter((n2) => !tree.has(n2.id) && n2.type !== "group");
    const mine = laid.nodes.filter((n2) => tree.has(n2.id));
    if (rest.some((r) => mine.some((m) => hits(r, m)))) {
      if (parentOf.has(root)) continue;
      const down = Math.max(...rest.map((n2) => n2.y + n2.height)) + 80 - Math.min(...mine.map((n2) => n2.y));
      laid = { ...laid, nodes: laid.nodes.map((n2) => tree.has(n2.id) ? { ...n2, y: snapToGrid(n2.y + down) } : n2) };
    }
    next = laid;
  }
  return next;
}
const kindOf = (n2) => {
  var _a2;
  return n2.type !== "text" ? n2.type : isInk(n2) ? "ink" : isPlain(n2) ? "text" : ((_a2 = n2.styleAttributes) == null ? void 0 : _a2.shape) ?? "card";
};
const PREVIEW = 160;
function describeMap(doc, selected = [], full) {
  const picked = new Set(selected);
  const nodes = full ? doc.nodes.filter((n2) => full.includes(n2.id)) : doc.nodes;
  const lines = nodes.map((n2) => {
    const body = n2.type === "text" ? n2.text : n2.type === "group" ? n2.label ?? "" : n2.type === "link" ? n2.url : n2.file;
    const long = !full && body.length > PREVIEW;
    const shown = JSON.stringify(long ? body.slice(0, PREVIEW) : body) + (long ? ` (전체 ${body.length}자)` : "");
    const parts = [n2.id, kindOf(n2), `${Math.round(n2.x)},${Math.round(n2.y)} ${Math.round(n2.width)}x${Math.round(n2.height)}`];
    if (n2.color) parts.push(`color=${n2.color}`);
    if (n2.branchFolded) parts.push("folded");
    if (picked.has(n2.id)) parts.push("selected");
    return `- ${parts.join(" ")} ${n2.type === "link" && n2.url.startsWith("data:") ? "(그림)" : shown}`;
  });
  if (full) return lines.join("\n") || "그런 카드가 없습니다.";
  const edges = doc.edges.map((e) => `- ${e.id}: ${e.fromNode} -> ${e.toNode}${e.label ? " " + JSON.stringify(e.label) : ""}${e.color ? ` color=${e.color}` : ""}`);
  return `카드 ${doc.nodes.length}장
${lines.join("\n") || "(비어 있음)"}

연결 ${doc.edges.length}개
${edges.join("\n") || "(없음)"}`;
}
const quote = (s) => s.length > 18 ? s.slice(0, 18) + "…" : s;
function runAgentTool(doc, name, input, opts = {}) {
  const raw = rec(input);
  const has = (id) => !!id && doc.nodes.some((n2) => n2.id === id);
  const fail = (message) => ({ doc, text: message, error: true, touched: [], label: "다시 시도" });
  switch (name) {
    case "read_map": {
      const ids = texts(raw.ids);
      return { doc, text: describeMap(doc, opts.selected, ids.length ? ids : void 0), touched: [], label: "지도 읽기" };
    }
    case "add_cards": {
      const refs = /* @__PURE__ */ new Map();
      const made = [];
      const skipped = [];
      let next = doc;
      for (const item of list(raw.cards).map(rec)) {
        const body = text(item.text) ?? "";
        const url = text(item.url);
        if (!body.trim() && !url) {
          skipped.push("글이 없는 카드");
          continue;
        }
        if (url && !/^https?:\/\//i.test(url)) {
          skipped.push(`https 주소가 아닌 링크 ${url.slice(0, 40)}`);
          continue;
        }
        const id = newId();
        let node = url ? { id, type: "link", url, x: 0, y: 0, width: 400, height: 120 } : { id, type: "text", text: body, x: 0, y: 0, ...CARD };
        if (node.type === "text") {
          node = styleNode(node, { ...kindStyle(item.kind), ...item.kind === "text" || item.kind === "note" ? { font: "hand" } : {}, ...fontOf(item.font) });
          node = { ...node, ...sizeForNode(node) };
        }
        node = paint(node, item.color);
        const wanted = text(item.parent);
        const parent = wanted === void 0 ? void 0 : refs.get(wanted) ?? wanted;
        if (parent && !next.nodes.some((n2) => n2.id === parent)) skipped.push(`없는 parent ${parent} (카드는 잇지 않고 만듦)`);
        next = placeNode(next, node, { parent, label: text(item.edge_label), at: { x: number(item.x), y: number(item.y) }, line: opts.line });
        const ref = text(item.ref);
        if (ref) refs.set(ref, id);
        made.push({ id, ref, title: nodeTitle(node) });
      }
      if (!made.length) return fail(`만든 카드가 없습니다. cards에 text나 url이 있는 항목을 넣어 주세요. ${skipped.join(", ")}`);
      return {
        doc: next,
        text: `만든 카드:
${made.map((m) => `${m.ref ? m.ref + " = " : ""}${m.id} ${m.title}`).join("\n")}${skipped.length ? `
건너뛴 것: ${skipped.join(", ")}` : ""}`,
        touched: made.map((m) => m.id),
        label: made.length === 1 ? `"${quote(made[0].title)}" 카드 추가` : `카드 ${made.length}장 추가`
      };
    }
    case "update_cards": {
      const changes = new Map(list(raw.cards).map(rec).flatMap((c) => text(c.id) ? [[text(c.id), c]] : []));
      const missing = [...changes.keys()].filter((id) => !has(id));
      const touched = [];
      const nodes = doc.nodes.map((n2) => {
        const c = changes.get(n2.id);
        if (!c) return n2;
        touched.push(n2.id);
        let next = paint(n2, c.color);
        const body = text(c.text);
        const style2 = { ...kindStyle(c.kind), ...fontOf(c.font) };
        if (next.type === "text") {
          next = styleNode(body !== void 0 ? { ...next, text: body } : next, style2);
          if (body !== void 0 || c.kind !== void 0 || c.font !== void 0) next = { ...next, ...sizeForNode(next) };
        } else if (next.type === "group" && body !== void 0) next = { ...next, label: body };
        if (typeof c.folded === "boolean") {
          const { branchFolded: _b, ...rest } = next;
          next = c.folded ? { ...rest, branchFolded: true } : rest;
        }
        return {
          ...next,
          x: number(c.x) ?? next.x,
          y: number(c.y) ?? next.y,
          width: Math.max(40, number(c.width) ?? next.width),
          height: Math.max(30, number(c.height) ?? next.height)
        };
      });
      if (!touched.length) return fail(`바꿀 카드를 찾지 못했습니다. 없는 id: ${missing.join(", ") || "(id 없음)"}. read_map으로 id를 확인해 주세요.`);
      return { doc: { ...doc, nodes }, text: `카드 ${touched.length}장을 바꿨습니다.${missing.length ? ` 없는 id: ${missing.join(", ")}` : ""}`, touched, label: `카드 ${touched.length}장 고침` };
    }
    case "delete_cards": {
      const ids = new Set(texts(raw.ids).filter(has));
      if (!ids.size) return fail("지울 카드를 찾지 못했습니다. read_map으로 id를 확인해 주세요.");
      return {
        doc: { ...doc, nodes: doc.nodes.filter((n2) => !ids.has(n2.id)), edges: doc.edges.filter((e) => !ids.has(e.fromNode) && !ids.has(e.toNode)) },
        text: `카드 ${ids.size}장을 지웠습니다.`,
        touched: [],
        label: `카드 ${ids.size}장 지움`
      };
    }
    case "connect_cards": {
      const edges = [...doc.edges];
      const touched = /* @__PURE__ */ new Set();
      const missing = [];
      let count = 0;
      for (const l of list(raw.links).map(rec)) {
        const from = text(l.from), to = text(l.to);
        if (!has(from) || !has(to) || from === to) {
          missing.push(`${from} -> ${to}`);
          continue;
        }
        count++;
        touched.add(from).add(to);
        const at2 = edges.findIndex((e) => e.fromNode === from && e.toNode === to);
        if (at2 >= 0) edges[at2] = dressLine(edges[at2], l);
        else edges.push(dressLine(styleEdge({ id: newId(), fromNode: from, toNode: to }, opts.line ?? {}), l));
      }
      if (!count) return fail(`이을 카드를 찾지 못했습니다: ${missing.join(", ")}`);
      return { doc: { ...doc, edges }, text: `${count}개를 이었습니다.${missing.length ? ` 잇지 못한 것: ${missing.join(", ")}` : ""}`, touched: [...touched], label: `연결 ${count}개` };
    }
    case "style_lines": {
      const ids = texts(raw.ids);
      const pick = (e) => !ids.length || ids.includes(e.id);
      const count = doc.edges.filter(pick).length;
      if (!count) return fail("바꿀 연결을 찾지 못했습니다.");
      return { doc: { ...doc, edges: doc.edges.map((e) => pick(e) ? dressLine(e, raw) : e) }, text: `연결 ${count}개의 모양을 바꿨습니다.`, touched: [], label: `선 ${count}개 모양 바꿈` };
    }
    case "disconnect": {
      const ids = new Set(texts(raw.ids));
      const edges = doc.edges.filter((e) => !ids.has(e.id));
      const count = doc.edges.length - edges.length;
      if (!count) return fail("지울 연결을 찾지 못했습니다.");
      return { doc: { ...doc, edges }, text: `연결 ${count}개를 지웠습니다.`, touched: [], label: `연결 ${count}개 지움` };
    }
    case "arrange": {
      const mode = LAYOUTS.find((l) => l.id === raw.mode);
      if (!mode) return fail(`mode는 ${LAYOUTS.map((l) => l.id).join(", ")} 가운데 하나여야 합니다.`);
      const root = text(raw.root);
      if (root && !has(root)) return fail(`root 카드 ${root}가 없습니다.`);
      let next = layoutTree(doc, mode.id, root ? [root] : void 0);
      if (raw.color_branches === true) next = colorBranches(next, root);
      const kids = childrenMap(doc);
      return { doc: next, text: "카드를 다시 놓았습니다.", touched: root ? [root, ...kids.get(root) ?? []] : [], label: `${mode.name.replace(/ \(.*/, "")} 정리` };
    }
    case "group_cards": {
      const ids = texts(raw.ids).filter(has);
      const box = groupBox(doc.nodes, ids);
      if (!box) return fail("묶을 카드를 찾지 못했습니다.");
      const label = text(raw.label) ?? "";
      const group = paint({ id: newId(), type: "group", label, ...box }, raw.color);
      const strays = doc.nodes.filter((n2) => n2.type !== "group" && !ids.includes(n2.id) && contains(box, n2)).map((n2) => n2.id);
      return { doc: { ...doc, nodes: [group, ...doc.nodes] }, text: `그룹 ${group.id}을 만들었습니다.${strays.length ? ` 상자 안에 다른 카드도 들어 있습니다: ${strays.join(", ")}` : ""}`, touched: [group.id], label: `"${quote(label)}" 그룹` };
    }
    case "look_at":
      return { doc, text: "화면을 옮겼습니다.", touched: texts(raw.ids).filter(has), label: "화면 옮기기" };
    default:
      return fail(`${name} 도구는 없습니다.`);
  }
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
const FONT_VAR = { hand: "var(--atlas-hand)", sign: "var(--atlas-sign)", serif: "var(--atlas-serif)", mono: "var(--atlas-mono)" };
const style = (n2) => {
  const s = n2.styleAttributes;
  return {
    left: n2.x,
    top: n2.y,
    width: n2.width,
    height: n2.height,
    "--atlas-card": cssColor(n2.color),
    ...n2.type === "text" && s && (s.font || s.fontSize || s.border === "invisible") ? { "--atlas-size": `${fontSizeOf(n2)}px` } : {},
    ...(s == null ? void 0 : s.font) && FONT_VAR[s.font] ? { "--atlas-face": FONT_VAR[s.font] } : {}
  };
};
function inkPath(points) {
  if (points.length < 4) return points.length ? `M${points[0]},${points[1]} l0.1,0` : "";
  let d = `M${points[0]},${points[1]}`;
  for (let i = 2; i + 3 < points.length; i += 2) d += ` Q${points[i]},${points[i + 1]} ${(points[i] + points[i + 2]) / 2},${(points[i + 1] + points[i + 3]) / 2}`;
  return d + ` L${points[points.length - 2]},${points[points.length - 1]}`;
}
function InkBody({ ink }) {
  const d = useMemo(() => inkPath(ink.points), [ink.points]);
  return /* @__PURE__ */ jsxs("svg", { className: "atlas-ink", viewBox: `0 0 ${ink.w} ${ink.h}`, preserveAspectRatio: "none", "aria-hidden": "true", children: [
    /* @__PURE__ */ jsx("path", { className: "atlas-ink-hit", d }),
    /* @__PURE__ */ jsx("path", { className: "atlas-ink-line", d, strokeWidth: ink.size })
  ] });
}
function Markdown({ text: text2 }) {
  const html2 = useMemo(() => renderMarkdown(text2), [text2]);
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
function foldSides(doc, counts) {
  const out = /* @__PURE__ */ new Map();
  for (const [id, count] of counts) {
    const e = doc.edges.find((x) => x.fromNode === id);
    if (!count || !e) continue;
    const a = doc.nodes.find((n2) => n2.id === id), b = doc.nodes.find((n2) => n2.id === e.toNode);
    out.set(id, { count, side: e.fromSide ?? (a && b ? bestSides(a, b)[0] : "right") });
  }
  return out;
}
const FAR = 0.3;
const sameState = (a = {}, b = {}) => a.selected === b.selected && a.hovered === b.hovered && a.target === b.target && a.dim === b.dim && a.entering === b.entering && a.leaving === b.leaving;
const sameCard = (a, b) => {
  var _a2, _b, _c, _d;
  return a.node === b.node && a.nested === b.nested && a.inset === b.inset && !a.editor && !b.editor && ((_a2 = a.fold) == null ? void 0 : _a2.count) === ((_b = b.fold) == null ? void 0 : _b.count) && ((_c = a.fold) == null ? void 0 : _c.side) === ((_d = b.fold) == null ? void 0 : _d.side) && a.onUnfold === b.onUnfold && sameState(a.state, b.state);
};
const NodeCard = memo(function NodeCard2({ node, state, nested, editor, inset, fold, onUnfold }) {
  const media = node.type === "link" && isImagePath(node.url) || node.type === "file" && isImagePath(node.file);
  const ink = node.type === "text" ? node.ink : void 0;
  const plain = isPlain(node);
  const look = node.styleAttributes;
  const shape = node.type === "text" && !ink && !plain ? look == null ? void 0 : look.shape : void 0;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: "atlas-node atlas-node--" + node.type,
      "data-plain": plain || void 0,
      "data-nested": nested || void 0,
      "data-ink": ink ? "" : void 0,
      "data-shape": shape,
      "data-border": !plain && !ink ? look == null ? void 0 : look.border : void 0,
      "data-align": look == null ? void 0 : look.textAlign,
      "data-wrap": (look == null ? void 0 : look.wrap) || void 0,
      "data-entering": (state == null ? void 0 : state.entering) || void 0,
      "data-leaving": (state == null ? void 0 : state.leaving) || void 0,
      "data-id": node.id,
      "data-corner": handCorner(node.id),
      "data-color": node.color ? "" : void 0,
      "data-media": media || void 0,
      "data-selected": (state == null ? void 0 : state.selected) || void 0,
      "data-hovered": (state == null ? void 0 : state.hovered) || void 0,
      "data-target": (state == null ? void 0 : state.target) || void 0,
      "data-dim": (state == null ? void 0 : state.dim) || void 0,
      "data-editing": editor ? "" : void 0,
      "data-short": node.type === "text" && node.height <= 84 || void 0,
      "data-tiny": node.height < 48 || node.width < 105 || void 0,
      style: style(node),
      children: [
        shape === "diamond" && /* @__PURE__ */ jsx("svg", { className: "atlas-shape", viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M50,0.5 L99.5,50 L50,99.5 L0.5,50 Z" }) }),
        node.type === "group" ? /* @__PURE__ */ jsx("div", { className: "atlas-group-label", "data-empty": !editor && !node.label || void 0, children: editor ?? (node.label || " ") }) : ink ? /* @__PURE__ */ jsx(InkBody, { ink }) : plain && node.type === "text" ? /* @__PURE__ */ jsx("div", { className: "atlas-plain", children: editor ?? node.text }) : /* @__PURE__ */ jsx("div", { className: "atlas-body", "data-scroll": (state == null ? void 0 : state.selected) || void 0, style: inset ? { paddingBottom: inset } : void 0, children: editor ?? (node.type === "text" ? /* @__PURE__ */ jsx(Markdown, { text: node.text }) : node.type === "link" ? /* @__PURE__ */ jsx(LinkBody, { node }) : /* @__PURE__ */ jsx(FileBody, { node })) }),
        fold && /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-fold", "data-side": fold.side, "data-ui": true, "aria-label": `접힌 카드 ${fold.count}장 펼치기`, title: "펼치기", onClick: () => onUnfold == null ? void 0 : onUnfold(node.id), children: fold.count })
      ]
    }
  );
}, sameCard);
function useRoutes(nodes, edges) {
  return useMemo(() => {
    const byId = new Map(nodes.map((n2) => [n2.id, n2]));
    const out = /* @__PURE__ */ new Map();
    for (const e of edges) {
      const a = byId.get(e.fromNode), b = byId.get(e.toNode);
      if (a && b) out.set(e.id, routeEdge(a, b, e, nodes));
    }
    return out;
  }, [nodes, edges]);
}
const EdgeShape = memo(function EdgeShape2({ edge, path, selected, dim, entering }) {
  const color2 = cssColor(edge.color);
  const toArrow = (edge.toEnd ?? "arrow") === "arrow";
  const fromArrow = edge.fromEnd === "arrow";
  const look = edge.styleAttributes;
  const size = (look == null ? void 0 : look.weight) === "bold" ? 19 : (look == null ? void 0 : look.weight) === "thin" ? 11 : 14;
  const line = useMemo(() => handPath(path.d, edge.id), [path.d, edge.id]);
  return /* @__PURE__ */ jsxs(
    "g",
    {
      className: "atlas-edge",
      "data-edge": edge.id,
      "data-path": look == null ? void 0 : look.path,
      "data-weight": look == null ? void 0 : look.weight,
      "data-flow": (look == null ? void 0 : look.flow) || void 0,
      "data-entering": entering || void 0,
      "data-selected": selected || void 0,
      "data-dim": dim || void 0,
      style: { "--atlas-edge": color2 },
      children: [
        /* @__PURE__ */ jsx("path", { className: "atlas-edge-hit", d: path.d }),
        /* @__PURE__ */ jsx("path", { className: "atlas-edge-line", d: line, pathLength: entering && !(look == null ? void 0 : look.path) && !(look == null ? void 0 : look.flow) ? 1 : void 0 }),
        toArrow && /* @__PURE__ */ jsx("path", { className: "atlas-edge-arrow", d: handArrow(path.to, path.toDir, size, edge.id) }),
        fromArrow && /* @__PURE__ */ jsx("path", { className: "atlas-edge-arrow", d: handArrow(path.from, path.fromDir, size, edge.id + "<") })
      ]
    }
  );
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
  var _a2;
  const { nodes, edges, selectedNodes, selectedEdges, hovered, target, spotlight, editingId, renderEditor, editingEdgeId, renderEdgeEditor } = props;
  const routes = useRoutes(nodes, edges);
  const near = useMemo(() => {
    if (!spotlight) return void 0;
    const ids = /* @__PURE__ */ new Set([spotlight]);
    for (const e of edges) {
      if (e.fromNode === spotlight) ids.add(e.toNode);
      if (e.toNode === spotlight) ids.add(e.fromNode);
    }
    const spot = nodes.find((n2) => n2.id === spotlight);
    if (spot) {
      for (const n2 of nodes) if (n2 !== spot && contains(spot, n2)) ids.add(n2.id);
    }
    return ids;
  }, [spotlight, edges, nodes]);
  const { back, front } = useMemo(() => stackNodes(nodes), [nodes]);
  const sections = useMemo(() => {
    const groups = nodes.filter((n2) => n2.type === "group");
    return new Map(groups.map((n2) => [n2.id, groups.some((g) => g !== n2 && contains(g, n2) && !contains(n2, g))]));
  }, [nodes]);
  const insets = useMemo(() => props.fitText ? diagramInsets(nodes) : void 0, [nodes, props.fitText]);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  useFitText(props.fitText ? [backRef, frontRef] : void 0, nodes, editingId);
  const card = (n2) => {
    var _a3, _b;
    const editing = n2.id === editingId && renderEditor;
    return /* @__PURE__ */ jsx(
      NodeCard,
      {
        node: n2,
        nested: sections.get(n2.id),
        inset: insets == null ? void 0 : insets.get(n2.id),
        fold: (_a3 = props.folds) == null ? void 0 : _a3.get(n2.id),
        onUnfold: props.onUnfold,
        editor: editing ? renderEditor(n2) : void 0,
        state: {
          selected: (selectedNodes == null ? void 0 : selectedNodes.has(n2.id)) || spotlight === n2.id,
          hovered: hovered === n2.id,
          target: target === n2.id,
          entering: (_b = props.entering) == null ? void 0 : _b.has(n2.id),
          dim: near ? !near.has(n2.id) && n2.type !== "group" : void 0
        }
      },
      n2.id
    );
  };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("div", { ref: backRef, className: "atlas-layer atlas-layer--groups", children: back.map(card) }),
    /* @__PURE__ */ jsxs("svg", { className: "atlas-layer atlas-edges", "aria-hidden": "true", children: [
      edges.map((e) => {
        var _a3;
        const path = routes.get(e.id);
        if (!path) return null;
        const lit = !!spotlight && (e.fromNode === spotlight || e.toNode === spotlight);
        const dim = near ? !lit : void 0;
        return /* @__PURE__ */ jsx(EdgeShape, { edge: e, path, selected: (selectedEdges == null ? void 0 : selectedEdges.has(e.id)) || lit, dim, entering: (_a3 = props.entering) == null ? void 0 : _a3.has(e.id) }, e.id);
      }),
      props.svgOverlay
    ] }),
    /* @__PURE__ */ jsxs("div", { ref: frontRef, className: "atlas-layer atlas-layer--cards", children: [
      front.map(card),
      (_a2 = props.leaving) == null ? void 0 : _a2.map((n2) => /* @__PURE__ */ jsx(NodeCard, { node: n2, state: { leaving: true } }, "gone-" + n2.id))
    ] }),
    /* @__PURE__ */ jsx("div", { className: "atlas-layer atlas-layer--labels", children: edges.map((e) => {
      var _a3;
      const path = routes.get(e.id);
      if (!path) return null;
      const editing = e.id === editingEdgeId && renderEdgeEditor;
      if (!e.label && !editing) return null;
      return /* @__PURE__ */ jsx(
        "div",
        {
          className: "atlas-edge-label",
          "data-edge-label": e.id,
          "data-section": sections.has(e.fromNode) || sections.has(e.toNode) || void 0,
          "data-selected": (selectedEdges == null ? void 0 : selectedEdges.has(e.id)) || void 0,
          "data-entering": ((_a3 = props.entering) == null ? void 0 : _a3.has(e.id)) || void 0,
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
        latest.current({ kind: "zoom", factor, at: local(e), step: Math.abs(dy) >= 40 });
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
const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeOut = (t) => 1 - Math.pow(1 - t, 3.2);
class Glide {
  constructor(get, set) {
    __publicField(this, "frame", 0);
    __publicField(this, "goal");
    this.get = get;
    this.set = set;
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.goal = void 0;
  }
  /** 정해진 시간 안에 목표까지 갑니다. */
  to(target, ms = 420) {
    this.stop();
    if (reducedMotion()) return this.set(target);
    const from = this.get();
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.max(0, Math.min(1, (t - t0) / ms));
      this.set(mixCamera(from, target, easeOut(p)));
      if (p < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  /** 휠처럼 이어서 들어오는 목표를 뒤쫓습니다. next에는 지금 향하는 목표가 들어옵니다. */
  chase(next) {
    if (reducedMotion()) return this.set(next(this.get()));
    const goal = next(this.goal ?? this.get());
    this.stop();
    this.goal = goal;
    let last = performance.now();
    const step = (t) => {
      const p = 1 - Math.exp(-Math.max(1, t - last) / 55);
      last = t;
      const now = this.get();
      const near = Math.abs(goal.k / now.k - 1) < 2e-3 && Math.hypot(goal.x - now.x, goal.y - now.y) < 0.5;
      this.set(near ? goal : mixCamera(now, goal, p));
      if (near) this.goal = void 0;
      else this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  /** 손을 뗀 뒤 밀던 속도(px/ms)로 조금 더 미끄러집니다. */
  fling(vx, vy) {
    this.stop();
    if (Math.hypot(vx, vy) < 0.25 || reducedMotion()) return;
    let last = performance.now();
    const step = (t) => {
      const dt = Math.max(1, Math.min(40, t - last));
      last = t;
      const c = this.get();
      this.set({ ...c, x: c.x + vx * dt, y: c.y + vy * dt });
      const slow = Math.exp(-dt / 180);
      vx *= slow;
      vy *= slow;
      if (Math.hypot(vx, vy) > 0.02) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
}
class Speed {
  constructor() {
    __publicField(this, "marks", []);
  }
  add(p) {
    const t = performance.now();
    this.marks.push({ t, p });
    while (this.marks.length > 2 && t - this.marks[0].t > 90) this.marks.shift();
  }
  read() {
    const a = this.marks[0], b = this.marks[this.marks.length - 1];
    this.marks = [];
    if (!a || !b || b.t - a.t < 8 || performance.now() - b.t > 60) return { x: 0, y: 0 };
    return { x: (b.p.x - a.p.x) / (b.t - a.t), y: (b.p.y - a.p.y) / (b.t - a.t) };
  }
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
  const source = useMemo(() => typeof canvas === "string" ? parseCanvas(canvas).canvas : canvas, [canvas]);
  const [opened, setOpened] = useState(() => /* @__PURE__ */ new Set());
  const { data, folds } = useMemo(() => {
    const doc = opened.size ? { ...source, nodes: source.nodes.map((n2) => opened.has(n2.id) ? { ...n2, branchFolded: false } : n2) } : source;
    const { hidden, counts } = foldedNodes(doc);
    return { data: hidden.size ? { ...doc, nodes: doc.nodes.filter((n2) => !hidden.has(n2.id)) } : doc, folds: foldSides(doc, counts) };
  }, [source, opened]);
  const unfold = useCallback((id) => setOpened((s) => new Set(s).add(id)), []);
  const root = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const sizeRef = useRef(size);
  const [cam, setCamState] = useState({ x: 0, y: 0, k: 1 });
  const camRef = useRef(cam);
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
  const limit = (n2) => {
    const k = clamp(n2.k, limits.current.min, limits.current.max);
    if (k === n2.k) return n2;
    const v = sizeRef.current;
    const cx = (v.width / 2 - n2.x) / n2.k, cy = (v.height / 2 - n2.y) / n2.k;
    return { k, x: v.width / 2 - cx * k, y: v.height / 2 - cy * k };
  };
  const put = useCallback((c) => {
    camRef.current = c;
    setCamState(c);
  }, []);
  const [glide] = useState(() => new Glide(() => camRef.current, put));
  useEffect(() => () => glide.stop(), [glide]);
  const setCam = useCallback((next) => {
    glide.stop();
    put(limit(typeof next === "function" ? next(camRef.current) : next));
  }, []);
  const glideTo = (next) => glide.to(limit(next));
  const zoom = (c, factor, at2) => zoomAt(c, factor, at2, limits.current.min, limits.current.max);
  const fit = useCallback(
    (view = sizeRef.current, smooth = false) => {
      if (!bounds || !view.width) return;
      const c = fitBox(bounds, view, pad(view), maxFitZoom);
      if (smooth) glide.to(c);
      else {
        glide.stop();
        put(c);
      }
    },
    [bounds, maxFitZoom, glide, put]
  );
  const start = (view) => {
    const c = initialCamera == null ? void 0 : initialCamera(view, data);
    if (c) {
      glide.stop();
      put(c);
    } else fit(view);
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
    if (old.width) setCam((c) => ({ ...c, x: c.x + (s.width - old.width) / 2, y: c.y + (s.height - old.height) / 2 }));
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (sizeRef.current.width) start(sizeRef.current);
  }, [source]);
  const notify = useRef(onCameraChange);
  notify.current = onCameraChange;
  useEffect(() => {
    var _a2;
    if (size.width) (_a2 = notify.current) == null ? void 0 : _a2.call(notify, cam, size);
  }, [cam, size]);
  useWheel(
    root,
    (w) => {
      if (w.kind === "pan") setCam((c) => ({ ...c, x: c.x + w.dx, y: c.y + w.dy }));
      else if (w.step) glide.chase((c) => zoom(c, w.factor, w.at));
      else setCam((c) => zoom(c, w.factor, w.at));
    },
    wheelZoom
  );
  const pinch = useRef(new Pinch());
  const speed = useRef(new Speed());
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
    return data.nodes.find((n2) => n2.id === id);
  };
  useImperativeHandle(ref, () => ({
    camera: () => camRef.current,
    view: () => sizeRef.current,
    setCamera: setCam,
    fit: () => fit(void 0, true),
    frame(box, options) {
      const v = sizeRef.current;
      if (v.width) glideTo(fitBox(box, v, (options == null ? void 0 : options.padding) ?? pad(v), (options == null ? void 0 : options.maxZoom) ?? maxZoom));
    },
    focusNode(id) {
      const node = data.nodes.find((n2) => n2.id === id);
      if (node) glideTo(focusCamera(node));
    },
    zoomBy(factor, at2) {
      const v = sizeRef.current;
      glideTo(zoom(camRef.current, factor, at2 ?? { x: v.width / 2, y: v.height / 2 }));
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
        glide.stop();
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
        speed.current.add(p);
      },
      onPointerUp: (e) => {
        const d = drag.current;
        pinch.current.up(e.pointerId);
        drag.current = null;
        if ((d == null ? void 0 : d.moved) && d.id === e.pointerId) {
          const v = speed.current.read();
          glide.fling(v.x, v.y);
        }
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
        if (node) glideTo(focusCamera(node));
        else glideTo(zoom(camRef.current, 1.6, local(e)));
      },
      onKeyDown: (e) => {
        onKeyDown == null ? void 0 : onKeyDown(e);
        if (e.defaultPrevented || e.target !== e.currentTarget) return;
        const step = 80;
        if (e.key === "ArrowLeft") setCam((c) => ({ ...c, x: c.x + step }));
        else if (e.key === "ArrowRight") setCam((c) => ({ ...c, x: c.x - step }));
        else if (e.key === "ArrowUp") setCam((c) => ({ ...c, y: c.y + step }));
        else if (e.key === "ArrowDown") setCam((c) => ({ ...c, y: c.y - step }));
        else if (e.key === "+" || e.key === "=") glideTo(zoom(camRef.current, 1.25, center2()));
        else if (e.key === "-") glideTo(zoom(camRef.current, 0.8, center2()));
        else if (e.key === "0") fit(void 0, true);
        else if (e.key === "Escape") setFocus(void 0);
        else return;
        e.preventDefault();
      },
      children: [
        /* @__PURE__ */ jsx(
          "div",
          {
            className: "atlas-world",
            "data-far": cam.k < FAR || void 0,
            style: { transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`, "--atlas-k": cam.k, visibility: size.width ? void 0 : "hidden" },
            children: /* @__PURE__ */ jsx(Scene, { nodes: data.nodes, edges: data.edges, spotlight: focused, fitText, folds, onUnfold: unfold })
          }
        ),
        controls && /* @__PURE__ */ jsxs("div", { className: "atlas-view-controls", "data-ui": true, onPointerDown: (e) => e.stopPropagation(), children: [
          /* @__PURE__ */ jsx("button", { type: "button", "aria-label": "축소", onClick: () => glideTo(zoom(camRef.current, 0.8, center2())), children: "−" }),
          /* @__PURE__ */ jsxs("button", { type: "button", "aria-label": "전체 보기", onClick: () => fit(void 0, true), children: [
            Math.round(cam.k * 100),
            "%"
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", "aria-label": "확대", onClick: () => glideTo(zoom(camRef.current, 1.25, center2())), children: "+" })
        ] }),
        children
      ]
    }
  ) });
});
export {
  overlaps as $,
  toScreen as A,
  routeEdge as B,
  CARD as C,
  center as D,
  anchor as E,
  FONTS as F,
  Glide as G,
  looseCurve as H,
  AssetsContext as I,
  Scene as J,
  inkPath as K,
  LAYOUTS as L,
  FAR as M,
  arrange as N,
  distribute as O,
  PRESET_COLORS as P,
  align as Q,
  toWorld as R,
  Speed as S,
  gridBackground as T,
  growSections as U,
  nearestSide as V,
  snapResize as W,
  styleNode as X,
  snapMove as Y,
  sectionAt as Z,
  contains as _,
  sizeForText as a,
  sizeForNode as a0,
  fromOutline as a1,
  styleEdge as a2,
  colorBranches as a3,
  layoutTree as a4,
  pointIn as a5,
  sideFor as a6,
  nextSpot as a7,
  OPPOSITE as a8,
  readingOrder as a9,
  placeNode as aA,
  renderMarkdown as aB,
  roundedPath as aC,
  runAgentTool as aD,
  stackNodes as aE,
  tidyNew as aF,
  toOutline as aG,
  useRoutes as aH,
  visibleBox as aI,
  serializeCanvas as aa,
  parseCanvas as ab,
  AGENT_TOOLS as ac,
  CanvasError as ad,
  CanvasView as ae,
  DRAW_TOOL as af,
  IMAGE_TOOL as ag,
  MAGNET as ah,
  MAX_ZOOM as ai,
  MIN_SIZE as aj,
  MIN_ZOOM as ak,
  NodeCard as al,
  SIDES as am,
  bestSides as an,
  childrenMap as ao,
  clamp as ap,
  describeMap as aq,
  diagramInsets as ar,
  emptyCanvas as as,
  freeSpot as at,
  handArrow as au,
  handCorner as av,
  handPath as aw,
  handSeed as ax,
  highlight as ay,
  mixCamera as az,
  boundsOf as b,
  childrenOf as c,
  descendants as d,
  easeOut as e,
  foldedNodes as f,
  groupBox as g,
  isInk as h,
  isImagePath as i,
  cssColor as j,
  isPlain as k,
  fontSizeOf as l,
  moveSet as m,
  newId as n,
  nodeText as o,
  nodeTitle as p,
  COLOR_NAMES as q,
  reducedMotion as r,
  snapToGrid as s,
  Pinch as t,
  fitBox as u,
  useSize as v,
  useWheel as w,
  GRID as x,
  foldSides as y,
  zoomAt as z
};
