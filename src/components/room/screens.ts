/**
 * 모니터 셋 속 화면. 손가락이 글쇠를 누를 때마다 가운데 화면에 글자가 한 칸씩 늘어납니다.
 * - 왼쪽: 갈라졌다 다시 모이는 커밋 그래프. 줄을 바꿀 때마다 점이 하나 찍힙니다.
 * - 가운데: 코드 편집기
 * - 오른쪽: 만들고 있는 공룡 게임. 스스로 뛰어넘고, 화면을 누르면 그때 뜁니다.
 * 글자는 읽히는 글이 아니라 색연필로 그은 도막입니다. 비스듬한 모니터는 화면째 눕혀 그립니다.
 */
import { PENCILS } from '@ds/tokens';
import { clamp, lerp, rand } from '@/app/about/puppet/painter';

type Quad = [[number, number], [number, number], [number, number]];
/** 왼쪽 위, 오른쪽 위, 왼쪽 아래. scripts/paint/room.py 의 SCREENS 와 같은 값입니다. */
export const SCREENS: Record<'left' | 'main' | 'right', Quad> = {
  left: [[900, 548], [1142, 516], [900, 846]],
  main: [[1186, 452], [1826, 452], [1186, 826]],
  right: [[1868, 516], [2142, 546], [1868, 822]],
};
type Ctx = CanvasRenderingContext2D;
type Token = { x: number; w: number; c: string };
const { blue, sky, sage, ochre, rose, lavender, clay, oat } = PENCILS;
const ROW = 23;
const CHAR = 7.4;
const GROUND = 214;

/** 색연필 도막 하나 */
function dash(c: Ctx, x: number, y: number, w: number, color: string, thick = 7.5, alpha = 1) {
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = thick;
  c.beginPath();
  c.moveTo(x + thick / 2, y);
  c.quadraticCurveTo(x + w / 2, y + Math.sin(x * 3.1 + y) * 1.1, x + Math.max(thick / 2 + 0.1, w - thick / 2), y + Math.cos(x + y * 1.7) * 0.7);
  c.stroke();
  c.globalAlpha = 1;
}

export function makeScreens() {
  let t = 0;
  // 편집기
  const rows: Token[][] = [];
  let depth = 0;
  let plan: { len: number; c: string }[] = [];
  let slide = 0;
  const HEADS = [lavender, lavender, blue, rose];
  const REST = [oat, sky, oat, ochre, sage, oat, clay];
  const start = () => {
    const r = Math.random();
    if (r < 0.34 && depth < 4) depth++;
    else if (r > 0.66 && depth > 0) depth--;
    plan = Math.random() < 0.12 ? [{ len: Math.round(rand(14, 26)), c: 'note' }] : [{ len: Math.round(rand(3, 7)), c: HEADS[Math.floor(rand(0, 4))] }];
    if (plan[0].c !== 'note') for (let i = 0; i < Math.round(rand(2, 9)); i++) plan.push({ len: Math.round(rand(2, 9)), c: REST[Math.floor(rand(0, 7))] });
    rows.push([]);
  };
  const type = () => {
    const row = rows[rows.length - 1];
    const now = row[row.length - 1];
    if (now && now.w < plan[0].len * CHAR) now.w += CHAR;
    else {
      if (now) plan.shift();
      if (!plan.length || (now && now.x > 520)) return line();
      row.push({ x: now ? now.x + now.w + 9 : depth * 24, w: CHAR, c: plan[0].c });
    }
  };
  // 커밋 그래프. 갈래는 0(줄기)과 1(가지)입니다.
  const commits: { lane: number; w: number; c: string }[] = [];
  let lane = 0;
  let rise = 0;
  const commit = () => {
    lane = Math.random() < 0.42 ? 1 - lane : lane;
    commits.push({ lane, w: rand(50, 120), c: [oat, sky, sage, ochre][Math.floor(rand(0, 4))] });
    if (commits.length > 11) {
      commits.shift();
      rise = 1;
    }
  };
  function line() {
    start();
    if (rows.length > 15) {
      rows.shift();
      slide = 1;
    }
    if (Math.random() < 0.6) commit();
  }
  for (let i = 0; i < 13; i++) {
    start();
    for (let k = Math.round(rand(16, 76)); k > 0 && plan.length > 1; k--) type();
  }
  for (let i = 0; i < 9; i++) commit();

  // 공룡 게임
  let run = 0;
  let y = 0;
  let vy = 0;
  let score = 128;
  let hit = 0;
  let cacti = [260, 430, 640];
  const SPEED = 92;
  const jump = () => {
    if (y <= 0) vy = 236;
  };

  function step(dt: number) {
    t += dt;
    slide = Math.max(0, slide - dt * 5);
    rise = Math.max(0, rise - dt * 4);
    hit = Math.max(0, hit - dt * 1.4);
    run += SPEED * dt;
    score += dt * 9;
    cacti = cacti.map((x) => x - SPEED * dt);
    if (cacti[0] < -30) cacti = [...cacti.slice(1), cacti[cacti.length - 1] + rand(130, 250)];
    const near = cacti.find((x) => x > 46);
    if (near !== undefined && near < 84) jump();
    y = Math.max(0, y + vy * dt);
    vy = y > 0 ? vy - 640 * dt : Math.max(0, vy);
    if (y < 14 && cacti.some((x) => Math.abs(x - 58) < 9) && !hit) hit = 1;
  }

  /** 모니터 하나를 눕힌 좌표로 엽니다. w x h 는 그 화면 안의 크기입니다. */
  function screen(c: Ctx, name: keyof typeof SCREENS, w: number, h: number, draw: () => void) {
    const [a, b, d] = SCREENS[name];
    c.save();
    c.transform((b[0] - a[0]) / w, (b[1] - a[1]) / w, (d[0] - a[0]) / h, (d[1] - a[1]) / h, a[0], a[1]);
    c.beginPath();
    c.roundRect(1, 1, w - 2, h - 2, 5);
    c.clip();
    const g = c.createRadialGradient(w / 2, h * 0.52, 20, w / 2, h * 0.52, w * 0.72);
    const [near, far] = name === 'right' ? ['--room-game', '--room-game-far'] : ['--room-screen', '--room-screen-far'];
    g.addColorStop(0, tone(near));
    g.addColorStop(1, tone(far));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    draw();
    // 붓결이 남은 방과 어울리게 군데군데 긁어 밑칠을 드러냅니다.
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = grain(c);
    c.fillRect(0, 0, w, h);
    c.restore();
  }

  function draw(c: Ctx) {
    screen(c, 'left', 244, 298, () => {
      dash(c, 16, 20, 70, oat, 7, 0.7);
      const at = (i: number) => 50 + (i + rise * (1 - (1 - rise) ** 2)) * 23;
      const x = (l: number) => 26 + l * 24;
      c.lineWidth = 3.4;
      commits.forEach((m, i) => {
        if (!i) return;
        const p = commits[i - 1];
        c.strokeStyle = m.lane || p.lane ? rose : blue;
        c.beginPath();
        c.moveTo(x(p.lane), at(i - 1));
        c.bezierCurveTo(x(p.lane), at(i - 0.4), x(m.lane), at(i - 0.6), x(m.lane), at(i));
        c.stroke();
      });
      commits.forEach((m, i) => {
        const fresh = i === commits.length - 1;
        c.fillStyle = m.lane ? rose : blue;
        c.beginPath();
        c.arc(x(m.lane), at(i), fresh ? 6.5 + Math.sin(t * 3) * 0.7 : 5.4, 0, Math.PI * 2);
        c.fill();
        dash(c, 76, at(i), m.w, m.c, 6.5, 0.8);
      });
    });

    screen(c, 'main', 640, 374, () => {
      // 파일 이름이 적힌 탭 셋
      for (let i = 0; i < 3; i++) dash(c, 20 + i * 86, 16, 58 - i * 8, i ? oat : ochre, 7, i ? 0.32 : 0.9);
      const off = slide * ROW;
      rows.forEach((row, i) => {
        const at = 46 + i * ROW + off;
        const now = i === rows.length - 1;
        if (now) {
          c.fillStyle = blue;
          c.globalAlpha = 0.13;
          c.fillRect(0, at - ROW / 2, 640, ROW);
          c.globalAlpha = 1;
        }
        dash(c, 14, at, 14, oat, 5, now ? 0.8 : 0.28);
        for (const k of row) dash(c, 48 + k.x, at, k.w, k.c === 'note' ? sage : k.c, 8, k.c === 'note' ? 0.5 : 0.95);
        if (now) {
          const last = row[row.length - 1];
          c.fillStyle = oat;
          c.globalAlpha = t % 1.06 < 0.66 ? 1 : 0.15;
          c.fillRect(48 + (last ? last.x + last.w + 5 : depth * 24), at - 9, 3, 18);
          c.globalAlpha = 1;
        }
      });
    });

    screen(c, 'right', 276, 306, () => {
      for (let i = 0; i < 7; i++) {
        const sx = (((i * 61 + 20 - run * 0.12) % 300) + 300) % 300;
        c.fillStyle = ochre;
        c.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.4 + i * 2);
        c.beginPath();
        c.arc(sx, 44 + ((i * 37) % 84), 1.9, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
      // 점수는 세는 막대로 적습니다.
      for (let i = 0; i < 5; i++) dash(c, 176 + i * 16, 24, 11, oat, 5, i < Math.floor(score / 40) % 6 ? 0.9 : 0.25);
      dash(c, -10, GROUND, 300, oat, 4, 0.85);
      for (let i = 0; i < 6; i++) dash(c, ((((i * 53 - run) % 318) + 318) % 318) - 20, GROUND + 13 + (i % 3) * 9, 14 + (i % 2) * 12, oat, 3, 0.4);
      c.strokeStyle = sage;
      for (const x of cacti) {
        if (x > 300) continue;
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(x, GROUND - 3);
        c.lineTo(x, GROUND - 32);
        c.stroke();
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(x, GROUND - 14);
        c.lineTo(x - 9, GROUND - 16);
        c.lineTo(x - 9, GROUND - 24);
        c.moveTo(x, GROUND - 10);
        c.lineTo(x + 9, GROUND - 13);
        c.lineTo(x + 9, GROUND - 22);
        c.stroke();
      }
      dino(c, 58, GROUND - 3 - y, y > 0 ? 0 : Math.sin(run * 0.24), hit > 0.5 ? rose : oat);
    });
  }
  return { step, draw, type, line, jump, click: () => (slide = Math.max(slide, 0.5)) };
}

/** 앞으로만 달리는 작은 공룡. 발밑 가운데가 (x, y)입니다. */
function dino(c: Ctx, x: number, y: number, leg: number, color: string) {
  c.save();
  c.translate(x, y);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.beginPath();
  for (const [px, py] of [[-25, -30], [-17, -22], [-8, -26], [-2, -34], [0, -50], [5, -55], [21, -55], [25, -51], [25, -41], [13, -38], [11, -31], [18, -29], [18, -25], [11, -25], [7, -15], [-8, -12], [-17, -16]]) c.lineTo(px, py);
  c.closePath();
  c.lineWidth = 3;
  c.fill();
  c.stroke();
  c.lineWidth = 5.4;
  for (const k of [-1, 1]) {
    const up = clamp(k * leg, 0, 1);
    c.beginPath();
    c.moveTo(k * 4.5 - 1, -13);
    c.lineTo(k * 4.5 - 1 + up * 3, lerp(0, -7, up));
    c.lineTo(k * 4.5 + 4 + up * 3, lerp(0, -7, up));
    c.stroke();
  }
  c.fillStyle = tone('--room-game-far');
  c.beginPath();
  c.arc(9, -48, 2.4, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

let scratches: CanvasPattern | null = null;
function grain(c: Ctx) {
  if (scratches) return scratches;
  const tile = Object.assign(document.createElement('canvas'), { width: 420, height: 420 });
  const g = tile.getContext('2d')!;
  for (let i = 0; i < 2600; i++) {
    const [x, y, l] = [rand(0, 420), rand(0, 420), rand(4, 22)];
    g.globalAlpha = rand(0.04, 0.3);
    g.lineWidth = rand(0.5, 1.6);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l, y - l * 0.35);
    g.stroke();
  }
  return (scratches = c.createPattern(tile, 'repeat')!);
}
const tones = new Map<string, string>();
/** 화면 바탕색은 디자인 토큰(ROOM)에서 읽습니다. */
function tone(name: string) {
  if (!tones.has(name)) tones.set(name, getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  return tones.get(name)!;
}
export type Screens = ReturnType<typeof makeScreens>;
