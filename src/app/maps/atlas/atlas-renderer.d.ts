import { Context } from 'react';
import { CSSProperties } from 'react';
import { ForwardRefExoticComponent } from 'react';
import { JSX } from 'react';
import { MemoExoticComponent } from 'react';
import { ReactNode } from 'react';
import { RefAttributes } from 'react';

/** 고른 카드를 한 줄에 맞춥니다. 그룹이 품은 카드는 그룹과 함께 움직입니다. */
export declare function align(nodes: CanvasNode[], ids: string[], mode: AlignMode): CanvasNode[];

export declare type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

export declare function anchor(box: Box, side: Side): {
    x: number;
    y: number;
    dx: number;
    dy: number;
};

/** 고른 카드를 가로나 세로로 한 줄로 늘어놓습니다. */
export declare function arrange(nodes: CanvasNode[], ids: string[], axis: 'x' | 'y', gap?: number): CanvasNode[];

export declare function arrowHead(tip: Point, side: Side, size?: number): string;

/** 파일 카드가 가리키는 그림이나 노트를 찾아 주는 곳. 앱마다 저장소가 달라서 밖에서 넣어 줍니다. */
export declare type Assets = {
    url?(path: string): Promise<string | undefined>;
    text?(path: string): Promise<string | undefined>;
};

export declare const AssetsContext: Context<Assets>;

declare type Base = {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    color?: CanvasColor;
    [extra: string]: unknown;
};

/** 방향이 정해지지 않은 연결에 어울리는 두 면 */
export declare function bestSides(a: Box, b: Box): [Side, Side];

/**
 * 블로그(vlmbuyd.github.io)와 주고받는 규칙. 앱의 "블로그로 보내기"와 명령줄 도구(scripts/blog.ts)가 함께 씁니다.
 *
 * 블로그는 지도 파일을 content/maps/<id>.canvas 에 두고,
 * 어느 노트에 지도를 보여 줄지는 content/series/<시리즈>.md 머리말의 maps 목록으로 정합니다.
 */
export declare const BLOG: {
    readonly owner: "vlmbuyd";
    readonly repo: "vlmbuyd.github.io";
    readonly branch: "main";
    readonly mapsDir: "content/maps";
    readonly seriesDir: "content/series";
    readonly site: "https://vlmbuyd.github.io";
};

/** 블로그에 올리는 커밋의 작성자. 다른 이름은 쓰지 않습니다. */
export declare const BLOG_AUTHOR: {
    readonly name: "vlmbuyd";
    readonly email: "vlmbuyd@users.noreply.github.com";
};

export declare class BlogFormatError extends Error {
}

export declare type BlogProblem = {
    level: 'block' | 'warn';
    text: string;
};

/** 블로그 형식에 맞게 다듬은 파일 내용 */
export declare function blogText(doc: CanvasData): string;

/** 상자들을 모두 감싸는 상자. 비어 있으면 undefined */
export declare function boundsOf(boxes: readonly Box[]): Box | undefined;

export declare type Box = {
    x: number;
    y: number;
    width: number;
    height: number;
};

export declare type Camera = {
    x: number;
    y: number;
    k: number;
};

/** '1'부터 '6'까지는 미리 정한 색, 그 밖에는 '#rrggbb' */
export declare type CanvasColor = string;

export declare type CanvasData = {
    nodes: CanvasNode[];
    edges: CanvasEdge[];
    [extra: string]: unknown;
};

export declare type CanvasEdge = {
    id: string;
    fromNode: string;
    fromSide?: Side;
    fromEnd?: End;
    toNode: string;
    toSide?: Side;
    toEnd?: End;
    color?: CanvasColor;
    label?: string;
    [extra: string]: unknown;
};

export declare class CanvasError extends Error {
}

export declare type CanvasNode = TextNode | FileNode | LinkNode | GroupNode;

declare type CanvasNodeLike = Box & {
    type: string;
    id: string;
};

/** 읽기 전용 뷰어. 끌어서 옮기고, 핀치나 ctrl+휠로 확대하고, 카드를 두 번 눌러 가까이 봅니다. */
export declare const CanvasView: ForwardRefExoticComponent<CanvasViewProps & RefAttributes<CanvasViewHandle>>;

/** 밖에서 카메라를 움직일 때 씁니다. */
export declare type CanvasViewHandle = {
    camera(): Camera;
    view(): View;
    setCamera(next: Camera | ((c: Camera) => Camera)): void;
    /** 지도 전체를 화면에 맞춥니다. */
    fit(): void;
    /** 세계 좌표의 상자를 화면에 맞춥니다. */
    frame(box: Box, options?: {
        padding?: number;
        maxZoom?: number;
    }): void;
    /** 카드 하나를 가운데에 크게 보여 줍니다. */
    focusNode(id: string): void;
    /** 화면 가운데나 주어진 점을 기준으로 확대합니다. */
    zoomBy(factor: number, at?: Point): void;
    element(): HTMLDivElement | null;
};

export declare type CanvasViewProps = {
    /** .canvas 파일 내용(문자열)이나 읽어 둔 객체 */
    canvas: CanvasData | string;
    assets?: Assets;
    className?: string;
    style?: CSSProperties;
    /** 화면 읽기 프로그램에 알려 줄 이름 */
    label?: string;
    /** 처음에 전체를 보여 줄 때 이보다 크게 확대하지 않습니다. */
    maxFitZoom?: number;
    /** 이보다 작게 축소하지 않습니다. 'fit'이면 지도 전체가 들어오는 배율보다 조금 더까지만 줄입니다. */
    minZoom?: number | 'fit';
    maxZoom?: number;
    /** 휠만 굴려도 확대할지. 기본은 이동이고 ctrl이나 핀치로 확대합니다. */
    wheelZoom?: boolean;
    /** 확대, 축소, 전체 보기 버튼 */
    controls?: boolean;
    /** 카드를 누르면 그 카드와 이어진 카드만 또렷하게 보여 줍니다. */
    spotlight?: boolean;
    /** 또렷하게 보여 줄 카드를 밖에서 정합니다. null이면 아무 카드도 고르지 않은 상태입니다. */
    focus?: string | null;
    onFocusChange?: (id: string | undefined) => void;
    onNodeClick?: (node: CanvasNode) => void;
    /** 카드가 아닌 빈 곳을 눌렀을 때 */
    onBackgroundClick?: () => void;
    onCameraChange?: (camera: Camera, view: View) => void;
    /** 처음 크기를 알게 되었을 때 보여 줄 위치. 아무것도 돌려주지 않으면 전체를 맞춰 보여 줍니다. */
    initialCamera?: (view: View, data: CanvasData) => Camera | undefined;
    /** 카드 크기에 맞춰 글자 크기를 줄이고 글을 가운데에 놓습니다. 작은 카드가 많은 지도를 볼 때 씁니다. */
    fitText?: boolean;
    /** 뷰어가 키를 처리하기 전에 먼저 받습니다. preventDefault를 부르면 뷰어는 그 키를 무시합니다. */
    onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
    /** 'light' | 'dark'를 주면 그 테마로 고정하고, 없으면 시스템 설정을 따릅니다. */
    theme?: 'light' | 'dark';
    /** 캔버스 위에 덧그릴 화면 요소 */
    children?: ReactNode;
};

export declare function center(box: Box): Point;

/** 블로그의 지도 읽기는 지금 글 카드와 그룹만 받습니다. 맞지 않는 곳을 미리 찾습니다. */
export declare function checkForBlog(doc: CanvasData): BlogProblem[];

/** 그룹 안에 완전히 들어 있는 카드. 그룹을 옮기면 함께 움직입니다. */
export declare function childrenOf(group: CanvasNode, nodes: readonly CanvasNode[]): CanvasNode[];

export declare const clamp: (v: number, lo: number, hi: number) => number;

export declare const COLOR_NAMES: Record<string, string>;

export declare function contains(outer: Box, inner: Box): boolean;

/** CSS에서 쓸 색. 미리 정한 색은 테마에 맞춰 바뀌도록 CSS 변수로 돌려줍니다. */
export declare function cssColor(color?: string): string | undefined;

/** 그룹으로 그린 도해를 품은 카드는, 글이 도해와 겹치지 않도록 아래쪽에 비워 둘 높이를 돌려줍니다. */
export declare function diagramInsets(nodes: readonly CanvasNodeLike[]): Map<string, number>;

/** 고른 카드 사이의 간격을 똑같이 맞춥니다. */
export declare function distribute(nodes: CanvasNode[], ids: string[], axis: 'x' | 'y'): CanvasNode[];

export declare type EdgePath = {
    d: string;
    mid: Point;
    from: Point;
    to: Point;
    fromSide: Side;
    toSide: Side;
};

export declare function emptyCanvas(): CanvasData;

export declare type End = 'none' | 'arrow';

export declare type FileNode = Base & {
    type: 'file';
    file: string;
    subpath?: string;
};

/** 상자가 화면에 다 들어오게 맞춥니다. */
export declare function fitBox(box: Box, view: {
    width: number;
    height: number;
}, pad?: number, maxK?: number): Camera;

export declare const GRID = 20;

/** 점 격자 배경. 확대할수록 촘촘해지지 않도록 간격을 키웁니다. */
export declare function gridBackground(cam: {
    x: number;
    y: number;
    k: number;
}): {
    backgroundSize: string;
    backgroundPosition: string;
};

/** 고른 카드를 감싸는 그룹 상자. 이름표 자리를 위에 조금 더 둡니다. */
export declare function groupBox(nodes: CanvasNode[], ids: string[], pad?: number): Box | undefined;

export declare type GroupNode = Base & {
    type: 'group';
    label?: string;
    background?: string;
    backgroundStyle?: 'cover' | 'ratio' | 'repeat';
};

export declare type Guides = {
    x?: Span;
    y?: Span;
};

export declare type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export declare function highlight(code: string, lang?: string): string;

export declare const isImagePath: (p: string) => boolean;

export declare type LinkNode = Base & {
    type: 'link';
    url: string;
};

/** 한 점에서 상자 한 면으로 가는 곡선. 연결을 끌어 오는 동안 씁니다. */
export declare function looseCurve(from: Box, fromSide: Side, to: Point, toSide?: Side): string;

/** 화면에서 이만큼(px) 가까워지면 다른 카드의 선에 붙습니다. */
export declare const MAGNET = 8;

export declare function mapLine(m: SeriesMap, indent?: string): string;

export declare const mapPath: (id: string) => string;

/** 지도 화면 주소 */
export declare const mapUrl: (id: string) => string;

export declare const MAX_ZOOM = 4;

export declare const MIN_SIZE: {
    width: number;
    height: number;
};

export declare const MIN_ZOOM = 0.05;

/** 고른 카드와 그 카드가 품은 카드까지, 함께 움직일 카드 ID */
export declare function moveSet(nodes: readonly CanvasNode[], ids: Iterable<string>): Set<string>;

/** 점에서 가장 가까운 상자의 면 */
export declare function nearestSide(box: Box, p: Point): Side;

/** Obsidian과 같은 16자리 16진수 ID */
export declare function newId(): string;

export declare const NodeCard: MemoExoticComponent<({ node, state, editor, inset }: {
node: CanvasNode;
state?: NodeState;
editor?: ReactNode;
inset?: number;
}) => JSX.Element>;

export declare type NodeState = {
    selected?: boolean;
    hovered?: boolean;
    target?: boolean;
    dim?: boolean;
};

/** 검색에 쓰는 노드의 글자 */
export declare function nodeText(node: CanvasNode): string;

/** 노드 종류별로 사람에게 보여 줄 첫 줄 */
export declare function nodeTitle(node: CanvasNode): string;

export declare type NodeType = CanvasNode['type'];

export declare const OPPOSITE: Record<Side, Side>;

export declare function overlaps(a: Box, b: Box): boolean;

/**
 * .canvas 파일을 읽습니다. 조금 어긋난 파일은 고쳐서 열고, 고친 내용은 warnings로 알려 줍니다.
 * 중복 ID는 뒤에 나온 쪽에 새 ID를 붙입니다.
 */
export declare function parseCanvas(input: string | unknown): {
    canvas: CanvasData;
    warnings: string[];
};

/** 두 손가락 핀치를 추적합니다. 두 번째 손가락이 닿으면 시작합니다. */
export declare class Pinch {
    pointers: Map<number, Point>;
    private last?;
    down(id: number, p: Point): void;
    up(id: number): void;
    get active(): boolean;
    /** 핀치 중이면 확대 비율과 중심 이동량을 돌려줍니다. */
    move(id: number, p: Point): {
        factor: number;
        center: {
            x: number;
            y: number;
        };
        dx: number;
        dy: number;
    } | undefined;
    private measure;
}

/** 새 지도를 목록 어디에 둘지. 맨 앞, 맨 뒤, 또는 어떤 지도 다음 */
export declare type Place = {
    at: 'start';
} | {
    at: 'end';
} | {
    after: string;
};

/**
 * 시리즈 파일의 maps 목록에 지도를 넣습니다. 같은 id가 이미 있으면 그 줄을 바꾸고 자리는 그대로 둡니다.
 * 머리말의 다른 줄과 본문은 한 글자도 건드리지 않습니다.
 */
export declare function placeMap(md: string, entry: SeriesMap, place?: Place): string;

export declare type Point = {
    x: number;
    y: number;
};

export declare function pointIn(box: Box, p: Point, pad?: number): boolean;

/** 곡선 위의 한 점(0~1) */
export declare function pointOnPath(d: string, t: number): Point;

/** Obsidian과 같은 순서의 여섯 가지 색. 1 빨강, 2 주황, 3 노랑, 4 초록, 5 청록, 6 보라 */
export declare const PRESET_COLORS: readonly ["1", "2", "3", "4", "5", "6"];

/** 시리즈 파일에서 제목과 지도 목록을 읽습니다. */
export declare function readSeries(id: string, md: string): Series;

/** 카드 글을 HTML로 바꿉니다. 같은 글은 다시 계산하지 않습니다. */
export declare function renderMarkdown(src: string): string;

/**
 * 두 카드를 잇는 곡선을 고릅니다. 저장된 면에서 휘는 정도를 먼저 바꿔 보고,
 * 그래도 다른 카드를 가로지르면 한쪽씩 다른 면을 시도합니다. 그룹은 가려도 괜찮습니다.
 */
export declare function routeEdge(a: CanvasNode, b: CanvasNode, edge: Pick<CanvasEdge, 'fromSide' | 'toSide'>, nodes: readonly CanvasNode[]): EdgePath;

/** 카메라를 뺀 캔버스 내용. 보기 전용 뷰어와 편집기가 함께 씁니다. */
export declare const Scene: MemoExoticComponent<(props: SceneProps) => JSX.Element>;

export declare type SceneProps = {
    nodes: readonly CanvasNode[];
    edges: readonly CanvasEdge[];
    selectedNodes?: ReadonlySet<string>;
    selectedEdges?: ReadonlySet<string>;
    hovered?: string;
    target?: string;
    /** 이 카드와 닿은 카드와 연결만 또렷하게 보여 줍니다. */
    spotlight?: string;
    editingId?: string;
    renderEditor?: (node: CanvasNode) => ReactNode;
    editingEdgeId?: string;
    renderEdgeEditor?: (edge: CanvasEdge) => ReactNode;
    /** 카드 크기에 맞춰 글자 크기를 줄입니다. 도해를 품은 카드는 글을 도해 위에 둡니다. */
    fitText?: boolean;
    /** 연결 레이어 위에 더 그릴 SVG (끌고 있는 연결 등) */
    svgOverlay?: ReactNode;
    children?: ReactNode;
};

/** Obsidian이 쓰는 모양(탭 들여쓰기)으로 저장합니다. 좌표는 정수로 맞춥니다. */
export declare function serializeCanvas(canvas: CanvasData): string;

export declare type Series = {
    id: string;
    title: string;
    maps: SeriesMap[];
};

/** 시리즈 노트에 걸린 지도 한 줄 */
export declare type SeriesMap = {
    title: string;
    note?: string;
    id: string;
};

export declare const seriesPath: (series: string) => string;

/**
 * JSON Canvas 1.0 형식(https://jsoncanvas.org)을 그대로 따릅니다.
 * Obsidian에서 열어도 깨지지 않도록 모르는 필드도 지우지 않고 보관합니다.
 */
export declare type Side = 'top' | 'right' | 'bottom' | 'left';

export declare const SIDES: Side[];

export declare const slugify: (name: string) => string;

/**
 * 옮기는 상자의 끝과 가운데가 다른 카드의 선 가까이 오면 그 선에 붙고,
 * 아니면 격자에 맞춥니다. delta는 누른 순간부터 움직인 거리입니다.
 */
export declare function snapMove(nodes: readonly CanvasNode[], box: Box, moving: Set<string>, delta: Point, zoom: number, grid: boolean): {
    delta: {
        x: number;
        y: number;
    };
    guides: Guides;
};

/**
 * 손잡이로 크기를 바꿉니다. 움직이는 변은 다른 카드의 변이나 격자에 붙고,
 * 너비나 높이가 다른 카드와 거의 같아지면 똑같이 맞춥니다.
 */
export declare function snapResize(nodes: readonly CanvasNode[], card: CanvasNode, handle: Handle, delta: Point, zoom: number, grid: boolean, keepRatio?: boolean): {
    box: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    guides: Guides;
    same: {
        width?: boolean;
        height?: boolean;
    };
};

export declare const snapToGrid: (v: number) => number;

export declare type Span = {
    at: number;
    from: number;
    to: number;
};

/**
 * 그리는 순서를 정합니다. 그룹과, 그룹을 품은 카드는 뒤에 깔고 연결선 아래에 둡니다.
 * 다른 카드를 품은 카드는 품긴 카드보다 먼저 그려서 안쪽 카드가 가려지지 않게 합니다.
 * 파일 안의 순서는 같은 깊이끼리만 지킵니다.
 */
export declare function stackNodes<T extends CanvasNodeLike>(nodes: readonly T[]): {
    back: T[];
    front: T[];
};

export declare type TextNode = Base & {
    type: 'text';
    text: string;
};

export declare const toScreen: (cam: Camera, p: Point) => Point;

export declare const toWorld: (cam: Camera, p: Point) => Point;

/** 시리즈 파일의 maps 목록에서 지도를 뺍니다. 없으면 그대로 돌려줍니다. */
export declare function unplaceMap(md: string, id: string): string;

/** 모든 연결의 곡선. 카드가 바뀔 때만 다시 계산합니다. */
export declare function useRoutes(nodes: readonly CanvasNode[], edges: readonly CanvasEdge[]): Map<string, EdgePath>;

/** 요소의 크기를 따라갑니다. */
export declare function useSize(ref: React.RefObject<HTMLElement | null>, onSize: (size: {
    width: number;
    height: number;
}) => void): void;

/**
 * 휠과 트랙패드 입력을 확대와 이동으로 나눕니다.
 * 트랙패드 핀치는 ctrl이 눌린 휠로 들어오고, Safari는 gesture 이벤트로 들어옵니다.
 */
export declare function useWheel(ref: React.RefObject<HTMLElement | null>, handler: (intent: WheelIntent) => void, wheelZoom?: boolean): void;

export declare const validSlug: (s: string) => boolean;

declare type View = {
    width: number;
    height: number;
};

/** 화면에 보이는 세계 좌표의 범위 */
export declare function visibleBox(cam: Camera, view: {
    width: number;
    height: number;
}): Box;

export declare type WheelIntent = {
    kind: 'zoom';
    factor: number;
    at: Point;
} | {
    kind: 'pan';
    dx: number;
    dy: number;
};

/** 화면의 한 점을 기준으로 확대합니다. 그 점 아래의 내용은 제자리에 있습니다. */
export declare function zoomAt(cam: Camera, factor: number, at: Point, min?: number, max?: number): Camera;

export { }
