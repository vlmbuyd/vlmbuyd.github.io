'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { track } from '@/scripts/analytics';
import { CanvasView, type Camera, type CanvasViewHandle } from './atlas/atlas-renderer';
import './atlas/atlas-renderer.css';
import { readFile, useOwner } from './github';
import { ink, MAP_ASSETS, type Canvas } from './model';
import { Mark, fromFile, plain, toAtlas, type Sync } from './canvas';
import ExecutionExample from './ExecutionExample';
import s from './map.module.css';

// 편집기는 주인이 편집을 누를 때만 받습니다. 방문자는 뷰어만 받습니다.
const MapEditor = dynamic(() => import('./MapEditor'), { ssr: false, loading: () => <p className={s.loading}>편집기를 여는 중이에요.</p> });

type Node = Canvas['nodes'][number];
type Props = {
  canvas: Canvas;
  id: string;
  title: string;
  series: string;
  book: string;
  sha?: string;
  /** 글 속 컨셉 맵을 전체 화면으로 열었을 때. 돌아가기는 글로 돌아가고, 저장소의 지도 파일이 아니라서 편집 단추는 두지 않습니다. */
  embed?: { back: string; onBack: () => void };
  className?: string;
};
type View = { width: number; height: number };

const limit = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));
const center = (n: Node) => ({ x: n.x + n.width / 2, y: n.y + n.height / 2 });
const name = (n: Node) => plain(n).split('\n')[0].slice(0, 64) || '그림';
const readable = (n: Node) => n.type === 'text' || !!n.label;
const isStep = (n: Node) => n.type === 'group' && /^\d\d$/.test(plain(n));
/** 이 점이 화면 가운데에 오는 카메라 */
const look = (view: View, p: { x: number; y: number }, k: number): Camera => ({ k, x: view.width / 2 - p.x * k, y: view.height / 2 - p.y * k });

/** 단계 그룹이 위쪽에 오고 그 아래 설명이 보이도록 맞춥니다. */
function stepCamera(view: View, n: Node): Camera {
  const heading = 160;
  const k = limit(Math.min((view.width - 24) / n.width, (view.height - 28) / (n.height + heading)), 0.05, 1.15);
  return { k, x: view.width / 2 - center(n).x * k, y: 14 - (n.y - heading) * k };
}

/** 지도 전체가 아래쪽 단추와 작은 지도에 가리지 않게 맞춥니다. */
function wholeCamera(view: View, nodes: Node[]): Camera {
  const x = Math.min(...nodes.map((n) => n.x));
  const y = Math.min(...nodes.map((n) => n.y));
  const w = Math.max(...nodes.map((n) => n.x + n.width)) - x;
  const h = Math.max(...nodes.map((n) => n.y + n.height)) - y;
  const top = 32;
  const bottom = 84;
  const k = limit(Math.min((view.width - 48) / w, (view.height - top - bottom) / h), 0.05, 1);
  return { k, x: (view.width - w * k) / 2 - x * k, y: top + (view.height - top - bottom - h * k) / 2 - y * k };
}

/** 처음 보이는 자리. 전체를 담으면 글자를 읽을 수 없는 좁은 화면에서는, 첫 카드가 왼쪽 위에 있는 지도를 그 카드부터 보여 줍니다. */
function homeCamera(view: View, nodes: Node[]): Camera {
  const whole = wholeCamera(view, nodes);
  const first = nodes.find((n) => n.type === 'text');
  if (whole.k >= 0.35 || !first || nodes.some((n) => n.type !== 'group' && (n.x < first.x || n.y < first.y))) return whole;
  const k = limit((view.width - 72) / first.width, 0.5, 1);
  return { k, x: 24 - first.x * k, y: 24 - first.y * k };
}

export default function ConceptCanvas({ canvas: published, id, title, series, book, sha, embed, className }: Props) {
  const owner = useOwner();
  const isOwner = owner.status === 'owner' && !embed;
  // 주인이 편집을 시작하면 저장소의 최신 파일을 기준으로 삼습니다. 배포를 기다리는 동안에도 마지막 저장본에서 이어 갑니다.
  const [remote, setRemote] = useState(sha ? { canvas: published, sha } : undefined);
  const base = remote?.canvas ?? published;
  // ?practice 로 열면 저장하지 않는 연습 편집기를 띄웁니다. 초안도 따로 둡니다.
  const [practice, setPractice] = useState(false);
  useEffect(() => setPractice(new URLSearchParams(location.search).has('practice')), []);
  const draftKey = 'concept-map:v1:' + (practice ? id + ':practice' : id);
  const [hasDraft, setHasDraft] = useState(false);
  useEffect(() => {
    try {
      setHasDraft(!!localStorage.getItem(draftKey));
    } catch {
      setHasDraft(false);
    }
  }, [draftKey]);
  const [editing, setEditing] = useState(false);
  const [sync, setSync] = useState<Sync>({ state: 'idle' });

  const nodes = base.nodes;
  const example = id === 'execution-steps' && nodes.find((n) => n.id === '6-2')?.text;
  const shown = useMemo(() => toAtlas(base), [base]);
  const view = useRef<CanvasViewHandle>(null);
  const [cam, setCam] = useState<{ camera: Camera; view: View }>();
  const [selected, select] = useState<string>();
  const [query, search] = useState('');
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [stepIndex, setStep] = useState(0);
  const [fromActivity, setFromActivity] = useState(false);
  const [cameBack, setCameBack] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const ordered = useMemo(() => nodes.filter(readable).sort((a, b) => a.y - b.y || a.x - b.x), [nodes]);
  const steps = useMemo(() => ordered.filter(isStep).sort((a, b) => plain(a).localeCompare(plain(b))), [ordered]);
  const step = Math.min(stepIndex, steps.length - 1);
  const active = nodes.find((n) => n.id === selected);
  const results = menu
    ? ordered.filter((n) => (query.trim() ? plain(n).toLowerCase().includes(query.trim().toLowerCase()) : n.text?.startsWith('#') || n.label))
    : [];
  const nearby = selected
    ? base.edges.flatMap((e) => {
        const other = selected === e.fromNode ? e.toNode : selected === e.toNode ? e.fromNode : undefined;
        const n = nodes.find((n) => n.id === other);
        return n ? [{ n, edge: e.id, label: e.label, forward: other === e.toNode }] : [];
      })
    : [];
  const area = useMemo(() => {
    const x = Math.min(...nodes.map((n) => n.x)) - 100;
    const y = Math.min(...nodes.map((n) => n.y)) - 120;
    return { x, y, width: Math.max(...nodes.map((n) => n.x + n.width)) - x + 100, height: Math.max(...nodes.map((n) => n.y + n.height)) - y + 100 };
  }, [nodes]);

  function clear() {
    select(undefined);
    setMenu(false);
    setHelp(false);
    search('');
  }
  function focusCard(n: Node) {
    const v = view.current?.view();
    if (!v?.width) return;
    // 좁은 화면에서는 위쪽 연결 목록에 가리지 않도록 조금 아래에 놓습니다.
    const compact = v.width <= 610 && v.height < 520;
    const reserve = example ? Math.min(v.height / 3, 112) : compact ? 254 : 156;
    const k = limit(Math.min((v.width - 52) / n.width, (v.height - reserve) / n.height, Math.max(1, 320 / n.width)), 0.05, 4);
    const p = center(n);
    const offset = example ? -reserve / 2 : compact ? 18 : 24;
    view.current!.setCamera(look(v, { x: p.x, y: p.y + offset / k }, k));
    select(n.id);
    setMenu(false);
    setHelp(false);
    view.current!.element()?.focus({ preventScroll: true });
  }
  function show(n: Node) {
    focusCard(n);
    track('concept_focus', { map: id });
  }
  function jump(i: number) {
    const n = steps[i];
    const v = view.current?.view();
    if (!n || !v?.width) return;
    setStep(i);
    select(undefined);
    setMenu(false);
    view.current!.setCamera(stepCamera(v, n));
    track('concept_step', { map: id, index: i });
  }
  function fit() {
    const v = view.current?.view();
    if (v?.width) view.current!.setCamera(wholeCamera(v, nodes));
    select(undefined);
    setMenu(false);
  }
  function reset() {
    clear();
    setStep(0);
    const v = view.current?.view();
    if (steps[0] && v?.width) view.current!.setCamera(stepCamera(v, steps[0]));
    else if (v?.width) view.current!.setCamera(homeCamera(v, nodes));
  }
  // 처음 열면 지도 전체가 한 화면에 들어오게 보여 줍니다. 단계가 있는 지도는 첫 단계부터 보여 줍니다.
  const initialCamera = useCallback((v: View) => (steps[step] ? stepCamera(v, steps[step]) : homeCamera(v, nodes)), [steps, step, nodes]);

  function onCameraChange(camera: Camera, size: View) {
    // 코드 패널을 접거나 화면을 돌릴 때, 직접 옮기거나 확대한 지도는 그대로 둡니다.
    if (cam && steps[step] && (size.width !== cam.view.width || size.height !== cam.view.height)) {
      const previous = stepCamera(cam.view, steps[step]);
      if (previous.x === cam.camera.x && previous.y === cam.camera.y && previous.k === cam.camera.k) {
        view.current?.setCamera(stepCamera(size, steps[step]));
      }
    }
    setCam({ camera, view: size });
  }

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

  const path = `content/maps/${id}.canvas`;
  async function startEditing() {
    clear();
    if (remote || practice) {
      setEditing(true);
      return;
    }
    setSync({ state: 'loading' });
    try {
      const file = await readFile(path);
      if (!file) throw Error('저장소에서 이 지도 파일을 찾지 못했어요.');
      setRemote({ canvas: fromFile(file.text), sha: file.sha });
      setSync({ state: 'idle' });
      setEditing(true);
    } catch (e) {
      setSync({ state: 'error', message: e instanceof Error ? e.message : '지도를 불러오지 못했어요.' });
    }
  }

  return (
    <div className={clsx(s.shell, className)} data-editing={editing || undefined} data-canvas={id}>
      <div className={s.bar}>
        {embed ? (
          <a
            href="#"
            role="button"
            onClick={(e) => {
              e.preventDefault();
              embed.onBack();
            }}
            aria-label={embed.back}
            data-map-back=""
          >
            ← <span>{embed.back}</span>
          </a>
        ) : (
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
        )}
        <h1>{title}</h1>
        {!editing && (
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
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && results.length) show(results[0]);
                if (e.key === 'Escape') {
                  clear();
                  view.current?.element()?.focus({ preventScroll: true });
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
        )}
        {!embed && (isOwner || practice || editing) && (
          <button
            className={s.editButton}
            aria-label={editing ? '편집 마치기' : hasDraft ? '이어서 편집' : '편집'}
            aria-pressed={editing}
            disabled={sync.state === 'loading'}
            onClick={() => (editing ? setEditing(false) : startEditing())}
          >
            <Mark icon={editing ? 'tick' : 'pencil'} />
            {editing ? (
              '완료'
            ) : sync.state === 'loading' ? (
              '불러오는 중'
            ) : hasDraft ? (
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
      {!editing && example && <ExecutionExample text={example} stepId={steps[step]?.id} />}
      <div className={s.stage}>
        {editing ? (
          <MapEditor
            key={draftKey}
            base={base}
            draftKey={draftKey}
            title={title}
            path={path}
            sha={practice ? undefined : remote?.sha}
            onDraft={setHasDraft}
            onSaved={(canvas, next) => setRemote({ canvas, sha: next })}
          />
        ) : (
          <CanvasView
            ref={view}
            canvas={shown}
            assets={MAP_ASSETS}
            className={s.frame}
            label={title + ' 개념 지도'}
            fitText
            wheelZoom
            controls={false}
            minZoom="fit"
            maxZoom={5}
            focus={selected ?? null}
            initialCamera={initialCamera}
            onCameraChange={onCameraChange}
            onNodeClick={(n) => {
              const card = nodes.find((m) => m.id === n.id);
              if (card) show(card);
            }}
            onBackgroundClick={() => {
              select(undefined);
              setMenu(false);
              setHelp(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Home') {
                e.preventDefault();
                reset();
              } else if (e.key === '0') {
                e.preventDefault();
                fit();
              } else if (e.key === 'Escape') clear();
              else if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
                e.preventDefault();
                input.current?.focus();
              }
            }}
          />
        )}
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
            <button onClick={() => setHelp(false)} aria-label="도움말 닫기">
              ×
            </button>
            <strong>{editing ? '컨셉맵 편집하기' : '컨셉맵 둘러보기'}</strong>
            {editing ? (
              <>
                <p>빈 곳을 두 번 누르면 카드가 생기고, 카드를 두 번 누르면 글을 고칩니다. 카드 가장자리의 점을 끌어 다른 카드와 이으세요.</p>
                {practice ? (
                  <p>연습 모드라 저장하지 않아요. 고친 내용은 이 브라우저에만 남습니다.</p>
                ) : (
                  <p>‘저장’을 누르면 GitHub에 바로 커밋되고 1~2분 뒤 사이트에 반영됩니다. 저장하기 전의 변경은 이 브라우저에 남아 있어요.</p>
                )}
                <p>Ctrl 또는 ⌘와 Z를 함께 누르면 되돌리고, S를 함께 누르면 저장합니다. 도구 막대의 단추에 손을 올리면 단축키가 보입니다.</p>
                <p>블로그에는 글 카드와 그룹만 올라갑니다. 링크나 그림 카드가 있으면 저장하기 전에 알려 드려요.</p>
              </>
            ) : (
              <>
                <p>빈 곳을 끌어 이동하고 휠이나 두 손가락으로 확대하세요.</p>
                <p>카드를 누르면 연결된 개념을 따라갈 수 있습니다. 빈 곳을 두 번 누르면 그 자리를 크게 봅니다.</p>
                <p>개념 찾기 /　이동 방향키　확대와 축소 + −　전체 0　처음 Home</p>
              </>
            )}
          </div>
        )}
        {!editing && active && (
          <div className={s.details} aria-live="polite">
            <strong>{name(active)}</strong>
            <button onClick={() => show(active)}>가운데로</button>
            <button onClick={() => select(undefined)} aria-label="선택 해제">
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
        {!editing && (
          <>
            <div className={s.controls}>
              <button aria-label="축소" onClick={() => view.current?.zoomBy(1 / 1.35)}>
                −
              </button>
              <button aria-label="실제 크기" onClick={() => cam && view.current?.zoomBy(1 / cam.camera.k)}>
                {Math.round(100 * (cam?.camera.k ?? 1))}%
              </button>
              <button aria-label="확대" onClick={() => view.current?.zoomBy(1.35)}>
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
                <span aria-live="polite" aria-atomic="true">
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
                const v = view.current?.view();
                if (!matrix || !v || !cam) return;
                const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
                view.current!.setCamera(look(v, p, cam.camera.k));
              }}
            >
              {nodes.map((n) => (
                <rect key={n.id} x={n.x} y={n.y} width={n.width} height={n.height} fill={ink(n.color)} opacity={n.type === 'group' ? 0.09 : 0.65} />
              ))}
              {cam && (
                <rect
                  x={-cam.camera.x / cam.camera.k}
                  y={-cam.camera.y / cam.camera.k}
                  width={cam.view.width / cam.camera.k}
                  height={cam.view.height / cam.camera.k}
                  fill="var(--accent-soft)"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
          </>
        )}
      </div>
    </div>
  );
}
