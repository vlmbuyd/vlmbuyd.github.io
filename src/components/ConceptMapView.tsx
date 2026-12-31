'use client';
/**
 * 글 속에 놓이는 컨셉 맵 한 장. 지도 화면과 같은 atlas 뷰어로 그립니다.
 * 블로그 글에서는 끌어서 옮기고 단추로 확대해 볼 수 있습니다. 글을 읽는 휠과 손가락 스크롤은 가로채지 않습니다(ConceptMaps 가 정합니다).
 * 글쓰기 편집기에서는 누르면 지도 편집기가 열려야 하므로 움직이지 않게 둡니다. (mapView, pageLinkView)
 *
 * atlas 뷰어는 무거워서, 이 파일은 지도가 있는 글에서 지도가 화면 가까이 왔을 때만 불러옵니다.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import clsx from 'clsx';
import { CanvasView, type Camera, type CanvasViewHandle } from '@/app/maps/atlas/atlas-renderer';
import '@/app/maps/atlas/atlas-renderer.css';
import { toAtlas } from '@/app/maps/canvas';
import { glideCamera } from '@/app/maps/glide';
import { MAP_ASSETS, type Canvas } from '@/app/maps/model';
import { readRoad, regionAt, regionCamera, roadStyle, smallRoadCamera, stopScale } from '@/app/maps/road';
import { innerLabels } from '@/app/maps/sections';
import { mapTitle, type ConceptMap } from '@/lib/conceptMap';
import m from '@/app/maps/map.module.css';
import c from './ConceptMaps.module.css';

type View = { width: number; height: number };
type Options = {
  /** 보기만 하는 지도 */
  still?: boolean;
  /** 개념 설명이 있는 지도는 지도 페이지처럼 큰 개념부터 보여 주고, 누르면 그 안으로 들어갑니다. */
  road?: boolean;
};

function InlineMap({ map, view, still, road: follow, home }: { map: ConceptMap; view: RefObject<CanvasViewHandle | null>; home: RefObject<() => void> } & Options) {
  const [cam, setCam] = useState<{ camera: Camera; view: View }>();
  const moving = useRef(0);
  // 같은 지도가 전체 화면으로 열려도 꾸밈이 섞이지 않도록 칸마다 이름을 따로 씁니다.
  const id = 'inline' + useId().replace(/\W/g, '');
  const canvas = map as Canvas;
  const data = useMemo(() => toAtlas(canvas), [canvas]);
  const road = useMemo(() => (follow ? readRoad(canvas) : undefined), [follow, canvas]);
  const region = road && cam ? regionAt(cam.view, cam.camera, road, smallRoadCamera(cam.view, road)) : undefined;
  const paint = useMemo(() => (road ? roadStyle(id, canvas, road, region) : innerLabels(id, canvas)), [id, canvas, road, region]);
  const initialCamera = useCallback((v: View) => (road ? smallRoadCamera(v, road) : undefined), [road]);
  useEffect(() => () => cancelAnimationFrame(moving.current), []);
  home.current = () => {
    const v = view.current;
    if (!v) return;
    if (road) glideCamera(v, smallRoadCamera(v.view(), road), moving, true);
    else v.fit();
  };
  return (
    <div className={c.inline} data-still={still || undefined} data-canvas={id} inert={still}>
      <div
        className={clsx(m.stage, c.stage)}
        data-road={road && (region === undefined ? 'far' : 'near')}
        data-far={(!road && !!cam && cam.camera.k < 0.2) || undefined}
        style={road && cam ? ({ '--stop-scale': stopScale(cam.camera.k, road) } as CSSProperties) : undefined}
        onPointerDownCapture={() => cancelAnimationFrame(moving.current)}
      >
        {paint && <style>{paint}</style>}
        <CanvasView
          ref={view}
          canvas={data}
          assets={MAP_ASSETS}
          className={m.frame}
          label={mapTitle(map)}
          fitText
          controls={false}
          maxFitZoom={1}
          minZoom="fit"
          maxZoom={4}
          focus={road ? null : undefined}
          initialCamera={initialCamera}
          onNodeClick={(n) => {
            const at = road?.at.get(n.id);
            const v = view.current;
            if (v && road && at !== undefined && at !== region) glideCamera(v, regionCamera(v.view(), road.regions[at]), moving, true);
          }}
          onBackgroundClick={() => region !== undefined && home.current()}
          onCameraChange={(camera, size) => {
            setCam({ camera, view: size });
            // 화면을 돌리거나 글 폭이 바뀌면 지도를 칸에 다시 맞춥니다.
            if (!cam || (cam.view.width === size.width && cam.view.height === size.height)) return;
            if (road) view.current?.setCamera(smallRoadCamera(size, road));
            else view.current?.fit();
          }}
        />
      </div>
    </div>
  );
}

export type InlineMapHandle = { off: () => void; zoom: (by: number) => void; fit: () => void };

/** 밑그림 자리에 실제 지도를 그립니다. 돌려준 off 로 치웁니다. */
export function mountInlineMap(host: HTMLElement, map: ConceptMap, options: Options = {}): InlineMapHandle {
  const view: RefObject<CanvasViewHandle | null> = { current: null };
  const home: RefObject<() => void> = { current: () => {} };
  const root = createRoot(host);
  root.render(<InlineMap map={map} view={view} home={home} {...options} />);
  host.dataset.live = '';
  return {
    // 그리는 중에 치우면 리액트가 경고하므로 다음 차례로 미룹니다.
    off: () => queueMicrotask(() => root.unmount()),
    zoom: (by) => view.current?.zoomBy(by),
    fit: () => home.current(),
  };
}
