'use client';
/**
 * 소개 페이지 끝의 밤 언덕. 붓으로 칠한 그림(scripts/paint/hill.py) 위로 바람이 지나갑니다.
 * - 바람은 왼쪽에서 오른쪽으로 물결처럼 밀려옵니다(GUST). 풀, 머리카락, 목도리가 모두 이 바람 하나를 따라 움직여 따로 놀지 않습니다.
 * - 풀은 그림 위에 한 올씩 심은 가는 잎(plant)이고, 뿌리는 박힌 채 끝만 눕습니다. 색은 그 자리의 그림에서 떠 옵니다. 바람이 지나는 자리는 잎이 뒤집히듯 밝아집니다.
 * - 머리는 따로 뽑은 그림(hill-hair.webp)을 결대로 가늘게 나눈 가닥(comb)입니다. 새로 그린 올은 없고, 풀처럼 뿌리는 박힌 채 끝만 저마다 조금씩 늦게 흔들립니다. 헤드셋과 목도리 뒤에 그립니다.
 * - 목도리 자락과 고양이 꼬리는 곧게 편 그림(hill-scarf.webp, hill-tail.webp)을 마디마다 스프링이 달린 줄에 입힌 것입니다. 고양이에 손을 대면 귀를 털며 꼬리를 홱 뿌리칩니다.
 * 그림은 처음부터 <img> 로 보이고, 스크롤이 멎은 사이에 조금씩 준비해, 다 되면 같은 자리에 캔버스를 겹칩니다. 화면 밖, 화면을 옮기는 동안, 움직임 줄이기 설정에서는 그리지 않습니다.
 */
import { useEffect, useRef } from 'react';
import hill from './hill.json';
import s from './night.module.css';
import { bitmap } from '@/lib/bitmap';
import { calm, yields } from '@/lib/pace';
import { GL_BASE } from '@/lib/webgl';

/** 그림이 바뀌면 주소도 바뀝니다. 브라우저에 남은 옛 언덕과 새 머리, 목도리가 겹쳐 보이지 않게 합니다. */
const art = (name: string) => `/about/hill${name}.webp?v=${hill.v}`;

/** 캔버스는 언덕 그림(2400 x 1200)과 그 아래로 이어지는 풀밭까지 덮습니다. */
const [W, H] = [2400, 1600];
/** 지금 이 자리에 부는 바람의 세기(0..1). 큰 물결 둘이 겹쳐 셌다 잦아들었다 합니다. 아래 gust 와 같은 식입니다. */
const GUST = `float gust(vec2 p,float t){
  float a=.5+.5*sin(p.x*.0042-t*1.15+.7*sin(p.y*.006+t*.21));
  float b=.5+.5*sin(p.x*.0101-t*1.9+p.y*.008+1.7*sin(t*.13));
  return clamp((a*a*.8+b*.28)*(.72+.28*sin(t*.31+1.)),0.,1.);
}`;
const gust = (x: number, y: number, t: number) => {
  const a = 0.5 + 0.5 * Math.sin(x * 0.0042 - t * 1.15 + 0.7 * Math.sin(y * 0.006 + t * 0.21));
  const b = 0.5 + 0.5 * Math.sin(x * 0.0101 - t * 1.9 + y * 0.008 + 1.7 * Math.sin(t * 0.13));
  return Math.min(1, Math.max(0, (a * a * 0.8 + b * 0.28) * (0.72 + 0.28 * Math.sin(t * 0.31 + 1))));
};
const PLACE = `gl_Position=vec4(p.x/${W / 2}.-1.,1.-p.y/${H / 2}.,0.,1.);`;
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,p.y);${PLACE}}`;
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D img;uniform sampler2D wind;uniform sampler2D foot;uniform float t;uniform float ear;
${GUST}
void main(){
  vec2 at=v/vec2(2400.,1200.);
  vec3 w=at.y<1.?texture2D(wind,at).rgb:vec3(0.,.5,0.);
  float g=gust(v,t);
  vec2 o=vec2(0.);
  o.x-=w.g*(7.*g+1.6*sin(t*3.1-v.x*.05+v.y*.03));
  vec2 d=(at-vec2(.605,.525))*vec2(2.,1.);
  o+=ear*exp(-dot(d,d)*1100.)*vec2(10.8*sin(t*64.),1.8);
  vec2 q=v+o;
  vec4 c=q.y<1200.?texture2D(img,q/vec2(2400.,1200.)):vec4(0.);
  if(q.y>1000.){vec4 f=texture2D(foot,vec2(q.x/2400.,min(.999,(q.y-1000.)/700.)));c=f+c*(1.-f.a);}
  c.rgb*=1.+w.g*(.62*g-.16);
  gl_FragColor=vec4(min(c.rgb,c.a),c.a);
}`;

/* 풀 한 올. at 은 뿌리, as 는 [줄기를 따라간 자리, 옆, 길이, 처음 기운 각도], sway 는 [바람에 눕는 정도, 저마다의 박자] */
const BLADE_VERT = `attribute vec2 at;attribute vec4 as;attribute vec2 sway;attribute vec3 tint;uniform float t;varying vec3 c;
${GUST}
void main(){
  float g=gust(at,t);
  float a=as.w+sway.x*(.1+1.05*g+(.05+.16*g)*sin(t*(3.4+sway.y*1.8)+sway.y*40.));
  vec2 r=vec2(sin(as.w),-cos(as.w)),e=vec2(sin(a),-cos(a));
  float u=as.x;
  vec2 dir=normalize(mix(r,e,u));
  vec2 p=at+as.z*(u*(1.-u)*r+u*u*e)+vec2(-dir.y,dir.x)*as.y*(1.-u*u*.92);
  c=tint*(1.+(sway.x>0.?1.:0.)*(.75*g-.18)*(.35+u));
  ${PLACE}
}`;
const BLADE_FRAG = 'precision mediump float;varying vec3 c;void main(){gl_FragColor=vec4(min(c,1.),1.);}';

/** 풀밭이 바닥글로 녹는 자리. 이미 그린 그림에 투명도만 곱합니다. */
const SINK_VERT = `attribute vec3 e;varying float a;void main(){a=e.z;vec2 p=e.xy;${PLACE}}`;
const SINK_FRAG = 'precision mediump float;varying float a;void main(){gl_FragColor=vec4(a);}';
const FLOOR = W * 0.66; // 구역이 끝나는 자리. night.module.css 의 .night padding-bottom 과 같은 0.16 입니다

const STRIP_VERT = `attribute vec4 q;varying vec2 v;void main(){v=q.zw;vec2 p=q.xy;${PLACE}}`;
/* 머리 한 가닥. at 은 그림 속 제자리, as 는 [뿌리에서 끝까지, 가로지른 자리, 옆머리 쪽(-1..1), 저마다의 박자] */
const LOCK_VERT = `attribute vec2 at;attribute vec4 as;uniform float t;varying vec2 v;varying vec3 k;
${GUST}
void main(){
  float g=gust(at,t);
  float u=as.x*as.x*(1.6-.6*as.x);
  float d=u*(24.*g-3.+(4.+9.*g)*sin(t*(2.2+as.w*1.0)-as.z*1.7+as.w*12.));
  vec2 p=at+vec2(d,-abs(d)*(.16+.12*as.z));
  v=(at-vec2(985.,318.))/vec2(198.,190.);
  k=vec3(as.y,as.x,(g-.3)*u*(.25+as.w*.9));
  ${PLACE}
}`;
const LOCK_FRAG = `precision mediump float;varying vec2 v;varying vec3 k;uniform sampler2D img;
void main(){
  vec4 c=texture2D(img,v);
  c*=smoothstep(1.,.45,abs(k.x))*smoothstep(0.,.18,k.y);
  gl_FragColor=vec4(min(c.rgb*(1.+k.z),c.a),c.a);
}`;

const STRIP_FRAG = 'precision mediump float;varying vec2 v;uniform sampler2D img;void main(){gl_FragColor=texture2D(img,v);}';

/** 언덕 등성이의 높이. hill.py 의 ridge 와 같습니다. */
const ridge = (x: number) => 1010 - 128 * Math.exp(-(((x - 1230) / 620) ** 2)) + 26 * Math.sin(x / 260 + 0.6) + 40 * ((x - 1230) / 1200) ** 2;
const STEM = 4; // 풀 한 올의 마디 수
const BLADES = 7000;
const STRIDE = 11;

/** 풀을 뒤에서 앞으로 심습니다. look 은 그 자리에 칠해진 색, free 는 풀이 난 자리인지 알려 줍니다. */
function plant(look: (x: number, y: number) => [number, number, number], free: (x: number, y: number) => boolean) {
  const data = new Float32Array(BLADES * (STEM * 2 + 1) * STRIDE);
  const index = new Uint16Array(BLADES * (STEM * 2 - 1) * 3);
  let [count, at, n] = [0, 0, 0];
  const add = (x: number, y: number, long: number, wide: number, lean: number, flex: number, root: number[], tip: number[]) => {
    const [first, beat] = [count, Math.random()];
    for (let i = 0; i <= STEM; i++) {
      const u = i / STEM;
      for (let side = i < STEM ? -1 : 0; side <= (i < STEM ? 1 : 0); side += 2) {
        data[at++] = x;
        data[at++] = y;
        data[at++] = u;
        data[at++] = side * wide;
        data[at++] = long;
        data[at++] = lean;
        data[at++] = flex;
        data[at++] = beat;
        for (let k = 0; k < 3; k++) data[at++] = root[k] + (tip[k] - root[k]) * u;
        count++;
      }
      for (let k = i ? first + i * 2 - 2 : count; k < first + i * 2 - (i < STEM ? 0 : 1); k++) {
        index[n++] = k;
        index[n++] = k + 1;
        index[n++] = k + 2;
      }
    }
  };
  const roots = Array.from({ length: BLADES }, () => {
    const x = -30 + Math.random() * (W + 60);
    const top = ridge(x) + 3;
    return [x, top + Math.random() ** 1.15 * (H + 40 - top)];
  }).sort((a, b) => a[1] - b[1]);
  for (const [x, y] of roots) {
    if (!free(x, y)) continue;
    const near = Math.min(1, (y - ridge(x)) / 420);
    let long = (30 + 26 * near) * (0.6 + Math.random() * 0.75);
    if (!free(x, y - long * 0.75)) long *= 0.5; // 앉은 둘과 물건을 가리지 않습니다
    const c = look(x, y);
    const v = 0.8 + Math.random() * 0.75;
    add(x, y + 4, long, 1.3 + near * 1.1 + Math.random() * 0.8, 0.2 + (Math.random() - 0.4) * 0.7, 0.62 + Math.random() * 0.5, c.map((q) => q * 0.62), [c[0] * v * 1.24, c[1] * v * 1.18, c[2] * v]);
  }
  return { data: data.subarray(0, at), index: index.subarray(0, n) };
}

/** 머리 그림을 가마에서 목덜미로 흐르는 결대로 가닥가닥 나눕니다. 결은 hill.py 의 hair 와 같은 식입니다. */
function comb() {
  const [locks, parts] = [280, 9];
  const line = (e: number, d: number) => {
    const y = 258 + 232 * d - 22 * e * e * d;
    const half = y < 372 ? 124 * Math.sqrt(Math.max(0, 1 - ((y - 372) / 116) ** 2)) : y < 440 ? 124 - ((y - 372) / 68) * 12 : 112 - ((y - 440) / 50) * 30;
    return [1084 + (e * half - 16 * (1 - d) ** 2) * 0.68, 484 + (y - 484) * 0.68];
  };
  const data: number[] = [];
  // 안쪽 가닥부터 그려, 겉머리가 위에서 갈라집니다
  const list = Array.from({ length: locks }, (_, i) => ({ e: Math.sin((Math.random() - 0.5) * Math.PI), from: 0.02 + 0.5 * (1 - i / locks) + Math.random() * 0.08, long: i / locks }));
  for (const { e, from, long } of list) {
    const to = Math.min(1, from + 0.5 + Math.random() * 0.35 * (1.3 - long));
    const [wide, beat] = [3 + Math.random() * 3.6, Math.random()];
    const at = (n: number, side: number) => {
      const u = n / parts;
      const [x, y] = line(e, from + (to - from) * u);
      return [x + side * wide * (1 - 0.72 * u * u), y, u, side, e, beat];
    };
    for (let n = 0; n < parts; n++) data.push(...at(n, -1), ...at(n, 1), ...at(n + 1, -1), ...at(n, 1), ...at(n + 1, -1), ...at(n + 1, 1));
  }
  return new Float32Array(data);
}

/** 목도리 자락의 뿌리 자리와 길이. hill.py 의 DRAPE, hill-scarf.webp 를 자른 자리와 맞춥니다. */
const SCARF = { x: 1150, y: 548, before: 10, length: 360, half: 60 };
/** 꼬리의 뿌리 자리와 길이. 그림(2400 x 1200) 좌표이고 hill.py 의 SEAT, TAIL 과 맞춥니다. */
const TAIL = { x: 1508, y: 952, before: 27, length: 326, half: 40.8 };
const JOINTS = 24;
const deg = Math.PI / 180;
/** 뿌리(0)에서 끝(1)까지 말려 있는 각도 */
const CURL: [number, number][] = [[0, 20], [0.2, 6], [0.45, -32], [0.65, -76], [0.85, -120], [1, -160]];
/** 바람에 뜬 자락의 각도 */
const DRAPE: [number, number][] = [[0, -12], [0.12, -8], [0.34, 17], [0.5, 8], [0.66, -10], [0.84, -26], [1, -24]];
const angleAt = (curve: [number, number][], u: number) => {
  const i = Math.max(1, curve.findIndex(([x]) => x >= u));
  const [[x0, a0], [x1, a1]] = [curve[i - 1], curve[i]];
  return (a0 + ((a1 - a0) * (u - x0)) / (x1 - x0)) * deg;
};
/** 마디의 각도를 이어 띠의 두 가장자리를 냅니다. */
const lay = (strip: Float32Array, angle: number[], { x: x0, y: y0, before, length, half }: typeof TAIL) => {
  const gap = length / (JOINTS - 1);
  let [x, y] = [x0 - before * Math.cos(angle[0]), y0 - before * Math.sin(angle[0])];
  for (let i = 0; i < JOINTS; i++) {
    const [c, s] = [Math.cos(angle[i]), Math.sin(angle[i])];
    const [nx, ny] = [-s * half, c * half];
    const u = i / (JOINTS - 1);
    strip.set([x - nx, y - ny, u, 0, x + nx, y + ny, u, 1], i * 8);
    x += c * gap;
    y += s * gap;
  }
  return strip;
};

/** 바람에 나부끼는 목도리 자락. 물결이 뿌리에서 끝으로 흘러가고, 바람이 세면 곧게 뜨고 잦아들면 처집니다. */
function makeScarf() {
  const rest = Array.from({ length: JOINTS }, (_, i) => angleAt(DRAPE, i / (JOINTS - 1)));
  const angle = [...rest];
  const speed = rest.map(() => 0);
  const strip = new Float32Array(JOINTS * 8);
  let ripple = 0;
  let sag = 0;
  return (dt: number, now: number) => {
    const g = gust(SCARF.x + 120, SCARF.y, now);
    sag += (0.42 - g - sag) * (1 - Math.exp(-dt * 1.6));
    ripple += dt * (2.1 + g * 1.9);
    for (let i = 0; i < JOINTS; i++) {
      const u = i / (JOINTS - 1);
      const wave = Math.sin(ripple - u * 5.2) * (0.13 + 0.3 * g) + Math.sin(ripple * 1.7 - u * 9) * 0.09 * g;
      const to = rest[i] * (0.62 + 0.3 * sag) + sag * 0.62 * Math.min(1, u * 2.2) + wave * Math.min(1, u * 1.7);
      const w = 17 - 6 * u;
      for (let n = 0; n < 2; n++) {
        speed[i] += ((to - angle[i]) * w * w - 1.7 * w * speed[i]) * (dt / 2);
        angle[i] += speed[i] * (dt / 2);
      }
    }
    return lay(strip, angle, SCARF);
  };
}

/** 스프링으로 이은 꼬리. flick 을 부르면 위로 치켜들었다가 바깥으로 홱 뿌리치고 다시 말립니다. */
function makeTail() {
  const rest = Array.from({ length: JOINTS }, (_, i) => angleAt(CURL, i / (JOINTS - 1)));
  const angle = [...rest];
  const speed = rest.map(() => 0);
  const strip = new Float32Array(JOINTS * 8);
  let flicked = -10;
  let clock = 0;
  const step = (dt: number) => {
    clock += dt;
    for (let i = 0; i < JOINTS; i++) {
      const u = i / (JOINTS - 1);
      const t = clock - flicked - u * 0.07; // 뿌리에서 끝으로 늦게 전해집니다
      let to = rest[i] + Math.sin(clock * 1.05 - u * 1.6) * 0.24 * u + Math.sin(clock * 0.43) * 0.12 * u;
      if (t > 0 && t < 0.13) to = (-96 - 34 * u) * deg;
      else if (t >= 0.13 && t < 0.34) to = (-24 + 58 * u) * deg;
      else if (t >= 0.34 && t < 0.46) to = (-70 - 60 * u) * deg;
      const w = 30 - 9 * u;
      const damp = t < 0.5 ? 0.5 : 0.34;
      speed[i] += ((to - angle[i]) * w * w - 2 * damp * w * speed[i]) * dt;
      angle[i] += speed[i] * dt;
    }
  };
  return {
    flick() {
      if (clock - flicked > 0.7) flicked = clock;
    },
    /** 방금 뿌리쳤으면 1 에서 0 으로 잦아듭니다. */
    get startled() {
      return Math.max(0, 1 - (clock - flicked) / 0.75);
    },
    advance(seconds: number) {
      for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 240) step(1 / 240);
      return lay(strip, angle, TAIL);
    },
  };
}

export default function NightHill() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flick = useRef(() => {});

  useEffect(() => {
    const host = box.current;
    const cv = canvas.current;
    if (!host || !cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let dead = false;
    let seen = false;
    let ready = false;
    let started = false;
    let raf = 0;
    let last = 0;
    let gl: WebGLRenderingContext | null = null;
    let melt = () => {};
    let draw = (_now: number, _dt: number) => {};
    const [tail, scarf] = [makeTail(), makeScarf()];
    let nextFlick = 0;
    let heavy = 0; // 느린 기기에서는 성기게 그리고, 그래도 벅차면 한 장씩 걸러 그립니다
    let fine = 1;

    const frame = (now: number) => {
      raf = seen && ready && !dead ? requestAnimationFrame(frame) : 0;
      if (yields(now)) return void (last = now);
      if ((heavy > 40 && now - last < 32) || !gl || document.querySelector('[data-settling]')) return;
      if (now > nextFlick) {
        if (nextFlick) tail.flick();
        nextFlick = now + 9000 + Math.random() * 8000;
      }
      const gap = now - last;
      if (gap < 200 && heavy <= 40) heavy = Math.max(0, heavy + (gap > 24 ? gap / 24 : -1));
      if (heavy > 40 && fine > 0.6) {
        fine *= 0.8;
        heavy = 0;
        size();
      }
      draw(now, gap / 1000);
      last = now;
      host.dataset.live = 'true';
    };
    flick.current = () => tail.flick();
    const wake = () => {
      if (!raf && seen && ready) raf = requestAnimationFrame(frame);
    };
    const size = () => {
      const w = Math.min(2400, Math.round(host.clientWidth * Math.min(devicePixelRatio, 1.5) * fine));
      if (!gl || cv.width === w) return;
      cv.width = w;
      cv.height = Math.round((w * H) / W);
      gl.viewport(0, 0, cv.width, cv.height);
      melt();
    };
    const start = async () => {
      started = true;
      const images = await Promise.all(['', '-wind', '-tail', '-foot', '-scarf', '-hair'].map((name) => bitmap(art(name)))).catch(() => null);
      await calm();
      if (!images || dead) return;
      gl = cv.getContext('webgl', { ...GL_BASE, antialias: true });
      if (!gl) return;
      const g = gl;
      const made = (vert: string, frag: string) => {
        const prog = g.createProgram()!;
        for (const [type, code] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, frag]] as const) {
          const sh = g.createShader(type)!;
          g.shaderSource(sh, code);
          g.compileShader(sh);
          g.attachShader(prog, sh);
        }
        g.linkProgram(prog);
        return prog;
      };
      // 모두 맡겨 두고, 다 만들어질 때까지 묻기만 합니다. 바로 결과를 물으면 그동안 화면이 멈춥니다.
      const programs = [made(VERT, FRAG), made(STRIP_VERT, STRIP_FRAG), made(BLADE_VERT, BLADE_FRAG), made(LOCK_VERT, LOCK_FRAG), made(SINK_VERT, SINK_FRAG)];
      const later = g.getExtension('KHR_parallel_shader_compile');
      do await calm();
      while (later && !dead && !g.isContextLost() && programs.some((p) => !g.getProgramParameter(p, later.COMPLETION_STATUS_KHR)));
      if (dead || programs.some((p) => !g.getProgramParameter(p, g.LINK_STATUS))) return;
      const [hill, strip, blade, lock, sink] = programs;
      const [sheet, ribbon, field, order, mane, shore] = Array.from({ length: 6 }, () => g.createBuffer());
      g.bindBuffer(g.ARRAY_BUFFER, sheet);
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, H, W * 2, H, 0, -H]), g.STATIC_DRAW);
      for (const [i, im] of images.entries()) {
        await calm();
        if (dead) return;
        g.activeTexture(g.TEXTURE0 + i);
        g.bindTexture(g.TEXTURE_2D, g.createTexture());
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
        for (const wrap of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, wrap, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      }
      await calm();
      if (dead) return;
      g.useProgram(hill);
      g.uniform1i(g.getUniformLocation(hill, 'img'), 0);
      g.uniform1i(g.getUniformLocation(hill, 'wind'), 1);
      g.uniform1i(g.getUniformLocation(hill, 'foot'), 3);
      const [time, ear] = [g.getUniformLocation(hill, 't'), g.getUniformLocation(hill, 'ear')];
      // 심을 자리의 색과, 풀이 난 자리를 작은 그림에서 읽습니다
      const small = document.createElement('canvas');
      [small.width, small.height] = [W / 4, H / 4];
      const pen = small.getContext('2d', { willReadFrequently: true })!;
      const read = (...layers: [ImageBitmap, number, number][]) => {
        pen.clearRect(0, 0, W / 4, H / 4);
        for (const [im, y, h] of layers) pen.drawImage(im, 0, y, W / 4, h);
        return pen.getImageData(0, 0, W / 4, H / 4).data;
      };
      const looks = read([images[0], 0, 300], [images[3], 250, 175]);
      const map = read([images[1], 0, 300]);
      await calm();
      if (dead) return;
      const spot = (v: number, end: number) => Math.min(end / 4 - 1, Math.max(0, Math.round(v / 4)));
      const find = (x: number, y: number) => (spot(y, H) * (W / 4) + spot(x, W)) * 4;
      const { data, index } = plant(
        (x, y) => {
          const i = find(x, y);
          return [looks[i] / 255, looks[i + 1] / 255, looks[i + 2] / 255];
        },
        (x, y) => y > 1160 || map[find(x, y) + 1] > 70,
      );
      g.bindBuffer(g.ARRAY_BUFFER, field);
      g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, order);
      g.bufferData(g.ELEMENT_ARRAY_BUFFER, index, g.STATIC_DRAW);
      const strands = comb();
      g.bindBuffer(g.ARRAY_BUFFER, mane);
      g.bufferData(g.ARRAY_BUFFER, strands, g.STATIC_DRAW);
      const scalp = new Float32Array([985, 318, 0, 0, 985, 508, 0, 1, 1183, 318, 1, 0, 1183, 508, 1, 1]);
      const cloth = g.getUniformLocation(strip, 'img');
      const breeze = g.getUniformLocation(blade, 't');
      const [p, q] = [g.getAttribLocation(hill, 'p'), g.getAttribLocation(strip, 'q')];
      const parts = [['at', 2], ['as', 4], ['sway', 2], ['tint', 3]].map(([name, n]) => [g.getAttribLocation(blade, name as string), n as number]);
      /** 쓰는 자리만 켜고 이어 줍니다. */
      const wire = (buffer: WebGLBuffer | null, list: number[][], stride: number) => {
        for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i);
        g.bindBuffer(g.ARRAY_BUFFER, buffer);
        let from = 0;
        for (const [at, n] of list) {
          g.enableVertexAttribArray(at);
          g.vertexAttribPointer(at, n, g.FLOAT, false, stride * 4, from * 4);
          from += n;
        }
      };
      g.enable(g.BLEND);
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const band = (shape: Float32Array, unit: number) => {
        g.useProgram(strip);
        g.uniform1i(cloth, unit);
        wire(ribbon, [[q, 4]], 4);
        g.bufferData(g.ARRAY_BUFFER, shape, g.DYNAMIC_DRAW);
        g.drawArrays(g.TRIANGLE_STRIP, 0, shape.length / 4);
      };
      const hair = (t: number) => {
        band(scalp, 5);
        g.useProgram(lock);
        g.uniform1i(g.getUniformLocation(lock, 'img'), 5);
        g.uniform1f(g.getUniformLocation(lock, 't'), t);
        wire(mane, [[g.getAttribLocation(lock, 'at'), 2], [g.getAttribLocation(lock, 'as'), 4]], 6);
        g.drawArrays(g.TRIANGLES, 0, strands.length / 6);
      };
      const blades = (t: number) => {
        g.useProgram(blade);
        g.uniform1f(breeze, t);
        wire(field, parts, STRIDE);
        g.drawElements(g.TRIANGLES, index.length, g.UNSIGNED_SHORT, 0);
      };
      melt = () => {
        const deep = ((parseFloat(getComputedStyle(host).getPropertyValue('--sink')) || 300) / host.clientWidth) * W;
        const rows = [100, 93, 74, 50, 26, 7, 0].map((a, i) => [FLOOR - deep * (1 - i / 6), a / 100]);
        g.bindBuffer(g.ARRAY_BUFFER, shore);
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([...rows, [H, 0]].flatMap(([y, a]) => [0, y, a, W, y, a])), g.STATIC_DRAW);
      };
      const ashore = () => {
        g.useProgram(sink);
        g.blendFunc(g.ZERO, g.SRC_ALPHA);
        wire(shore, [[g.getAttribLocation(sink, 'e'), 3]], 3);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 16);
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      };
      draw = (now, dt) => {
        const t = (now / 1000) % 3600;
        g.clear(g.COLOR_BUFFER_BIT);
        hair(t);
        band(scarf(Math.min(dt, 0.05), t), 4); // 목에 두른 목도리 밑에서 나옵니다
        g.useProgram(hill);
        g.uniform1f(time, t);
        g.uniform1f(ear, tail.startled);
        wire(sheet, [[p, 2]], 2);
        g.drawArrays(g.TRIANGLES, 0, 3);
        blades(t);
        band(tail.advance(dt), 2);
        ashore();
      };
      await calm();
      if (dead) return;
      ready = true;
      size();
      wake();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        wake();
      },
      { rootMargin: '200px' },
    );
    // 가까워지면 미리 준비해 둡니다. 보이는 순간에 준비하면 스크롤이 걸립니다.
    const near = new IntersectionObserver(([e]) => e.isIntersecting && !started && start(), { rootMargin: '1400px 0px' });
    const ro = new ResizeObserver(size);
    // 그래픽 메모리가 부족해 캔버스가 비면 처음 그림을 다시 보여 줍니다.
    const lost = () => {
      ready = false;
      delete host.dataset.live;
    };
    cv.addEventListener('webglcontextlost', lost);
    io.observe(host);
    near.observe(host);
    ro.observe(host);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      near.disconnect();
      ro.disconnect();
      cv.removeEventListener('webglcontextlost', lost);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return (
    <div ref={box} className={s.hill}>
      <div className={s.still}>
        <img src={art('-back-rest')} data-img="done" width={772} height={453} alt="" className={s.restBack} loading="lazy" decoding="async" />
        <img src={art('')} data-img="done" width={2400} height={1200} alt="밤 언덕에 노란 목도리를 두르고 앉아 별을 보는 사람과 같은 목도리를 두른 작은 검은 고양이의 뒷모습. 사람은 회색 헤드셋을 썼고, 옆에는 사과가 빛나는 검은 노트북과 야구공이 놓여 있습니다." loading="lazy" decoding="async" />
        <img src={art('-tail-rest')} data-img="done" width={380} height={320} alt="" className={s.restTail} loading="lazy" decoding="async" />
        <img src={art('-foot')} data-img="done" width={1800} height={525} alt="" className={s.foot} loading="lazy" decoding="async" />
      </div>
      <canvas ref={canvas} className={s.wind} aria-hidden="true" />
      <span className={s.apple} aria-hidden="true" />
      <span className={s.pet} onPointerEnter={() => flick.current()} onPointerDown={() => flick.current()} aria-hidden="true" />
    </div>
  );
}
