'use client';
/**
 * 글 속에 놓이는 컨셉 맵 한 장. 지도 화면과 같은 atlas 뷰어로 그리되, 글을 읽는 동안 손가락이나 휠을 가로채지 않도록 움직이지 않게 둡니다.
 * 누르면 전체 화면에서 움직여 볼 수 있습니다. (블로그 글은 ConceptMaps, 글쓰기 편집기는 mapView 가 이 함수를 씁니다)
 *
 * atlas 뷰어는 무거워서, 이 파일은 지도가 있는 글에서 지도가 화면 가까이 왔을 때만 불러옵니다.
 */
import { useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import clsx from 'clsx';
import { CanvasView, type CanvasViewHandle } from '@/app/maps/atlas/atlas-renderer';
import '@/app/maps/atlas/atlas-renderer.css';
import { toAtlas } from '@/app/maps/canvas';
import { MAP_ASSETS, type Canvas } from '@/app/maps/model';
import { mapTitle, type ConceptMap } from '@/lib/conceptMap';
import m from '@/app/maps/map.module.css';
import c from './ConceptMaps.module.css';

type View = { width: number; height: number };

function InlineMap({ map }: { map: ConceptMap }) {
  const view = useRef<CanvasViewHandle>(null);
  const size = useRef<View | undefined>(undefined);
  const data = useMemo(() => toAtlas(map as Canvas), [map]);
  return (
    <div className={clsx(m.stage, c.inline)} inert>
      <CanvasView
        ref={view}
        canvas={data}
        assets={MAP_ASSETS}
        className={m.frame}
        label={mapTitle(map)}
        fitText
        controls={false}
        maxFitZoom={1}
        onCameraChange={(_, v) => {
          // 화면을 돌리거나 글 폭이 바뀌면 지도를 칸에 다시 맞춥니다.
          const before = size.current;
          size.current = v;
          if (before && (before.width !== v.width || before.height !== v.height)) view.current?.fit();
        }}
      />
    </div>
  );
}

/** 밑그림 자리에 실제 지도를 그립니다. 돌려준 함수로 치웁니다. */
export function mountInlineMap(host: HTMLElement, map: ConceptMap) {
  const root = createRoot(host);
  root.render(<InlineMap map={map} />);
  host.dataset.live = '';
  return () => {
    // 그리는 중에 치우면 리액트가 경고하므로 다음 차례로 미룹니다.
    queueMicrotask(() => root.unmount());
  };
}
