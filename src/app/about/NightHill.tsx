'use client';
/**
 * 소개 페이지 끝의 밤 언덕. 붓으로 칠한 그림(scripts/paint/hill.py) 한 장에 바람을 붑니다.
 * - 바람 지도(hill-wind.webp)의 빨강은 머리카락, 초록은 풀, 파랑은 목도리 자락입니다. 지도에 칠한 만큼만 그림을 살짝 밀어 흔듭니다.
 * - 고양이 꼬리는 곧게 편 그림(hill-tail.webp)을 마디마다 스프링이 달린 줄에 입힌 것입니다. 고양이에 손을 대면 귀를 털며 꼬리를 홱 뿌리칩니다.
 * 그림은 처음부터 <img> 로 보이고, 준비되면 같은 자리에 캔버스를 겹칩니다. 화면 밖, 화면을 옮기는 동안, 움직임 줄이기 설정에서는 그리지 않습니다.
 */
import { useEffect, useRef } from 'react';
import s from './night.module.css';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D img;uniform sampler2D wind;uniform float t;uniform float ear;
void main(){
  vec3 w=texture2D(wind,v).rgb;
  float gust=.62+.38*sin(t*.47)*sin(t*.19+1.);
  vec2 o=vec2(0.);
  o+=vec2(-1.,.55)*w.r*gust*(.0034*sin(t*2.1-v.x*70.+v.y*46.)+.0015*sin(t*3.7-v.x*150.+v.y*120.));
  o.x+=w.g*gust*(.0021*sin(t*1.5-v.x*38.+v.y*16.)+.0009*sin(t*2.9-v.x*120.+v.y*70.));
  o+=w.b*vec2(.0062*sin(t*1.05),.0048*cos(t*1.05+.6));
  vec2 d=(v-vec2(.605,.525))*vec2(2.,1.);
  o+=ear*exp(-dot(d,d)*1100.)*vec2(.0045*sin(t*64.),.0015);
  vec4 c=texture2D(img,v+o);
  c.rgb*=1.+w.g*.2*gust*sin(t*1.1-v.x*15.+v.y*9.);
  gl_FragColor=vec4(min(c.rgb,c.a),c.a);
}`;

const STRIP_VERT = 'attribute vec4 q;varying vec2 v;void main(){v=q.zw;gl_Position=vec4(q.x/1200.-1.,1.-q.y/600.,0.,1.);}';
const STRIP_FRAG = 'precision mediump float;varying vec2 v;uniform sampler2D img;void main(){gl_FragColor=texture2D(img,v);}';

/** 꼬리의 뿌리 자리와 길이. 그림(2400 x 1200) 좌표이고 hill.py 의 SEAT, TAIL 과 맞춥니다. */
const TAIL = { x: 1508, y: 952, before: 27, length: 326, half: 40.8 };
const JOINTS = 24;
const deg = Math.PI / 180;
/** 뿌리(0)에서 끝(1)까지 말려 있는 각도 */
const CURL: [number, number][] = [[0, 20], [0.2, 6], [0.45, -32], [0.65, -76], [0.85, -120], [1, -160]];
const curlAt = (u: number) => {
  const i = Math.max(1, CURL.findIndex(([x]) => x >= u));
  const [[x0, a0], [x1, a1]] = [CURL[i - 1], CURL[i]];
  return (a0 + ((a1 - a0) * (u - x0)) / (x1 - x0)) * deg;
};

/** 스프링으로 이은 꼬리. flick 을 부르면 위로 치켜들었다가 바깥으로 홱 뿌리치고 다시 말립니다. */
function makeTail() {
  const rest = Array.from({ length: JOINTS }, (_, i) => curlAt(i / (JOINTS - 1)));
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
      let to = rest[i] + Math.sin(clock * 1.05 - u * 1.6) * 0.17 * u + Math.sin(clock * 0.43) * 0.08 * u;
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
      const gap = TAIL.length / (JOINTS - 1);
      let x = TAIL.x - TAIL.before * Math.cos(angle[0]);
      let y = TAIL.y - TAIL.before * Math.sin(angle[0]);
      for (let i = 0; i < JOINTS; i++) {
        const [c, s] = [Math.cos(angle[i]), Math.sin(angle[i])];
        const [nx, ny] = [-s * TAIL.half, c * TAIL.half];
        const u = i / (JOINTS - 1);
        strip.set([x - nx, y - ny, u, 0, x + nx, y + ny, u, 1], i * 8);
        x += c * gap;
        y += s * gap;
      }
      return strip;
    },
  };
}

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = src;
  });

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
    let draw = (_now: number, _dt: number) => {};
    const tail = makeTail();
    let nextFlick = 0;

    const frame = (now: number) => {
      raf = seen && ready && !dead ? requestAnimationFrame(frame) : 0;
      // 평소에는 초당 30장, 꼬리를 뿌리칠 때만 더 촘촘히 그립니다.
      if ((now - last < 32 && !tail.startled) || !gl || document.querySelector('[data-settling]')) return;
      if (now > nextFlick) {
        if (nextFlick) tail.flick();
        nextFlick = now + 9000 + Math.random() * 8000;
      }
      draw(now, (now - last) / 1000);
      last = now;
      cv.dataset.on = 'true';
    };
    flick.current = () => tail.flick();
    const wake = () => {
      if (!raf && seen && ready) raf = requestAnimationFrame(frame);
    };
    const size = () => {
      const w = Math.min(2400, Math.round(host.clientWidth * Math.min(devicePixelRatio, 1.5)));
      if (!gl || cv.width === w) return;
      cv.width = w;
      cv.height = Math.round(w / 2);
      gl.viewport(0, 0, cv.width, cv.height);
    };
    const start = async () => {
      started = true;
      const images = await Promise.all([load('/about/hill.webp'), load('/about/hill-wind.webp'), load('/about/hill-tail.webp')]).catch(() => null);
      if (!images || dead) return;
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return;
      const g = gl;
      const program = (vert: string, frag: string) => {
        const prog = g.createProgram()!;
        for (const [type, code] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, frag]] as const) {
          const sh = g.createShader(type)!;
          g.shaderSource(sh, code);
          g.compileShader(sh);
          g.attachShader(prog, sh);
        }
        g.linkProgram(prog);
        return g.getProgramParameter(prog, g.LINK_STATUS) ? prog : null;
      };
      const hill = program(VERT, FRAG);
      const strip = program(STRIP_VERT, STRIP_FRAG);
      if (!hill || !strip) return;
      const [sheet, ribbon] = [g.createBuffer(), g.createBuffer()];
      g.bindBuffer(g.ARRAY_BUFFER, sheet);
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      images.forEach((im, i) => {
        g.activeTexture(g.TEXTURE0 + i);
        g.bindTexture(g.TEXTURE_2D, g.createTexture());
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i !== 1);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
        for (const wrap of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, wrap, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      });
      g.useProgram(hill);
      g.uniform1i(g.getUniformLocation(hill, 'img'), 0);
      g.uniform1i(g.getUniformLocation(hill, 'wind'), 1);
      const [time, ear] = [g.getUniformLocation(hill, 't'), g.getUniformLocation(hill, 'ear')];
      g.useProgram(strip);
      g.uniform1i(g.getUniformLocation(strip, 'img'), 2);
      const [p, q] = [g.getAttribLocation(hill, 'p'), g.getAttribLocation(strip, 'q')];
      g.enableVertexAttribArray(p);
      g.enableVertexAttribArray(q);
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      draw = (now, dt) => {
        const shape = tail.advance(dt);
        g.disable(g.BLEND);
        g.useProgram(hill);
        g.uniform1f(time, (now / 1000) % 3600);
        g.uniform1f(ear, tail.startled);
        g.bindBuffer(g.ARRAY_BUFFER, sheet);
        g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0);
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.enable(g.BLEND);
        g.useProgram(strip);
        g.bindBuffer(g.ARRAY_BUFFER, ribbon);
        g.bufferData(g.ARRAY_BUFFER, shape, g.DYNAMIC_DRAW);
        g.vertexAttribPointer(q, 4, g.FLOAT, false, 0, 0);
        g.drawArrays(g.TRIANGLE_STRIP, 0, JOINTS * 2);
      };
      ready = true;
      size();
      wake();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        if (seen && !started) start();
        wake();
      },
      { rootMargin: '200px' },
    );
    const ro = new ResizeObserver(size);
    // 그래픽 메모리가 부족해 캔버스가 비면 처음 그림을 다시 보여 줍니다.
    const lost = () => {
      ready = false;
      delete cv.dataset.on;
    };
    cv.addEventListener('webglcontextlost', lost);
    io.observe(host);
    ro.observe(host);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      cv.removeEventListener('webglcontextlost', lost);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return (
    <div ref={box} className={s.hill}>
      <img src="/about/hill.webp" data-img="done" width={2400} height={1200} alt="밤 언덕에 노란 목도리를 두르고 앉아 별을 보는 사람과 같은 목도리를 두른 작은 검은 고양이의 뒷모습. 사람은 회색 헤드셋을 썼고, 옆에는 사과가 빛나는 검은 노트북과 야구공이 놓여 있습니다." loading="lazy" decoding="async" />
      <img src="/about/hill-tail-rest.webp" data-img="done" width={380} height={320} alt="" className={s.restTail} loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
      <span className={s.apple} aria-hidden="true" />
      <img src="/about/hill-foot.webp" data-img="done" width={1800} height={525} alt="" className={s.foot} loading="lazy" decoding="async" />
      <span className={s.pet} onPointerEnter={() => flick.current()} onPointerDown={() => flick.current()} aria-hidden="true" />
    </div>
  );
}
