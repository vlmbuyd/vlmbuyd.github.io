import { INK, PAPER, PENCILS, type PencilName } from '@/lib/palette';

/**
 * 스터디 노트의 장 카드 오른쪽에 놓는 작은 그림.
 * 물건 하나를 납작한 면과 가는 윤곽선으로만 그립니다. 색은 시리즈 색 하나에 종이색과 흙색을 곁들입니다.
 */
export type ChapterArtName =
  | 'stack'
  | 'chain'
  | 'loop'
  | 'shield'
  | 'spaces'
  | 'funnel'
  | 'blueprint'
  | 'trays'
  | 'lanes'
  | 'gears'
  | 'plug'
  | 'notebook'
  | 'globe';

const line = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const clay = PENCILS.clay;
const oat = PENCILS.oat;

function gear(cx: number, cy: number, r: number, teeth: number, turn = 0) {
  const points: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = ((i + 0.5) / (teeth * 2)) * Math.PI * 2 + turn;
    const rr = i % 2 ? r : r + 9;
    const spread = Math.PI / (teeth * 2.6);
    for (const d of [-spread, spread]) points.push(`${(cx + rr * Math.cos(a + d)).toFixed(1)},${(cy + rr * Math.sin(a + d)).toFixed(1)}`);
  }
  return points.join(' ');
}

const scenes: Record<ChapterArtName, (c: string) => React.ReactNode> = {
  stack: (c) => (
    <>
      <rect x="64" y="58" width="104" height="72" rx="8" fill={oat} {...line} />
      <rect x="78" y="44" width="104" height="72" rx="8" fill={PAPER} {...line} />
      <rect x="92" y="30" width="104" height="72" rx="8" fill={c} {...line} />
      <path d="M112 54h30m-30 14h50m-50 14h22" {...line} />
    </>
  ),
  chain: (c) => (
    <>
      <rect x="40" y="56" width="70" height="44" rx="22" fill="none" stroke={INK} strokeWidth="18" />
      <rect x="40" y="56" width="70" height="44" rx="22" fill="none" stroke={PAPER} strokeWidth="12" />
      <rect x="130" y="56" width="70" height="44" rx="22" fill="none" stroke={INK} strokeWidth="18" />
      <rect x="130" y="56" width="70" height="44" rx="22" fill="none" stroke={oat} strokeWidth="12" />
      <rect x="86" y="62" width="68" height="32" rx="16" fill="none" stroke={INK} strokeWidth="18" />
      <rect x="86" y="62" width="68" height="32" rx="16" fill="none" stroke={c} strokeWidth="12" />
    </>
  ),
  loop: (c) => (
    <>
      <path d="M120 26a54 54 0 1 1-50 34" fill="none" stroke={INK} strokeWidth="18" strokeLinecap="round" />
      <path d="M120 26a54 54 0 1 1-50 34" fill="none" stroke={c} strokeWidth="12" strokeLinecap="round" />
      <path d="M52 50l20 4 4-21" fill={c} {...line} />
      <path d="M104 62h32l-10 18 10 18h-32l10-18Z" fill={PAPER} {...line} />
      <path d="M112 92h16" {...line} stroke={clay} strokeWidth="4" />
    </>
  ),
  shield: (c) => (
    <>
      <path d="M120 22l52 18v34c0 34-24 56-52 66-28-10-52-32-52-66V40Z" fill={c} {...line} />
      <path d="M120 34l40 14v26c0 26-18 44-40 52Z" fill={PAPER} opacity=".5" />
      <path d="M96 80l16 16 32-34" fill="none" {...line} strokeWidth="6" />
    </>
  ),
  spaces: (c) => (
    <>
      <circle cx="98" cy="80" r="46" fill={PAPER} {...line} />
      <circle cx="146" cy="80" r="46" fill={c} {...line} />
      <path d="M122 41a46 46 0 0 1 0 78 46 46 0 0 1 0-78Z" fill={clay} {...line} />
    </>
  ),
  funnel: (c) => (
    <>
      <path d="M62 40h116l-42 48v32l-32 14V88Z" fill={c} {...line} />
      <ellipse cx="120" cy="40" rx="58" ry="10" fill={PAPER} {...line} />
      <circle cx="96" cy="22" r="7" fill={oat} {...line} />
      <circle cx="122" cy="14" r="7" fill={clay} {...line} />
      <circle cx="146" cy="24" r="7" fill={PAPER} {...line} />
      <circle cx="120" cy="148" r="7" fill={clay} {...line} />
    </>
  ),
  blueprint: (c) => (
    <>
      <rect x="44" y="26" width="152" height="108" rx="6" fill={PAPER} {...line} />
      <path d="M44 52h152M44 78h152M44 104h152M72 26v108m28-108v108m28-108v108m28-108v108m28-108v108" stroke={INK} strokeWidth="1" opacity=".25" />
      <path d="M72 52h56v26h28v26H72Z" fill={c} {...line} />
      <path d="M150 34l38 38h-38Z" fill={oat} {...line} />
    </>
  ),
  trays: (c) => (
    <>
      {[44, 100, 156].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 92h40l-6 30h-28Z`} fill={[oat, PAPER, c][i]} {...line} />
        </g>
      ))}
      <circle cx="64" cy="76" r="14" fill={clay} {...line} />
      <rect x="107" y="62" width="26" height="26" rx="4" fill={c} {...line} />
      <path d="M176 58l16 30h-32Z" fill={PAPER} {...line} />
    </>
  ),
  lanes: (c) => (
    <>
      <path d="M40 58h160M40 104h160" {...line} stroke={oat} />
      <path d="M120 36v92" {...line} stroke={oat} strokeDasharray="4 8" />
      {[
        [62, 58, oat],
        [98, 58, c],
        [150, 58, c],
        [78, 104, PAPER],
        [168, 104, clay],
      ].map(([x, y, fill]) => (
        <circle key={`${x}${y}`} cx={x as number} cy={y as number} r="11" fill={fill as string} {...line} />
      ))}
      <path d="M196 104V76l22 8-22 8" fill={c} {...line} />
    </>
  ),
  gears: (c) => (
    <>
      <polygon points={gear(96, 84, 38, 9)} fill={c} {...line} />
      <circle cx="96" cy="84" r="13" fill={PAPER} {...line} />
      <polygon points={gear(160, 60, 26, 7, 0.22)} fill={oat} {...line} />
      <circle cx="160" cy="60" r="9" fill={PAPER} {...line} />
    </>
  ),
  plug: (c) => (
    <>
      <path d="M30 84h44" {...line} stroke={oat} strokeWidth="6" />
      <rect x="70" y="60" width="42" height="48" rx="8" fill={c} {...line} />
      <path d="M112 72h18m-18 24h18" {...line} stroke={oat} strokeWidth="6" />
      <rect x="150" y="50" width="60" height="68" rx="12" fill={PAPER} {...line} />
      <path d="M168 72h8m-8 24h8" {...line} strokeWidth="6" stroke={clay} />
    </>
  ),
  notebook: (c) => (
    <>
      <path d="M120 40q-30-14-70-8v92q40-6 70 8Z" fill={PAPER} {...line} />
      <path d="M120 40q30-14 70-8v92q-40-6-70 8Z" fill={oat} {...line} />
      <path d="M66 54q24-2 40 4m-40 16q24-2 40 4m-40 16q22-2 34 3" {...line} strokeWidth="1.6" opacity=".6" />
      <path d="M160 24v52l-10-8-10 8V28Z" fill={c} {...line} />
    </>
  ),
  globe: (c) => (
    <>
      <circle cx="118" cy="82" r="50" fill={c} {...line} />
      <ellipse cx="118" cy="82" rx="22" ry="50" fill="none" {...line} />
      <path d="M68 82h100M76 56h84M76 108h84" {...line} />
      <ellipse cx="118" cy="82" rx="80" ry="22" fill="none" stroke={PAPER} strokeWidth="3" transform="rotate(-18 118 82)" strokeDasharray="6 7" />
      <path d="M186 48l22-8-8 22-4-10Z" fill={PAPER} {...line} />
    </>
  ),
};

export default function ChapterArt({ name, color }: { name: ChapterArtName; color?: string }) {
  const tone = PENCILS[(color as PencilName) ?? 'blue'] ?? PENCILS.blue;
  return (
    <svg viewBox="0 0 240 160" aria-hidden="true">
      {scenes[name](tone)}
    </svg>
  );
}
