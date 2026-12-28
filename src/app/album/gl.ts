/**
 * 사진 종이 한 장씩을 그리는 작은 WebGL 붓. 라이브러리 없이 이 페이지에 필요한 것만 둡니다.
 * 좌표는 화면 px 이고 가운데가 (0, 0), 아래가 +y 입니다. z 는 보는 사람 쪽이 + 입니다.
 */
import { GL_BASE } from '@/lib/webgl';
export type Sheet = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  rx: number;
  ry: number;
  rz: number;
  alpha: number;
  /** 인화지의 흰 테두리(px) */
  border: number;
  /** 0 이면 펴진 종이, 1 이면 다 말려 올라간 종이 */
  curl: number;
  /** 어둡게 물러난 정도 */
  dim: number;
};

/** 원근의 세기. 작을수록 앞뒤 차이가 큽니다. */
export const EYE = 1400;

/** 세 가지 붓이 함께 쓰는 자리 셈: 종이를 돌리고 옮긴 뒤 원근을 줍니다. */
const PLACE = `
uniform vec2 uView;
vec4 lens(vec3 p) {
  float w = ${EYE}. - p.z;
  return vec4(p.x * 2. / uView.x * ${EYE}., -p.y * 2. / uView.y * ${EYE}., -p.z / 4000. * w, w);
}`;
const TURN = `
uniform vec3 uPos, uRot;
vec3 turn(vec3 p) {
  vec3 c = cos(uRot), s = sin(uRot);
  p.yz = mat2(c.x, s.x, -s.x, c.x) * p.yz;
  p.xz = mat2(c.y, -s.y, s.y, c.y) * p.xz;
  p.xy = mat2(c.z, s.z, -s.z, c.z) * p.xy;
  return p + uPos;
}`;

/** 펴진 사진. 화면에 가장 많이 그리는 것이라 한 점에 드는 일을 가장 적게 둡니다. 테두리와 끝을 다듬는 셈은 가장자리의 점에서만 합니다. */
const PHOTO_VERT = `#version 300 es
in vec2 q;
uniform vec2 uSize;
uniform float uBorder, uRatio;
out vec2 vPx, vFit;
${PLACE}${TURN}
void main() {
  vPx = q * uSize;
  vec2 inner = uSize - 2. * uBorder;
  vec2 uv = (vPx - uBorder) / inner;
  // 자리의 비율이 사진과 다르면 가운데를 채워 자릅니다.
  float k = inner.x / inner.y / uRatio;
  vFit = k > 1. ? vec2(uv.x, (uv.y - .5) / k + .5) : vec2((uv.x - .5) * k + .5, uv.y);
  gl_Position = lens(turn(vec3((q - .5) * uSize, 0.)));
}`;
const PHOTO_FRAG = `#version 300 es
precision highp float;
in vec2 vPx, vFit;
uniform sampler2D uTex, uMini;
uniform vec2 uSize, uSoft;
uniform vec4 uCell;
uniform vec3 uTone, uPaper;
uniform float uAlpha, uBorder, uReady, uSeen, uShade;
out vec4 o;
void main() {
  // 큰 사진을 받기 전에는 밀착 인화지에 있는 작은 사진을 먼저 보여 줍니다.
  vec3 col = uReady > 0. ? texture(uTex, vFit).rgb : vec3(0.);
  if (uReady < 1.) col = mix(mix(uTone, texture(uMini, uCell.xy + clamp(vFit, 0., 1.) * uCell.zw).rgb, uSeen), col, uReady);
  vec2 rim = min(vPx, uSize - vPx);
  vec2 lip = (rim - uBorder) / uSoft;
  float near = min(lip.x, lip.y);
  if (near > 1.5) {
    o = vec4(col * uShade, 1.) * uAlpha;
    return;
  }
  if (uBorder > .01) {
    vec2 e = clamp(lip + .5, 0., 1.);
    col = mix(uPaper, col, e.x * e.y);
  }
  // 어두운 사진도 바탕에 묻히지 않게, 사진 끝 한 점에만 빛을 얹습니다.
  col += .11 * step(0., near) * (1. - clamp(near - .5, 0., 1.));
  // 가장자리 한 점만 옅게 해서 계단이 보이지 않게 합니다.
  vec2 edge = clamp(rim / uSoft, 0., 1.);
  o = vec4(col * uShade, 1.) * (uAlpha * edge.x * edge.y);
}`;

/** 넘기는 달력 종이 */
const PAGE_VERT = `#version 300 es
in vec2 q;
uniform vec2 uSize;
uniform float uCurl;
out vec2 vUv;
out float vRoll, vRadius;
${PLACE}${TURN}
void main() {
  vUv = q;
  vec3 p = vec3((q - .5) * uSize, 0.);
  vRoll = -1e5;
  vRadius = 1.;
  if (uCurl > 0.) {
    // 아래 모서리부터 원통에 감기며 위로 말려 올라갑니다.
    float lean = mix(.42, .04, smoothstep(0., .7, uCurl));
    vec2 n = vec2(sin(lean), cos(lean));
    float reach = dot(uSize * .5, n);
    float r = mix(.1, .17, uCurl) * uSize.y;
    float s = dot(p.xy, n) - mix(reach, -reach - r * .4, uCurl);
    if (s > 0.) {
      float a = s / r;
      float along = a < 3.14159265 ? r * sin(a) : -(s - 3.14159265 * r);
      p.xy += n * (along - s);
      p.z += a < 3.14159265 ? r * (1. - cos(a)) : 2. * r;
    }
    vRoll = s;
    vRadius = r;
  }
  gl_Position = lens(turn(p));
}`;
const PAGE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in float vRoll, vRadius;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform vec3 uPaper;
uniform float uAlpha, uReady, uShade, uCurl;
uniform vec2 uTilt;
out vec4 o;
void main() {
  vec3 col = mix(uPaper, texture(uTex, vUv).rgb, uReady);
  // 뒷면은 빈 종이입니다. 앞면의 그림이 아주 옅게 비칩니다.
  if (!gl_FrontFacing) col = mix(uPaper, col, .07);
  if (uCurl > 0.) {
    float a = clamp(vRoll / vRadius, 0., 3.14159265);
    float bow = mix(.66, 1., .5 + .5 * cos(a));
    float laid = smoothstep(3.14159265 * vRadius, 5. * vRadius, vRoll);
    float under = smoothstep(-vRadius * 1.3, 0., vRoll) * (1. - smoothstep(0., vRadius * .5, vRoll)) * smoothstep(0., .1, uCurl);
    col *= mix(bow, .95, laid) * (1. - under * .16);
  }
  // 기울어진 쪽은 그늘지고, 들린 쪽은 빛을 받습니다.
  col *= 1. + dot(vUv - .5, uTilt);
  vec2 px = vUv * uSize;
  vec2 edge = clamp(min(px, uSize - px) / max(fwidth(px), vec2(1e-4)), 0., 1.);
  o = vec4(col * uShade, 1.) * (uAlpha * edge.x * edge.y);
}`;

/** 평평한 지도가 말려 지구본이 되는 땅. 해안선까지의 거리를 적은 그림 한 장(world.png)으로 그립니다. 휘는 셈은 formation.ts 의 rolled 와 같습니다. */
const WORLD_VERT = `#version 300 es
in vec2 q;
uniform vec4 uPlane;
uniform vec4 uBall;
uniform vec2 uSpin;
uniform float uGlobe;
out vec2 vMap;
out vec3 vN;
${PLACE}
void main() {
  // q.y 는 메르카토르 지도의 세로 자리이고, 양 끝은 극점까지 잇습니다.
  float lat = q.y <= 0. ? 1.5707963 : q.y >= 1. ? -1.5707963 : atan(sinh((.5 - q.y) * 6.2831853));
  float a = (q.x - uPlane.x) * 6.2831853;
  vMap = vec2(q.x, .5 - lat / 3.14159265);
  float c = cos(uSpin.y), s = sin(uSpin.y);
  vec3 n = vec3(cos(lat) * sin(a), sin(lat), cos(lat) * cos(a));
  vN = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
  float r = uBall.z, e = max(uGlobe, 1e-3), t = uSpin.y * uGlobe;
  float wide = r * mix(c, cos(lat), uGlobe);
  float back = (cos(a * e) - 1.) / e * wide;
  vec3 p = vec3(sin(a * e) / e * wide, mix((q.y - uPlane.y) * uPlane.z, -r * sin(lat - uSpin.y), uGlobe) + back * sin(t), uGlobe * r * (cos(lat - uSpin.y) - 1.) + back * cos(t));
  gl_Position = lens(p + vec3(uBall.xy * uGlobe, 0.));
}`;
const WORLD_FRAG = `#version 300 es
precision highp float;
in vec2 vMap;
in vec3 vN;
uniform sampler2D uTex;
uniform vec3 uSea, uLand, uLine, uGlow;
uniform float uGlobe, uAlpha, uLit;
out vec4 o;
void main() {
  vec2 d = texture(uTex, vMap).rg - .502;
  vec2 w = max(fwidth(d), vec2(1e-4));
  vec2 far = abs(d) / w;
  float land = clamp(d.r / w.r + .5, 0., 1.);
  float coast = clamp((1.5 - far.r) * .9, 0., 1.);
  float been = clamp(d.g / w.g + .5, 0., 1.) * land * uLit;
  float edge = clamp((1.6 - far.g) * .85, 0., 1.) * uLit;
  vec3 col = mix(uSea, uLand, land);
  col = mix(col, uLine, been * .26 + coast * .15 + edge * .5);
  // 평평할 때는 땅만 그리고, 바다는 비워 둡니다.
  float a = max(land, coast);
  if (uGlobe > 0.) {
    // 위도와 경도의 가는 선. 15도마다 긋습니다.
    vec2 cell = vMap * vec2(24., 12.);
    vec2 g = abs(fract(cell + .5) - .5) / max(fwidth(cell), vec2(1e-5));
    float net = clamp(1.1 - min(g.x, g.y), 0., 1.) * min(uGlobe * 4., 1.);
    col = mix(col, uLine, net * mix(.12, .05, land));
    // 왼쪽 위에서 드는 빛과, 가장자리를 감싸는 얇은 대기
    float face = 1. - clamp(vN.z, 0., 1.);
    float sun = clamp(dot(vN, vec3(-.46, .56, .69)) * .8 + .2, 0., 1.);
    col *= mix(1., .42 + .74 * sun, uGlobe);
    col += uGlow * (uGlobe * uGlobe * uGlobe * face * face * face * (.2 + .6 * sun));
    // 바다는 말리면서 옅게 찹니다. 가장자리로 갈수록 짙어집니다.
    a = mix(max(a, net * .13), mix(.8, 1., max(land, face)), uGlobe);
    if (uGlobe > .75) a *= mix(1., clamp(vN.z / max(fwidth(vN.z), 1e-4), 0., 1.), (uGlobe - .75) * 4.);
  }
  o = vec4(col, 1.) * (a * uAlpha);
}`;
/** 유리알 너머로 비치는 반대편 땅. 멀수록 어둠에 잠깁니다. 어렴풋하면 되므로 선 없이 땅만 그립니다. */
const BACK_FRAG = `#version 300 es
precision mediump float;
in vec2 vMap;
in vec3 vN;
uniform sampler2D uTex;
uniform vec3 uLine;
uniform float uAlpha;
out vec4 o;
void main() {
  float land = clamp((texture(uTex, vMap).r - .502) * 40. + .5, 0., 1.);
  o = vec4(uLine, 1.) * (land * (.3 + .14 * vN.z) * uAlpha);
}`;
/** 지구본 둘레로 번지는 옅은 빛. 지구본 바로 바깥에만 그립니다. */
const HALO_VERT = `#version 300 es
in vec2 q;
uniform vec4 uBall;
out vec2 vP;
${PLACE}
void main() {
  // 네모 대신 고리만 그려, 지구본에 가려질 가운데를 칠하지 않습니다.
  vP = vec2(cos(q.x * 6.2831853), sin(q.x * 6.2831853)) * mix(.9, 1.36, q.y);
  gl_Position = lens(vec3(uBall.xy + vP * uBall.z, 0.));
}`;
const HALO_FRAG = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec3 uGlow;
uniform float uAlpha;
out vec4 o;
void main() {
  float d = length(vP);
  float side = .22 + .78 * smoothstep(-.7, .9, dot(vP / d, vec2(-.63, -.77)));
  float a = (exp(-abs(d - .995) * 22.) * .34 + exp(-abs(d - .995) * 7.) * .12) * smoothstep(1.35, 1.15, d) * side * uAlpha;
  o = vec4(uGlow, 1.) * a;
}`;

export type Texture = { tex: WebGLTexture; ratio: number; ready: number };
/** 밀착 인화지에서의 자리. at 은 [왼쪽, 위, 너비, 높이] 이고 0~1 입니다. */
export type Cell = { tex: WebGLTexture; at: readonly number[]; ready: number };
export type World = { /** 화면 가운데의 지도 자리(0~1)와 지도 전체의 너비(px) */ plane: readonly [number, number, number]; ball: readonly [number, number, number]; spin: readonly [number, number]; globe: number; alpha: number; lit: number };

export function createBrush(canvas: HTMLCanvasElement) {
  // 계단 없애기와 깊이 셈을 화면 전체에 켜 두면 사진이 많을 때 느려집니다. 가장자리는 붓이 직접 다듬고, 깊이는 말리는 종이에만 씁니다.
  const gl = canvas.getContext('webgl2', { ...GL_BASE, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const build = (vert: string, frag: string) => {
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(program, sh);
    }
    gl.bindAttribLocation(program, 0, 'q');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('사진첩 그림 준비 실패', gl.getProgramInfoLog(program));
      return null;
    }
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(program, i)!;
      u[name] = gl.getUniformLocation(program, name);
    }
    return { program, u };
  };
  const photo = build(PHOTO_VERT, PHOTO_FRAG);
  const paper = build(PAGE_VERT, PAGE_FRAG);
  const world = build(WORLD_VERT, WORLD_FRAG);
  const back = build(WORLD_VERT, BACK_FRAG);
  const halo = build(HALO_VERT, HALO_FRAG);
  if (!photo || !paper || !world || !back || !halo) return null;

  // 펴진 종이는 네 모서리면 충분하고, 말리는 종이와 지구본만 잘게 나눕니다.
  const mesh = (nx: number, ny = nx) => {
    const pts = new Float32Array((nx + 1) * (ny + 1) * 2);
    for (let i = 0; i < pts.length / 2; i++) pts.set([(i % (nx + 1)) / nx, Math.floor(i / (nx + 1)) / ny], i * 2);
    const idx: number[] = [];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const a = y * (nx + 1) + x;
      idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vao, count: idx.length };
  };
  const quad = mesh(1);
  const fine = mesh(24, 56);
  const ball = mesh(120, 80);
  const rough = mesh(48, 36);
  const ring = mesh(96, 1);

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);
  gl.cullFace(gl.BACK);

  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

  let view = [1, 1];
  /** 화면의 한 점이 몇 px 인지 */
  let dot = 1;
  let using: typeof photo | null = null;
  const use = (p: NonNullable<typeof photo>, m: { vao: WebGLVertexArrayObject }) => {
    if (using !== p) {
      using = p;
      gl.useProgram(p.program);
      gl.uniform2f(p.u.uView, view[0], view[1]);
      if (p === photo) { gl.uniform1i(p.u.uTex, 0); gl.uniform1i(p.u.uMini, 1); }
    }
    gl.bindVertexArray(m.vao);
  };
  const kept = new Set<WebGLTexture>([blank]);
  return {
    gl,
    /** smooth 를 끄면 작게 볼 때 쓰는 단계(mipmap)를 만들지 않습니다. lean 은 비스듬히 눕는 그림(지구본, 달력)에만 켭니다. */
    texture(source: TexImageSource, old?: WebGLTexture, smooth = true, lean = false): WebGLTexture {
      const tex = old ?? gl.createTexture();
      kept.add(tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso && smooth && lean) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 2);
      return tex;
    },
    drop(tex: WebGLTexture) {
      kept.delete(tex);
      gl.deleteTexture(tex);
    },
    size(w: number, h: number, dpr: number) {
      view = [w, h];
      dot = 1 / dpr;
      const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      gl.viewport(0, 0, pw, ph);
      using = null;
    },
    clear() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      using = null;
    },
    draw(s: Sheet, t: Texture | undefined, mini: Cell | undefined, ratio: number, tone: readonly number[], paperTone: readonly number[]) {
      use(photo, quad);
      const { u } = photo;
      const ready = t?.ready ?? 0;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t?.tex ?? blank);
      if (ready < 1) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, mini?.tex ?? blank);
        if (mini) gl.uniform4f(u.uCell, mini.at[0], mini.at[1], mini.at[2], mini.at[3]);
      }
      gl.uniform3f(u.uPos, s.x, s.y, s.z);
      gl.uniform3f(u.uRot, s.rx, s.ry, s.rz);
      gl.uniform2f(u.uSize, s.w, s.h);
      gl.uniform3f(u.uTone, tone[0], tone[1], tone[2]);
      gl.uniform3f(u.uPaper, paperTone[0], paperTone[1], paperTone[2]);
      gl.uniform1f(u.uAlpha, s.alpha);
      gl.uniform1f(u.uBorder, s.border);
      gl.uniform1f(u.uRatio, ratio);
      const fine = (dot * (EYE - s.z)) / EYE;
      gl.uniform2f(u.uSoft, fine / Math.max(0.2, Math.abs(Math.cos(s.ry))), fine / Math.max(0.2, Math.abs(Math.cos(s.rx))));
      gl.uniform1f(u.uReady, ready);
      gl.uniform1f(u.uSeen, mini?.ready ?? 0);
      gl.uniform1f(u.uShade, (1 - s.dim) * (1 - 0.16 * Math.abs(Math.sin(s.ry)) - 0.1 * Math.abs(Math.sin(s.rx))));
      gl.drawElements(gl.TRIANGLES, quad.count, gl.UNSIGNED_SHORT, 0);
    },
    page(s: Sheet, t: Texture | undefined, tone: readonly number[], light: readonly number[]) {
      const curled = s.curl > 0;
      use(paper, curled ? fine : quad);
      const { u } = paper;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t?.tex ?? blank);
      gl.uniform3f(u.uPos, s.x, s.y, s.z);
      gl.uniform3f(u.uRot, s.rx, s.ry, s.rz);
      gl.uniform2f(u.uSize, s.w, s.h);
      gl.uniform3f(u.uPaper, tone[0], tone[1], tone[2]);
      gl.uniform1f(u.uAlpha, s.alpha);
      gl.uniform1f(u.uReady, t?.ready ?? 0);
      gl.uniform1f(u.uShade, 1 - s.dim);
      gl.uniform1f(u.uCurl, s.curl);
      gl.uniform2f(u.uTilt, light[0], light[1]);
      if (curled) { gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); }
      gl.drawElements(gl.TRIANGLES, (curled ? fine : quad).count, gl.UNSIGNED_SHORT, 0);
      if (curled) gl.disable(gl.DEPTH_TEST);
    },
    world(w: World, tex: WebGLTexture, tones: { sea: readonly number[]; land: readonly number[]; line: readonly number[]; glow: readonly number[] }) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const lay = ({ u }: typeof world) => {
        gl.uniform4f(u.uPlane, w.plane[0], w.plane[1], w.plane[2], 0);
        gl.uniform4f(u.uBall, w.ball[0], w.ball[1], w.ball[2], 0);
        gl.uniform2f(u.uSpin, w.spin[0], w.spin[1]);
        gl.uniform1f(u.uGlobe, w.globe);
      };
      const { u } = world;
      if (w.globe > 0.02) {
        use(halo, ring);
        // 공은 화면 뒤에 놓여 조금 작아 보이므로, 눈에 보이는 테두리에 맞춥니다.
        const [x, y, r] = w.ball;
        const far = EYE / (EYE + r);
        gl.uniform4f(halo.u.uBall, x * far, y * far, (EYE * r) / Math.sqrt(EYE * EYE + 2 * EYE * r), 0);
        gl.uniform3f(halo.u.uGlow, tones.glow[0], tones.glow[1], tones.glow[2]);
        gl.uniform1f(halo.u.uAlpha, w.alpha * w.globe ** 3);
        gl.drawElements(gl.TRIANGLES, ring.count, gl.UNSIGNED_SHORT, 0);
      }
      gl.enable(gl.CULL_FACE);
      // 반대편은 말리는 동안에만 비칩니다. 다 말린 뒤에는 바다에 가려 거의 보이지 않으므로 그리지 않습니다.
      const seen = Math.min(1, w.globe * 4) * Math.min(1, (1 - w.globe) * 4);
      if (seen > 0.02) {
        use(back, rough);
        lay(back);
        gl.uniform3f(back.u.uLine, tones.line[0], tones.line[1], tones.line[2]);
        gl.uniform1f(back.u.uAlpha, w.alpha * seen);
        gl.cullFace(gl.FRONT);
        gl.drawElements(gl.TRIANGLES, rough.count, gl.UNSIGNED_SHORT, 0);
        gl.cullFace(gl.BACK);
      }
      use(world, ball);
      lay(world);
      gl.uniform1f(u.uAlpha, w.alpha);
      gl.uniform1f(u.uLit, w.lit);
      for (const k of ['sea', 'land', 'line', 'glow'] as const) gl.uniform3f(u[`u${k[0].toUpperCase()}${k.slice(1)}`], tones[k][0], tones[k][1], tones[k][2]);
      gl.drawElements(gl.TRIANGLES, ball.count, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.CULL_FACE);
    },
    /** 같은 캔버스로 다시 켤 수 있도록 그림 재료만 치웁니다. */
    destroy() {
      for (const tex of kept) gl.deleteTexture(tex);
      for (const p of [photo, paper, world, back, halo]) gl.deleteProgram(p.program);
    },
  };
}
export type Brush = NonNullable<ReturnType<typeof createBrush>>;

/** 종이 위의 한 점(가운데가 0, 끝이 0.5)이 화면 어디에 보이는지 */
export function pointOn(s: Sheet, u: number, v: number): [number, number] {
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(s.rx), Math.cos(s.rx), Math.sin(s.ry), Math.cos(s.ry), Math.sin(s.rz), Math.cos(s.rz)];
  let x = u * s.w;
  let y = v * s.h;
  let z = y * sx;
  y *= cx;
  [x, z] = [x * cy + z * sy, z * cy - x * sy];
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  const k = EYE / (EYE - (z + s.z));
  return [(x + s.x) * k, (y + s.y) * k];
}
/** 화면에 보이는 네 모서리. 누른 자리가 어느 사진인지, 글씨를 어디에 붙일지 셈할 때 씁니다. */
export const corners = (s: Sheet) => [pointOn(s, -0.5, -0.5), pointOn(s, 0.5, -0.5), pointOn(s, 0.5, 0.5), pointOn(s, -0.5, 0.5)];
export function inside(px: number, py: number, quad: readonly [number, number][]) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = quad[i];
    const [bx, by] = quad[(i + 1) % 4];
    const c = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    if (c && sign && Math.sign(c) !== sign) return false;
    if (c) sign = Math.sign(c);
  }
  return true;
}
