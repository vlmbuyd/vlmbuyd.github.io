'use client';

/**
 * 글 속 컨셉 맵을 전체 화면에서 고치는 창.
 * 블로그 지도 화면의 편집기(atlas)를 그대로 쓰고, 고치는 대로 글의 ```canvas 블록에 바로 담깁니다.
 * 그래서 따로 저장할 것이 없고, 글의 임시 저장과 지난 판에 지도도 함께 남습니다.
 * 닫기는 '글로 돌아가기', '완료', 브라우저나 휴대폰의 뒤로 가기 모두 됩니다. (기록은 Edit.tsx 가 historyLayer 로 잇습니다)
 *
 * 'AI 에게 맡기기'(button#map-sheet-ai)를 누르면 글쓰기 화면과 같은 AI 창(MapAI.tsx)이 이 위에 열리고,
 * 받은 지도는 편집기에 바로 올라가 글에도 담깁니다. 마음에 들지 않으면 편집기의 되돌리기 대신 글쓰기 화면에서 ⌘Z 로 돌립니다.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Editor } from '@/app/maps/atlas/atlas-editor';
import { bestSides, type CanvasData, type CanvasNode } from '@/app/maps/atlas/atlas-renderer';
import '@/app/maps/atlas/atlas-renderer.css';
import '@/app/maps/atlas/atlas-editor.css';
import { Mark, toAtlas } from '@/app/maps/canvas';
import { MAP_ASSETS, MAP_IMAGE, type Canvas } from '@/app/maps/model';
import { readConceptMap, writeConceptMap, type ConceptMap, type MapEdge, type MapNode } from '@/lib/conceptMap';
import { MapAISheet } from './MapAI';
import m from '@/app/maps/map.module.css';
import s from './mapSheet.module.css';

type Props = {
  source: string;
  /** 지도 블록 앞뒤 문단 (AI 에게 보냅니다) */
  context: string;
  postTitle: string;
  onChange: (source: string) => void;
  onClose: () => void;
};

const COLOR = /^(?:[1-6]|#[a-f0-9]{6})$/i;
const side = (v: unknown) => (v === 'top' || v === 'right' || v === 'bottom' || v === 'left' ? v : undefined);

/**
 * 편집기의 문서를 블로그가 그릴 수 있는 지도로 바꿉니다. 블로그에는 글 카드, 그룹, 블로그 안 그림(/map-media/)이나 https 그림 카드만 올라가므로,
 * 웹 주소 카드는 주소를 적은 글 카드로 바꾸고, 나머지 파일 카드는 뺀 뒤 몇 장을 뺐는지 알려 줍니다.
 */
function fromAtlas(doc: CanvasData, title: string): { map: ConceptMap; dropped: number } {
  const nodes: MapNode[] = [];
  let dropped = 0;
  const box = (n: CanvasNode) => ({ id: n.id, x: n.x, y: n.y, width: Math.max(1, n.width), height: Math.max(1, n.height), color: n.color && COLOR.test(n.color) ? n.color : undefined });
  for (const n of doc.nodes) {
    if (n.type === 'text') nodes.push({ ...box(n), type: 'text', text: n.text });
    else if (n.type === 'group') nodes.push({ ...box(n), type: 'group', label: n.label });
    else if (n.type === 'file' && MAP_IMAGE.test(n.file)) nodes.push({ ...box(n), type: 'file', file: n.file });
    else if (n.type === 'link' && /^https?:\/\//.test(n.url)) nodes.push({ ...box(n), type: 'text', text: n.url });
    else dropped++;
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges: MapEdge[] = doc.edges.flatMap((e) => {
    const a = byId.get(e.fromNode);
    const b = byId.get(e.toNode);
    if (!a || !b) return [];
    // 편집기가 알아서 고른 면은 블로그에서도 같은 모양이 되도록 적어 둡니다.
    const [fs, ts] = bestSides(a, b);
    return [
      {
        id: e.id,
        fromNode: e.fromNode,
        toNode: e.toNode,
        fromSide: side(e.fromSide) ?? fs,
        toSide: side(e.toSide) ?? ts,
        fromEnd: e.fromEnd === 'arrow' ? 'arrow' : 'none',
        toEnd: e.toEnd === 'none' ? 'none' : 'arrow',
        label: e.label || undefined,
        color: e.color && COLOR.test(e.color) ? e.color : undefined,
      },
    ];
  });
  return { map: { title, nodes, edges }, dropped };
}

export default function MapSheet({ source, context, postTitle, onChange, onClose }: Props) {
  const read = useMemo(() => readConceptMap(source), [source]);
  const [start, setStart] = useState(() => (read.ok ? toAtlas(read.map as Canvas) : undefined));
  // AI 가 지도를 새로 주면 편집기를 새 지도로 다시 엽니다.
  const [round, setRound] = useState(0);
  const [ai, setAi] = useState(false);
  const [title, setTitle] = useState(read.ok ? (read.map.title ?? '') : '');
  const [dropped, setDropped] = useState(0);
  const doc = useRef<CanvasData | undefined>(start);
  const titleRef = useRef(title);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const last = useRef(source);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  /** 지금 지도를 글에 담습니다. 같은 글이면 문서를 건드리지 않습니다. */
  const commit = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!doc.current) return;
    const out = fromAtlas(doc.current, titleRef.current.trim());
    setDropped(out.dropped);
    const text = writeConceptMap(out.map);
    if (text === last.current) return;
    last.current = text;
    changeRef.current(text);
  };
  const commitRef = useRef(commit);
  commitRef.current = commit;
  const schedule = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => commitRef.current(), 300);
  };
  // 어떤 길로 닫히든(뒤로 가기 포함) 마지막 손질까지 글에 담습니다.
  useEffect(() => () => commitRef.current(), []);

  const done = () => {
    commit();
    onClose();
  };

  /** AI 가 준 지도를 편집기에 올리고 바로 글에 담습니다. */
  const takeAI = (map: ConceptMap) => {
    const next = toAtlas(map as Canvas);
    doc.current = next;
    titleRef.current = map.title ?? '';
    setTitle(map.title ?? '');
    setStart(next);
    setRound((n) => n + 1);
    setAi(false);
    commit();
  };
  const current = () => (doc.current ? fromAtlas(doc.current, titleRef.current.trim()).map : read.ok ? read.map : undefined);

  return (
    <div className={s.layer} role="dialog" aria-modal="true" aria-label="컨셉 맵 고치기">
      <div className={clsx(m.shell, s.shell)} data-editing="">
        <div className={m.bar}>
          <a
            href="#"
            role="button"
            onClick={(e) => {
              e.preventDefault();
              done();
            }}
            aria-label="글로 돌아가기"
          >
            ← <span>글로 돌아가기</span>
          </a>
          <input
            className={s.title}
            value={title}
            placeholder="지도 제목"
            aria-label="지도 제목"
            onChange={(e) => {
              setTitle(e.target.value);
              titleRef.current = e.target.value;
              schedule();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) (e.target as HTMLInputElement).blur();
            }}
          />
          <button id="map-sheet-ai" type="button" className={clsx(m.editButton, s.aiButton)} onClick={() => (commit(), setAi(true))} disabled={!start}>
            AI<span className={s.aiWords}> 에게 맡기기</span>
          </button>
          <button className={m.editButton} aria-label="완료하고 글로 돌아가기" aria-pressed="true" onClick={done}>
            <Mark icon="tick" />
            완료
          </button>
        </div>
        <div className={m.stage}>
          {start ? (
            <Editor
              key={round}
              className={m.frame}
              value={start}
              assets={MAP_ASSETS}
              fitText
              onChange={(next) => {
                doc.current = next;
                schedule();
              }}
              // 붙여 넣은 그림은 올릴 곳이 없어서 받지 않습니다. 그림 카드는 /map-media/ 아래 그림 주소로 넣습니다.
              onImage={() => Promise.reject(new Error('no images'))}
              actions={<span className={s.status}>{dropped ? `카드 ${dropped}장은 블로그에 올라가지 않아요` : '고치는 대로 글에 담겨요'}</span>}
            />
          ) : (
            <div className={s.broken} role="alert">
              <strong>이 컨셉 맵의 원본을 읽지 못했어요</strong>
              <p>{!read.ok && read.error}</p>
              <p>글로 돌아가 지도 블록의 ‘원본’ 을 펼쳐 고치거나, 블록을 지우고 새로 넣어 주세요.</p>
            </div>
          )}
        </div>
      </div>
      {ai && <MapAISheet target={{ context, current: current() }} title={postTitle} onInsert={takeAI} onClose={() => setAi(false)} />}
    </div>
  );
}
