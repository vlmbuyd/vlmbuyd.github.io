'use client';
/**
 * 소개 페이지 끝의 밤 언덕. 붓으로 칠한 그림(scripts/paint/hill.py)에 바람을 불고, 나와 고양이를 움직입니다.
 * - 바람 지도(hill-wind.webp)의 초록만큼 풀이 흔들립니다. 풀은 둘의 뒤와 앞으로 나누어(hill-ground.webp) 사이에 몸을 놓습니다.
 * - 몸짓은 hillStage.ts 가 정합니다. 나에게 손을 대면 고양이를 쓰다듬고, 고양이에게 손을 대면 꼬리를 홱 뿌리칩니다.
 * 그림은 처음부터 <img> 로 보이고, 준비되면 같은 자리에 캔버스를 겹칩니다. 화면 밖, 화면을 옮기는 동안, 움직임 줄이기 설정에서는 그리지 않습니다.
 */
import { useEffect, useRef } from 'react';
import s from './about.module.css';
import atlas from './hill.json';
import { FLOATS, HillStage } from './hillStage';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const [X0, Y0, X1, Y1] = atlas.stage;
const STAGE = [X0 / 2400, atlas.ground / 1200, X1 / 2400, Y1 / 1200].map((v) => v.toFixed(6));
/** 언덕. front 가 0 이면 몸 뒤의 풀까지, 1 이면 몸 앞을 덮는 풀만 그립니다. */
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D img;uniform sampler2D wind;uniform sampler2D ground;uniform float t;uniform float front;
void main(){
  float w=texture2D(wind,v).g;
  float gust=.62+.38*sin(t*.47)*sin(t*.19+1.);
  vec2 u=v+vec2(w*gust*(.0021*sin(t*1.5-v.x*38.+v.y*16.)+.0009*sin(t*2.9-v.x*120.+v.y*70.)),0.);
  vec4 c;
  if(u.x>${STAGE[0]}&&u.x<${STAGE[2]}&&u.y<${STAGE[3]}&&u.y>${(Y0 / 1200).toFixed(6)}){
    vec2 q=vec2((u.x-${STAGE[0]})/(${STAGE[2]}-${STAGE[0]}),(u.y-${STAGE[1]})/(${STAGE[3]}-${STAGE[1]}));
    c=q.y<0.?vec4(0.):texture2D(ground,vec2(q.x,clamp(q.y,.003,.997)*.5+front*.5));
  }else c=front>.5?vec4(0.):texture2D(img,u);
  c.rgb*=1.+w*.2*gust*sin(t*1.1-v.x*15.+v.y*9.);
  gl_FragColor=vec4(min(c.rgb,c.a),c.a);
}`;

const PART_VERT = 'attribute vec4 q;attribute vec2 k;varying vec4 v;varying vec2 p;void main(){v=vec4(q.zw,k);p=q.xy;gl_Position=vec4(q.x/1200.-1.,1.-q.y/600.,0.,1.);}';
const PART_FRAG = `precision highp float;varying vec4 v;varying vec2 p;uniform sampler2D img;uniform float t;
void main(){
  float a=.7*(sin(t*2.1-p.x*.03+p.y*.04)+.5*sin(t*3.7-p.x*.06+p.y*.1));
  gl_FragColor=texture2D(img,v.xy+v.z*a*vec2(-2.6,1.2)/vec2(${atlas.size.map((n) => n.toFixed(1)).join()}))*v.w;
}`;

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
  const stage = useRef<HillStage | null>(null);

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
    let draw = (_now: number) => {};
    const it = new HillStage(() => window.dispatchEvent(new Event('hill:point')));
    stage.current = it;
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { hill: it });

    const frame = (now: number) => {
      raf = seen && ready && !dead ? requestAnimationFrame(frame) : 0;
      // 평소에는 초당 30장, 몸을 움직일 때만 더 촘촘히 그립니다.
      if ((now - last < 32 && !it.busy) || !gl || document.querySelector('[data-settling]')) return;
      it.advance((now - last) / 1000);
      draw(now);
      last = now;
      cv.dataset.on = 'true';
      host.toggleAttribute('data-away', it.away);
    };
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
      const images = await Promise.all([load('/about/hill.webp'), load('/about/hill-wind.webp'), load('/about/hill-ground.webp'), load('/about/hill-parts.webp')]).catch(() => null);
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
      const parts = program(PART_VERT, PART_FRAG);
      if (!hill || !parts) return;
      const [sheet, mesh] = [g.createBuffer(), g.createBuffer()];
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
      g.uniform1i(g.getUniformLocation(hill, 'ground'), 2);
      const [time, front] = [g.getUniformLocation(hill, 't'), g.getUniformLocation(hill, 'front')];
      g.useProgram(parts);
      g.uniform1i(g.getUniformLocation(parts, 'img'), 3);
      const clock = g.getUniformLocation(parts, 't');
      // 두 프로그램이 같은 번호를 나눠 쓰므로 그릴 때마다 다시 잇습니다.
      const [p, q, k] = [g.getAttribLocation(hill, 'p'), g.getAttribLocation(parts, 'q'), g.getAttribLocation(parts, 'k')];
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const land = (now: number, near: number) => {
        g.useProgram(hill);
        g.uniform1f(time, now);
        g.uniform1f(front, near);
        g.bindBuffer(g.ARRAY_BUFFER, sheet);
        g.disableVertexAttribArray(q);
        g.disableVertexAttribArray(k);
        g.enableVertexAttribArray(p);
        g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0);
        g.drawArrays(g.TRIANGLES, 0, 3);
      };
      draw = (ms) => {
        const now = (ms / 1000) % 3600;
        const shape = it.mesh();
        g.disable(g.BLEND);
        land(now, 0);
        g.enable(g.BLEND);
        g.useProgram(parts);
        g.uniform1f(clock, now);
        g.bindBuffer(g.ARRAY_BUFFER, mesh);
        g.bufferData(g.ARRAY_BUFFER, shape, g.DYNAMIC_DRAW);
        g.enableVertexAttribArray(q);
        g.enableVertexAttribArray(k);
        g.vertexAttribPointer(q, 4, g.FLOAT, false, FLOATS * 4, 0);
        g.vertexAttribPointer(k, 2, g.FLOAT, false, FLOATS * 4, 16);
        g.drawArrays(g.TRIANGLES, 0, shape.length / FLOATS);
        land(now, 1);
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
      <img src="/about/hill.webp" width={2400} height={1200} alt="밤 언덕에 노란 목도리를 두르고 앉아 별을 보는 사람과 같은 목도리를 두른 작은 검은 고양이의 뒷모습. 옆에는 사과가 빛나는 검은 노트북과 야구공이 놓여 있습니다." loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
      <span className={s.apple} aria-hidden="true" />
      <span className={s.sitter} onPointerEnter={() => stage.current?.ask()} onPointerDown={() => stage.current?.ask()} aria-hidden="true" />
      <span className={s.pet} onPointerEnter={() => stage.current?.flick()} onPointerDown={() => stage.current?.flick()} aria-hidden="true" />
    </div>
  );
}
