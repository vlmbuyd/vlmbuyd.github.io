import { JSX } from 'react';
import { ReactNode } from 'react';
import { SVGProps } from 'react';

/** 파일 카드가 가리키는 그림이나 노트를 찾아 주는 곳. 앱마다 저장소가 달라서 밖에서 넣어 줍니다. */
declare type Assets = {
    url?(path: string): Promise<string | undefined>;
    text?(path: string): Promise<string | undefined>;
};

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

declare type Box = {
    x: number;
    y: number;
    width: number;
    height: number;
};

export declare function Btn({ label, onClick, active, disabled, children, shortcut, className, }: {
    label: string;
    onClick?: () => void;
    active?: boolean;
    disabled?: boolean;
    children: ReactNode;
    shortcut?: string;
    className?: string;
}): JSX.Element;

declare type Camera = {
    x: number;
    y: number;
    k: number;
};

/** '1'부터 '6'까지는 미리 정한 색, 그 밖에는 '#rrggbb' */
declare type CanvasColor = string;

declare type CanvasData = {
    nodes: CanvasNode[];
    edges: CanvasEdge[];
    [extra: string]: unknown;
};

declare type CanvasEdge = {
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

declare type CanvasNode = TextNode | FileNode | LinkNode | GroupNode;

/** 메뉴와 ⌘K에서 함께 쓰는 명령 */
export declare type Command = {
    id: string;
    name: string;
    hint?: string;
    run: () => void;
    danger?: boolean;
};

export declare function download(name: string, text: string, type?: string): void;

declare type EdgeStyle = {
    /** 없으면 부드러운 곡선 */
    pathfindingMethod?: 'square' | 'direct';
    path?: 'dotted' | 'short-dashed' | 'long-dashed';
    weight?: 'thin' | 'bold';
    /** 선을 따라 흐르는 움직임 */
    flow?: boolean;
};

declare type Editing = {
    kind: 'node' | 'edge';
    id: string;
    fresh?: boolean;
};

export declare function Editor(props: EditorProps): JSX.Element;

export declare type EditorHandle = {
    store: EditorStore;
    root: () => HTMLElement | null;
    /** 밖에서 바꾼 문서를 넣습니다. 쓰던 글은 먼저 마무리하고, 실행 취소 한 단계로 남깁니다. */
    apply: (change: (doc: CanvasData) => CanvasData, fit?: readonly string[]) => Promise<void>;
    /** 이 카드들이 보이도록 화면을 옮깁니다. 비우면 전체를 보여 줍니다. */
    reveal: (ids?: readonly string[]) => void;
    finish: () => void;
    run: (id: string) => void;
};

export declare type EditorProps = {
    /** 처음 보여 줄 문서. 다른 파일을 열 때는 key를 바꿔 새로 그립니다. */
    value: CanvasData;
    onChange?: (doc: CanvasData) => void;
    assets?: Assets;
    /** 붙여 넣거나 끌어 온 그림을 저장하고 경로를 돌려줍니다. 없으면 data URL로 넣습니다. */
    onImage?: (file: File) => Promise<ImageResult>;
    theme?: 'light' | 'dark';
    className?: string;
    initialCamera?: Camera;
    onCameraChange?: (cam: Camera) => void;
    /** 왼쪽 위에 놓을 앱의 머리말 */
    header?: ReactNode;
    /** 오른쪽 위에 놓을 앱의 버튼 */
    actions?: ReactNode;
    wheelZoom?: boolean;
    /** 카드 크기에 맞춰 글자 크기를 줄입니다. 뷰어의 fitText와 같습니다. */
    fitText?: boolean;
    /** 앱이 더하는 일. ⌘K와 오른쪽 버튼 메뉴에 함께 나옵니다. */
    commands?: Command[];
    /** 바깥에서 편집기를 다룰 때 씁니다. */
    handleRef?: React.MutableRefObject<EditorHandle | null>;
};

export declare type EditorState = {
    doc: CanvasData;
    selectedNodes: ReadonlySet<string>;
    selectedEdges: ReadonlySet<string>;
    editing?: Editing;
    cam: Camera;
    view: {
        width: number;
        height: number;
    };
    tool: Tool;
    hovered?: string;
    guides?: Guides;
    wire?: Wire;
    marquee?: Box;
    /** 끌고 있는 카드가 들어갈 섹션 */
    into?: string;
    /** 펜으로 긋고 있는 점들 [x0, y0, …] */
    stroke?: number[];
    /** 움직이는 중인 카드의 지금 자리. 문서에는 이미 끝난 자리가 들어 있습니다. */
    motion?: ReadonlyMap<string, Box>;
    entering: ReadonlySet<string>;
    leaving: readonly CanvasNode[];
    /** AI가 지금 손대고 있는 자리 */
    agent?: {
        at: Point;
        label: string;
    };
    canUndo: boolean;
    canRedo: boolean;
};

/**
 * 편집기의 상태와 실행 취소 기록. 끌기처럼 여러 프레임에 걸친 변경은
 * begin()으로 시작해서 end()로 끝내면 기록에 한 번만 남습니다.
 */
export declare class EditorStore {
    state: EditorState;
    private past;
    private future;
    private snapshot?;
    private listeners;
    onChange?: (doc: CanvasData) => void;
    /** 새로 긋는 선의 모양 */
    line: Partial<CanvasEdge>;
    private frame;
    private folded?;
    constructor(doc: CanvasData);
    subscribe: (fn: () => void) => () => boolean;
    get: () => EditorState;
    set(patch: Partial<EditorState>): void;
    get doc(): CanvasData;
    private fold;
    /** 접은 가지를 뺀, 화면에 보이는 카드 */
    get visible(): CanvasNode[];
    get folds(): {
        hidden: Set<string>;
        counts: Map<string, number>;
    };
    /** 두 문서의 차이를 보고 옮겨진 것은 밀고, 새것은 나타나게, 지운 것은 사라지게 합니다. */
    private animate;
    private swap;
    /** 기록에 남기는 변경 */
    commit(next: CanvasData, patch?: Partial<EditorState>): void;
    /** 방금 한 일에 덧붙입니다. 기록에 새 단계를 남기지 않습니다. */
    amend(next: CanvasData): void;
    begin(): void;
    /** 진행 중인 변경을 화면에만 보여 줍니다. */
    preview(next: CanvasData, patch?: Partial<EditorState>): void;
    end(): void;
    cancel(): void;
    undo(): void;
    redo(): void;
    /** 바깥에서 파일이 바뀌었을 때 기록을 비우고 새로 시작합니다. */
    reset(doc: CanvasData): void;
    private flags;
    private pruneSelection;
    select(nodes?: Iterable<string>, edges?: Iterable<string>): void;
    toggleNode(id: string): void;
    /** 함께 옮겨야 하는 카드. 그룹 안의 카드와 접어 둔 가지까지 들어갑니다. */
    carry(ids?: Iterable<string>): Set<string>;
    get selectedNodeList(): CanvasNode[];
    node(id?: string): CanvasNode | undefined;
    updateNodes(fn: (n: CanvasNode) => CanvasNode | undefined, ids?: ReadonlySet<string>, record?: boolean): void;
    updateEdges(fn: (e: CanvasEdge) => CanvasEdge, ids?: ReadonlySet<string>): void;
    addNode(node: CanvasNode, opts?: {
        edit?: boolean;
        select?: boolean;
    }): void;
    addEdge(edge: Omit<CanvasEdge, 'id'>): string;
    deleteSelection(): void;
    /** 고른 카드를 감싸는 섹션을 만듭니다. 아무것도 고르지 않았으면 화면 가운데에 빈 섹션을 둡니다. */
    groupSelection(at?: Point): GroupNode;
    addSection(box: Box): GroupNode;
    /** 섹션을 안에 든 카드에 맞춰 줄이거나 늘립니다. */
    hugSection(id: string): void;
    ungroup(): void;
    /** 카드와 연결을 새 ID로 복제해서 붙입니다. 붙인 카드를 고릅니다. */
    insert(nodes: CanvasNode[], edges: CanvasEdge[], at?: Point): void;
    viewCenter(): Point;
}

declare type End = 'none' | 'arrow';

declare type FileNode = Base & {
    type: 'file';
    file: string;
    subpath?: string;
};

/**
 * 꾸밈 정보. Obsidian의 Advanced Canvas 플러그인이 쓰는 `styleAttributes` 자리에 함께 담아서,
 * 모르는 프로그램은 그냥 지나치고 아는 프로그램은 비슷하게 그립니다.
 */
declare type FontName = 'hand' | 'sign' | 'serif' | 'mono';

export declare function fromClipboard(text: string): {
    nodes: CanvasNode[];
    edges: CanvasEdge[];
} | undefined;

declare type GroupNode = Base & {
    type: 'group';
    label?: string;
    background?: string;
    backgroundStyle?: 'cover' | 'ratio' | 'repeat';
};

declare type Guides = {
    x?: Span;
    y?: Span;
};

export declare const Icon: {
    Pointer: (p: P) => JSX.Element;
    Hand: (p: P) => JSX.Element;
    Card: (p: P) => JSX.Element;
    Group: (p: P) => JSX.Element;
    Ungroup: (p: P) => JSX.Element;
    Image: (p: P) => JSX.Element;
    Link: (p: P) => JSX.Element;
    Undo: (p: P) => JSX.Element;
    Redo: (p: P) => JSX.Element;
    Trash: (p: P) => JSX.Element;
    Pencil: (p: P) => JSX.Element;
    Palette: (p: P) => JSX.Element;
    AlignLeft: (p: P) => JSX.Element;
    AlignCenter: (p: P) => JSX.Element;
    AlignRight: (p: P) => JSX.Element;
    AlignTop: (p: P) => JSX.Element;
    AlignMiddle: (p: P) => JSX.Element;
    AlignBottom: (p: P) => JSX.Element;
    SpreadX: (p: P) => JSX.Element;
    SpreadY: (p: P) => JSX.Element;
    Row: (p: P) => JSX.Element;
    Column: (p: P) => JSX.Element;
    ZoomIn: (p: P) => JSX.Element;
    ZoomOut: (p: P) => JSX.Element;
    Fit: (p: P) => JSX.Element;
    Map: (p: P) => JSX.Element;
    Search: (p: P) => JSX.Element;
    Help: (p: P) => JSX.Element;
    Grid: (p: P) => JSX.Element;
    ArrowRight: (p: P) => JSX.Element;
    ArrowLeft: (p: P) => JSX.Element;
    ArrowBoth: (p: P) => JSX.Element;
    Line: (p: P) => JSX.Element;
    Swap: (p: P) => JSX.Element;
    Copy: (p: P) => JSX.Element;
    More: (p: P) => JSX.Element;
    Close: (p: P) => JSX.Element;
    Plus: (p: P) => JSX.Element;
    Sun: (p: P) => JSX.Element;
    Moon: (p: P) => JSX.Element;
    Menu: (p: P) => JSX.Element;
    Download: (p: P) => JSX.Element;
    Upload: (p: P) => JSX.Element;
    Folder: (p: P) => JSX.Element;
    Send: (p: P) => JSX.Element;
    Gear: (p: P) => JSX.Element;
    Text: (p: P) => JSX.Element;
    Pen: (p: P) => JSX.Element;
    Pill: (p: P) => JSX.Element;
    Circle: (p: P) => JSX.Element;
    Diamond: (p: P) => JSX.Element;
    Note: (p: P) => JSX.Element;
    Shapes: (p: P) => JSX.Element;
    Curve: (p: P) => JSX.Element;
    Elbow: (p: P) => JSX.Element;
    Straight: (p: P) => JSX.Element;
    Solid: (p: P) => JSX.Element;
    Dashed: (p: P) => JSX.Element;
    Dotted: (p: P) => JSX.Element;
    Thin: (p: P) => JSX.Element;
    Bold: (p: P) => JSX.Element;
    Flow: (p: P) => JSX.Element;
    Tidy: (p: P) => JSX.Element;
    LayoutBoth: (p: P) => JSX.Element;
    LayoutDown: (p: P) => JSX.Element;
    LayoutRadial: (p: P) => JSX.Element;
    Play: (p: P) => JSX.Element;
    Left: (p: P) => JSX.Element;
    Right: (p: P) => JSX.Element;
    TextLeft: (p: P) => JSX.Element;
    TextCenter: (p: P) => JSX.Element;
    TextRight: (p: P) => JSX.Element;
    Spark: (p: P) => JSX.Element;
    Share: (p: P) => JSX.Element;
    Camera: (p: P) => JSX.Element;
    Stop: (p: P) => JSX.Element;
    Up: (p: P) => JSX.Element;
    Page: (p: P) => JSX.Element;
    FolderPlus: (p: P) => JSX.Element;
    Panel: (p: P) => JSX.Element;
};

export declare type ImageResult = {
    file: string;
} | {
    url: string;
} | undefined;

/** 펜으로 그린 선. points는 [x0, y0, x1, y1, …], 처음 그린 크기(w, h) 안의 좌표입니다. */
declare type Ink = {
    points: number[];
    w: number;
    h: number;
    size: number;
};

declare type LinkNode = Base & {
    type: 'link';
    url: string;
};

/** 테두리 없는 글이 차지하는 크기를 실제 글꼴로 잽니다. 너비를 정해 둔 글은 높이만 잽니다. */
export declare function measurePlain(root: HTMLElement, n: CanvasNode): {
    width: number;
    height: number;
};

declare type NodeStyle = {
    /** 'invisible'이면 테두리와 바탕이 없는 글. 카드 없이 바로 쓴 글이 이 모양입니다. */
    border?: 'invisible' | 'dashed' | 'dotted';
    shape?: 'pill' | 'circle' | 'diamond' | 'note';
    textAlign?: 'center' | 'right';
    font?: FontName;
    fontSize?: number;
    /** 너비를 손으로 정한 글. 없으면 글 길이에 맞춰 상자가 늘어납니다. */
    wrap?: boolean;
};

declare type P = SVGProps<SVGSVGElement>;

declare type Point = {
    x: number;
    y: number;
};

/**
 * JSON Canvas 1.0 형식(https://jsoncanvas.org)을 그대로 따릅니다.
 * Obsidian에서 열어도 깨지지 않도록 모르는 필드도 지우지 않고 보관합니다.
 */
declare type Side = 'top' | 'right' | 'bottom' | 'left';

declare type Span = {
    at: number;
    from: number;
    to: number;
};

declare type TextNode = Base & {
    type: 'text';
    text: string;
    ink?: Ink;
};

export declare function toClipboard(doc: CanvasData, ids: ReadonlySet<string>): string;

export declare type Tool = 'select' | 'hand' | 'text' | 'pen' | 'section';

export declare function useEditorState(store: EditorStore): EditorState;

declare type Wire = {
    from: string;
    side: Side;
    to: Point;
    target?: string;
    targetSide?: Side; /** 이미 있는 선의 끝을 옮기는 중이면 그 선 */
    edge?: string;
};

export { }
