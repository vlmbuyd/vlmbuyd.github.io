'use client';

import Link from 'next/link';
import { Fragment, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { track } from '@/scripts/analytics';
import { arrange, clusters, GRID, marquee, nearestSide, snap, snapMove, snapResize, translate, type Handle, type SnapGuides } from './alignment';
import { connect as route } from './geometry';
import { bounds, content, toBoard, toCanvas } from './board';
import { useDraft, makeEdge, place } from './useDraft';
import { EditorTools, CardDialog, LinkDialog, Swatches, Mark, type Input, type Sync } from './Editor';
import { readFile, useOwner, writeFile } from './github';
import { vars } from '@/lib/css';
import { Scene } from './Scene';
import { ink, type Board, type Card } from './model';
import s from './map.module.css';

type Point = { x: number; y: number };
type Side = 'top' | 'right' | 'bottom' | 'left';
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
const CORNERS: Handle[] = ['nw', 'ne', 'se', 'sw'];
const EDGES: Handle[] = ['n', 'e', 's', 'w'];
/** 카드 한 면의 가운데 */
const sidePoint = (n: { x: number; y: number; width: number; height: number }, side: Side) => ({
  x: n.x + (side === 'left' ? 0 : side === 'right' ? n.width : n.width / 2),
  y: n.y + (side === 'top' ? 0 : side === 'bottom' ? n.height : n.height / 2),
});
type Wire = { from: string; side?: Side; point: Point; to?: string; toSide?: Side };
type Camera = Point & { k: number };
type Drag = {
  origin: Point;
  target?: string;
  moved: boolean;
  mode: 'select' | 'pan' | 'move' | 'resize' | 'wire';
  retain: string[];
  handle?: Handle;
  side?: Side;
  /** 연결 도구로 카드를 눌러 시작한 연결 */
  fromLink?: boolean;
  preview?: Card[];
  members?: Map<string, Card>;
};
type Props = { map: Board; id: string; title: string; series: string; book: string; sha?: string };
const limit = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));
const center = (n: Card) => ({ x: n.x + n.width / 2, y: n.y + n.height / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const name = (n: Card) => n.plain.split('\n')[0].slice(0, 64) || '그림';
const readable = (n: Card) => n.type === 'text' || !!n.label;

export default function ConceptCanvas({ map: original, id, title, series, book, sha }: Props) {
  const owner = useOwner();
  const isOwner = owner.status === 'owner';
  // 주인이 편집을 시작하면 저장소의 최신 파일을 기준으로 삼습니다. 배포를 기다리는 동안에도 마지막 저장본에서 이어 갑니다.
  const [remote, setRemote] = useState(sha ? { board: original, sha } : undefined);
  const base = remote?.board ?? original;
  // ?practice 로 열면 저장하지 않는 연습 편집기를 띄웁니다. 초안도 따로 둡니다.
  const [practice, setPractice] = useState(false);
  useEffect(() => setPractice(new URLSearchParams(location.search).has('practice')), []);
  const draft = useDraft(practice ? id + ':practice' : id, base);
  const { editing, map } = draft;
  const latest = useRef(map);
  latest.current = map;
  const [sync, setSync] = useState<Sync>({ state: 'idle' });
  const path = `content/maps/${id}.canvas`;
  const [form, setForm] = useState<'add' | 'edit'>();
  const [linkForm, setLinkForm] = useState<string>();
  const [linking, setLinking] = useState(false);
  const [message, setMessage] = useState('');
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<Camera>({ k: 1, x: 0, y: 0 });
  const [moving, setMoving] = useState<Card[]>();
  const nodes = moving ?? map.nodes;
  const area = useMemo(() => bounds(map.nodes), [map.nodes]);
  const [selection, setSelection] = useState<string[]>([]);
  const selected = selection[0];
  const [multi, setMulti] = useState(false);
  const [range, setRange] = useState<ReturnType<typeof marquee>>();
  const highlighted = range?.ids ?? selection;
  const [grid, setGrid] = useState(true);
  const [guides, setGuides] = useState<SnapGuides>({});
  const [same, setSame] = useState<{ width?: boolean; height?: boolean }>({});
  const [hover, setHover] = useState<string>();
  const [wire, setWire] = useState<Wire>();
  const [edgeSel, setEdgeSel] = useState<string>();
  const [linkFrom, setLinkFrom] = useState<string>();
  useEffect(() => {
    if (!linking) {
      setLinkFrom(undefined);
      setWire(undefined);
    }
  }, [linking]);
  const [fromActivity, setFromActivity] = useState(false);
  const [cameBack, setCameBack] = useState(false);
  const select = (id?: string) => {
    setSelection(id ? [id] : []);
    setEdgeSel(undefined);
  };
  function chooseCard(id: string) {
    setSelection((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }
  const [query, search] = useState('');
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [stepIndex, setStep] = useState(0);
  const active = nodes.find((n) => n.id === selected);
  const points = useRef(new Map<number, Point>());
  const drag = useRef<Drag | null>(null);
  const input = useRef<HTMLInputElement>(null);
  /** 빈 곳을 두 번 눌러 카드를 추가할 때 그 자리를 기억합니다. */
  const addAt = useRef<Point | undefined>(undefined);
  /** 이 브라우저 안에서 복사한 카드와 연결 */
  const clipboard = useRef<{ nodes: Card[]; edges: Board['edges'] } | undefined>(undefined);
  const ordered = useMemo(() => nodes.filter(readable).sort((a, b) => a.y - b.y || a.x - b.x), [nodes]);
  const steps = useMemo(() => ordered.filter((n) => n.type === 'group' && /^\d\d$/.test(n.plain)).sort((a, b) => a.plain.localeCompare(b.plain)), [ordered]);
  const step = Math.min(stepIndex, steps.length - 1);
  const results = menu
    ? ordered.filter((n) => (query.trim() ? n.plain.toLowerCase().includes(query.trim().toLowerCase()) : n.text?.startsWith('#') || n.label))
    : [];
  const nearby = selected
    ? map.edges.flatMap((e) => {
        const other = selected === e.fromNode ? e.toNode : selected === e.toNode ? e.fromNode : undefined;
        const n = nodes.find((n) => n.id === other);
        return n ? [{ n, edge: e.id, label: e.label, forward: other === e.toNode }] : [];
      })
    : [];
  const minZoom = Math.max(0.0001, Math.min((size.w - 18) / area.width, (size.h - 18) / area.height, 1));
  function view(c: Point, k: number) {
    setCam({ k, x: size.w / 2 - c.x * k, y: size.h / 2 - c.y * k });
  }
  const zoom = useCallback(
    (factor: number, point?: Point, dx = 0, dy = 0) => {
      setCam((old) => {
        const k = limit(old.k * factor, minZoom, 5);
        const { x, y } = point ?? { x: size.w / 2, y: size.h / 2 };
        return { k, x: x - ((x - old.x) * k) / old.k + dx, y: y - ((y - old.y) * k) / old.k + dy };
      });
    },
    [minZoom, size],
  );
  function fit() {
    view({ x: area.x + area.width / 2, y: area.y + area.height / 2 }, minZoom);
    setLinking(false);
    select(undefined);
    setMenu(false);
  }
  function show(n: Card) {
    if (linking) {
      const source = map.nodes.find((m) => m.id === linkFrom);
      if (!source) {
        setLinkFrom(n.id);
        select(n.id);
        setMessage('이어질 카드를 누르세요. 다 이었으면 Esc를 누르세요.');
      } else if (n.id === source.id) setMessage('다른 카드를 누르세요.');
      else if (linkCards(source, n)) {
        setLinkFrom(n.id);
        select(n.id);
        setMessage('이어졌어요. 다음 카드를 누르면 계속 이어집니다.');
      }
      setMenu(false);
      frame.current?.focus({ preventScroll: true });
      return;
    }
    focusCard(n);
    if (!editing) track('concept_focus', { map: id });
  }
  function focusCard(n: Card) {
    const compact = size.w <= 610 && size.h < 520;
    const k = limit(Math.min((size.w - 52) / n.width, (size.h - (compact ? 254 : 156)) / n.height, Math.max(1, 320 / n.width)), minZoom, 4);
    const p = center(n);
    view({ x: p.x, y: p.y + (compact ? 18 : 24) / k }, k);
    select(n.id);
    setMenu(false);
    setHelp(false);
    frame.current?.focus({ preventScroll: true });
  }
  function jump(i: number, initial?: Card) {
    const n = initial ?? steps[i];
    if (!n) return;
    setLinking(false);
    setStep(i);
    select(undefined);
    setMenu(false);
    const k = limit(Math.min((size.w - 38) / n.width, (size.h - 64) / (n.height + 245)), minZoom, 1.15);
    view({ x: center(n).x, y: n.y - 230 + (size.h - 48) / k / 2 }, k);
    if (!initial && !editing) track('concept_step', { map: id, index: i });
  }
  function reset(board = map) {
    setMoving(undefined);
    setLinking(false);
    const items = board.nodes.filter(readable).sort((a, b) => a.y - b.y || a.x - b.x);
    const first = items[0] ?? board.nodes[0];
    const start = first.width < 100 ? (items.find((n) => n.type === 'group' && n.y === first.y) ?? first) : first;
    const initial = items.filter((n) => n.type === 'group' && /^\d\d$/.test(n.plain)).sort((a, b) => a.plain.localeCompare(b.plain))[0];
    select(undefined);
    setStep(0);
    setMenu(false);
    setHelp(false);
    search('');
    if (initial) {
      jump(0, initial);
      return;
    }
    // 처음 열면 지도 전체가 한 화면에 들어오도록 축소해서 보여 줍니다.
    const box = bounds(board.nodes);
    const k = Math.max(0.0001, Math.min((size.w - 18) / box.width, (size.h - 18) / box.height, 1));
    setCam({ k, x: size.w / 2 - (box.x + box.width / 2) * k, y: size.h / 2 - (box.y + box.height / 2) * k });
  }
  useLayoutEffect(() => {
    const el = frame.current!;
    const observer = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      setSize((prev) => {
        if (prev.w === w && prev.h === h) return prev;
        return { w, h };
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const previous = useRef(size);
  useLayoutEffect(() => {
    if (!size.w) return;
    const old = previous.current;
    if (!old.w) reset();
    else setCam((c) => ({ ...c, x: c.x + (size.w - old.w) / 2, y: c.y + (size.h - old.h) / 2 }));
    previous.current = size;
  }, [size]);
  useEffect(() => {
    if (document.referrer) {
      const url = new URL(document.referrer);
      setFromActivity(url.origin === location.origin && url.pathname.replace(/\/$/, '') === '/activities/woowacourse');
      setCameBack(url.origin === location.origin && url.pathname !== location.pathname);
    }
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        !event.altKey &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.defaultPrevented &&
        !(event.target instanceof HTMLElement && (event.target.matches('input, textarea') || event.target.isContentEditable))
      ) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  useEffect(() => {
    const el = frame.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (drag.current?.mode === 'select') return;
      const r = el.getBoundingClientRect();
      zoom(Math.exp(-limit(e.deltaY * (e.ctrlKey ? 0.009 : e.deltaMode ? 0.06 : 0.002), -0.7, 0.7)), { x: e.clientX - r.left, y: e.clientY - r.top });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoom]);
  function pointer(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    setMenu(false);
    setHelp(false);
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointer(e);
    points.current.set(e.pointerId, p);
    if (points.current.size > 1) {
      drag.current = null;
      if (editing) {
        setRange(undefined);
        setMoving(undefined);
        setGuides({});
      }
      return;
    }
    const el = e.target as Element;
    if (editing) {
      const handle = el.closest<HTMLElement>('[data-handle]')?.dataset.handle as Handle | undefined;
      if (handle && active) {
        drag.current = { origin: p, target: active.id, moved: false, mode: 'resize', handle, retain: [] };
        return;
      }
      const port = el.closest<HTMLElement>('[data-port]');
      if (port) {
        drag.current = { origin: p, target: port.dataset.portNode, side: port.dataset.port as Side, moved: false, mode: 'wire', retain: [] };
        return;
      }
      const edge = el.closest<SVGElement>('[data-edge]')?.dataset.edge;
      if (edge && !linking) {
        setSelection([]);
        setEdgeSel(edge);
        drag.current = null;
        return;
      }
      const card = el.closest<HTMLElement>('[data-node]')?.dataset.node;
      if (linking && card) {
        drag.current = { origin: p, target: card, moved: false, mode: 'wire', retain: [], fromLink: true };
        return;
      }
    }
    const canSelect = editing && !linking && (multi || e.shiftKey);
    // 터치 브라우저는 빈 곳을 눌러도 가까운 카드를 대상으로 잡을 수 있다.
    const hit = canSelect && e.pointerType === 'touch' ? document.elementFromPoint(e.clientX, e.clientY) : (e.target as Element);
    const target = hit?.closest<HTMLElement>('[data-node]')?.dataset.node;
    const pan = e.shiftKey || !target || (!editing && cam.k < 0.3);
    drag.current = {
      origin: p,
      target,
      moved: false,
      mode: canSelect && !target ? 'select' : pan ? 'pan' : 'move',
      retain: e.shiftKey ? selection : [],
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const all = points.current,
      prev = all.get(e.pointerId);
    if (!prev) {
      if (!editing) return;
      const el = e.target as Element;
      const over =
        el.closest<HTMLElement>('[data-port-node]')?.dataset.portNode ??
        (el.closest('[data-handle]') ? active?.id : el.closest<HTMLElement>('[data-node]:not([data-group])')?.dataset.node);
      setHover(over);
      if (linking && linkFrom) {
        const w = world(pointer(e));
        const to = over && over !== linkFrom ? nodes.find((n) => n.id === over) : undefined;
        setWire({ from: linkFrom, point: w, to: to?.id, toSide: to ? nearestSide(to, w) : undefined });
      }
      return;
    }
    const p = pointer(e);
    all.set(e.pointerId, p);
    if (all.size === 2) {
      const other = [...all.values()].find((pt) => pt !== p)!;
      zoom(
        distance(p, other) / Math.max(1, distance(prev, other)),
        { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 },
        (p.x - prev.x) / 2,
        (p.y - prev.y) / 2,
      );
      return;
    }
    const d = drag.current;
    if (!d || all.size > 1) return;
    if (!d.moved && distance(p, d.origin) < 5) return;
    if (d.mode === 'select') {
      d.moved = true;
      setRange(marquee(map.nodes, d.origin, p, cam, d.retain));
      return;
    }
    if (d.mode === 'resize') {
      d.moved = true;
      const n = map.nodes.find((n) => n.id === d.target)!;
      const delta = { x: (p.x - d.origin.x) / cam.k, y: (p.y - d.origin.y) / cam.k };
      const r = e.altKey ? { box: resizeFree(n, d.handle ?? 'se', delta), guides: {}, same: {} } : snapResize(map, n, d.handle ?? 'se', delta, cam.k, grid);
      setGuides(r.guides);
      setSame(r.same);
      d.preview = map.nodes.map((m) => (m.id === n.id ? { ...m, ...r.box } : m));
      setMoving(d.preview);
      return;
    }
    if (d.mode === 'wire') {
      d.moved = true;
      const w = world(p);
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-node]:not([data-group])')?.dataset.node;
      const to = under && under !== d.target ? nodes.find((n) => n.id === under) : undefined;
      setWire({ from: d.target!, side: d.side, point: w, to: to?.id, toSide: to ? nearestSide(to, w) : undefined });
      return;
    }
    const dx = p.x - (d.moved ? prev : d.origin).x,
      dy = p.y - (d.moved ? prev : d.origin).y;
    d.moved = true;
    const target = nodes.find((n) => n.id === d.target);
    if (!target || d.mode === 'pan') {
      setCam((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
    } else if (editing) {
      const anchor = map.nodes.find((n) => n.id === d.target)!;
      if (!d.members) {
        const ids = selection.includes(anchor.id) ? selection : [anchor.id];
        d.members = clusters(map.nodes, ids).members;
        if (!linking) setSelection(ids);
      }
      const raw = { x: (p.x - d.origin.x) / cam.k, y: (p.y - d.origin.y) / cam.k };
      const aligned = e.altKey ? { delta: { x: Math.round(raw.x), y: Math.round(raw.y) }, guides: {} } : snapMove(map, anchor, d.members, raw, cam.k, grid);
      setGuides(aligned.guides);
      d.preview = translate(map.nodes, d.members, aligned.delta);
      setMoving(d.preview);
    } else {
      const x = limit(dx / cam.k, -target.x, map.width - target.width - target.x);
      const y = limit(dy / cam.k, -target.y, map.height - target.height - target.y);
      const contains = (n: Card) =>
        n.x >= target.x && n.x + n.width <= target.x + target.width && n.y >= target.y && n.y + n.height <= target.y + target.height;
      d.preview = (d.preview ?? nodes).map((n) =>
        n.id === target.id || ((target.inset || target.type === 'group') && contains(n)) ? { ...n, x: n.x + x, y: n.y + y } : n,
      );
      setMoving(d.preview);
    }
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!points.current.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && d) {
      if (d.mode === 'wire') {
        const source = map.nodes.find((n) => n.id === d.target);
        const to = wire?.to ? map.nodes.find((n) => n.id === wire.to) : undefined;
        if (!d.moved) {
          if (d.fromLink && source) show(source);
        } else if (source && to) {
          if (linkCards(source, to, d.side, wire?.toSide) && linking) {
            setLinkFrom(to.id);
            select(to.id);
          }
        } else if (source && !d.fromLink && wire) branch(source, d.side ?? nearestSide(source, wire.point), wire.point);
        if (!linking) setWire(undefined);
      } else if (!d.moved && d.mode === 'resize') {
        // 손잡이를 누르기만 했다면 아무것도 바꾸지 않습니다.
      } else if (!d.moved) {
        const n = nodes.find((n) => n.id === d.target);
        if (n && editing && !linking) {
          if (multi || e.shiftKey) chooseCard(n.id);
          else select(n.id);
        } else if (n) show(n);
        else if (!linking) select(undefined);
      } else if (d.mode === 'select') {
        setSelection(marquee(map.nodes, d.origin, pointer(e), cam, d.retain).ids);
      } else if (d.preview) {
        if (editing) {
          if (d.preview !== map.nodes) draft.commit(selection, { nodes: d.preview });
        } else track('concept_move', { map: id });
      }
    }
    if (editing) {
      setRange(undefined);
      setMoving(undefined);
      setGuides({});
      setSame({});
    }
    drag.current = null;
  }
  function world(p: Point) {
    return { x: (p.x - cam.x) / cam.k, y: (p.y - cam.y) / cam.k };
  }
  /** Alt를 누른 채 끌면 아무 데도 붙지 않고 손이 가는 대로 크기를 바꿉니다. */
  function resizeFree(n: Card, handle: Handle, delta: Point) {
    let left = n.x,
      top = n.y,
      right = n.x + n.width,
      bottom = n.y + n.height;
    if (handle.includes('e')) right = Math.max(left + 60, right + delta.x);
    if (handle.includes('w')) left = Math.min(right - 60, left + delta.x);
    if (handle.includes('s')) bottom = Math.max(top + 40, bottom + delta.y);
    if (handle.includes('n')) top = Math.min(bottom - 40, top + delta.y);
    return { x: Math.round(left), y: Math.round(top), width: Math.round(right - left), height: Math.round(bottom - top) };
  }
  /** 두 카드를 화살표로 잇습니다. 이미 이어져 있으면 알려만 줍니다. */
  function linkCards(a: Card, b: Card, fromSide?: Side, toSide?: Side) {
    if (map.edges.some((e) => e.fromNode === a.id && e.toNode === b.id)) {
      setMessage('이미 이어진 카드예요.');
      return false;
    }
    const edge = makeEdge(a, b);
    draft.commit(selection, { edges: [...map.edges, { ...edge, ...(fromSide && { fromSide }), ...(toSide && { toSide }) }] });
    return true;
  }
  /** 옵시디언 캔버스처럼 점을 끌어 빈 곳에 놓으면 그 자리에 이어진 새 카드를 만들고 바로 글을 쓰게 엽니다. */
  function branch(source: Card, side: Side, point: Point) {
    const width = 260,
      height = 120;
    const raw = {
      x: point.x - (side === 'left' ? width : side === 'right' ? 0 : width / 2),
      y: point.y - (side === 'top' ? height : side === 'bottom' ? 0 : height / 2),
    };
    const at = (v: number, axis: 'x' | 'y') => (grid ? snap(v, map.origin[axis]) : Math.round(v));
    const card: Card = { id: crypto.randomUUID(), type: 'text', text: '', inset: 0, x: at(raw.x, 'x'), y: at(raw.y, 'y'), width, height, ...content('') };
    const edge = { ...makeEdge(source, card), fromSide: side, toSide: OPPOSITE[side] };
    draft.commit(selection, { nodes: [...map.nodes, card], edges: [...map.edges, edge] });
    select(card.id);
    setForm('edit');
  }
  function removeEdge(edge: string) {
    draft.commit(selection, { edges: map.edges.filter((e) => e.id !== edge) });
    setEdgeSel(undefined);
  }
  function flipEdge(edge: string) {
    draft.commit(selection, {
      edges: map.edges.map((e) =>
        e.id === edge ? { ...e, fromNode: e.toNode, toNode: e.fromNode, fromSide: e.toSide, toSide: e.fromSide, fromEnd: e.toEnd, toEnd: e.fromEnd } : e,
      ),
    });
  }
  async function load() {
    setSync({ state: 'loading' });
    try {
      const file = await readFile(path);
      if (!file) throw Error('저장소에서 이 지도 파일을 찾지 못했어요.');
      const board = toBoard(JSON.parse(file.text));
      setRemote({ board, sha: file.sha });
      setSync({ state: 'idle' });
      toggleEditor(board);
    } catch (e) {
      setSync({ state: 'error', message: e instanceof Error ? e.message : '지도를 불러오지 못했어요.' });
    }
  }
  async function publish() {
    if (!isOwner || !remote || sync.state === 'saving' || !draft.hasDraft) return;
    const board = map;
    setSync({ state: 'saving' });
    try {
      const next = await writeFile(path, JSON.stringify(toCanvas(board), null, 2) + '\n', `${title} 컨셉맵 수정`, remote.sha);
      setRemote({ board, sha: next });
      // 저장하는 동안 더 고쳤다면 그 변경은 초안으로 남겨 둡니다.
      if (latest.current === board) draft.accept();
      setSync({ state: 'saved' });
    } catch (e) {
      setSync({ state: 'error', message: e instanceof Error ? e.message : '저장하지 못했어요.' });
    }
  }
  const publishByKey = useEffectEvent(publish);
  function toggleEditor(loaded?: Board) {
    if (!editing && !remote && !loaded && !practice) {
      load();
      return;
    }
    drag.current = null;
    setRange(undefined);
    select(undefined);
    setMulti(false);
    setLinking(false);
    setMenu(false);
    setHelp(false);
    setMoving(undefined);
    search('');
    setLinkForm(undefined);
    draft.setEditing(!editing);
    if (editing) reset(base);
    else if (loaded && (loaded.origin.x !== original.origin.x || loaded.origin.y !== original.origin.y)) reset(loaded);
  }
  /** 고른 카드를 감싸는 그룹을 만들고 이름을 바로 고칠 수 있게 엽니다. */
  function wrap() {
    const picked = map.nodes.filter((n) => selection.includes(n.id));
    if (!picked.length) return;
    const pad = GRID * 2;
    const x = Math.min(...picked.map((n) => n.x)) - pad,
      y = Math.min(...picked.map((n) => n.y)) - pad;
    const width = Math.max(...picked.map((n) => n.x + n.width)) + pad - x,
      height = Math.max(...picked.map((n) => n.y + n.height)) + pad - y;
    const label = '새 그룹';
    const group: Card = { id: crypto.randomUUID(), type: 'group', label, x, y, width, height, inset: 0, ...content(label) };
    draft.commit(selection, { nodes: [group, ...map.nodes] });
    setMulti(false);
    select(group.id);
    setForm('edit');
  }
  function paint(color?: string) {
    const chosen = new Set(selection);
    draft.commit(selection, { nodes: map.nodes.map((n) => (chosen.has(n.id) ? { ...n, color } : n)) });
  }
  function apply({ raw, width, height, color }: Input) {
    const old = form === 'edit' ? active : undefined;
    const point = addAt.current ?? { x: (size.w / 2 - cam.x) / cam.k, y: (size.h / 2 - cam.y) / cam.k };
    addAt.current = undefined;
    const base = old ?? { id: crypto.randomUUID(), type: 'text' as const, inset: 0, ...place(nodes, point, width, height, grid ? map.origin : undefined) };
    const card: Card = { ...base, width, height, color, ...(base.type === 'group' ? { label: raw } : { text: raw }), ...content(raw) };
    draft.commit(selection, { nodes: old ? nodes.map((n) => (n.id === old.id ? card : n)) : [...nodes, card] });
    setForm(undefined);
    focusCard(card);
  }
  function remove() {
    if (!active || nodes.length === selection.length) return;
    const removed = new Set(selection);
    draft.commit(selection, {
      nodes: nodes.filter((n) => !removed.has(n.id)),
      edges: map.edges.filter((e) => !removed.has(e.fromNode) && !removed.has(e.toNode)),
    });
    clear();
  }
  /** 고른 카드와 그 사이의 연결을 한 번에 복제합니다. 붙여 넣은 카드는 격자 두 칸만큼 비켜 놓습니다. */
  function pasteCards(source: { nodes: Card[]; edges: Board['edges'] }) {
    if (!source.nodes.length) return;
    const ids = new Map(source.nodes.map((n) => [n.id, crypto.randomUUID()]));
    const shift = GRID * 2;
    const copies = source.nodes.map((n) => ({ ...n, id: ids.get(n.id)!, x: n.x + shift, y: n.y + shift }));
    const links = source.edges
      .filter((e) => ids.has(e.fromNode) && ids.has(e.toNode))
      .map((e) => ({ ...e, id: crypto.randomUUID(), fromNode: ids.get(e.fromNode)!, toNode: ids.get(e.toNode)! }));
    draft.commit(selection, { nodes: [...map.nodes, ...copies], edges: [...map.edges, ...links] });
    setSelection(copies.map((n) => n.id));
    clipboard.current = { nodes: copies, edges: links };
    setMessage(`${copies.length}장을 붙여 넣었어요.`);
  }
  function copySelection() {
    const chosen = new Set(clusters(map.nodes, selection).members.keys());
    const picked = map.nodes.filter((n) => chosen.has(n.id));
    if (!picked.length) return;
    const edges = map.edges.filter((e) => chosen.has(e.fromNode) && chosen.has(e.toNode));
    clipboard.current = { nodes: picked, edges };
    // 다른 컨셉맵이나 옵시디언 캔버스에도 붙일 수 있도록 .canvas 형식으로 복사합니다.
    navigator.clipboard?.writeText(JSON.stringify({ nodes: picked.map(({ id, type, text, label, x, y, width, height, color }) => ({ id, type, text, label, x: Math.round(x + map.origin.x), y: Math.round(y + map.origin.y), width, height, color })), edges })).catch(() => {});
    setMessage(`${picked.length}장을 복사했어요.`);
  }
  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard?.readText();
      if (text?.trim().startsWith('{')) {
        const board = toBoard(JSON.parse(text), map.origin);
        const own = clipboard.current && board.nodes.every((n) => clipboard.current!.nodes.some((c) => c.id === n.id));
        if (!own) return pasteCards({ nodes: board.nodes, edges: board.edges });
      }
    } catch {
      // 읽을 수 없으면 이 브라우저에서 복사한 카드를 붙입니다.
    }
    if (clipboard.current) pasteCards(clipboard.current);
  }
  function importCanvas(file: File) {
    file
      .text()
      .then((text) => {
        const board = toBoard(JSON.parse(text), map.origin);
        draft.commit(selection, { nodes: board.nodes, edges: board.edges });
        select(undefined);
        setMessage(`${file.name}을 불러왔어요. 되돌리기로 이전 상태로 돌아갈 수 있어요.`);
        reset({ ...map, nodes: board.nodes, edges: board.edges });
      })
      .catch(() => setMessage('.canvas 파일을 읽지 못했어요. 형식을 확인해 주세요.'));
  }
  function lineUp(axis: 'x' | 'y') {
    const arranged = arrange(map, selection, axis, grid);
    if (arranged === map.nodes) return;
    draft.commit(selection, { nodes: arranged });
    const box = bounds(arranged.filter((n) => selection.includes(n.id)));
    view({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, Math.max(0.0001, Math.min(cam.k, size.w / box.width, (size.h - 80) / box.height)));
    frame.current?.focus({ preventScroll: true });
  }
  function travel(redo: boolean) {
    const next = draft.travel(selection, redo);
    if (!next) return;
    setMoving(undefined);
    setGuides({});
    setLinking(false);
    setMenu(false);
    setSelection(next.selection);
    frame.current?.focus({ preventScroll: true });
  }
  const travelByKey = useEffectEvent(travel);
  // 옵시디언 캔버스처럼 전체 선택, 복사, 붙여 넣기, 복제를 단축키로 씁니다.
  const editKey = useEffectEvent((key: string) => {
    if (key === 'KeyA') {
      setSelection(map.nodes.map((n) => n.id));
      setMessage(`${map.nodes.length}장을 모두 골랐어요.`);
    } else if (key === 'KeyC') copySelection();
    else if (key === 'KeyV') pasteFromClipboard();
    else if (key === 'KeyD') {
      const chosen = new Set(clusters(map.nodes, selection).members.keys());
      pasteCards({ nodes: map.nodes.filter((n) => chosen.has(n.id)), edges: map.edges.filter((e) => chosen.has(e.fromNode) && chosen.has(e.toNode)) });
    }
  });
  // 도구를 누르거나 카드가 사라져도 실행 취소가 동작하도록 편집 중에만 문서에서 받는다.
  useEffect(() => {
    if (!editing || form || linkForm) return;
    const handle = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select, dialog'))) return;
      const key = event.code || 'Key' + event.key.toUpperCase();
      if (key === 'KeyS') {
        event.preventDefault();
        publishByKey();
        return;
      }
      if (key === 'KeyA' || key === 'KeyC' || key === 'KeyD' || key === 'KeyV') {
        event.preventDefault();
        if (!drag.current) editKey(key);
        return;
      }
      if (key !== 'KeyZ' && key !== 'KeyY') return;
      event.preventDefault();
      if (!drag.current) travelByKey(event.shiftKey || key === 'KeyY');
    };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [editing, form, linkForm]);
  function startLink() {
    setMulti(false);
    setMessage(active ? '이어질 카드를 누르세요. 다 이었으면 Esc를 누르세요.' : '화살표가 시작될 카드를 누르세요.');
    setLinking(true);
    setLinkFrom(selection.length === 1 ? selection[0] : undefined);
    search('');
    frame.current?.focus({ preventScroll: true });
  }
  function clear() {
    setLinking(false);
    setMenu(false);
    setHelp(false);
    select(undefined);
    frame.current?.focus({ preventScroll: true });
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const hits = editing ? map.edges.flatMap((e) => (byId.has(e.fromNode) && byId.has(e.toNode) ? [{ id: e.id, d: route(byId.get(e.fromNode)!, byId.get(e.toNode)!, e, nodes).d }] : [])) : [];
  const selectedEdge = edgeSel ? map.edges.find((e) => e.id === edgeSel) : undefined;
  const edgeName = (node: string) => {
    const n = byId.get(node);
    return n ? name(n) : '';
  };
  const wireFrom = wire && byId.get(wire.from);
  const wireTarget = wire?.to ? byId.get(wire.to) : undefined;
  const wirePath = (() => {
    if (!wire || !wireFrom) return undefined;
    if (wireTarget) {
      const fromSide = wire.side ?? makeEdge(wireFrom, wireTarget).fromSide;
      return route(wireFrom, wireTarget, { fromSide, toSide: wire.toSide ?? OPPOSITE[fromSide] }, nodes).d;
    }
    const a = wire.side ? sidePoint(wireFrom, wire.side) : center(wireFrom);
    return `M${a.x},${a.y} L${wire.point.x},${wire.point.y}`;
  })();
  const picked = nodes.filter((n) => highlighted.includes(n.id));
  const selectedBox =
    editing && picked.length && !range
      ? (() => {
          const x = Math.min(...picked.map((n) => n.x)),
            y = Math.min(...picked.map((n) => n.y));
          return { x, y, width: Math.max(...picked.map((n) => n.x + n.width)) - x, height: Math.max(...picked.map((n) => n.y + n.height)) - y };
        })()
      : undefined;
  const busy = !!moving || !!wire || !!range;
  const portSource = hover ?? (selection.length === 1 ? selected : undefined);
  const portCard = editing && !linking && !busy && portSource ? nodes.find((n) => n.id === portSource && n.type === 'text') : undefined;
  const box = (b: { x: number; y: number; width: number; height: number }, pad: number) => ({
    left: cam.x + b.x * cam.k - pad,
    top: cam.y + b.y * cam.k - pad,
    width: b.width * cam.k + pad * 2,
    height: b.height * cam.k + pad * 2,
  });
  // 편집 중에는 격자를 점으로 보여 줍니다. 멀리서 볼 때는 다섯 칸마다 하나만 찍습니다.
  const dot = GRID * (cam.k < 0.45 ? 5 : 1) * cam.k;
  const offset = (axis: 'x' | 'y') => cam[axis] + ((((-map.origin[axis]) % GRID) + GRID) % GRID) * cam.k - dot / 2;
  const gridStyle =
    editing && grid
      ? {
          backgroundImage: `radial-gradient(circle, var(--grid-dot) ${Math.max(0.9, Math.min(1.6, 1.3 * cam.k))}px, transparent 0)`,
          backgroundSize: `${dot}px ${dot}px`,
          backgroundPosition: `${offset('x')}px ${offset('y')}px`,
        }
      : undefined;
  return (
    <div
      className={s.shell + ' ph-no-capture ph-ignore-input'}
      data-editing={editing || undefined}
      data-canvas={id}
      onKeyDown={(e) => {
        if (form || linkForm || e.nativeEvent.isComposing) return;
        if (drag.current?.mode === 'select') {
          if (e.key === 'Escape') {
            drag.current = null;
            setRange(undefined);
          }
          return;
        }
        if (e.key === 'Escape') {
          if (linking) {
            setLinking(false);
            setMenu(false);
            return;
          }
          clear();
          return;
        }
        if (e.target === input.current) return;
        if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key === 'f')) {
          e.preventDefault();
          input.current?.focus();
          return;
        }
        if (e.target !== frame.current) return;
        if (editing && edgeSel && !active && (e.key === 'Delete' || e.key === 'Backspace')) {
          e.preventDefault();
          removeEdge(edgeSel);
          return;
        }
        if (editing && !e.metaKey && !e.ctrlKey && !e.altKey) {
          const key = e.key.toLowerCase();
          if (key === 'a' || key === 'l') {
            e.preventDefault();
            if (linking) setLinking(false);
            else startLink();
            return;
          }
          if (key === 'v') {
            setLinking(false);
            return;
          }
          if (key === 'g') {
            setGrid(!grid);
            return;
          }
        }
        if (editing && active && (e.key === 'Delete' || e.key === 'Backspace')) {
          e.preventDefault();
          remove();
          return;
        }
        if (editing && active && selection.length === 1 && e.key === 'Enter') {
          e.preventDefault();
          setLinking(false);
          setForm('edit');
          return;
        }
        const delta: Record<string, number[]> = { ArrowUp: [0, 70], ArrowDown: [0, -70], ArrowLeft: [70, 0], ArrowRight: [-70, 0] };
        if (delta[e.key]) {
          e.preventDefault();
          const [x, y] = delta[e.key];
          if (editing && active && !linking) {
            const distance = e.altKey || !grid ? 1 : GRID;
            const { members } = clusters(map.nodes, selection);
            const moved = translate(map.nodes, members, { x: -Math.sign(x) * distance, y: -Math.sign(y) * distance });
            draft.commit(selection, { nodes: moved });
          } else setCam((c) => ({ ...c, x: c.x + x, y: c.y + y }));
        }
        if (e.key === '+' || e.key === '=') zoom(1.35);
        if (e.key === '-') zoom(1 / 1.35);
        if (e.key === '0') fit();
        if (e.key === 'Home') reset();
      }}
    >
      <div className={s.bar}>
        <Link
          href={fromActivity ? '/activities/woowacourse/' : `/shelf/${series}/`}
          onClick={(e) => {
            // 같은 사이트에서 들어왔으면 브라우저 뒤로 가기처럼 돌아가, 보던 위치를 그대로 살립니다.
            if (cameBack && history.length > 1) {
              e.preventDefault();
              history.back();
            }
          }}
          aria-label={fromActivity ? '활동으로 돌아가기' : book + ' 노트로 돌아가기'}
        >
          ← <span>{fromActivity ? '우아한테크코스' : book}</span>
        </Link>
        <h1>{title}</h1>
        <div className={s.search}>
          <input
            ref={input}
            value={query}
            placeholder="개념 찾기"
            aria-label="개념 찾기"
            type="search"
            autoComplete="off"
            onChange={(e) => {
              search(e.target.value);
              setMenu(true);
            }}
            onFocus={() => {
              setMenu(true);
              setHelp(false);
            }}
            onClick={() => setMenu(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && results.length) {
                show(results[0]);
              }
            }}
          />
          {menu && (
            <div className={s.menu}>
              <div>
                <span>{query ? `검색 결과 ${results.length}개` : '주요 개념'}</span>
                <button onClick={clear} aria-label="검색 닫기">
                  ×
                </button>
              </div>
              {results.map((n) => (
                <button key={n.id} onClick={() => show(n)}>
                  {name(n)}
                </button>
              ))}
              {!results.length && <p>일치하는 개념이 없습니다.</p>}
            </div>
          )}
        </div>
        {(isOwner || practice || editing) && (
          <button
            className={s.editButton}
            aria-label={editing ? '편집 마치기' : draft.hasDraft ? '이어서 편집' : '편집'}
            aria-pressed={editing}
            disabled={sync.state === 'loading'}
            onClick={() => toggleEditor()}
          >
            <Mark icon={editing ? 'tick' : 'pencil'} />
            {editing ? (
              '완료'
            ) : sync.state === 'loading' ? (
              '불러오는 중'
            ) : draft.hasDraft ? (
              <>
                <span>이어서 </span>편집
              </>
            ) : (
              '편집'
            )}
          </button>
        )}
        <button
          aria-label="사용 방법"
          aria-expanded={help}
          onClick={() => {
            setHelp(!help);
            setMenu(false);
          }}
        >
          ?
        </button>
      </div>
      {editing && (
        <EditorTools
          draft={draft}
          sync={sync}
          save={publish}
          grid={grid}
          toggleGrid={() => setGrid(!grid)}
          practice={practice}
          linking={linking}
          toggleLink={() => {
            if (linking) setLinking(false);
            else startLink();
            frame.current?.focus({ preventScroll: true });
          }}
          multi={multi}
          selecting={range?.ids.length}
          toggleMulti={() => {
            setLinking(false);
            setMulti(!multi);
            frame.current?.focus({ preventScroll: true });
          }}
          add={() => {
            addAt.current = undefined;
            setMenu(false);
            setHelp(false);
            setLinking(false);
            setForm('add');
          }}
          travel={travel}
          importCanvas={importCanvas}
          restore={() => {
            if (draft.restore()) {
              setSync({ state: 'idle' });
              reset(base);
            }
          }}
        />
      )}
      <div className={s.stage}>
        <div
          ref={frame}
          className={s.frame}
          tabIndex={0}
          aria-label={title + ' 작업 영역'}
          onPointerDown={down}
          onDoubleClick={(e) => {
            if (!editing || linking) return;
            const el = e.target as Element;
            const edge = el.closest<SVGElement>('[data-edge]')?.dataset.edge;
            if (edge) {
              setLinkForm(edge);
              return;
            }
            const card = el.closest<HTMLElement>('[data-node]')?.dataset.node;
            if (card) {
              select(card);
              setForm('edit');
              return;
            }
            const r = e.currentTarget.getBoundingClientRect();
            addAt.current = { x: (e.clientX - r.left - cam.x) / cam.k, y: (e.clientY - r.top - cam.y) / cam.k };
            setMenu(false);
            setHelp(false);
            setForm('add');
          }}
          onPointerMove={move}
          onPointerLeave={() => setHover(undefined)}
          style={gridStyle}
          onPointerCancel={up}
          onPointerUp={up}
          onLostPointerCapture={up}
          data-multi={(multi && !linking) || undefined}
          data-selecting={!!range || undefined}
        >
          <div className={s.world} style={{ visibility: size.w ? 'visible' : 'hidden', transform: `translate(${cam.x}px,${cam.y}px) scale(${cam.k})` }}>
            <Scene {...map} nodes={nodes} active={highlighted[0]} selected={highlighted} layout={map.nodes} />
            {editing && (
              <svg className={s.hits} width={map.width} height={map.height} style={vars({ '--k': cam.k })} aria-hidden="true">
                {hits.map((e) => (
                  <path key={e.id} d={e.d} data-edge={e.id} data-on={e.id === edgeSel || undefined} />
                ))}
                {wirePath && <path className={s.wire} d={wirePath} markerEnd="url(#pencil-tip)" />}
              </svg>
            )}
          </div>
          {range && <div aria-hidden="true" className={s.marquee} style={range.box} />}
          {editing && (
            <div className={s.overlay} aria-hidden="true">
              {wireTarget && <div className={s.target} style={box(wireTarget, 6)} />}
              {selectedBox && (
                <div className={s.selBox} data-multi={selection.length > 1 || undefined} style={box(selectedBox, 5)}>
                  {selection.length === 1 && !linking && (
                    <>
                      {EDGES.map((h) => (
                        <span key={h} data-handle={h} data-pos={h} className={s.edgeHandle} />
                      ))}
                      {CORNERS.map((h) => (
                        <span key={h} data-handle={h} data-pos={h} className={s.handle} />
                      ))}
                    </>
                  )}
                  {(same.width || same.height) && <span className={s.sameSize}>{same.width && same.height ? '같은 크기' : same.width ? '같은 너비' : '같은 높이'}</span>}
                </div>
              )}
              {portCard &&
                SIDES.map((side) => {
                  const pt = sidePoint(portCard, side);
                  return <span key={side} data-port={side} data-port-node={portCard.id} className={s.port} style={{ left: cam.x + pt.x * cam.k, top: cam.y + pt.y * cam.k }} />;
                })}
              {guides.x && <i key={'x' + guides.x.at} className={s.guideX} style={{ left: cam.x + guides.x.at * cam.k, top: cam.y + guides.x.from * cam.k - 10, height: (guides.x.to - guides.x.from) * cam.k + 20 }} />}
              {guides.y && <i key={'y' + guides.y.at} className={s.guideY} style={{ top: cam.y + guides.y.at * cam.k, left: cam.x + guides.y.from * cam.k - 10, width: (guides.y.to - guides.y.from) * cam.k + 20 }} />}
            </div>
          )}
        </div>
        {sync.state === 'error' && !editing && (
          <p className={s.notice} role="alert">
            {sync.message}
            <button onClick={() => setSync({ state: 'idle' })} aria-label="알림 닫기">
              ×
            </button>
          </p>
        )}
        {help && (
          <div className={s.help}>
            <button onClick={clear} aria-label="도움말 닫기">
              ×
            </button>
            <strong>{editing ? '컨셉맵 편집하기' : '컨셉맵 둘러보기'}</strong>
            {editing && (
              <p>
                카드를 눌러 글이나 크기를 고치고, ‘연결하기’를 눌러 다른 카드를 선택하세요. ‘저장’을 누르면 GitHub에 바로 커밋되고 1~2분 뒤 사이트에
                반영됩니다. 저장하기 전의 변경은 이 브라우저에 남아 있어요.
              </p>
            )}
            <p>빈 곳을 끌어 이동하고 휠이나 두 손가락으로 확대하세요.</p>
            {editing ? (
              <>
                <p>‘여러 장 선택’을 켜고 빈 곳에서 드래그하거나 카드를 하나씩 누르세요. 선택한 카드를 함께 옮기거나 한 줄로 정렬할 수 있습니다.</p>
                <p>Shift를 누른 채 빈 곳에서 드래그하면 선택에 추가됩니다. 드래그 도중 Esc를 누르면 취소됩니다.</p>
                <p>방향키로 한 칸씩 옮깁니다. Alt를 누른 채로 끌거나 방향키를 누르면 격자에 맞추지 않습니다.</p>
                <p>Ctrl 또는 ⌘와 Z를 함께 누르면 되돌립니다. Shift도 누르면 다시 실행합니다.</p>
                <p>빈 곳을 두 번 누르면 그 자리에 카드를 추가합니다. 고른 카드의 오른쪽 아래 손잡이를 끌면 크기가 바뀝니다.</p>
                <p>여러 장을 고른 뒤 ‘그룹으로 묶기’를 누르면 둘레에 그룹이 생기고, 색을 한 번에 바꿀 수 있습니다.</p>
                <p>카드를 고르면 아래에 연결 목록이 나옵니다. ‘고치기’로 연결 이름과 색, 화살표 방향을 바꿉니다.</p>
                <p>Ctrl 또는 ⌘와 S를 함께 누르면 저장합니다.</p>
                <p>Ctrl 또는 ⌘와 함께 A는 전체 선택, C는 복사, V는 붙여 넣기, D는 복제입니다. 복사한 카드는 옵시디언 캔버스에도 붙일 수 있습니다.</p>
                <p>‘가져오기’로 옵시디언에서 만든 .canvas 파일을 그대로 불러올 수 있습니다.</p>
              </>
            ) : (
              <p>카드를 누르면 연결된 개념을 따라갈 수 있습니다. 30% 이상에서 카드를 끌면 잠시 위치를 바꿔 볼 수 있습니다.</p>
            )}
            <p>카드 위에서 Shift를 누르고 끌면 화면 전체가 움직입니다.</p>
            <p>개념 찾기 /　이동 방향키　확대와 축소 + −　전체 0　처음 Home</p>
          </div>
        )}
        {editing && selectedEdge && !active && !linking && (
          <div className={s.details} aria-live="polite">
            <strong>
              {edgeName(selectedEdge.fromNode)} → {edgeName(selectedEdge.toNode)}
            </strong>
            <div className={s.editActions}>
              <button onClick={() => setLinkForm(selectedEdge.id)}>고치기</button>
              <button onClick={() => flipEdge(selectedEdge.id)}>방향 바꾸기</button>
              <button onClick={() => removeEdge(selectedEdge.id)}>연결 삭제</button>
            </div>
            <button onClick={clear} aria-label="선택 해제">
              ×
            </button>
          </div>
        )}
        {editing && linking && !active && !range && (
          <div className={s.details} aria-live="polite">
            <span>{message}</span>
            <button onClick={() => setLinking(false)}>마치기</button>
          </div>
        )}
        {active && !range && (
          <div className={s.details} aria-live="polite">
            {editing && selection.length > 1 ? (
              <>
                <strong>{selection.length}장 선택</strong>
                <div className={s.editActions}>
                  <button onClick={() => lineUp('x')}>가로 정렬</button>
                  <button onClick={() => lineUp('y')}>세로 정렬</button>
                  <button onClick={wrap}>그룹으로 묶기</button>
                  <Swatches
                    label="고른 카드 색상"
                    value={new Set(map.nodes.filter((n) => selection.includes(n.id)).map((n) => n.color)).size === 1 ? map.nodes.find((n) => n.id === selection[0])?.color : '-'}
                    change={paint}
                  />
                  <button disabled={selection.length === nodes.length} onClick={remove}>
                    선택 삭제
                  </button>
                </div>
                <button onClick={clear} aria-label="선택 해제">
                  ×
                </button>
              </>
            ) : linking ? (
              <>
                <span>{message}</span>
                <button onClick={() => setLinking(false)}>마치기</button>
              </>
            ) : (
              <>
                <strong>{name(active)}</strong>
                {editing ? (
                  <div className={s.editActions}>
                    <button className={s.action} onClick={() => setForm('edit')}>
                      <Mark icon="pencil" />
                      {active.type === 'group' ? '그룹 수정' : '카드 수정'}
                    </button>
                    <button onClick={startLink}>연결하기</button>
                    <button disabled={nodes.length === 1} onClick={remove}>
                      {active.type === 'group' ? '그룹 삭제' : '카드 삭제'}
                    </button>
                  </div>
                ) : (
                  <button onClick={() => show(active)}>가운데로</button>
                )}
                <button onClick={clear} aria-label="선택 해제">
                  ×
                </button>
                {nearby.length > 0 && (
                  <div>
                    {nearby.map(({ n, edge, forward, label }) => (
                      <Fragment key={edge}>
                        <button onClick={() => show(n)}>
                          {forward ? '→' : '←'} {label ? label + ' / ' : ''}
                          {name(n)}
                        </button>
                        {editing && (
                          <button className={s.edgeEdit} onClick={() => setLinkForm(edge)}>
                            고치기
                          </button>
                        )}
                        {editing && (
                          <button
                            aria-label="연결 삭제"
                            title="연결 삭제"
                            className={s.unlink}
                            onClick={() => draft.commit(selection, { edges: map.edges.filter((e) => e.id !== edge) })}
                          >
                            ×
                          </button>
                        )}
                      </Fragment>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
        <div className={s.controls}>
          <button aria-label="축소" onClick={() => zoom(1 / 1.35)}>
            −
          </button>
          <button aria-label="실제 크기" onClick={() => zoom(1 / cam.k)}>
            {Math.round(100 * cam.k)}%
          </button>
          <button aria-label="확대" onClick={() => zoom(1.35)}>
            +
          </button>
          <button onClick={fit} data-ph="concept_fit">
            전체 보기
          </button>
          <button onClick={() => reset()} data-ph="concept_reset">
            처음으로
          </button>
        </div>
        {!!steps.length && (
          <div className={s.pager}>
            <button aria-label="이전 단계" disabled={!step} onClick={() => jump(step - 1)}>
              ←
            </button>
            <span>
              {step + 1} / {steps.length}
            </span>
            <button aria-label="다음 단계" disabled={step === steps.length - 1} onClick={() => jump(step + 1)}>
              →
            </button>
          </div>
        )}
        <svg
          className={s.overview}
          role="img"
          aria-label="전체 지도에서 현재 위치"
          viewBox={`${area.x} ${area.y} ${area.width} ${area.height}`}
          onPointerDown={(e) => {
            const matrix = e.currentTarget.getScreenCTM();
            if (matrix) view(new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()), cam.k);
          }}
        >
          {nodes.map((n) => (
            <rect key={n.id} x={n.x} y={n.y} width={n.width} height={n.height} fill={ink(n.color)} opacity={n.type === 'group' ? 0.09 : 0.65} />
          ))}
          <rect
            x={-cam.x / cam.k}
            y={-cam.y / cam.k}
            width={size.w / cam.k}
            height={size.h / cam.k}
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      {editing && form && <CardDialog card={form === 'edit' ? active : undefined} close={() => setForm(undefined)} submit={apply} />}
      {editing &&
        linkForm &&
        (() => {
          const edge = map.edges.find((e) => e.id === linkForm);
          if (!edge) return null;
          const label = (node: string) => {
            const n = map.nodes.find((n) => n.id === node);
            return n ? name(n) : '';
          };
          return (
            <LinkDialog
              edge={edge}
              from={label(edge.fromNode)}
              to={label(edge.toNode)}
              close={() => setLinkForm(undefined)}
              submit={(next) => {
                draft.commit(selection, { edges: map.edges.map((e) => (e.id === next.id ? next : e)) });
                setLinkForm(undefined);
                frame.current?.focus({ preventScroll: true });
              }}
            />
          );
        })()}
    </div>
  );
}
