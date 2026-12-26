import { Context } from 'react';
import { CSSProperties } from 'react';
import { ForwardRefExoticComponent } from 'react';
import { JSX } from 'react';
import { MemoExoticComponent } from 'react';
import { ReactNode } from 'react';
import { RefAttributes } from 'react';

export declare const AGENT_TOOLS: AgentTool[];

export declare type AgentResult = {
    doc: CanvasData;
    /** 모델에게 돌려줄 글 */
    text: string;
    error?: boolean;
    /** 바뀐 카드. 화면이 이 카드를 따라갑니다. */
    touched: string[];
    /** 사람에게 보여 줄 한 줄 */
    label: string;
};

/**
 * AI가 지도를 다루는 도구. 모델 회사와 상관없이 쓸 수 있도록 JSON Schema로만 적고,
 * 실행은 문서를 받아 새 문서를 돌려주는 순수 함수로 둡니다. 화면 움직임은 앱이 맡습니다.
 */
export declare type AgentTool = {
    name: string;
    description: string;
    input_schema: {
        type: 'object';
        properties: Record<string, unknown>;
        required?: string[];
    };
};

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
    styleAttributes?: NodeStyle;
    /** 이 카드에서 뻗은 가지를 접어 두었는지 */
    branchFolded?: boolean;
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
    styleAttributes?: EdgeStyle;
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

export declare const CARD: {
    width: number;
    height: number;
};

declare type CardProps = {
    node: CanvasNode;
    nested?: boolean;
    state?: NodeState;
    editor?: ReactNode;
    inset?: number;
    fold?: Fold;
    onUnfold?: (id: string) => void;
};

export declare function center(box: Box): Point;

/** 블로그의 지도 읽기는 지금 글 카드(도형과 펜 그림 포함)와 그룹만 받습니다. 맞지 않는 곳을 미리 찾습니다. */
export declare function checkForBlog(doc: CanvasData): BlogProblem[];

/** 화살표 방향(from에서 to)을 따라 만든 가지. 이미 만난 카드로 돌아가는 연결은 따라가지 않습니다. */
export declare function childrenMap(doc: CanvasData): Map<string, string[]>;

/** 그룹 안에 완전히 들어 있는 카드. 그룹을 옮기면 함께 움직입니다. */
export declare function childrenOf(group: CanvasNode, nodes: readonly CanvasNode[]): CanvasNode[];

export declare const clamp: (v: number, lo: number, hi: number) => number;

export declare const COLOR_NAMES: Record<string, string>;

/** 뿌리에서 갈라진 가지마다 다른 색을 입힙니다. 연결선도 같은 색으로 맞춥니다. */
export declare function colorBranches(doc: CanvasData, rootId?: string): CanvasData;

export declare function contains(outer: Box, inner: Box): boolean;

/** CSS에서 쓸 색. 미리 정한 색은 테마에 맞춰 바뀌도록 CSS 변수로 돌려줍니다. */
export declare function cssColor(color?: string): string | undefined;

/** 이 카드에서 뻗어 나간 모든 카드. 자신은 빼고 돌려줍니다. */
export declare function descendants(doc: CanvasData, id: string, kids?: Map<string, string[]>): Set<string>;

/** 지도를 모델이 읽기 좋은 짧은 글로 적습니다. 줄인 글은 전체 길이를 함께 알려 줍니다. */
export declare function describeMap(doc: CanvasData, selected?: Iterable<string>, full?: readonly string[]): string;

/** 그룹으로 그린 도해를 품은 카드는, 글이 도해와 겹치지 않도록 아래쪽에 비워 둘 높이를 돌려줍니다. */
export declare function diagramInsets(nodes: readonly CanvasNodeLike[]): Map<string, number>;

/** 고른 카드 사이의 간격을 똑같이 맞춥니다. */
export declare function distribute(nodes: CanvasNode[], ids: string[], axis: 'x' | 'y'): CanvasNode[];

/** 앱이 그림 파일을 저장한 뒤 실행하는 도구. SVG는 글을 쓰는 모델이면 무엇이든 그릴 수 있습니다. */
export declare const DRAW_TOOL: AgentTool;

export declare const easeOut: (t: number) => number;

/** fromDir, toDir는 선이 카드로 들어가는 방향(길이 1). 화살촉을 이 방향으로 돌립니다. */
export declare type EdgePath = {
    d: string;
    mid: Point;
    from: Point;
    to: Point;
    fromSide: Side;
    toSide: Side;
    fromDir: Point;
    toDir: Point;
};

export declare type EdgeStyle = {
    /** 없으면 부드러운 곡선 */
    pathfindingMethod?: 'square' | 'direct';
    path?: 'dotted' | 'short-dashed' | 'long-dashed';
    weight?: 'thin' | 'bold';
    /** 선을 따라 흐르는 움직임 */
    flow?: boolean;
};

export declare function emptyCanvas(): CanvasData;

export declare type End = 'none' | 'arrow';

/** 이보다 멀어지면 카드의 글자를 감춥니다. */
export declare const FAR = 0.3;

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

export declare type Fold = {
    count: number;
    side: Side;
};

/** 접어 둔 가지에 들어 있어 보이지 않는 카드. 접은 카드마다 숨은 수도 함께 돌려줍니다. */
export declare function foldedNodes(doc: CanvasData): {
    hidden: Set<string>;
    counts: Map<string, number>;
};

/** 접은 표시를 가지가 뻗던 쪽에 붙입니다. */
export declare function foldSides(doc: {
    nodes: readonly CanvasNode[];
    edges: readonly CanvasEdge[];
}, counts: ReadonlyMap<string, number>): Map<string, Fold>;

/**
 * 꾸밈 정보. Obsidian의 Advanced Canvas 플러그인이 쓰는 `styleAttributes` 자리에 함께 담아서,
 * 모르는 프로그램은 그냥 지나치고 아는 프로그램은 비슷하게 그립니다.
 */
export declare type FontName = 'hand' | 'sign' | 'serif' | 'mono';

/** 글꼴과 처음 크기. 손글씨는 글자가 작게 그려져서 더 크게 시작합니다. */
export declare const FONTS: {
    id: FontName | undefined;
    name: string;
    size: number;
}[];

export declare const fontSizeOf: (n: CanvasNode) => number;

/** 링크로 나눌 때 뺄 것: 내 컴퓨터에만 있는 파일 카드와, 주소를 지나치게 길게 만드는 그림 */
export declare function forSharing(doc: CanvasData): {
    doc: CanvasData;
    dropped: number;
};

/** 기준이 되는 카드가 없을 때, 지도 오른쪽의 빈 자리 */
export declare function freeSpot(nodes: readonly CanvasNode[], size?: {
    width: number;
    height: number;
}): Point;

/** 들여 쓴 목록이나 제목이 있는 글을 지도로 바꿉니다. 바꿀 만한 구조가 없으면 undefined */
export declare function fromOutline(src: string, mode?: LayoutMode): CanvasData | undefined;

/** 카메라를 부드럽게 옮깁니다. 사용자가 직접 움직이기 시작하면 stop()으로 멈춥니다. */
export declare class Glide {
    private get;
    private set;
    private frame;
    private goal?;
    constructor(get: () => Camera, set: (c: Camera) => void);
    stop(): void;
    /** 정해진 시간 안에 목표까지 갑니다. */
    to(target: Camera, ms?: number): void;
    /** 휠처럼 이어서 들어오는 목표를 뒤쫓습니다. next에는 지금 향하는 목표가 들어옵니다. */
    chase(next: (c: Camera) => Camera): void;
    /** 손을 뗀 뒤 밀던 속도(px/ms)로 조금 더 미끄러집니다. */
    fling(vx: number, vy: number): void;
}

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

/** 섹션에 걸쳐 놓은 카드가 쏙 들어가게 섹션을 늘립니다. 그 섹션을 품은 바깥 섹션도 함께 늘립니다. */
export declare function growSections(nodes: CanvasNode[], moved: ReadonlySet<string>, pad?: number): CanvasNode[];

export declare type Guides = {
    x?: Span;
    y?: Span;
};

/** 두 획으로 그린 화살촉. 한쪽 획이 조금 더 길고 둘 다 살짝 휘어 있습니다. dir는 선이 카드로 들어가는 방향(길이 1) */
export declare function handArrow(tip: Point, dir: Point, size: number, seed: string): string;

/** 카드 모서리의 갈래. 모서리마다 둥글기가 조금씩 다른 네 가지 가운데 하나를 id로 고릅니다. */
export declare const handCorner: (id: string) => number;

export declare type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** routeEdge가 만든 경로(M, L, Q, C)를 손으로 그은 선으로 바꿉니다. 직각 선의 모서리는 그대로 두어 꺾이는 자리가 또렷합니다. */
export declare function handPath(d: string, seed: string): string;

/**
 * 손으로 그은 듯한 선. 블로그의 낙서와 같은 결을 지도의 선과 화살표에만 살짝 얹습니다.
 * 필터나 그림 파일 없이 경로만 바꾸므로 확대해도 선명하고, 이미지로 내보내도 화면과 똑같이 나옵니다.
 * 씨앗(seed)이 같으면 언제나 같은 모양이라 화면을 다시 그려도 선이 떨리지 않습니다.
 */
/** 글자열로 정하는 0 이상 1 미만의 수. 같은 글자열이면 늘 같은 차례로 나옵니다. */
export declare function handSeed(seed: string): () => number;

export declare function highlight(code: string, lang?: string): string;

export declare const IMAGE_TOOL: AgentTool;

/** 펜으로 그린 선. points는 [x0, y0, x1, y1, …], 처음 그린 크기(w, h) 안의 좌표입니다. */
export declare type Ink = {
    points: number[];
    w: number;
    h: number;
    size: number;
};

/** 펜으로 그린 점들을 부드럽게 잇습니다. */
export declare function inkPath(points: readonly number[]): string;

export declare const isImagePath: (p: string) => boolean;

export declare const isInk: (n: CanvasNode) => boolean;

/** 카드 없이 바로 쓴 글 */
export declare const isPlain: (n: CanvasNode) => boolean;

export declare type LayoutMode = 'mindmap' | 'right' | 'down' | 'radial';

export declare const LAYOUTS: {
    id: LayoutMode;
    name: string;
}[];

/**
 * 연결을 따라 카드를 가지런히 놓습니다. ids를 주면 그 카드들이 속한 가지만 정리하고,
 * 하나만 주면 그 카드를 뿌리로 삼습니다. 뿌리는 제자리에 둡니다. 그룹은 품고 있던 카드에 맞춰 다시 감쌉니다.
 */
export declare function layoutTree(doc: CanvasData, mode: LayoutMode, ids?: readonly string[]): CanvasData;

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

/**
 * 두 카메라 사이의 중간. 배율은 비율로 바꾸고, 확대할 때 움직이지 않는 점을 지켜서
 * 화면이 옆으로 흘렀다 돌아오지 않게 합니다.
 */
export declare function mixCamera(a: Camera, b: Camera, t: number): Camera;

/** 고른 카드와 그 카드가 품은 카드까지, 함께 움직일 카드 ID */
export declare function moveSet(nodes: readonly CanvasNode[], ids: Iterable<string>): Set<string>;

/** 점에서 가장 가까운 상자의 면 */
export declare function nearestSide(box: Box, p: Point): Side;

/** Obsidian과 같은 16자리 16진수 ID */
export declare function newId(): string;

/** 고른 카드 옆, 비어 있는 자리. 마인드맵처럼 이어서 카드를 만들 때 씁니다. */
export declare function nextSpot(nodes: readonly CanvasNode[], from: Box, side: Side, size?: {
    width: number;
    height: number;
}): Point;

export declare const NodeCard: MemoExoticComponent<({ node, state, nested, editor, inset, fold, onUnfold }: CardProps) => JSX.Element>;

export declare type NodeState = {
    selected?: boolean;
    hovered?: boolean;
    target?: boolean;
    dim?: boolean;
    entering?: boolean;
    leaving?: boolean;
};

export declare type NodeStyle = {
    /** 'invisible'이면 테두리와 바탕이 없는 글. 카드 없이 바로 쓴 글이 이 모양입니다. */
    border?: 'invisible' | 'dashed' | 'dotted';
    shape?: 'pill' | 'circle' | 'diamond' | 'note';
    textAlign?: 'center' | 'right';
    font?: FontName;
    fontSize?: number;
    /** 너비를 손으로 정한 글. 없으면 글 길이에 맞춰 상자가 늘어납니다. */
    wrap?: boolean;
};

/** 검색에 쓰는 노드의 글자 */
export declare function nodeText(node: CanvasNode): string;

/** 노드 종류별로 사람에게 보여 줄 첫 줄 */
export declare function nodeTitle(node: CanvasNode): string;

export declare type NodeType = CanvasNode['type'];

export declare const OPPOSITE: Record<Side, Side>;

export declare function overlaps(a: Box, b: Box): boolean;

/** 지도 전체를 주소에 담을 수 있는 짧은 글자로 줄입니다. 서버에 올리지 않고 링크만으로 나눌 때 씁니다. */
export declare function packCanvas(doc: CanvasData, title?: string): Promise<string>;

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

/** 새 카드를 놓고, 부모가 있으면 잇습니다. */
export declare function placeNode(doc: CanvasData, node: CanvasNode, opts?: {
    parent?: string;
    label?: string;
    at?: {
        x?: number;
        y?: number;
    };
    line?: Partial<EdgeStyle>;
}): CanvasData;

export declare type Point = {
    x: number;
    y: number;
};

export declare function pointIn(box: Box, p: Point, pad?: number): boolean;

/** Obsidian과 같은 순서의 여섯 가지 색. 1 빨강, 2 주황, 3 노랑, 4 초록, 5 청록, 6 보라 */
export declare const PRESET_COLORS: readonly ["1", "2", "3", "4", "5", "6"];

/** 카드를 읽는 순서. 가지를 따라가고, 가지가 없으면 위에서 아래, 왼쪽에서 오른쪽입니다. */
export declare function readingOrder(doc: CanvasData): {
    node: CanvasNode;
    depth: number;
}[];

/** 시리즈 파일에서 제목과 지도 목록을 읽습니다. */
export declare function readSeries(id: string, md: string): Series;

export declare const reducedMotion: () => boolean;

/** 카드 글을 HTML로 바꿉니다. 같은 글은 다시 계산하지 않습니다. */
export declare function renderMarkdown(src: string): string;

/** 꺾이는 곳을 둥글린 직각 선의 경로 */
export declare function roundedPath(points: readonly Point[], radius?: number): string;

/**
 * 두 카드를 잇는 선을 고릅니다. 기본은 곡선이고, 연결의 pathfindingMethod에 따라 직각이나 직선으로 그립니다.
 * 곡선은 저장된 면에서 휘는 정도를 먼저 바꿔 보고,
 * 그래도 다른 카드를 가로지르면 한쪽씩 다른 면을 시도합니다. 그룹은 가려도 괜찮습니다.
 */
export declare function routeEdge(a: CanvasNode, b: CanvasNode, edge: Pick<CanvasEdge, 'fromSide' | 'toSide' | 'styleAttributes'>, nodes: readonly CanvasNode[]): EdgePath;

/** 도구 하나를 실행합니다. 모델이 준 값은 믿지 않고 하나씩 확인합니다. */
export declare function runAgentTool(doc: CanvasData, name: string, input: unknown, opts?: {
    selected?: Iterable<string>;
    line?: Partial<EdgeStyle>;
}): AgentResult;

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
    /** 접어 둔 카드와 그 안에 숨은 수 */
    folds?: ReadonlyMap<string, Fold>;
    onUnfold?: (id: string) => void;
    /** 방금 생긴 카드와 연결의 id. 나타나는 움직임을 줍니다. */
    entering?: ReadonlySet<string>;
    /** 방금 지운 카드. 잠깐 남아 사라지는 움직임을 보여 줍니다. */
    leaving?: readonly CanvasNode[];
    /** 연결 레이어 위에 더 그릴 SVG (끌고 있는 연결 등) */
    svgOverlay?: ReactNode;
    children?: ReactNode;
};

/** 카드 가운데가 들어 있는 가장 작은 섹션. 옮기는 섹션 자신은 빼고 찾습니다. */
export declare function sectionAt(nodes: readonly CanvasNode[], card: Box, moving: ReadonlySet<string>): CanvasNode;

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

/** 이어 만들 카드가 뻗을 쪽. 왼쪽 가지에서는 계속 왼쪽으로 갑니다. */
export declare function sideFor(doc: CanvasData, parent: CanvasNode): Side;

export declare const SIDES: Side[];

/** 모양에 따라 글이 들어갈 자리를 넉넉히 잡습니다. */
export declare function sizeForNode(n: CanvasNode): {
    width: number;
    height: number;
};

/** 글의 길이에 맞춰 처음 카드 크기를 고릅니다. 제목, 목록, 코드 줄의 높이를 따로 셉니다. */
export declare function sizeForText(text: string, min?: number): {
    width: number;
    height: number;
};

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

/** 끄는 동안의 최근 속도를 잽니다. */
export declare class Speed {
    private marks;
    add(p: Point): void;
    read(): {
        x: number;
        y: number;
    };
}

/**
 * 그리는 순서를 정합니다. 그룹과, 그룹을 품은 카드는 뒤에 깔고 연결선 아래에 둡니다.
 * 다른 카드를 품은 카드는 품긴 카드보다 먼저 그려서 안쪽 카드가 가려지지 않게 합니다.
 * 파일 안의 순서는 같은 깊이끼리만 지킵니다.
 */
export declare function stackNodes<T extends CanvasNodeLike>(nodes: readonly T[]): {
    back: T[];
    front: T[];
};

export declare function styleEdge(e: CanvasEdge, patch: Partial<EdgeStyle>): CanvasEdge;

/** 꾸밈을 바꿉니다. undefined나 false로 준 값은 파일에서 지웁니다. */
export declare function styleNode(n: CanvasNode, patch: Partial<NodeStyle>): CanvasNode;

export declare type TextNode = Base & {
    type: 'text';
    text: string;
    ink?: Ink;
};

/** 방금 만든 카드들만 가지런히 놓습니다. 원래 있던 카드는 움직이지 않고, 겹치게 되면 새 카드를 아래로 옮깁니다. */
export declare function tidyNew(doc: CanvasData, made: readonly string[]): CanvasData;

/** 지도를 들여 쓴 마크다운 목록으로 바꿉니다. 카드의 첫 줄이 항목이 되고 나머지 글은 그 아래에 이어집니다. */
export declare function toOutline(doc: CanvasData): string;

export declare const toScreen: (cam: Camera, p: Point) => Point;

export declare const toWorld: (cam: Camera, p: Point) => Point;

export declare function unpackCanvas(packed: string): Promise<{
    canvas: CanvasData;
    title?: string;
}>;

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

/** step은 마우스 휠처럼 뚝뚝 끊어져 들어오는 확대인지 */
export declare type WheelIntent = {
    kind: 'zoom';
    factor: number;
    at: Point;
    step?: boolean;
} | {
    kind: 'pan';
    dx: number;
    dy: number;
};

/** 화면의 한 점을 기준으로 확대합니다. 그 점 아래의 내용은 제자리에 있습니다. */
export declare function zoomAt(cam: Camera, factor: number, at: Point, min?: number, max?: number): Camera;

export { }
