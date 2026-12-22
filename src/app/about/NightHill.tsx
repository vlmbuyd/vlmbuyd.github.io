'use client';
/**
 * 이야기가 끝나는 밤 언덕. 붓으로 칠한 그림(scripts/paint/hill.py) 한 장에 바람을 붑니다.
 * 바람 지도(hill-wind.webp)의 빨강은 머리카락, 초록은 풀, 파랑은 꼬리입니다. 지도에 칠한 만큼만 그림을 살짝 밀어 흔들고, 나머지는 그대로 둡니다.
 * 그림은 처음부터 <img> 로 보이고, 준비되면 같은 자리에 캔버스를 겹칩니다. 화면 밖, 화면을 옮기는 동안, 움직임 줄이기 설정에서는 그리지 않습니다.
 */
import { useEffect, useRef } from 'react';
import s from './about.module.css';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D img;uniform sampler2D wind;uniform float t;
void main(){
  vec3 w=texture2D(wind,v).rgb;
  float gust=.62+.38*sin(t*.47)*sin(t*.19+1.);
  vec2 o=vec2(0.);
  o+=vec2(-1.,.55)*w.r*gust*(.0034*sin(t*2.1-v.x*70.+v.y*46.)+.0015*sin(t*3.7-v.x*150.+v.y*120.));
  o.x+=w.g*gust*(.0021*sin(t*1.5-v.x*38.+v.y*16.)+.0009*sin(t*2.9-v.x*120.+v.y*70.));
  o+=w.b*vec2(.0062*sin(t*1.05),.0048*cos(t*1.05+.6));
  vec4 c=texture2D(img,v+o);
  c.rgb*=1.+w.g*.2*gust*sin(t*1.1-v.x*15.+v.y*9.);
  gl_FragColor=vec4(min(c.rgb,c.a),c.a);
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
    let time: WebGLUniformLocation | null = null;

    const frame = (now: number) => {
      raf = seen && ready && !dead ? requestAnimationFrame(frame) : 0;
      if (now - last < 32 || !gl || document.querySelector('[data-settling]')) return;
      last = now;
      gl.uniform1f(time, now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cv.dataset.on = 'true';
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
      const images = await Promise.all([load('/about/hill.webp'), load('/about/hill-wind.webp')]).catch(() => null);
      if (!images || dead) return;
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return;
      const g = gl;
      const prog = g.createProgram()!;
      for (const [type, code] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
        const sh = g.createShader(type)!;
        g.shaderSource(sh, code);
        g.compileShader(sh);
        g.attachShader(prog, sh);
      }
      g.linkProgram(prog);
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
      g.useProgram(prog);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const at = g.getAttribLocation(prog, 'p');
      g.enableVertexAttribArray(at);
      g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
      images.forEach((im, i) => {
        g.activeTexture(g.TEXTURE0 + i);
        g.bindTexture(g.TEXTURE_2D, g.createTexture());
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 0);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
        for (const wrap of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, wrap, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.uniform1i(g.getUniformLocation(prog, i ? 'wind' : 'img'), i);
      });
      time = g.getUniformLocation(prog, 't');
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
      <img src="/about/hill.webp" width={2400} height={1200} alt="밤 언덕에 나란히 앉아 별을 보는 김예안과 삼색 고양이의 뒷모습. 옆에는 농구공이 놓여 있습니다." loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
