/**
 * 첫 화면에서 나와 고양이 뒤에 그려지는 배경. 침대는 늘 있고, 창문이나 책장, 트리 같은 것은 상황이 바뀔 때마다 연필로 그려졌다가 지워집니다.
 * - 그림(scenery.webp)과 획의 차례(scenery-order.webp)는 scripts/paint/scenery.py 가, 창밖 풍경(view-*.webp)은 view.py 가 만듭니다.
 * - 그릴 때는 차례가 빠른 획부터 나타나고, 지울 때는 그 차례대로 사라집니다. 지우기가 끝나야 다음 것을 그립니다.
 * - 창밖은 낮과 밤, 비와 눈으로 바뀌며, 붓으로 문지르듯 넘어갑니다.
 */
import { clamp, during, ease, lerp, type Box } from '@/app/about/puppet/painter';
import { versionOf } from '@/app/about/puppet/sheets';
import { GRID, Pillow } from './pillow';
import { Reel } from './reel';
import data from './scenery.json';
import { GL_BASE } from '@/lib/webgl';

export type Thing = keyof typeof data.pieces;
export type View = 'night' | 'rain' | 'dawn' | 'day' | 'sunset' | 'snow';
/** 상황마다 놓이는 것 */
export const SCENES = {
  window: ['window', 'pots'],
  music: ['bulbs', 'posters', 'plant'],
  book: ['shelf', 'lamp'],
  tree: ['tree'],
  film: ['screen'],
  moon: ['moon'],
  clouds: ['clouds'],
  beam: ['beam'],
  sketches: ['sketches'],
  washing: ['washing'],
  kitchen: ['kitchen'],
  snaps: ['snaps'],
  hearth: ['hearth'],
  bare: [],
} satisfies Record<string, Thing[]>;
export type SceneName = keyof typeof SCENES;

const V = versionOf(data);
/** 창유리와 영화 화면의 자리(왼쪽, 위, 너비, 높이) */
const PANE = [64.5, -203.5, 145, 141.5] as const;
const SCREEN = [92.4, -205, 125, 87.6] as const;
const VIEWS: View[] = ['night', 'rain', 'dawn', 'day', 'sunset', 'snow'];
/** 풍경마다 창 둘레로 번지는 빛 */
const AIR: Record<View, [number, number, number]> = { night: [0.5, 0.36, 0.72], rain: [0.36, 0.5, 0.52], dawn: [0.86, 0.72, 0.72], day: [0.6, 0.78, 0.9], sunset: [0.95, 0.52, 0.5], snow: [0.52, 0.6, 0.86] };
const WARM: [number, number, number] = [1, 0.74, 0.4];
const BULB: [number, number, number][] = [[1, 0.8, 0.46], [1, 0.62, 0.56], [0.62, 0.8, 1], [0.82, 0.74, 1]];

// m 은 그물의 점이 밀려난 만큼입니다. 베개만 쓰고, 나머지 그림에서는 0입니다.
const VERT = 'attribute vec2 p,m;uniform vec4 to,uv;uniform vec3 roll;varying vec2 v,q;void main(){q=p;v=uv.xy+p*uv.zw;vec2 d=(p-.5)*to.zw;gl_Position=vec4(to.xy+(p+m)*to.zw+vec2(d.x*roll.x+d.y*roll.y,d.x*roll.z+d.y*roll.x),0.,1.);}';
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float rub(vec2 p){return noise(p*vec2(7.,26.))*.6+noise(p*vec2(19.,70.))*.4;}`;
/* 연필 그림. on 은 그려진 만큼, off 는 지워진 만큼입니다. 분필 빛 선은 페이지의 글자색을 따라갑니다. */
const PIECE = `precision highp float;varying vec2 v,q;uniform sampler2D art,order;uniform float on,off,t,full;uniform vec3 ink;${NOISE}
void main(){
  vec2 w=vec2(noise(q*9.+t),noise(q*9.-t+7.))-.5;
  vec2 u=v+w*full;
  vec4 c=texture2D(art,u);float o=texture2D(order,u).r;
  float a=c.a*smoothstep(o-.004,o+.03,on*1.04)*(1.-smoothstep(o-.01,o+.22,off*1.24));
  vec3 rgb=c.rgb/max(c.a,.004);
  float line=1.-smoothstep(.06,.2,distance(rgb,vec3(.81,.784,.722)));
  a*=mix(1.,.78,line); // 뒤로 물러나 보이게 선을 조금 옅게 둡니다
  gl_FragColor=vec4(mix(rgb,ink,line)*a,a);
}`;
const VIEW = `precision highp float;varying vec2 v,q;uniform sampler2D a,b,mask,cloud;uniform float on,off,mixed,t,rain,snow,stars;${NOISE}
void main(){
  float n=rub(q*vec2(1.,1.2)+q.yx*.4);
  float at=(q.x+q.y*.7)/1.7;
  float seen=smoothstep(at-.02,at+.14,on*1.3-.02-n*.13)*(1.-smoothstep(at-.02,at+.16,off*1.34-.02-n*.14));
  if(seen<=0.){gl_FragColor=vec4(0.);return;}
  vec3 m=texture2D(mask,v).rgb;
  vec2 u=v+vec2(m.r*.0035*sin(t*1.25+v.y*11.+v.x*5.),0.);
  float k=smoothstep(n*.72,n*.72+.28,mixed);
  vec3 c=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,k);
  float cl=texture2D(cloud,vec2(fract(v.x*.62-t*.006),clamp(v.y*2.1,0.,1.))).r;
  c+=cl*m.b*.1*(1.-stars*.6);
  c*=1.+m.g*.42*sin(t*(1.1+hash(floor(v*70.))*1.6)+hash(floor(v*70.)+3.)*6.3);
  for(int i=0;i<3;i++){ // 빗줄기
    float s=1.+float(i)*.55;vec2 p=vec2((v.x+v.y*.07)*46.*s,v.y*3.4*s-t*(3.4+float(i)*.5));
    p.y+=hash(vec2(floor(p.x),float(i)))*9.;
    float h=hash(floor(p));vec2 f=fract(p);
    c+=rain*step(.62,h)*smoothstep(.5,.12,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.72,f.y)*vec3(.17,.2,.21)/s;
  }
  for(int i=0;i<3;i++){ // 유리를 타고 내리는 물방울
    float s=9.+float(i)*6.;vec2 g=v*vec2(s,s*.5);float col=floor(g.x);
    float go=t*(.05+.09*hash(vec2(col,float(i))));g.y-=go;
    float h=hash(vec2(col,floor(g.y)+float(i)*17.));vec2 f=fract(g)-vec2(.5+.3*(h-.5)+.05*sin(g.y*5.),.5);
    float d=length(f*vec2(1.,.62));float r=.05+.09*h;
    c=mix(c,c*1.18+.09,rain*step(.45,h)*smoothstep(r,r*.55,d));
    c+=rain*step(.45,h)*smoothstep(.05,0.,abs(f.x))*smoothstep(0.,-.4,f.y)*step(f.y,0.)*.025;
  }
  for(int i=0;i<4;i++){ // 눈송이
    float s=7.+float(i)*4.5;vec2 g=v*s;g.y-=t*(.5+.12*float(i));g.x+=.35*sin(t*.5+floor(g.y)*2.1+float(i));
    vec2 id=floor(g);float h=hash(id+float(i)*31.);vec2 f=fract(g)-.5-.32*(vec2(h,hash(id+9.))-.5)*2.;
    c=mix(c,vec3(.96,.97,1.),snow*step(.42,h)*smoothstep(.15,.05,length(f))*.85);
  }
  float al=seen*.93;
  gl_FragColor=vec4(c*al,al);
}`;
/* 스크린에 비친 필름(reel.ts). 서재 상영관처럼 가장자리가 떨리는 연필 선과 오돌토돌한 결을 입힙니다. */
const FILM = `precision highp float;varying vec2 v,q;uniform sampler2D reel;uniform float on,off,t;${NOISE}
void main(){
  float n=rub(q*vec2(1.,1.2)+q.yx*.4),at=(q.x+q.y*.7)/1.7;
  float seen=smoothstep(at-.02,at+.14,on*1.3-.02-n*.13)*(1.-smoothstep(at-.02,at+.16,off*1.34-.02-n*.14));
  if(seen<=0.){gl_FragColor=vec4(0.);return;}
  vec2 u=vec2(q.x,(q.y-.5)/.843+.5);
  float k=floor(t*5.);
  vec2 w=vec2(noise(q*vec2(64.,46.)+k*3.1),noise(q*vec2(64.,46.)-k*2.3+9.))-.5;
  vec3 c=texture2D(reel,u+w*vec2(.0085,.0125)).rgb;
  c*=.8+.3*noise(q*vec2(210.,150.))+.12*rub(q*1.3);
  c*=1.13+.035*sin(t*17.)+.025*sin(t*7.3);
  c+=(hash(q*340.+floor(t*12.))-.5)*.05;
  c*=.7+.3*smoothstep(0.,.12,min(min(q.x,1.-q.x),min(u.y,1.-u.y)));
  c=mix(vec3(.075,.07,.066),c,step(0.,u.y)*step(u.y,1.));
  gl_FragColor=vec4(c*seen*.95,seen*.95);
}`;
/* 벽난로의 불꽃. 붓으로 찍은 듯 세 겹으로 나뉘어 위로 흔들립니다. */
const FIRE = `precision highp float;varying vec2 q;uniform float on,t;${NOISE}
void main(){
  float y=1.-q.y,x=(q.x-.5)*2.;
  float n=noise(vec2(q.x*5.,q.y*4.+t*2.1))*.6+noise(vec2(q.x*11.+3.,q.y*9.+t*3.4))*.4;
  float h=on*(1.-x*x)*(.62+.2*sin(t*2.3)*noise(vec2(t*.9,3.)))+(n-.5)*.62*smoothstep(0.,.3,y);
  float a=smoothstep(y-.05,y+.05,h);
  float b=smoothstep(y-.05,y+.05,h*.66),c=smoothstep(y-.04,y+.04,h*.36);
  vec3 col=mix(mix(vec3(.83,.36,.22),vec3(.95,.62,.27),b),vec3(1.,.88,.58),c);
  a*=(.86+.14*rub(q))*on;
  gl_FragColor=vec4(col*a,a);
}`;
const GLOW = 'precision mediump float;varying vec2 q;uniform vec4 tone;uniform float hard;void main(){float d=length(q-.5)*2.;float a=pow(clamp(1.-d,0.,1.),hard)*tone.a;gl_FragColor=vec4(tone.rgb*a,a*.55);}';

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = src;
  });

type State = { on: number; off: number };
/** 선반에서 떨어질 수 있는 것. 그려진 자리에서 옮겨 간 만큼과 기울어진 각도입니다. */
export type Loose = { x: number; y: number; deg: number };
/** 컵마다 부엌이 이만큼 그려진 뒤에 나타납니다 */
const CUPS = { cup1: 0.5, cup2: 0.56, cup3: 0.62 } as const;

export class Scenery {
  scene: SceneName = 'window';
  /** 스크린에 걸린 필름 */
  readonly reel = new Reel();
  /** 붓이 지나간 만큼. 지우는 동안에는 off 가 오릅니다. 멈춘 그림에서 이어지도록 침대와 창문은 처음부터 그려져 있습니다. */
  private things = Object.fromEntries((Object.keys(data.pieces) as Thing[]).map((k) => [k, { on: +(k === 'bed' || k === 'pillow' || SCENES.window.includes(k as never)), off: 0 }])) as Record<Thing, State>;
  readonly loose: Record<keyof typeof CUPS, Loose> = { cup1: { x: 0, y: 0, deg: 0 }, cup2: { x: 0, y: 0, deg: 0 }, cup3: { x: 0, y: 0, deg: 0 } };
  /** 트리의 방울이 흔들린 각도와 빠르기 */
  private balls = data.spots.balls.map(() => ({ deg: 0, v: 0 }));
  private queue: Thing[] = [];
  private from: View = 'night';
  private view: View = 'night';
  private turn = 1; // 창밖이 다음 풍경으로 넘어간 정도
  private t = 0;
  private flakes = Array.from({ length: 34 }, () => [Math.random(), Math.random(), 0.6 + Math.random(), Math.random() * 6]);
  private gl: WebGLRenderingContext | null = null;
  private programs: Record<string, { prog: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }> = {};
  private maps: Record<string, WebGLTexture> = {};
  private size = [1, 1];
  /** 앞의 나와 고양이(Painter)와 함께 성기게 그리는 정도 */
  scale = 1;
  readonly pillow = new Pillow(data.pieces.pillow.box);
  private net: { at: WebGLBuffer | null; moved: WebGLBuffer | null; quad: WebGLBuffer | null; count: number } = { at: null, moved: null, quad: null, count: 0 };
  private ink: [number, number, number] = [0.81, 0.784, 0.722];

  /** 다음 상황. 이미 있는 것은 그대로 두고, 없어질 것만 지웁니다. */
  set(scene: SceneName, view?: View) {
    if (view && view !== this.view) {
      if (this.things.window.on > 0.5 && !this.things.window.off) [this.from, this.turn] = [this.view, 0];
      else this.from = view;
      this.view = view;
    }
    this.scene = scene;
    const next: Thing[] = SCENES[scene];
    for (const k of Object.keys(this.things) as Thing[]) if (k !== 'bed' && k !== 'pillow' && k !== 'creases' && this.things[k].on && !next.includes(k)) this.things[k].off ||= 0.001;
    this.queue = next.filter((k) => !this.things[k].on || this.things[k].off);
    if (scene === 'film') this.reel.load();
  }
  /** 다 그려졌는지 */
  get drawn() {
    return !this.queue.length && SCENES[this.scene].every((k) => this.things[k].on > 0.9);
  }
  /** 스크린이 다 내려와 필름이 도는 동안 */
  get rolling() {
    return this.things.screen.on > 0.72 && !this.things.screen.off;
  }
  /** 트리의 방울을 툭 칩니다. 가까이 매달린 방울도 가지를 따라 조금 흔들립니다. */
  knock(i: number, force: number) {
    const [x, y] = data.spots.balls[i];
    data.spots.balls.forEach(([bx, by], j) => {
      this.balls[j].v -= force * (i === j ? 1 : 0.3 * Math.max(0, 1 - Math.hypot(bx - x, by - y) / 48));
    });
  }
  /** 방울이 지금 있는 자리 */
  ball(i: number): [number, number] {
    const [x, y, long] = data.spots.balls[i];
    const a = (this.balls[i].deg * Math.PI) / 180;
    return [x - Math.sin(a) * long, y - long * (1 - Math.cos(a))];
  }
  step(dt: number) {
    this.t += dt;
    for (const b of this.balls) {
      b.v += (-Math.sin((b.deg * Math.PI) / 180) * 1900 - b.v * 1.05) * dt;
      b.deg += b.v * dt;
    }
    if (this.rolling) this.reel.step(dt);
    this.turn = Math.min(1, this.turn + dt / 4.5);
    if (!this.things.kitchen.on) for (const c of Object.values(this.loose)) c.x = c.y = c.deg = 0; // 부엌이 지워지면 컵도 제자리로 돌아갑니다
    let busy = false;
    for (const k of Object.keys(this.things) as Thing[]) {
      const s = this.things[k];
      if (s.off) {
        s.off += dt / 1.15;
        if (s.off >= 1) s.on = s.off = 0;
        else busy = true;
      } else if (s.on && s.on < 1) s.on = Math.min(1, s.on + dt / (k === 'window' || k === 'tree' ? 3.2 : 2.4));
    }
    // 먼저 그리던 것이 반쯤 되면 다음 것을 시작합니다
    if (!busy && this.queue.length && !(Object.keys(this.things) as Thing[]).some((k) => this.things[k].on && this.things[k].on < 0.45)) this.things[this.queue.shift()!].on = 0.001;
  }

  async open(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { ...GL_BASE, antialias: true });
    if (!gl) return false;
    const files: Record<string, string> = { art: `scenery.webp?v=${V}`, order: `scenery-order.webp?v=${V}`, mask: 'view-mask.webp', cloud: 'view-cloud.webp', night: 'view-night.webp' };
    const put = async (name: string, file: string) => {
      const im = await load(`/home/${file}`);
      gl.bindTexture(gl.TEXTURE_2D, (this.maps[name] = gl.createTexture()!));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, name === 'art');
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    };
    try {
      await Promise.all(Object.entries(files).map(([k, f]) => put(k, f)));
      for (const [name, frag] of Object.entries({ PIECE, VIEW, FILM, GLOW, FIRE })) {
        const prog = gl.createProgram()!;
        for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
          const sh = gl.createShader(type)!;
          gl.shaderSource(sh, code);
          gl.compileShader(sh);
          gl.attachShader(prog, sh);
        }
        gl.bindAttribLocation(prog, 0, 'p');
        gl.bindAttribLocation(prog, 1, 'm');
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
        const known = new Map<string, WebGLUniformLocation | null>();
        this.programs[name] = { prog, at: (n) => (known.has(n) ? known.get(n)! : (known.set(n, gl.getUniformLocation(prog, n)), known.get(n)!)) };
      }
    } catch {
      return false;
    }
    const [nx, ny] = [GRID[0] + 1, GRID[1] + 1];
    const cells = Array.from({ length: GRID[0] * GRID[1] }, (_, i) => {
      const a = Math.floor(i / GRID[0]) * nx + (i % GRID[0]);
      return [a, a + 1, a + nx, a + 1, a + nx + 1, a + nx];
    }).flat();
    this.net = { at: gl.createBuffer(), moved: gl.createBuffer(), quad: gl.createBuffer(), count: cells.length };
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(cells), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.net.at);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: nx * ny }, (_, i) => [(i % nx) / GRID[0], Math.floor(i / nx) / GRID[1]]).flat()), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.net.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.gl = gl;
    // 나머지 풍경은 첫 장을 그린 뒤에 받습니다
    for (const v of VIEWS.slice(1)) put(v, `view-${v}.webp`).catch(() => {});
    return true;
  }
  /** 화면 색 모드가 바뀌면 연필 선의 색도 바꿉니다. */
  paint(css: string) {
    const c = css.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    if (c?.length === 3) this.ink = c.map((v) => v / 255) as [number, number, number];
  }

  draw({ x, y, k }: Box) {
    const { gl, t, things } = this;
    if (!gl) return;
    const cv = gl.canvas as HTMLCanvasElement;
    const [w, h] = [cv.clientWidth, cv.clientHeight];
    const r = Math.min(devicePixelRatio || 1, 2, 2400 / Math.max(w, h, 1)) * this.scale;
    const [W, H] = [Math.round(w * r), Math.round(h * r)];
    if (cv.width !== W || cv.height !== H) [cv.width, cv.height] = this.size = [W, H];
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const use = (name: string) => {
      gl.useProgram(this.programs[name].prog);
      return this.programs[name].at;
    };
    const place = (at: (n: string) => WebGLUniformLocation | null, [bx, by, bw, bh]: readonly number[]) => gl.uniform4f(at('to'), ((x + bx * k) / w) * 2 - 1, 1 - ((y + by * k) / h) * 2, ((bw * k) / w) * 2, (-(bh * k) / h) * 2);
    const map = (at: (n: string) => WebGLUniformLocation | null, slot: string, name: string, unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.maps[name] ?? this.maps.night);
      gl.uniform1i(at(slot), unit);
    };
    const fill = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const glow = (gx: number, gy: number, radius: number, [cr, cg, cb]: readonly number[], a: number, hard = 2) => {
      if (a < 0.004) return;
      const at = use('GLOW');
      place(at, [gx - radius, gy - radius, radius * 2, radius * 2]);
      gl.uniform4f(at('tone'), cr, cg, cb, a);
      gl.uniform1f(at('hard'), hard);
      fill();
    };
    const lit = (thing: Thing, from = 0.6) => ease((things[thing].on - from) / (1 - from)) * (1 - ease(things[thing].off * 1.6));
    const scenery = (into: readonly number[], thing: Thing, [a, b, m]: [View, View, number], crop: readonly number[]) => {
      const { on, off } = things[thing];
      const at = use('VIEW');
      place(at, into);
      gl.uniform4f(at('uv'), crop[0], crop[1], crop[2], crop[3]);
      map(at, 'a', a, 0);
      map(at, 'b', b, 1);
      map(at, 'mask', 'mask', 2);
      map(at, 'cloud', 'cloud', 3);
      const some = (v: View) => (a === v ? 1 - m : 0) + (b === v ? m : 0);
      for (const [n, v] of Object.entries({ on: ease((on - 0.42) / 0.58), off: ease(off * 1.3), mixed: m, t: t % 900, rain: some('rain'), snow: some('snow'), stars: some('night') })) gl.uniform1f(at(n), v);
      fill();
    };
    const piece = (name: Thing | 'creases', { on, off } = things[name as Thing], { x: dx, y: dy, deg }: Loose = { x: 0, y: 0, deg: 0 }, mesh = 0) => {
      if (on <= 0) return;
      const { uv, box } = data.pieces[name];
      const at = use('PIECE');
      place(at, [box[0] + dx, box[1] + dy, box[2] - box[0], box[3] - box[1]]);
      const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
      gl.uniform3f(at('roll'), c - 1, (s * h) / w, (-s * w) / h);
      gl.uniform4f(at('uv'), uv[0], uv[1], uv[2], uv[3]);
      map(at, 'art', 'art', 0);
      map(at, 'order', 'order', 1);
      gl.uniform1f(at('on'), on);
      gl.uniform1f(at('off'), off);
      gl.uniform1f(at('t'), Math.floor(t * 3) * 1.7);
      gl.uniform1f(at('full'), 0.00055);
      gl.uniform3f(at('ink'), ...this.ink);
      if (mesh) gl.drawElements(gl.TRIANGLES, mesh, gl.UNSIGNED_SHORT, 0);
      else fill();
    };

    const night = lit('window', 0.5);
    if (night > 0) {
      const m = ease(this.turn);
      const [a, b] = [AIR[this.from], AIR[this.view]];
      glow(137, -130, 150, a.map((v, i) => lerp(v, b[i], m)), 0.26 * night, 1.5);
    }
    if (things.window.on) scenery(PANE, 'window', [this.from, this.view, this.turn], [0, 0, 1, 1]);
    if (things.screen.on) {
      const on = lit('screen', 0.5);
      glow(155, -160, 128, [0.78, 0.72, 0.62], (0.24 + 0.03 * Math.sin(t * 7)) * on, 1.6);
      const at = use('FILM');
      const cel = this.reel.frame();
      gl.activeTexture(gl.TEXTURE0);
      if (cel) {
        const fresh = !this.maps.reel;
        gl.bindTexture(gl.TEXTURE_2D, (this.maps.reel ??= gl.createTexture()!));
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cel);
        if (fresh) {
          for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
      }
      map(at, 'reel', 'reel', 0);
      place(at, SCREEN);
      for (const [n, v] of Object.entries({ on: ease((things.screen.on - 0.42) / 0.58), off: ease(things.screen.off * 1.3), t: t % 900 })) gl.uniform1f(at(n), v);
      fill();
    }
    if (things.lamp.on) {
      const [lx, ly] = data.spots.lamp;
      const on = lit('lamp') * (0.97 + 0.03 * Math.sin(t * 2.3));
      glow(lx, ly - 8, 128, WARM, 0.34 * on, 1.7);
      glow(lx, ly - 12, 34, [1, 0.86, 0.6], 0.5 * on, 1.4);
    }
    if (things.moon.on) glow(174, -164, 74, [1, 0.86, 0.58], 0.3 * lit('moon'), 1.8);
    if (things.tree.on) glow(184, -92, 118, WARM, 0.17 * lit('tree'), 1.6);
    if (things.beam.on) glow(172, -150, 92, [1, 0.86, 0.6], 0.26 * lit('beam'), 1.5);
    if (things.clouds.on) glow(196, -183, 60, WARM, 0.2 * lit('clouds'), 1.7);
    if (things.kitchen.on) glow(174, -160, 96, WARM, 0.15 * lit('kitchen'), 1.6);
    if (things.hearth.on) glow(183, -44, 84, [1, 0.58, 0.3], (0.3 + 0.04 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 8.9)) * lit('hearth'), 1.7);
    for (const name of ['shelf', 'posters', 'screen', 'moon', 'window', 'pots', 'plant', 'lamp', 'tree', 'bulbs', 'clouds', 'beam', 'sketches', 'washing', 'kitchen', 'snaps', 'hearth', 'bed'] as const) piece(name);
    // 베개는 그물에 얹어 휘어 그리고, 눌린 만큼 주름을 그어 넣습니다
    gl.bindBuffer(gl.ARRAY_BUFFER, this.net.at);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.net.moved);
    gl.bufferData(gl.ARRAY_BUFFER, this.pillow.offset, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    piece('pillow', undefined, undefined, this.net.count);
    if (this.pillow.pressed > 0.03) piece('creases', { on: this.pillow.pressed, off: 0 }, undefined, this.net.count);
    gl.disableVertexAttribArray(1);
    gl.vertexAttrib2f(1, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.net.quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const [name, from] of Object.entries(CUPS) as [keyof typeof CUPS, number][]) piece(name, { on: (things.kitchen.on - from) / (1 - from), off: things.kitchen.off }, this.loose[name]);
    if (things.tree.on)
      this.balls.forEach(({ deg }, i) => {
        const [bx, by] = this.ball(i);
        const from = 0.5 + ((i * 5) % 12) * 0.03;
        piece(`ball${i}` as Thing, { on: clamp((things.tree.on - from) / 0.16), off: things.tree.off }, { x: bx - data.spots.balls[i][0], y: by - data.spots.balls[i][1], deg });
      });
    if (things.hearth.on) {
      const on = lit('hearth', 0.7);
      const at = use('FIRE');
      place(at, [158, -58, 50, 52]);
      gl.uniform1f(at('on'), on);
      gl.uniform1f(at('t'), t % 900);
      fill();
      data.spots.candles.forEach(([cx, cy], i) => glow(cx, cy, 13, [1, 0.8, 0.44], on * (0.6 + 0.12 * Math.sin(t * 6 + i * 2)), 1.6));
    }
    if (things.bulbs.on) {
      const on = lit('bulbs');
      data.spots.bulbs.forEach(([bx, by], i) => glow(bx, by, 17, WARM, on * (0.42 + 0.2 * Math.sin(t * 1.3 + i * 2.1)), 1.7));
    }
    if (things.tree.on) {
      const on = lit('tree');
      data.spots.tree.forEach(([bx, by], i) => {
        const a = on * (0.3 + 0.7 * ease(0.5 + 0.75 * Math.sin(t * 1.15 + i * 2.4)));
        glow(bx, by, 9.5, BULB[i % 4], 0.6 * a, 1.8);
        glow(bx, by, 2.6, [1, 0.96, 0.86], a, 0.7);
      });
      glow(data.spots.star[0], data.spots.star[1], 34, [1, 0.88, 0.55], on * (0.5 + 0.08 * Math.sin(t * 2)), 1.9);
      for (const [fx, fy, s, p] of this.flakes) {
        const u = (fy + (t * 0.035) / s) % 1;
        glow(-60 + fx * 290 + Math.sin(t * 0.5 + p) * 7, -224 + u * 224, 1.5 + s * 0.9, [0.93, 0.95, 1], on * during(u, 0, 1, 0.14) * 0.72, 0.8);
      }
    }
    if (things.moon.on) {
      const on = lit('moon', 0.8);
      data.spots.stars.forEach(([sx, sy], i) => glow(sx, sy, 11, [1, 0.94, 0.8], on * clamp(0.2 + 0.24 * Math.sin(t * 1.4 + i * 1.9)), 2));
    }
  }
}
