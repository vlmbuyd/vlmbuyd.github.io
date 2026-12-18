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
    [extra: string]: unknown;
};

declare type CanvasNode = TextNode | FileNode | LinkNode | GroupNode;

export declare function download(name: string, text: string, type?: string): void;

declare type Editing = {
    kind: 'node' | 'edge';
    id: string;
    fresh?: boolean;
};

export declare function Editor(props: EditorProps): JSX.Element;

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
    /** 바깥에서 편집기를 다룰 때 씁니다. */
    storeRef?: React.MutableRefObject<EditorStore | null>;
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
    constructor(doc: CanvasData);
    subscribe: (fn: () => void) => () => boolean;
    get: () => EditorState;
    set(patch: Partial<EditorState>): void;
    get doc(): CanvasData;
    get inTransaction(): boolean;
    /** 기록에 남기는 변경 */
    commit(next: CanvasData, patch?: Partial<EditorState>): void;
    begin(): void;
    /** 진행 중인 변경을 화면에만 보여 줍니다. */
    preview(next: CanvasData, patch?: Partial<EditorState>): void;
    end(): void;
    cancel(): void;
    undo(): void;
    /** 방금 한 일을 되돌리되 다시 실행할 거리로 남기지 않습니다. 비워 둔 새 카드를 치울 때 씁니다. */
    discard(): void;
    redo(): void;
    /** 바깥에서 파일이 바뀌었을 때 기록을 비우고 새로 시작합니다. */
    reset(doc: CanvasData): void;
    private flags;
    private pruneSelection;
    select(nodes?: Iterable<string>, edges?: Iterable<string>): void;
    toggleNode(id: string): void;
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
    /** 고른 카드를 감싸는 그룹을 만듭니다. 아무것도 고르지 않았으면 화면 가운데에 빈 그룹을 둡니다. */
    groupSelection(at?: Point): GroupNode;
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
};

export declare type ImageResult = {
    file: string;
} | {
    url: string;
} | undefined;

declare type LinkNode = Base & {
    type: 'link';
    url: string;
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
};

export declare function toClipboard(doc: CanvasData, ids: ReadonlySet<string>): string;

export declare type Tool = 'select' | 'hand';

export declare function useEditorState(store: EditorStore): EditorState;

declare type Wire = {
    from: string;
    side: Side;
    to: Point;
    target?: string;
    targetSide?: Side;
};

export { }
