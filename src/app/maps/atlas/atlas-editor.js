var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { useSyncExternalStore, useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } from "react";
import { n as newId, g as groupBox, s as snapToGrid, c as childrenOf, b as boundsOf, i as isImagePath, o as overlaps, a as cssColor, d as nodeText, e as nodeTitle, P as PRESET_COLORS, C as COLOR_NAMES, f as Pinch, h as fitBox, u as useSize, j as useWheel, z as zoomAt, t as toScreen, k as anchor, l as looseCurve, A as AssetsContext, S as Scene, m as arrange, p as distribute, q as align, r as toWorld, v as gridBackground, w as moveSet, O as OPPOSITE, x as nearestSide, y as snapResize, B as snapMove, D as contains, E as pointIn } from "./atlas-shared.js";
const EMPTY = /* @__PURE__ */ new Set();
const HISTORY_LIMIT = 200;
class EditorStore {
  constructor(doc) {
    __publicField(this, "state");
    __publicField(this, "past", []);
    __publicField(this, "future", []);
    __publicField(this, "snapshot");
    __publicField(this, "listeners", /* @__PURE__ */ new Set());
    __publicField(this, "onChange");
    __publicField(this, "subscribe", (fn) => {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    });
    __publicField(this, "get", () => this.state);
    this.state = {
      doc,
      selectedNodes: EMPTY,
      selectedEdges: EMPTY,
      cam: { x: 0, y: 0, k: 1 },
      view: { width: 0, height: 0 },
      tool: "select",
      canUndo: false,
      canRedo: false
    };
  }
  set(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }
  get doc() {
    return this.state.doc;
  }
  get inTransaction() {
    return !!this.snapshot;
  }
  /** 기록에 남기는 변경 */
  commit(next, patch = {}) {
    var _a;
    if (next === this.state.doc) return;
    if (!this.snapshot) {
      this.past.push(this.state.doc);
      if (this.past.length > HISTORY_LIMIT) this.past.shift();
      this.future = [];
    }
    this.set({ ...patch, doc: next, ...this.flags() });
    if (!this.snapshot) (_a = this.onChange) == null ? void 0 : _a.call(this, next);
  }
  begin() {
    if (!this.snapshot) this.snapshot = this.state.doc;
  }
  /** 진행 중인 변경을 화면에만 보여 줍니다. */
  preview(next, patch = {}) {
    this.set({ ...patch, doc: next });
  }
  end() {
    var _a;
    const start = this.snapshot;
    this.snapshot = void 0;
    if (!start || start === this.state.doc) return;
    this.past.push(start);
    if (this.past.length > HISTORY_LIMIT) this.past.shift();
    this.future = [];
    this.set(this.flags());
    (_a = this.onChange) == null ? void 0 : _a.call(this, this.state.doc);
  }
  cancel() {
    const start = this.snapshot;
    this.snapshot = void 0;
    if (start) this.set({ doc: start });
  }
  undo() {
    var _a;
    if (this.snapshot) this.end();
    const prev = this.past.pop();
    if (!prev) return;
    this.future.push(this.state.doc);
    this.set({ doc: prev, editing: void 0, ...this.flags(), ...this.pruneSelection(prev) });
    (_a = this.onChange) == null ? void 0 : _a.call(this, prev);
  }
  /** 방금 한 일을 되돌리되 다시 실행할 거리로 남기지 않습니다. 비워 둔 새 카드를 치울 때 씁니다. */
  discard() {
    const before = this.future.length;
    this.undo();
    if (this.future.length > before) {
      this.future.pop();
      this.set(this.flags());
    }
  }
  redo() {
    var _a;
    const next = this.future.pop();
    if (!next) return;
    this.past.push(this.state.doc);
    this.set({ doc: next, editing: void 0, ...this.flags(), ...this.pruneSelection(next) });
    (_a = this.onChange) == null ? void 0 : _a.call(this, next);
  }
  /** 바깥에서 파일이 바뀌었을 때 기록을 비우고 새로 시작합니다. */
  reset(doc) {
    this.past = [];
    this.future = [];
    this.snapshot = void 0;
    this.set({ doc, selectedNodes: EMPTY, selectedEdges: EMPTY, editing: void 0, ...this.flags() });
  }
  flags() {
    return { canUndo: this.past.length > 0 || !!this.snapshot, canRedo: this.future.length > 0 };
  }
  pruneSelection(doc) {
    const ids = new Set(doc.nodes.map((n) => n.id));
    const eids = new Set(doc.edges.map((e) => e.id));
    return {
      selectedNodes: new Set([...this.state.selectedNodes].filter((id) => ids.has(id))),
      selectedEdges: new Set([...this.state.selectedEdges].filter((id) => eids.has(id)))
    };
  }
  // 선택
  select(nodes = [], edges = []) {
    const n = new Set(nodes), e = new Set(edges);
    this.set({ selectedNodes: n.size ? n : EMPTY, selectedEdges: e.size ? e : EMPTY });
  }
  toggleNode(id) {
    const next = new Set(this.state.selectedNodes);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.set({ selectedNodes: next, selectedEdges: EMPTY });
  }
  get selectedNodeList() {
    return this.state.doc.nodes.filter((n) => this.state.selectedNodes.has(n.id));
  }
  node(id) {
    return id ? this.state.doc.nodes.find((n) => n.id === id) : void 0;
  }
  // 문서 바꾸기
  updateNodes(fn, ids = this.state.selectedNodes, record = true) {
    const doc = this.state.doc;
    const nodes = doc.nodes.map((n) => ids.has(n.id) ? fn(n) ?? n : n);
    const next = { ...doc, nodes };
    if (record) this.commit(next);
    else this.preview(next);
  }
  updateEdges(fn, ids = this.state.selectedEdges) {
    const doc = this.state.doc;
    this.commit({ ...doc, edges: doc.edges.map((e) => ids.has(e.id) ? fn(e) : e) });
  }
  addNode(node, opts = {}) {
    const doc = this.state.doc;
    const nodes = node.type === "group" ? [node, ...doc.nodes] : [...doc.nodes, node];
    this.commit(
      { ...doc, nodes },
      {
        selectedNodes: opts.select === false ? this.state.selectedNodes : /* @__PURE__ */ new Set([node.id]),
        selectedEdges: EMPTY,
        editing: opts.edit ? { kind: "node", id: node.id, fresh: true } : void 0
      }
    );
  }
  addEdge(edge) {
    const doc = this.state.doc;
    const exists = doc.edges.find((e) => e.fromNode === edge.fromNode && e.toNode === edge.toNode && e.fromSide === edge.fromSide && e.toSide === edge.toSide);
    if (exists) return exists.id;
    const full = { id: newId(), ...edge };
    this.commit({ ...doc, edges: [...doc.edges, full] });
    return full.id;
  }
  deleteSelection() {
    const { selectedNodes, selectedEdges, doc } = this.state;
    if (!selectedNodes.size && !selectedEdges.size) return;
    this.commit(
      {
        ...doc,
        nodes: doc.nodes.filter((n) => !selectedNodes.has(n.id)),
        edges: doc.edges.filter((e) => !selectedEdges.has(e.id) && !selectedNodes.has(e.fromNode) && !selectedNodes.has(e.toNode))
      },
      { selectedNodes: EMPTY, selectedEdges: EMPTY, editing: void 0 }
    );
  }
  /** 고른 카드를 감싸는 그룹을 만듭니다. 아무것도 고르지 않았으면 화면 가운데에 빈 그룹을 둡니다. */
  groupSelection(at) {
    const ids = [...this.state.selectedNodes];
    const box = groupBox(this.state.doc.nodes, ids) ?? (() => {
      const c = at ?? this.viewCenter();
      return { x: snapToGrid(c.x - 300), y: snapToGrid(c.y - 200), width: 600, height: 400 };
    })();
    const group = { id: newId(), type: "group", label: "", ...box };
    this.addNode(group);
    this.set({ editing: { kind: "node", id: group.id, fresh: true } });
    return group;
  }
  ungroup() {
    const groups = this.selectedNodeList.filter((n) => n.type === "group");
    if (!groups.length) return;
    const doc = this.state.doc;
    const ids = new Set(groups.map((g) => g.id));
    const children = groups.flatMap((g) => childrenOf(g, doc.nodes)).map((n) => n.id);
    this.commit(
      { ...doc, nodes: doc.nodes.filter((n) => !ids.has(n.id)), edges: doc.edges.filter((e) => !ids.has(e.fromNode) && !ids.has(e.toNode)) },
      { selectedNodes: new Set(children), selectedEdges: EMPTY }
    );
  }
  /** 카드와 연결을 새 ID로 복제해서 붙입니다. 붙인 카드를 고릅니다. */
  insert(nodes, edges, at) {
    if (!nodes.length) return;
    const box = boundsOf(nodes);
    const target = at ?? { x: box.x + 40, y: box.y + 40 };
    const dx = snapToGrid(target.x - box.x), dy = snapToGrid(target.y - box.y);
    const ids = new Map(nodes.map((n) => [n.id, newId()]));
    const fresh = nodes.map((n) => ({ ...n, id: ids.get(n.id), x: n.x + dx, y: n.y + dy }));
    const links = edges.filter((e) => ids.has(e.fromNode) && ids.has(e.toNode)).map((e) => ({ ...e, id: newId(), fromNode: ids.get(e.fromNode), toNode: ids.get(e.toNode) }));
    const doc = this.state.doc;
    const groups = fresh.filter((n) => n.type === "group");
    const rest = fresh.filter((n) => n.type !== "group");
    this.commit({ ...doc, nodes: [...groups, ...doc.nodes, ...rest], edges: [...doc.edges, ...links] }, { selectedNodes: new Set(fresh.map((n) => n.id)), selectedEdges: EMPTY });
  }
  viewCenter() {
    const { cam, view } = this.state;
    return { x: (view.width / 2 - cam.x) / cam.k, y: (view.height / 2 - cam.y) / cam.k };
  }
}
function useEditorState(store) {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
const CARD = { width: 260, height: 60 };
const CLIP = "atlas/clipboard";
function sizeForText(text) {
  const lines = text.split("\n");
  const longest = Math.max(...lines.map((l) => [...l].reduce((w, ch) => w + (/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(ch) ? 16 : 9), 0)));
  const width = Math.min(520, Math.max(CARD.width, snapToGrid(longest + 40)));
  const perLine = Math.max(1, Math.floor((width - 36) / 12));
  const rows = lines.reduce((r, l) => r + Math.max(1, Math.ceil([...l].length / perLine)), 0);
  return { width, height: Math.max(CARD.height, snapToGrid(rows * 26 + 30)) };
}
function textNode(at, text = "", size) {
  const s = text ? sizeForText(text) : CARD;
  return { id: newId(), type: "text", text, x: snapToGrid(at.x - s.width / 2), y: snapToGrid(at.y - s.height / 2), ...s };
}
function linkNode(at, url) {
  const image = isImagePath(url);
  const s = image ? { width: 400, height: 300 } : { width: 400, height: 120 };
  return { id: newId(), type: "link", url, x: snapToGrid(at.x - s.width / 2), y: snapToGrid(at.y - s.height / 2), ...s };
}
async function imageSize(src) {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
  } catch {
    return { width: 400, height: 300 };
  }
  const w = img.naturalWidth || 400, h = img.naturalHeight || 300;
  const scale = Math.min(1, 480 / w, 480 / h);
  return { width: Math.max(40, Math.round(w * scale)), height: Math.max(30, Math.round(h * scale)) };
}
function isUrl(text) {
  return /^https?:\/\/\S+$/i.test(text.trim());
}
function toClipboard(doc, ids) {
  const nodes = doc.nodes.filter((n) => ids.has(n.id));
  const edges = doc.edges.filter((e) => ids.has(e.fromNode) && ids.has(e.toNode));
  return JSON.stringify({ type: CLIP, nodes, edges });
}
function fromClipboard(text) {
  if (!text.trimStart().startsWith("{")) return;
  try {
    const data = JSON.parse(text);
    if ((data.type === CLIP || Array.isArray(data.nodes)) && Array.isArray(data.nodes)) return { nodes: data.nodes, edges: Array.isArray(data.edges) ? data.edges : [] };
  } catch {
    return;
  }
}
function nextSpot(nodes, from, side, size = CARD) {
  const gap = 80;
  const spot = { width: size.width, height: size.height, x: 0, y: 0 };
  if (side === "right") Object.assign(spot, { x: from.x + from.width + gap, y: from.y });
  if (side === "left") Object.assign(spot, { x: from.x - gap - size.width, y: from.y });
  if (side === "bottom") Object.assign(spot, { x: from.x, y: from.y + from.height + gap });
  if (side === "top") Object.assign(spot, { x: from.x, y: from.y - gap - size.height });
  const vertical = side === "left" || side === "right";
  for (let i = 0; i < 40; i++) {
    const hit = nodes.find((n) => n.type !== "group" && overlaps(n, { ...spot, x: spot.x - 10, y: spot.y - 10, width: spot.width + 20, height: spot.height + 20 }));
    if (!hit) break;
    if (vertical) spot.y = hit.y + hit.height + 40;
    else spot.x = hit.x + hit.width + 40;
  }
  return { x: snapToGrid(spot.x), y: snapToGrid(spot.y) };
}
function download(name, text, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2e3);
}
const base = (props) => ({
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  ...props
});
const Icon = {
  Pointer: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M5 3.5 18.5 10l-6.2 1.7L9.6 18z" }) }),
  Hand: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6M14 10.5V6.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.6a5 5 0 0 1-3.8-1.8L4 14.3a1.5 1.5 0 0 1 2.3-1.9L8 14" }) }),
  Card: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3.5", y: "5", width: "17", height: "14", rx: "3" }),
    /* @__PURE__ */ jsx("path", { d: "M7.5 10h9M7.5 14h5" })
  ] }),
  Group: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3", y: "6", width: "18", height: "14", rx: "3", strokeDasharray: "3 2.6" }),
    /* @__PURE__ */ jsx("path", { d: "M3.5 3.5h7" })
  ] }),
  Ungroup: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3", y: "3", width: "10", height: "9", rx: "2" }),
    /* @__PURE__ */ jsx("rect", { x: "11", y: "12", width: "10", height: "9", rx: "2", strokeDasharray: "3 2.6" })
  ] }),
  Image: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3.5", y: "4.5", width: "17", height: "15", rx: "3" }),
    /* @__PURE__ */ jsx("circle", { cx: "9", cy: "10", r: "1.6" }),
    /* @__PURE__ */ jsx("path", { d: "m20 16-4.5-4.5L6 19.5" })
  ] }),
  Link: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" }),
    /* @__PURE__ */ jsx("path", { d: "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" })
  ] }),
  Undo: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M9 14 4 9l5-5" }),
    /* @__PURE__ */ jsx("path", { d: "M4 9h10a6 6 0 0 1 0 12h-3" })
  ] }),
  Redo: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "m15 14 5-5-5-5" }),
    /* @__PURE__ */ jsx("path", { d: "M20 9H10a6 6 0 0 0 0 12h3" })
  ] }),
  Trash: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" }) }),
  Pencil: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" }),
    /* @__PURE__ */ jsx("path", { d: "m13.5 6.5 4 4" })
  ] }),
  Palette: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3a1.8 1.8 0 0 1 1.4-3H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" }),
    /* @__PURE__ */ jsx("circle", { cx: "7.5", cy: "11", r: "1.1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "10", cy: "7", r: "1.1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "15", cy: "7.5", r: "1.1", fill: "currentColor" })
  ] }),
  AlignLeft: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M4 3v18" }),
    /* @__PURE__ */ jsx("rect", { x: "7", y: "6", width: "12", height: "4", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "7", y: "14", width: "7", height: "4", rx: "1" })
  ] }),
  AlignCenter: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M12 3v18" }),
    /* @__PURE__ */ jsx("rect", { x: "5", y: "6", width: "14", height: "4", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "8", y: "14", width: "8", height: "4", rx: "1" })
  ] }),
  AlignRight: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M20 3v18" }),
    /* @__PURE__ */ jsx("rect", { x: "5", y: "6", width: "12", height: "4", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "10", y: "14", width: "7", height: "4", rx: "1" })
  ] }),
  AlignTop: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M3 4h18" }),
    /* @__PURE__ */ jsx("rect", { x: "6", y: "7", width: "4", height: "12", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "14", y: "7", width: "4", height: "7", rx: "1" })
  ] }),
  AlignMiddle: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M3 12h18" }),
    /* @__PURE__ */ jsx("rect", { x: "6", y: "5", width: "4", height: "14", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "14", y: "8", width: "4", height: "8", rx: "1" })
  ] }),
  AlignBottom: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M3 20h18" }),
    /* @__PURE__ */ jsx("rect", { x: "6", y: "5", width: "4", height: "12", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "14", y: "10", width: "4", height: "7", rx: "1" })
  ] }),
  SpreadX: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M3 4v16M21 4v16" }),
    /* @__PURE__ */ jsx("rect", { x: "9", y: "8", width: "6", height: "8", rx: "1" })
  ] }),
  SpreadY: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M4 3h16M4 21h16" }),
    /* @__PURE__ */ jsx("rect", { x: "8", y: "9", width: "8", height: "6", rx: "1" })
  ] }),
  Row: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "2.5", y: "8", width: "5", height: "8", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "9.5", y: "8", width: "5", height: "8", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "16.5", y: "8", width: "5", height: "8", rx: "1" })
  ] }),
  Column: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "8", y: "2.5", width: "8", height: "5", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "8", y: "9.5", width: "8", height: "5", rx: "1" }),
    /* @__PURE__ */ jsx("rect", { x: "8", y: "16.5", width: "8", height: "5", rx: "1" })
  ] }),
  ZoomIn: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M12 5v14M5 12h14" }) }),
  ZoomOut: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M5 12h14" }) }),
  Fit: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" }) }),
  Map: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2.5" }),
    /* @__PURE__ */ jsx("rect", { x: "11", y: "11", width: "7", height: "6", rx: "1" })
  ] }),
  Search: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "11", cy: "11", r: "6.5" }),
    /* @__PURE__ */ jsx("path", { d: "m16 16 4.5 4.5" })
  ] }),
  Help: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "9" }),
    /* @__PURE__ */ jsx("path", { d: "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6v.6" }),
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "17", r: ".6", fill: "currentColor" })
  ] }),
  Grid: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "6", cy: "6", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "6", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "18", cy: "6", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "6", cy: "12", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "18", cy: "12", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "6", cy: "18", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "18", r: "1", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "18", cy: "18", r: "1", fill: "currentColor" })
  ] }),
  ArrowRight: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 12h15M14 7l5 5-5 5" }) }),
  ArrowLeft: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M20 12H5M10 7l-5 5 5 5" }) }),
  ArrowBoth: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" }) }),
  Line: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 12h16" }) }),
  Swap: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 8h14l-3-3M20 16H6l3 3" }) }),
  Copy: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "8", y: "8", width: "12", height: "12", rx: "2.5" }),
    /* @__PURE__ */ jsx("path", { d: "M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" })
  ] }),
  More: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "5.5", cy: "12", r: "1.2", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "1.2", fill: "currentColor" }),
    /* @__PURE__ */ jsx("circle", { cx: "18.5", cy: "12", r: "1.2", fill: "currentColor" })
  ] }),
  Close: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M6 6l12 12M18 6 6 18" }) }),
  Plus: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M12 5v14M5 12h14" }) }),
  Sun: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "4" }),
    /* @__PURE__ */ jsx("path", { d: "M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" })
  ] }),
  Moon: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" }) }),
  Menu: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 7h16M4 12h16M4 17h16" }) }),
  Download: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M12 4v11M7 10l5 5 5-5M5 20h14" }) }),
  Upload: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M12 20V9M7 14l5-5 5 5M5 4h14" }) }),
  Folder: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" }) }),
  Send: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M21 3 10 14M21 3l-7 18-4-7-7-4z" }) }),
  Gear: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "3" }),
    /* @__PURE__ */ jsx("path", { d: "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" })
  ] })
};
function Btn({
  label,
  onClick,
  active,
  disabled,
  children,
  shortcut,
  className
}) {
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      className: "atlas-btn" + (className ? " " + className : ""),
      "aria-label": label,
      title: shortcut ? `${label} (${shortcut})` : label,
      "data-active": active || void 0,
      disabled,
      onClick,
      children
    }
  );
}
function Swatches({ value, onPick }) {
  const custom = useRef(null);
  const isCustom = !!value && !/^[1-6]$/.test(value);
  return /* @__PURE__ */ jsxs("div", { className: "atlas-swatches", role: "group", "aria-label": "색", children: [
    /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-swatch atlas-swatch--none", "aria-label": "색 없음", "data-active": !value || void 0, onClick: () => onPick(void 0) }),
    PRESET_COLORS.map((c) => /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        className: "atlas-swatch",
        "aria-label": COLOR_NAMES[c],
        "data-active": value === c || void 0,
        style: { background: cssColor(c) },
        onClick: () => onPick(c)
      },
      c
    )),
    /* @__PURE__ */ jsx("label", { className: "atlas-swatch atlas-swatch--custom", "data-active": isCustom || void 0, "aria-label": "직접 고르기", style: isCustom ? { background: value } : void 0, children: /* @__PURE__ */ jsx("input", { ref: custom, type: "color", value: isCustom ? value : "#4f6bed", onChange: (e) => onPick(e.target.value) }) })
  ] });
}
function Toolbar(props) {
  return /* @__PURE__ */ jsxs("div", { className: "atlas-toolbar", "data-ui": true, children: [
    /* @__PURE__ */ jsx(Btn, { label: "선택", shortcut: "V", active: props.tool === "select", onClick: () => props.setTool("select"), children: /* @__PURE__ */ jsx(Icon.Pointer, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "화면 옮기기", shortcut: "H 또는 스페이스", active: props.tool === "hand", onClick: () => props.setTool("hand"), children: /* @__PURE__ */ jsx(Icon.Hand, {}) }),
    /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
    /* @__PURE__ */ jsx(Btn, { label: "카드 추가", shortcut: "N", onClick: props.onCard, children: /* @__PURE__ */ jsx(Icon.Card, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "그룹 만들기", shortcut: "⌘G", onClick: props.onGroup, children: /* @__PURE__ */ jsx(Icon.Group, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "그림 넣기", onClick: props.onImage, children: /* @__PURE__ */ jsx(Icon.Image, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "링크 카드", onClick: props.onLink, children: /* @__PURE__ */ jsx(Icon.Link, {}) }),
    /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
    /* @__PURE__ */ jsx(Btn, { label: "실행 취소", shortcut: "⌘Z", disabled: !props.canUndo, onClick: props.onUndo, children: /* @__PURE__ */ jsx(Icon.Undo, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "다시 실행", shortcut: "⇧⌘Z", disabled: !props.canRedo, onClick: props.onRedo, children: /* @__PURE__ */ jsx(Icon.Redo, {}) })
  ] });
}
function ZoomControls(props) {
  return /* @__PURE__ */ jsxs("div", { className: "atlas-zoom", "data-ui": true, children: [
    /* @__PURE__ */ jsx(Btn, { label: "축소", shortcut: "⌘−", onClick: () => props.onZoom(1 / 1.25), children: /* @__PURE__ */ jsx(Icon.ZoomOut, {}) }),
    /* @__PURE__ */ jsxs("button", { type: "button", className: "atlas-btn atlas-zoom-value", title: "100%로 (⌘0)", onClick: props.onReset, children: [
      Math.round(props.k * 100),
      "%"
    ] }),
    /* @__PURE__ */ jsx(Btn, { label: "확대", shortcut: "⌘+", onClick: () => props.onZoom(1.25), children: /* @__PURE__ */ jsx(Icon.ZoomIn, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "전체 보기", shortcut: "⇧1", onClick: props.onFit, children: /* @__PURE__ */ jsx(Icon.Fit, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "미니맵", active: props.minimap, onClick: props.onMinimap, className: "atlas-hide-narrow", children: /* @__PURE__ */ jsx(Icon.Map, {}) })
  ] });
}
function SelectionBar(props) {
  const [panel, setPanel] = useState();
  const { nodes, edges } = props;
  const items = [...nodes, ...edges];
  const color = items.length && items.every((i) => i.color === items[0].color) ? items[0].color : void 0;
  const edge = !nodes.length && edges.length === 1 ? edges[0] : void 0;
  const ends = edge ? `${edge.fromEnd ?? "none"}-${edge.toEnd ?? "arrow"}` : "";
  useEffect(() => setPanel(void 0), [items.length]);
  return /* @__PURE__ */ jsxs("div", { className: "atlas-selbar", "data-ui": true, "data-below": props.below || void 0, style: { left: props.at.x, top: props.at.y }, onPointerDown: (e) => e.stopPropagation(), children: [
    panel === "color" && /* @__PURE__ */ jsx("div", { className: "atlas-popover", children: /* @__PURE__ */ jsx(Swatches, { value: color, onPick: props.onColor }) }),
    panel === "align" && /* @__PURE__ */ jsxs("div", { className: "atlas-popover atlas-popover--grid", children: [
      /* @__PURE__ */ jsx(Btn, { label: "왼쪽 맞춤", onClick: () => props.onAlign("left"), children: /* @__PURE__ */ jsx(Icon.AlignLeft, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "가로 가운데 맞춤", onClick: () => props.onAlign("center"), children: /* @__PURE__ */ jsx(Icon.AlignCenter, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "오른쪽 맞춤", onClick: () => props.onAlign("right"), children: /* @__PURE__ */ jsx(Icon.AlignRight, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "가로로 한 줄", onClick: () => props.onArrange("x"), children: /* @__PURE__ */ jsx(Icon.Row, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "위 맞춤", onClick: () => props.onAlign("top"), children: /* @__PURE__ */ jsx(Icon.AlignTop, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "세로 가운데 맞춤", onClick: () => props.onAlign("middle"), children: /* @__PURE__ */ jsx(Icon.AlignMiddle, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "아래 맞춤", onClick: () => props.onAlign("bottom"), children: /* @__PURE__ */ jsx(Icon.AlignBottom, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "세로로 한 줄", onClick: () => props.onArrange("y"), children: /* @__PURE__ */ jsx(Icon.Column, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "가로 간격 같게", disabled: nodes.length < 3, onClick: () => props.onDistribute("x"), children: /* @__PURE__ */ jsx(Icon.SpreadX, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "세로 간격 같게", disabled: nodes.length < 3, onClick: () => props.onDistribute("y"), children: /* @__PURE__ */ jsx(Icon.SpreadY, {}) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "atlas-selbar-row", children: [
      /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", "aria-label": "색", title: "색 (⌥1부터 ⌥6)", "data-active": panel === "color" || void 0, onClick: () => setPanel(panel === "color" ? void 0 : "color"), children: /* @__PURE__ */ jsx("span", { className: "atlas-dot", style: { background: cssColor(color) ?? "transparent" }, "data-empty": !color || void 0 }) }),
      edge && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
        /* @__PURE__ */ jsx(Btn, { label: "화살표 한쪽", active: ends === "none-arrow", onClick: () => props.onEnds("none", "arrow"), children: /* @__PURE__ */ jsx(Icon.ArrowRight, {}) }),
        /* @__PURE__ */ jsx(Btn, { label: "화살표 양쪽", active: ends === "arrow-arrow", onClick: () => props.onEnds("arrow", "arrow"), children: /* @__PURE__ */ jsx(Icon.ArrowBoth, {}) }),
        /* @__PURE__ */ jsx(Btn, { label: "화살표 없음", active: ends === "none-none", onClick: () => props.onEnds("none", "none"), children: /* @__PURE__ */ jsx(Icon.Line, {}) }),
        /* @__PURE__ */ jsx(Btn, { label: "방향 바꾸기", onClick: props.onSwap, children: /* @__PURE__ */ jsx(Icon.Swap, {}) })
      ] }),
      nodes.length > 1 && /* @__PURE__ */ jsx(Btn, { label: "정렬", active: panel === "align", onClick: () => setPanel(panel === "align" ? void 0 : "align"), children: /* @__PURE__ */ jsx(Icon.AlignLeft, {}) }),
      props.onGroup && /* @__PURE__ */ jsx(Btn, { label: "그룹으로 묶기", shortcut: "⌘G", onClick: props.onGroup, children: /* @__PURE__ */ jsx(Icon.Group, {}) }),
      props.onUngroup && /* @__PURE__ */ jsx(Btn, { label: "그룹 풀기", shortcut: "⇧⌘G", onClick: props.onUngroup, children: /* @__PURE__ */ jsx(Icon.Ungroup, {}) }),
      props.onEdit && /* @__PURE__ */ jsx(Btn, { label: edge ? "이름표 쓰기" : "고쳐 쓰기", shortcut: "Enter", onClick: props.onEdit, children: /* @__PURE__ */ jsx(Icon.Pencil, {}) }),
      nodes.length > 0 && /* @__PURE__ */ jsx(Btn, { label: "복제", shortcut: "⌘D", onClick: props.onDuplicate, children: /* @__PURE__ */ jsx(Icon.Copy, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "지우기", shortcut: "Delete", onClick: props.onDelete, children: /* @__PURE__ */ jsx(Icon.Trash, {}) })
    ] })
  ] });
}
function Minimap({ nodes, cam, view, onJump }) {
  const W = 200, H = 130;
  const visible = { x: -cam.x / cam.k, y: -cam.y / cam.k, width: view.width / cam.k, height: view.height / cam.k };
  const all = boundsOf([...nodes, visible]);
  const pad = Math.max(all.width, all.height) * 0.05;
  const box = { x: all.x - pad, y: all.y - pad, width: all.width + pad * 2, height: all.height + pad * 2 };
  const scale = Math.min(W / box.width, H / box.height);
  const ox = (W - box.width * scale) / 2 - box.x * scale, oy = (H - box.height * scale) / 2 - box.y * scale;
  const dragging = useRef(false);
  const jump = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    onJump({ x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale });
  };
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className: "atlas-minimap atlas-hide-narrow",
      "data-ui": true,
      width: W,
      height: H,
      onPointerDown: (e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = true;
        jump(e);
      },
      onPointerMove: (e) => dragging.current && jump(e),
      onPointerUp: () => dragging.current = false,
      children: [
        nodes.map((n) => /* @__PURE__ */ jsx(
          "rect",
          {
            x: n.x * scale + ox,
            y: n.y * scale + oy,
            width: Math.max(1.5, n.width * scale),
            height: Math.max(1.5, n.height * scale),
            rx: n.type === "group" ? 3 : 1.5,
            className: n.type === "group" ? "atlas-mini-group" : "atlas-mini-card",
            style: n.color ? { fill: cssColor(n.color) } : void 0
          },
          n.id
        )),
        /* @__PURE__ */ jsx("rect", { className: "atlas-mini-view", x: visible.x * scale + ox, y: visible.y * scale + oy, width: visible.width * scale, height: visible.height * scale, rx: 3 })
      ]
    }
  );
}
function SearchPalette({ nodes, onPick, onClose }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = nodes.filter((n) => {
      const text = nodeText(n).toLowerCase();
      return words.every((w) => text.includes(w));
    }).sort((a, b) => a.y - b.y || a.x - b.x);
    return list.slice(0, 50);
  }, [nodes, q]);
  useEffect(() => setI(0), [q]);
  const snippet = (n) => {
    const text = nodeText(n).replace(/\s+/g, " ");
    const w = q.trim().toLowerCase().split(/\s+/)[0];
    if (!w) return "";
    const at = text.toLowerCase().indexOf(w);
    return at > 30 ? "…" + text.slice(at - 20, at + 60) : text.slice(0, 80);
  };
  return /* @__PURE__ */ jsx("div", { className: "atlas-overlay", "data-ui": true, onPointerDown: onClose, children: /* @__PURE__ */ jsxs("div", { className: "atlas-palette", onPointerDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "atlas-palette-input", children: [
      /* @__PURE__ */ jsx(Icon.Search, {}),
      /* @__PURE__ */ jsx(
        "input",
        {
          autoFocus: true,
          placeholder: "카드 찾기",
          value: q,
          onChange: (e) => setQ(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "ArrowDown") setI((x) => Math.min(results.length - 1, x + 1));
            else if (e.key === "ArrowUp") setI((x) => Math.max(0, x - 1));
            else if (e.key === "Enter" && results[i]) onPick(results[i]);
            else if (e.key === "Escape") onClose();
            else return;
            e.preventDefault();
          }
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("ul", { className: "atlas-palette-list", children: [
      results.map((n, idx) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("button", { type: "button", "data-active": idx === i || void 0, onMouseEnter: () => setI(idx), onClick: () => onPick(n), children: [
        /* @__PURE__ */ jsx("span", { className: "atlas-dot", style: { background: cssColor(n.color) ?? "transparent" }, "data-empty": !n.color || void 0 }),
        /* @__PURE__ */ jsx("span", { className: "atlas-palette-title", children: nodeTitle(n) }),
        q && /* @__PURE__ */ jsx("span", { className: "atlas-palette-snippet", children: snippet(n) })
      ] }) }, n.id)),
      !results.length && /* @__PURE__ */ jsx("li", { className: "atlas-palette-empty", children: "맞는 카드가 없어요." })
    ] })
  ] }) });
}
const KEYS = [
  ["빈 곳 두 번 누르기", "새 카드"],
  ["카드 두 번 누르기 또는 Enter", "고쳐 쓰기"],
  ["카드 옆 동그라미 끌기", "연결하기 (빈 곳에 놓으면 새 카드)"],
  ["Tab", "오른쪽에 이어진 카드 만들기"],
  ["⌘G / ⇧⌘G", "그룹으로 묶기 / 풀기"],
  ["⌘C ⌘X ⌘V ⌘D", "복사, 잘라내기, 붙여넣기, 복제"],
  ["⌘Z / ⇧⌘Z", "실행 취소 / 다시 실행"],
  ["⌘A", "모두 고르기"],
  ["방향키", "고른 카드 옮기기 (⇧는 크게)"],
  ["⌥1부터 ⌥6, ⌥0", "색 바꾸기, 색 없애기"],
  ["스페이스 끌기, 휠", "화면 옮기기"],
  ["⌘휠, 핀치", "확대와 축소"],
  ["⇧1 / ⇧2", "전체 보기 / 고른 카드 보기"],
  ["⌘K", "카드 찾기"],
  ["⌥ 누르고 끌기", "격자와 자석 끄고 옮기기"]
];
function HelpSheet({ onClose }) {
  return /* @__PURE__ */ jsx("div", { className: "atlas-overlay", "data-ui": true, onPointerDown: onClose, children: /* @__PURE__ */ jsxs("div", { className: "atlas-help", onPointerDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "atlas-help-head", children: [
      /* @__PURE__ */ jsx("strong", { children: "단축키와 조작" }),
      /* @__PURE__ */ jsx(Btn, { label: "닫기", onClick: onClose, children: /* @__PURE__ */ jsx(Icon.Close, {}) })
    ] }),
    /* @__PURE__ */ jsx("dl", { children: KEYS.map(([k, v]) => /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("dt", { children: k }),
      /* @__PURE__ */ jsx("dd", { children: v })
    ] }, k)) }),
    /* @__PURE__ */ jsx("p", { className: "atlas-help-touch", children: "휴대폰과 태블릿에서는 한 손가락으로 화면을 옮기고, 두 손가락으로 확대합니다. 카드를 길게 누르면 여러 장을 함께 고를 수 있고, 빈 곳을 길게 누른 채 끌면 영역으로 고릅니다." })
  ] }) });
}
const PREFS_KEY = "atlas:editor-prefs";
function loadPrefs() {
  try {
    return { grid: true, minimap: typeof window !== "undefined" && window.innerWidth > 900, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") };
  } catch {
    return { grid: true, minimap: true };
  }
}
const isTyping = (t) => {
  const el = t;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
};
const mod = (e) => e.metaKey || e.ctrlKey;
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const SIDES = ["top", "right", "bottom", "left"];
function readDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}
function Editor(props) {
  var _a, _b, _c, _d, _e;
  const [store] = useState(() => new EditorStore(props.value));
  store.onChange = props.onChange;
  if (props.storeRef) props.storeRef.current = store;
  const s = useEditorState(store);
  const { doc, cam, view } = s;
  const root = useRef(null);
  const fileInput = useRef(null);
  const [prefs, setPrefsState] = useState(loadPrefs);
  const setPrefs = (p) => setPrefsState((old) => {
    const next = { ...old, ...p };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
    }
    return next;
  });
  const [overlay, setOverlay] = useState();
  const [space, setSpace] = useState(false);
  const [panning, setPanning] = useState(false);
  const gesture = useRef({ kind: "none" });
  const pinch = useRef(new Pinch());
  const pointer = useRef(void 0);
  const lastTap = useRef(void 0);
  const lastPointer = useRef("mouse");
  const outside = (t) => {
    var _a2;
    return t instanceof Node && t !== document.body && !((_a2 = root.current) == null ? void 0 : _a2.contains(t));
  };
  const anim = useRef(0);
  const assets = props.assets ?? {};
  const setCam = useCallback((c) => {
    cancelAnimationFrame(anim.current);
    store.set({ cam: typeof c === "function" ? c(store.state.cam) : c });
  }, [store]);
  const animateTo = useCallback(
    (target) => {
      cancelAnimationFrame(anim.current);
      const from = store.state.cam;
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.max(0, Math.min(1, (t - t0) / 260));
        const e = 1 - Math.pow(1 - p, 3);
        store.set({ cam: { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, k: from.k + (target.k - from.k) * e } });
        if (p < 1) anim.current = requestAnimationFrame(step);
      };
      anim.current = requestAnimationFrame(step);
    },
    [store]
  );
  const fitTo = useCallback(
    (nodes, animate = true) => {
      const box = boundsOf(nodes);
      const v = store.state.view;
      if (!v.width) return;
      const target = box ? fitBox(box, v, Math.min(64, v.width / 10), 1) : { x: v.width / 2, y: v.height / 2, k: 1 };
      if (animate) animateTo(target);
      else store.set({ cam: target });
    },
    [animateTo, store]
  );
  const focusNode = (n) => {
    const v = store.state.view;
    const k = Math.min(1.5, Math.max(0.5, Math.min((v.width - 80) / n.width, (v.height - 200) / n.height)));
    animateTo({ k, x: v.width / 2 - (n.x + n.width / 2) * k, y: v.height / 2 - (n.y + n.height / 2) * k });
    store.select([n.id]);
  };
  const fitted = useRef(false);
  useSize(root, (size) => {
    store.set({ view: size });
    if (!fitted.current && size.width) {
      fitted.current = true;
      if (props.initialCamera) store.set({ cam: props.initialCamera });
      else fitTo(store.doc.nodes, false);
    }
  });
  const onCam = props.onCameraChange;
  useEffect(() => {
    if (!onCam || !fitted.current) return;
    const t = setTimeout(() => onCam(cam), 400);
    return () => clearTimeout(t);
  }, [cam, onCam]);
  useWheel(
    root,
    (w) => {
      if (w.kind === "zoom") setCam((c) => zoomAt(c, w.factor, w.at));
      else setCam((c) => ({ ...c, x: c.x + w.dx, y: c.y + w.dy }));
    },
    props.wheelZoom
  );
  const local = (e) => {
    const r = root.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const finishEditing = useCallback(() => {
    var _a2, _b2;
    const editing = store.state.editing;
    if (!editing) return;
    if (editing.fresh && editing.kind === "node") {
      const n = store.node(editing.id);
      const empty = n && (n.type === "text" && !n.text.trim() || n.type === "link" && !n.url.trim());
      if (empty) {
        store.end();
        store.set({ editing: void 0 });
        store.discard();
        store.select();
        (_a2 = root.current) == null ? void 0 : _a2.focus({ preventScroll: true });
        return;
      }
    }
    store.set({ editing: void 0 });
    (_b2 = root.current) == null ? void 0 : _b2.focus({ preventScroll: true });
    const id = editing.kind === "node" ? editing.id : void 0;
    requestAnimationFrame(() => {
      var _a3;
      const node = store.node(id);
      const body = id && (node == null ? void 0 : node.type) === "text" ? (_a3 = root.current) == null ? void 0 : _a3.querySelector(`.atlas-node[data-id="${CSS.escape(id)}"] > .atlas-body`) : null;
      const over = body ? body.scrollHeight - body.clientHeight : 0;
      if (node && over > 1) store.updateNodes((n) => ({ ...n, height: Math.ceil(n.height + over) }), /* @__PURE__ */ new Set([node.id]));
      store.end();
    });
  }, [store]);
  const startEditing = useCallback(
    (kind, id) => {
      const node = kind === "node" ? store.node(id) : void 0;
      if ((node == null ? void 0 : node.type) === "file") return;
      store.set({ editing: { kind, id }, ...kind === "node" ? { selectedNodes: /* @__PURE__ */ new Set([id]), selectedEdges: /* @__PURE__ */ new Set() } : { selectedEdges: /* @__PURE__ */ new Set([id]), selectedNodes: /* @__PURE__ */ new Set() } });
    },
    [store]
  );
  useEffect(() => {
    if (s.editing) store.begin();
  }, [s.editing, store]);
  const addCardAt = (at, text = "") => {
    const node = textNode(at, text);
    store.addNode(node, { edit: !text });
    return node;
  };
  const addCardCenter = () => {
    const c = store.viewCenter();
    let at = c;
    for (let i = 0; i < 12 && store.doc.nodes.some((n) => n.type !== "group" && pointIn(n, at, 10)); i++) at = { x: at.x + 40, y: at.y + 40 };
    addCardAt(at);
  };
  const addChild = (from, side = "right") => {
    const spot = nextSpot(store.doc.nodes, from, side);
    const node = { id: newId(), type: "text", text: "", ...spot, ...CARD };
    store.begin();
    store.addNode(node);
    store.addEdge({ fromNode: from.id, fromSide: side, toNode: node.id, toSide: OPPOSITE[side] });
    store.end();
    store.set({ editing: { kind: "node", id: node.id, fresh: true }, selectedNodes: /* @__PURE__ */ new Set([node.id]) });
    const v = store.state.view;
    const p = toScreen(store.state.cam, { x: node.x + node.width / 2, y: node.y + node.height / 2 });
    if (p.x < 40 || p.y < 80 || p.x > v.width - 40 || p.y > v.height - 120) {
      const k = store.state.cam.k;
      animateTo({ k, x: v.width / 2 - (node.x + node.width / 2) * k, y: v.height / 2 - (node.y + node.height / 2) * k });
    }
  };
  async function addImage(file, at) {
    var _a2, _b2;
    let node;
    const res = await ((_a2 = props.onImage) == null ? void 0 : _a2.call(props, file).catch(() => void 0));
    if (res && "file" in res) {
      const url = await ((_b2 = assets.url) == null ? void 0 : _b2.call(assets, res.file));
      const size = url ? await imageSize(url) : { width: 400, height: 300 };
      node = { id: newId(), type: "file", file: res.file, x: snapToGrid(at.x - size.width / 2), y: snapToGrid(at.y - size.height / 2), ...size };
    } else {
      const url = res && "url" in res ? res.url : await readDataUrl(file);
      const size = await imageSize(url);
      node = { id: newId(), type: "link", url, x: snapToGrid(at.x - size.width / 2), y: snapToGrid(at.y - size.height / 2), ...size };
    }
    store.addNode(node);
  }
  function pasteText(text, at) {
    const clip = fromClipboard(text);
    if (clip) return store.insert(clip.nodes, clip.edges, at);
    const trimmed = text.trim();
    if (!trimmed) return;
    if (isUrl(trimmed)) return store.addNode(linkNode(at, trimmed));
    store.addNode(textNode(at, trimmed));
  }
  const pasteSpot = () => {
    const p = pointer.current;
    const v = store.state.view;
    if (p && p.x > 0 && p.y > 0 && p.x < v.width && p.y < v.height) return toWorld(store.state.cam, p);
    return store.viewCenter();
  };
  function hitNode(p, exclude) {
    const nodes = store.doc.nodes;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (n.id !== exclude && n.type !== "group" && pointIn(n, p)) return n;
    }
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (n.id !== exclude && n.type === "group" && pointIn(n, p) && !store.doc.nodes.find((o) => o.id === exclude && contains(n, o))) return n;
    }
  }
  const under = (e) => document.elementFromPoint(e.clientX, e.clientY) ?? e.target;
  function onDouble(target, world) {
    var _a2;
    const edgeId = target.closest("[data-edge],[data-edge-label]");
    if (edgeId) return startEditing("edge", edgeId.dataset.edge ?? edgeId.dataset.edgeLabel);
    const id = (_a2 = target.closest("[data-id]")) == null ? void 0 : _a2.dataset.id;
    const node = store.node(id);
    if (node) {
      if (node.type === "group" && !target.closest(".atlas-group-label")) return addCardAt(world);
      return startEditing("node", node.id);
    }
    addCardAt(world);
  }
  function onPointerDown(e) {
    var _a2;
    if (e.button === 2) return;
    lastPointer.current = e.pointerType;
    const t = e.target;
    if (t.closest("[data-ui]") || t.closest(".atlas-editing")) return;
    if (store.state.editing) finishEditing();
    const p = local(e);
    const touch = e.pointerType === "touch";
    root.current.setPointerCapture(e.pointerId);
    root.current.focus({ preventScroll: true });
    pinch.current.down(e.pointerId, p);
    if (pinch.current.active) {
      const g = gesture.current;
      if (g.kind === "move" || g.kind === "resize") store.end();
      if ("timer" in g) clearTimeout(g.timer);
      gesture.current = { kind: "none" };
      store.set({ guides: void 0, wire: void 0, marquee: void 0 });
      return;
    }
    const world = toWorld(store.state.cam, p);
    const { tool } = store.state;
    if (e.button === 1 || tool === "hand" || space) {
      gesture.current = { kind: "pan", last: p, start: p, moved: true, touch };
      setPanning(true);
      return;
    }
    const handle = t.closest("[data-handle]");
    if (handle) {
      const node2 = store.node(handle.dataset.node);
      if (node2) gesture.current = { kind: "resize", start: world, node: node2, handle: handle.dataset.handle, doc: store.doc };
      store.begin();
      return;
    }
    const port = t.closest("[data-port]");
    if (port) {
      gesture.current = { kind: "wire", from: port.dataset.node, side: port.dataset.port, screen: p, moved: false };
      store.set({ wire: { from: port.dataset.node, side: port.dataset.port, to: world } });
      return;
    }
    const edgeEl = t.closest("[data-edge],[data-edge-label]");
    if (edgeEl) {
      const id = edgeEl.dataset.edge ?? edgeEl.dataset.edgeLabel;
      if (e.shiftKey) {
        const next = new Set(store.state.selectedEdges);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        store.set({ selectedEdges: next });
      } else store.select([], [id]);
      gesture.current = touch ? { kind: "pan", last: p, start: p, moved: false, touch } : { kind: "none" };
      return;
    }
    const nodeId = (_a2 = t.closest("[data-id]")) == null ? void 0 : _a2.dataset.id;
    const node = store.node(nodeId);
    if (node) {
      const sel2 = store.state.selectedNodes;
      if (t.closest("a") && sel2.has(node.id)) return;
      let toggle;
      if (e.shiftKey || e.metaKey || e.ctrlKey) {
        if (sel2.has(node.id)) toggle = node.id;
        else store.set({ selectedNodes: /* @__PURE__ */ new Set([...sel2, node.id]), selectedEdges: /* @__PURE__ */ new Set() });
      } else if (!sel2.has(node.id)) store.select([node.id]);
      const picked = store.state.selectedNodes;
      const roots = store.doc.nodes.filter((n) => picked.has(n.id));
      const g = { kind: "move", start: world, screen: p, ids: moveSet(store.doc.nodes, picked), box: boundsOf(roots) ?? node, doc: store.doc, moved: false, toggle, touch };
      if (touch) {
        g.timer = window.setTimeout(() => {
          var _a3;
          if (g.moved) return;
          (_a3 = navigator.vibrate) == null ? void 0 : _a3.call(navigator, 12);
          const next = new Set(store.state.selectedNodes);
          if (next.has(node.id) && next.size > 1) next.delete(node.id);
          else next.add(node.id);
          store.set({ selectedNodes: next });
          gesture.current = { kind: "none" };
        }, 480);
      }
      gesture.current = g;
      return;
    }
    if (touch) {
      const g = { kind: "pan", last: p, start: p, moved: false, touch };
      g.timer = window.setTimeout(() => {
        var _a3;
        if (g.moved || gesture.current !== g) return;
        (_a3 = navigator.vibrate) == null ? void 0 : _a3.call(navigator, 12);
        gesture.current = { kind: "marquee", start: world, base: /* @__PURE__ */ new Set() };
        store.set({ marquee: { ...world, width: 0, height: 0 } });
      }, 450);
      gesture.current = g;
      return;
    }
    const base2 = e.shiftKey ? new Set(store.state.selectedNodes) : /* @__PURE__ */ new Set();
    if (!e.shiftKey) store.select();
    gesture.current = { kind: "marquee", start: world, base: base2 };
  }
  function onPointerMove(e) {
    var _a2;
    const p = local(e);
    pointer.current = p;
    const pz = pinch.current.move(e.pointerId, p);
    if (pz) {
      setCam((c) => {
        const z = zoomAt(c, pz.factor, pz.center);
        return { ...z, x: z.x + pz.dx, y: z.y + pz.dy };
      });
      return;
    }
    if (pinch.current.pointers.size > 1) return;
    const g = gesture.current;
    const { cam: cam2 } = store.state;
    const world = toWorld(cam2, p);
    switch (g.kind) {
      case "none": {
        if (e.pointerType !== "mouse") return;
        const t = e.target;
        if (t.closest("[data-port],[data-handle]")) return;
        const id = (_a2 = t.closest("[data-id]")) == null ? void 0 : _a2.dataset.id;
        const node = store.node(id);
        const hovered = node && node.type !== "group" ? node.id : node && t.closest(".atlas-group-label") ? node.id : void 0;
        if (hovered !== store.state.hovered) store.set({ hovered });
        return;
      }
      case "pan": {
        if (!g.moved && Math.hypot(p.x - g.start.x, p.y - g.start.y) < 6) return;
        g.moved = true;
        clearTimeout(g.timer);
        setPanning(true);
        setCam((c) => ({ ...c, x: c.x + p.x - g.last.x, y: c.y + p.y - g.last.y }));
        g.last = p;
        return;
      }
      case "marquee": {
        const box = { x: Math.min(g.start.x, world.x), y: Math.min(g.start.y, world.y), width: Math.abs(world.x - g.start.x), height: Math.abs(world.y - g.start.y) };
        const ids = new Set(g.base);
        for (const n of store.doc.nodes) if (n.type === "group" ? contains(box, n) : overlaps(box, n)) ids.add(n.id);
        store.set({ marquee: box, selectedNodes: ids, selectedEdges: /* @__PURE__ */ new Set() });
        return;
      }
      case "move": {
        if (!g.moved && Math.hypot(p.x - g.screen.x, p.y - g.screen.y) < (g.touch ? 7 : 3)) return;
        if (!g.moved) {
          g.moved = true;
          clearTimeout(g.timer);
          store.begin();
          store.set({ hovered: void 0 });
        }
        const raw = { x: world.x - g.start.x, y: world.y - g.start.y };
        const { delta, guides } = snapMove(g.doc.nodes, g.box, g.ids, raw, cam2.k, prefs.grid && !e.altKey);
        const nodes = g.doc.nodes.map((n) => g.ids.has(n.id) ? { ...n, x: n.x + delta.x, y: n.y + delta.y } : n);
        store.preview({ ...g.doc, nodes }, { guides });
        return;
      }
      case "resize": {
        const raw = { x: world.x - g.start.x, y: world.y - g.start.y };
        const media = g.node.type === "file" && isImagePath(g.node.file) || g.node.type === "link" && isImagePath(g.node.url);
        const { box, guides } = snapResize(g.doc.nodes, g.node, g.handle, raw, cam2.k, prefs.grid && !e.altKey, e.shiftKey !== media);
        const nodes = g.doc.nodes.map((n) => n.id === g.node.id ? { ...n, ...box } : n);
        store.preview({ ...g.doc, nodes }, { guides });
        return;
      }
      case "wire": {
        if (!g.moved && Math.hypot(p.x - g.screen.x, p.y - g.screen.y) < 4) return;
        g.moved = true;
        const target = hitNode(world, g.from);
        store.set({ wire: { from: g.from, side: g.side, to: world, target: target == null ? void 0 : target.id, targetSide: target ? nearestSide(target, world) : void 0 } });
        return;
      }
    }
  }
  function onPointerUp(e) {
    const p = local(e);
    const wasPinch = pinch.current.pointers.size > 1;
    pinch.current.up(e.pointerId);
    const g = gesture.current;
    gesture.current = { kind: "none" };
    setPanning(false);
    if ("timer" in g) clearTimeout(g.timer);
    if (wasPinch) return;
    const world = toWorld(store.state.cam, p);
    const tapped = g.kind === "pan" && !g.moved || g.kind === "move" && !g.moved || g.kind === "none";
    switch (g.kind) {
      case "pan":
        if (!g.moved && g.touch) {
          const t = under(e);
          if (!t.closest("[data-edge],[data-edge-label]")) store.select();
        }
        break;
      case "marquee":
        store.set({ marquee: void 0 });
        break;
      case "move":
        if (g.moved) store.end();
        else if (g.toggle) store.toggleNode(g.toggle);
        store.set({ guides: void 0 });
        break;
      case "resize":
        store.end();
        store.set({ guides: void 0 });
        break;
      case "wire": {
        const w = store.state.wire;
        store.set({ wire: void 0 });
        if (!g.moved || !w) break;
        if (w.target) {
          const id = store.addEdge({ fromNode: g.from, fromSide: g.side, toNode: w.target, toSide: w.targetSide });
          store.select([], [id]);
        } else {
          const from = store.node(g.from);
          const toSide = OPPOSITE[g.side];
          const size = CARD;
          const x = toSide === "left" ? world.x : toSide === "right" ? world.x - size.width : world.x - size.width / 2;
          const y = toSide === "top" ? world.y : toSide === "bottom" ? world.y - size.height : world.y - size.height / 2;
          const node = { id: newId(), type: "text", text: "", x: snapToGrid(x), y: snapToGrid(y), ...size };
          store.begin();
          store.addNode(node);
          store.addEdge({ fromNode: from.id, fromSide: g.side, toNode: node.id, toSide });
          store.end();
          store.set({ editing: { kind: "node", id: node.id, fresh: true }, selectedNodes: /* @__PURE__ */ new Set([node.id]) });
        }
        break;
      }
    }
    if (tapped && e.pointerType !== "mouse") {
      const now = performance.now();
      const last = lastTap.current;
      if (last && now - last.t < 320 && Math.hypot(p.x - last.p.x, p.y - last.p.y) < 30) {
        lastTap.current = void 0;
        onDouble(under(e), world);
      } else lastTap.current = { t: now, p };
    }
  }
  const sel = s.selectedNodes;
  const selectedList = useMemo(() => doc.nodes.filter((n) => sel.has(n.id)), [doc.nodes, sel]);
  const nudge = (dx, dy) => {
    const ids = moveSet(store.doc.nodes, store.state.selectedNodes);
    store.updateNodes((n) => ({ ...n, x: n.x + dx, y: n.y + dy }), ids);
  };
  const setColor = (color) => {
    const { selectedNodes, selectedEdges } = store.state;
    const doc2 = store.doc;
    store.commit({
      ...doc2,
      nodes: doc2.nodes.map((n) => {
        if (!selectedNodes.has(n.id)) return n;
        const { color: _c2, ...rest } = n;
        return color ? { ...rest, color } : rest;
      }),
      edges: doc2.edges.map((ed) => {
        if (!selectedEdges.has(ed.id)) return ed;
        const { color: _c2, ...rest } = ed;
        return color ? { ...rest, color } : rest;
      })
    });
  };
  const duplicate = () => {
    const nodes = store.selectedNodeList;
    if (!nodes.length) return;
    const box = boundsOf(nodes);
    const ids = new Set(nodes.map((n) => n.id));
    store.insert(nodes, store.doc.edges.filter((e) => ids.has(e.fromNode) && ids.has(e.toNode)), { x: box.x + 40, y: box.y + 40 });
  };
  useEffect(() => {
    function onKey(e) {
      if (isTyping(e.target) || overlay || outside(e.target)) return;
      const st = store.state;
      const one = st.selectedNodes.size === 1 ? store.node([...st.selectedNodes][0]) : void 0;
      const k = e.key;
      if (mod(e) && k.toLowerCase() === "z") store[e.shiftKey ? "redo" : "undo"]();
      else if (mod(e) && k.toLowerCase() === "y") store.redo();
      else if (mod(e) && k.toLowerCase() === "a") store.select(store.doc.nodes.map((n) => n.id));
      else if (mod(e) && k.toLowerCase() === "d") duplicate();
      else if (mod(e) && k.toLowerCase() === "g") {
        if (e.shiftKey) store.ungroup();
        else store.groupSelection();
      } else if (mod(e) && (k === "k" || k === "f")) setOverlay("search");
      else if (mod(e) && (k === "=" || k === "+")) setCam((c) => zoomAt(c, 1.25, { x: st.view.width / 2, y: st.view.height / 2 }));
      else if (mod(e) && k === "-") setCam((c) => zoomAt(c, 0.8, { x: st.view.width / 2, y: st.view.height / 2 }));
      else if (mod(e) && k === "0") animateTo(zoomAt(st.cam, 1 / st.cam.k, { x: st.view.width / 2, y: st.view.height / 2 }));
      else if (mod(e)) return;
      else if (e.shiftKey && (e.code === "Digit1" || k === "!")) fitTo(store.doc.nodes);
      else if (e.shiftKey && (e.code === "Digit2" || k === "@")) fitTo(store.selectedNodeList.length ? store.selectedNodeList : store.doc.nodes);
      else if (e.altKey && /^Digit[0-6]$/.test(e.code)) setColor(e.code === "Digit0" ? void 0 : e.code.slice(5));
      else if (k === "Delete" || k === "Backspace") store.deleteSelection();
      else if (k === "Escape") {
        store.select();
        store.set({ tool: "select" });
      } else if (k === "Enter" || k === "F2") {
        if (one) startEditing("node", one.id);
        else if (st.selectedEdges.size === 1) startEditing("edge", [...st.selectedEdges][0]);
        else return;
      } else if (k === "Tab" && one && one.type !== "group") addChild(one, e.shiftKey ? "bottom" : "right");
      else if (k.startsWith("Arrow") && st.selectedNodes.size) {
        const step = (prefs.grid ? 20 : 1) * (e.shiftKey ? 5 : 1);
        nudge(k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0, k === "ArrowUp" ? -step : k === "ArrowDown" ? step : 0);
      } else if (k.startsWith("Arrow")) {
        const d = 80;
        setCam((c) => ({ ...c, x: c.x + (k === "ArrowLeft" ? d : k === "ArrowRight" ? -d : 0), y: c.y + (k === "ArrowUp" ? d : k === "ArrowDown" ? -d : 0) }));
      } else if (k === "v" || k === "V") store.set({ tool: "select" });
      else if (k === "h" || k === "H") store.set({ tool: "hand" });
      else if (k === "n" || k === "N") addCardCenter();
      else if (k === "?") setOverlay("help");
      else if (k === " ") {
        if (!e.repeat) setSpace(true);
      } else return;
      e.preventDefault();
    }
    function onKeyUp(e) {
      if (e.key === " ") setSpace(false);
    }
    function onCopy(e) {
      var _a2;
      if (isTyping(e.target) || outside(e.target) || !store.state.selectedNodes.size) return;
      (_a2 = e.clipboardData) == null ? void 0 : _a2.setData("text/plain", toClipboard(store.doc, moveSet(store.doc.nodes, store.state.selectedNodes)));
      e.preventDefault();
      if (e.type === "cut") store.deleteSelection();
    }
    function onPaste(e) {
      if (isTyping(e.target) || overlay || outside(e.target)) return;
      const data = e.clipboardData;
      if (!data) return;
      const at = pasteSpot();
      const image = [...data.files].find((f) => f.type.startsWith("image/"));
      e.preventDefault();
      if (image) addImage(image, at);
      else pasteText(data.getData("text/plain"), at);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("copy", onCopy);
    window.addEventListener("cut", onCopy);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("copy", onCopy);
      window.removeEventListener("cut", onCopy);
      window.removeEventListener("paste", onPaste);
    };
  });
  const single = selectedList.length === 1 ? selectedList[0] : void 0;
  const busy = gesture.current.kind === "move" || gesture.current.kind === "resize" || !!s.marquee || !!s.wire;
  const portNode = !s.editing && s.tool === "select" ? s.wire ? store.node(s.wire.from) : store.node(s.hovered) ?? (single && single.type !== "group" ? single : void 0) : void 0;
  const selBox = useMemo(() => boundsOf(selectedList), [selectedList]);
  const selEdges = useMemo(() => doc.edges.filter((e) => s.selectedEdges.has(e.id)), [doc.edges, s.selectedEdges]);
  let barAt;
  if (!busy && !s.editing && (selBox || selEdges.length)) {
    let top, bottom, mid, left, right;
    if (selBox) {
      const a = toScreen(cam, { x: selBox.x, y: selBox.y });
      const b = toScreen(cam, { x: selBox.x + selBox.width, y: selBox.y + selBox.height });
      top = a.y - ((single == null ? void 0 : single.type) === "group" ? 44 * cam.k : 0);
      bottom = b.y;
      mid = (a.x + b.x) / 2;
      left = a.x;
      right = b.x;
    } else {
      const ends = selEdges.flatMap((ed) => [store.node(ed.fromNode), store.node(ed.toNode)]).filter(Boolean);
      const box = boundsOf(ends);
      const c = toScreen(cam, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
      top = c.y - 30;
      bottom = c.y + 30;
      mid = c.x;
      left = c.x - 30;
      right = c.x + 30;
    }
    const visible = bottom > 60 && top < view.height - 90 && right > 0 && left < view.width;
    const below = top < 120;
    const y = below ? Math.min(bottom + 14, view.height - 140) : top - 14;
    if (visible) barAt = { at: { x: Math.max(150, Math.min(view.width - 150, mid)), y: Math.max(70, y) }, below };
  }
  const editor = (n) => /* @__PURE__ */ jsx(NodeEditor, { node: n, store, onDone: finishEditing }, n.id);
  const edgeEditor = (ed) => /* @__PURE__ */ jsx(EdgeLabelEditor, { edge: ed, store, onDone: finishEditing }, ed.id);
  const wirePath = s.wire ? (() => {
    const from = store.node(s.wire.from);
    if (!from) return null;
    const target = store.node(s.wire.target);
    const to = target && s.wire.targetSide ? anchor(target, s.wire.targetSide) : s.wire.to;
    return /* @__PURE__ */ jsx("path", { className: "atlas-wire", d: looseCurve(from, s.wire.side, to, target ? s.wire.targetSide : void 0) });
  })() : null;
  return /* @__PURE__ */ jsx(AssetsContext.Provider, { value: assets, children: /* @__PURE__ */ jsxs(
    "div",
    {
      ref: root,
      className: "atlas-root atlas-viewport atlas-editor" + (props.fitText ? " atlas-fit" : "") + (props.className ? " " + props.className : ""),
      "data-theme": props.theme,
      "data-tool": space ? "hand" : s.tool,
      "data-panning": panning || void 0,
      tabIndex: 0,
      style: { ...gridBackground(cam) },
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onPointerLeave: (e) => e.pointerType === "mouse" && gesture.current.kind === "none" && s.hovered && store.set({ hovered: void 0 }),
      onDoubleClick: (e) => {
        if (lastPointer.current !== "mouse") return;
        const target = under(e);
        if (target.closest("[data-ui],.atlas-editing,[data-port],[data-handle]")) return;
        onDouble(target, toWorld(store.state.cam, local(e)));
      },
      onContextMenu: (e) => {
        if (!e.target.closest(".atlas-editing")) e.preventDefault();
      },
      onDragOver: (e) => e.preventDefault(),
      onDrop: (e) => {
        e.preventDefault();
        const at = toWorld(store.state.cam, local(e));
        const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
        if (files.length) files.forEach((f, i) => addImage(f, { x: at.x + i * 40, y: at.y + i * 40 }));
        else pasteText(e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain"), at);
      },
      children: [
        /* @__PURE__ */ jsx("div", { className: "atlas-world", style: { transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`, "--atlas-k": cam.k }, children: /* @__PURE__ */ jsx(
          Scene,
          {
            nodes: doc.nodes,
            edges: doc.edges,
            fitText: props.fitText,
            selectedNodes: s.selectedNodes,
            selectedEdges: s.selectedEdges,
            hovered: s.hovered,
            target: (_a = s.wire) == null ? void 0 : _a.target,
            editingId: ((_b = s.editing) == null ? void 0 : _b.kind) === "node" ? s.editing.id : void 0,
            renderEditor: editor,
            editingEdgeId: ((_c = s.editing) == null ? void 0 : _c.kind) === "edge" ? s.editing.id : void 0,
            renderEdgeEditor: edgeEditor,
            svgOverlay: wirePath,
            children: /* @__PURE__ */ jsxs("div", { className: "atlas-layer atlas-layer--overlay", children: [
              ((_d = s.guides) == null ? void 0 : _d.x) && /* @__PURE__ */ jsx("div", { className: "atlas-guide atlas-guide--v", style: { left: s.guides.x.at, top: s.guides.x.from - 24, height: s.guides.x.to - s.guides.x.from + 48 } }),
              ((_e = s.guides) == null ? void 0 : _e.y) && /* @__PURE__ */ jsx("div", { className: "atlas-guide atlas-guide--h", style: { top: s.guides.y.at, left: s.guides.y.from - 24, width: s.guides.y.to - s.guides.y.from + 48 } }),
              selBox && selectedList.length > 1 && /* @__PURE__ */ jsx("div", { className: "atlas-selbox", style: { left: selBox.x, top: selBox.y, width: selBox.width, height: selBox.height } }),
              single && !s.editing && !busy && HANDLES.map((h) => /* @__PURE__ */ jsx(
                "div",
                {
                  className: "atlas-handle",
                  "data-handle": h,
                  "data-node": single.id,
                  style: {
                    left: single.x + (h.includes("w") ? 0 : h.includes("e") ? single.width : single.width / 2),
                    top: single.y + (h.includes("n") ? 0 : h.includes("s") ? single.height : single.height / 2)
                  }
                },
                h
              )),
              portNode && !busy && SIDES.map((side) => {
                const a = anchor(portNode, side);
                return /* @__PURE__ */ jsx("div", { className: "atlas-port", "data-port": side, "data-node": portNode.id, style: { left: a.x, top: a.y } }, side);
              }),
              s.marquee && /* @__PURE__ */ jsx("div", { className: "atlas-marquee", style: { left: s.marquee.x, top: s.marquee.y, width: s.marquee.width, height: s.marquee.height } })
            ] })
          }
        ) }),
        props.header && /* @__PURE__ */ jsx("div", { className: "atlas-corner atlas-corner--left", "data-ui": true, children: props.header }),
        /* @__PURE__ */ jsxs("div", { className: "atlas-corner atlas-corner--right", "data-ui": true, children: [
          props.actions,
          /* @__PURE__ */ jsx(Btn, { label: "카드 찾기", shortcut: "⌘K", onClick: () => setOverlay("search"), children: /* @__PURE__ */ jsx(Icon.Search, {}) }),
          /* @__PURE__ */ jsx(Btn, { label: prefs.grid ? "격자에 맞추는 중" : "격자 맞춤 꺼짐", active: prefs.grid, className: "atlas-hide-narrow", onClick: () => setPrefs({ grid: !prefs.grid }), children: /* @__PURE__ */ jsx(Icon.Grid, {}) }),
          /* @__PURE__ */ jsx(Btn, { label: "단축키", shortcut: "?", onClick: () => setOverlay("help"), children: /* @__PURE__ */ jsx(Icon.Help, {}) })
        ] }),
        barAt && /* @__PURE__ */ jsx(
          SelectionBar,
          {
            at: barAt.at,
            below: barAt.below,
            nodes: selectedList,
            edges: selEdges,
            onColor: setColor,
            onDelete: () => store.deleteSelection(),
            onEdit: single && single.type !== "file" ? () => startEditing("node", single.id) : !selectedList.length && selEdges.length === 1 ? () => startEditing("edge", selEdges[0].id) : void 0,
            onGroup: selectedList.length > 1 ? () => store.groupSelection() : void 0,
            onUngroup: selectedList.some((n) => n.type === "group") ? () => store.ungroup() : void 0,
            onAlign: (m) => store.commit({ ...store.doc, nodes: align(store.doc.nodes, [...store.state.selectedNodes], m) }),
            onDistribute: (axis) => store.commit({ ...store.doc, nodes: distribute(store.doc.nodes, [...store.state.selectedNodes], axis) }),
            onArrange: (axis) => store.commit({ ...store.doc, nodes: arrange(store.doc.nodes, [...store.state.selectedNodes], axis) }),
            onEnds: (fromEnd, toEnd) => store.updateEdges((ed) => ({ ...ed, fromEnd, toEnd })),
            onSwap: () => store.updateEdges((ed) => ({ ...ed, fromNode: ed.toNode, toNode: ed.fromNode, fromSide: ed.toSide, toSide: ed.fromSide, fromEnd: ed.toEnd, toEnd: ed.fromEnd })),
            onDuplicate: duplicate
          }
        ),
        /* @__PURE__ */ jsx(
          Toolbar,
          {
            tool: s.tool,
            setTool: (tool) => store.set({ tool }),
            onCard: addCardCenter,
            onGroup: () => store.groupSelection(),
            onImage: () => {
              var _a2;
              return (_a2 = fileInput.current) == null ? void 0 : _a2.click();
            },
            onLink: () => {
              const node = linkNode(store.viewCenter(), "");
              store.addNode({ ...node, height: 120 }, { edit: true });
            },
            onUndo: () => store.undo(),
            onRedo: () => store.redo(),
            canUndo: s.canUndo,
            canRedo: s.canRedo
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "atlas-corner atlas-corner--bottom-right", children: [
          prefs.minimap && doc.nodes.length > 0 && /* @__PURE__ */ jsx(Minimap, { nodes: doc.nodes, cam, view, onJump: (p) => setCam((c) => ({ ...c, x: view.width / 2 - p.x * c.k, y: view.height / 2 - p.y * c.k })) }),
          /* @__PURE__ */ jsx(
            ZoomControls,
            {
              k: cam.k,
              onZoom: (f) => animateTo(zoomAt(cam, f, { x: view.width / 2, y: view.height / 2 })),
              onFit: () => fitTo(doc.nodes),
              onReset: () => animateTo(zoomAt(cam, 1 / cam.k, { x: view.width / 2, y: view.height / 2 })),
              minimap: prefs.minimap,
              onMinimap: () => setPrefs({ minimap: !prefs.minimap })
            }
          )
        ] }),
        !doc.nodes.length && /* @__PURE__ */ jsxs("div", { className: "atlas-empty", children: [
          /* @__PURE__ */ jsx("strong", { children: "빈 캔버스" }),
          /* @__PURE__ */ jsx("span", { children: "빈 곳을 두 번 눌러 첫 카드를 만들어 보세요." })
        ] }),
        /* @__PURE__ */ jsx(
          "input",
          {
            ref: fileInput,
            type: "file",
            accept: "image/*",
            multiple: true,
            hidden: true,
            onChange: (e) => {
              const at = store.viewCenter();
              [...e.target.files ?? []].forEach((f, i) => addImage(f, { x: at.x + i * 40, y: at.y + i * 40 }));
              e.target.value = "";
            }
          }
        ),
        overlay === "search" && /* @__PURE__ */ jsx(
          SearchPalette,
          {
            nodes: doc.nodes,
            onClose: () => setOverlay(void 0),
            onPick: (n) => {
              setOverlay(void 0);
              focusNode(n);
            }
          }
        ),
        overlay === "help" && /* @__PURE__ */ jsx(HelpSheet, { onClose: () => setOverlay(void 0) })
      ]
    }
  ) });
}
function NodeEditor({ node, store, onDone }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const end = el.value.length;
    el.setSelectionRange(end, end);
  }, []);
  const ids = useMemo(() => /* @__PURE__ */ new Set([node.id]), [node.id]);
  const keys = (e) => {
    e.stopPropagation();
    if (e.key === "Escape" || e.key === "Enter" && (mod(e) || node.type !== "text")) {
      e.preventDefault();
      onDone();
    }
  };
  const common = { className: "atlas-editing", onBlur: onDone, onKeyDown: keys, onPointerDown: (e) => e.stopPropagation(), spellCheck: false };
  if (node.type === "group")
    return /* @__PURE__ */ jsx("input", { ref, ...common, value: node.label ?? "", placeholder: "그룹 이름", onChange: (e) => store.updateNodes((n) => ({ ...n, label: e.target.value }), ids, false) });
  if (node.type === "link")
    return /* @__PURE__ */ jsxs("div", { className: "atlas-link-edit", children: [
      /* @__PURE__ */ jsx("span", { children: "링크 주소" }),
      /* @__PURE__ */ jsx("input", { ref, ...common, type: "url", value: node.url, placeholder: "https://", onChange: (e) => store.updateNodes((n) => ({ ...n, url: e.target.value.trim() }), ids, false) })
    ] });
  if (node.type !== "text") return null;
  return /* @__PURE__ */ jsx(
    "textarea",
    {
      ref,
      ...common,
      value: node.text,
      placeholder: "마크다운으로 쓰세요",
      onChange: (e) => {
        const el = e.target;
        const text = el.value;
        const need = el.scrollHeight + 28;
        store.updateNodes((n) => ({ ...n, text, height: need > n.height ? snapToGrid(need + 10) : n.height }), ids, false);
      }
    }
  );
}
function EdgeLabelEditor({ edge, store, onDone }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    var _a;
    return (_a = ref.current) == null ? void 0 : _a.focus({ preventScroll: true });
  }, []);
  return /* @__PURE__ */ jsx(
    "input",
    {
      ref,
      className: "atlas-editing atlas-edge-input",
      value: edge.label ?? "",
      placeholder: "이름표",
      size: Math.max(4, (edge.label ?? "").length + 1),
      onPointerDown: (e) => e.stopPropagation(),
      onBlur: onDone,
      onKeyDown: (e) => {
        e.stopPropagation();
        if (e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          onDone();
        }
      },
      onChange: (e) => {
        const label = e.target.value;
        const doc = store.doc;
        store.preview({
          ...doc,
          edges: doc.edges.map((x) => {
            if (x.id !== edge.id) return x;
            const { label: _l, ...rest } = x;
            return label ? { ...rest, label } : rest;
          })
        });
      }
    }
  );
}
export {
  Btn,
  Editor,
  EditorStore,
  Icon,
  download,
  fromClipboard,
  toClipboard,
  useEditorState
};
