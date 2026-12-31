import 'server-only';
/**
 * 링크 카드의 그림을 파일로 뽑습니다. 사이트에서 쓰는 그림 컴포넌트를 그대로 그려, 글 목록의 그림과 같은 연필 결이 나옵니다.
 * 작은 카드의 그림은 바탕이 비치는 PNG, 큰 카드의 그림은 용량이 작은 WebP 입니다.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { ReactElement } from 'react';
import ActivityMark from '@/components/ActivityMark';
import Doodle from '@/components/Doodle';
import { LogoDrawing, isLogo, type LogoId } from '@/components/ProjectLogo';
import Thumbnail from '@/components/Thumbnail';
import { bounds, reserveDiagrams } from '@/app/maps/board';
import { ink, type Card } from '@/app/maps/model';
import { readCanvas } from '@/app/maps/read';
import type { PageDrawing } from '@/lib/pages';
import { DOODLES } from '@/lib/doodles';
import { NIGHT_PAINT, barePaint, nightLayout, thumbnailSvg } from '@ds/visuals/thumbnail';
import { PENCIL_FILTERS, hexMix } from '@ds/visuals/pencil';
import { THEMES } from '@ds/tokens';

const T = THEMES.dark;
const kebab = (name: string) => name.replace(/[A-Z]|\d/g, (c) => '-' + c.toLowerCase());
const VARS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'string').map(([k, v]) => ['--' + kebab(k), v as string])),
  '--night-bg': NIGHT_PAINT.paper,
  '--font-sans': 'sans-serif',
};

/** 파일로 뽑는 그림에는 화면의 CSS 변수가 없으므로 값을 적어 넣습니다. */
function solidColors(svg: string) {
  let out = svg;
  for (let i = 0; i < 6 && /var\(|color-mix\(/.test(out); i++) {
    out = out
      .replace(/var\((--[\w-]+)(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (_, name: string, other?: string) => VARS[name] ?? other ?? T.text)
      .replace(/color-mix\(in srgb, (#[\da-f]{6}) (\d+)%, (#[\da-f]{6})\)/gi, (_, a: string, n: string, b: string) => hexMix(a, b, Number(n) / 100));
  }
  // 로고 파일은 그림 안에 담습니다.
  return out.replace(/(?:xlink:)?href="(\/brand\/[\w.-]+\.svg)"/g, (_, file: string) =>
    `href="data:image/svg+xml;base64,${readFileSync(path.join(process.cwd(), 'public', file)).toString('base64')}"`);
}

async function markup(node: ReactElement) {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const html = renderToStaticMarkup(node);
  const svg = html.slice(html.indexOf('<svg'), html.lastIndexOf('</svg>') + 6);
  return solidColors(svg);
}

/** 그림 조각을 연필 결과 함께 한 장으로 묶습니다. */
const sheet = (width: number, height: number, inner: string, scale: number) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width * scale}" height="${height * scale}"><defs>${PENCIL_FILTERS}</defs>${inner}</svg>`);
const put = (svg: string, x: number, y: number, w: number, h: number) =>
  svg.replace(/^<svg[^>]*?(viewBox="[^"]+")[^>]*>/, (_, box: string) => `<svg ${box} x="${x}" y="${y}" width="${w}" height="${h}">`);

/** 카드 자리와 연결만 남긴 지도의 밑그림 */
function mapSketch(id: string, W: number, H: number) {
  const raw = readCanvas(id);
  const nodes = reserveDiagrams(raw.nodes.map((n) => ({ ...n, inset: 0, html: '', plain: '' })) as Card[]);
  const b = bounds(nodes);
  const k = Math.min((W - 40) / b.width, (H - 32) / b.height);
  const at = (n: Card) => ({ x: (n.x - b.x) * k + (W - b.width * k) / 2, y: (n.y - b.y) * k + (H - b.height * k) / 2, w: n.width * k, h: n.height * k });
  const spot = new Map(nodes.map((n) => [n.id, at(n)]));
  const color = (n: { color?: string }) => solidColors(ink(n.color));
  const f = (n: number) => n.toFixed(1);
  const lines = raw.edges.map((e) => {
    const p = spot.get(e.fromNode)!;
    const q = spot.get(e.toNode)!;
    return `<path d="M${f(p.x + p.w / 2)} ${f(p.y + p.h / 2)}L${f(q.x + q.w / 2)} ${f(q.y + q.h / 2)}" stroke="${T.text3}" stroke-width="1.3"/>`;
  });
  const cards = [...nodes].sort((a, c) => Number(c.type === 'group') - Number(a.type === 'group')).map((n) => {
    const r = spot.get(n.id)!;
    const group = n.type === 'group';
    return `<rect x="${f(r.x)}" y="${f(r.y)}" width="${f(r.w)}" height="${f(r.h)}" rx="${f(Math.min(5, r.h / 4))}" fill="${group ? 'none' : T.surface}" stroke="${color(n)}" stroke-width="1.4"${group ? ' stroke-opacity=".5"' : ''}/>` +
      (group ? '' : `<rect x="${f(r.x)}" y="${f(r.y)}" width="${f(r.w)}" height="${f(r.h)}" rx="${f(Math.min(5, r.h / 4))}" fill="${color(n)}" fill-opacity=".3"/>`);
  });
  return `<rect width="${W}" height="${H}" fill="${T.bgSoft}"/><g filter="url(#pencil)" fill="none" stroke-linecap="round">${lines.join('')}${cards.join('')}</g>`;
}

const drawLogo = (id: LogoId, transform?: string) => (
  <g transform={transform} filter="url(#pencil)">
    <LogoDrawing id={id} uid="logo" />
  </g>
);
/** 캡스톤은 활동 그림으로 그 프로젝트의 로고를 씁니다. */
const logoOf = ({ logo, mark }: PageDrawing) => (mark === 'capstone' ? 'ouch' : isLogo(logo) ? logo : undefined);
const nightly = (art: PageDrawing['art'], strokes = DOODLES[art.motif] ?? []) => solidColors(thumbnailSvg({ strokes, seed: art.seed, color: art.bg, look: 'night', shape: 'wide' }));
const over = (svg: string, inner: string) => svg.replace(/<\/svg>$/, () => inner + '</svg>');

/** 작은 카드의 그림. 바탕 없이 그림만 남깁니다. */
export async function smallArt(drawing: PageDrawing) {
  const { art, mark } = drawing;
  const S = 200;
  const logo = logoOf(drawing);
  const svg = mark && !logo
    ? await markup(<ActivityMark slug={mark} motif={art.motif} />)
    : await markup(<svg viewBox={`0 0 ${S} ${S}`}>{logo ? drawLogo(logo) : <Doodle name={art.motif} asGroup {...barePaint(art, 'dark')} />}</svg>);
  return sharp(sheet(S, S, put(svg, 8, 8, S - 16, S - 16), 1.2)).png({ palette: true, quality: 90, effort: 8 }).toBuffer();
}

/** 큰 카드의 그림. 글 목록의 썸네일과 같고, 회고와 감상은 그 글의 사진, 컨셉 맵은 지도의 밑그림입니다. */
export async function coverArt(drawing: PageDrawing) {
  const { art, mark, photo, map } = drawing;
  const [W, H] = [480, 240];
  if (photo?.startsWith('/')) {
    const file = path.join(process.cwd(), 'public', decodeURI(photo));
    return sharp(file).rotate().resize(W * 2, H * 2, { fit: 'cover', position: 'attention' }).webp({ quality: 80 }).toBuffer();
  }
  const logo = logoOf(drawing);
  let inner: string;
  if (map) inner = mapSketch(map, W, H);
  else if (logo) inner = over(nightly(art, []), await markup(<svg viewBox={`0 0 ${W} ${H}`}>{drawLogo(logo, nightLayout(art.seed, 'wide').logoTransform)}</svg>));
  else if (mark) inner = over(nightly(art, []), put(await markup(<ActivityMark slug={mark} motif={art.motif} />), W / 2 - 72, H / 2 - 72, 144, 144));
  else if (art.look === 'night' && art.motif !== 'boostcamp') inner = nightly(art);
  else inner = put(await markup(<Thumbnail art={art} shape="wide" boil="none" />), 0, 0, W, H);
  return sharp(sheet(W, H, inner, 2)).webp({ quality: 80 }).toBuffer();
}
