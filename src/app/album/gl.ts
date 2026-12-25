/**
 * 사진 종이 한 장씩을 그리는 작은 WebGL 붓. 라이브러리 없이 이 페이지에 필요한 것만 둡니다.
 * 좌표는 화면 px 이고 가운데가 (0, 0), 아래가 +y 입니다. z 는 보는 사람 쪽이 + 입니다.
 */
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
  /** 양옆이 뒤로 휘는 깊이(px) */
  bend: number;
  /** 0 이면 펴진 종이, 1 이면 다 말려 올라간 종이 */
  curl: number;
  /** 어둡게 물러난 정도 */
  dim: number;
  /** 빠르게 지나갈 때 옆으로 번지는 잔상(px) */
  blur: number;
};

/** 원근의 세기. 작을수록 앞뒤 차이가 큽니다. */
export const EYE = 1400;
const GRID = 36;

const VERT = `#version 300 es
in vec2 q;
uniform vec3 uPos, uRot;
uniform vec2 uSize, uView;
uniform float uBend, uCurl;
out vec2 vUv;
out float vLight;
out float vRoll;
out float vRadius;
void main() {
  vUv = q;
  vec3 p = vec3((q - .5) * uSize, 0.);
  float side = q.x * 2. - 1.;
  p.z -= uBend * side * side;
  vLight = 1.;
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
  vec3 c = cos(uRot), s = sin(uRot);
  p.yz = mat2(c.x, s.x, -s.x, c.x) * p.yz;
  p.xz = mat2(c.y, -s.y, s.y, c.y) * p.xz;
  p.xy = mat2(c.z, s.z, -s.z, c.z) * p.xy;
  p += uPos;
  float w = ${EYE}. - p.z;
  gl_Position = vec4(p.x * 2. / uView.x * ${EYE}., -p.y * 2. / uView.y * ${EYE}., -p.z / 4000. * w, w);
  vLight *= 1. - .16 * abs(s.y) - .1 * abs(s.x);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in float vLight, vRoll, vRadius;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform vec3 uTone, uPaper;
uniform float uAlpha, uBorder, uRatio, uReady, uDim, uCurl, uBlur;
out vec4 o;
float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 px = vUv * uSize;
  vec2 inner = uSize - 2. * uBorder;
  vec2 uv = (px - uBorder) / inner;
  // 자리의 비율이 사진과 다르면 가운데를 채워 자릅니다.
  float k = inner.x / inner.y / uRatio;
  vec2 fit = k > 1. ? vec2(uv.x, (uv.y - .5) / k + .5) : vec2((uv.x - .5) * k + .5, uv.y);
  vec3 shot = texture(uTex, fit).rgb;
  if (uBlur > .5) {
    // 점마다 조금씩 어긋나게 읽어, 겹친 자국 없이 고운 가루처럼 번집니다.
    float reach = uBlur / uSize.x;
    float jump = grain(gl_FragCoord.xy);
    for (int i = 1; i <= 4; i++) {
      float d = reach * (float(i) - jump) / 4.;
      shot += texture(uTex, fit + vec2(d, 0.)).rgb + texture(uTex, fit - vec2(d, 0.)).rgb;
    }
    shot /= 9.;
  }
  vec3 photo = mix(uTone, shot, uReady);
  float edge = min(min(px.x, uSize.x - px.x), min(px.y, uSize.y - px.y)) - uBorder;
  vec3 col = mix(uPaper, photo, uBorder > .01 ? smoothstep(-.6, .6, edge) : 1.);
  // 뒷면은 빈 종이입니다. 앞면의 그림이 아주 옅게 비칩니다.
  bool back = !gl_FrontFacing;
  if (back) col = mix(uPaper, photo, .07);
  col += (grain(px * 1.4) - .5) * .018;
  // 종이가 말린 만큼의 빛과 그늘. 점마다 셈해서 그늘 가장자리가 끊기지 않습니다.
  if (uCurl > 0.) {
    float a = clamp(vRoll / vRadius, 0., 3.14159265);
    float turn = mix(.66, 1., .5 + .5 * cos(a));
    float flat_ = smoothstep(3.14159265 * vRadius, 5. * vRadius, vRoll);
    float under = smoothstep(-vRadius * 1.3, 0., vRoll) * (1. - smoothstep(0., vRadius * .5, vRoll)) * smoothstep(0., .1, uCurl);
    col *= mix(turn, .95, flat_) * (1. - under * .16);
  }
  col *= vLight * (1. - uDim);
  o = vec4(col, 1.) * uAlpha;
}`;

export type Texture = { tex: WebGLTexture; ratio: number; ready: number };

export function createBrush(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('사진첩 그림 준비 실패', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  // 펴진 종이는 네 모서리면 충분하고, 말리는 종이만 잘게 나눕니다.
  const mesh = (n: number) => {
    const pts = new Float32Array((n + 1) ** 2 * 2);
    for (let i = 0; i < (n + 1) ** 2; i++) pts.set([(i % (n + 1)) / n, Math.floor(i / (n + 1)) / n], i * 2);
    const idx: number[] = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = y * (n + 1) + x;
      idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'q');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vao, count: idx.length };
  };
  const flat = mesh(8);
  const fine = mesh(GRID * 2);

  const u = Object.fromEntries(['uPos', 'uRot', 'uSize', 'uView', 'uBend', 'uCurl', 'uTone', 'uPaper', 'uAlpha', 'uBorder', 'uRatio', 'uReady', 'uDim', 'uBlur'].map((n) => [n, gl.getUniformLocation(program, n)]));
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  let view = [1, 1];
  const kept = new Set<WebGLTexture>([blank]);
  return {
    gl,
    texture(source: TexImageSource & { width: number; height: number }, old?: WebGLTexture): WebGLTexture {
      const tex = old ?? gl.createTexture();
      kept.add(tex);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return tex;
    },
    drop(tex: WebGLTexture) {
      kept.delete(tex);
      gl.deleteTexture(tex);
    },
    size(w: number, h: number, dpr: number) {
      view = [w, h];
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    clear() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(u.uView, view[0], view[1]);
    },
    draw(s: Sheet, t: Texture | undefined, tone: readonly number[], paper: readonly number[]) {
      const m = s.curl > 0 ? fine : flat;
      gl.bindVertexArray(m.vao);
      gl.bindTexture(gl.TEXTURE_2D, t?.tex ?? blank);
      gl.uniform3f(u.uPos, s.x, s.y, s.z);
      gl.uniform3f(u.uRot, s.rx, s.ry, s.rz);
      gl.uniform2f(u.uSize, s.w, s.h);
      gl.uniform1f(u.uBend, s.bend);
      gl.uniform1f(u.uCurl, s.curl);
      gl.uniform3f(u.uTone, tone[0], tone[1], tone[2]);
      gl.uniform3f(u.uPaper, paper[0], paper[1], paper[2]);
      gl.uniform1f(u.uAlpha, s.alpha);
      gl.uniform1f(u.uBorder, s.border);
      gl.uniform1f(u.uRatio, t?.ratio ?? s.w / s.h);
      gl.uniform1f(u.uReady, t?.ready ?? 0);
      gl.uniform1f(u.uDim, s.dim);
      gl.uniform1f(u.uBlur, s.blur);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    },
    /** 같은 캔버스로 다시 켤 수 있도록 그림 재료만 치웁니다. */
    destroy() {
      for (const tex of kept) gl.deleteTexture(tex);
      gl.deleteProgram(program);
    },
  };
}
export type Brush = NonNullable<ReturnType<typeof createBrush>>;

/** 화면에 보이는 네 모서리. 누른 자리가 어느 사진인지, 글씨를 어디에 붙일지 셈할 때 씁니다. */
export function corners(s: Sheet): [number, number][] {
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(s.rx), Math.cos(s.rx), Math.sin(s.ry), Math.cos(s.ry), Math.sin(s.rz), Math.cos(s.rz)];
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => {
    let x = (a * s.w) / 2;
    let y = (b * s.h) / 2;
    let z = y * sx - s.bend * cx;
    y *= cx;
    [x, z] = [x * cy + z * sy, z * cy - x * sy];
    [x, y] = [x * cz - y * sz, x * sz + y * cz];
    const k = EYE / (EYE - (z + s.z));
    return [(x + s.x) * k, (y + s.y) * k];
  });
}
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
