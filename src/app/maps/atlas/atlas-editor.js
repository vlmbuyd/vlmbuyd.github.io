var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { useSyncExternalStore, useState, useEffect, useRef, useLayoutEffect, useMemo, useCallback } from "react";
import { f as foldedNodes, r as reducedMotion, d as descendants, m as moveSet, n as newId, g as groupBox, s as snapToGrid, c as childrenOf, b as boundsOf, e as easeOut, i as isImagePath, a as sizeForText, C as CARD, h as isInk, j as cssColor, k as isPlain, l as fontSizeOf, F as FONTS, L as LAYOUTS, o as nodeText, p as nodeTitle, P as PRESET_COLORS, q as COLOR_NAMES, t as Pinch, S as Speed, G as Glide, u as fitBox, v as useSize, w as useWheel, z as zoomAt, x as GRID, y as foldSides, A as toScreen, B as routeEdge, D as center, E as anchor, H as looseCurve, I as AssetsContext, J as Scene, K as inkPath, M as FAR, N as arrange, O as distribute, Q as align, R as toWorld, T as gridBackground, U as growSections, V as nearestSide, W as snapResize, X as styleNode, Y as snapMove, Z as sectionAt, _ as contains, $ as overlaps, a0 as sizeForNode, a1 as fromOutline, a2 as styleEdge, a3 as colorBranches, a4 as layoutTree, a5 as pointIn, a6 as sideFor, a7 as nextSpot, a8 as OPPOSITE, a9 as readingOrder } from "./atlas-shared.js";
const EMPTY = /* @__PURE__ */ new Set();
const HISTORY_LIMIT = 200;
const MOVE_MS = 380;
const ENTER_MS = 520;
const LEAVE_MS = 200;
class EditorStore {
  constructor(doc) {
    __publicField(this, "state");
    __publicField(this, "past", []);
    __publicField(this, "future", []);
    __publicField(this, "snapshot");
    __publicField(this, "listeners", /* @__PURE__ */ new Set());
    __publicField(this, "onChange");
    /** 새로 긋는 선의 모양 */
    __publicField(this, "line", {});
    __publicField(this, "frame", 0);
    __publicField(this, "folded");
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
      entering: EMPTY,
      leaving: [],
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
  fold() {
    var _a;
    const doc = this.state.doc;
    if (((_a = this.folded) == null ? void 0 : _a.doc) !== doc) {
      const value = foldedNodes(doc);
      this.folded = { doc, value, nodes: value.hidden.size ? doc.nodes.filter((n) => !value.hidden.has(n.id)) : doc.nodes };
    }
    return this.folded;
  }
  /** 접은 가지를 뺀, 화면에 보이는 카드 */
  get visible() {
    return this.fold().nodes;
  }
  get folds() {
    return this.fold().value;
  }
  // 움직임. 문서는 바로 바꾸고 화면만 뒤따라옵니다.
  /** 두 문서의 차이를 보고 옮겨진 것은 밀고, 새것은 나타나게, 지운 것은 사라지게 합니다. */
  animate(before, prev, shown) {
    if (reducedMotion()) return;
    const after = this.visible;
    const old = new Map(before.map((n) => [n.id, n]));
    const now = new Set(after.map((n) => n.id));
    const enter = after.filter((n) => !old.has(n.id)).map((n) => n.id);
    const gone = before.filter((n) => !now.has(n.id));
    const oldEdges = new Set(prev.edges.map((e) => e.id));
    enter.push(...this.state.doc.edges.filter((e) => !oldEdges.has(e.id)).map((e) => e.id));
    const moves = [];
    for (const n of after) {
      const from = (shown == null ? void 0 : shown.get(n.id)) ?? old.get(n.id);
      if (from && (from.x !== n.x || from.y !== n.y || from.width !== n.width || from.height !== n.height)) moves.push({ id: n.id, from, to: n });
    }
    const glide = moves.length > 0 && after.length <= 500;
    const at = (p) => {
      const e = easeOut(p);
      return new Map(moves.map(({ id, from, to }) => [id, { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, width: from.width + (to.width - from.width) * e, height: from.height + (to.height - from.height) * e }]));
    };
    this.state = {
      ...this.state,
      motion: glide ? at(0) : void 0,
      entering: enter.length ? /* @__PURE__ */ new Set([...this.state.entering, ...enter]) : this.state.entering,
      leaving: gone.length ? [...this.state.leaving, ...gone] : this.state.leaving
    };
    if (enter.length) setTimeout(() => this.set({ entering: new Set([...this.state.entering].filter((id) => !enter.includes(id))) }), ENTER_MS);
    if (gone.length) setTimeout(() => this.set({ leaving: this.state.leaving.filter((n) => !gone.includes(n)) }), LEAVE_MS);
    if (glide) {
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.max(0, Math.min(1, (t - t0) / MOVE_MS));
        this.set({ motion: p < 1 ? at(p) : void 0 });
        if (p < 1) this.frame = requestAnimationFrame(step);
      };
      this.frame = requestAnimationFrame(step);
    }
  }
  swap(next, patch) {
    const before = this.visible, prev = this.state.doc, shown = this.state.motion;
    cancelAnimationFrame(this.frame);
    this.state = { ...this.state, ...patch, doc: next, motion: void 0 };
    this.animate(before, prev, shown);
    this.listeners.forEach((l) => l());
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
    this.swap(next, { ...patch, ...this.flags() });
    if (!this.snapshot || this.state.editing) (_a = this.onChange) == null ? void 0 : _a.call(this, next);
  }
  /** 방금 한 일에 덧붙입니다. 기록에 새 단계를 남기지 않습니다. */
  amend(next) {
    var _a;
    if (next === this.state.doc) return;
    this.swap(next, {});
    (_a = this.onChange) == null ? void 0 : _a.call(this, next);
  }
  begin() {
    if (!this.snapshot) this.snapshot = this.state.doc;
  }
  /** 진행 중인 변경을 화면에만 보여 줍니다. */
  preview(next, patch = {}) {
    var _a;
    cancelAnimationFrame(this.frame);
    this.set({ ...patch, doc: next, motion: void 0 });
    if (this.state.editing) (_a = this.onChange) == null ? void 0 : _a.call(this, next);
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
    var _a;
    const start = this.snapshot;
    this.snapshot = void 0;
    if (!start || start === this.state.doc) return;
    this.swap(start, { ...this.pruneSelection(start) });
    (_a = this.onChange) == null ? void 0 : _a.call(this, start);
  }
  undo() {
    var _a;
    if (this.snapshot) this.end();
    const prev = this.past.pop();
    if (!prev) return;
    this.future.push(this.state.doc);
    this.swap(prev, { editing: void 0, ...this.flags(), ...this.pruneSelection(prev) });
    (_a = this.onChange) == null ? void 0 : _a.call(this, prev);
  }
  redo() {
    var _a;
    const next = this.future.pop();
    if (!next) return;
    this.past.push(this.state.doc);
    this.swap(next, { editing: void 0, ...this.flags(), ...this.pruneSelection(next) });
    (_a = this.onChange) == null ? void 0 : _a.call(this, next);
  }
  /** 바깥에서 파일이 바뀌었을 때 기록을 비우고 새로 시작합니다. */
  reset(doc) {
    this.past = [];
    this.future = [];
    this.snapshot = void 0;
    this.set({ doc, selectedNodes: EMPTY, selectedEdges: EMPTY, editing: void 0, motion: void 0, entering: EMPTY, leaving: [], ...this.flags() });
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
  /** 함께 옮겨야 하는 카드. 그룹 안의 카드와 접어 둔 가지까지 들어갑니다. */
  carry(ids = this.state.selectedNodes) {
    var _a;
    const doc = this.state.doc;
    const out = new Set(ids);
    if (this.folds.hidden.size) {
      for (const id of [...out]) if ((_a = this.node(id)) == null ? void 0 : _a.branchFolded) {
        for (const d of descendants(doc, id)) if (this.folds.hidden.has(d)) out.add(d);
      }
    }
    return moveSet(doc.nodes, out);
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
    if (opts.edit) this.begin();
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
    const full = { id: newId(), ...this.line, ...edge };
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
  /** 고른 카드를 감싸는 섹션을 만듭니다. 아무것도 고르지 않았으면 화면 가운데에 빈 섹션을 둡니다. */
  groupSelection(at) {
    const ids = [...this.state.selectedNodes];
    const box = groupBox(this.state.doc.nodes, ids) ?? (() => {
      const c = at ?? this.viewCenter();
      return { x: snapToGrid(c.x - 300), y: snapToGrid(c.y - 200), width: 600, height: 400 };
    })();
    return this.addSection(box);
  }
  addSection(box) {
    const group = { id: newId(), type: "group", label: "", ...box };
    this.addNode(group, { edit: true });
    return group;
  }
  /** 섹션을 안에 든 카드에 맞춰 줄이거나 늘립니다. */
  hugSection(id) {
    const g = this.node(id);
    const nodes = this.state.doc.nodes;
    const box = g && groupBox(nodes, childrenOf(g, nodes).map((n) => n.id));
    if (box) this.updateNodes((n) => ({ ...n, ...box }), /* @__PURE__ */ new Set([id]));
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
const CLIP = "atlas/clipboard";
function textNode(at, text = "", size) {
  const s = size ?? (text ? sizeForText(text) : CARD);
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
  ] }),
  Text: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M5 7V5h14v2M12 5v14M9 19h6" }) }),
  Pen: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M4 20c4-1 3-5 6-5s1 4 4 4 3-3 6-3" }),
    /* @__PURE__ */ jsx("path", { d: "m9 10 7-7 3 3-7 7-4 1z" })
  ] }),
  Pill: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("rect", { x: "3", y: "7.5", width: "18", height: "9", rx: "4.5" }) }),
  Circle: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("ellipse", { cx: "12", cy: "12", rx: "9", ry: "7" }) }),
  Diamond: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M12 3.5 21 12l-9 8.5L3 12z" }) }),
  Note: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M4 4h16v11l-5 5H4z" }),
    /* @__PURE__ */ jsx("path", { d: "M20 15h-5v5" })
  ] }),
  Shapes: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3.5", y: "3.5", width: "9", height: "9", rx: "2" }),
    /* @__PURE__ */ jsx("circle", { cx: "15.5", cy: "15.5", r: "5" })
  ] }),
  Curve: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 18C12 18 12 6 20 6" }) }),
  Elbow: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 18h6a2 2 0 0 0 2-2V8a2 2 0 0 1 2-2h6" }) }),
  Straight: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 18 20 6" }) }),
  Solid: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M3 12h18" }) }),
  Dashed: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M3 12h18", strokeDasharray: "4.5 4" }) }),
  Dotted: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 12h17", strokeDasharray: "0.1 4", strokeWidth: "2.6" }) }),
  Thin: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M3 12h18", strokeWidth: "1.1" }) }),
  Bold: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M3 12h18", strokeWidth: "4" }) }),
  Flow: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M3 9h5M11 9h10M3 15h10M16 15h5" }) }),
  Tidy: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3", y: "9.5", width: "6", height: "5", rx: "1.5" }),
    /* @__PURE__ */ jsx("rect", { x: "15", y: "3.5", width: "6", height: "5", rx: "1.5" }),
    /* @__PURE__ */ jsx("rect", { x: "15", y: "15.5", width: "6", height: "5", rx: "1.5" }),
    /* @__PURE__ */ jsx("path", { d: "M9 12h3M15 6h-1a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1" })
  ] }),
  LayoutBoth: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "9", y: "9.5", width: "6", height: "5", rx: "1.5" }),
    /* @__PURE__ */ jsx("path", { d: "M9 12H7M15 12h2M7 6v12M17 6v12M7 6H4M7 18H4M17 6h3M17 18h3" })
  ] }),
  LayoutDown: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "9", y: "3.5", width: "6", height: "5", rx: "1.5" }),
    /* @__PURE__ */ jsx("path", { d: "M12 8.5V13M5 17v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M12 13v4" })
  ] }),
  LayoutRadial: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "3" }),
    /* @__PURE__ */ jsx("path", { d: "M12 9V3.5M12 15v5.5M9 12H3.5M15 12h5.5M9.8 9.8 6 6M14.2 14.2 18 18" })
  ] }),
  Play: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M7 4.5v15l12-7.5z" }) }),
  Left: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "m14.5 5-7 7 7 7" }) }),
  Right: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "m9.5 5 7 7-7 7" }) }),
  TextLeft: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 6h16M4 12h10M4 18h13" }) }),
  TextCenter: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 6h16M7 12h10M5.5 18h13" }) }),
  TextRight: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M4 6h16M10 12h10M7 18h13" }) }),
  Spark: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M12 3.5 13.8 9 19 11l-5.2 2L12 18.5 10.2 13 5 11l5.2-2zM19 16.5v4M17 18.5h4" }) }),
  Share: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("circle", { cx: "6", cy: "12", r: "2.6" }),
    /* @__PURE__ */ jsx("circle", { cx: "17.5", cy: "6", r: "2.6" }),
    /* @__PURE__ */ jsx("circle", { cx: "17.5", cy: "18", r: "2.6" }),
    /* @__PURE__ */ jsx("path", { d: "m8.3 10.8 7-3.6M8.3 13.2l7 3.6" })
  ] }),
  Camera: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("path", { d: "M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" }),
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12.5", r: "3.4" })
  ] }),
  Stop: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("rect", { x: "7", y: "7", width: "10", height: "10", rx: "2", fill: "currentColor" }) }),
  Up: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M12 19V6M6 11.5 12 5.5l6 6" }) }),
  Page: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M6 3.5h8l4.5 4.5V20a.5.5 0 0 1-.5.5H6a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5zM13.5 3.5V8.5h5" }) }),
  FolderPlus: (p) => /* @__PURE__ */ jsx("svg", { ...base(p), children: /* @__PURE__ */ jsx("path", { d: "M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM12 10.5v5M9.5 13h5" }) }),
  Panel: (p) => /* @__PURE__ */ jsxs("svg", { ...base(p), children: [
    /* @__PURE__ */ jsx("rect", { x: "3.5", y: "4.5", width: "17", height: "15", rx: "3" }),
    /* @__PURE__ */ jsx("path", { d: "M9.5 4.5v15" })
  ] })
};
const SHAPES = [
  { id: "text", name: "테두리 없는 글", icon: /* @__PURE__ */ jsx(Icon.Text, {}) },
  { id: "card", name: "카드", icon: /* @__PURE__ */ jsx(Icon.Card, {}) },
  { id: "pill", name: "알약", icon: /* @__PURE__ */ jsx(Icon.Pill, {}) },
  { id: "circle", name: "타원", icon: /* @__PURE__ */ jsx(Icon.Circle, {}) },
  { id: "diamond", name: "마름모", icon: /* @__PURE__ */ jsx(Icon.Diamond, {}) },
  { id: "note", name: "메모지", icon: /* @__PURE__ */ jsx(Icon.Note, {}) }
];
const shapeOf = (n) => {
  var _a;
  return isPlain(n) ? "text" : ((_a = n.styleAttributes) == null ? void 0 : _a.shape) ?? "card";
};
function LineOptions({ look, onChange, children }) {
  const s = look.styleAttributes ?? {};
  const ends = `${look.fromEnd ?? "none"}-${look.toEnd ?? "arrow"}`;
  const style = (style2) => onChange({ style: style2 });
  return /* @__PURE__ */ jsxs("div", { className: "atlas-options", children: [
    /* @__PURE__ */ jsxs(Row, { name: "모양", children: [
      /* @__PURE__ */ jsx(Btn, { label: "부드러운 곡선", active: !s.pathfindingMethod, onClick: () => style({ pathfindingMethod: void 0 }), children: /* @__PURE__ */ jsx(Icon.Curve, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "직각", active: s.pathfindingMethod === "square", onClick: () => style({ pathfindingMethod: "square" }), children: /* @__PURE__ */ jsx(Icon.Elbow, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "직선", active: s.pathfindingMethod === "direct", onClick: () => style({ pathfindingMethod: "direct" }), children: /* @__PURE__ */ jsx(Icon.Straight, {}) })
    ] }),
    /* @__PURE__ */ jsxs(Row, { name: "선", children: [
      /* @__PURE__ */ jsx(Btn, { label: "실선", active: !s.path, onClick: () => style({ path: void 0 }), children: /* @__PURE__ */ jsx(Icon.Solid, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "긴 점선", active: s.path === "long-dashed" || s.path === "short-dashed", onClick: () => style({ path: "long-dashed" }), children: /* @__PURE__ */ jsx(Icon.Dashed, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "점선", active: s.path === "dotted", onClick: () => style({ path: "dotted" }), children: /* @__PURE__ */ jsx(Icon.Dotted, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "흐르는 선", active: !!s.flow, onClick: () => style({ flow: !s.flow }), children: /* @__PURE__ */ jsx(Icon.Flow, {}) })
    ] }),
    /* @__PURE__ */ jsxs(Row, { name: "굵기", children: [
      /* @__PURE__ */ jsx(Btn, { label: "가늘게", active: s.weight === "thin", onClick: () => style({ weight: "thin" }), children: /* @__PURE__ */ jsx(Icon.Thin, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "보통", active: !s.weight, onClick: () => style({ weight: void 0 }), children: /* @__PURE__ */ jsx(Icon.Solid, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "굵게", active: s.weight === "bold", onClick: () => style({ weight: "bold" }), children: /* @__PURE__ */ jsx(Icon.Bold, {}) })
    ] }),
    /* @__PURE__ */ jsxs(Row, { name: "화살표", children: [
      /* @__PURE__ */ jsx(Btn, { label: "화살표 한쪽", active: ends === "none-arrow", onClick: () => onChange({ ends: ["none", "arrow"] }), children: /* @__PURE__ */ jsx(Icon.ArrowRight, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "화살표 양쪽", active: ends === "arrow-arrow", onClick: () => onChange({ ends: ["arrow", "arrow"] }), children: /* @__PURE__ */ jsx(Icon.ArrowBoth, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "화살표 없음", active: ends === "none-none", onClick: () => onChange({ ends: ["none", "none"] }), children: /* @__PURE__ */ jsx(Icon.Line, {}) })
    ] }),
    children
  ] });
}
function Row({ name, children }) {
  return /* @__PURE__ */ jsxs("div", { className: "atlas-options-row", role: "group", "aria-label": name, children: [
    /* @__PURE__ */ jsx("span", { children: name }),
    children
  ] });
}
function LayoutButtons({ onPick }) {
  const icons = { mindmap: /* @__PURE__ */ jsx(Icon.LayoutBoth, {}), right: /* @__PURE__ */ jsx(Icon.Tidy, {}), down: /* @__PURE__ */ jsx(Icon.LayoutDown, {}), radial: /* @__PURE__ */ jsx(Icon.LayoutRadial, {}) };
  return /* @__PURE__ */ jsx(Fragment, { children: LAYOUTS.map((l) => /* @__PURE__ */ jsx(Btn, { label: l.name, onClick: () => onPick(l.id), children: icons[l.id] }, l.id)) });
}
function SelectionBar(props) {
  const [panel, setPanel] = useState();
  const { nodes, edges } = props;
  const items = [...nodes, ...edges];
  const key = items.map((i) => i.id).join();
  const color = items.length && items.every((i) => i.color === items[0].color) ? items[0].color : void 0;
  const lines = !nodes.length && edges.length > 0;
  const texts = nodes.filter((n) => n.type === "text" && !isInk(n));
  const first = texts[0];
  const toggle = (p) => setPanel(panel === p ? void 0 : p);
  useEffect(() => setPanel(void 0), [key]);
  const pop = useRef(null);
  const [flip, setFlip] = useState(false);
  useLayoutEffect(() => {
    var _a;
    const el = pop.current;
    const room = (_a = el == null ? void 0 : el.closest(".atlas-root")) == null ? void 0 : _a.getBoundingClientRect();
    if (!el || !room) return setFlip(false);
    const need = el.offsetHeight + 70;
    const above = props.at.y, below = room.height - props.at.y;
    setFlip(props.below ? below < need && above > need : above < need && below > need - 60);
  }, [panel, key, props.below]);
  const shape = first && SHAPES.find((s) => s.id === shapeOf(first));
  return /* @__PURE__ */ jsxs("div", { className: "atlas-selbar", "data-ui": true, "data-below": props.below || void 0, style: { left: props.at.x, top: props.at.y }, onPointerDown: (e) => e.stopPropagation(), children: [
    panel && /* @__PURE__ */ jsxs("div", { className: "atlas-popover", ref: pop, "data-side": props.below !== flip ? "bottom" : "top", children: [
      panel === "color" && /* @__PURE__ */ jsx(Swatches, { value: color, onPick: props.onColor }),
      panel === "line" && edges[0] && /* @__PURE__ */ jsx(LineOptions, { look: edges[0], onChange: props.onLine, children: /* @__PURE__ */ jsxs("div", { className: "atlas-options-foot", children: [
        /* @__PURE__ */ jsxs("button", { type: "button", className: "atlas-btn", onClick: props.onSwap, children: [
          /* @__PURE__ */ jsx(Icon.Swap, {}),
          "방향 바꾸기"
        ] }),
        /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", onClick: props.onLineEverywhere, children: "모든 선에 적용" }),
        /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", onClick: props.onLineDefault, children: "새 선도 이렇게" })
      ] }) }),
      panel === "shape" && first && SHAPES.map((s) => /* @__PURE__ */ jsx(Btn, { label: s.name, active: shapeOf(first) === s.id, onClick: () => props.onShape(s.id), children: s.icon }, s.id)),
      panel === "text" && first && /* @__PURE__ */ jsx(TextOptions, { node: first, onChange: props.onText }),
      panel === "align" && /* @__PURE__ */ jsxs("div", { className: "atlas-popover-grid", children: [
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
      ] })
    ] }, panel),
    /* @__PURE__ */ jsxs("div", { className: "atlas-selbar-row", children: [
      /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", "aria-label": "색", title: "색 (⌥1부터 ⌥6)", "data-active": panel === "color" || void 0, onClick: () => toggle("color"), children: /* @__PURE__ */ jsx("span", { className: "atlas-dot", style: { background: cssColor(color) ?? "transparent" }, "data-empty": !color || void 0 }) }),
      lines && /* @__PURE__ */ jsx(Btn, { label: "선 모양", active: panel === "line", onClick: () => toggle("line"), children: /* @__PURE__ */ jsx(Icon.Curve, {}) }),
      shape && /* @__PURE__ */ jsx(Btn, { label: "모양", active: panel === "shape", onClick: () => toggle("shape"), children: shape.icon }),
      first && /* @__PURE__ */ jsx(Btn, { label: "글꼴과 크기", active: panel === "text", onClick: () => toggle("text"), children: /* @__PURE__ */ jsx("span", { className: "atlas-aa", children: "가" }) }),
      nodes.length > 1 && /* @__PURE__ */ jsx(Btn, { label: "정렬", active: panel === "align", onClick: () => toggle("align"), children: /* @__PURE__ */ jsx(Icon.AlignLeft, {}) }),
      props.onEdit && /* @__PURE__ */ jsx(Btn, { label: lines ? "이름표 쓰기" : "고쳐 쓰기", shortcut: "Enter", onClick: props.onEdit, children: /* @__PURE__ */ jsx(Icon.Pencil, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "지우기", shortcut: "Delete", onClick: props.onDelete, children: /* @__PURE__ */ jsx(Icon.Trash, {}) }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          className: "atlas-btn",
          "aria-label": "더 보기",
          title: "더 보기",
          onClick: (e) => {
            const r = e.currentTarget.getBoundingClientRect();
            props.onMore({ x: r.left, y: r.bottom + 8 });
          },
          children: /* @__PURE__ */ jsx(Icon.More, {})
        }
      )
    ] })
  ] });
}
function TextOptions({ node, onChange }) {
  const s = node.styleAttributes ?? {};
  const size = Math.round(fontSizeOf(node));
  return /* @__PURE__ */ jsxs("div", { className: "atlas-options", children: [
    /* @__PURE__ */ jsx("div", { className: "atlas-fonts", children: FONTS.map((f) => /* @__PURE__ */ jsx("button", { type: "button", "data-active": s.font === f.id || void 0, "data-font": f.id, onClick: () => onChange({ font: f.id, fontSize: void 0 }), children: f.name }, f.name)) }),
    /* @__PURE__ */ jsxs("div", { className: "atlas-options-row", children: [
      /* @__PURE__ */ jsx("span", { children: "크기" }),
      /* @__PURE__ */ jsx(Btn, { label: "작게", onClick: () => onChange({ fontSize: Math.max(8, Math.round(size / 1.2)) }), children: /* @__PURE__ */ jsx(Icon.ZoomOut, {}) }),
      /* @__PURE__ */ jsx("output", { children: size }),
      /* @__PURE__ */ jsx(Btn, { label: "크게", onClick: () => onChange({ fontSize: Math.min(300, Math.round(size * 1.2)) }), children: /* @__PURE__ */ jsx(Icon.ZoomIn, {}) }),
      /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
      /* @__PURE__ */ jsx(Btn, { label: "왼쪽으로", active: !s.textAlign, onClick: () => onChange({ textAlign: void 0 }), children: /* @__PURE__ */ jsx(Icon.TextLeft, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "가운데로", active: s.textAlign === "center", onClick: () => onChange({ textAlign: "center" }), children: /* @__PURE__ */ jsx(Icon.TextCenter, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "오른쪽으로", active: s.textAlign === "right", onClick: () => onChange({ textAlign: "right" }), children: /* @__PURE__ */ jsx(Icon.TextRight, {}) })
    ] })
  ] });
}
const APPLE = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const keyName = (k) => APPLE ? k : k.replace(/⌥⌘/g, "Ctrl+Alt+").replace(/⇧⌘/g, "Ctrl+Shift+").replace(/⌘/g, "Ctrl+").replace(/⇧/g, "Shift+").replace(/⌥ ?/g, "Alt+").replace(/\+ /g, " ");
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
      title: shortcut ? `${label} (${keyName(shortcut)})` : label,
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
  var _a, _b;
  const [open, setOpen] = useState();
  const ref = useRef(null);
  const { tool } = props;
  useEffect(() => {
    if (!open) return;
    const away = (e) => {
      var _a2;
      return !((_a2 = ref.current) == null ? void 0 : _a2.contains(e.target)) && setOpen(void 0);
    };
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  }, [open]);
  useEffect(() => setOpen(void 0), [tool]);
  const toggle = (p) => setOpen(open === p ? void 0 : p);
  const pick = (run) => () => {
    setOpen(void 0);
    run();
  };
  return /* @__PURE__ */ jsxs("div", { className: "atlas-dock", "data-ui": true, ref, children: [
    open && /* @__PURE__ */ jsxs("div", { className: "atlas-popover", children: [
      open === "shape" && SHAPES.map((s) => /* @__PURE__ */ jsx(Btn, { label: s.name, onClick: pick(() => props.onShape(s.id)), children: s.icon }, s.id)),
      open === "line" && /* @__PURE__ */ jsx(LineOptions, { look: props.line, onChange: props.onLine, children: /* @__PURE__ */ jsxs("div", { className: "atlas-options-foot", children: [
        /* @__PURE__ */ jsx("span", { children: "새로 긋는 선의 모양" }),
        /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", onClick: pick(props.onLineEverywhere), children: "지금 있는 선에도 적용" })
      ] }) }),
      open === "tidy" && /* @__PURE__ */ jsxs("div", { className: "atlas-options", children: [
        /* @__PURE__ */ jsxs("div", { className: "atlas-options-row", children: [
          /* @__PURE__ */ jsx("span", { children: "정리" }),
          /* @__PURE__ */ jsx(LayoutButtons, { onPick: (m) => pick(() => props.onLayout(m))() })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "atlas-options-foot", children: [
          /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", onClick: pick(props.onColorBranches), children: "가지마다 색 입히기" }),
          /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", onClick: pick(props.onOutline), children: "목록으로 지도 만들기" })
        ] })
      ] })
    ] }, open),
    tool === "pen" && !open && /* @__PURE__ */ jsxs("div", { className: "atlas-popover", children: [
      /* @__PURE__ */ jsx(Swatches, { value: props.pen.color, onPick: (color) => props.setPen({ color }) }),
      /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
      [2, 4, 8].map((n) => /* @__PURE__ */ jsx(Btn, { label: `굵기 ${n}`, active: props.pen.size === n, onClick: () => props.setPen({ size: n }), children: /* @__PURE__ */ jsx("span", { className: "atlas-pen-dot", style: { width: n + 3, height: n + 3 } }) }, n))
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "atlas-toolbar", children: [
      /* @__PURE__ */ jsx(Btn, { label: "선택", shortcut: "V", active: tool === "select", onClick: () => props.setTool("select"), children: /* @__PURE__ */ jsx(Icon.Pointer, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "화면 옮기기", shortcut: "H 또는 스페이스", active: tool === "hand", onClick: () => props.setTool("hand"), children: /* @__PURE__ */ jsx(Icon.Hand, {}) }),
      /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
      /* @__PURE__ */ jsx(Btn, { label: "바로 쓰기", shortcut: "T", active: tool === "text", onClick: () => props.setTool(tool === "text" ? "select" : "text"), children: /* @__PURE__ */ jsx(Icon.Text, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "카드 추가", shortcut: "N", onClick: () => props.onShape("card"), children: /* @__PURE__ */ jsx(Icon.Card, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "도형", active: open === "shape", onClick: () => toggle("shape"), children: /* @__PURE__ */ jsx(Icon.Shapes, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "펜", shortcut: "P", active: tool === "pen", onClick: () => props.setTool(tool === "pen" ? "select" : "pen"), children: /* @__PURE__ */ jsx(Icon.Pen, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "그림 넣기", onClick: props.onImage, children: /* @__PURE__ */ jsx(Icon.Image, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "링크 카드", onClick: props.onLink, children: /* @__PURE__ */ jsx(Icon.Link, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "섹션", shortcut: "S", active: tool === "section", onClick: props.onGroup, children: /* @__PURE__ */ jsx(Icon.Group, {}) }),
      /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
      /* @__PURE__ */ jsx(Btn, { label: "선 모양", active: open === "line", onClick: () => toggle("line"), children: ((_a = props.line.styleAttributes) == null ? void 0 : _a.pathfindingMethod) === "square" ? /* @__PURE__ */ jsx(Icon.Elbow, {}) : ((_b = props.line.styleAttributes) == null ? void 0 : _b.pathfindingMethod) === "direct" ? /* @__PURE__ */ jsx(Icon.Straight, {}) : /* @__PURE__ */ jsx(Icon.Curve, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "자동 정리", active: open === "tidy", onClick: () => toggle("tidy"), children: /* @__PURE__ */ jsx(Icon.Tidy, {}) }),
      /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
      /* @__PURE__ */ jsx(Btn, { label: "실행 취소", shortcut: "⌘Z", disabled: !props.canUndo, onClick: props.onUndo, children: /* @__PURE__ */ jsx(Icon.Undo, {}) }),
      /* @__PURE__ */ jsx(Btn, { label: "다시 실행", shortcut: "⇧⌘Z", disabled: !props.canRedo, onClick: props.onRedo, children: /* @__PURE__ */ jsx(Icon.Redo, {}) })
    ] })
  ] });
}
function ZoomControls(props) {
  return /* @__PURE__ */ jsxs("div", { className: "atlas-zoom", "data-ui": true, children: [
    /* @__PURE__ */ jsx(Btn, { label: "축소", shortcut: "⌘−", onClick: () => props.onZoom(1 / 1.25), children: /* @__PURE__ */ jsx(Icon.ZoomOut, {}) }),
    /* @__PURE__ */ jsxs("button", { type: "button", className: "atlas-btn atlas-zoom-value", title: `100%로 (${keyName("⌘0")})`, onClick: props.onReset, children: [
      Math.round(props.k * 100),
      "%"
    ] }),
    /* @__PURE__ */ jsx(Btn, { label: "확대", shortcut: "⌘+", onClick: () => props.onZoom(1.25), children: /* @__PURE__ */ jsx(Icon.ZoomIn, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "전체 보기", shortcut: "⇧1", onClick: props.onFit, children: /* @__PURE__ */ jsx(Icon.Fit, {}) }),
    /* @__PURE__ */ jsx(Btn, { label: "미니맵", active: props.minimap, onClick: props.onMinimap, className: "atlas-hide-narrow", children: /* @__PURE__ */ jsx(Icon.Map, {}) })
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
function SearchPalette({ nodes, commands, onPick, onClose }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = nodes.filter((n) => {
      const text = nodeText(n).toLowerCase();
      return !(n.type === "text" && n.ink) && words.every((w) => text.includes(w));
    }).sort((a, b) => a.y - b.y || a.x - b.x);
    const cmds = commands.filter((c) => words.every((w) => c.name.toLowerCase().includes(w)));
    return words.length ? [...list.slice(0, 40), ...cmds] : [...cmds, ...list.slice(0, 40)];
  }, [nodes, commands, q]);
  const choose = (r) => {
    if ("run" in r && typeof r.run === "function") {
      onClose();
      r.run();
    } else onPick(r);
  };
  const listRef = useRef(null);
  useEffect(() => {
    var _a, _b;
    (_b = (_a = listRef.current) == null ? void 0 : _a.querySelector("[data-active]")) == null ? void 0 : _b.scrollIntoView({ block: "nearest" });
  }, [i]);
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
          placeholder: "카드나 할 일 찾기",
          value: q,
          onChange: (e) => setQ(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "ArrowDown") setI((x) => Math.min(results.length - 1, x + 1));
            else if (e.key === "ArrowUp") setI((x) => Math.max(0, x - 1));
            else if (e.key === "Enter" && results[i] && !e.nativeEvent.isComposing) choose(results[i]);
            else if (e.key === "Escape") onClose();
            else return;
            e.preventDefault();
          }
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("ul", { className: "atlas-palette-list", ref: listRef, children: [
      results.map((n, idx) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("button", { type: "button", "data-active": idx === i || void 0, onMouseMove: () => setI(idx), onClick: () => choose(n), children: "run" in n && typeof n.run === "function" ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Icon.Spark, {}),
        /* @__PURE__ */ jsxs("span", { className: "atlas-palette-title", children: [
          n.name,
          n.hint && /* @__PURE__ */ jsx("kbd", { children: keyName(n.hint) })
        ] })
      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: "atlas-dot", style: { background: cssColor(n.color) ?? "transparent" }, "data-empty": !n.color || void 0 }),
        /* @__PURE__ */ jsx("span", { className: "atlas-palette-title", children: nodeTitle(n) }),
        q && /* @__PURE__ */ jsx("span", { className: "atlas-palette-snippet", children: snippet(n) })
      ] }) }) }, n.id)),
      !results.length && /* @__PURE__ */ jsx("li", { className: "atlas-palette-empty", children: "맞는 것이 없어요." })
    ] })
  ] }) });
}
const KEYS = [
  ["빈 곳 두 번 누르기, T", "그 자리에 바로 쓰기"],
  ["N", "새 카드"],
  ["P", "펜으로 그리기"],
  ["두 번 누르기, Enter", "고쳐 쓰기"],
  ["Tab", "이어진 카드 만들기 (쓰는 중에도 됩니다)"],
  ["⇧Enter", "나란한 카드 만들기"],
  ["카드 옆 동그라미 끌기", "연결하기. 빈 곳에 놓으면 새 카드"],
  ["선을 고르고 끝점 끌기", "다른 카드로 다시 잇기"],
  ["오른쪽 버튼", "할 수 있는 일 모두 보기"],
  ["⌘K", "카드와 할 일 찾기"],
  ["⌘.", "가지 접기와 펼치기"],
  ["⌘] / ⌘[", "맨 앞으로 / 맨 뒤로"],
  ["⌥⌘C / ⌥⌘V", "꾸밈만 복사 / 붙이기"],
  ["⌥1부터 ⌥6, ⌥0", "색 바꾸기, 색 없애기"],
  ["S", "끌어서 섹션 그리기"],
  ["⌘G / ⇧⌘G", "고른 카드를 섹션으로 묶기 / 풀기"],
  ["⌘C, ⌘X, ⌘V, ⌘D", "복사, 잘라내기, 붙여넣기, 복제"],
  ["⌘Z / ⇧⌘Z", "실행 취소 / 다시 실행"],
  ["방향키", "고른 카드 옮기기 (Shift는 크게)"],
  ["스페이스 끌기, 휠", "화면 옮기기"],
  ["⌘휠, 핀치", "확대와 축소"],
  ["⇧1 / ⇧2", "전체 보기 / 고른 카드 보기"],
  ["⌥끌기", "격자와 자석 끄고 옮기기"]
];
function HelpSheet({ onClose }) {
  return /* @__PURE__ */ jsx("div", { className: "atlas-overlay", "data-ui": true, onPointerDown: onClose, children: /* @__PURE__ */ jsxs("div", { className: "atlas-help", onPointerDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "atlas-help-head", children: [
      /* @__PURE__ */ jsx("strong", { children: "단축키와 조작" }),
      /* @__PURE__ */ jsx(Btn, { label: "닫기", onClick: onClose, children: /* @__PURE__ */ jsx(Icon.Close, {}) })
    ] }),
    /* @__PURE__ */ jsx("dl", { children: KEYS.map(([k, v]) => /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("dt", { children: keyName(k) }),
      /* @__PURE__ */ jsx("dd", { children: v })
    ] }, k)) }),
    /* @__PURE__ */ jsx("p", { className: "atlas-help-touch", children: "휴대폰과 태블릿에서는 한 손가락으로 화면을 옮기고, 두 손가락으로 확대합니다. 카드를 길게 누르면 여러 장을 함께 고를 수 있고, 빈 곳을 길게 누른 채 끌면 영역으로 고릅니다." })
  ] }) });
}
function OutlineDialog({ onMake, onClose }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  return /* @__PURE__ */ jsx("div", { className: "atlas-overlay", "data-ui": true, onPointerDown: onClose, children: /* @__PURE__ */ jsxs(
    "form",
    {
      className: "atlas-help atlas-outline",
      onPointerDown: (e) => e.stopPropagation(),
      onKeyDown: (e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
      },
      onSubmit: (e) => {
        e.preventDefault();
        if (onMake(text)) onClose();
        else setBad(true);
      },
      children: [
        /* @__PURE__ */ jsxs("div", { className: "atlas-help-head", children: [
          /* @__PURE__ */ jsx("strong", { children: "목록으로 지도 만들기" }),
          /* @__PURE__ */ jsx(Btn, { label: "닫기", onClick: onClose, children: /* @__PURE__ */ jsx(Icon.Close, {}) })
        ] }),
        /* @__PURE__ */ jsx(
          "textarea",
          {
            autoFocus: true,
            value: text,
            rows: 10,
            placeholder: "- HTTP\n  - TCP 연결\n    - 3-way 핸드셰이크\n  - 캐시\n    - Cache-Control",
            onChange: (e) => {
              setText(e.target.value);
              setBad(false);
            }
          }
        ),
        bad && /* @__PURE__ */ jsx("p", { role: "alert", children: "두 줄이 넘는 목록이나 제목이 있어야 지도로 만들 수 있어요." }),
        /* @__PURE__ */ jsx("button", { type: "submit", className: "atlas-btn atlas-btn--main", disabled: !text.trim(), children: "지도 만들기" })
      ]
    }
  ) });
}
function PresentBar({ i, total, onGo, onEnd }) {
  return /* @__PURE__ */ jsxs("div", { className: "atlas-present", "data-ui": true, children: [
    /* @__PURE__ */ jsx(Btn, { label: "앞으로", shortcut: "←", disabled: i <= 0, onClick: () => onGo(i - 1), children: /* @__PURE__ */ jsx(Icon.Left, {}) }),
    /* @__PURE__ */ jsxs("output", { children: [
      i + 1,
      " / ",
      total
    ] }),
    /* @__PURE__ */ jsx(Btn, { label: "다음", shortcut: "→", disabled: i >= total - 1, onClick: () => onGo(i + 1), children: /* @__PURE__ */ jsx(Icon.Right, {}) }),
    /* @__PURE__ */ jsx("span", { className: "atlas-sep" }),
    /* @__PURE__ */ jsx("button", { type: "button", className: "atlas-btn", onClick: onEnd, children: "끝내기" })
  ] });
}
function ContextMenu({ at, items, onClose }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(at);
  useLayoutEffect(() => {
    var _a, _b;
    const el = ref.current;
    const box = (_a = el == null ? void 0 : el.offsetParent) == null ? void 0 : _a.getBoundingClientRect();
    if (!el || !box) return;
    const { offsetWidth: w, offsetHeight: h } = el;
    setPos({ x: Math.max(8, Math.min(at.x - box.left, box.width - w - 8)), y: Math.max(8, Math.min(at.y - box.top, box.height - h - 8)) });
    (_b = el.querySelector("button")) == null ? void 0 : _b.focus({ preventScroll: true });
  }, [at]);
  useEffect(() => {
    const away = (e) => {
      var _a;
      if (!((_a = ref.current) == null ? void 0 : _a.contains(e.target))) onClose();
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("wheel", away, { capture: true, passive: true });
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("wheel", away, true);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref,
      className: "atlas-menu",
      "data-ui": true,
      role: "menu",
      style: { left: pos.x, top: pos.y },
      onContextMenu: (e) => e.preventDefault(),
      onKeyDown: (e) => {
        var _a, _b;
        e.stopPropagation();
        const all = [...ref.current.querySelectorAll("button")];
        const i = all.indexOf(document.activeElement);
        if (e.key === "Escape") onClose();
        else if (e.key === "ArrowDown") (_a = all[(i + 1) % all.length]) == null ? void 0 : _a.focus();
        else if (e.key === "ArrowUp") (_b = all[(i - 1 + all.length) % all.length]) == null ? void 0 : _b.focus();
        else return;
        e.preventDefault();
      },
      children: items.map(
        (item, i) => item === "line" ? /* @__PURE__ */ jsx("hr", {}, i) : "row" in item ? /* @__PURE__ */ jsxs("div", { className: "atlas-menu-row", onClick: onClose, children: [
          /* @__PURE__ */ jsx("span", { children: item.name }),
          item.row
        ] }, item.id) : /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            role: "menuitem",
            "data-danger": item.danger || void 0,
            onClick: () => {
              onClose();
              item.run();
            },
            children: [
              /* @__PURE__ */ jsx("span", { children: item.name }),
              item.hint && /* @__PURE__ */ jsx("kbd", { children: keyName(item.hint) })
            ]
          },
          item.id
        )
      )
    }
  );
}
const FACE = { hand: "var(--atlas-hand)", sign: "var(--atlas-sign)", serif: "var(--atlas-serif)", mono: "var(--atlas-mono)" };
const HINT = "여기에 쓰세요";
function measurePlain(root, n) {
  var _a, _b;
  if (n.type !== "text") return n;
  const el = document.createElement("div");
  el.className = "atlas-plain";
  const wrap = (_a = n.styleAttributes) == null ? void 0 : _a.wrap;
  const font = (_b = n.styleAttributes) == null ? void 0 : _b.font;
  el.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;box-sizing:border-box;${wrap ? `width:${n.width}px;white-space:pre-wrap;overflow-wrap:anywhere;` : "width:max-content;"}--atlas-size:${fontSizeOf(n)}px;${font ? `--atlas-face:${FACE[font]};` : ""}`;
  el.textContent = (n.text || HINT) + (n.text.endsWith("\n") ? "​" : "");
  root.appendChild(el);
  const size = { width: wrap ? n.width : Math.ceil(el.offsetWidth) + 3, height: Math.ceil(el.offsetHeight) };
  el.remove();
  return size;
}
function refit(root, n) {
  var _a;
  if (!isPlain(n)) return n;
  const size = measurePlain(root, n);
  const grow = size.width - n.width;
  const a = (_a = n.styleAttributes) == null ? void 0 : _a.textAlign;
  return { ...n, ...size, x: n.x - (a === "center" ? grow / 2 : a === "right" ? grow : 0) };
}
const mod$1 = (e) => e.metaKey || e.ctrlKey;
function NodeEditor({ node, store, onDone, onChild }) {
  var _a;
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const end = el.value.length;
    el.setSelectionRange(end, end);
  }, []);
  const shaped = node.type === "text" && !isPlain(node) && !!((_a = node.styleAttributes) == null ? void 0 : _a.shape) && node.styleAttributes.shape !== "note";
  const text = node.type === "text" ? node.text : "";
  useLayoutEffect(() => {
    const el = ref.current;
    if (!shaped || !el) return;
    el.style.height = "0px";
    el.style.height = el.scrollHeight + "px";
  }, [shaped, text]);
  const ids = useMemo(() => /* @__PURE__ */ new Set([node.id]), [node.id]);
  const keys = (e) => {
    e.stopPropagation();
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape" || e.key === "Enter" && (mod$1(e) || node.type !== "text")) {
      e.preventDefault();
      onDone();
    } else if (e.key === "Tab" && !e.shiftKey && node.type === "text") {
      e.preventDefault();
      if (node.text.trim()) onChild();
      else onDone();
    }
  };
  const common = { className: "atlas-editing", onBlur: onDone, onKeyDown: keys, onPointerDown: (e) => e.stopPropagation(), spellCheck: false };
  if (node.type === "group")
    return /* @__PURE__ */ jsx("input", { ref, ...common, value: node.label ?? "", placeholder: "섹션 이름", onChange: (e) => store.updateNodes((n) => ({ ...n, label: e.target.value }), ids, false) });
  if (node.type === "link")
    return /* @__PURE__ */ jsxs("div", { className: "atlas-link-edit", children: [
      /* @__PURE__ */ jsx("span", { children: "링크 주소" }),
      /* @__PURE__ */ jsx("input", { ref, ...common, type: "url", value: node.url, placeholder: "https://", onChange: (e) => store.updateNodes((n) => ({ ...n, url: e.target.value.trim() }), ids, false) })
    ] });
  if (node.type !== "text") return null;
  const plain = isPlain(node);
  return /* @__PURE__ */ jsx(
    "textarea",
    {
      ref,
      ...common,
      rows: 1,
      value: node.text,
      placeholder: plain ? HINT : "글을 쓰세요",
      onChange: (e) => {
        var _a2;
        const el = e.target;
        const value = el.value;
        const root = el.closest(".atlas-root");
        if (plain) return store.updateNodes((n) => refit(root, { ...n, text: value }), ids, false);
        if (shaped) el.style.height = "0px";
        const need = el.scrollHeight + (shaped ? node.height - (((_a2 = el.parentElement) == null ? void 0 : _a2.clientHeight) ?? node.height) + 24 : 28);
        store.updateNodes((n) => ({ ...n, text: value, height: need > n.height ? snapToGrid(need + 10) : n.height }), ids, false);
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
        if (e.nativeEvent.isComposing) return;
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
const PREFS_KEY = "atlas:editor-prefs";
const DEFAULTS = { grid: true, minimap: false, font: "hand", line: {}, pen: { size: 4 } };
function loadPrefs() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}
const isTyping = (t) => {
  const el = t;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
};
const mod = (e) => e.metaKey || e.ctrlKey;
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const SIDES = ["top", "right", "bottom", "left"];
const SHAPE_SIZE = { pill: { width: 200, height: 60 }, circle: { width: 200, height: 120 }, diamond: { width: 220, height: 140 }, note: { width: 200, height: 160 } };
const isMedia = (n) => isInk(n) || n.type === "file" && isImagePath(n.file) || n.type === "link" && isImagePath(n.url);
let copiedLook;
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
function readDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}
function Editor(props) {
  var _a, _b, _c, _d, _e, _f;
  const [store] = useState(() => new EditorStore(props.value));
  store.onChange = props.onChange;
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
  store.line = prefs.line;
  const [overlay, setOverlay] = useState();
  const [menu, setMenu] = useState();
  const closeMenu = useCallback(() => setMenu(void 0), []);
  const [present, setPresent] = useState();
  const [space, setSpace] = useState(false);
  const [panning, setPanning] = useState(false);
  const gesture = useRef({ kind: "none" });
  const pinch = useRef(new Pinch());
  const speed = useRef(new Speed());
  const pointer = useRef(void 0);
  const lastTap = useRef(void 0);
  const lastPointer = useRef("mouse");
  const outside = (t) => {
    var _a2;
    return t instanceof Node && t !== document.body && !((_a2 = root.current) == null ? void 0 : _a2.contains(t));
  };
  const assets = props.assets ?? {};
  const [glide] = useState(
    () => new Glide(
      () => store.state.cam,
      (cam2) => store.set({ cam: cam2 })
    )
  );
  useEffect(() => () => glide.stop(), [glide]);
  const setCam = useCallback(
    (c) => {
      glide.stop();
      store.set({ cam: typeof c === "function" ? c(store.state.cam) : c });
    },
    [store, glide]
  );
  const animateTo = useCallback((target) => glide.to(target), [glide]);
  const fitTo = useCallback(
    (nodes, animate = true) => {
      const box = boundsOf(nodes);
      const v = store.state.view;
      if (!v.width) return;
      const top = Math.min(56, v.height * 0.1), bottom = Math.min(80, v.height * 0.12);
      const inner = box && fitBox(box, { width: v.width, height: v.height - top - bottom }, Math.min(44, v.width / 12), 1);
      const target = inner ? { ...inner, y: inner.y + top } : { x: v.width / 2, y: v.height / 2, k: 1 };
      if (animate) animateTo(target);
      else store.set({ cam: target });
    },
    [animateTo, store]
  );
  const focusNode = (n) => {
    if (store.folds.hidden.has(n.id)) {
      const over = store.doc.nodes.filter((x) => x.branchFolded && descendants(store.doc, x.id).has(n.id)).map((x) => x.id);
      toggleFold(over);
    }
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
      if (w.kind === "zoom" && w.step) glide.chase((c) => zoomAt(c, w.factor, w.at));
      else if (w.kind === "zoom") setCam((c) => zoomAt(c, w.factor, w.at));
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
    const n = editing.kind === "node" ? store.node(editing.id) : void 0;
    const empty = n && (n.type === "text" && !n.ink && !n.text.trim() || n.type === "link" && !n.url.trim());
    if (empty && (editing.fresh || isPlain(n))) {
      if (editing.fresh) {
        store.set({ editing: void 0 });
        store.cancel();
        store.select();
      } else {
        store.deleteSelection();
        store.end();
      }
      (_a2 = root.current) == null ? void 0 : _a2.focus({ preventScroll: true });
      return;
    }
    if ((n == null ? void 0 : n.type) === "text" && isPlain(n) && /\s$/.test(n.text)) store.amend({ ...store.doc, nodes: store.doc.nodes.map((x) => x.id === n.id ? { ...n, text: n.text.trimEnd() } : x) });
    store.set({ editing: void 0 });
    (_b2 = root.current) == null ? void 0 : _b2.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (n) grow([n.id]);
      if (!store.state.editing) store.end();
    });
  }, [store]);
  function grow(ids, exact = false) {
    var _a2;
    const el = root.current;
    if (!el) return;
    const extra = /* @__PURE__ */ new Map();
    for (const id of ids) {
      const node = store.node(id);
      if (!node || node.type !== "text" || node.ink) continue;
      if (isPlain(node)) {
        const next = refit(el, node);
        if (next.width !== node.width || next.height !== node.height) extra.set(id, next);
        continue;
      }
      const body = el.querySelector(`.atlas-node[data-id="${CSS.escape(id)}"] > .atlas-body`);
      if (exact && body && !((_a2 = node.styleAttributes) == null ? void 0 : _a2.shape)) {
        body.style.bottom = "auto";
        const height = Math.max(GRID * 3, Math.ceil(body.offsetHeight / GRID) * GRID);
        body.style.bottom = "";
        if (height !== node.height) extra.set(id, { ...node, height });
        continue;
      }
      const over = body ? body.scrollHeight - body.clientHeight : 0;
      if (over > 1) extra.set(id, { ...node, height: Math.ceil(node.height + over) });
    }
    if (extra.size) store.amend({ ...store.doc, nodes: store.doc.nodes.map((n) => extra.get(n.id) ?? n) });
  }
  const startEditing = useCallback(
    (kind, id) => {
      const node = kind === "node" ? store.node(id) : void 0;
      if ((node == null ? void 0 : node.type) === "file" || node && isInk(node)) return;
      store.set({ editing: { kind, id }, ...kind === "node" ? { selectedNodes: /* @__PURE__ */ new Set([id]), selectedEdges: /* @__PURE__ */ new Set() } : { selectedEdges: /* @__PURE__ */ new Set([id]), selectedNodes: /* @__PURE__ */ new Set() } });
    },
    [store]
  );
  useEffect(() => {
    if (s.editing) store.begin();
  }, [s.editing, store]);
  const font = prefs.font === "sans" ? void 0 : prefs.font;
  const written = useRef(/* @__PURE__ */ new Set());
  if (((_a = s.editing) == null ? void 0 : _a.kind) === "node") written.current.add(s.editing.id);
  useEffect(() => {
    var _a2, _b2;
    const again = () => {
      const ids = [...written.current].filter((id) => {
        var _a3;
        return id !== ((_a3 = store.state.editing) == null ? void 0 : _a3.id) && store.node(id);
      });
      if (ids.length) grow(ids.filter((id) => isPlain(store.node(id))));
    };
    (_b2 = (_a2 = document.fonts) == null ? void 0 : _a2.addEventListener) == null ? void 0 : _b2.call(_a2, "loadingdone", again);
    return () => {
      var _a3, _b3;
      return (_b3 = (_a3 = document.fonts) == null ? void 0 : _a3.removeEventListener) == null ? void 0 : _b3.call(_a3, "loadingdone", again);
    };
  }, [store]);
  const writeAt = (at) => {
    const base2 = styleNode({ id: newId(), type: "text", text: "", x: at.x, y: at.y, width: 0, height: 0 }, { border: "invisible", font });
    const node = refit(root.current, base2);
    store.addNode({ ...node, x: Math.round(at.x - 4), y: Math.round(at.y - fontSizeOf(node) * 0.7) }, { edit: true });
  };
  const addShape = (shape, at) => {
    if (shape === "text") return writeAt(at);
    const node = textNode(at, "", SHAPE_SIZE[shape]);
    store.addNode(shape === "card" ? node : styleNode(node, { shape }), { edit: true });
  };
  const addShapeCenter = (shape) => {
    let at = store.viewCenter();
    for (let i = 0; i < 12 && store.visible.some((n) => n.type !== "group" && pointIn(n, at, 10)); i++) at = { x: at.x + 40, y: at.y + 40 };
    addShape(shape, at);
  };
  const addLinked = (from, side, at, beside) => {
    var _a2, _b2;
    const inBranch = store.doc.edges.some((e) => e.toNode === from.id);
    const model = beside ?? from;
    const plain = isPlain(model);
    const color = beside ? beside.color : inBranch || plain ? from.color : void 0;
    let node = { id: newId(), type: "text", text: "", x: 0, y: 0, ...CARD, ...color ? { color } : {} };
    if (plain) node = refit(root.current, styleNode(node, { border: "invisible", font: (_a2 = model.styleAttributes) == null ? void 0 : _a2.font, fontSize: (_b2 = beside == null ? void 0 : beside.styleAttributes) == null ? void 0 : _b2.fontSize }));
    const spot = at ? { x: at.x - (side === "left" ? node.width : side === "right" ? 0 : node.width / 2), y: at.y - (side === "top" ? node.height : side === "bottom" ? 0 : node.height / 2) } : beside ? nextSpot(store.visible, beside, side === "left" || side === "right" ? "bottom" : "right", node) : nextSpot(store.visible, from, side, node);
    if (beside && !at && (side === "left" || side === "right")) {
      spot.x = side === "right" ? beside.x : beside.x + beside.width - node.width;
      spot.y = beside.y + beside.height + 30;
      for (let hit; hit = store.visible.find((n) => n.type !== "group" && overlaps({ ...node, ...spot }, n)); ) spot.y = hit.y + hit.height + 30;
    }
    node = { ...node, x: snapToGrid(spot.x), y: snapToGrid(spot.y) };
    if (from.branchFolded) toggleFold([from.id]);
    store.begin();
    store.addNode(node, { edit: true });
    store.addEdge({ fromNode: from.id, fromSide: side, toNode: node.id, toSide: OPPOSITE[side], ...color ? { color } : {} });
    const v = store.state.view;
    const p = toScreen(store.state.cam, center(node));
    if (p.x < 60 || p.y < 100 || p.x > v.width - 60 || p.y > v.height - 140) {
      const k = store.state.cam.k;
      const c = center(node);
      animateTo({ k, x: v.width / 2 - c.x * k, y: v.height / 2 - c.y * k });
    }
  };
  const addChild = (from, side) => addLinked(from, side ?? sideFor(store.doc, from));
  const addSibling = (node) => {
    const up = store.doc.edges.find((e) => e.toNode === node.id);
    const parent = store.node(up == null ? void 0 : up.fromNode);
    if (!parent) return addChild(node);
    addLinked(parent, up.fromSide ?? sideFor(store.doc, node), void 0, node);
  };
  const childWhileEditing = () => {
    var _a2;
    const id = (_a2 = store.state.editing) == null ? void 0 : _a2.id;
    finishEditing();
    requestAnimationFrame(
      () => requestAnimationFrame(() => {
        const node = store.node(id);
        if (node) addChild(node);
      })
    );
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
    const nodes = store.visible;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (n.id !== exclude && n.type !== "group" && !isInk(n) && pointIn(n, p)) return n;
    }
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (n.id !== exclude && n.type === "group" && pointIn(n, p) && !nodes.find((o) => o.id === exclude && contains(n, o))) return n;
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
      if (node.type === "group" && !target.closest(".atlas-group-label")) return writeAt(world);
      return startEditing("node", node.id);
    }
    writeAt(world);
  }
  function onPointerDown(e) {
    var _a2;
    lastPointer.current = e.pointerType;
    if (e.button === 2) return;
    const t = e.target;
    if (t.closest("[data-ui]") || t.closest(".atlas-editing")) return;
    if (store.state.editing) finishEditing();
    if (present) {
      goStep(present.i + 1);
      return;
    }
    glide.stop();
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
      store.set({ guides: void 0, wire: void 0, marquee: void 0, stroke: void 0, into: void 0 });
      return;
    }
    const world = toWorld(store.state.cam, p);
    const { tool } = store.state;
    if (e.button === 1 || tool === "hand" || space) {
      gesture.current = { kind: "pan", last: p, start: p, moved: true, touch };
      setPanning(true);
      return;
    }
    if (tool === "text") {
      gesture.current = { kind: "write", world, screen: p };
      return;
    }
    if (tool === "pen") {
      gesture.current = { kind: "draw" };
      store.select();
      store.set({ stroke: [world.x, world.y] });
      return;
    }
    if (tool === "section") {
      gesture.current = { kind: "section", start: world, screen: p, moved: false };
      store.select();
      return;
    }
    const end = t.closest("[data-end]");
    if (end) {
      const edge = store.doc.edges.find((x) => x.id === end.dataset.of);
      if (edge) gesture.current = { kind: "rewire", edge, end: end.dataset.end, moved: false };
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
      let only;
      if (e.shiftKey || e.metaKey || e.ctrlKey) {
        if (sel2.has(node.id)) toggle = node.id;
        else store.set({ selectedNodes: /* @__PURE__ */ new Set([...sel2, node.id]), selectedEdges: /* @__PURE__ */ new Set() });
      } else if (!sel2.has(node.id)) store.select([node.id]);
      else if (sel2.size > 1 && !touch) only = node.id;
      const picked = store.state.selectedNodes;
      const roots = store.doc.nodes.filter((n) => picked.has(n.id));
      const g = { kind: "move", start: world, screen: p, ids: store.carry(picked), box: boundsOf(roots) ?? node, doc: store.doc, moved: false, toggle, only, touch };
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
    var _a2, _b2, _c2;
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
        speed.current.add(p);
        return;
      }
      case "marquee": {
        const box = { x: Math.min(g.start.x, world.x), y: Math.min(g.start.y, world.y), width: Math.abs(world.x - g.start.x), height: Math.abs(world.y - g.start.y) };
        const ids = new Set(g.base);
        for (const n of store.visible) if (n.type === "group" ? contains(box, n) : overlaps(box, n)) ids.add(n.id);
        store.set({ marquee: box, selectedNodes: ids, selectedEdges: /* @__PURE__ */ new Set() });
        return;
      }
      case "section": {
        if (!g.moved && Math.hypot(p.x - g.screen.x, p.y - g.screen.y) < 6) return;
        g.moved = true;
        const snap = (v) => prefs.grid && !e.altKey ? snapToGrid(v) : Math.round(v);
        const [x1, y1, x2, y2] = [g.start.x, g.start.y, world.x, world.y].map(snap);
        store.set({ marquee: { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) } });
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
        const { delta, guides } = snapMove(store.folds.hidden.size ? g.doc.nodes.filter((n) => !store.folds.hidden.has(n.id)) : g.doc.nodes, g.box, g.ids, raw, cam2.k, prefs.grid && !e.altKey);
        const nodes = g.doc.nodes.map((n) => g.ids.has(n.id) ? { ...n, x: n.x + delta.x, y: n.y + delta.y } : n);
        const cards = nodes.filter((n) => store.state.selectedNodes.has(n.id));
        const into = cards.some((n) => n.type === "group") ? void 0 : cards.map((n) => {
          var _a3;
          return (_a3 = sectionAt(nodes, n, g.ids)) == null ? void 0 : _a3.id;
        }).find(Boolean);
        store.preview({ ...g.doc, nodes }, { guides, into });
        return;
      }
      case "resize": {
        const raw = { x: world.x - g.start.x, y: world.y - g.start.y };
        const plain = isPlain(g.node);
        const corner = g.handle.length === 2;
        const ratio = plain ? corner : e.shiftKey !== isMedia(g.node);
        const { box, guides } = snapResize(store.visible, g.node, g.handle, raw, cam2.k, prefs.grid && !e.altKey && !plain, ratio);
        let next = { ...g.node, ...box };
        if (plain && corner) next = refit(root.current, styleNode(next, { fontSize: Math.max(6, Math.round(fontSizeOf(g.node) * box.width / g.node.width * 10) / 10) }));
        else if (plain) next = refit(root.current, styleNode(next, { wrap: true }));
        if (plain && corner && g.handle.includes("w")) next = { ...next, x: g.node.x + g.node.width - next.width };
        if (plain && corner && g.handle.includes("n")) next = { ...next, y: g.node.y + g.node.height - next.height };
        store.preview({ ...g.doc, nodes: g.doc.nodes.map((n) => n.id === g.node.id ? next : n) }, { guides: plain ? void 0 : guides });
        return;
      }
      case "draw": {
        const more = ((_c2 = (_b2 = e.nativeEvent).getCoalescedEvents) == null ? void 0 : _c2.call(_b2)) ?? [];
        const stroke = [...store.state.stroke ?? []];
        for (const m of more.length ? more : [e]) {
          const w = toWorld(cam2, local(m));
          const n = stroke.length;
          if (Math.hypot(w.x - stroke[n - 2], w.y - stroke[n - 1]) * cam2.k >= 1.5) stroke.push(Math.round(w.x * 10) / 10, Math.round(w.y * 10) / 10);
        }
        store.set({ stroke });
        return;
      }
      case "rewire": {
        g.moved = true;
        const keep = store.node(g.end === "to" ? g.edge.fromNode : g.edge.toNode);
        if (!keep) return;
        const target = hitNode(world, keep.id);
        const path = routeEdge(store.node(g.edge.fromNode), store.node(g.edge.toNode), g.edge, []);
        store.set({ wire: { from: keep.id, side: g.end === "to" ? path.fromSide : path.toSide, to: world, target: target == null ? void 0 : target.id, targetSide: target ? nearestSide(target, world) : void 0, edge: g.edge.id } });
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
    var _a2;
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
        } else if (g.moved) {
          const v = speed.current.read();
          glide.fling(v.x, v.y);
        }
        break;
      case "write": {
        const id = (_a2 = under(e).closest("[data-id]")) == null ? void 0 : _a2.dataset.id;
        const node = store.node(id);
        store.set({ tool: "select" });
        if ((node == null ? void 0 : node.type) === "text" && !node.ink) startEditing("node", node.id);
        else writeAt(g.world);
        break;
      }
      case "draw":
        finishStroke();
        break;
      case "rewire": {
        const w = store.state.wire;
        store.set({ wire: void 0 });
        if (!g.moved || !(w == null ? void 0 : w.target)) break;
        const to = g.end === "to";
        store.updateEdges((x) => to ? { ...x, toNode: w.target, toSide: w.targetSide } : { ...x, fromNode: w.target, fromSide: w.targetSide }, /* @__PURE__ */ new Set([g.edge.id]));
        break;
      }
      case "marquee":
        store.set({ marquee: void 0 });
        break;
      case "section": {
        const box = store.state.marquee;
        store.set({ marquee: void 0, tool: "select" });
        if (!g.moved) store.groupSelection(g.start);
        else if (box) store.addSection({ ...box, width: Math.max(box.width, 80), height: Math.max(box.height, 60) });
        break;
      }
      case "move":
        if (g.moved) {
          store.preview({ ...store.doc, nodes: growSections(store.doc.nodes, g.ids) });
          store.end();
        } else if (g.toggle) store.toggleNode(g.toggle);
        else if (g.only) store.select([g.only]);
        store.set({ guides: void 0, into: void 0 });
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
          addLinked(store.node(g.from), g.side, world);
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
  function finishStroke() {
    const pts = store.state.stroke ?? [];
    store.set({ stroke: void 0 });
    if (pts.length < 2) return;
    const { size, color } = prefs.pen;
    const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
    const pad = size;
    const x = Math.floor(Math.min(...xs) - pad), y = Math.floor(Math.min(...ys) - pad);
    const w = Math.ceil(Math.max(...xs) + pad - x), h = Math.ceil(Math.max(...ys) + pad - y);
    const points = pts.map((v, i) => Math.round((v - (i % 2 ? y : x)) * 10) / 10);
    store.addNode({ id: newId(), type: "text", text: "", x, y, width: w, height: h, ...color ? { color } : {}, ink: { points, w, h, size } }, { select: false });
  }
  const sel = s.selectedNodes;
  const visible = store.visible;
  const shown = useMemo(() => s.motion ? visible.map((n) => s.motion.has(n.id) ? { ...n, ...s.motion.get(n.id) } : n) : visible, [visible, s.motion]);
  const folds = useMemo(() => foldSides(doc, store.folds.counts), [doc, store]);
  const selectedList = useMemo(() => shown.filter((n) => sel.has(n.id)), [shown, sel]);
  const nudge = (dx, dy) => {
    store.updateNodes((n) => ({ ...n, x: n.x + dx, y: n.y + dy }), store.carry());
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
    const picked = store.carry();
    const nodes = store.doc.nodes.filter((n) => picked.has(n.id));
    if (!nodes.length) return;
    const box = boundsOf(nodes);
    const ids = new Set(nodes.map((n) => n.id));
    store.insert(nodes, store.doc.edges.filter((e) => ids.has(e.fromNode) && ids.has(e.toNode)), { x: box.x + 40, y: box.y + 40 });
  };
  const nodeIds = () => [...store.state.selectedNodes];
  const one = () => store.state.selectedNodes.size === 1 ? store.node(nodeIds()[0]) : void 0;
  function toggleFold(ids) {
    const kids = new Set(store.doc.edges.map((e) => e.fromNode));
    const set = new Set(ids.filter((id) => kids.has(id)));
    if (!set.size) return;
    store.updateNodes((n) => {
      const { branchFolded, ...rest } = n;
      return branchFolded ? rest : { ...rest, branchFolded: true };
    }, set);
  }
  const unfold = useCallback(
    (id) => store.updateNodes((n) => {
      const { branchFolded: _b2, ...rest } = n;
      return rest;
    }, /* @__PURE__ */ new Set([id])),
    [store]
  );
  function layout(mode) {
    const picked = nodeIds();
    const ids = picked.length === 1 ? [picked[0], ...descendants(store.doc, picked[0])] : picked;
    const some = ids.length > 1;
    store.commit(layoutTree(store.doc, mode, some ? ids : void 0));
    if (!some) fitTo(store.visible);
  }
  const paintBranches = () => {
    var _a2;
    return store.commit(colorBranches(store.doc, (_a2 = one()) == null ? void 0 : _a2.id));
  };
  const applyLine = (e, p) => {
    const next = p.style ? styleEdge(e, p.style) : e;
    return p.ends ? { ...next, fromEnd: p.ends[0], toEnd: p.ends[1] } : next;
  };
  const lookOf = (e) => ({ ...e.fromEnd ? { fromEnd: e.fromEnd } : {}, ...e.toEnd ? { toEnd: e.toEnd } : {}, ...e.styleAttributes ? { styleAttributes: e.styleAttributes } : {} });
  const wearLine = (e, look) => {
    const { fromEnd: _f2, toEnd: _t, styleAttributes: _s, ...rest } = e;
    return { ...rest, ...lookOf(look) };
  };
  const allLines = (look) => store.commit({ ...store.doc, edges: store.doc.edges.map((e) => wearLine(e, look)) });
  function setShape(shape) {
    store.updateNodes((n) => {
      var _a2;
      if (n.type !== "text" || n.ink) return n;
      if (shape === "text") {
        if (isPlain(n)) return n;
        const text = n.text.replace(/^#{1,6}\s+/gm, "").replace(/\*\*(.+?)\*\*/g, "$1");
        return refit(root.current, styleNode({ ...n, text }, { border: "invisible", shape: void 0, font: ((_a2 = n.styleAttributes) == null ? void 0 : _a2.font) ?? font }));
      }
      const next = styleNode(n, { border: void 0, shape: shape === "card" ? void 0 : shape, wrap: void 0, ...isPlain(n) ? { fontSize: void 0 } : {} });
      const size = sizeForNode(next);
      const keep = !isPlain(n) && shape !== "diamond" && shape !== "circle";
      const width = keep ? n.width : size.width, height = keep ? Math.max(n.height, size.height) : size.height;
      return { ...next, width, height, x: Math.round(n.x + (n.width - width) / 2), y: Math.round(n.y + (n.height - height) / 2) };
    });
    setTimeout(() => grow(nodeIds()), 420);
  }
  function setText(patch) {
    if ("font" in patch && store.selectedNodeList.some(isPlain)) setPrefs({ font: patch.font ?? "sans" });
    store.updateNodes((n) => {
      if (n.type !== "text" || n.ink) return n;
      const next = styleNode(n, patch);
      return isPlain(next) ? refit(root.current, next) : next;
    });
    requestAnimationFrame(() => grow(nodeIds()));
  }
  function reorder(front) {
    const ids = store.carry();
    const a = store.doc.nodes.filter((n) => ids.has(n.id)), b = store.doc.nodes.filter((n) => !ids.has(n.id));
    store.commit({ ...store.doc, nodes: front ? [...b, ...a] : [...a, ...b] });
  }
  function copyLook() {
    const n = store.selectedNodeList[0];
    const e = store.doc.edges.find((x) => store.state.selectedEdges.has(x.id));
    if (n) copiedLook = { color: n.color, node: n.styleAttributes ?? {} };
    else if (e) copiedLook = { color: e.color, edge: lookOf(e) };
  }
  function pasteLook() {
    const look = copiedLook;
    if (!look) return;
    const { selectedNodes, selectedEdges, doc: doc2 } = store.state;
    const tint = (x) => {
      const { color: _c2, ...rest } = x;
      return look.color ? { ...rest, color: look.color } : rest;
    };
    store.commit({
      ...doc2,
      nodes: doc2.nodes.map((n) => {
        if (!selectedNodes.has(n.id)) return n;
        if (!look.node || n.type !== "text" || n.ink) return tint(n);
        const { styleAttributes: _s, ...bare } = tint(n);
        return refit(root.current, styleNode(bare, look.node));
      }),
      edges: doc2.edges.map((e) => selectedEdges.has(e.id) ? look.edge ? wearLine(tint(e), look.edge) : tint(e) : e)
    });
    requestAnimationFrame(() => grow(nodeIds()));
  }
  function chain() {
    const list = [...store.selectedNodeList].sort((a, b) => a.x - b.x || a.y - b.y);
    store.begin();
    for (let i = 1; i < list.length; i++) store.addEdge({ fromNode: list[i - 1].id, toNode: list[i].id });
    store.end();
  }
  function insertOutline(text, at) {
    const map = fromOutline(text);
    if (!map) return false;
    store.insert(map.nodes, map.edges, store.doc.nodes.length ? { x: boundsOf(store.doc.nodes).x, y: boundsOf(store.doc.nodes).y + boundsOf(store.doc.nodes).height + 120 } : { x: 0, y: 0 });
    const added = nodeIds();
    requestAnimationFrame(() => grow(added));
    fitTo(store.selectedNodeList);
    return true;
  }
  function explode() {
    const n = one();
    if ((n == null ? void 0 : n.type) !== "text") return;
    const map = fromOutline(n.text, "right");
    if (!map) return;
    store.begin();
    store.deleteSelection();
    store.insert(map.nodes, map.edges, { x: n.x, y: n.y });
    store.end();
    const added = nodeIds();
    requestAnimationFrame(() => grow(added));
  }
  const copyText = (cut = false) => {
    var _a2;
    const text = toClipboard(store.doc, store.carry());
    (_a2 = navigator.clipboard) == null ? void 0 : _a2.writeText(text).then(() => cut && store.deleteSelection()).catch(() => {
    });
  };
  const pasteHere = (at) => {
    var _a2;
    (_a2 = navigator.clipboard) == null ? void 0 : _a2.readText().then((t) => pasteText(t, at)).catch(() => {
    });
  };
  function startPresent() {
    var _a2, _b2;
    finishEditing();
    const groups = store.visible.filter((n) => n.type === "group").sort((a, b) => a.y - b.y || a.x - b.x);
    const steps = groups.length > 1 ? groups.map((g) => g.id) : readingOrder({ ...store.doc, nodes: store.visible }).map((r) => r.node.id);
    if (!steps.length) return;
    store.select();
    store.set({ hovered: void 0, tool: "select" });
    setPresent({ steps, i: 0, back: store.state.cam });
    (_b2 = (_a2 = root.current) == null ? void 0 : _a2.requestFullscreen) == null ? void 0 : _b2.call(_a2).catch(() => {
    });
  }
  function goStep(i) {
    if (!present) return;
    if (i >= present.steps.length) return endPresent();
    if (i >= 0) setPresent({ ...present, i });
  }
  function endPresent() {
    if (!present) return;
    setPresent(void 0);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {
    });
    animateTo(present.back);
  }
  const stepNode = present && store.node(present.steps[present.i]);
  useEffect(() => {
    if (!stepNode || !view.width) return;
    glide.to(fitBox(stepNode, view, Math.min(view.width, view.height) * (stepNode.type === "group" ? 0.06 : 0.22), stepNode.type === "group" ? 2 : 1.5), 700);
  }, [stepNode == null ? void 0 : stepNode.id, view.width, view.height]);
  const lineCommands = [
    { id: "lines-curve", name: "모든 선을 곡선으로", run: () => store.commit({ ...store.doc, edges: store.doc.edges.map((e) => styleEdge(e, { pathfindingMethod: void 0 })) }) },
    { id: "lines-elbow", name: "모든 선을 직각으로", run: () => store.commit({ ...store.doc, edges: store.doc.edges.map((e) => styleEdge(e, { pathfindingMethod: "square" })) }) },
    { id: "lines-straight", name: "모든 선을 직선으로", run: () => store.commit({ ...store.doc, edges: store.doc.edges.map((e) => styleEdge(e, { pathfindingMethod: "direct" })) }) }
  ];
  const mapCommands = () => [
    { id: "present", name: "발표하기", run: startPresent },
    { id: "layout-mindmap", name: "정리: 마인드맵", run: () => layout("mindmap") },
    { id: "layout-right", name: "정리: 오른쪽으로", run: () => layout("right") },
    { id: "layout-down", name: "정리: 아래로", run: () => layout("down") },
    { id: "layout-radial", name: "정리: 사방으로", run: () => layout("radial") },
    { id: "colors", name: "가지마다 색 입히기", run: paintBranches },
    ...doc.edges.length ? lineCommands : [],
    { id: "outline", name: "목록으로 지도 만들기", run: () => setOverlay("outline") },
    { id: "fit", name: "전체 보기", hint: "⇧1", run: () => fitTo(store.visible) },
    { id: "help", name: "단축키 보기", hint: "?", run: () => setOverlay("help") }
  ];
  const command = (id) => [...mapCommands(), ...props.commands ?? []].find((c) => c.id === id);
  function menuFor(world) {
    var _a2;
    const nodes = store.selectedNodeList;
    const edges = store.doc.edges.filter((e) => store.state.selectedEdges.has(e.id));
    const del = { id: "delete", name: "지우기", hint: "Delete", danger: true, run: () => store.deleteSelection() };
    const looks = [
      { id: "copy-look", name: "꾸밈 복사", hint: "⌥⌘C", run: copyLook },
      ...copiedLook ? [{ id: "paste-look", name: "꾸밈 붙이기", hint: "⌥⌘V", run: pasteLook }] : []
    ];
    if (nodes.length) {
      const n = nodes.length === 1 ? nodes[0] : void 0;
      const kids = n && store.doc.edges.some((e) => e.fromNode === n.id);
      const card = n && n.type !== "group" && !isInk(n);
      return [
        ...n && n.type !== "file" && !isInk(n) ? [{ id: "edit", name: "고쳐 쓰기", hint: "Enter", run: () => startEditing("node", n.id) }] : [],
        ...card ? [
          { id: "child", name: "이어진 카드 만들기", hint: "Tab", run: () => addChild(n) },
          { id: "sibling", name: "나란한 카드 만들기", hint: "⇧Enter", run: () => addSibling(n) }
        ] : [],
        ...kids ? [{ id: "fold", name: n.branchFolded ? "가지 펼치기" : "가지 접기", hint: "⌘.", run: () => toggleFold([n.id]) }] : [],
        ...(n == null ? void 0 : n.type) === "text" && fromOutline(n.text) ? [{ id: "explode", name: "목록을 가지로 펼치기", run: explode }] : [],
        ...kids || nodes.length > 1 ? [{ id: "layout", name: "정리", row: /* @__PURE__ */ jsx(LayoutButtons, { onPick: layout }) }] : [],
        ...kids ? [{ id: "colors", name: "가지마다 색 입히기", run: paintBranches }] : [],
        ...nodes.length > 1 ? [
          { id: "chain", name: "왼쪽부터 차례로 잇기", run: chain },
          { id: "group", name: "섹션으로 묶기", hint: "⌘G", run: () => void store.groupSelection() }
        ] : [],
        ...(n == null ? void 0 : n.type) === "group" ? [
          { id: "zoom", name: "이 섹션 크게 보기", hint: "⇧2", run: () => fitTo([n]) },
          { id: "hug", name: "안에 든 카드에 맞추기", run: () => store.hugSection(n.id) }
        ] : [],
        ...nodes.some((x) => x.type === "group") ? [{ id: "ungroup", name: "섹션 풀기", hint: "⇧⌘G", run: () => store.ungroup() }] : [],
        "line",
        { id: "copy", name: "복사", hint: "⌘C", run: () => copyText() },
        { id: "cut", name: "잘라내기", hint: "⌘X", run: () => copyText(true) },
        { id: "duplicate", name: "복제", hint: "⌘D", run: duplicate },
        ...looks,
        "line",
        { id: "front", name: "맨 앞으로", hint: "⌘]", run: () => reorder(true) },
        { id: "back", name: "맨 뒤로", hint: "⌘[", run: () => reorder(false) },
        del
      ];
    }
    if (edges.length)
      return [
        ...edges.length === 1 ? [{ id: "label", name: "이름표 쓰기", hint: "Enter", run: () => startEditing("edge", edges[0].id) }] : [],
        { id: "swap", name: "방향 바꾸기", run: swapEnds },
        { id: "everywhere", name: "이 모양을 모든 선에", run: () => allLines(edges[0]) },
        ...looks,
        "line",
        del
      ];
    return [
      { id: "write", name: "여기에 바로 쓰기", hint: "T", run: () => writeAt(world) },
      { id: "card", name: "여기에 카드", hint: "N", run: () => addShape("card", world) },
      { id: "section", name: "여기에 섹션", hint: "S", run: () => void store.groupSelection(world) },
      { id: "paste", name: "여기에 붙여넣기", hint: "⌘V", run: () => pasteHere(world) },
      { id: "all", name: "모두 고르기", hint: "⌘A", run: () => store.select(store.visible.map((n) => n.id)) },
      "line",
      ...doc.nodes.length > 1 ? [{ id: "layout", name: "정리", row: /* @__PURE__ */ jsx(LayoutButtons, { onPick: layout }) }] : [],
      ...mapCommands().filter((c) => !c.id.startsWith("layout") && c.id !== "help"),
      ...((_a2 = props.commands) == null ? void 0 : _a2.length) ? ["line", ...props.commands] : []
    ];
  }
  const swapEnds = () => store.updateEdges((ed) => ({ ...ed, fromNode: ed.toNode, toNode: ed.fromNode, fromSide: ed.toSide, toSide: ed.fromSide, fromEnd: ed.toEnd ?? "arrow", toEnd: ed.fromEnd ?? "none" }));
  if (props.handleRef)
    props.handleRef.current = {
      store,
      root: () => root.current,
      finish: finishEditing,
      run: (id) => {
        var _a2;
        return (_a2 = command(id)) == null ? void 0 : _a2.run();
      },
      reveal: (ids) => {
        const list = ids ? store.visible.filter((n) => ids.includes(n.id)) : store.visible;
        if (!list.length) return;
        const box = boundsOf(list);
        const v = store.state.view;
        const a = toScreen(store.state.cam, box), b = toScreen(store.state.cam, { x: box.x + box.width, y: box.y + box.height });
        if (ids && a.x > 20 && a.y > 70 && b.x < v.width - 20 && b.y < v.height - 80 && store.state.cam.k > 0.45) return;
        glide.to(fitBox(box, v, Math.min(90, v.width / 12), 1), 650);
      },
      apply: async (change, fit) => {
        if (store.state.editing) {
          finishEditing();
          await nextFrame();
          await nextFrame();
        }
        store.commit(change(store.doc));
        if (fit == null ? void 0 : fit.length) {
          await nextFrame();
          await nextFrame();
          grow(fit, true);
        }
      }
    };
  useEffect(() => {
    function onKey(e) {
      if (isTyping(e.target) || overlay || menu || outside(e.target)) return;
      const st = store.state;
      const only = one();
      const k = e.key;
      if (present) {
        if (k === "Escape") endPresent();
        else if (k === "ArrowRight" || k === "ArrowDown" || k === " " || k === "Enter" || k === "PageDown") goStep(present.i + 1);
        else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace") goStep(present.i - 1);
        else return;
        e.preventDefault();
        return;
      }
      if (mod(e) && k.toLowerCase() === "z") store[e.shiftKey ? "redo" : "undo"]();
      else if (mod(e) && k.toLowerCase() === "y") store.redo();
      else if (mod(e) && k.toLowerCase() === "a") store.select(store.visible.map((n) => n.id));
      else if (mod(e) && e.altKey && e.code === "KeyC") copyLook();
      else if (mod(e) && e.altKey && e.code === "KeyV") pasteLook();
      else if (mod(e) && k === ".") toggleFold(nodeIds());
      else if (mod(e) && (k === "]" || k === "[")) reorder(k === "]");
      else if (mod(e) && k.toLowerCase() === "d") duplicate();
      else if (mod(e) && k.toLowerCase() === "g") {
        if (e.shiftKey) store.ungroup();
        else store.groupSelection();
      } else if (mod(e) && (e.code === "KeyK" || e.code === "KeyF")) setOverlay("search");
      else if (mod(e) && (k === "=" || k === "+")) glide.chase((c) => zoomAt(c, 1.25, { x: st.view.width / 2, y: st.view.height / 2 }));
      else if (mod(e) && k === "-") glide.chase((c) => zoomAt(c, 0.8, { x: st.view.width / 2, y: st.view.height / 2 }));
      else if (mod(e) && k === "0") animateTo(zoomAt(st.cam, 1 / st.cam.k, { x: st.view.width / 2, y: st.view.height / 2 }));
      else if (mod(e)) return;
      else if (e.shiftKey && (e.code === "Digit1" || k === "!")) fitTo(store.visible);
      else if (e.shiftKey && (e.code === "Digit2" || k === "@")) fitTo(store.selectedNodeList.length ? store.selectedNodeList : store.visible);
      else if (e.altKey && /^Digit[0-6]$/.test(e.code)) setColor(e.code === "Digit0" ? void 0 : e.code.slice(5));
      else if (k === "Delete" || k === "Backspace") store.deleteSelection();
      else if (k === "Escape") {
        store.select();
        store.set({ tool: "select" });
      } else if (k === "Enter" && e.shiftKey && only) addSibling(only);
      else if (k === "Enter" || k === "F2") {
        if (only) startEditing("node", only.id);
        else if (st.selectedEdges.size === 1) startEditing("edge", [...st.selectedEdges][0]);
        else return;
      } else if (k === "Tab" && only && only.type !== "group") addChild(only, e.shiftKey ? "bottom" : void 0);
      else if (k.startsWith("Arrow") && st.selectedNodes.size) {
        const step = (prefs.grid ? 20 : 1) * (e.shiftKey ? 5 : 1);
        nudge(k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0, k === "ArrowUp" ? -step : k === "ArrowDown" ? step : 0);
      } else if (k.startsWith("Arrow")) {
        const d = 80;
        glide.chase((c) => ({ ...c, x: c.x + (k === "ArrowLeft" ? d : k === "ArrowRight" ? -d : 0), y: c.y + (k === "ArrowUp" ? d : k === "ArrowDown" ? -d : 0) }));
      } else if (e.code === "KeyV") store.set({ tool: "select" });
      else if (e.code === "KeyH") store.set({ tool: "hand" });
      else if (e.code === "KeyN") addShapeCenter("card");
      else if (e.code === "KeyT") store.set({ tool: "text" });
      else if (e.code === "KeyP") store.set({ tool: "pen" });
      else if (e.code === "KeyS") store.set({ tool: "section" });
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
      (_a2 = e.clipboardData) == null ? void 0 : _a2.setData("text/plain", toClipboard(store.doc, store.carry()));
      e.preventDefault();
      if (e.type === "cut") store.deleteSelection();
    }
    function onPaste(e) {
      if (isTyping(e.target) || overlay || present || outside(e.target)) return;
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
  const busy = gesture.current.kind === "rewire" || gesture.current.kind === "move" || gesture.current.kind === "resize" || !!s.marquee || !!s.wire;
  const atShown = (id) => id ? shown.find((n) => n.id === id) : void 0;
  const portNode = !s.editing && !present && s.tool === "select" ? s.wire ? void 0 : atShown(s.hovered) ?? single : void 0;
  const wired = !busy && !s.editing && s.selectedEdges.size === 1 && !sel.size ? doc.edges.find((e) => s.selectedEdges.has(e.id)) : void 0;
  const wiredPath = useMemo(() => {
    const a = wired && shown.find((n) => n.id === wired.fromNode), b = wired && shown.find((n) => n.id === wired.toNode);
    return a && b ? routeEdge(a, b, wired, shown) : void 0;
  }, [wired, shown]);
  const selBox = useMemo(() => boundsOf(selectedList), [selectedList]);
  const selEdges = useMemo(() => doc.edges.filter((e) => s.selectedEdges.has(e.id)), [doc.edges, s.selectedEdges]);
  let barAt;
  if (!busy && !s.editing && !menu && !present && !s.motion && (selBox || selEdges.length)) {
    let top, bottom, mid, left, right;
    if (selBox) {
      const a = toScreen(cam, { x: selBox.x, y: selBox.y });
      const b = toScreen(cam, { x: selBox.x + selBox.width, y: selBox.y + selBox.height });
      top = a.y - ((single == null ? void 0 : single.type) === "group" ? 40 * Math.max(cam.k, 1) : 0);
      bottom = b.y;
      mid = (a.x + b.x) / 2;
      left = a.x;
      right = b.x;
    } else {
      const ends = selEdges.flatMap((ed) => [atShown(ed.fromNode), atShown(ed.toNode)]).filter(Boolean);
      const box = boundsOf(ends) ?? { x: 0, y: 0, width: 0, height: 0 };
      const c = toScreen(cam, (wiredPath == null ? void 0 : wiredPath.mid) ?? center(box));
      top = c.y - 30;
      bottom = c.y + 30;
      mid = c.x;
      left = c.x - 30;
      right = c.x + 30;
    }
    const visible2 = bottom > 60 && top < view.height - 90 && right > 0 && left < view.width;
    const below = top < 120;
    const y = below ? Math.min(bottom + 14, view.height - 140) : top - 14;
    if (visible2) barAt = { at: { x: Math.max(150, Math.min(view.width - 150, mid)), y: Math.max(70, y) }, below };
  }
  const editor = (n) => /* @__PURE__ */ jsx(NodeEditor, { node: n, store, onDone: finishEditing, onChild: childWhileEditing }, n.id);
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
      "data-present": present ? "" : void 0,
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
        if (present || store.state.tool === "pen" || target.closest("[data-ui],.atlas-editing,[data-port],[data-handle],[data-end]")) return;
        onDouble(target, toWorld(store.state.cam, local(e)));
      },
      onContextMenu: (e) => {
        var _a2;
        const t = e.target;
        if (t.closest(".atlas-editing")) return;
        e.preventDefault();
        if (present || t.closest("[data-ui]") || lastPointer.current === "touch") return;
        finishEditing();
        const hit = under(e);
        const edge = hit.closest("[data-edge],[data-edge-label]");
        const id = (_a2 = hit.closest("[data-id]")) == null ? void 0 : _a2.dataset.id;
        if (edge) {
          const eid = edge.dataset.edge ?? edge.dataset.edgeLabel;
          if (!store.state.selectedEdges.has(eid)) store.select([], [eid]);
        } else if (id) {
          if (!store.state.selectedNodes.has(id)) store.select([id]);
        } else store.select();
        setMenu({ at: { x: e.clientX, y: e.clientY }, items: menuFor(toWorld(store.state.cam, local(e))) });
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
        /* @__PURE__ */ jsx("div", { className: "atlas-world", "data-far": cam.k < FAR || void 0, style: { transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`, "--atlas-k": cam.k }, children: /* @__PURE__ */ jsx(
          Scene,
          {
            nodes: shown,
            edges: doc.edges,
            folds,
            onUnfold: unfold,
            entering: s.entering,
            leaving: s.leaving,
            spotlight: stepNode && stepNode.type !== "group" ? stepNode.id : void 0,
            fitText: props.fitText,
            selectedNodes: s.selectedNodes,
            selectedEdges: s.selectedEdges,
            hovered: s.hovered,
            target: ((_b = s.wire) == null ? void 0 : _b.target) ?? s.into,
            editingId: ((_c = s.editing) == null ? void 0 : _c.kind) === "node" ? s.editing.id : void 0,
            renderEditor: editor,
            editingEdgeId: ((_d = s.editing) == null ? void 0 : _d.kind) === "edge" ? s.editing.id : void 0,
            renderEdgeEditor: edgeEditor,
            svgOverlay: /* @__PURE__ */ jsxs(Fragment, { children: [
              wirePath,
              s.stroke && /* @__PURE__ */ jsx("path", { className: "atlas-stroke", d: inkPath(s.stroke), strokeWidth: prefs.pen.size, style: prefs.pen.color ? { stroke: cssColor(prefs.pen.color) } : void 0 })
            ] }),
            children: /* @__PURE__ */ jsxs("div", { className: "atlas-layer atlas-layer--overlay", children: [
              ((_e = s.guides) == null ? void 0 : _e.x) && /* @__PURE__ */ jsx("div", { className: "atlas-guide atlas-guide--v", style: { left: s.guides.x.at, top: s.guides.x.from - 24, height: s.guides.x.to - s.guides.x.from + 48 } }),
              ((_f = s.guides) == null ? void 0 : _f.y) && /* @__PURE__ */ jsx("div", { className: "atlas-guide atlas-guide--h", style: { top: s.guides.y.at, left: s.guides.y.from - 24, width: s.guides.y.to - s.guides.y.from + 48 } }),
              selBox && selectedList.length > 1 && /* @__PURE__ */ jsx("div", { className: "atlas-selbox", style: { left: selBox.x, top: selBox.y, width: selBox.width, height: selBox.height } }),
              single && !s.editing && !busy && HANDLES.filter((h) => !isPlain(single) || h.length === 2 || h === "e" || h === "w").map((h) => /* @__PURE__ */ jsx(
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
              wired && wiredPath && ["from", "to"].map((end) => /* @__PURE__ */ jsx("div", { className: "atlas-end", "data-end": end, "data-of": wired.id, style: { left: wiredPath[end].x, top: wiredPath[end].y } }, end)),
              s.agent && /* @__PURE__ */ jsxs("div", { className: "atlas-agent", style: { left: s.agent.at.x, top: s.agent.at.y }, children: [
                /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M4 3 20 10.5l-7 2-3 7z" }) }),
                /* @__PURE__ */ jsx("span", { children: s.agent.label })
              ] }),
              portNode && !busy && SIDES.map((side) => {
                const a = anchor(portNode, side);
                return /* @__PURE__ */ jsx("div", { className: "atlas-port", "data-port": side, "data-node": portNode.id, style: { left: a.x, top: a.y } }, side);
              }),
              s.marquee && /* @__PURE__ */ jsx("div", { className: "atlas-marquee", "data-section": s.tool === "section" || void 0, style: { left: s.marquee.x, top: s.marquee.y, width: s.marquee.width, height: s.marquee.height } })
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
            onEdit: single && single.type !== "file" && !isInk(single) ? () => startEditing("node", single.id) : !selectedList.length && selEdges.length === 1 ? () => startEditing("edge", selEdges[0].id) : void 0,
            onAlign: (m) => store.commit({ ...store.doc, nodes: align(store.doc.nodes, [...store.state.selectedNodes], m) }),
            onDistribute: (axis) => store.commit({ ...store.doc, nodes: distribute(store.doc.nodes, [...store.state.selectedNodes], axis) }),
            onArrange: (axis) => store.commit({ ...store.doc, nodes: arrange(store.doc.nodes, [...store.state.selectedNodes], axis) }),
            onLine: (p) => store.updateEdges((ed) => applyLine(ed, p)),
            onLineEverywhere: () => selEdges[0] && allLines(selEdges[0]),
            onLineDefault: () => selEdges[0] && setPrefs({ line: lookOf(selEdges[0]) }),
            onSwap: swapEnds,
            onShape: setShape,
            onText: setText,
            onMore: (at) => setMenu({ at, items: menuFor(store.viewCenter()) })
          }
        ),
        /* @__PURE__ */ jsx(
          Toolbar,
          {
            tool: s.tool,
            setTool: (tool) => store.set({ tool }),
            onShape: addShapeCenter,
            onGroup: () => store.selectedNodeList.length ? void store.groupSelection() : store.set({ tool: s.tool === "section" ? "select" : "section" }),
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
            canRedo: s.canRedo,
            line: prefs.line,
            onLine: (p) => setPrefs({ line: lookOf(applyLine(prefs.line, p)) }),
            onLineEverywhere: () => allLines(prefs.line),
            onLayout: layout,
            onColorBranches: paintBranches,
            onOutline: () => setOverlay("outline"),
            pen: prefs.pen,
            setPen: (p) => setPrefs({ pen: { ...prefs.pen, ...p } })
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "atlas-corner atlas-corner--bottom-right", children: [
          prefs.minimap && doc.nodes.length > 0 && /* @__PURE__ */ jsx(Minimap, { nodes: shown, cam, view, onJump: (p) => setCam((c) => ({ ...c, x: view.width / 2 - p.x * c.k, y: view.height / 2 - p.y * c.k })) }),
          /* @__PURE__ */ jsx(
            ZoomControls,
            {
              k: cam.k,
              onZoom: (f) => animateTo(zoomAt(cam, f, { x: view.width / 2, y: view.height / 2 })),
              onFit: () => fitTo(store.visible),
              onReset: () => animateTo(zoomAt(cam, 1 / cam.k, { x: view.width / 2, y: view.height / 2 })),
              minimap: prefs.minimap,
              onMinimap: () => setPrefs({ minimap: !prefs.minimap })
            }
          )
        ] }),
        !doc.nodes.length && /* @__PURE__ */ jsxs("div", { className: "atlas-empty", children: [
          /* @__PURE__ */ jsx("strong", { children: "빈 캔버스" }),
          /* @__PURE__ */ jsx("span", { children: "아무 데나 두 번 누르고 바로 써 보세요." })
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
            commands: [...props.commands ?? [], ...mapCommands()],
            onClose: () => setOverlay(void 0),
            onPick: (n) => {
              setOverlay(void 0);
              focusNode(n);
            }
          }
        ),
        overlay === "outline" && /* @__PURE__ */ jsx(OutlineDialog, { onMake: (t) => insertOutline(t), onClose: () => setOverlay(void 0) }),
        menu && /* @__PURE__ */ jsx(ContextMenu, { at: menu.at, items: menu.items, onClose: closeMenu }),
        present && /* @__PURE__ */ jsx(PresentBar, { i: present.i, total: present.steps.length, onGo: goStep, onEnd: endPresent }),
        overlay === "help" && /* @__PURE__ */ jsx(HelpSheet, { onClose: () => setOverlay(void 0) })
      ]
    }
  ) });
}
export {
  Btn,
  Editor,
  EditorStore,
  Icon,
  download,
  fromClipboard,
  measurePlain,
  toClipboard,
  useEditorState
};
