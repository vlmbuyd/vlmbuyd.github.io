'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { track } from '@/scripts/analytics';
import { Scene } from './Scene';
import { ink, type Board, type Card } from './model';
import s from './map.module.css';

type Point = { x: number; y: number };
type Camera = Point & { k: number };
type Props = { map: Board; id: string; title: string; series: string; book: string };
const limit = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));
const center = (n: Card) => ({ x: n.x + n.width / 2, y: n.y + n.height / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const name = (n: Card) => n.plain.split('\n')[0].slice(0, 64) || '그림';
const readable = (n: Card) => n.type === 'text' || !!n.label;

export default function ConceptCanvas({ map, id, title, series, book }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<Camera>({ k: 1, x: 0, y: 0 });
  const [nodes, setNodes] = useState(map.nodes);
  const [selected, select] = useState<string>();
  const [query, search] = useState('');
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [step, setStep] = useState(0);
  const active = nodes.find((n) => n.id === selected);
  const points = useRef(new Map<number, Point>());
  const drag = useRef<{ origin: Point; target?: string; moved: boolean; shifted?: boolean }>(null);
  const input = useRef<HTMLInputElement>(null);
  const ordered = useMemo(() => nodes.filter(readable).sort((a, b) => a.y - b.y || a.x - b.x), [nodes]);
  const steps = useMemo(() => ordered.filter((n) => n.type === 'group' && /^\d\d$/.test(n.plain)).sort((a, b) => a.plain.localeCompare(b.plain)), [ordered]);
  // 처음으로 돌아갈 때는 사용자가 옮긴 좌표가 아닌 원본에서 시작 위치를 구합니다.
  const start = useMemo(() => {
    const items = map.nodes.filter(readable).sort((a, b) => a.y - b.y || a.x - b.x);
    const first = items[0] ?? map.nodes[0];
    // 세로로 쓴 제목 뒤에 묶음이 이어지면 좁은 화면에서도 첫 묶음이 중앙에 오게 합니다.
    return first.width < 100 ? (items.find((n) => n.type === 'group' && n.y === first.y) ?? first) : first;
  }, [map]);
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
  const minZoom = Math.min((size.w - 18) / map.width, (size.h - 18) / map.height, 1);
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
    view({ x: map.width / 2, y: map.height / 2 }, minZoom);
    select(undefined);
    setMenu(false);
  }
  function show(n: Card) {
    const k = limit(Math.min((size.w - 52) / n.width, (size.h - 140) / n.height, Math.max(1, 320 / n.width)), minZoom, 4);
    const p = center(n);
    view({ x: p.x, y: p.y + 24 / k }, k);
    select(n.id);
    setMenu(false);
    setHelp(false);
    frame.current?.focus({ preventScroll: true });
    track('concept_focus', { map: id });
  }
  function jump(i: number, initial = false) {
    const n = initial ? map.nodes.find((n) => n.id === steps[i].id)! : steps[i];
    setStep(i);
    select(undefined);
    setMenu(false);
    const k = limit(Math.min((size.w - 38) / n.width, (size.h - 64) / (n.height + 245)), minZoom, 1.15);
    view({ x: center(n).x, y: n.y - 230 + (size.h - 48) / k / 2 }, k);
    if (!initial) track('concept_step', { map: id, index: i });
  }
  function reset() {
    setNodes(map.nodes);
    select(undefined);
    setStep(0);
    setMenu(false);
    setHelp(false);
    search('');
    if (steps.length) {
      jump(0, true);
      return;
    }
    const k = Math.min(1.04, (size.w - 42) / Math.min(580, start.width));
    setCam({ x: size.w / 2 - center(start).x * k, y: Math.min(88, size.h * 0.11) - start.y * k, k });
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
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointer(e);
    points.current.set(e.pointerId, p);
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-node]')?.dataset.node;
    drag.current = points.current.size === 1 ? { origin: p, target, moved: false } : null;
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const all = points.current,
      prev = all.get(e.pointerId);
    if (!prev) return;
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
    const dx = p.x - (d.moved ? prev : d.origin).x,
      dy = p.y - (d.moved ? prev : d.origin).y;
    d.moved = true;
    const target = nodes.find((n) => n.id === d.target);
    if (!target || cam.k < 0.3 || e.shiftKey) {
      setCam((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
    } else {
      d.shifted = true;
      const x = limit(dx / cam.k, -target.x, map.width - target.width - target.x);
      const y = limit(dy / cam.k, -target.y, map.height - target.height - target.y);
      const contains = (n: Card) =>
        n.x >= target.x && n.x + n.width <= target.x + target.width && n.y >= target.y && n.y + n.height <= target.y + target.height;
      setNodes((list) =>
        list.map((n) => (n.id === target.id || ((target.inset || target.type === 'group') && contains(n)) ? { ...n, x: n.x + x, y: n.y + y } : n)),
      );
    }
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!points.current.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && d) {
      if (!d.moved) {
        const n = nodes.find((n) => n.id === d.target);
        if (n) show(n);
        else select(undefined);
      } else if (d.shifted) track('concept_move', { map: id });
    }
    drag.current = null;
  }
  function clear() {
    setMenu(false);
    setHelp(false);
    select(undefined);
    frame.current?.focus({ preventScroll: true });
  }
  return (
    <div
      className={s.shell}
      data-canvas={id}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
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
        const delta: Record<string, number[]> = { ArrowUp: [0, 70], ArrowDown: [0, -70], ArrowLeft: [70, 0], ArrowRight: [-70, 0] };
        if (delta[e.key]) {
          e.preventDefault();
          const [x, y] = delta[e.key];
          setCam((c) => ({ ...c, x: c.x + x, y: c.y + y }));
        }
        if (e.key === '+' || e.key === '=') zoom(1.35);
        if (e.key === '-') zoom(1 / 1.35);
        if (e.key === '0') fit();
        if (e.key === 'Home') reset();
      }}
    >
      <div className={s.bar}>
        <Link href={`/shelf/${series}/`} aria-label={book + ' 노트로 돌아가기'}>
          ← <span>{book}</span>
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
      <div
        ref={frame}
        className={s.frame}
        tabIndex={0}
        aria-label={title + ' 작업 영역'}
        onPointerDown={down}
        onPointerMove={move}
        onPointerCancel={up}
        onPointerUp={up}
        onLostPointerCapture={up}
        style={{ backgroundPosition: `${cam.x}px ${cam.y}px` }}
      >
        <div className={s.world} style={{ visibility: size.w ? 'visible' : 'hidden', transform: `translate(${cam.x}px,${cam.y}px) scale(${cam.k})` }}>
          <Scene {...map} nodes={nodes} active={selected} />
        </div>
      </div>
      {help && (
        <div className={s.help}>
          <button onClick={clear} aria-label="도움말 닫기">
            ×
          </button>
          <strong>컨셉맵 둘러보기</strong>
          <p>빈 곳을 끌어 이동하고 휠이나 두 손가락으로 확대하세요. 카드를 누르면 연결된 개념을 따라갈 수 있습니다.</p>
          <p>30% 이상에서 카드를 끌면 위치가 바뀝니다. Shift를 누르고 끌면 화면 전체가 움직입니다. 바꾼 배치는 새로고침하면 돌아옵니다.</p>
          <p>개념 찾기 /　이동 방향키　확대와 축소 + −　전체 0　처음 Home</p>
        </div>
      )}
      {active && (
        <div className={s.details} aria-live="polite">
          <strong>{name(active)}</strong>
          <button onClick={() => show(active)}>가운데로</button>
          <button onClick={clear} aria-label="선택 해제">
            ×
          </button>
          {nearby.length > 0 && (
            <div>
              {nearby.map(({ n, edge, forward, label }) => (
                <button key={edge} onClick={() => show(n)}>
                  {forward ? '→' : '←'} {label ? label + ' / ' : ''}
                  {name(n)}
                </button>
              ))}
            </div>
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
        <button onClick={reset} data-ph="concept_reset">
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
        viewBox={`0 0 ${map.width} ${map.height}`}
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
  );
}
