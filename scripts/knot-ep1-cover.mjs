// knot 시리즈 1편 표지를 그립니다.
// 피그마의 로고 베리에이션 색을 빌리고, 블로그 표지처럼 종이 결과 거친 가장자리를 입힙니다.
// 사용: node scripts/knot-ep1-cover.mjs [variant] [out]
import sharp from 'sharp';

const KNOT_MARK = 'M121.008 207.339C134.346 207.339 145.016 218.007 145.016 231.342V283.792C145.016 297.572 134.346 309.129 121.008 309.129C107.67 309.129 97 298.016 97 284.237V231.786C97 218.007 107.67 207.339 121.008 207.339ZM184.14 162C198.367 162 209.482 173.112 209.482 187.336V323.797C209.482 338.021 198.367 349.578 184.14 349.578C169.913 349.578 158.354 338.021 158.354 323.797V187.781C158.354 173.557 169.913 162 184.14 162ZM311.294 208.672H394.878C405.993 208.672 414.44 217.118 414.44 228.23C414.44 239.343 405.993 247.788 394.878 247.788H311.294C300.179 247.788 291.732 239.343 291.732 228.23C291.732 217.118 300.179 208.672 311.294 208.672ZM245.05 215.34C258.832 215.34 269.058 225.563 269.058 239.343C269.058 249.122 270.392 256.678 277.505 262.901C284.174 268.68 293.066 270.902 301.513 270.458C310.405 270.013 314.851 266.902 324.187 266.902H394.878C405.993 266.902 414.44 275.347 414.44 286.459C414.44 297.572 405.993 306.017 394.878 306.017H323.743C315.296 306.017 309.071 303.795 303.292 299.35C296.178 294.016 291.288 287.793 283.729 287.348C275.727 286.459 269.947 289.126 267.279 294.905C264.612 301.572 262.833 307.351 257.498 312.24C253.497 315.796 249.496 317.574 243.716 317.574C230.378 317.574 220.597 306.462 220.597 293.127V240.232C220.597 226.452 231.267 215.34 245.05 215.34Z';

const W = 1200;
const H = 630;

// 세 가지 베리에이션. 흰 바탕에 검은 로고는 이미 있어서 뺐습니다.
const variants = {
  // 진회색 종이에 무지갯빛 로고
  pearl: {
    paper: ['#363330', '#2a2826'],
    ink: ['#d9d2ec', '#f3f1ec', '#b7d2df', '#efe3c6', '#c4d8e4', '#e6ddf0'],
    rim: '#ffffff',
    rimOpacity: 0.16,
    glow: '#cfd6ea',
    glowOpacity: 0.1,
    grain: 0.55,
  },
  // 먹색 종이에 은빛 로고
  silver: {
    paper: ['#151719', '#0e1012'],
    ink: ['#5f6668', '#c3cbcd', '#6a7274', '#9aa3a5', '#545b5d', '#aeb6b8'],
    rim: '#ffffff',
    rimOpacity: 0.12,
    glow: '#9fb0b6',
    glowOpacity: 0.06,
    grain: 0.6,
  },
  // 파스텔 종이에 물빠진 보라 로고
  pastel: {
    paper: ['#d8d0e6', '#b6ccd8', '#ddd3bd'],
    ink: ['#8d84a8', '#9690ad', '#8e9bab', '#a89a83', '#9c8f7c', '#a39a86'],
    rim: '#3d3a46',
    rimOpacity: 0.12,
    glow: '#ffffff',
    glowOpacity: 0.18,
    grain: 0.5,
  },
};

function svg(v) {
  const stops = (list) => list.map((c, i) => `<stop offset="${(i / (list.length - 1)).toFixed(3)}" stop-color="${c}"/>`).join('');
  // 로고 원본 상자 97..414 x 162..350, 가운데 (255.7, 255.8)
  const scale = 1.3;
  const tx = W / 2 - 255.7 * scale;
  const ty = H / 2 - 255.8 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">${stops(v.paper)}</linearGradient>
    <linearGradient id="ink" x1="97" y1="150" x2="414" y2="360" gradientUnits="userSpaceOnUse">${stops(v.ink)}</linearGradient>
    <radialGradient id="glow" cx="${W / 2}" cy="${H / 2}" r="360" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${v.glow}" stop-opacity="${v.glowOpacity}"/>
      <stop offset="1" stop-color="${v.glow}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="${W / 2}" cy="${H / 2}" r="760" gradientUnits="userSpaceOnUse">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.22"/>
    </radialGradient>
    <!-- 종이 섬유: 낮은 주파수의 얼룩 -->
    <filter id="fiber" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="7"/>
      <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.35 0"/>
    </filter>
    <!-- 손으로 찍은 듯 흔들리는 가장자리와 잉크가 덜 묻은 자국 -->
    <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="wobble"/>
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="shaped"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="11" result="speck"/>
      <feColorMatrix in="speck" type="saturate" values="0" result="mono"/>
      <feComponentTransfer in="mono" result="tone"><feFuncR type="linear" slope="0.9" intercept="0.42"/><feFuncG type="linear" slope="0.9" intercept="0.42"/><feFuncB type="linear" slope="0.9" intercept="0.42"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
      <feBlend in="shaped" in2="tone" mode="multiply" result="mottled"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="5" result="fine"/>
      <feColorMatrix in="fine" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 4.3" result="holes"/>
      <feComposite in="mottled" in2="holes" operator="in" result="pitted"/>
      <feComposite in="pitted" in2="shaped" operator="in"/>
    </filter>
    <filter id="soft"><feGaussianBlur stdDeviation="2.2"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#paper)"/>
  <rect width="${W}" height="${H}" filter="url(#fiber)" style="mix-blend-mode:soft-light"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale})">
    <path d="${KNOT_MARK}" fill="#000" opacity="0.28" transform="translate(3 5)" filter="url(#soft)"/>
    <g filter="url(#rough)">
      <path d="${KNOT_MARK}" fill="url(#ink)"/>
      <path d="${KNOT_MARK}" fill="none" stroke="${v.rim}" stroke-opacity="${v.rimOpacity}" stroke-width="2"/>
    </g>
  </g>
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
</svg>`;
}

const name = process.argv[2] ?? 'pearl';
const out = process.argv[3] ?? 'public/velog/knot-ep1-cover-pearl.webp';
const v = variants[name];
if (!v) throw new Error('없는 베리에이션: ' + name);

const base = await sharp(Buffer.from(svg(v))).png().toBuffer();
// 블로그 표지들과 같은 종이 결을 한 번 더 얹습니다.
const grain = await sharp('public/textures/grain.png').ensureAlpha().toBuffer();
const tiled = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: grain, tile: true, blend: 'over' }])
  .png()
  .toBuffer();
const dim = await sharp(tiled).ensureAlpha(v.grain).linear([1, 1, 1, v.grain], [0, 0, 0, 0]).png().toBuffer();
const img = sharp(base).composite([{ input: dim, blend: 'multiply' }]);
if (out.endsWith('.webp')) await img.webp({ quality: 86 }).toFile(out);
else await img.png().toFile(out);
console.log('그렸습니다:', name, out);
