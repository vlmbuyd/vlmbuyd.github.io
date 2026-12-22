/**
 * 표지 먹그림의 뼈대. 겹마다 촘촘한 그물에 입혀 놓고, 관절처럼 부드럽게 휘어 사람답게 움직입니다.
 * - 숨: 들숨은 짧고 날숨은 길게. 등과 어깨가 부풀면 목도리, 머리, 팔이 따라 오르내립니다.
 * - 고개: 눈이 먼저 가고 고개가 뒤따릅니다. 고개가 돌면 등도 조금 젖혀지고 머리칼은 한 박자 늦게 흔들립니다.
 * - 손: 몇 글자씩 몰아 두드리고 잠깐 멈춥니다. 고개를 든 동안에는 손도 쉽니다.
 * - 고양이: 몸이 천천히 부풀고, 이따금 귀를 털고, 꼬리는 뿌리부터 끝까지 이어서 휩니다.
 * 좌표는 scripts/ink/portrait.py 의 그림 좌표(1080 x 920, 위로 30 비움)입니다.
 */
const VERT = `
attribute vec2 p;
varying vec2 uv;
uniform int part;
uniform float t, breath, nod, lag, lean, tap, drift, swing, puff, ear, curl, tip;
const float D = .017453;
vec2 spin(vec2 q, vec2 o, float a) { q -= o; float c = cos(a), s = sin(a); return o + vec2(c * q.x - s * q.y, s * q.x + c * q.y); }
/* 엉덩이에서 어깨로 갈수록 크게 움직이고, 노트북과 무릎 쪽으로 갈수록 잦아듭니다. */
vec2 body(vec2 q, float w) {
  float chest = exp(-pow((q.y - 540.) / 150., 2.));
  vec2 r = spin(q, vec2(240., 838.), lean * D * w) - q;
  r.y -= breath * 6.5 * w;
  r.x += breath * 5. * chest * w * clamp((q.x - 300.) / 120., -1., .6);
  return r;
}
float weight(vec2 q) { return smoothstep(838., 450., q.y) * (1. - smoothstep(350., 530., q.x)); }
void main() {
  vec2 q = vec2(p.x * 1080., p.y * 920. - 30.);
  uv = p;
  vec2 neck = vec2(306., 352.);
  if (part == 0) { /* 꼬리 */
    vec2 o = vec2(966., 836.);
    float d = distance(q, o);
    q = spin(q, o, (curl * smoothstep(0., 90., d) + tip * smoothstep(50., 150., d)) * D);
  } else if (part == 1) { /* 몸, 다리, 노트북, 고양이 */
    vec2 c = vec2(948., 850.);
    float cat = smoothstep(858., 880., q.x) * (1. - smoothstep(1016., 1040., q.x));
    vec2 k = q;
    q += body(q, weight(q));
    q.x += (k.x - c.x) * .022 * puff * cat * smoothstep(846., 760., k.y) * smoothstep(640., 720., k.y);
    q.y -= (c.y - k.y) * .011 * puff * cat;
    q += vec2(-1.2, .8) * ear * 5. * exp(-(pow((k.x - 972.) / 17., 2.) + pow((k.y - 612.) / 20., 2.)));
  } else if (part == 2) { /* 머리 */
    float r = distance(q, neck);
    float soft = smoothstep(6., 70., neck.y - q.y);
    vec2 h = spin(q, neck, (nod * mix(.72, 1., soft) + lag * smoothstep(150., 330., r)) * D);
    q = h + body(neck, 1.);
  } else if (part == 3) { /* 목도리 자락 */
    vec2 o = vec2(350., 396.);
    float s = clamp((q.y - o.y) / 200., 0., 1.);
    q.x += s * s * swing * 26. + sin(t * 1.9 - s * 2.6) * 4.5 * s;
    q.y -= abs(swing) * s * s * 5.;
    q += body(o, .94) * (1. - .35 * s) + vec2(nod * -.12, 0.) * (1. - s);
  } else if (part == 4) { /* 목에 두른 목도리 */
    q = spin(q, vec2(300., 410.), nod * .2 * D) + body(vec2(300., 400.), 1.);
  } else { /* 팔과 손 */
    vec2 k = q;
    float hand = smoothstep(440., 560., k.x);
    q += body(k, smoothstep(838., 450., k.y) * (1. - smoothstep(250., 500., k.x)));
    q = spin(q, vec2(512., 512.), -tap * 7. * D * hand);
    q += vec2(drift * 7., -drift * 1.4 - tap * 2.) * smoothstep(300., 520., k.x);
  }
  gl_Position = vec4(q.x / 540. - 1., 1. - (q.y + 30.) / 460., 0., 1.);
}`;
const FRAG = 'precision mediump float;varying vec2 uv;uniform sampler2D img;void main(){gl_FragColor=texture2D(img,uv,-.6);}';
const LAYERS = ['tail', 'base', 'head', 'ribbon', 'wrap', 'arm'];
const [COLS, ROWS] = [54, 46];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 목표를 부드럽게 따라가는 스프링. ease 가 있으면 출발할 때도 천천히 붙습니다. */
class Spring {
  value = 0;
  speed = 0;
  goal = 0;
  private near = 0;
  constructor(
    private w: number,
    private damp = 1,
    private ease = 0,
  ) {}
  step(dt: number) {
    this.near = this.ease ? this.near + (this.goal - this.near) * (1 - Math.exp(-dt / this.ease)) : this.goal;
    this.speed += ((this.near - this.value) * this.w * this.w - 2 * this.damp * this.w * this.speed) * dt;
    this.value += this.speed * dt;
  }
}

export type Pose = { nod: number; dx: number; dy: number; open: number; up: boolean; glance: [number, number]; glow: number };

/** 쉬지 않고 이어지는 몸짓. advance 를 부를 때마다 시간을 조금 흘려보냅니다. */
function makeActor() {
  const nod = new Spring(6.4, 0.86, 0.11);
  const lean = new Spring(3.2, 0.95, 0.2);
  const lag = new Spring(11, 0.24);
  const tap = new Spring(44, 0.62);
  const drift = new Spring(5, 0.9);
  const swing = new Spring(3.6, 0.2);
  const ear = new Spring(38, 0.3);
  const tip = new Spring(7, 0.4);
  const look: [Spring, Spring] = [new Spring(16), new Spring(16)];
  let t = 0;
  let lung = 0;
  let pace = 4.4;
  let up = false;
  let wantUp = false;
  let blink = 9; // 눈을 감기 시작한 뒤 흐른 시간
  let nextBlink = 2;
  let nextLook = 4;
  let back = 0;
  let keys = 6;
  let nextKey = 0.8;
  let lifted = 0;
  let nextEar = 5;
  let nextTip = 3;
  let base = 0;
  let pending: (() => void) | null = null;
  let wait = 0;

  /** 눈부터 옮기고(깜박), 조금 뒤 고개가 따라갑니다. */
  const gaze = (deg: number, seconds: number, dx = 0, dy = -0.6) => {
    if (!wantUp) {
      blink = 0;
      nextKey = 99;
      lifted = 0;
    }
    wantUp = true;
    [look[0].goal, look[1].goal] = [dx, dy];
    pending = () => {
      base = deg;
      lean.goal = deg * 0.16;
    };
    wait = Math.min(wait > 0 ? wait : 1, 0.11);
    back = seconds;
  };
  const read = () => {
    blink = 0;
    wantUp = false;
    pending = () => {
      base = 0;
      lean.goal = 0;
    };
    wait = 0.09;
    nextKey = rand(0.55, 1);
    keys = Math.round(rand(6, 14));
    nextLook = rand(5, 9.5);
  };

  const step = (dt: number) => {
    t += dt;
    lung += dt / pace;
    if (lung >= 1) {
      lung -= 1;
      pace = rand(3.9, 5.1);
    }
    if (wait > 0 && (wait -= dt) <= 0) pending?.();
    if (wantUp) {
      if ((back -= dt) <= 0) read();
    } else if ((nextLook -= dt) <= 0) gaze(rand(-14, -7), rand(1.6, 3));

    blink += dt;
    if (blink > 0.085) up = wantUp;
    if ((nextBlink -= dt) <= 0) {
      blink = 0;
      nextBlink = Math.random() < 0.18 ? 0.32 : rand(2.4, 5.8);
    }

    // 자판: 몇 글자 몰아서 두드리고 숨을 고릅니다. 단어 사이는 조금 더 깁니다.
    if (lifted > 0 && (lifted -= dt) <= 0) tap.goal = 0;
    if ((nextKey -= dt) <= 0) {
      tap.goal = rand(0.55, 1);
      lifted = rand(0.05, 0.085);
      if (Math.random() < 0.35) drift.goal = rand(-1, 1);
      if (--keys > 0) nextKey = Math.random() < 0.16 ? rand(0.24, 0.42) : rand(0.105, 0.19);
      else {
        keys = Math.round(rand(5, 17));
        nextKey = rand(0.7, 2.3);
      }
    }
    if (nextKey > 50 && !wantUp) nextKey = 0.8;

    // 가만히 있어도 고개는 아주 조금씩 떠 있습니다. 읽을 때는 줄을 따라 천천히 오르내립니다.
    nod.goal = base + Math.sin(t * 0.83) * 0.55 + Math.sin(t * 0.37 + 1) * 0.6 + (wantUp ? 0 : Math.sin(t * 0.52) * 0.9);
    nod.step(dt);
    lean.step(dt);
    lag.goal = 0;
    lag.speed -= nod.speed * dt * 5.5;
    lag.step(dt);
    swing.goal = Math.sin(t * 0.61) * 0.22 + Math.sin(t * 0.23 + 2) * 0.28 + 0.12;
    swing.speed -= nod.speed * dt * 0.12;
    swing.step(dt);
    for (const s of [tap, drift, ear, tip, ...look]) s.step(dt);
    if ((nextEar -= dt) <= 0) {
      ear.speed += 34;
      nextEar = Math.random() < 0.3 ? 0.25 : rand(4, 10);
    }
    if ((nextTip -= dt) <= 0) {
      tip.goal = rand(-26, 24);
      nextTip = rand(0.7, 2.8);
    }
  };

  const breath = () => {
    const u = lung < 0.4 ? lung / 0.8 : 0.5 + (lung - 0.4) / 1.2;
    return 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
  };
  return {
    gaze,
    advance(seconds: number) {
      for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 240) step(1 / 240);
    },
    uniforms: () => ({
      t: t % 1000,
      breath: breath(),
      nod: nod.value,
      lag: clamp(lag.value, -7, 7),
      lean: lean.value,
      tap: tap.value,
      drift: drift.value,
      swing: swing.value,
      puff: 0.5 - 0.5 * Math.cos(t * 2.1),
      ear: clamp(ear.value, -1, 1),
      curl: Math.sin(t * 0.72) * 8 + Math.sin(t * 0.31 + 1) * 6,
      tip: tip.value,
    }),
    pose(): Pose {
      const b = breath();
      const a = (lean.value * Math.PI) / 180;
      const [x, y] = [306 - 240, 352 - 838];
      const shut = blink < 0.085 ? blink / 0.085 : clamp(1 - (blink - 0.105) / 0.15, 0, 1);
      return {
        nod: nod.value,
        dx: x * Math.cos(a) - y * Math.sin(a) - x,
        dy: x * Math.sin(a) + y * Math.cos(a) - y - b * 6.5,
        open: 1 - shut * shut * (3 - 2 * shut),
        up,
        glance: [look[0].value, look[1].value],
        glow: 0.5 + 0.5 * Math.sin(t * 1.15),
      };
    },
  };
}

const load = (name: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = `/about/me-${name}.webp`;
  });

/** 캔버스에 그림을 올립니다. WebGL2 가 없거나 그림을 못 받으면 null 이고, 밑에 깔린 그림이 그대로 보입니다. */
export async function makeRig(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const images = await Promise.all(LAYERS.map(load));
  const prog = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const points: number[] = [];
  const faces: number[] = [];
  for (let y = 0; y <= ROWS; y++) for (let x = 0; x <= COLS; x++) points.push(x / COLS, y / ROWS);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const a = y * (COLS + 1) + x;
      faces.push(a, a + 1, a + COLS + 1, a + 1, a + COLS + 2, a + COLS + 1);
    }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  images.forEach((im, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const where = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!where.has(name)) where.set(name, gl.getUniformLocation(prog, name));
    return where.get(name)!;
  };
  const actor = makeActor();
  return {
    gaze: actor.gaze,
    /** seconds 만큼 흘려보내고 그린 뒤, 눈과 불빛을 맞출 자세를 돌려줍니다. */
    draw(seconds: number): Pose {
      actor.advance(seconds);
      const k = Math.min(devicePixelRatio || 1, 2);
      const [w, h] = [Math.round(canvas.clientWidth * k), Math.round(canvas.clientHeight * k)];
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const [name, v] of Object.entries(actor.uniforms())) gl.uniform1f(at(name), v);
      LAYERS.forEach((_, i) => {
        gl.uniform1i(at('part'), i);
        gl.uniform1i(at('img'), i);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      });
      return actor.pose();
    },
  };
}
