/**
 * 먹그림 부위를 화면에 찍는 붓. scripts/ink/puppet.py 가 만든 두 장(사람, 물건)에서 조각을 잘라 씁니다.
 * - sprite: 모양이 굳은 조각을 옮기고 돌려 찍습니다.
 * - ribbon: 곧은 띠를 점들을 따라 휘어 팔, 다리, 몸통, 꼬리, 선을 만듭니다.
 * 한 장면을 따로 둔 종이에 다 찍은 뒤, 둘레에 종이 테두리와 옅은 그림자를 둘러 오려 붙인 것처럼 화면에 올립니다.
 * 좌표는 바닥글의 작은 사람(Sitter)과 같은 낙서 칸이고, 위쪽이 음수입니다.
 */
import atlas from './atlas.json';
import type room from '@/components/room/atlas.json';
import { DUSK_PAPER } from '@ds/tokens';
import { sheetUrl } from './sheets';
import { GL_BASE } from '@/lib/webgl';

type Piece = { uv: number[]; box?: number[]; core?: number; on?: number }; // on 이 1이면 물건 장
/** 조각 이름. 먹그림 인형(atlas.json)과 첫 화면에서 쓰는 물건(components/room/atlas.json) */
export type Name = keyof typeof atlas | keyof typeof room;
export type Pt = [number, number];
type Mat = [number, number, number, number, number, number];
export type Tint = readonly [number, number, number];
type Look = { tint?: Tint; alpha?: number };

/** 조각 자리와 조각 그림 두 장. 따로 주지 않으면 먹그림 인형을 씁니다. 그림이 한 장이면 두 번째는 비워 둡니다. */
export type Kit = { atlas: Record<string, Piece>; sheets: string[] };
const PUPPETS: Kit = { atlas: atlas as unknown as Record<string, Piece>, sheets: [sheetUrl('people'), sheetUrl('things')] };
const WHITE: Tint = [1, 1, 1];
/** 소개 페이지 종이 위에 오려 붙인 인형의 테두리 색 */
export const DUSK = [1, 3, 5].map((i) => parseInt(DUSK_PAPER.lift.slice(i, i + 2), 16) / 255) as unknown as Tint;
export const DEG = Math.PI / 180;

const VERT = `#version 300 es
in vec2 p; in vec2 t; in vec4 c; in float s; out vec2 uv; out vec4 col; flat out int sheet;
void main() { gl_Position = vec4(p, 0., 1.); uv = t; col = c; sheet = int(s); }`;
const FRAG = `#version 300 es
precision mediump float; in vec2 uv; in vec4 col; flat in int sheet; out vec4 o; uniform sampler2D a, b; uniform vec4 lens;
void main() {
  vec4 x = texture(a, uv, -.7), y = texture(b, uv, -.7);
  int kind = sheet & 3;
  vec4 q = kind == 0 ? x : kind == 1 ? y : vec4(1.);
  if ((sheet & 4) != 0) q.rgb = vec3(q.a); // 한 가지 색의 그림자
  if ((sheet & 16) != 0) q.rgb = mix(q.rgb, vec3(q.a), .11); // 검은 옷에도 빛이 얹혀 어둠과 갈라집니다
  o = vec4(q.rgb * col.rgb, (sheet & 8) != 0 ? 0. : q.a) * col.a;
  if (lens.z > 0.) o *= smoothstep(1., .985, length((gl_FragCoord.xy - lens.xy) / lens.zw)); // 둥근 창 안만 남깁니다
}`;
const FULL = `#version 300 es
out vec2 uv; uniform vec2 part; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p * part; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
/* 둘레 스물네 곳을 살펴 종이 테두리를 넓히고, 조금 아래에 그림자를 깝니다. */
const PASTE = `#version 300 es
precision mediump float; in vec2 uv; out vec4 o; uniform sampler2D art; uniform vec2 px; uniform float ring, fall; uniform vec3 paper;
void main() {
  vec4 q = texture(art, uv); float h = 0., d = 0.;
  if (ring <= 0.) { o = q; return; }
  for (int i = 0; i < 16; i++) {
    float a = float(i) * .3927; vec2 v = vec2(cos(a), sin(a)) * px;
    h = max(h, texture(art, uv + v * ring).a);
    if (i % 2 == 0) {
      h = max(h, texture(art, uv + v * ring * .55).a);
      if (fall > 0.) d += texture(art, uv + v * ring * 2.4 + vec2(-.5, 1.2) * px * fall).a;
    }
  }
  h = smoothstep(.25, .75, h);
  q += vec4(paper, 1.) * h * (1. - q.a);
  o = q + vec4(0., 0., 0., 1.) * (fall > 0. ? d / 8. * .34 : 0.) * (1. - q.a);
  o.a = max(o.a, min(1., max(o.r, max(o.g, o.b)))); // 빛만 얹은 곳(비눗방울)도 투명도를 갖춰야 어느 브라우저에서나 보입니다
}`;

/* 장면의 빛 속에 세우는 붙임. 테두리를 두르지 않고, 빛이 오는 쪽은 밝게 반대쪽은 그늘지게 물들인 뒤 바닥에 그림자를 떨어뜨립니다. */
const LIT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D art; uniform vec2 px, part, lamp, fall; uniform float unit, base, dark, edge;
uniform vec3 key, dim, glow, deep;
void main() {
  vec4 q = texture(art, uv);
  float far = 0., thin = 0.;
  if (q.a > 0.) {
    for (int i = 1; i <= 5; i++) { float r = float(i); far += texture(art, uv + lamp * px * unit * r * 5.).a; }
    for (int i = 1; i <= 3; i++) thin += texture(art, uv + lamp * px * unit * float(i) * .8).a;
    float lit = 1. - far / 5.;
    q.rgb = q.rgb * mix(dim, key, clamp(.24 + lit * 1.1, 0., 1.)) + glow * edge * (1. - thin / 3.) * q.a;
    q.rgb = max(q.rgb, deep * q.a);
  }
  float s = 0., d = (base - uv.y) / px.y / unit;
  if (dark > 0. && d > -1.5) {
    float e = max(d, 0.);
    for (int i = 0; i < 7; i++) {
      float j = float(i) - 3.;
      vec2 v = uv; v.x += (fall.y * e + j * (.35 + e * .11)) * unit * px.x; v.y = base + (1.2 + e / fall.x + j * e * .12) * unit * px.y;
      if (v.y < part.y && v.x > 0. && v.x < part.x) s += texture(art, v).a;
    }
    s = s / 7. * (.55 + .45 * exp(-e * .16)) * smoothstep(-1.5, .2, d) * smoothstep(64., 6., e) * dark;
  }
  o = q + vec4(deep * .6 * s, s) * (1. - q.a);
}`;
/** 장면의 빛. lamp 는 빛이 오는 쪽(화면에서 오른쪽과 아래가 +), cast 는 그림자의 [길이, 기울기], base 는 바닥의 높이입니다. */
export type Lit = { key: Tint; dim: Tint; glow: Tint; deep: Tint; lamp: readonly [number, number]; edge: number; dark: number; cast: readonly [number, number]; base: number };

const image = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = src;
  });

function link(gl: WebGL2RenderingContext, v: string, f: string) {
  const prog = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
  return prog;
}

const STRIDE = 9;

/** 세 점을 잇되 가운데 관절을 둥글게 굽힙니다. */
export function limb(a: Pt, j: Pt, b: Pt, round = 0.42, n = 7): Pt[] {
  const mix = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const [p, q] = [mix(j, a, round), mix(j, b, round)];
  const out: Pt[] = [a, mix(a, p, 0.5)];
  for (let i = 0; i <= n; i++) out.push(mix(mix(p, j, i / n), mix(j, q, i / n), i / n));
  out.push(mix(q, b, 0.5), b);
  return out;
}

/** 점들을 고르게 다시 찍습니다. 양 끝은 촘촘하게 두어 둥글린 끝이 각지지 않습니다. */
export function even(pts: Pt[], n = 26): Pt[] {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = len[pts.length - 1];
  let i = 1;
  return Array.from({ length: n + 1 }, (_, k): Pt => {
    const u = k / n;
    const d = L * (0.35 * u + 0.65 * (0.5 - 0.5 * Math.cos(u * Math.PI)));
    while (i < pts.length - 1 && len[i] < d) i++;
    const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
  });
}
/** 반지름이 반폭과 같은 둥근 끝. d 는 끝에서 들어온 거리, r 은 반지름입니다. */
export const cap = (d: number, r: number) => Math.sqrt(clamp(1 - (1 - clamp(d / r)) ** 2, 0.004));

/** 두 마디 관절이 a 에서 b 에 닿도록 가운데 관절을 구합니다. side 는 어느 쪽으로 굽힐지입니다. */
export function reach(a: Pt, b: Pt, l1: number, l2: number, side: number): { joint: Pt; end: Pt } {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const raw = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 0.5), (l1 + l2) * 0.998);
  const [ux, uy] = [dx / raw, dy / raw];
  const m = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * side;
  return { joint: [a[0] + ux * m - uy * h, a[1] + uy * m + ux * h], end: [a[0] + ux * d, a[1] + uy * d] };
}

export type Box = { x: number; y: number; k: number }; // 낙서 (0, 0)이 놓이는 화면 자리와 한 칸의 크기

export class Painter {
  private data = new Float32Array(1 << 18);
  private index = new Uint32Array(1 << 17);
  private n = 0;
  private m = 0;
  private mat: Mat = [1, 0, 0, 1, 0, 0];
  private stack: Mat[] = [];
  private lenses: { from: number; to: number; at: [number, number, number, number] }[] = []; // 둥근 창 안에만 찍을 구간
  private fbo: WebGLFramebuffer;
  private sheet: WebGLTexture;
  private vao: WebGLVertexArrayObject;
  private size = [0, 0]; // 종이의 크기
  private used = [1, 1]; // 그 가운데 이번 장이 쓰는 크기
  private ratio = 1;
  private area = [1, 1, -1, -1]; // 이번 장에서 붓이 닿은 자리
  private box: Box = { x: 0, y: 0, k: 1 };
  fade = 1;
  scale = 1;
  /** 주면 종이 테두리 대신 장면의 빛으로 물들입니다. */
  lit: Lit | null = null;
  /** 지금부터 그리는 것을 통째로 이 색으로 물들입니다. 멀리 있는 사람들을 배경 빛깔로 물릴 때 씁니다. */
  wash: Tint = WHITE;

  /** 켜 두면 덮지 않고 빛처럼 더해 그립니다. */
  shine = false;
  /** 켜 두면 먹처럼 검은 곳에도 wash 의 빛이 옅게 얹힙니다. 어두운 방에서 검은 외투가 묻히지 않게 합니다. */
  lift = false;

  private constructor(
    private gl: WebGL2RenderingContext,
    private prog: WebGLProgram,
    private paste: WebGLProgram,
    private sun: WebGLProgram,
    private paper: Tint,
    private ring: number,
    private fall: number,
    private pieces: Record<string, Piece>,
  ) {
    this.fbo = gl.createFramebuffer()!;
    this.sheet = gl.createTexture()!;
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.index.byteLength, gl.DYNAMIC_DRAW);
    let at = 0;
    for (const [name, k] of [['p', 2], ['t', 2], ['c', 4], ['s', 1]] as const) {
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, k, gl.FLOAT, false, STRIDE * 4, at * 4);
      at += k;
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** WebGL2 가 없거나 그림을 못 받으면 null 입니다. 그때는 밑에 깔린 멈춘 그림이 보입니다. */
  static async open(canvas: HTMLCanvasElement, { paper = [0.984, 0.972, 0.945] as Tint, ring = 2.4, fall = 0, kit = PUPPETS } = {}) {
    const gl = canvas.getContext('webgl2', { ...GL_BASE, antialias: false });
    if (!gl) return null;
    try {
      const images = await Promise.all(kit.sheets.map(image));
      const prog = link(gl, VERT, FRAG);
      const p = new Painter(gl, prog, link(gl, FULL, PASTE), link(gl, FULL, LIT), paper, ring, fall, kit.atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.useProgram(prog);
      images.forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(prog, i ? 'b' : 'a'), i);
      });
      return p;
    } catch {
      return null;
    }
  }

  /**
   * 화면 크기를 맞추고 새 장을 폅니다.
   * view 를 주면 화면에 없는 종이에 그 크기만큼만 그립니다. 종이는 가장 큰 칸에 맞춰 한 번만 늘리고, 그림은 왼쪽 아래 구석에 놓입니다.
   */
  begin({ x, y, k }: Box, view?: { w: number; h: number; ratio: number }) {
    const cv = this.gl.canvas as HTMLCanvasElement;
    const [w, h] = view ? [view.w, view.h] : [cv.clientWidth, cv.clientHeight];
    const r = view?.ratio ?? Math.min(devicePixelRatio || 1, 2, 3000 / Math.max(w, h, 1)) * this.scale;
    const [uw, uh] = (this.used = [Math.max(1, Math.round(w * r)), Math.max(1, Math.round(h * r))]);
    this.ratio = uw / Math.max(1, w);
    const [W, H] = view ? [Math.max(uw, this.size[0]), Math.max(uh, this.size[1])] : [uw, uh];
    const { gl } = this;
    if (cv.width !== W || cv.height !== H || this.size[0] !== W || this.size[1] !== H) {
      [cv.width, cv.height] = [W, H];
      this.size = [W, H];
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.sheet);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sheet, 0);
    }
    this.box = { x, y, k };
    this.n = this.m = 0;
    this.lenses = [];
    this.area = [1, 1, -1, -1];
    this.fade = 1;
    this.wash = WHITE;
    this.shine = this.lift = false;
    this.stack = [];
    this.mat = [(2 * k) / w, 0, 0, (-2 * k) / h, (2 * x) / w - 1, 1 - (2 * y) / h];
  }

  /** 모아 둔 것을 한 번에 찍어 화면에 붙입니다. */
  end(k = 1) {
    const { gl, lit } = this;
    const [W, H] = this.used;
    const r = this.ratio;
    const paste = lit ? this.sun : this.paste;
    gl.viewport(0, 0, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.n * STRIDE));
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, this.index.subarray(0, this.m));
    const lens = gl.getUniformLocation(this.prog, 'lens');
    const strike = (from: number, to: number, [x, y, rx, ry]: readonly number[]) => {
      if (to <= from) return;
      gl.uniform4f(lens, ((x + 1) / 2) * W, ((y + 1) / 2) * H, (rx / 2) * W, (ry / 2) * H);
      gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4);
    };
    let done = 0;
    for (const { from, to, at } of this.lenses) {
      strike(done, from, [0, 0, 0, 0]);
      strike(from, to, at);
      done = to;
    }
    strike(done, this.m, [0, 0, 0, 0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(paste);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.sheet);
    // 붓이 닿은 자리만 붙입니다. 빈 종이까지 훑지 않아 한결 가볍습니다.
    const edge = Math.ceil(lit ? 66 * this.box.k * r : (this.ring * 3.4 + this.fall * 1.5) * r * k) + 2;
    const [x0, y0, x1, y1] = this.area.map((v, i) => clamp(Math.round(((v + 1) / 2) * (i % 2 ? H : W)) + (i < 2 ? -edge : edge), 0, i % 2 ? H : W));
    if (x1 <= x0 || y1 <= y0) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x0, y0, x1 - x0, y1 - y0);
    const at = (n: string) => gl.getUniformLocation(paste, n);
    gl.uniform1i(at('art'), 2);
    gl.uniform2f(at('px'), 1 / this.size[0], 1 / this.size[1]);
    gl.uniform2f(at('part'), W / this.size[0], H / this.size[1]);
    if (lit) {
      const unit = this.box.k * r;
      const len = Math.hypot(...lit.lamp) || 1;
      gl.uniform1f(at('unit'), unit);
      gl.uniform1f(at('base'), (H - (this.box.y + lit.base * this.box.k) * r) / this.size[1]);
      gl.uniform1f(at('dark'), lit.dark);
      gl.uniform1f(at('edge'), lit.edge);
      gl.uniform2f(at('lamp'), lit.lamp[0] / len, -lit.lamp[1] / len);
      gl.uniform2f(at('fall'), ...lit.cast);
      for (const n of ['key', 'dim', 'glow', 'deep'] as const) gl.uniform3f(at(n), ...lit[n]);
    } else {
      gl.uniform1f(at('ring'), this.ring * r * k);
      gl.uniform1f(at('fall'), this.fall * r * k);
      gl.uniform3f(at('paper'), ...this.paper);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  /** 안에서 그리는 것을 타원 창 안에만 보이게 합니다. 겹쳐 쓰거나 halo 안에서 쓰지 않습니다. */
  clip(x: number, y: number, rx: number, ry: number, draw: () => void) {
    const [a, b, c, d, e, f] = this.mat;
    const from = this.m;
    draw();
    this.lenses.push({ from, to: this.m, at: [a * x + c * y + e, b * x + d * y + f, Math.hypot(a, c) * rx, Math.hypot(b, d) * ry] });
  }
  /** 안에서 그리는 것을 통째로 옮기고 돌립니다. */
  group(x: number, y: number, deg: number, sx: number, sy: number, draw: () => void) {
    this.stack.push(this.mat);
    const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
    this.mat = this.mul([c * sx, s * sx, -s * sy, c * sy, x, y]);
    draw();
    this.mat = this.stack.pop()!;
  }
  private mul([a, b, c, d, e, f]: Mat): Mat {
    const [A, B, C, D, E, F] = this.mat;
    return [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F];
  }

  private vert(x: number, y: number, u: number, v: number, t: Tint, alpha: number, sheet: number) {
    const [a, b, c, d, e, f] = this.mat;
    const o = this.n * STRIDE;
    const D = this.data;
    const [px, py] = [a * x + c * y + e, b * x + d * y + f];
    const A = this.area;
    if (px < A[0]) A[0] = px;
    if (py < A[1]) A[1] = py;
    if (px > A[2]) A[2] = px;
    if (py > A[3]) A[3] = py;
    D[o] = px;
    D[o + 1] = py;
    D[o + 2] = u;
    D[o + 3] = v;
    D[o + 4] = t[0] * this.wash[0];
    D[o + 5] = t[1] * this.wash[1];
    D[o + 6] = t[2] * this.wash[2];
    D[o + 7] = alpha * this.fade;
    D[o + 8] = sheet | (this.shine ? 8 : 0) | (this.lift ? 16 : 0);
    return this.n++;
  }
  /**
   * 안에서 그린 것의 뒤에, 같은 모양을 한 가지 색으로 조금씩 밀어 깝니다. 어두운 방에서 사람과 고양이의 둘레에 걸리는 빛입니다.
   * rims 는 [미는 방향 x, y, 색, 진하기]이고 거리는 지금 칸의 크기를 따릅니다.
   */
  halo(rims: readonly (readonly [number, number, Tint, number])[], draw: () => void) {
    const [n, m] = [this.n, this.m];
    draw();
    const [N, M] = [this.n - n, this.m - m];
    const { data: D, index: I } = this;
    if (!N || (this.n + N * rims.length) * STRIDE > D.length || this.m + M * rims.length > I.length) return;
    I.copyWithin(m + M * rims.length, m, m + M);
    const [a, b, c, d] = this.mat;
    rims.forEach(([x, y, tint, alpha], i) => {
      const base = this.n;
      const [dx, dy] = [a * x + c * y, b * x + d * y];
      D.copyWithin(base * STRIDE, n * STRIDE, (n + N) * STRIDE);
      for (let o = base * STRIDE; o < (base + N) * STRIDE; o += STRIDE) {
        D[o] += dx;
        D[o + 1] += dy;
        [D[o + 4], D[o + 5], D[o + 6]] = tint;
        D[o + 7] *= alpha;
        D[o + 8] |= 4;
      }
      for (let j = 0; j < M; j++) I[m + i * M + j] = I[m + M * rims.length + j] - n + base;
      this.n += N;
      this.area = [Math.min(this.area[0], this.area[0] + dx), Math.min(this.area[1], this.area[1] + dy), Math.max(this.area[2], this.area[2] + dx), Math.max(this.area[3], this.area[3] + dy)];
    });
    this.m += M * rims.length;
  }
  private quad(a: number, b: number, c: number, d: number) {
    const I = this.index;
    I[this.m++] = a;
    I[this.m++] = b;
    I[this.m++] = c;
    I[this.m++] = b;
    I[this.m++] = d;
    I[this.m++] = c;
  }
  private room(k: number) {
    return (this.n + k) * STRIDE < this.data.length && this.m + k * 6 < this.index.length;
  }

  /** 조각 하나. warp 를 주면 그물에 입혀 휩니다. */
  sprite(name: Name, x: number, y: number, deg = 0, sx = 1, sy = sx, look: Look & { warp?: (x: number, y: number) => Pt } = {}) {
    const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
    this.plate(name, [c * sx, s * sx, -s * sy, c * sy, x, y], look);
  }
  /** 조각을 아무 평행사변형에나 눕힙니다. */
  plate(name: Name, m: Mat, { tint = WHITE, alpha = 1, warp }: Look & { warp?: (x: number, y: number) => Pt } = {}) {
    const { uv, box, on = 0 } = this.pieces[name];
    if (!box || !this.room(120)) return;
    const [x0, y0, x1, y1] = box;
    const n = warp ? 9 : 1;
    const base = this.n;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        let p: Pt = [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / n];
        if (warp) p = warp(p[0], p[1]);
        this.vert(m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5], uv[0] + (uv[2] * i) / n, uv[1] + (uv[3] * j) / n, tint, alpha, on);
      }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.quad(base + j * (n + 1) + i, base + j * (n + 1) + i + 1, base + (j + 1) * (n + 1) + i, base + (j + 1) * (n + 1) + i + 1);
  }

  /**
   * 점들을 따라 휘는 띠. width(s) 는 뿌리(0)에서 끝(1)까지의 반폭이고, 나아가는 방향의 오른쪽이 앞(+)입니다.
   * grow 는 둘레로 더 넓힐 폭, from..to 는 결 그림에서 쓸 구간입니다. slant 는 뒤와 앞 가장자리를 나아가는 방향으로 따로 미는 거리로, 밑단을 비스듬히 자를 때 씁니다.
   */
  ribbon(name: Name, pts: Pt[], width: number | ((s: number) => number | Pt), { tint = WHITE, alpha = 1, grow = 0, from = 0, to = 1, slant }: Omit<Look, 'alpha'> & { alpha?: number | ((s: number) => number); grow?: number | ((s: number) => number); from?: number; to?: number; slant?: (s: number) => Pt } = {}) {
    const { uv, core = 1, on = 0 } = this.pieces[name];
    const n = pts.length;
    if (n < 2 || !this.room(n * 2)) return;
    const len = [0];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = len[n - 1] || 1;
    for (let i = 0; i < n; i++) {
      const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]];
      let [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const d = Math.hypot(dx, dy) || 1;
      [dx, dy] = [dx / d, dy / d];
      const s = len[i] / total;
      const w = typeof width === 'number' ? width : width(s);
      const [l, r] = typeof w === 'number' ? [w, w] : w;
      const more = typeof grow === 'number' ? grow : grow(s);
      const [L, R] = [(l + more) / core, (r + more) / core];
      const end = i === 0 ? -more : i === n - 1 ? more : 0;
      const [x, y] = [pts[i][0] + dx * end, pts[i][1] + dy * end];
      const [sl, sr] = slant ? slant(s) : [0, 0];
      const u = uv[0] + uv[2] * (from + (to - from) * s);
      const al = typeof alpha === 'number' ? alpha : alpha(s); // 띠를 따라 진하기를 바꿀 수 있습니다
      const a = this.vert(x + dy * L + dx * sl, y - dx * L + dy * sl, u, uv[1], tint, al, on);
      this.vert(x - dy * R + dx * sr, y + dx * R + dy * sr, u, uv[1] + uv[3], tint, al, on);
      if (i) this.quad(a - 2, a - 1, a, a + 1);
    }
  }

  /** 붓펜으로 그은 선. 끝이 가늘어집니다. */
  ink(pts: Pt[], w = 0.5, { taper = 0.5, ...look }: Look & { taper?: number } = {}) {
    this.ribbon('line', pts, (s) => w * (1 - taper + taper * Math.min(1, Math.min(s, 1 - s) * 5)), look);
  }
  /** 동그란 덩어리. 결은 name 에서 가져옵니다. */
  blob(name: Name, x: number, y: number, rx: number, ry = rx, { grow = 0, ...look }: Look & { grow?: number } = {}) {
    const n = rx > 4 ? 20 : 10;
    const [a, b] = [rx + grow, ry + grow];
    const pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => [x, y - b * Math.cos((i / n) * Math.PI)]);
    this.ribbon(name, pts, (s) => a * Math.sqrt(Math.max(0.002, 1 - (2 * s - 1) ** 2)), { from: 0.15, to: 0.85, ...look });
  }
  /** 먹으로 채운 동그라미 */
  dot(x: number, y: number, rx: number, ry = rx, look: Look = {}) {
    this.blob('edge', x, y, rx, ry, look);
  }
  /** 결 없이 고르게 칠한 다각형. 볼록한 모양만 받습니다. */
  flat(pts: Pt[], tint: Tint, alpha = 1) {
    if (!this.room(pts.length)) return;
    const a = pts.map(([x, y]) => this.vert(x, y, 0, 0, tint, alpha, 2))[0];
    for (let i = 1; i < pts.length - 1; i++) this.index.set([a, a + i, a + i + 1], (this.m += 3) - 3);
  }
}

/** 숫자를 부드럽게 잇는 도구 */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => ((t = clamp(t)), t * t * (3 - 2 * t));
/** a..b 를 지나는 동안 0에서 1로 */
export const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** a 에서 켜져 b 에서 꺼지는 봉우리. fade 는 켜지고 꺼지는 데 걸리는 시간입니다. */
export const during = (t: number, a: number, b: number, fade = 0.4) => span(t, a, a + fade) * (1 - span(t, b - fade, b));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)];

/** 매듭 사이를 부드럽게 잇는 폭. [자리, 값] 을 순서대로 받습니다. */
export const shape =
  (...stops: [number, number][]) =>
  (s: number) => {
    let i = 1;
    while (i < stops.length - 1 && s > stops[i][0]) i++;
    const [[a, p], [b, q]] = [stops[i - 1], stops[i]];
    return lerp(p, q, ease((s - a) / (b - a)));
  };

/**
 * 매듭을 멈칫거리지 않고 한 획으로 지나는 폭. shape 는 매듭마다 기울기가 0이라 둘레에 마디가 지므로, 몸의 옆선은 이것으로 그립니다.
 * 매듭 밖으로 튀어나오지 않게 기울기를 눌러 둡니다(단조 삼차 보간).
 */
export const contour = (...stops: [number, number][]) => {
  const n = stops.length;
  const d = stops.slice(1).map(([b, q], i) => (q - stops[i][1]) / (b - stops[i][0]));
  const m = stops.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (s: number) => {
    let i = 1;
    while (i < n - 1 && s > stops[i][0]) i++;
    const [[a, p], [b, q]] = [stops[i - 1], stops[i]];
    const [h, u] = [b - a, clamp((s - a) / (b - a))];
    const [u2, u3] = [u * u, u * u * u];
    return (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * h * m[i - 1] + (3 * u2 - 2 * u3) * q + (u3 - u2) * h * m[i];
  };
};

/** 여러 값을 저마다의 스프링으로 끌고 갑니다. to 로 목표만 바꾸면 어떤 자세에서든 이어서 움직입니다. */
export class Springs<T extends Record<string, number>> {
  v: T;
  private goal: T;
  private speed: Record<string, number> = {};
  private w: Record<string, number> = {};
  private damp: Record<string, number> = {};
  constructor(from: T) {
    this.v = { ...from };
    this.goal = { ...from };
  }
  /** 목표까지 대략 sec 초에 닿습니다. bounce 를 주면 살짝 지나쳤다 돌아옵니다. */
  to(goal: Partial<T>, sec = 0.6, bounce = 0) {
    for (const k in goal) {
      (this.goal as Record<string, number>)[k] = goal[k]!;
      this.w[k] = Math.min(5.4 / sec, 48); // 이보다 빠르면 한 걸음(1/120초) 안에서 튀어 오릅니다
      this.damp[k] = 1 - bounce;
    }
  }
  set(now: Partial<T>) {
    for (const k in now) {
      (this.v as Record<string, number>)[k] = (this.goal as Record<string, number>)[k] = now[k]!;
      this.speed[k] = 0;
    }
  }
  step(dt: number) {
    const v = this.v as Record<string, number>;
    for (const k in v) {
      const w = this.w[k];
      if (!w) continue;
      const s = this.speed[k] ?? 0;
      this.speed[k] = s + ((this.goal[k] - v[k]) * w * w - 2 * this.damp[k] * w * s) * dt;
      v[k] += this.speed[k] * dt;
    }
  }
}

/** 몸짓을 적는 대본. yield 한 초만큼 기다렸다가 다음 줄로 넘어갑니다. */
export type Script = Generator<number, void, void>;
export class Player {
  private wait = 0;
  constructor(private script: Script | null = null) {}
  run(script: Script | null) {
    this.script = script;
    this.wait = 0;
  }
  get busy() {
    return !!this.script;
  }
  step(dt: number) {
    this.wait -= dt;
    while (this.script && this.wait <= 0) {
      const { value, done } = this.script.next();
      if (done) this.script = null;
      else this.wait += value;
    }
  }
}
