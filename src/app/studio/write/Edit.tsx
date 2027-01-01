'use client';

/**
 * 글 하나를 쓰는 화면.
 * 입력할 때마다 이 기기(IndexedDB)에 저장하고, 발행을 눌렀을 때만 저장소로 올립니다.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { canSee, currentAI, desktop, quickUpdate } from '@/lib/desktop';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import clsx from 'clsx';
import { EditorContent, getMarkRange, useEditor, useEditorState } from '@tiptap/react';
import type { EditorView } from '@tiptap/pm/view';
import type { Slice } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';
import { CATEGORY_META } from '@/data/site';
import { CATEGORIES } from '@/lib/schema';
import { underlineImage } from '@/lib/handmark';
import { vars } from '@/lib/css';
import { alignEditPosition, readPosition, takeEditPosition, type Position } from '@/lib/editPosition';
import { useOwner } from '@/app/maps/github';
import PluckLine from '@/components/PluckLine';
import Thumbnail from '@/components/Thumbnail';
import { artFor } from '@/lib/art';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { filenameLike } from '@/lib/photoCaption';
import ReviewHero from '../../posts/[slug]/ReviewHero';
import post from '../../posts/[slug]/post.module.css';
import Outline from './editor/Outline';
import { cleanPasted } from './editor/pasted';
import { blogExtensions } from './editor/extensions';
import { isPicked } from './editor/blockSelection';
import { pasteBelow, typeInto, writeBelow } from './editor/pick';
import { isSlashOpen, PostLink, SlashCommand, SlashMenu } from './editor/slash';
import BlockHandle, { OPEN_BLOCK_MENU } from './editor/BlockHandle';
import { useDropdown } from './editor/useDropdown';
import PhotoTools from './editor/PhotoTools';
import TableBar from './editor/TableBar';
import FindBar, { type FindOpen } from './editor/FindBar';
import LinkPaste, { type Pasted } from './editor/LinkPaste';
import Counts from './editor/Counts';
import InfoSheet, { orderPatch } from './editor/InfoSheet';
import CardPreview from './editor/CardPreview';
import PublishCheck, { type Check } from './editor/PublishCheck';
import { BubbleBar, MobileBar } from './editor/Toolbars';
import { Toast } from './editor/Motion';
import RevisePanel, { type ReviseRun } from './editor/RevisePanel';
import AssistPanel from './editor/AssistPanel';
import { useQuiet } from './lib/quiet';
import { beforeQuit } from './lib/quit';
import { askAbout, closeChat, moveTalk, onEdits, useChat, useTalk, type AssistTurn } from './desktop/chat';
import { insertPiece, removePiece } from './editor/piece';
import { pickedBlocks, pickedText, putWork } from './editor/putWork';
import { blocksOf, picturesOf, wantedPictures } from './lib/blockPlan';
import { doWork } from './lib/doWork';
import { lookAtPictures } from './lib/pictures';
import type { WorkbenchResult } from './editor/Workbench';
import Settings from './editor/Settings';
import Preview, { minutesOf } from './editor/Preview';
import { useThumbDrop } from './editor/ThumbPhoto';
import ReviewFields, { useReviewPhoto } from './editor/ReviewFields';
import Sheet from './editor/Sheet';
import ShortcutHelp from './editor/ShortcutHelp';
import { SketchSheet, ThumbSheet, type SketchTarget } from './editor/Visuals';
import Choice from './editor/Choice';
import PlaceSheet from './editor/PlaceSheet';
import SavedSheet from './editor/SavedSheet';
import { baseOf, differs, isEmptyDraft, isSaved, savedDrafts } from './lib/drafts';
import { isStandalone, prefixFor, seriesOf, withSeries, type Place, type PlaceInput, type PlaceProposal } from './lib/place';
import { SKETCH_EVENT, contextAround, sketchContext, type SketchEventDetail } from './editor/sketchView';
import { MAP_EVENT, findMapBlock, type MapEventDetail } from './editor/mapView';
import { CANVAS_LANG, readConceptMap, starterMap, type ConceptMap } from '@/lib/conceptMap';
import { mapSource } from '@/lib/conceptMapDraft';
import { MapAISheet, type MapAITarget } from './editor/MapAI';
import { lockPage, openLayer, type Layer } from '@/lib/historyLayer';
import { Revision, revisionKey, startRevision, plainOf, sentencesOf, type Suggestion } from './editor/revision';
import { keyLabel, mod } from './editor/keys';
import { docToMarkdown, looksLikeMarkdown, markdownToDoc, restoreEditorDoc } from './lib/markdown';
import { checkFrontMatter, joinPost, nowISO, readMeta, reviewForPost, reviewLabel, splitPost, writeMeta, type Meta } from './lib/frontmatter';
import { joinOpen, type OpenPage } from './lib/openPages';
import { addSnapshot, deleteDraft, DRAFTS_CHANGED, getDraft, listSnapshots, newId, putDraft, type Draft, type Snapshot } from './lib/store';
import { metaPhoto } from './lib/fields';
import { draftImageIds, storeImage } from './lib/images';
import { ConflictError, fetchPost, publish, saveRepoDraft } from './lib/publish';
import { drawForPublish, needsDoodle } from './lib/publishDoodle';
import { comingOrder, seriesFor, settleSeries, type Settled } from './lib/publishSeries';
import type { PostClash } from './lib/mergePost';
import { liveAfterEdit, waitForLive } from '@/lib/waitForLive';
import { slugify } from './lib/slug';
import { loadPages } from '@/lib/pageIndex';
import { oneUrl, ownPage, ownPages } from './lib/linkInfo';
import { emptyDoc, hasGuides, templateFor } from './lib/templates';
import { DOODLES } from '@/lib/doodles';
import { knownPosts } from './desktop/useIndex';
import type { PostIndex } from './Writer';
import type { Published } from './desktop/useIndex';
import { keptPages } from './desktop/tree';
import { startersFor } from './lib/starters';
import { cachedSkill, lint, modeFor, type Finding, type Mode, type Skill } from './lib/skill';
import { revise, parseReviseReply, reviseRequestText, readSetting, API_KEY, MODEL_KEY, MODELS, ReviseError } from './lib/revise';
import { likeness } from './lib/diff';
import { PLACEHOLDER } from './lib/importNote';
import s from './write.module.css';

// 컨셉 맵 편집기(atlas)는 무거워서 지도를 열 때만 받습니다.
const MapSheet = dynamic(() => import('./editor/MapSheet'), { ssr: false });

/** 제목과 설명 칸 사이를 노션처럼 오갑니다. */
function focusField(root: HTMLElement | null, id: string, at: 'start' | 'end') {
  const el = root?.querySelector<HTMLTextAreaElement>(`#${id}`);
  if (!el) return;
  el.focus();
  const n = at === 'end' ? el.value.length : 0;
  el.setSelectionRange(n, n);
}
function oneLine(el: HTMLTextAreaElement) {
  const line = parseFloat(getComputedStyle(el).lineHeight) || 40;
  return el.scrollHeight < line * 1.6;
}
const atLastLine = (el: HTMLTextAreaElement) => el.selectionStart === el.selectionEnd && (oneLine(el) || el.selectionEnd >= el.value.length);
const atFirstLine = (el: HTMLTextAreaElement) => el.selectionStart === el.selectionEnd && (oneLine(el) || el.selectionStart === 0);

const PRICE: Record<string, [number, number]> = {
  'claude-opus-5-5': [4, 20],
  'claude-sonnet-5-5': [2, 10],
  'claude-fable-5-2': [8, 40],
};

type Usage = { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null };
function costOf(model: string, u: Usage) {
  const [i, o] = PRICE[model] ?? PRICE['claude-opus-5-5'];
  const usd = (u.input_tokens * i + (u.cache_creation_input_tokens ?? 0) * i * 1.25 + (u.cache_read_input_tokens ?? 0) * i * 0.05 + u.output_tokens * o) / 1e6;
  return usd < 0.01 ? '$0.01 미만' : `$${usd.toFixed(2)}`;
}

/** 기본 틀이 달라지는 갈래. 서평과 감상평은 분류가 같아도 틀이 다릅니다. */
const templateId = (m: Meta) => (m.category === 'review' ? reviewLabel(m.review) : m.category);

/** 저장하지 못한 까닭을 글쓴이가 할 일로 옮깁니다. */
function whyUnsaved(e: unknown) {
  const name = e instanceof Error ? e.name : '';
  if (name === 'QuotaExceededError') return `${desktop ? '이 Mac' : '이 기기'}의 저장 공간이 부족해요. 공간을 비워 주세요.`;
  if (name === 'InvalidStateError' || name === 'UnknownError') return `저장소가 닫혔어요. ${desktop ? '글을 복사해 두고 앱을' : '글을 복사해 두고 페이지를'} 다시 열어 주세요.`;
  return e instanceof Error ? e.message : String(e);
}
type SaveState = { kind: 'saved'; at: number } | { kind: 'saving' } | { kind: 'error' };
type Panel = null | 'info' | 'revise' | 'settings' | 'preview' | 'history' | 'source' | 'publish' | 'help' | 'thumb' | 'sketch' | 'place' | 'saved';
type PublishState =
  | { phase: 'idle' }
  | { phase: 'running'; step: string }
  | { phase: 'conflict'; message: string; at: string; clashes?: PostClash[] }
  | { phase: 'error'; message: string }
  | { phase: 'waiting'; url: string }
  | { phase: 'live'; url: string }
  | { phase: 'slow'; url: string };

/** 예전 판에서 남은 '발행 뒤 고침' 사본을 발행된 글과 견주려고 읽습니다. */
const publishedOf = async (path: string) => splitPost((await fetchPost(path)).text);

export default function Edit({
  initial,
  onBack,
  onOpen,
  backLabel = '← 글 목록',
  places = [],
  posts = [],
  active = true,
}: {
  initial: Draft;
  onBack: () => void;
  /** 임시 저장 목록에서 다른 글을 불러올 때 */
  onOpen?: (d: Draft) => void;
  backLabel?: string;
  places?: Place[];
  /** 글 링크에서 고를 글 목록 */
  posts?: PostIndex[];
  /** 앱에서 여러 글을 함께 열었을 때, 단축키와 채팅을 받을 글인지 */
  active?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const draft = useRef<Draft>(initial);
  const [meta, setMetaState] = useState<Meta>(() => readMeta(initial.frontMatter));
  const metaRef = useRef(meta);
  const [slug, setSlugState] = useState(initial.slug);
  // 시리즈 글 파일 이름 앞머리. '어디에 올릴까' 에서 자리를 바꾸면 함께 바뀝니다.
  const prefixRef = useRef(initial.slugPrefix);
  const autoSlug = (title: string) => (prefixRef.current && title.trim() ? prefixRef.current : '') + slugify(title);
  const [unplaced, setUnplacedState] = useState(!!initial.unplaced && !initial.path);
  const unplacedRef = useRef(unplaced);
  const slugManual = useRef(!!initial.path || (!!initial.slug && initial.slug !== autoSlug(meta.title)));
  // 잘 저장되고 있을 때는 아무것도 알리지 않고, 못 했거나 오래 걸릴 때만 다시 저장될 때까지 알립니다.
  const [trouble, setTrouble] = useState('');
  const retry = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [save, setSave] = useState<SaveState>({ kind: 'saved', at: initial.updatedAt });
  const [panel, showPanel] = useState<Panel>(null);
  const panelRef = useRef<Panel>(null);
  /** 쓰기와 미리보기를 오갈 때 이어서 볼 자리 */
  const place = useRef<Position>(undefined);
  const previewBox = useRef<HTMLDivElement>(null);
  const setPanel = useCallback((next: Panel | ((now: Panel) => Panel)) => {
    const now = panelRef.current;
    const to = typeof next === 'function' ? next(now) : next;
    if ((now === 'preview') !== (to === 'preview')) {
      const root = now === 'preview' ? previewBox.current : editorRef.current?.view.dom;
      // 목록 카드를 보고 있으면 본문이 없으므로, 글 화면에서 마지막으로 읽던 자리를 그대로 씁니다.
      if (root?.isConnected && root.childElementCount) place.current = readPosition(root);
    }
    panelRef.current = to;
    showPanel(to);
  }, []);
  const [skill, setSkill] = useState<Skill | null>(null);
  const [mode, setMode] = useState<Mode>(() => modeFor(meta.category));
  const [ask, setAsk] = useState('');
  const [run, setRun] = useState<ReviseRun>({ phase: 'idle' });
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [find, setFind] = useState<FindOpen | null>(null);
  const [pasted, setPasted] = useState<Pasted | null>(null);
  const closePasted = useCallback(() => setPasted(null), []);
  const askLook = useCallback((from: number, to: number, url: string, link: 'new' | 'old') => setPasted({ from, to, url, link }), []);
  const [toast, setToast] = useState('');
  const [twoTabs, setTwoTabs] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSnap = useRef(Date.now());
  const [tagInput, setTagInput] = useState('');
  const owner = useOwner();

  useEffect(() => {
    cachedSkill().then((k) => k && setSkill(k));
    void loadPages();
  }, []);

  // 앱은 방금 발행한 글까지 든 새 목록을 쓰고, 웹은 빌드할 때의 목록을 씁니다.
  const postsRef = useRef(posts);
  postsRef.current = posts;
  const allPosts = useCallback(() => ((desktop && knownPosts()) || postsRef.current).filter((p) => p.path !== draft.current.path), []);

  const isFirst = () => !draft.current.path && !draft.current.publishedAt;
  /** 시리즈와 회차를 견줄 글. 이 글이 시작된 저장소 초안은 뺍니다. */
  const seriesPosts = () => allPosts().filter((p) => p.path !== draft.current.repoDraft);

  // 새로 그린 낙서는 발행 전이라 블로그의 모음에 아직 없습니다. 이 화면에서만 먼저 보이게 합니다.
  const doodle = draft.current.doodle;
  if (doodle) DOODLES[doodle.name] ??= doodle.entry.strokes;

  // 채울 칸으로 옮겨 갔다가, 끝나면 오던 창으로 돌아갑니다.
  const returnTo = useRef<Panel>(null);
  const goPanel = (to: Panel, back: Panel = null) => {
    returnTo.current = back;
    setPanel(to);
  };
  const leavePanel = () => {
    setPanel(returnTo.current);
    returnTo.current = null;
  };

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? '' : t)), 2600);
  };

  /* ── 저장 ── */

  const editorRef = useRef<ReturnType<typeof useEditor>>(null);
  // 마지막 본문. 다른 곳으로 나갈 때는 편집기가 먼저 닫혀서, 닫힌 뒤에도 이것으로 저장합니다.
  const latestDoc = useRef<{ toJSON(): unknown } | null>(null);
  // 임시 저장에서 지운 글은 나갈 때 다시 저장하지 않습니다.
  const removed = useRef(false);
  // 발행된 글과 견줄 기준. 열어 보기만 한 글은 '고친 내용' 이 되지 않습니다.
  const baseRef = useRef(initial.published ? baseOf(initial.published) : null);
  const flush = useCallback(async (label?: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (removed.current) return;
    const ed = editorRef.current;
    const live = ed && !ed.isDestroyed ? ed.state.doc : latestDoc.current;
    if (!live) return;
    const doc = live.toJSON() as NonNullable<Draft['doc']>;
    const body = docToMarkdown(doc);
    const m = metaRef.current;
    const frontMatter = writeMeta(m, draft.current.frontMatter);
    const changed = body !== draft.current.body || frontMatter !== draft.current.frontMatter;
    const next: Draft = {
      ...draft.current,
      frontMatter,
      body,
      doc,
      title: m.title,
      slug: slugRef.current,
      slugPrefix: prefixRef.current,
      unplaced: unplacedRef.current || undefined,
      updatedAt: changed ? Date.now() : draft.current.updatedAt,
      dirty: draft.current.path ? (baseRef.current ? differs(baseRef.current, body, frontMatter) : draft.current.dirty || (changed && !!draft.current.publishedAt)) : undefined,
    };
    draft.current = next;
    setSave({ kind: 'saving' });
    clearTimeout(retry.current);
    const slow = setTimeout(() => setTrouble('아직 저장하지 못했어요. 저장이 평소보다 오래 걸리고 있어요.'), 6000);
    try {
      await putDraft(next);
      if (label || (changed && Date.now() - lastSnap.current > 5 * 60_000)) {
        lastSnap.current = Date.now();
        await addSnapshot({ draftId: next.id, at: Date.now(), label, frontMatter, body });
      }
      setSave({ kind: 'saved', at: Date.now() });
      setTrouble('');
    } catch (e) {
      setSave({ kind: 'error' });
      setTrouble(`저장하지 못했어요. ${whyUnsaved(e)}`);
      if (editorRef.current && !editorRef.current.isDestroyed) retry.current = setTimeout(() => void flush(), 5000);
      return false;
    } finally {
      clearTimeout(slow);
    }
    return true;
  }, []);
  const slugRef = useRef(slug);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setSave({ kind: 'saving' });
    timer.current = setTimeout(() => flush(), 600);
  }, [flush]);

  const setMeta = (patch: Partial<Meta>) => {
    const next = { ...metaRef.current, ...patch };
    metaRef.current = next;
    setMetaState(next);
    if (patch.title !== undefined && !slugManual.current) {
      slugRef.current = autoSlug(next.title);
      setSlugState(slugRef.current);
    }
    if (patch.category) setMode(modeFor(patch.category));
    if (patch.category || patch.review) layTemplate();
    schedule();
  };

  /** 아직 아무것도 쓰지 않은 새 글이면 고른 종류의 기본 틀로 바꿉니다. 한 글자라도 썼으면 건드리지 않습니다. */
  const laidFor = useRef(initial.unplaced ? '' : templateId(meta));
  const layTemplate = () => {
    const ed = editorRef.current;
    const id = templateId(metaRef.current);
    if (!ed || draft.current.path || draft.current.repoDraft || id === laidFor.current) return;
    const doc = ed.getJSON();
    if (docToMarkdown(doc) || (laidFor.current && !hasGuides(doc.content))) return;
    laidFor.current = id;
    ed.commands.setContent(templateFor(metaRef.current));
  };

  /* ── 어디에 올릴까 ── */

  const setUnplaced = (v: boolean) => {
    unplacedRef.current = v;
    setUnplacedState(v);
  };
  const here = seriesOf(meta.extra);
  const currentPlace = unplaced ? undefined : here.series ? places.find((p) => p.series === here.series) : places.find((p) => p.kind === 'category' && p.category === meta.category);

  /** 자리를 정합니다. 시리즈면 분류, 회차, 파일 이름 앞머리, 시리즈의 낙서까지 맞추고, 분류면 시리즈 줄을 지웁니다. */
  const placeAt = (p: Place, order = p.seriesOrder, extraPatch: Partial<Meta> = {}) => {
    const m = metaRef.current;
    const was = places.find((x) => x.kind === 'series' && x.series === seriesOf(m.extra).series);
    // 앞 시리즈에서 따라온 낙서와 색은 자리를 옮기면 같이 내려놓습니다. 내가 고른 낙서는 그대로 둡니다.
    const fromOld = (k: 'motif' | 'color') => (was && m[k] === was[k] ? undefined : m[k]);
    prefixRef.current = p.kind === 'series' ? prefixFor(p, order) : undefined;
    setUnplaced(false);
    setMeta({
      category: p.category,
      extra: withSeries(m.extra, p.series, p.kind === 'series' ? order : undefined),
      motif: p.kind === 'series' ? (p.motif ?? fromOld('motif')) : fromOld('motif'),
      color: p.kind === 'series' ? (p.color ?? fromOld('color')) : fromOld('color'),
      ...extraPatch,
    });
    if (!slugManual.current) {
      slugRef.current = autoSlug(metaRef.current.title);
      setSlugState(slugRef.current);
    }
  };

  const [placeInput, setPlaceInput] = useState<Omit<PlaceInput, 'places' | 'ask'> | null>(null);
  const openPlace = () => {
    const m = metaRef.current;
    const body = editorRef.current ? docToMarkdown(editorRef.current.getJSON()) : draft.current.body;
    setPlaceInput({ title: m.title, description: m.description, tags: m.tags, body, skill, keep: draft.current.keep });
    setPanel('place');
  };

  /** AI 가 고른 자리와 다듬은 글을 넣습니다. 넣기 전 판은 지난 판에 남깁니다. */
  const applyProposal = async (p: PlaceProposal) => {
    const ed = editorRef.current;
    if (!ed) return;
    await flush('자리 찾기 전');
    placeAt(p.place, p.seriesOrder, { title: p.title, description: p.description, tags: p.tags });
    if (!slugManual.current) {
      slugRef.current = autoSlug(p.title);
      setSlugState(slugRef.current);
    }
    ed.commands.setContent(markdownToDoc(p.body));
    await flush();
    setPanel(null);
    flash(`${p.place.label}에 놓고 다듬은 글을 넣었어요. 앞 판은 지난 판에 있어요.`);
  };

  /* ── 그림 (썸네일, 본문 그림) ── */

  const [sketch, setSketch] = useState<{ target: SketchTarget; at: number; replace?: { from: number; to: number } } | null>(null);
  const openSketch = () => {
    const ed = editorRef.current;
    if (!ed) return;
    const { context, at } = sketchContext(ed);
    setSketch({ target: { context }, at });
    setPanel('sketch');
  };
  const openSketchRef = useRef(openSketch);
  openSketchRef.current = openSketch;
  useEffect(() => {
    const onRedraw = (e: Event) => {
      const ed = editorRef.current;
      const { pos, source, editor: from } = (e as CustomEvent<SketchEventDetail>).detail;
      if (!ed || from !== ed) return;
      const node = ed.state.doc.nodeAt(pos);
      if (!node) return;
      setSketch({ target: { context: contextAround(ed, pos), source }, at: pos, replace: { from: pos, to: pos + node.nodeSize } });
      setPanel('sketch');
    };
    window.addEventListener(SKETCH_EVENT, onRedraw);
    return () => window.removeEventListener(SKETCH_EVENT, onRedraw);
  }, []);
  const insertSketch = (spec: object) => {
    const ed = editorRef.current;
    if (!ed || !sketch) return;
    const node = { type: 'codeBlock', attrs: { language: 'sketch' }, content: [{ type: 'text', text: JSON.stringify(spec, null, 2) }] };
    const chain = ed.chain().focus();
    if (sketch.replace) chain.insertContentAt(sketch.replace, node);
    else chain.insertContentAt(Math.min(sketch.at, ed.state.doc.content.size), node);
    chain.run();
    setPanel(null);
    setSketch(null);
    flash(sketch.replace ? '그림을 바꿨어요' : '그림을 넣었어요. 그림을 누르면 설계도를 고칠 수 있어요');
  };

  /* ── 컨셉 맵 ── */

  // 열려 있는 지도 블록. pos 는 연 순간의 자리이고, source 는 마지막으로 글에 담은 내용입니다.
  const [mapEdit, setMapEdit] = useState<{ pos: number; source: string; context: string } | null>(null);
  const mapRef = useRef<{ layer: Layer; unlock: () => void } | null>(null);
  // 지도를 담을 블록. 창이 닫히며 마지막 손질을 담을 때도 쓰도록 닫은 뒤에도 남겨 둡니다.
  const mapTarget = useRef<{ pos: number; source: string } | null>(null);
  /** 지도 블록을 전체 화면 편집기로 엽니다. 기록 한 칸을 더해 뒤로 가기가 글쓰기 화면으로 돌아오게 합니다. */
  const openMap = useCallback((pos: number) => {
    const ed = editorRef.current;
    const found = ed && findMapBlock(ed.state.doc, pos);
    if (!ed || !found || mapRef.current) return;
    ed.commands.blur();
    const layer = openLayer('concept-map-edit', () => closeMapRef.current(true));
    mapRef.current = { layer, unlock: lockPage('concept-map-locked') };
    mapTarget.current = { pos: found.pos, source: found.node.textContent };
    setMapEdit({ pos: found.pos, source: found.node.textContent, context: contextAround(ed, found.pos) });
  }, []);
  const closeMap = (fromHistory = false) => {
    const cur = mapRef.current;
    if (!cur) return;
    mapRef.current = null;
    if (!fromHistory) cur.layer.close();
    cur.unlock();
    setMapEdit(null);
  };
  const closeMapRef = useRef(closeMap);
  closeMapRef.current = closeMap;
  /** 편집기에서 고친 지도를 글의 블록에 담습니다. 그 사이 자리가 밀렸으면 마지막 내용으로 블록을 다시 찾습니다. */
  const writeMap = (text: string) => {
    const ed = editorRef.current;
    const cur = mapTarget.current;
    if (!ed || ed.isDestroyed || !cur) return;
    const found = findMapBlock(ed.state.doc, cur.pos, cur.source);
    if (!found) return flash('지도 블록을 찾지 못해 고친 내용을 담지 못했어요.');
    const { pos, node } = found;
    ed.view.dispatch(ed.state.tr.replaceWith(pos + 1, pos + node.nodeSize - 1, ed.schema.text(text)));
    cur.pos = pos;
    cur.source = text;
  };
  /** 슬래시 메뉴의 '컨셉 맵': 커서 자리에 새 지도를 넣고 바로 크게 엽니다. */
  const insertMap = () => {
    const ed = editorRef.current;
    if (!ed) return;
    const text = starterMap(newId());
    ed.chain().focus().insertContent({ type: 'codeBlock', attrs: { language: CANVAS_LANG }, content: [{ type: 'text', text }] }).run();
    const found = findMapBlock(ed.state.doc, -1, text);
    if (found) openMap(found.pos);
  };
  const insertMapRef = useRef(insertMap);
  insertMapRef.current = insertMap;

  // AI 컨셉 맵: 커서(고른 부분) 자리에 새로 만들거나, 지도 블록을 고칩니다. 창은 MapAI.tsx, 지침과 배치는 src/lib/conceptMapDraft.ts.
  const [mapAI, setMapAI] = useState<{ target: MapAITarget; at: number; replace?: { pos: number; source: string } } | null>(null);
  const openMapAI = () => {
    const ed = editorRef.current;
    if (!ed) return;
    const { selection, doc } = ed.state;
    const { at } = sketchContext(ed);
    const picked = selection.empty ? '' : doc.textBetween(selection.from, selection.to, '\n').trim();
    setMapAI({ target: { context: contextAround(ed, selection.to), picked }, at });
  };
  const mapAIOpen = useRef(false);
  mapAIOpen.current = !!mapAI;
  const openMapAIRef = useRef(openMapAI);
  openMapAIRef.current = openMapAI;
  const insertAIMap = (map: ConceptMap) => {
    const ed = editorRef.current;
    const job = mapAI;
    if (!ed || !job) return;
    const text = mapSource(map);
    if (job.replace) {
      const found = findMapBlock(ed.state.doc, job.replace.pos, job.replace.source);
      if (!found) return flash('지도 블록을 찾지 못해 바꾸지 못했어요.');
      ed.view.dispatch(ed.state.tr.replaceWith(found.pos + 1, found.pos + found.node.nodeSize - 1, ed.schema.text(text)));
    } else {
      const node = { type: 'codeBlock', attrs: { language: CANVAS_LANG }, content: [{ type: 'text', text }] };
      ed.chain().focus().insertContentAt(Math.min(job.at, ed.state.doc.content.size), node).run();
    }
    setMapAI(null);
    flash(job.replace ? '지도를 바꿨어요' : '지도를 넣었어요. 지도를 누르면 크게 열어 고칠 수 있어요');
  };

  useEffect(() => {
    const onOpen = (e: Event) => {
      const { pos, ai, editor: from } = (e as CustomEvent<MapEventDetail>).detail;
      const ed = editorRef.current;
      if (from !== ed) return;
      if (!ai) return openMap(pos);
      const found = ed && findMapBlock(ed.state.doc, pos);
      if (!ed || !found) return;
      const source = found.node.textContent;
      const read = readConceptMap(source);
      setMapAI({ target: { context: contextAround(ed, found.pos), current: read.ok ? read.map : undefined }, at: found.pos, replace: { pos: found.pos, source } });
    };
    window.addEventListener(MAP_EVENT, onOpen);
    return () => {
      window.removeEventListener(MAP_EVENT, onOpen);
      // 글쓰기 화면을 떠나면 창의 기록 처리만 거둡니다.
      mapRef.current?.layer.dispose();
      mapRef.current?.unlock();
      mapRef.current = null;
    };
  }, [openMap]);

  /* ── 사진 ── */

  const insertImages = useCallback(async (files: File[], at?: number) => {
    const ed = editorRef.current;
    if (!ed) return;
    const photos = [];
    for (const file of files.filter((f) => f.type.startsWith('image/'))) {
      try {
        const { src } = await storeImage(file, draft.current.id);
        const stem = file.name.replace(/\.[^.]+$/, '');
        const alt = filenameLike(stem) ? '' : stem;
        photos.push({ type: 'paragraph', content: [{ type: 'image', attrs: { src, alt } }] });
      } catch {
        flash('사진을 넣지 못했어요. 다른 형식으로 다시 해 보세요.');
      }
    }
    if (!photos.length || ed.isDestroyed) return;
    // 한 자리에 한 장씩 넣으면 마지막 사진이 맨 앞에 오므로, 고른 순서대로 한 번에 넣습니다.
    if (at != null) ed.chain().focus().insertContentAt(Math.min(at, ed.state.doc.content.size), photos).run();
    else ed.chain().focus().insertContent(photos).run();
  }, []);

  /* ── 편집기 ── */

  const [initialDoc] = useState(() => initial.doc ? restoreEditorDoc(initial.doc) : markdownToDoc(initial.body));
  const editor = useEditor(
    {
      immediatelyRender: false,
      extensions: [...blogExtensions(), SlashCommand.configure({ onImage: () => fileInput.current?.click(), onSketch: () => openSketchRef.current(), onMap: () => insertMapRef.current(), onMapAI: () => openMapAIRef.current(), onHelp: () => setPanel('help') }), PostLink.configure({ pages: () => ownPages(allPosts()), onPlaced: ({ from, to, href }) => askLook(from, to, href, 'new') }), Revision],
      content: initialDoc,
      editorProps: {
        attributes: { class: clsx('prose', s.editor), role: 'textbox', 'aria-label': '본문', 'aria-multiline': 'true', 'aria-describedby': 'editor-body-hint', spellcheck: 'false', autocapitalize: 'off' },
        // 한글 입력기의 확정 키는 브라우저에 맡기고 편집기 단축키로 다시 처리하지 않습니다.
        handleDOMEvents: {
          keydown: (view, event) => {
            const typing = event.keyCode === 229 || (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey);
            const into = typing && !event.isComposing ? typeInto(view.state) : null;
            if (into) view.dispatch(into);
            return event.isComposing || event.keyCode === 229;
          },
        },
        transformPastedHTML: cleanPasted,
        handlePaste: (view: EditorView, event: ClipboardEvent, slice: Slice) => {
          // 블록을 고른 채 붙여 넣으면 고른 블록을 지우지 않고 그 아래에 놓습니다.
          if (isPicked(view.state)) {
            const copied = /data-pm-slice/.test(event.clipboardData?.getData('text/html') ?? '');
            const placed = copied ? pasteBelow(view.state, slice) : null;
            const tr = placed ?? writeBelow(view.state);
            if (tr) view.dispatch(tr.scrollIntoView());
            if (placed) return true;
          }
          const files = Array.from(event.clipboardData?.files ?? []).filter((f) => f.type.startsWith('image/'));
          if (files.length) {
            insertImages(files);
            return true;
          }
          if (view.state.selection.$from.parent.type.spec.code) return false;
          const text = event.clipboardData?.getData('text/plain') ?? '';
          const url = oneUrl(text);
          if (url && editorRef.current) {
            const { selection } = view.state;
            // 고른 글자가 있으면 그 글자에 링크를 겁니다. 없으면 주소를 넣고 어떻게 보일지 고르게 합니다.
            if (!selection.empty && selection instanceof TextSelection && selection.$from.sameParent(selection.$to)) {
              editorRef.current.chain().focus().setLink({ href: url }).run();
              return true;
            }
            const { from } = selection;
            const link = view.state.schema.marks.link.create({ href: url });
            view.dispatch(view.state.tr.replaceSelectionWith(view.state.schema.text(url, [link]), false).removeStoredMark(link.type).scrollIntoView());
            const { to } = view.state.selection;
            setPasted({ from: Math.max(from, to - url.length), to, url });
            return true;
          }
          const html = event.clipboardData?.getData('text/html') ?? '';
          const rich = /<(h[1-6]|ul|ol|table|pre|blockquote|strong|b|em)\b/i.test(html);
          if (text && looksLikeMarkdown(text) && !rich) {
            const doc = markdownToDoc(text);
            editorRef.current?.chain().focus().insertContent(doc.content ?? []).run();
            return true;
          }
          return false;
        },
        handleKeyDown: (view: EditorView, event: KeyboardEvent) => {
          // 본문의 Enter 는 편집기가 늘 먼저 받아서, 발행 단축키는 여기서 넘깁니다.
          if (event.key === 'Enter' && event.shiftKey && mod(event) && !view.composing && !event.isComposing) {
            void publishRef.current();
            return true;
          }
          // 노션처럼 본문 첫 줄에서 위로 가거나, 비어 있는 첫 블록에서 지우면 설명 칸으로 올라갑니다.
          const sel = view.state.selection;
          if (!sel.empty || view.composing || event.isComposing || event.keyCode === 229 || isSlashOpen() || event.metaKey || event.ctrlKey || event.altKey || sel.$from.index(0) !== 0) return false;
          if (event.key === 'ArrowUp' && !event.shiftKey && view.endOfTextblock('up')) {
            event.preventDefault();
            focusField(root.current, 'desc-input', 'end');
            return true;
          }
          const first = view.state.doc.firstChild;
          if (event.key === 'Backspace' && sel.$from.depth === 1 && sel.$from.parentOffset === 0 && first && first.isTextblock && first.content.size === 0) {
            event.preventDefault();
            if (view.state.doc.childCount > 1) view.dispatch(view.state.tr.delete(0, first.nodeSize));
            focusField(root.current, 'desc-input', 'end');
            return true;
          }
          return false;
        },
        handleClick: (view: EditorView, pos: number, event: MouseEvent) => {
          // 글 속의 내 페이지 링크를 누르면 카드로 바꿀 수 있는 메뉴를 엽니다.
          if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || !view.state.selection.empty) return false;
          const href = (event.target as HTMLElement).closest?.('a[href]')?.getAttribute('href');
          const range = href && getMarkRange(view.state.doc.resolve(pos), view.state.schema.marks.link);
          if (range && ownPage(href, ownPages(allPosts()))) askLook(range.from, range.to, href, 'old');
          return false;
        },
        handleDrop: (view: EditorView, event: DragEvent, _slice: Slice, moved: boolean) => {
          if (moved) return false;
          const files = Array.from(event.dataTransfer?.files ?? []).filter((f) => f.type.startsWith('image/'));
          if (!files.length) return false;
          event.preventDefault();
          const hit = view.posAtCoords({ left: event.clientX, top: event.clientY });
          let at: number | undefined;
          if (hit) {
            const $p = view.state.doc.resolve(hit.pos);
            at = $p.depth >= 1 ? $p.after(1) : hit.pos;
          }
          insertImages(files, at);
          return true;
        },
      },
      onCreate: ({ editor: e }) => {
        latestDoc.current = e.state.doc;
      },
      onUpdate: ({ editor: e }) => {
        latestDoc.current = e.state.doc;
        schedule();
      },
      onTransaction: ({ transaction }) => {
        // 받은 제안과 둔 제안을 기억해, 다음 퇴고에서 내 손을 탄 문장을 지킵니다.
        const took = transaction.getMeta('revision:accept') as Suggestion | undefined;
        if (took) {
          draft.current.ai = [...(draft.current.ai ?? []), ...sentencesOf(took.replacement)].slice(-200);
          schedule();
        }
        const back = transaction.getMeta('revision:back') as Suggestion | undefined;
        if (back) {
          const out = sentencesOf(back.replacement);
          draft.current.ai = (draft.current.ai ?? []).filter((x) => !out.includes(x));
          schedule();
        }
        const meta = transaction.getMeta(revisionKey) as { status?: { id: string; status: string } } | undefined;
        if (meta?.status?.status === 'rejected') {
          const r = revisionKey.getState(transaction.before ? editorRef.current!.state : editorRef.current!.state);
          const x = r?.items.find((i) => i.id === meta.status!.id);
          if (x) {
            draft.current.keep = [...new Set([...(draft.current.keep ?? []), plainOf(x.original)])].slice(-200);
            schedule();
          }
        }
      },
    },
    [],
  );
  editorRef.current = editor;

  const reading = useRef<ReturnType<typeof takeEditPosition>>(undefined);
  useLayoutEffect(() => {
    if (!editor || editor.isDestroyed) return;
    reading.current ??= takeEditPosition(initial.path);
    if (reading.current) return alignEditPosition(editor.view.dom, reading.current);
  }, [editor, initial.path]);
  // 미리보기를 닫으면 거기서 읽던 자리로 돌아옵니다.
  const previewing = panel === 'preview';
  useLayoutEffect(() => {
    if (!previewing && place.current && editor && !editor.isDestroyed) return alignEditPosition(editor.view.dom, place.current);
  }, [editor, previewing]);

  /* ── 페이지를 떠날 때와 다른 탭 ── */

  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && flush();
    const leave = () => { void flush(); };
    const stop = desktop ? beforeQuit(async () => (await flush()) !== false) : undefined;
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
    let ch: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      ch = new BroadcastChannel('blog-writer');
      const me = newId();
      ch.onmessage = (e) => {
        const d = e.data as { type: string; id: string; from: string };
        if (d.id !== initial.id || d.from === me) return;
        if (d.type === 'open') ch?.postMessage({ type: 'here', id: initial.id, from: me });
        if (d.type === 'open' || d.type === 'here') setTwoTabs(true);
      };
      ch.postMessage({ type: 'open', id: initial.id, from: me });
    }
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', leave);
      stop?.();
      ch?.close();
      // 나갈 때 마지막까지 저장하고, 아무것도 쓰지 않은 빈 글은 목록에 남기지 않습니다.
      // 빈 새 글과 고친 것 없는 발행 글은 임시 저장에 남기지 않습니다.
      const saving = flush().then(async () => {
        if (removed.current || isSaved(draft.current)) return;
        if (desktop && (await keptPages()).has(draft.current.id)) return;
        await deleteDraft(draft.current.id);
      });
      unlist.current?.(saving);
    };
  }, [flush, initial.id]);

  // 앱의 사이드바에서 지금 쓰는 글을 지우면, 나가면서 다시 저장하지 않습니다.
  useEffect(() => {
    const gone = (e: Event) => {
      const { id, removed: out } = (e as CustomEvent<{ id: string; removed: boolean }>).detail;
      if (out && id === draft.current.id) removed.current = true;
    };
    window.addEventListener(DRAFTS_CHANGED, gone);
    return () => window.removeEventListener(DRAFTS_CHANGED, gone);
  }, []);

  /* ── 임시 저장 ── */

  const [saved, setSaved] = useState<Draft[] | null>(null);
  const loadSaved = useCallback(() => savedDrafts(initial.id, publishedOf).then(setSaved), [initial.id]);
  const savedCount = saved?.length ?? 0;
  useEffect(() => {
    if (desktop) return;
    savedDrafts(initial.id, publishedOf).then((list) => {
      setSaved(list);
      // 빈 페이지를 열었는데 쓰던 글이 남아 있으면, 어디서 이어 쓰는지 한 번 알려 줍니다.
      if (!desktop && list.length && isEmptyDraft(initial)) flash(`임시 저장된 글이 ${list.length}개 있어요. 위의 임시 저장에서 이어 쓸 수 있어요.`);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.id]);
  const openSaved = () => {
    loadSaved();
    setPanel('saved');
  };

  /* ── 퇴고 ── */

  const target = useCallback(() => {
    const ed = editorRef.current;
    if (!ed) return null;
    const { state } = ed;
    const doc = state.doc;
    const { from, to } = state.selection;
    const top = (pos: number) => doc.resolve(Math.min(pos, doc.content.size)).index(0);
    let a = top(from);
    let b = top(Math.max(from, to - (state.selection.empty ? 0 : 1)));
    // 빈 줄에 커서가 있으면 바로 위 문단을 봅니다.
    if (a === b && doc.child(a).textContent.trim() === '' && a > 0) a = b = a - 1;
    let start = 0;
    for (let i = 0; i < a; i++) start += doc.child(i).nodeSize;
    let end = start;
    for (let i = a; i <= b; i++) end += doc.child(i).nodeSize;
    const md = (i: number, j: number) => docToMarkdown({ type: 'doc', content: Array.from({ length: Math.max(0, j - i) }, (_, k) => doc.child(i + k).toJSON()) }).trim();
    return {
      from: start,
      to: end,
      md: md(a, b + 1),
      before: md(Math.max(0, a - 2), a),
      after: md(b + 1, Math.min(doc.childCount, b + 2)),
    };
  }, []);

  /** 내가 지키기로 한 문장과, Claude 가 고친 문장을 내가 다시 손본 것들 */
  const keepList = (text: string) => {
    const keep = new Set(draft.current.keep ?? []);
    const ai = draft.current.ai ?? [];
    for (const sen of sentencesOf(text)) {
      if (ai.includes(sen)) continue;
      if (ai.some((x) => likeness(x, sen) >= 0.55)) keep.add(sen);
    }
    return [...keep].filter((k) => plainOf(text).includes(k) || text.includes(k));
  };

  const startRevise = useCallback(async () => {
    setPanel('revise');
    const ed = editorRef.current;
    if (!ed) return;
    const k = skill ?? (await cachedSkill());
    if (!k) return setRun({ phase: 'error', message: '라이팅 스킬을 먼저 불러와 주세요.', settings: true });
    const t = target();
    if (!t || !t.md) return setRun({ phase: 'error', message: '퇴고할 글이 없어요. 문단에 커서를 두거나 글을 골라 주세요.' });
    if (t.md.length > 6000) return setRun({ phase: 'error', message: '한 번에 보내기에는 너무 길어요. 몇 문단만 골라 주세요.' });
    setRun({ phase: 'linting' });
    const found = await lint(k, t.md);
    if (!desktop && !readSetting(API_KEY)) {
      // 키가 없으면 작업대: 요청문을 보여 주고, 붙여 넣은 답을 API 와 같은 검사로 받습니다.
      const input = { skill: k, mode, target: t.md, before: t.before, after: t.after, keep: keepList(t.md), findings: found, ask: ask.trim() || undefined };
      const apply = (reply: string): WorkbenchResult => {
        try {
          const r = parseReviseReply(reply, input);
          const items: Suggestion[] = r.edits.map((e) => ({ id: newId(), ...e, status: 'pending' }));
          const view = editorRef.current?.view;
          if (!view) return { ok: false, message: '편집기를 찾지 못했어요. 다시 열어 주세요.' };
          startRevision(view, t.from, t.to, items);
          const dropped = r.dropped ? ` 원문에 없거나 지키기로 한 문장을 건드린 ${r.dropped}개는 뺐어요.` : '';
          const note = r.note ? ` 메모: ${r.note}` : '';
          return { ok: true, message: (items.length ? `제안 ${items.length}개를 본문에 표시했어요. 아래에서 받거나 그대로 두세요.` : '고칠 곳이 없다는 답이에요.') + dropped + note };
        } catch (e) {
          return { ok: false, message: e instanceof Error ? e.message : String(e) };
        }
      };
      return setRun({ phase: 'manual', request: reviseRequestText(input), apply });
    }
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setRun({ phase: 'asking', started: Date.now() });
    try {
      const r = await revise({ skill: k, mode, target: t.md, before: t.before, after: t.after, keep: keepList(t.md), findings: found, ask: ask.trim() || undefined, signal: ctl.signal });
      const items: Suggestion[] = r.edits.map((e) => ({ id: newId(), ...e, status: 'pending' }));
      startRevision(ed.view, t.from, t.to, items);
      const model = MODELS.find((m) => m.id === r.model)?.label.replace(/ \(.*/, '') ?? r.model;
      setRun({ phase: 'done', note: r.note, empty: items.length === 0, cost: r.usage ? costOf(r.model, r.usage as Usage) : undefined, model });
    } catch (e) {
      if (e instanceof ReviseError) setRun({ phase: 'error', message: e.message, settings: /키|모델/.test(e.message) });
      else setRun({ phase: 'error', message: e instanceof Error ? e.message : String(e) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skill, mode, ask, target]);

  const lintAll = async () => {
    const k = skill ?? (await cachedSkill());
    const ed = editorRef.current;
    if (!k || !ed) return;
    setFindings(await lint(k, docToMarkdown(ed.getJSON())));
  };

  const goToFinding = (f: Finding) => {
    const ed = editorRef.current;
    if (!ed) return;
    let hit = -1;
    ed.state.doc.descendants((n, pos) => {
      if (hit >= 0 || !n.isText) return hit < 0;
      const i = (n.text ?? '').indexOf(f.match);
      if (i >= 0) hit = pos + i;
      return false;
    });
    if (hit < 0) return flash('본문에서 그 표현을 찾지 못했어요');
    ed.chain().focus().setTextSelection({ from: hit, to: hit + f.match.length }).scrollIntoView().run();
  };

  const keepSelection = () => {
    const ed = editorRef.current;
    if (!ed) return;
    const { from, to } = ed.state.selection;
    const text = ed.state.doc.textBetween(from, to, ' ').trim();
    if (!text) return;
    draft.current.keep = [...new Set([...(draft.current.keep ?? []), text])];
    schedule();
    flash('이 부분은 퇴고할 때 그대로 둘게요');
  };

  /* ── 발행 ── */

  const [pub, setPub] = useState<PublishState>({ phase: 'idle' });
  /** 이번 발행에서 일러스트를 새로 그렸는지. 발행 창에 알리고 바꿀 길을 함께 둡니다. */
  const [drewNow, setDrewNow] = useState(false);
  /** 이번 발행에서 저절로 맞춘 시리즈와 회차 */
  const [settled, setSettled] = useState<Settled>();
  const liveAbort = useRef<AbortController | null>(null);
  const checks = useMemo(() => {
    const list: Check[] = [];
    const isNew = !draft.current.path;
    const { category } = meta;
    const review = category === 'review';
    const to = (id: string) => () => {
      setPanel(null);
      setTimeout(() => (id === 'body' ? editorRef.current?.commands.focus('start') : focusField(root.current, id, 'end')), 80);
    };
    const body = panel === 'publish' && editorRef.current ? docToMarkdown(editorRef.current.getJSON()) : null;
    if (owner.status !== 'owner') list.push({ id: 'github', label: 'GitHub 연결', tip: desktop ? '설정에서 토큰을 연결하면 발행할 수 있어요.' : '작업실에서 GitHub 를 연결해야 발행할 수 있어요.', ok: false, need: true, fix: desktop ? { label: '연결하기', run: () => setPanel('settings') } : undefined });
    if (isNew) list.push({ id: 'place', label: '올릴 자리', tip: unplaced ? '블로그의 어느 목록에 놓을지 정해 주세요.' : `${currentPlace?.label ?? here.series ?? CATEGORY_META[category].label}에 올라가요.`, ok: !unplaced, need: true, fix: { label: unplaced ? '정하기' : '바꾸기', run: openPlace } });
    if (!unplaced && (here.series || !review)) {
      const next = settleSeries(meta, seriesPosts(), places, isNew);
      const label = currentPlace?.label ?? here.series;
      const tip = next?.joins
        ? `그대로 두면 올릴 때 ${next.place.label} ${next.order}번째 글로 함께 넣어요.`
        : next
          ? here.seriesOrder ? `${here.seriesOrder}번째에는 이미 다른 글이 있어요. 올릴 때 ${label} ${next.order}번째로 맞춰요.` : `올릴 때 ${label} ${next.order}번째로 맞춰요.`
          : here.series ? `${label}${here.seriesOrder ? ` ${here.seriesOrder}번째` : ''} 글이에요.` : isStandalone(meta.extra) ? '시리즈에 넣지 않기로 한 글이에요.' : '이어지는 글이면 시리즈에 넣을 수 있어요.';
      list.push({ id: 'series', label: '시리즈', tip, ok: true, fix: { label: next || here.series ? '바꾸기' : '넣기', run: isNew ? () => (openPlace(), (returnTo.current = 'publish')) : () => goPanel('info', 'publish') } });
    }
    list.push({ id: 'title', label: '제목', tip: !meta.title.trim() ? '글 제목을 써 주세요. 제목으로 글 주소도 만들어요.' : slug ? meta.title : '제목에서 주소를 만들지 못했어요. 글자나 숫자를 넣어 주세요.', ok: !!meta.title.trim() && !!slug, need: true, fix: { label: '쓰기', run: to('title-input') } });
    const fm = checkFrontMatter(writeMeta({ ...meta, date: meta.date || nowISO() }, draft.current.frontMatter));
    if (fm) list.push({ id: 'format', label: '글 정보 형식', tip: fm, ok: false, need: true, fix: { label: '원문 보기', run: () => setPanel('source') } });
    if (body !== null && isNew) list.push({ id: 'body', label: '본문', tip: body.trim() ? '채우지 않은 안내 칸은 글에 들어가지 않아요.' : '아직 본문이 비어 있어요.', ok: !!body.trim(), need: true, fix: { label: '쓰기', run: to('body') } });
    // 공부 노트를 AI 가 정리해 준 경우, 내 말로 채울 자리가 남아 있으면 그대로 올라가지 않게 막습니다.
    if (body?.includes(PLACEHOLDER)) list.push({ id: 'mine', label: '내 정리', tip: `'${PLACEHOLDER} 한두 줄)' 자리를 내 말로 채워 주세요.`, ok: false, need: true, fix: { label: '쓰기', run: to('body') } });
    if (unplaced) return list;
    const info = (label = '채우기') => ({ label, run: () => goPanel('info', 'publish') });
    if (review) list.push({ id: 'work', label: '작품 정보', tip: meta.review?.title.trim() ? `${meta.review.title}${meta.review.rating != null ? `, ${meta.review.rating}점` : ''}` : meta.review ? '작품 제목을 비워 두면 글 제목이 대신 보여요.' : '작품의 종류와 제목을 정해 주세요.', ok: !!meta.review?.title.trim(), need: isNew && !meta.review, fix: info() });
    list.push({ id: 'desc', label: review ? '한 줄 감상' : '한 줄 설명', tip: meta.description.trim() || '목록 카드와 검색 결과에서 제목 아래에 보여요.', ok: !!meta.description.trim(), fix: { label: '쓰기', run: to('desc-input') } });
    list.push({ id: 'tags', label: '태그 두 개', tip: meta.tags.length ? `${meta.tags.map((t) => '#' + t).join(' ')}. 앞의 두 개가 카드에 보여요.` : '앞의 두 개가 카드에 보여요. 무엇에 관한 글인지 알 수 있는 말로 적어요.', ok: meta.tags.length >= 2, fix: { label: '쓰기', run: () => (setPanel(null), setTimeout(() => root.current?.querySelector<HTMLElement>('#tag-input')?.focus(), 80)) } });
    const undrawn = needsDoodle(meta, { first: isNew && !draft.current.publishedAt, own: draft.current.doodle?.name, place: currentPlace });
    list.push({ id: 'thumb', label: '썸네일', tip: metaPhoto(meta) ? '올린 사진이 카드와 글 머리에 보여요.' : undrawn ? '그대로 두면 올릴 때 글에 맞는 일러스트를 그려 함께 올려요.' : '정해 둔 낙서가 카드와 글 머리에 보여요.', ok: true, fix: { label: metaPhoto(meta) || meta.motif ? '바꾸기' : '고르기', run: () => goPanel('thumb', 'publish') } });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, slug, owner.status, panel, unplaced]);
  const problems = checks.filter((c) => c.need && !c.ok);

  const publishing = useRef(false);
  const doPublish = async (accept?: string) => {
    const ed = editorRef.current;
    if (!ed || problems.length || publishing.current) return;
    if (ed.getText().includes(PLACEHOLDER)) return setPanel('publish');
    publishing.current = true;
    await flush();
    const first = !draft.current.publishedAt && !draft.current.path;
    const fit = settleSeries(metaRef.current, seriesPosts(), places, first);
    setSettled(fit);
    if (fit) {
      if (!slugManual.current) prefixRef.current = prefixFor(fit.place, fit.order);
      setMeta({ extra: withSeries(metaRef.current.extra, fit.place.series, fit.order), title: metaRef.current.title });
      await flush();
    }
    const drew = needsDoodle(metaRef.current, { first, own: draft.current.doodle?.name, place: currentPlace });
    setDrewNow(false);
    if (drew) {
      setPub({ phase: 'running', step: '일러스트를 준비하는 중' });
      const { title, description, category, tags, review } = metaRef.current;
      // 그림을 못 그려도 글은 올라갑니다.
      const d = await drawForPublish({ title, description, category, tags, body: docToMarkdown(ed.getJSON()), slug: slugRef.current, book: review?.kind === 'book' }, (step) => setPub({ phase: 'running', step })).catch(() => undefined);
      if (d) {
        draft.current = { ...draft.current, doodle: { name: d.name, entry: d.entry } };
        DOODLES[d.name] ??= d.entry.strokes;
        setMeta({ motif: d.name, color: metaRef.current.color ?? d.color });
        await flush();
        setDrewNow(true);
      }
    }
    const before = draft.current.published;
    const gone = draft.current.path ?? draft.current.repoDraft;
    const metaAtStart = metaRef.current;
    const docAtStart = ed.state.doc;
    const m = { ...metaRef.current };
    m.review = reviewForPost(m);
    if (first && !m.date) m.date = nowISO();
    if (!first) m.updated = nowISO();
    const frontMatter = writeMeta(m, draft.current.frontMatter);
    const body = docToMarkdown(ed.getJSON());
    const markdown = joinPost(frontMatter, body);
    setPub({ phase: 'running', step: '준비하는 중' });
    try {
      const r = await publish(
        { title: m.title, slug: slugRef.current, category: m.category, path: draft.current.path, sha: draft.current.sha, base: before && joinPost(before.frontMatter, before.body), markdown, imageIds: draftImageIds(markdown), accept, removePath: draft.current.repoDraft, removeSha: draft.current.repoSha, doodle: draft.current.doodle && draft.current.doodle.name === m.motif ? draft.current.doodle : undefined },
        (step) => setPub({ phase: 'running', step }),
      );
      // 올리는 동안 이어 쓴 내용은 그대로 두고, 바뀌지 않은 것만 올라간 판으로 맞춥니다.
      const stillSame = metaRef.current === metaAtStart && ed.state.doc.eq(docAtStart);
      // 다른 곳에서 고친 것과 합쳐 올리는 사이에 더 썼으면, 합치기 전의 판을 바탕으로 두어 다음 발행 때 다시 합칩니다.
      const behind = !!r.sent && !stillSame;
      const parts = splitPost(behind ? r.sent! : r.markdown);
      const sha = behind ? draft.current.sha : r.sha;
      if (r.sent) await addSnapshot({ draftId: draft.current.id, at: Date.now(), label: '합치기 전 내 글', ...splitPost(r.sent) });
      const live = readMeta(parts.frontMatter);
      metaRef.current = metaRef.current === metaAtStart ? live : { ...metaRef.current, date: live.date, updated: live.updated };
      setMetaState(metaRef.current);
      if (stillSame && (r.sent || draftImageIds(markdown).length)) {
        const at = ed.state.selection.from;
        ed.commands.setContent(markdownToDoc(parts.body), { emitUpdate: false });
        ed.commands.setTextSelection(Math.min(at, ed.state.doc.content.size));
      }
      draft.current = { ...draft.current, path: r.path, repoDraft: undefined, repoSha: undefined, unplaced: undefined, sha, frontMatter: parts.frontMatter, body: parts.body, doc: ed.getJSON(), publishedAt: Date.now(), dirty: false, published: { frontMatter: parts.frontMatter, body: parts.body }, updatedAt: Date.now() };
      baseRef.current = baseOf({ frontMatter: parts.frontMatter, body: parts.body });
      slugManual.current = true;
      if (desktop) keepTalk(r.path);
      await putDraft(draft.current);
      if (desktop) {
        const post: PostIndex = { path: r.path.normalize('NFC'), sha: r.sha, slug: slugRef.current, title: live.title, category: live.category, date: live.date ?? '', ...seriesOf(live.extra) };
        window.dispatchEvent(new CustomEvent<Published>('desktop:published', { detail: { id: draft.current.id, post, gone, first } }));
      }
      if (!stillSame) await flush();
      await addSnapshot({ draftId: draft.current.id, at: Date.now(), label: '발행', frontMatter: parts.frontMatter, body: parts.body });
      setSave({ kind: 'saved', at: Date.now() });
      if (r.sent) flash('다른 곳에서 먼저 고친 내용도 함께 담아 올렸어요.');
      else if (fit && panelRef.current !== 'publish') flash(`${fit.place.label} ${fit.order}번째 글로 올렸어요. 글 정보에서 바꿀 수 있어요.`);
      else if (drew && panelRef.current !== 'publish') flash('글에 맞는 일러스트를 그려 함께 올렸어요. 썸네일에서 바꿀 수 있어요.');
      setPub({ phase: 'waiting', url: r.url });
      liveAbort.current?.abort();
      const ctl = new AbortController();
      liveAbort.current = ctl;
      publishing.current = false;
      const text = (p: { frontMatter: string; body: string }) => {
        const { title, description } = readMeta(p.frontMatter);
        return [title, description, p.body].join('\n\n');
      };
      const expect = first || !before ? m.title.slice(0, 40).replace(/&/g, '&amp;').replace(/</g, '&lt;') : liveAfterEdit(text(before), text(parts));
      const ok = await waitForLive(r.url, expect, ctl.signal);
      if (!ctl.signal.aborted) setPub({ phase: ok ? 'live' : 'slow', url: r.url });
    } catch (e) {
      if (e instanceof ConflictError) setPub({ phase: 'conflict', message: e.message, at: e.at, clashes: e.clashes });
      else setPub({ phase: 'error', message: e instanceof Error ? e.message : String(e) });
      setPanel('publish');
    } finally {
      publishing.current = false;
    }
  };

  /** 앱에서 이미 올라간 글을 조금 고쳤을 때는 확인 창 없이 바로 올립니다. 새 글과 문제가 있는 글은 창을 엽니다. */
  const publishNow = async () => {
    if (publishing.current) return;
    if (!desktop || !quickUpdate() || !draft.current.path || problems.length) return setPanel('publish');
    await flush();
    if (!draft.current.dirty) return setPanel('publish');
    void doPublish();
  };
  const publishRef = useRef(publishNow);
  publishRef.current = publishNow;
  useEffect(() => {
    if (!desktop) return;
    const run = (e: Event) => {
      if (!activeRef.current) return;
      const name = (e as CustomEvent<string>).detail;
      if (name === 'publish') void publishRef.current();
      if (name === 'help') setPanel('help');
      if (name === 'find' || name === 'replace') openFindRef.current(name === 'replace');
    };
    window.addEventListener('desktop:command', run);
    return () => window.removeEventListener('desktop:command', run);
  }, []);
  useEffect(() => () => liveAbort.current?.abort(), []);

  /* ── Claude 와 이야기하기 (앱) ── */

  const chat = useChat();
  // 올라간 글은 파일 경로로, 아직 올리지 않은 글은 페이지 번호로 이야기를 이어 갑니다.
  const [talkKey, setTalkKey] = useState(initial.path ?? initial.id);
  const talkKeyRef = useRef(talkKey);
  const keepTalk = (path: string) => {
    moveTalk(talkKeyRef.current, path);
    talkKeyRef.current = path;
    setTalkKey(path);
  };
  const talk = useTalk(talkKey);
  // 퇴고 창과 같은 자리에 뜨므로 하나만 둡니다. 나중에 연 쪽이 남습니다.
  useEffect(() => {
    if (chat.open && activeRef.current) setPanel((p) => (p === 'revise' ? null : p));
  }, [chat]);
  useEffect(() => {
    if (panel === 'revise') closeChat();
  }, [panel]);

  /* 고른 글: 묻기 단추로 붙여 둔 것이 먼저, 없으면 편집기나 미리보기에서 지금 골라 둔 것 */
  const editorPick = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      return desktop && ed ? pickedText(ed.state) : '';
    },
  }) ?? '';
  const [previewPick, setPreviewPick] = useState('');
  useEffect(() => {
    setPreviewPick('');
    if (!desktop || !active || panel !== 'preview') return;
    const read = () => {
      const sel = getSelection();
      const at = sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement;
      // 채팅 입력 칸을 눌러 커서가 옮겨 간 것은 고른 글을 푼 것이 아닙니다.
      if (at?.closest('[aria-label="미리보기"]')) setPreviewPick(sel!.toString().trim());
    };
    document.addEventListener('selectionchange', read);
    return () => document.removeEventListener('selectionchange', read);
  }, [active, panel]);
  const [unpicked, setUnpicked] = useState('');
  const livePick = panel === 'preview' ? previewPick : editorPick;
  const picked = talk.field.pin || (livePick !== unpicked ? livePick : '');
  const askHere = () => {
    // 블록 메뉴에서 부르면 방금 고른 블록이 아직 화면에 다시 그려지기 전이라 편집기에서 바로 읽습니다.
    const text = editorRef.current && pickedText(editorRef.current.state);
    if (text) askAbout(talkKey, text);
  };

  /** AI가 한 일을 글에 넣거나 되돌립니다. 못 했으면 까닭을 돌려줍니다. */
  const applyWork = (t: AssistTurn, back: boolean): string | void => {
    const ed = editorRef.current;
    const w = t.work;
    if (!ed || ed.isDestroyed || !w) return;
    if (panel === 'source') return '원문 보기를 닫은 뒤에 눌러 주세요.';
    if (panel === 'preview') setPanel(null);
    if (w.before.length || w.after.length) {
      void flush(back ? 'AI가 고친 것을 되돌리기 전' : 'AI가 고치기 전');
      const [from, to] = back ? [w.after, w.before] : [w.before, w.after];
      const { done, missed } = putWork(ed, from, to);
      if (!done && missed) return back ? '그 뒤에 고친 곳이라 되돌리지 않았어요. 지난 판에서 고치기 전으로 돌아갈 수 있어요.' : '그 사이에 글이 바뀌어 넣지 않았어요. 한 번 더 부탁해 주세요.';
      if (missed) flash(`그 사이에 고친 ${missed}곳은 그대로 뒀어요.`);
    }
    if (w.thumb) {
      const { was, name, color, entry } = w.thumb;
      draft.current = { ...draft.current, doodle: back ? was?.doodle : { name, entry } };
      setMeta(back ? { motif: was?.motif, color: was?.color ?? metaRef.current.color } : { motif: name, color: color ?? metaRef.current.color });
    }
  };

  /* ── 다른 AI가 MCP로 고칠 때 (앱) ── */

  const unlist = useRef<ReturnType<typeof joinOpen>>(undefined);
  const outside: OpenPage = {
    read: () => {
      const ed = editorRef.current!;
      return { draft: draft.current, meta: metaRef.current, blocks: blocksOf(ed.getJSON()) };
    },
    put: async (before, after, label) => {
      const ed = editorRef.current!;
      if (panel === 'source') throw new Error('글쓴이가 이 글의 마크다운 원문을 열어 고치고 있습니다. 닫은 뒤에 다시 해 주세요.');
      if (label) await flush(label);
      // 한글을 조합하는 도중에 글이 바뀌면 글자가 깨질 수 있어 잠깐 기다립니다.
      for (const end = Date.now() + 3000; ed.view.composing && Date.now() < end; ) await new Promise((done) => setTimeout(done, 60));
      const r = putWork(ed, before, after, true);
      if ((await flush()) === false) throw new Error('고친 글이 화면에는 들어갔지만 저장하지 못했습니다. 6log에 뜬 안내를 확인해 달라고 글쓴이에게 알려 주세요.');
      return r;
    },
    info: async (patch, label) => {
      if (panel === 'source') throw new Error('글쓴이가 이 글의 마크다운 원문을 열어 고치고 있습니다. 닫은 뒤에 다시 해 주세요.');
      if (label) await flush(label);
      setMeta(patch);
      await flush();
    },
  };
  const outsideRef = useRef(outside);
  outsideRef.current = outside;
  useEffect(() => {
    if (!desktop || !editor) return;
    unlist.current = joinOpen(initial.id, { read: () => outsideRef.current.read(), put: (...a) => outsideRef.current.put(...a), info: (...a) => outsideRef.current.info(...a) });
    return () => unlist.current?.();
  }, [editor, initial.id]);

  const showEdits = (t: AssistTurn) => {
    const ed = editorRef.current;
    if (ed && !ed.isDestroyed) startRevision(ed.view, 0, ed.state.doc.content.size, t.reply!.edits.map((e) => ({ id: newId(), ...e, status: 'pending' })));
  };
  /** 답이 오면 한 일을 먼저 글에 넣고, 문장 제안은 그 위에 표시합니다. */
  const receive = (t: AssistTurn): AssistTurn['used'] => {
    let work = false;
    if (t.work && (t.work.after.length || t.work.before.length || t.work.thumb)) {
      try {
        const why = applyWork(t, false);
        if (why) flash(why);
        else work = true;
      } catch (e) {
        console.error(e);
        flash('고친 것을 글에 넣지 못했어요. 채팅창에서 다시 눌러 주세요.');
      }
    }
    if (t.reply!.edits.length) showEdits(t);
    const { open } = t.reply!;
    if (open === 'place') openPlace();
    else if (open) goPanel(open);
    return work ? { work } : {};
  };
  const receiveRef = useRef(receive);
  receiveRef.current = receive;
  useEffect(() => (desktop && editor ? onEdits(talkKey, (t) => receiveRef.current(t)) : undefined), [talkKey, editor]);

  const askAssist = (text: string, again?: AssistTurn) => {
    const ed = editorRef.current;
    if (!ed) return;
    const noPost = talk.field.off.includes('post');
    const body = noPost ? '' : docToMarkdown(ed.getJSON());
    const m = metaRef.current;
    const about = (again ? again.picked : picked) || undefined;
    const blocks = noPost ? undefined : blocksOf(ed.getJSON());
    const pictures = blocks && picturesOf(blocks);
    const noPictures = talk.field.off.includes('pictures');
    const pickedAt = about && blocks ? pickedBlocks(ed.state, about, blocks) : undefined;
    const draftId = draft.current.id;
    const blind = !canSee(currentAI().id);
    void talk.ask({
      text,
      again: again?.id,
      picked: about,
      title: m.title,
      look: async (ids, input, signal) => {
        const { seen, files } = await lookAtPictures(input.pictures!.filter((x) => ids.includes(x.id)), signal);
        return { seen, files: blind ? [] : files };
      },
      work: async (reply, input, signal, step) => {
        const done = await doWork(reply, input, draftId, signal, step);
        if (done?.thumb) done.thumb.was = { motif: metaRef.current.motif, color: metaRef.current.color, doodle: draft.current.doodle };
        return done;
      },
      input: async () => ({ blocks, pictures, pickedAt, noPictures, blind, wants: pictures && !noPictures ? wantedPictures(pictures, text, about) : [], category: unplacedRef.current ? undefined : m.category, kind: m.review?.kind === 'book' ? 'book' : undefined, title: m.title, description: m.description, tags: m.tags, body, noPost, keep: keepList(body), skill: skill ?? (await cachedSkill()) }),
    });
    if (again) return;
    // 한 번 물은 글은 앞선 이야기에 남으므로 붙여 둔 것을 풉니다.
    talk.set({ pin: '' });
    setUnpicked(livePick);
  };
  const letters = useEditorState({ editor, selector: ({ editor: ed }) => (desktop && ed ? Math.min(ed.state.doc.textContent.trim().length, 1500) : 0) }) ?? 0;
  const pictureCount = useEditorState({ editor, selector: ({ editor: ed }) => {
    let n = 0;
    if (desktop && ed) ed.state.doc.descendants((node) => void (n += node.type.name === 'image' || /<img\b/i.test(node.attrs.html ?? '') ? 1 : 0));
    return n;
  } }) ?? 0;
  const starters = useMemo(() => startersFor({ pictures: pictureCount, kind: unplaced ? 'none' : meta.category, letters, titled: !!meta.title.trim() && !!meta.description.trim() }), [unplaced, meta.category, meta.title, meta.description, letters, pictureCount]);

  /* ── 지난 판과 원문 ── */

  const [snaps, setSnaps] = useState<Snapshot[]>([]);
  useEffect(() => {
    if (panel === 'history') listSnapshots(initial.id).then(setSnaps);
  }, [panel, initial.id]);
  const restore = async (snap: Snapshot) => {
    const ed = editorRef.current;
    if (!ed) return;
    await flush('되돌리기 전');
    metaRef.current = readMeta(snap.frontMatter);
    setMetaState(metaRef.current);
    ed.commands.setContent(markdownToDoc(snap.body));
    draft.current.frontMatter = snap.frontMatter;
    await flush();
    setPanel(null);
    flash('그 판으로 되돌렸어요. 지금 판은 지난 판에 남겨 뒀어요.');
  };

  const [source, setSource] = useState('');
  const [sourceErr, setSourceErr] = useState('');
  useEffect(() => {
    if (panel !== 'source' || !editorRef.current) return;
    setSource(joinPost(writeMeta(metaRef.current, draft.current.frontMatter), docToMarkdown(editorRef.current.getJSON())));
    setSourceErr('');
  }, [panel]);
  const applySource = async () => {
    const ed = editorRef.current;
    if (!ed) return;
    const parts = splitPost(source);
    const err = checkFrontMatter(parts.frontMatter);
    if (err) return setSourceErr(err);
    await flush('원문 고치기 전');
    draft.current.frontMatter = parts.frontMatter;
    metaRef.current = readMeta(parts.frontMatter);
    setMetaState(metaRef.current);
    ed.commands.setContent(markdownToDoc(parts.body));
    await flush();
    setPanel(null);
  };

  const exportMd = () => {
    const ed = editorRef.current;
    if (!ed) return;
    const text = joinPost(writeMeta(metaRef.current, draft.current.frontMatter), docToMarkdown(ed.getJSON()));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
    a.download = `${slugRef.current || 'draft'}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  /* ── AI 와 주고받기 ──
   * 블로그에 적은 메모를 저장소의 초안 자리(content/drafts)에 올려 Claude Code 같은 AI 가 읽게 하고,
   * AI 가 대화와 메모를 합쳐 정리한 판을 다시 받아 옵니다. 받기 전의 내 판은 지난 판에 남깁니다.
   */
  const [ai, setAi] = useState<'' | 'sending' | 'pulling'>('');
  const [newer, setNewer] = useState(false);
  const repoPath = () => draft.current.repoDraft ?? `content/drafts/${metaRef.current.category}/${slugRef.current}.md`;

  useEffect(() => {
    // 저장소 초안과 이어진 글이면, 열 때 AI 가 새 정리본을 올렸는지 살핍니다.
    const path = initial.repoDraft;
    if (!path || owner.status !== 'owner') return;
    fetchPost(path)
      .then((r) => setNewer(!!draft.current.repoSha && r.sha !== draft.current.repoSha))
      .catch(() => {});
  }, [initial.repoDraft, owner.status]);

  const sendToAI = async () => {
    setMenuOpen(false);
    if (owner.status !== 'owner') return flash('먼저 처음 설정에서 GitHub 토큰을 연결해 주세요.');
    if (!slugRef.current) return flash('제목을 먼저 써 주세요. 제목으로 초안 파일 이름을 지어요.');
    const ed = editorRef.current;
    if (!ed) return;
    await flush();
    const text = joinPost(writeMeta(metaRef.current, draft.current.frontMatter), docToMarkdown(ed.getJSON()));
    if (desktop && !confirm('지금 초안을 공개 GitHub 저장소에 올릴까요? 블로그에 발행하기 전에도 누구나 볼 수 있어요.')) return;
    const path = repoPath();
    setAi('sending');
    try {
      const sha = await saveRepoDraft(path, text, metaRef.current.title, draft.current.repoSha);
      draft.current = { ...draft.current, repoDraft: path, repoSha: sha };
      await putDraft(draft.current);
      setNewer(false);
      flash(desktop ? '공개 저장소에 초안을 올렸어요.' : `보냈어요. Claude 에게 "정리해줘" 라고 말하세요. (${path})`);
    } catch (e) {
      flash(e instanceof Error ? e.message : String(e));
    } finally {
      setAi('');
    }
  };

  const pullFromRepo = async () => {
    setMenuOpen(false);
    const ed = editorRef.current;
    const path = draft.current.repoDraft;
    if (!ed || !path) return;
    setAi('pulling');
    try {
      const { sha, text } = await fetchPost(path);
      if (sha === draft.current.repoSha) {
        setNewer(false);
        return flash('아직 새 정리본이 없어요. 조금 뒤 다시 눌러 주세요.');
      }
      await flush('정리본 받기 전 내 메모');
      const parts = splitPost(text);
      metaRef.current = readMeta(parts.frontMatter);
      setMetaState(metaRef.current);
      ed.commands.setContent(markdownToDoc(parts.body));
      draft.current = { ...draft.current, frontMatter: parts.frontMatter, repoSha: sha };
      await flush();
      setNewer(false);
      flash('정리본을 받았어요. 받기 전 내 메모는 지난 판에 남겨 뒀어요.');
    } catch (e) {
      flash(e instanceof Error ? e.message : String(e));
    } finally {
      setAi('');
    }
  };

  /* ── 단축키 ── */

  const openFind = (replace: boolean) => {
    if (mapRef.current) return;
    setPanel((p) => (p === 'revise' ? p : null));
    setFind({ replace, at: Date.now() });
  };
  const openFindRef = useRef(openFind);
  openFindRef.current = openFind;

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
      // Mac에서 Option을 누르면 글자가 달라져서 자판의 자리로 봅니다. 미리보기에서는 브라우저의 찾기를 씁니다.
      if (mod(e) && e.code === 'KeyF' && !e.shiftKey && !mapRef.current && (desktop || panel !== 'preview')) {
        e.preventDefault();
        return openFindRef.current(e.altKey);
      }
      if (e.altKey) return;
      // 컨셉 맵 창이 떠 있으면 지도 편집기의 단축키에 맡깁니다. 저장(⌘S)만 그대로 받습니다.
      if (mapRef.current && !(mod(e) && e.key.toLowerCase() === 's' && !e.shiftKey)) return;
      if (e.key === 'Escape' && panel && panel !== 'revise') return setPanel(null);
      if (e.key === 'Escape' && mapAIOpen.current) return setMapAI(null);
      if (!mod(e) || (panel === 'help' && e.code !== 'Slash')) return;
      const k = e.key.toLowerCase();
      if (k === 's' && !e.shiftKey) {
        e.preventDefault();
        flush('직접 저장').then(() => flash('저장하고 지난 판에도 남겼어요'));
      } else if (k === 'p' && !e.shiftKey) {
        e.preventDefault();
        setPanel((p) => (p === 'preview' ? null : 'preview'));
      } else if (k === 'j' && !(desktop && e.shiftKey)) {
        e.preventDefault();
        startRevise();
      } else if (k === 'k' && !e.shiftKey) {
        const ed = editorRef.current;
        if (ed && !ed.state.selection.empty) {
          e.preventDefault();
          setLinkOpen(true);
        }
      } else if (e.code === 'Slash') {
        e.preventDefault();
        // 노션처럼 본문에서 ⌘/ 는 지금 블록의 메뉴이고, 도움말은 ⌘⇧/ 입니다.
        const ed = editorRef.current;
        if (!e.shiftKey && panel !== 'help' && ed?.view.hasFocus()) ed.view.dom.dispatchEvent(new CustomEvent(OPEN_BLOCK_MENU));
        else setPanel((p) => (p === 'help' ? null : 'help'));
      } else if (k === 'enter' && e.shiftKey) {
        e.preventDefault();
        void publishRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, flush, panel, startRevise]);

  const addTag = (raw: string) => {
    const list = raw
      .split(/[,#]/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (!list.length) return;
    setMeta({ tags: [...new Set([...metaRef.current.tags, ...list])] });
    setTagInput('');
  };

  const saveText =
    save.kind === 'saving' ? '저장하는 중' : save.kind === 'error' ? '저장하지 못했어요' : `${desktop ? '이 Mac에' : '이 기기에'} 저장됨 ${new Date(save.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`;

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdown = useDropdown(menuOpen);
  useQuiet(root, !desktop || menuOpen || !!trouble || (!!panel && panel !== 'revise'), pub.phase);
  const menu = (p: Panel) => () => {
    setMenuOpen(false);
    setPanel(p);
  };

  /* ── 화면 조각. 웹은 한 단으로, 앱은 글 종류마다 발행된 화면과 같은 틀로 놓습니다. ── */

  // 기본 틀을 깔아 두고 아직 한 글자도 쓰지 않은 동안에만 틀을 설명합니다.
  const fresh = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e || e.isDestroyed) return false;
      let guided = false;
      let wrote = false;
      e.state.doc.descendants((node) => {
        if (wrote) return false;
        if (!node.isTextblock) return true;
        if (node.attrs.guide) guided = true;
        if (node.content.size && node.textContent !== node.attrs.guide) wrote = true;
        return false;
      });
      return guided && !wrote;
    },
  });
  const laid = desktop && !unplaced;
  const isReview = meta.category === 'review';
  const photo = useReviewPhoto(metaPhoto(meta));
  const setThumbPhoto = (src?: string) => {
    setMeta({ photo: src });
    flash(src ? '썸네일 사진을 정했어요. 발행할 때 글과 함께 올라가요' : '사진을 뺐어요. 썸네일에는 낙서가 보여요');
  };
  const thumbDrop = useThumbDrop(draft.current.id, setThumbPhoto, flash);
  const categoryField = (
    <Choice
      id="post-category"
      label="분류"
      value={meta.category}
      options={CATEGORIES.map((c) => ({ value: c, label: c === 'review' ? reviewLabel(meta.review) : CATEGORY_META[c].label }))}
      onChange={(v) => setMeta({ category: v })}
    />
  );
  const tagField = (
    <ul className={s.tagList} aria-label="태그">
      {meta.tags.map((t) => (
        <li key={t}>
          #{t}
          <button type="button" aria-label={`${t} 태그 빼기`} onClick={() => setMeta({ tags: meta.tags.filter((x) => x !== t) })}>
            ✕
          </button>
        </li>
      ))}
      <li className={s.tagAdd}>
        <input
          value={tagInput}
          onChange={(e) => (e.target.value.endsWith(',') ? addTag(e.target.value) : setTagInput(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && !mod(e)) {
              e.preventDefault();
              addTag(tagInput);
            } else if (e.key === 'Backspace' && !tagInput && meta.tags.length) setMeta({ tags: meta.tags.slice(0, -1) });
          }}
          onBlur={() => addTag(tagInput)}
          id="tag-input"
          placeholder="#태그"
          aria-label="태그 더하기"
        />
      </li>
    </ul>
  );
  const reviewField = (
    <ReviewFields meta={meta} draftId={draft.current.id} onChange={setMeta} onError={flash} onNext={() => focusField(root.current, 'title-input', 'start')} />
  );
  const titleField = (
    <textarea
      className={clsx(!laid && post.title, s.titleInput)}
      value={meta.title}
      rows={1}
      placeholder={meta.category === 'review' ? `${reviewLabel(meta.review)} 제목` : '제목'}
      aria-label="제목"
      id="title-input"
      onChange={(e) => setMeta({ title: e.target.value.replace(/\n/g, ' ') })}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || e.keyCode === 229 || mod(e)) return;
        const el = e.currentTarget;
        if (e.key === 'Enter' || (e.key === 'ArrowDown' && atLastLine(el))) {
          e.preventDefault();
          focusField(root.current, 'desc-input', e.key === 'Enter' ? 'end' : 'start');
        }
      }}
    />
  );
  const descField = (
    <textarea
      id="desc-input"
      className={clsx(!laid && post.desc, !laid && 'muted', s.descInput)}
      value={meta.description}
      rows={1}
      placeholder={meta.category === 'review' ? '한 줄 감상' : '한 줄 설명 (목록과 검색에 보여요)'}
      aria-label="설명"
      onChange={(e) => setMeta({ description: e.target.value.replace(/\n/g, ' ') })}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || e.keyCode === 229 || mod(e)) return;
        const el = e.currentTarget;
        if (e.key === 'Enter' || (e.key === 'ArrowDown' && atLastLine(el))) {
          e.preventDefault();
          editor?.chain().focus('start').run();
        } else if ((e.key === 'ArrowUp' && atFirstLine(el)) || (e.key === 'Backspace' && !el.value && el.selectionStart === 0)) {
          e.preventDefault();
          focusField(root.current, 'title-input', 'end');
        }
      }}
    />
  );
  const writing = (
    <>
      <button type="button" id="editor-body-hint" className={s.foot} hidden={!!initial.body.trim()} onClick={() => setPanel('help')} aria-haspopup="dialog" title="단축키와 쓰는 법">
        <span><kbd>Enter</kbd> 새 문단</span>
        <span><kbd>Shift + Enter</kbd> 줄바꿈</span>
        <span><kbd>/</kbd> 블록</span>
      </button>
      {fresh && (
        <p className={s.fresh}>
          흐린 글은 무엇을 적는 칸인지 알려 주는 안내예요. 채우지 않은 칸은 글에 들어가지 않아요.{' '}
          <button type="button" id="template-clear" className={s.linkBtn} onClick={() => editor?.chain().setContent(emptyDoc(), { emitUpdate: true }).focus().run()}>빈 글로 시작</button>
        </p>
      )}
      <div className={clsx(post.main, s.main, 'pencil-emphasis')} style={vars({ '--underline': underlineImage(slug || 'draft') })} data-editor-area="">
        {editor && <BlockHandle editor={editor} onRevise={startRevise} onAsk={desktop ? askHere : undefined} />}
        <EditorContent editor={editor} />
        {editor && <TableBar editor={editor} />}
        {editor && !panel && <PhotoTools editor={editor} draftId={draft.current.id} flash={flash} onAsk={desktop ? askHere : undefined} />}
        {editor && <BubbleBar editor={editor} onRevise={startRevise} onKeep={keepSelection} onSketch={openSketch} onMap={openMapAI} onAsk={desktop ? askHere : undefined} linkOpen={linkOpen} setLinkOpen={setLinkOpen} pages={() => ownPages(allPosts())} onPlaced={(from, to, url) => askLook(from, to, url, 'old')} />}
      </div>
    </>
  );
  const art = artFor({ seed: slug || 'draft', kind: meta.category, look: 'night', motif: meta.motif, color: meta.color, tags: [...meta.tags, meta.title] });
  const date = meta.date ? new Date(meta.date) : new Date();
  const layout = laid && (
    <>
      {isReview ? (
        <ReviewHero
          id={slug || 'draft'}
          art={art}
          title={meta.title}
          description={meta.description}
          date={date}
          review={reviewForPost(meta)}
          photo={photo}
          back={{ label: reviewLabel(meta.review) }}
          edit={{ label: categoryField, title: titleField, description: descField, work: <div className={s.workBar}>{reviewField}{tagField}</div> }}
        />
      ) : (
        <header className={clsx('wrap', post.head, s.laidHead)}>
          <div>
            <div className={post.kicker}>{categoryField}</div>
            <div className={post.title}>{titleField}</div>
            <div className={clsx(post.desc, 'muted')}>{descField}</div>
          </div>
          <button type="button" className={s.laidArt} onClick={() => goPanel('thumb')} title="사진을 끌어다 놓아도 돼요" aria-label="썸네일 바꾸기" {...thumbDrop.drop}>
            {photo ? (
              <span className={post.photo} style={journalPhotoStyle(photo)} data-head-photo="">
                <span className={post.tape} aria-hidden="true" />
                <img src={photo} alt="" />
              </span>
            ) : (
              <span className={post.bareArt}><Thumbnail art={art} shape="wide" bare /></span>
            )}
            <span className={s.artLabel}>{thumbDrop.busy ? '불러오는 중' : '썸네일 바꾸기'}</span>
          </button>
        </header>
      )}
      <div className="wrap"><PluckLine tone="quiet" /></div>
      <div className={clsx('wrap', post.body, isReview && post.solo, s.laidBody)}>
        {!isReview && (
          <aside className={clsx(post.meta, s.laidMeta)}>
            <dl>
              <div>
                <dt>날짜</dt>
                <dd>{formatDate(date)}</dd>
              </div>
              <div>
                <dt>읽는 시간</dt>
                <dd>{minutesOf(draft.current.body)}분</dd>
              </div>
              {here.series && (
                <div>
                  <dt>시리즈</dt>
                  <dd>
                    {draft.current.path ? (
                      currentPlace?.label ?? here.series
                    ) : (
                      <button type="button" id="editor-place" className={s.linkBtn} onClick={openPlace} aria-haspopup="dialog" title="자리 바꾸기">{currentPlace?.label ?? here.series}</button>
                    )}
                    {here.seriesOrder ? ` ${here.seriesOrder}` : ''}
                  </dd>
                </div>
              )}
            </dl>
            {tagField}
          </aside>
        )}
        <div className={s.laidMain}>{writing}</div>
      </div>
    </>
  );

  return (
    <div ref={root} className={clsx(s.writer, !desktop && panel === 'revise' && s.withPanel)}>
      <header className={s.bar} data-tools="">
        {!desktop && <>
        <button type="button" className={clsx(s.ghost, s.backBtn)} aria-label={backLabel} onClick={async () => (await flush(), onBack())}>
          ←<span className={s.fullLabel}> {backLabel.replace(/^←\s*/, '')}</span>
        </button>
        <button type="button" id="editor-saved" className={clsx(s.ghost, s.savedBtn, panel === 'saved' && s.on)} onClick={openSaved} aria-label={`임시 저장${savedCount ? `, 저장된 글 ${savedCount}개` : ''}`} title={saveText}>
          임시 저장{savedCount > 0 && <span className={s.savedCount}>{savedCount}</span>}
        </button>
        </>}
        <div className={s.barRight}>
          {desktop && panel !== 'publish' && (pub.phase === 'running' || pub.phase === 'waiting' || pub.phase === 'live' || pub.phase === 'slow') && (
            <span className={clsx(s.deploy, pub.phase === 'live' && s.good)} role="status">
              {pub.phase === 'running' ? '올리는 중' : pub.phase === 'waiting' ? '배포하는 중' : <a href={pub.url} target="_blank" rel="noopener noreferrer">{pub.phase === 'live' ? '블로그에 올라갔어요' : '배포가 늦어지고 있어요'}</a>}
            </span>
          )}
          <button type="button" id="editor-preview" className={clsx(s.ghost, panel === 'preview' && s.on)} onClick={() => setPanel(panel === 'preview' ? null : 'preview')} title={`미리보기 ${keyLabel('⌘P')}`} aria-label={panel === 'preview' ? '쓰기로 돌아가기' : '미리보기'} aria-pressed={panel === 'preview'}>
            {panel === 'preview' ? '쓰기' : '미리보기'}
          </button>
          {!desktop && (
            <button type="button" id="editor-revise" className={clsx(s.ghost, panel === 'revise' && s.on)} onClick={() => (panel === 'revise' ? setPanel(null) : startReviseOpen())} title={`퇴고 ${keyLabel('⌘J')}`} aria-label="퇴고" aria-pressed={panel === 'revise'}>
              퇴고
            </button>
          )}
          <button type="button" id="editor-publish" className={s.primary} onClick={() => void publishNow()} disabled={pub.phase === 'running'} title={`발행 ${keyLabel('⌘⇧↵')}`} aria-label={draft.current.path ? '다시 발행' : '발행'}>
            {draft.current.path && <span className={s.fullLabel}>다시 </span>}발행
          </button>
          <div className={s.more}>
            <button type="button" id="editor-more" className={s.ghost} aria-label="더 보기" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
              ⋯
            </button>
            {dropdown.shown && (
              <>
                {menuOpen && <div className={s.scrim} onClick={() => setMenuOpen(false)} />}
                <div ref={dropdown.ref} inert={!menuOpen} className={s.moreMenu} role="menu">
                  <button type="button" id="editor-info" role="menuitem" onClick={() => (setMenuOpen(false), goPanel('info'))}>
                    글 정보
                  </button>
                  <button type="button" id="editor-thumbnail" role="menuitem" onClick={() => (setMenuOpen(false), goPanel('thumb'))}>
                    썸네일
                  </button>
                  {desktop && (
                    <button type="button" id="editor-revise" role="menuitem" onClick={() => (setMenuOpen(false), startReviseOpen())}>
                      퇴고 <kbd>{keyLabel('⌘J')}</kbd>
                    </button>
                  )}
                  <hr />
                  <button type="button" role="menuitem" onClick={() => (setMenuOpen(false), openFind(false))}>
                    본문에서 찾기 <kbd>{keyLabel('⌘F')}</kbd>
                  </button>
                  <button type="button" role="menuitem" onClick={menu('history')}>
                    지난 판
                  </button>
                  <button type="button" role="menuitem" onClick={menu('source')}>
                    마크다운 원문
                  </button>
                  {/* 앱에서는 / 메뉴, 사이드바, 메뉴 막대에 있는 것을 여기에 또 두지 않습니다. */}
                  {!desktop && <>
                    <hr />
                    {!draft.current.path && (
                      <button type="button" id="editor-menu-place" role="menuitem" onClick={() => (setMenuOpen(false), openPlace())}>
                        어디에 올릴까
                      </button>
                    )}
                    <button type="button" id="editor-menu-sketch" role="menuitem" onClick={() => (setMenuOpen(false), openSketch())}>
                      본문 그림 넣기
                    </button>
                    <button type="button" id="editor-menu-map" role="menuitem" onClick={() => (setMenuOpen(false), openMapAI())}>
                      AI 컨셉 맵 넣기
                    </button>
                    <button type="button" role="menuitem" onClick={menu('settings')}>
                      설정
                    </button>
                    <button type="button" role="menuitem" onClick={menu('help')}>
                      단축키와 쓰는 법 <kbd>{keyLabel('⌘⇧/')}</kbd>
                    </button>
                  </>}
                  {(!draft.current.path || draft.current.repoDraft) && <hr />}
                  {!draft.current.path && (
                    <button type="button" role="menuitem" onClick={sendToAI} disabled={!!ai}>
                      {desktop ? '공개 저장소에 초안 올리기' : ai === 'sending' ? 'AI에게 보내는 중' : 'AI에게 보내기 (정리 부탁)'}
                    </button>
                  )}
                  {draft.current.repoDraft && (
                    <button type="button" role="menuitem" onClick={pullFromRepo} disabled={!!ai}>
                      {ai === 'pulling' ? '받는 중' : 'AI 정리본 받기'}
                    </button>
                  )}
                  <p className={s.moreFoot}>
                    {editor && !fresh && <Counts editor={editor} minutes={minutesOf(draft.current.body)} />}
                    <span>{saveText}</span>
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
        {editor && find && panel !== 'preview' && <FindBar editor={editor} open={find} onReplace={(replace) => setFind({ ...find, replace })} onClose={() => setFind(null)} flash={flash} />}
      </header>
      {editor && pasted && <LinkPaste key={pasted.from + pasted.url + (pasted.link ?? '')} editor={editor} pasted={pasted} posts={allPosts} draftId={draft.current.id} onClose={closePasted} flash={flash} />}

      {newer && (
        <p className={s.info}>
          AI 가 정리한 판이 저장소에 올라와 있어요.{' '}
          <button type="button" className={s.linkBtn} onClick={pullFromRepo} disabled={!!ai}>
            정리본 받기
          </button>
        </p>
      )}
      {trouble && (
        <p id="save-trouble" className={clsx(s.warn, s.trouble)} role="alert">
          {trouble} 쓴 글은 이 화면에 남아 있으니 저장될 때까지 닫지 마세요.{' '}
          <button type="button" className={s.linkBtn} onClick={() => void flush()}>다시 저장</button>
        </p>
      )}
      {twoTabs && <p className={s.warn}>다른 탭에서도 이 글을 열고 있어요. 한쪽에서만 고쳐야 내용이 섞이지 않아요.</p>}
      {draft.current.path && draft.current.dirty && pub.phase === 'idle' && <p className={s.info}>발행한 뒤로 고친 내용이 있어요. 다시 발행하면 사이트에 반영돼요.</p>}

      {panel === 'preview' ? (
        <Preview meta={meta} body={editor ? docToMarkdown(editor.getJSON()) : initial.body} slug={slug} art={art} place={place} box={previewBox} series={here.series && `${currentPlace?.label ?? here.series}${here.seriesOrder ? ` ${here.seriesOrder}` : ''}`} />
      ) : (
        <article className={clsx(s.page, laid && s.laid)} data-kept={place.current?.progress ? 'here' : undefined}>
          {editor && <Outline editor={editor} quiet={!!panel} />}
          {layout || (
          <>
          <header className={clsx('wrap-text', s.head, meta.category !== 'review' && post.writingColumn)}>
            <div className={s.metaRow}>
              {unplaced ? (
                <button type="button" id="editor-place" className={s.placeChip} onClick={openPlace} aria-haspopup="dialog">
                  어디에 올릴까
                </button>
              ) : (
                <>
                  {categoryField}
                  {here.series && !draft.current.path && (
                    <button type="button" id="editor-place" className={s.placeChip} onClick={openPlace} aria-haspopup="dialog" title="자리 바꾸기">
                      {currentPlace?.label ?? here.series}
                      {here.seriesOrder ? ` ${here.seriesOrder}` : ''}
                    </button>
                  )}
                </>
              )}
              {tagField}
              <button type="button" id="editor-thumb" className={s.thumbTile} onClick={() => goPanel('thumb')} title="썸네일. 사진을 끌어다 놓아도 돼요" aria-label="썸네일 바꾸기" {...thumbDrop.drop}>
                {photo ? <img src={photo} alt="" style={journalPhotoStyle(photo)} /> : !unplaced && <Thumbnail art={art} boil="none" />}
                <span>{thumbDrop.busy ? '불러오는 중' : '썸네일'}</span>
              </button>
            </div>
            {meta.category === 'review' && !unplaced && reviewField}
            {titleField}
            {descField}
          </header>
          <div className={clsx('wrap-text', s.bodyWrap, meta.category !== 'review' && post.writingColumn)}>
            {writing}
          </div>
          </>
          )}
        </article>
      )}

      {editor && active && <SlashMenu />}
      {editor && active && panel !== 'preview' && <MobileBar editor={editor} onRevise={startRevise} onImage={() => fileInput.current?.click()} />}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          insertImages(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />

      {panel === 'revise' && editor && active && (
        <RevisePanel
          editor={editor}
          run={run}
          mode={mode}
          setMode={setMode}
          ask={ask}
          setAsk={setAsk}
          findings={findings}
          hasSkill={!!skill}
          hasKey={desktop || !!readSetting(API_KEY)}
          onStart={startRevise}
          onStop={() => abort.current?.abort()}
          onLintAll={lintAll}
          onFinding={goToFinding}
          onSettings={() => setPanel('settings')}
          onClose={() => setPanel(null)}
        />
      )}
      {desktop && active && chat.open && panel !== 'revise' && editor && (
        <AssistPanel
          editor={editor}
          talk={talk}
          starters={starters}
          hint="지금 쓰는 글과 그림을 보고 시킨 일을 해요. 글이나 블록을 골라 두면 그 부분만 봐요. 바꾼 것은 한 번에 되돌릴 수 있어요."
          placeholder={picked ? '고른 부분에 대해 부탁하기' : '이 글에 대해 부탁하기'}
          chips={[{ id: 'post', label: `${panel === 'preview' ? '보고 있는 글' : '이 글'}: ${meta.title.trim() || '제목 없음'}`, title: '제목, 설명, 태그와 본문을 함께 보여 줘요.' }, ...(pictureCount && !talk.field.off.includes('post') ? [{ id: 'pictures', label: `그림 ${pictureCount}장`, title: '그림을 봐야 하는 부탁일 때만 함께 보여 줘요.' }] : [])]}
          picked={picked}
          onUnpick={() => (talk.set({ pin: '' }), setUnpicked(livePick))}
          onAsk={askAssist}
          onEdits={showEdits}
          onWork={applyWork}
          insert={() => ({
            label: '커서 자리에 넣기',
            run: (t) => {
              if (panel === 'preview') setPanel(null);
              insertPiece(editor, t.reply!.insert!);
            },
            back: (t) => (removePiece(editor, t.reply!.insert!) ? undefined : '넣은 뒤에 고친 글이라 그대로 뒀어요. ⌘Z로 하나씩 되돌릴 수 있어요.'),
          })}
          now={{ title: meta.title, description: meta.description, tags: meta.tags }}
          onMeta={(patch) => setMeta(patch)}
        />
      )}
      {panel === 'settings' && <Settings skill={skill} setSkill={setSkill} onClose={() => setPanel(skill ? 'revise' : null)} />}

      {panel === 'info' && (
        <InfoSheet
          meta={meta} draftId={draft.current.id} art={art} published={!!draft.current.path} unplaced={unplaced}
          place={currentPlace?.label ?? here.series}
          onChange={setMeta}
          onOrder={(order) => {
            // 회차가 바뀌면 아직 올리지 않은 글의 파일 이름 앞 번호도 맞춥니다.
            if (currentPlace && !slugManual.current) prefixRef.current = prefixFor(currentPlace, order);
            setMeta({ ...orderPatch(metaRef.current.extra, order), title: metaRef.current.title });
          }}
          series={places.filter((p) => p.kind === 'series')}
          joins={settleSeries(meta, seriesPosts(), places, isFirst())}
          onSeries={(id) => {
            const m = metaRef.current;
            const p = places.find((x) => x.kind === 'series' && x.series === id);
            const order = p && comingOrder(p, seriesPosts(), isFirst());
            setMeta({ extra: withSeries(m.extra, p?.series, order, !p && !!seriesFor({ ...m, extra: '' }, seriesPosts())) });
            return order;
          }}
          onPlace={() => (openPlace(), (returnTo.current = 'info'))}
          onThumb={() => goPanel('thumb', 'info')}
          onError={flash}
          onClose={leavePanel}
        />
      )}
      {panel === 'publish' && (
        <Sheet title={draft.current.path ? '다시 발행' : '발행'} onClose={() => {
          setPanel(null);
          // 앱에서는 창을 닫아도 위쪽 막대에서 배포를 계속 알려 줍니다.
          if (desktop && (pub.phase === 'running' || pub.phase === 'waiting')) return;
          liveAbort.current?.abort();
          setPub({ phase: 'idle' });
        }}>
          {(pub.phase === 'idle' || pub.phase === 'error') && (
            <>
              <PublishCheck items={checks} />
              {!unplaced && <CardPreview meta={meta} slug={slug} art={art} compact />}
            </>
          )}
          <dl className={s.pubFacts}>
            <div>
              <dt>파일</dt>
              <dd className="mono">content/posts/{meta.category}/{slug || '…'}.md</dd>
            </div>
            <div>
              <dt>주소</dt>
              <dd className="mono">/posts/{slug || '…'}/</dd>
            </div>
          </dl>
          <p className={s.hint}>올리면 몇 분 안에 블로그에서 볼 수 있어요. 사진도 함께 올라가요.</p>
          {draft.current.repoDraft && <p className={s.hint}>저장소의 초안 <span className="mono">{draft.current.repoDraft}</span> 는 같은 커밋에서 지워져요.</p>}
          {pub.phase === 'running' && <p className={s.working}>{pub.step}</p>}
          {pub.phase === 'error' && <p className={clsx(s.callout, s.bad)}>{pub.message}</p>}
          {pub.phase === 'conflict' && (
            <div className={clsx(s.callout, s.bad)}>
              {pub.clashes ? (
                <>
                  <p>{pub.message} 아래 {pub.clashes.length}곳만 정해 주세요. 나머지는 양쪽에서 고친 것을 모두 담아 올려요.</p>
                  <ul className={s.clashes}>
                    {pub.clashes.map((c, i) => (
                      <li key={i}>
                        <strong>{c.where}</strong>
                        <p><span>먼저 올라간 글</span>{c.theirs.trim() || '지웠어요'}</p>
                        <p><span>지금 내 글</span>{c.mine.trim() || '지웠어요'}</p>
                      </li>
                    ))}
                  </ul>
                  <p>먼저 올라간 글이 나으면 이 창을 닫고 그 자리를 똑같이 고친 뒤 다시 올려 주세요.</p>
                </>
              ) : (
                <p>{pub.message} 지금 글로 덮어쓰면 저장소에서 바뀐 내용은 사라져요.</p>
              )}
              <button type="button" id="publish-mine" onClick={() => doPublish(pub.at)}>
                {pub.clashes ? '이곳은 내 글로 올리기' : '그래도 이 글로 올리기'}
              </button>
            </div>
          )}
          {settled && (pub.phase === 'waiting' || pub.phase === 'live' || pub.phase === 'slow') && (
            <p id="publish-series" className={s.hint}>
              {settled.place.label} {settled.order}번째 글로 올렸어요. <button type="button" className={s.linkBtn} onClick={() => goPanel('info', 'publish')}>시리즈 바꾸기</button>
            </p>
          )}
          {drewNow && (pub.phase === 'waiting' || pub.phase === 'live' || pub.phase === 'slow') && (
            <p id="publish-drew" className={s.hint}>
              글에 맞는 일러스트를 그려 함께 올렸어요. <button type="button" className={s.linkBtn} onClick={() => goPanel('thumb', 'publish')}>다른 그림으로 바꾸기</button>
            </p>
          )}
          {pub.phase === 'waiting' && <p className={s.working}>올렸어요. 사이트가 다시 만들어지는 중이에요.</p>}
          {pub.phase === 'live' && (
            <p className={s.good}>
              사이트에 올라왔어요. <a href={pub.url} target={desktop ? '_blank' : undefined}>글 보러 가기</a>
            </p>
          )}
          {pub.phase === 'slow' && (
            <p className={s.info}>
              커밋은 올라갔는데 사이트에 아직 안 보여요. GitHub Actions 가 늦거나 실패했을 수 있어요. <a href={pub.url} target={desktop ? '_blank' : undefined}>글 주소</a>
            </p>
          )}
          {(pub.phase === 'idle' || pub.phase === 'error') && (
            <button type="button" id="publish-confirm" className={s.primary} disabled={problems.length > 0} onClick={() => doPublish()}>
              {draft.current.path ? '고친 내용 올리기' : '이 글 올리기'}
            </button>
          )}
        </Sheet>
      )}

      {panel === 'saved' && (
        <SavedSheet
          drafts={saved}
          onOpen={async (d) => {
            await flush();
            setPanel(null);
            onOpen?.(d);
          }}
          onDelete={async (d) => {
            await deleteDraft(d.id);
            await loadSaved();
            flash(d.path ? '고친 내용을 지웠어요. 블로그 글은 그대로예요.' : '임시 저장을 지웠어요');
          }}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'place' && placeInput && (
        <PlaceSheet
          places={places.map((p) => (p.kind === 'series' ? { ...p, seriesOrder: comingOrder(p, seriesPosts(), true) } : p))}
          current={currentPlace?.id}
          input={placeInput}
          onPick={(p) => {
            placeAt(p);
            // 시리즈 글로 보이는데도 직접 분류를 골랐으면, 발행할 때 저절로 들어가지 않게 적어 둡니다.
            const m = metaRef.current;
            if (p.kind === 'category' && seriesFor(m, seriesPosts())) setMeta({ extra: withSeries(m.extra, undefined, undefined, true) });
            leavePanel();
            flash(p.kind === 'series' ? `${p.label} ${p.seriesOrder ?? ''}번째로 놓았어요.`.replace(' 번째', '번째') : `${p.label}에 놓았어요.`);
          }}
          onApply={applyProposal}
          onClose={leavePanel}
        />
      )}

      {panel === 'thumb' && (
        <ThumbSheet
          meta={meta}
          slug={slug}
          body={() => (editorRef.current ? docToMarkdown(editorRef.current.getJSON()) : initial.body)}
          own={draft.current.doodle}
          art={art}
          draftId={draft.current.id}
          onPhoto={(photo) => setMeta({ photo })}
          onError={flash}
          onClose={leavePanel}
          onPick={(d, entry) => {
            draft.current = { ...draft.current, doodle: { name: d.name, entry } };
            setMeta({ motif: d.name, color: d.color ?? metaRef.current.color });
            leavePanel();
            flash('썸네일을 정했어요. 발행할 때 글과 함께 올라가요');
          }}
        />
      )}

      {mapEdit && <MapSheet key={mapEdit.pos} source={mapEdit.source} context={mapEdit.context} postTitle={meta.title} onChange={writeMap} onClose={() => closeMap()} />}
      {mapAI && <MapAISheet target={mapAI.target} title={meta.title} onInsert={insertAIMap} onClose={() => setMapAI(null)} />}
      {panel === 'sketch' && sketch && <SketchSheet target={sketch.target} title={meta.title} onInsert={insertSketch} onClose={() => (setPanel(null), setSketch(null))} />}

      {panel === 'history' && (
        <Sheet title="지난 판" onClose={() => setPanel(null)}>
          <p className={s.hint}>5분마다, 그리고 {keyLabel('⌘S')} 를 누를 때 남겨요. 고르면 그 판으로 돌아가고 지금 판도 남겨 둬요.</p>
          {snaps.length === 0 && <p className="faint">아직 남은 판이 없어요.</p>}
          <ul className={s.snaps}>
            {snaps.map((sn) => (
              <li key={sn.id}>
                <button type="button" onClick={() => restore(sn)}>
                  <b>{new Date(sn.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</b>
                  {sn.label && <span className={s.tag}>{sn.label}</span>}
                  <span className="faint">{sn.body.replace(/\s+/g, ' ').slice(0, 60)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}

      {panel === 'source' && (
        <Sheet title="마크다운 원문" onClose={() => setPanel(null)} wide>
          <p className={s.hint}>편집기로 다루기 어려운 것을 여기서 바로 고칠 수 있어요. 적용하면 지금 판은 지난 판에 남겨요.</p>
          <textarea className={clsx(s.code, s.source)} value={source} onChange={(e) => setSource(e.target.value)} spellCheck={false} aria-label="마크다운 원문" />
          {sourceErr && <p className={clsx(s.callout, s.bad)}>{sourceErr}</p>}
          <div className={s.row}>
            <button type="button" className={s.primary} onClick={applySource}>
              적용
            </button>
            <button type="button" onClick={() => navigator.clipboard?.writeText(source).then(() => flash('복사했어요'))}>
              복사
            </button>
            <button type="button" onClick={exportMd}>.md 파일로 저장</button>
          </div>
        </Sheet>
      )}

      {panel === 'help' && (
        <Sheet title="단축키와 쓰는 법" onClose={() => setPanel(null)}>
          <ShortcutHelp />
        </Sheet>
      )}

      {toast && (
        <Toast>{toast}</Toast>
      )}
    </div>
  );

  function startReviseOpen() {
    // 패널만 열고, 이미 제안이 있으면 그대로 보여 줍니다.
    setPanel('revise');
    const ed = editorRef.current;
    const r = ed && revisionKey.getState(ed.state);
    if (!r?.items.length && run.phase === 'idle') {
      if (!skill) setRun({ phase: 'idle' });
    }
  }
}
