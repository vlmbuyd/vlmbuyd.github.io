/**
 * 이야기 여섯 장의 연필 그림. 목도리를 두른 작은 사람이 장마다 다른 자리에 앉아 있습니다.
 * 획은 적은 순서대로 그려지고, 색은 선이 지나간 뒤에 스며듭니다. 움직임은 story.module.css 에 있습니다.
 */
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { LINE, n, sparkle, tones, type Tone } from '@/components/sketch/PencilStroke';
import { SITTER } from '@/components/sketch/sitterParts';
import { vars } from '@/lib/css';
import s from './story.module.css';

/** [획, 굵기, 칠, 움직임] */
type Item = [d: string, w?: number, fill?: Tone | null, motion?: string];

/** 한 무리의 획. at 은 자리, k 는 크기이고 from 번째 획부터 이어서 그립니다. */
function Draw({ items, from = 0, at = [0, 0], k = 1, flip, className }: { items: Item[]; from?: number; at?: [number, number]; k?: number; flip?: boolean; className?: string }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${flip ? -k : k} ${k})`} className={className}>
      {items.map(([d, w = 1, fill, motion], i) => (
        <g key={i} className={motion && s[motion]} style={vars({ '--i': from + i })}>
          {fill && <path className={clsx(tones[fill], s.wash)} d={d} transform={`translate(${n(3 / k)} ${n(2 / k)})`} />}
          <path className={s.stroke} d={d} pathLength={1} strokeWidth={((LINE * w) / k).toFixed(2)} />
        </g>
      ))}
    </g>
  );
}

const face: Item[] = [[SITTER.face, 0.9, 'paper'], [SITTER.hair, 0.9, 'ink'], [SITTER.strays, 0.8], [SITTER.eye, 0.9]];
/** 무릎을 세우고 앉은 작은 사람. 손에 든 것만 바꿔 끼웁니다. */
const sitting = (prop: Item[], hand: string = SITTER.handLaptop): Item[] => [
  [SITTER.body, 1, 'paper'],
  [SITTER.leg, 1, 'paper'],
  [SITTER.shoe, 0.9, 'paper'],
  ...face,
  [SITTER.scarf, 1, 'ochre'],
  [SITTER.scarfEnd, 0.9, 'ochre'],
  ...prop,
  [hand, 0.85, 'paper'],
  [SITTER.arm, 1, 'paper'],
];
const LAPTOP: Item[] = [[SITTER.keys, 0.9, 'paper'], [SITTER.lid, 0.9, 'blue']];
const BOOK: Item[] = [['M88 -64L69 -80L79 -88L98 -72Z', 0.9, 'paper'], ['M88 -64L110 -78L120 -86L98 -72Z', 0.9, 'paper']];
const PAD: Item[] = [['M80 -58L122 -62L130 -74L90 -71Z', 0.9, 'paper'], ['M95 -72L108 -92L112 -90L99 -70L94 -68Z', 0.8, 'ochre']];

/** 마주 보고 선 사람. 발밑 가운데가 (0, 0)입니다. */
const standing = (hair: string, coat: Tone, extra: Item[] = []): Item[] => [
  ['M-7 -14L-7 -1L-12 0M7 -14L7 -1L12 0', 1],
  ['M-17 -13C-20 -40 -15 -60 0 -62C15 -60 20 -40 17 -13Z', 1, coat],
  ['M-15 -78C-16 -97 16 -97 15 -78C15 -58 -15 -58 -15 -78Z', 1, 'paper'],
  [hair, 0.9, 'ink'],
  ['M-6 -75V-73M6 -75V-73M-3 -68Q0 -66 3 -68', 0.9],
  ...extra,
];
const HAIRS = {
  mine: 'M-16 -76C-20 -99 18 -100 16 -76C12 -80 9 -83 7 -87C2 -82 -7 -81 -11 -83C-13 -81 -15 -79 -16 -76Z',
  bob: 'M-17 -64C-22 -101 22 -101 17 -64C13 -66 14 -78 12 -84C4 -82 -6 -83 -12 -86C-14 -78 -13 -66 -17 -64Z',
  short: 'M-15 -80C-17 -99 17 -99 15 -80C8 -87 -8 -87 -15 -80Z',
  bun: 'M-15 -78C-17 -92 -8 -95 -5 -95C-9 -106 9 -106 5 -95C8 -95 17 -92 15 -78C8 -88 -8 -88 -15 -78Z',
  curl: 'M-15 -76C-24 -82 -18 -93 -12 -92C-10 -101 2 -101 4 -96C12 -100 20 -91 16 -86C22 -80 18 -75 15 -76C10 -86 -8 -88 -15 -76Z',
};
const me = (extra: Item[] = []) =>
  standing(HAIRS.mine, 'paper', [['M-13 -99L-17 -105M2 -96L4 -103', 0.8], ['M-15 -63C-10 -67 10 -67 15 -63C17 -57 12 -54 0 -54C-12 -54 -17 -57 -15 -63Z', 0.9, 'ochre'], ['M4 -55L12 -56C14 -48 14 -42 13 -36L5 -35C6 -43 6 -49 4 -55Z', 0.9, 'ochre'], ...extra]);

const ground = (y = 402): Item => [`M14 ${y}C120 ${y - 3} 210 ${y + 4} 300 ${y}S440 ${y + 3} 508 ${y - 1}`, 0.9];
const star = (x: number, y: number, r: number): Item => [sparkle(x, y, r), 0.6, 'ochre', 'glint'];

/** 연습장에서 튀어나온 보드게임. 칸을 따라가면 뿔 달린 괴물이 기다립니다. */
const TILES: [number, number, number, Tone][] = [[332, 286, -8, 'paper'], [372, 262, -24, 'blue'], [412, 232, -34, 'paper'], [446, 192, -60, 'clay'], [450, 146, -96, 'paper'], [420, 112, -140, 'sage'], [376, 98, -172, 'paper'], [332, 104, -196, 'ochre']];
const tile = ([x, y, deg, tone]: (typeof TILES)[number]): Item => {
  const a = (deg * Math.PI) / 180;
  const p = (u: number, v: number) => `${n(x + u * Math.cos(a) - v * Math.sin(a))} ${n(y + u * Math.sin(a) + v * Math.cos(a))}`;
  return [`M${p(-18, -14)}L${p(17, -15)}L${p(18, 14)}L${p(-17, 15)}Z`, 0.9, tone];
};
const GAME: Item[] = [
  ...TILES.map(tile),
  ['M240 52C236 84 250 96 272 96C296 96 308 82 302 52C298 32 246 30 240 52Z', 1, 'lavender', 'bob'],
  ['M247 42L240 24L258 34M288 34L304 23L298 43', 0.9, null, 'bob'],
  ['M260 58V60M284 58V60M262 74L267 80L272 74L277 80L282 74', 1, null, 'bob'],
  ['M352 270V238L376 246L353 254', 0.9, 'clay'],
  ['M458 300L484 290L494 314L468 325Z', 0.9, 'paper'],
  ['M470 303V304M482 311V312M476 307V308', 1.3],
];

/** 새벽의 세탁실 */
const WASHER: Item[] = [
  ['M318 214C360 211 440 211 478 215C481 270 481 340 478 400L320 401C316 340 316 270 318 214Z', 1.05, 'paper'],
  ['M319 250C370 247 430 248 479 251', 0.9],
  ['M338 232H372', 0.9],
  ['M448 232a7 7 0 1 1 -14 0a7 7 0 1 1 14 0Z', 0.9, 'ochre'],
  ['M450 326a52 52 0 1 1 -104 0a52 52 0 1 1 104 0Z', 1.05, 'blue'],
  ['M360 332C372 318 384 344 398 330S424 318 436 334', 0.9, null, 'spin'],
  ['M376 306C388 296 400 312 412 304M380 352C392 342 402 358 418 350', 0.9, null, 'spin'],
  ['M396 0C397 30 395 60 396 88', 0.8],
  ['M384 96C382 84 410 84 408 96C410 108 402 112 401 120L391 120C390 112 382 108 384 96Z', 0.9, 'ochre', 'glint'],
  ['M366 92L352 88M426 92L440 88M374 122L364 132M418 122L428 132', 0.8, null, 'glint'],
  ['M344 196a7 7 0 1 1 -14 0a7 7 0 1 1 14 0Z', 0.7, null, 'bob'],
  ['M368 180a5 5 0 1 1 -10 0a5 5 0 1 1 10 0Z', 0.7, null, 'bob'],
];

/** 하루를 도는 워치페이스. 공룡은 멈추지 않고 달립니다. */
const WATCH: Item[] = [
  ['M286 92C290 60 296 34 304 8L392 8C400 34 406 60 410 92', 1, 'clay'],
  ['M286 316C290 348 296 374 304 400L392 400C400 374 406 348 410 316', 1, 'clay'],
  ['M484 204a136 136 0 1 1 -272 0a136 136 0 1 1 272 0Z', 1.15, 'paper'],
  ['M470 204a122 122 0 1 1 -244 0a122 122 0 1 1 244 0Z', 0.8, 'lavender'],
  ['M232 246C270 226 300 250 340 238S430 232 464 246C446 300 400 326 348 326C296 326 250 300 232 246Z', 0.9, 'sage'],
  ['M418 150a20 20 0 1 1 -40 0a20 20 0 1 1 40 0Z', 0.9, 'ochre', 'glint'],
  [sparkle(276, 142, 10), 0.6, 'ochre', 'glint'],
  [sparkle(312, 116, 7), 0.6, 'ochre', 'glint'],
  ['M286 262C292 240 304 226 318 220L320 190C320 178 350 176 364 184L364 200L342 204L343 210L356 212L342 216C344 232 340 246 332 254L334 272L326 272L322 258L312 258L310 272L302 272L302 254C296 254 290 260 286 262Z', 1, 'paper', 'run'],
  ['M332 189V191', 1.3, null, 'run'],
  ['M262 268H276M250 278H270', 0.8, null, 'run'],
  ['M404 254C404 238 416 238 416 254M410 270V240M416 252C424 252 424 246 424 240', 0.9],
  ['M348 90V98M348 310V318M234 204H242M454 204H462', 0.9],
  ['M486 190L498 192L498 216L486 218', 0.9, 'paper'],
];

/** 축제에서 휴대폰을 둘러싼 사람들 */
const PHONE: Item[] = [
  ['M196 34C196 24 204 18 214 18L322 14C332 14 340 20 341 30L350 262C350 272 344 280 334 280L222 284C212 284 205 278 204 268Z', 1.1, 'paper'],
  ['M244 34L292 32', 0.9],
  ['M214 54L330 50L332 128L217 132Z', 0.9, 'sage'],
  ['M230 118C244 96 262 112 280 92S306 84 320 66', 0.8],
  ['M272 100C258 82 262 64 276 64C290 64 294 82 272 100Z', 0.9, 'clay', 'bob'],
  ['M277 78V79', 1.3, null, 'bob'],
  ['M220 152H262M220 170H298M221 196H250M221 214H304M222 240H268', 0.9],
  ['M308 150L330 149L331 168L309 169Z', 0.8, 'ochre'],
  ['M314 194L334 193L335 212L315 213Z', 0.8, 'blue'],
];
const CONFETTI: Item[] = [
  ['M112 96L122 88', 1, null, 'fall'], ['M150 40L156 52', 1, null, 'fall'], ['M396 52L408 46', 1, null, 'fall'], ['M440 110L446 122', 1, null, 'fall'], ['M76 160L88 158', 1, null, 'fall'], ['M462 60L452 70', 1, null, 'fall'],
  star(100, 44, 12), star(424, 180, 10), star(150, 150, 8),
];

/** 마주 앉아 한 공책을 봅니다. 왼쪽은 배우러 온 사람입니다. */
const LEARNER: Item[] = [
  [SITTER.body, 1, 'sage'],
  [SITTER.leg, 1, 'paper'],
  [SITTER.shoe, 0.9, 'paper'],
  [SITTER.face, 0.9, 'paper'],
  ['M66 -108C60 -112 56 -114 53 -118C50 -108 42 -104 38 -101C41 -90 38 -80 33 -72C20 -70 14 -82 17 -104C19 -126 36 -134 50 -132C62 -130 68 -121 66 -108Z', 0.9, 'clay'],
  [SITTER.eye, 0.9],
  ...BOOK,
  [SITTER.handRead, 0.85, 'paper'],
  [SITTER.arm, 1, 'sage'],
];
const NOTES: Item[] = [
  ['M196 40C194 26 204 18 218 18L338 14C352 14 360 22 361 36L364 106C364 120 356 128 342 128L300 130L286 152L274 131L216 132C204 132 198 124 198 112Z', 1, 'paper'],
  ['M222 50a8 8 0 1 1 -1 0M222 66C222 84 226 92 244 92M222 66V104M252 84a8 8 0 1 1 -1 8M224 112a8 8 0 1 1 -1 0', 0.9, null],
  ['M262 92C282 92 286 70 300 70', 0.9],
  ['M308 62a9 9 0 1 1 -1 1', 0.9, 'ochre'],
  ['M322 96L332 108L350 78', 1.3, null, 'bob'],
];
const LEAVES: Item[] = [
  ['M96 60C108 46 124 50 128 62C116 74 102 72 96 60ZM96 60L124 62', 0.8, 'sage', 'fall'],
  ['M430 90C440 76 456 78 460 92C450 102 438 102 430 90ZM430 90L456 92', 0.8, 'ochre', 'fall'],
  ['M150 150C160 140 172 142 176 152C166 162 156 160 150 150Z', 0.8, 'sage', 'fall'],
];

/** 다섯이 쥔 실이 위에서 하나로 묶입니다. */
const X = [66, 162, 258, 354, 450];
const KNOT: Item[] = [
  ['M84 326C120 230 170 190 214 158C250 130 300 130 300 96C300 66 262 62 252 90C240 124 300 140 292 172C284 196 240 190 226 168', 1.15],
  ['M180 322C190 260 206 214 226 168C214 144 224 118 252 120C290 122 296 158 330 176C392 208 420 262 434 326', 1.15],
  ['M258 300C260 260 262 220 260 186', 1.15],
  ['M338 322C330 262 316 214 292 172', 1.15],
  star(120, 90, 13), star(410, 74, 15), star(60, 176, 9), star(468, 190, 9), star(192, 48, 8), star(346, 36, 9),
];
const raise = (dir: 1 | -1, coat: Tone): Item[] => [[`M${12 * dir} -50C${18 * dir} -56 ${16 * dir} -70 ${15 * dir} -80L${21 * dir} -81C${24 * dir} -68 ${26 * dir} -52 ${16 * dir} -38Z`, 0.9, coat]];

type Group = { items: Item[]; at?: [number, number]; k?: number; flip?: boolean };
const SCENES: Group[][] = [
  [{ items: [ground()] }, { items: sitting(PAD), at: [22, 400], k: 2 }, { items: GAME }, { items: [star(200, 60, 11), star(470, 60, 12), star(60, 90, 9)] }],
  [{ items: [ground()] }, { items: WASHER }, { items: sitting(BOOK, SITTER.handRead), at: [24, 400], k: 2 }],
  [{ items: WATCH }, { items: [['M14 402C90 399 150 404 236 401', 0.9]] }, { items: sitting(LAPTOP), at: [16, 400], k: 1.42 }, { items: [['M206 262C214 250 220 246 230 240', 0.8], star(120, 110, 12), star(60, 170, 8)] }],
  [{ items: [ground()] }, { items: PHONE }, { items: standing(HAIRS.bob, 'clay'), at: [70, 400], k: 1.35 }, { items: standing(HAIRS.short, 'sage'), at: [136, 402], k: 1.35 }, { items: me(raise(1, 'paper')), at: [394, 400], k: 1.5 }, { items: standing(HAIRS.bun, 'lavender'), at: [462, 402], k: 1.35 }, { items: CONFETTI }],
  [{ items: [ground()] }, { items: LEARNER, at: [18, 400], k: 1.62 }, { items: sitting([], SITTER.handLaptop), at: [502, 400], k: 1.62, flip: true }, { items: NOTES }, { items: LEAVES }],
  [
    { items: [ground()] },
    { items: standing(HAIRS.short, 'clay', raise(1, 'clay')), at: [X[0], 400], k: 1.3 },
    { items: standing(HAIRS.bob, 'sage', raise(1, 'sage')), at: [X[1], 402], k: 1.3 },
    { items: me(raise(1, 'paper')), at: [X[2] - 20, 400], k: 1.4 },
    { items: standing(HAIRS.curl, 'blue', raise(-1, 'blue')), at: [X[3], 402], k: 1.3 },
    { items: standing(HAIRS.bun, 'lavender', raise(-1, 'lavender')), at: [X[4], 400], k: 1.3 },
    { items: KNOT },
  ],
];

export default function StoryArt({ page }: { page: number }): ReactNode {
  let from = 0;
  return (
    <svg viewBox="0 0 520 420" className={s.art} aria-hidden="true">
      <g filter="url(#pencil)">
        {SCENES[page].map((g, i) => {
          const start = from;
          from += g.items.length;
          return <Draw key={i} from={start} {...g} />;
        })}
      </g>
    </svg>
  );
}
