/**
 * 썸네일과 활동 그림의 틀.
 * - 구도(낙서를 어디에, 얼마나 크게, 얼마나 기울여 놓는지)를 계산하는 함수는 사이트 컴포넌트와 SVG 문자열 그리기가 함께 씁니다.
 *   그래서 글 목록의 카드, 편집기 미리보기, 파일로 뽑은 그림이 늘 같은 자리에 같은 기울기로 나옵니다.
 * - 같은 글(seed)은 항상 같은 구도와 색이 나옵니다.
 */
import { CATEGORY_PENCIL, COMPOSITION, INK, MIX, PAPER, PENCILS, STROKE, THEMES, THUMB_SIZES, type PencilName, type ThemeName } from '../tokens';
import { blobPath, hash, pick, rng } from './hash';
import { doodleGroup, type DoodlePaint, type Stroke } from './doodle';
import { NIGHT, RAISED_PAPER, type Look } from './rules';
import { PAPER_GRAIN, PENCIL_FILTERS, cssMix, esc, hexMix } from './pencil';

export type ThumbShape = keyof typeof THUMB_SIZES;

/** 썸네일의 색 조합. 바탕 번짐(bg), 칠(tint), 결(look) */
export type ArtColors = { bg: string; tint: string; seed: string; look: Look };

/**
 * 글 종류와 id 로 썸네일 색을 고릅니다. 색을 정하지 않으면 글 종류의 색연필 후보에서 id 로 항상 같은 색을 고릅니다.
 * r 을 넘기면 그 난수를 이어서 씁니다(블로그가 낙서를 먼저 고른 뒤 같은 난수로 색을 고를 때).
 */
export function artColors(o: { seed: string; kind: string; color?: string; look?: Look }, r: () => number = rng(o.seed)): ArtColors {
  const pencils = CATEGORY_PENCIL[o.kind] ?? CATEGORY_PENCIL.article;
  const colorName = (o.color && o.color in PENCILS ? o.color : pick(pencils, r)) as PencilName;
  const tintOptions = (Object.keys(PENCILS) as PencilName[]).filter((n) => n !== colorName && n !== 'oat');
  const tintName = pick(tintOptions, r);
  // 개인 노트와 감상은 색연필 종이, 블로그에 올린 글과 프로젝트는 밤하늘. 한 목록 안에서 두 결을 섞지 않습니다.
  const look = o.look ?? (o.kind === 'note' || o.kind === 'review' ? 'paper' : 'night');
  return { look, bg: o.color?.startsWith('#') ? o.color : PENCILS[colorName], tint: PENCILS[tintName], seed: o.seed };
}

const f = (n: number) => Number(n.toFixed(1));

/** 200 x 200 낙서를 (cx, cy) 가운데에 scale 배로, rot 도 기울여 놓는 변환 */
export const placeDoodle = (cx: number, cy: number, scale: number, rot: number) =>
  `translate(${f(cx - 100 * scale)} ${f(cy - 100 * scale)}) rotate(${rot.toFixed(1)} ${f(100 * scale)} ${f(100 * scale)}) scale(${scale.toFixed(3)})`;

/** 로고(200 x 200)를 size 크기로 (cx, cy) 가운데에 놓는 변환. 로고는 낙서의 절반만 기울입니다. */
const placeLogo = (cx: number, cy: number, size: number, rot: number) =>
  `translate(${f(cx - size / 2)} ${f(cy - size / 2)}) rotate(${(rot / 2).toFixed(1)} ${f(size / 2)} ${f(size / 2)}) scale(${(size / 200).toFixed(3)})`;

export type Dust = { x: number; y: number; o: number; d: number };
export type PencilMark = { x: number; y: number; kind: number; s: number };

/** 밤하늘 카드: 가운데에서 살짝 비켜 앉은 낙서, 빛이 번지는 자리, 흩날리는 먼지 */
export function nightLayout(seed: string, shape: ThumbShape) {
  const c = COMPOSITION.night;
  const [W, H] = THUMB_SIZES[shape];
  const r = rng(seed + shape);
  const unit = Math.min(W, H);
  const cx = W / 2 + (r() - 0.5) * W * c.jitterX;
  const cy = H / 2 + (r() - 0.5) * H * c.jitterY;
  const scale = (unit * c.scale) / 200;
  const rot = (r() - 0.5) * c.tilt;
  const gx = c.glow.x[0] + r() * (c.glow.x[1] - c.glow.x[0]);
  const gy = c.glow.y[0] + r() * (c.glow.y[1] - c.glow.y[0]);
  const dust: Dust[] = Array.from({ length: c.dust }, () => ({ x: r() * W, y: r() * H, o: 0.12 + r() * 0.26, d: 0.45 + r() * 0.76 }));
  return { W, H, gx, gy, dust, transform: placeDoodle(cx, cy, scale, rot), logoTransform: placeLogo(cx, cy, unit * c.logo, rot) };
}

/** 색연필 종이 카드: 빗금 덩어리 위의 낙서와 여백의 연필 자국 셋 */
export function paperLayout(seed: string, shape: ThumbShape) {
  const c = COMPOSITION.paper;
  const [W, H] = THUMB_SIZES[shape];
  const r = rng(seed + shape);
  const unit = Math.min(W, H);
  const cx = W / 2 + (r() - 0.5) * W * c.jitterX;
  const cy = H * (shape === 'cover' ? c.coverY : 0.5) + (r() - 0.5) * H * c.jitterY;
  const b = c.blob;
  const blob = blobPath(cx + (r() - 0.5) * unit * b.jitterX, cy + (r() - 0.5) * unit * b.jitterY, unit * b.rx, unit * b.ry, r, b.points);
  const scale = (unit * (shape === 'cover' ? c.coverScale : c.scale)) / 200;
  const rot = (r() - 0.5) * c.tilt;
  const marks: PencilMark[] = Array.from({ length: c.marks }, () => {
    const side = r() > 0.5 ? 1 : -1;
    return { x: W / 2 + side * (unit * 0.42 + r() * W * 0.12), y: H * (0.18 + r() * 0.64), kind: Math.floor(r() * 3), s: 4 + r() * 4 };
  });
  return { W, H, blob, blobOpacity: b.opacity, marks, transform: placeDoodle(cx, cy, scale, rot), logoTransform: placeLogo(cx, cy, unit * c.logo, rot) };
}

/** 글 머리처럼 바탕 없이 놓는 그림: 가운데에 크게, 살짝만 기울여 */
export function bareLayout(seed: string, shape: ThumbShape) {
  const c = COMPOSITION.bare;
  const [W, H] = THUMB_SIZES[shape];
  const r = rng(seed + shape);
  const unit = Math.min(W, H);
  const rot = (r() - 0.5) * c.tilt;
  const scale = (unit * c.scale) / 200;
  return { W, H, transform: placeDoodle(W / 2, H / 2, scale, rot), logoTransform: placeLogo(W / 2, H / 2, unit * c.logo, rot) };
}

/** 단색 카드: 바탕은 한 색으로만 칠하고, 낙서는 가운데에 작게 살짝 기울여 놓습니다. */
export function solidLayout(seed: string, shape: ThumbShape) {
  const c = COMPOSITION.solid;
  const [W, H] = THUMB_SIZES[shape];
  const r = rng(seed + shape + 'solid');
  const unit = Math.min(W, H);
  const rot = (r() - 0.5) * c.tilt;
  const scale = (unit * c.scale) / 200;
  return { W, H, transform: placeDoodle(W / 2, H / 2, scale, rot), logoTransform: placeLogo(W / 2, H / 2, unit * c.logo, rot) };
}

/** 단색 카드의 바탕색. 글의 색연필을 먹으로 한 톤 눌러 칠합니다. */
export const solidBg = (art: ArtColors) => (/^#[0-9a-f]{6}$/i.test(art.bg) ? hexMix(art.bg, INK, MIX.solidBg) : art.bg);

/** 연필 자국 하나를 SVG 조각으로. 사이트 컴포넌트도 같은 경로를 씁니다. */
export function markPath(m: PencilMark): { d?: string; dot?: { cx: number; cy: number; r: number } } {
  if (m.kind === 0) return { d: `M${f(m.x - m.s)} ${f(m.y)} L${f(m.x + m.s)} ${f(m.y)} M${f(m.x)} ${f(m.y - m.s)} L${f(m.x)} ${f(m.y + m.s)}` };
  if (m.kind === 1) return { dot: { cx: f(m.x), cy: f(m.y), r: f(m.s * 0.35) } };
  return { d: `M${f(m.x - m.s)} ${f(m.y + m.s * 0.6)} Q${f(m.x)} ${f(m.y - m.s)} ${f(m.x + m.s)} ${f(m.y + m.s * 0.4)}` };
}

/** 칠 색 정하기 */
export const NIGHT_PAINT: DoodlePaint = { ink: NIGHT.ink, paper: NIGHT.paper, tint: NIGHT.tint, accent: NIGHT.accent, weight: NIGHT.weight, offset: NIGHT.offset };

export function paperPaint(art: ArtColors): DoodlePaint {
  return { ink: INK, paper: PAPER, tint: art.tint, accent: INK, weight: STROKE.paper, offset: STROKE.offset.paper };
}

/**
 * 바탕 없이 놓는 낙서의 칠. 선은 화면 글자색, 종이는 한 단계 밝은 먹색, 칠은 색연필을 바탕에 섞은 색.
 * site 면 테마를 따르는 CSS 변수로, 아니면 그 테마의 색을 굳혀 돌려줍니다.
 */
export function barePaint(art: ArtColors, theme: 'site' | ThemeName = 'site'): DoodlePaint {
  const night = art.look !== 'paper';
  const t = theme === 'site' ? undefined : THEMES[theme];
  const ink = t ? t.text : 'var(--text)';
  const bg = t ? t.bg : 'var(--bg)';
  const mix = t ? hexMix : cssMix;
  return {
    ink,
    paper: t ? t.paperRaised : RAISED_PAPER,
    tint: night ? mix(art.bg, bg, MIX.bareTint) : art.tint,
    accent: night ? mix(art.bg, ink, MIX.bareAccent) : ink,
    weight: night ? STROKE.night : STROKE.paper,
    offset: night ? STROKE.offset.night : STROKE.offset.paper,
  };
}

/** 활동 그림의 칠. 흑연색 선, 한 단계 밝은 먹색 종이, 포인트 파랑 칠 */
export function activityPaint(theme: 'site' | ThemeName = 'site', size: 'list' | 'detail' = 'list'): DoodlePaint {
  const t = theme === 'site' ? undefined : THEMES[theme];
  const ink = t ? t.graphite : 'var(--graphite)';
  return {
    ink,
    paper: t ? t.paperRaised : RAISED_PAPER,
    tint: t ? t.accent : 'var(--accent)',
    accent: ink,
    weight: size === 'list' ? STROKE.activity : STROKE.activityDetail,
    offset: STROKE.offset.doodle,
  };
}

export type ThumbOptions = {
  strokes: Stroke[];
  /** 글 id(파일 이름). 같은 글은 항상 같은 배치와 색이 나옵니다. */
  seed: string;
  category?: string;
  color?: string;
  tags?: string[];
  look?: Look;
  shape?: ThumbShape;
  /** 글 상세 머리처럼 바탕 없이 그림만. 선 색은 화면 테마를 따릅니다. */
  bare?: boolean;
  /** 색연필 한 색만 칠한 바탕 위의 같은 그림. 글씨와 나란히 놓는 작은 자리에 씁니다. */
  solid?: boolean;
  /** 연필 필터 정의까지 넣어 파일 하나로도 보이게 합니다. 사이트 안에서는 false 로 둡니다. */
  standalone?: boolean;
  /** standalone 으로 바탕 없는 그림을 뽑을 때의 화면 테마. 기본은 어두운 화면 */
  theme?: ThemeName;
  title?: string;
};

/** 사이트의 Thumbnail 컴포넌트와 같은 그림을 SVG 문자열로 만듭니다. */
export function thumbnailSvg(o: ThumbOptions): string {
  const shape = o.shape ?? 'card';
  const kind = o.category ?? 'article';
  const art = artColors({ seed: o.seed, kind, color: o.color, look: o.look ?? (kind === 'study' || kind === 'review' ? 'paper' : 'night') });
  const [W, H] = THUMB_SIZES[shape];
  const label = o.title ? ` role="img" aria-label="${esc(o.title)}"` : ' aria-hidden="true"';
  const defs = o.standalone ? `<defs>${PENCIL_FILTERS}${PAPER_GRAIN}</defs>` : '';
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"${label}>${defs}`;

  if (o.bare) {
    const L = bareLayout(art.seed, shape);
    const theme = o.standalone ? (o.theme ?? 'dark') : 'site';
    const g = doodleGroup(o.strokes, barePaint(art, theme), L.transform);
    return `${open}${theme !== 'site' ? `<rect width="${W}" height="${H}" fill="${THEMES[theme].bg}"/>` : ''}${g}</svg>`;
  }

  if (o.solid) {
    const L = solidLayout(art.seed, shape);
    const g = doodleGroup(o.strokes, paperPaint(art), L.transform);
    return `${open}<rect width="${W}" height="${H}" fill="${solidBg(art)}"/>${g}</svg>`;
  }

  if (art.look === 'paper') {
    const L = paperLayout(art.seed, shape);
    const markSvg = L.marks
      .map(markPath)
      .map((m) => (m.d ? `<path d="${m.d}"/>` : `<circle cx="${m.dot!.cx}" cy="${m.dot!.cy}" r="${m.dot!.r}" fill="${INK}"/>`))
      .join('');
    const g = doodleGroup(o.strokes, paperPaint(art), L.transform);
    const grain = o.standalone ? `<rect width="${W}" height="${H}" filter="url(#paper-grain)"/>` : '';
    return `${open}<rect width="${W}" height="${H}" fill="${art.bg}"/><path d="${L.blob}" fill="url(#hatch)" opacity="${L.blobOpacity}" filter="url(#pencil)"/><g filter="url(#pencil)" stroke="${INK}" stroke-width="${STROKE.mark}" stroke-linecap="round" fill="none">${markSvg}</g>${g}${grain}</svg>`;
  }

  const L = nightLayout(art.seed, shape);
  const [s0, s1, s2] = COMPOSITION.night.glow.stops;
  const id = `glow-${hash(art.seed + shape).toString(36)}`;
  const g = doodleGroup(o.strokes, NIGHT_PAINT, L.transform);
  return `${open}<defs><radialGradient id="${id}" cx="${f(L.gx)}%" cy="${f(L.gy)}%" r="95%"><stop offset="0" stop-color="${art.bg}" stop-opacity="${s0}"/><stop offset="0.55" stop-color="${art.bg}" stop-opacity="${s1}"/><stop offset="1" stop-color="${art.bg}" stop-opacity="${s2}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${NIGHT.bg}"/><rect width="${W}" height="${H}" fill="url(#${id})"/><g fill="${NIGHT.ink}">${L.dust.map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.d)}" opacity="${f(p.o * 100) / 100}"/>`).join('')}</g>${g}</svg>`;
}

export type ActivityOptions = {
  strokes: Stroke[];
  /** list: 활동 목록의 작은 그림(굵게), detail: 활동 상세 머리 그림 */
  size?: 'list' | 'detail';
  /** site: 화면 테마를 따름. dark, light: 색을 굳혀 파일 하나로 */
  theme?: 'site' | ThemeName;
  title?: string;
};

/** 사이트의 ActivityMark(낙서로 그린 활동 그림)와 같은 그림을 SVG 문자열로 만듭니다. */
export function activitySvg(o: ActivityOptions): string {
  const theme = o.theme ?? 'site';
  const label = o.title ? ` role="img" aria-label="${esc(o.title)}"` : ' aria-hidden="true"';
  const standalone = theme !== 'site';
  const defs = standalone ? `<defs>${PENCIL_FILTERS}</defs><rect width="200" height="200" fill="${THEMES[theme].bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"${label}>${defs}${doodleGroup(o.strokes, activityPaint(theme, o.size))}</svg>`;
}
