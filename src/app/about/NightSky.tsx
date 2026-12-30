'use client';
/**
 * 밤 언덕 위의 하늘. 은하수(galaxy.webp)와 옅은 구름(sky.webp)은 CSS 로 천천히 흐르고, 별과 유성은 이 캔버스가 그립니다.
 * - 별은 저마다 다른 빠르기로 반짝이고, 마우스가 다가가면 밝아집니다.
 * - 별은 동그란 점이 아니라 물감이 번진 얼룩(blot)으로 찍어, 뒤에 칠한 은하수에 묻어나게 합니다.
 * - 천칭자리는 실제 별 자리와 밝기대로 놓고, 흩뿌린 별 가루로 옅게 이어 은하수에 묻어나게 합니다. 다가가면 별이 하나씩 깨어나고,
 *   흩어져 있던 가루가 모여 저울이 되어 바람에 살짝 흔들리고, 그 아래 손글씨로 이름이 떠오릅니다. 떠나면 다시 가루로 흩어집니다.
 * - 유성은 이따금 하나씩 떨어지고, 드물게 몇 개가 잇달아 떨어집니다. 하늘을 누르면 그 자리에서 하나가 떨어집니다.
 * 느린 기기에서는 은하수와 구름이 제자리에 멈춥니다(rest).
 * 화면 밖이거나 탭이 가려지거나 화면을 옮기는 동안(느린 기기에서는 스크롤하는 동안에도)에는 쉬고, 움직임 줄이기 설정에서는 한 장만 그립니다.
 */
import { useEffect, useRef } from 'react';
import { weak, yields } from '@/lib/pace';
import { seeded } from './Torn';
import s from './night.module.css';

type Star = { x: number; y: number; r: number; a: number; pace: number; at: number; warm: boolean; deep: number };
type Meteor = { x: number; y: number; vx: number; vy: number; age: number; life: number; w: number };

const rnd = seeded(77);
const STARS: Star[] = Array.from({ length: 230 }, () => {
  const big = rnd() ** 6;
  return { x: rnd(), y: rnd() ** 1.2 * 0.86, r: 0.5 + big * 1.9, a: 0.35 + rnd() * 0.45 + big * 0.2, pace: 0.5 + rnd() * 1.9, at: rnd() * 9, warm: rnd() < 0.4, deep: 0.3 + big * 0.7 };
});
/** 천칭자리의 별. [적경(도), 적위(도), 등급] 순서로 알파, 베타, 감마, 시그마, 입실론, 타우입니다. */
const LIBRA: [number, number, number][] = [[222.72, -16.04, 2.75], [229.25, -9.38, 2.61], [233.88, -14.79, 3.91], [226.02, -25.28, 3.29], [234.26, -28.14, 3.58], [234.66, -29.78, 3.66]];
const LINES = [[2, 0], [0, 1], [1, 2], [0, 3], [2, 4], [4, 5]];
/** 두 별 사이에 흩뿌린 가루. [선을 따라간 자리, 옆으로 비낀 정도, 크기, 진하기] */
const DUST = LINES.map(() => Array.from({ length: 64 }, () => [rnd(), (rnd() + rnd() + rnd() - 1.5) * 2.2, 0.6 + rnd() ** 3 * 1.7, 0.35 + rnd() * 0.65]));
/** 별자리 둘레에 묻어나는 잔별. [자리 x, y, 크기, 진하기] 이고 한 칸은 하늘의 1도입니다. */
const NEAR = Array.from({ length: 54 }, () => {
  const [a, d] = [rnd() * 6.283, rnd() ** 0.7 * 17];
  return [Math.cos(a) * d * 0.86, Math.sin(a) * d, 0.3 + rnd() ** 4 * 0.9, 0.25 + rnd() * 0.5];
});
/** 저울이 되는 가루. [획을 따라간 자리, 흩어져 있던 방향과 거리, 크기, 늦게 오는 정도, 옆으로 비낀 정도] */
const GRAIN = Array.from({ length: 620 }, () => [rnd(), rnd() * 6.283, 3 + rnd() ** 0.8 * 9, 0.42 + rnd() ** 4 * 1.2, rnd(), (rnd() + rnd() - 1) * 1.3]);
const smooth = (v: number) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};
const BLOT = 64;
/** 물감이 번진 별 하나. 가운데는 밝고 가장자리는 고르지 않게 흐려집니다. */
function blot(color: string) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = BLOT;
  const c = cv.getContext('2d')!;
  const spot = (x: number, y: number, r: number, a: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.35, `${color}70`);
    g.addColorStop(1, `${color}00`);
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(0, 0, BLOT, BLOT);
  };
  const m = BLOT / 2;
  spot(m, m, m, 0.3);
  for (let i = 0; i < 9; i++) spot(m + (rnd() - 0.5) * 15, m + (rnd() - 0.5) * 15, 5 + rnd() * 8, 0.28);
  spot(m, m, 8, 1);
  return cv;
}
const REACH = 150; // 마우스가 별을 깨우는 거리

export default function NightSky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const night = cv?.parentElement;
    const c = cv?.getContext('2d');
    if (!cv || !night || !c) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let [w, h, raf, last, clock] = [0, 0, 0, 0, 0];
    let seen = false;
    let next = 2.4;
    let shower = 0;
    let pen = 0;
    let dt = 0;
    let hold = 0;
    let meteors: Meteor[] = [];
    const [warm, cool] = ['#ffe9bd', '#eef3ff'].map((color) => Array.from({ length: 5 }, () => blot(color)));
    /** r 은 또렷한 가운데의 반지름쯤입니다. */
    const dab = (kind: HTMLCanvasElement[], i: number, x: number, y: number, r: number) => c.drawImage(kind[i % kind.length], x - r * 5, y - r * 5, r * 10, r * 10);
    const mouse = { x: 0, y: 0, on: 0, goal: 0 };
    const drift = { x: 0, y: 0 };

    const fall = (x: number, y: number, big = 1) => {
      const a = (Math.random() * 0.22 + 0.42) * (x > w * 0.72 || Math.random() < 0.7 ? 1 : -1);
      const v = (430 + Math.random() * 260) * big;
      meteors.push({ x, y, vx: -Math.cos(a) * v * Math.sign(a), vy: Math.abs(Math.sin(a)) * v, age: 0, life: 0.85 + Math.random() * 0.5, w: 1.1 + Math.random() * 0.9 * big });
    };
    let melt = 300;
    let fine = 2; // 벅찬 기기에서는 성기게 그립니다
    const size = () => {
      const k = Math.min(devicePixelRatio || 1, fine);
      [w, h] = [cv.clientWidth, night.clientHeight]; // 캔버스는 풀이 덮는 자리에서 먼저 끝나지만, 별은 구역의 높이에 맞춰 놓습니다
      [cv.width, cv.height] = [Math.round(w * k), Math.round(cv.clientHeight * k)];
      melt = parseFloat(getComputedStyle(night).getPropertyValue('--melt')) || 300;
      c.setTransform(k, 0, 0, k, 0, 0);
      if (still || !raf) draw();
    };
    /** 별자리 뒤에서 은은하게 밝아지는 하늘 */
    const haze = document.createElement('canvas');
    [haze.width, haze.height] = [256, 256];
    const mist = haze.getContext('2d')!;
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [128 + (rnd() + rnd() - 1) * 66, 128 + (rnd() + rnd() - 1) * 70, 26 + rnd() * 34];
      const g = mist.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 3 ? '#a9bbe614' : '#ffe2b01a');
      g.addColorStop(1, '#a9bbe600');
      mist.fillStyle = g;
      mist.fillRect(0, 0, 256, 256);
    }
    /** 하늘을 올려다본 모습이라 동쪽(적경이 큰 쪽)이 왼쪽입니다. */
    const libra = () => {
      const wide = w > 820;
      const k = wide ? Math.min(15, h * 0.0135, w * 0.0105) : 5.6;
      const [cx, cy] = wide ? [w * 0.815, h * 0.34] : [w * 0.865, h * 0.53];
      const at = LIBRA.map(([ra, dec]): [number, number] => {
        const [x, y] = [(228.6 - ra) * 0.945 * k, (-19.6 - dec) * k];
        return [cx + x * 0.97 + y * 0.24 + drift.x * 0.8, cy - x * 0.24 + y * 0.97 + drift.y * 0.8];
      });
      const close = mouse.on > 0.3 && Math.hypot(cx - mouse.x, cy - mouse.y) < k * 17;
      pen = Math.min(1, Math.max(0, pen + (close ? dt / 3.4 : -dt / 1.9)));
      const wake = smooth(pen * 2.6);
      c.globalAlpha = 0.22 + 0.36 * wake;
      c.drawImage(haze, cx - k * 24, cy - k * 23, k * 48, k * 48);
      NEAR.forEach(([x, y, r, a], i) => {
        const beat = 0.5 + 0.5 * Math.sin(clock * (0.6 + (i % 7) * 0.21) + i * 1.9);
        c.globalAlpha = a * (0.35 + 0.5 * beat) + wake * 0.2;
        dab(i % 3 ? cool : warm, i, cx + x * k + drift.x * 0.6, cy + y * k + drift.y * 0.6, r);
      });
      LINES.forEach(([a, b], i) => {
        const [[x, y], [x2, y2]] = [at[a], at[b]];
        const d = Math.hypot(x2 - x, y2 - y);
        const [ux, uy] = [(x2 - x) / d, (y2 - y) / d];
        const lit = smooth(pen * 5 - i * 0.34);
        const many = Math.min(DUST[i].length, Math.round(d / 2.7));
        for (let j = 0; j < many; j++) {
          const [s, off, r, alpha] = DUST[i][j];
          const mid = 0.4 + 0.6 * Math.abs(s * 2 - 1) ** 1.3; // 별 가까이에서 짙고 가운데로 갈수록 스러집니다
          const flow = Math.max(0, Math.sin(clock * 0.8 - s * 5 - i * 1.7)) ** 6; // 빛이 별에서 별로 천천히 건너갑니다
          const wide = off * (1.5 - 0.95 * lit);
          c.globalAlpha = Math.min(1, alpha * mid * (0.34 + 0.24 * flow + 0.42 * lit));
          dab(warm, j, x + ux * d * s - uy * wide, y + uy * d * s + ux * wide, r * (0.5 + 0.12 * lit));
        }
      });
      at.forEach(([x, y], i) => {
        const beat = 0.5 + 0.5 * Math.sin(clock * (0.9 + i * 0.17) + i * 2.1);
        const u = pen * 5.4 - i * 0.42;
        const flare = u > 0 && u < 1.6 ? Math.sin((u / 1.6) * Math.PI) : 0; // 차례로 한 번씩 크게 반짝입니다
        const lit = smooth(u);
        const r = (4.6 - LIBRA[i][2]) * (wide ? 0.92 : 0.68) + 0.7 + lit * 0.5 + flare * 0.9;
        c.globalAlpha = Math.min(1, 0.66 + 0.2 * beat + lit * 0.14);
        dab(warm, i, x, y, r * (0.95 + 0.1 * beat));
        if (lit * (0.4 + 0.3 * beat) + flare < 0.05) return;
        // 붓끝으로 짧게 그은 네 갈래 빛
        c.fillStyle = '#fff3d6';
        c.globalAlpha = Math.min(0.8, lit * (0.26 + 0.2 * beat) + flare * 0.5);
        const [L, t] = [r * (3.4 + flare * 2.4), r * 0.2];
        for (const [vx, vy] of [[1, 0], [0, 1]]) {
          c.beginPath();
          c.moveTo(x - vx * L, y - vy * L);
          c.quadraticCurveTo(x + vy * t, y + vx * t, x + vx * L, y + vy * L);
          c.quadraticCurveTo(x - vy * t, y - vx * t, x - vx * L, y - vy * L);
          c.fill();
        }
      });
      if (pen > 0.01) scale(at, k, cx, cy, wide);
    };
    /** 별 가루가 모여 이루는 저울. 베타가 기둥 꼭대기, 감마와 알파가 저울대의 두 끝입니다. */
    const scale = (at: [number, number][], k: number, cx: number, cy: number, wide: boolean) => {
      type P = [number, number];
      const [right, head, left] = at;
      const breeze = Math.sin(clock * 0.8) * 0.7 + Math.sin(clock * 0.37 + 1) * 0.5;
      const mid: P = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
      const foot: P = [head[0] + (mid[0] - head[0]) * 0.9, cy + k * 9.6];
      const bow = (a: P, b: P, c: P) => (s: number): P => [(1 - s) ** 2 * a[0] + 2 * s * (1 - s) * b[0] + s * s * c[0], (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * b[1] + s * s * c[1]];
      const run = (a: P, b: P) => bow(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b);
      /** 획마다 [길이의 비율, 시작하는 때, 자리] */
      const strokes: [number, number, (s: number) => P][] = [
        [9, 0.2, bow(left, [mid[0], mid[1] - k * 0.9], right)],
        [17, 0.28, bow(head, [mid[0], mid[1] + k], foot)],
        [5, 0.42, bow([foot[0] - k * 2.3, foot[1] + k * 0.4], [foot[0], foot[1] - k * 0.6], [foot[0] + k * 2.3, foot[1] + k * 0.35])],
      ];
      for (const [i, [x, y]] of [left, right].entries()) {
        const swing = breeze * 0.05 * (i ? 0.8 : 1);
        const [drop, half] = [k * 4.7, k * 2.2];
        const [px, py] = [x + Math.sin(swing) * drop, y + Math.cos(swing) * drop];
        const tilt = half * Math.sin(swing) * 0.8;
        const [l, r]: P[] = [[px - half, py - tilt], [px + half, py + tilt]];
        strokes.push([5, 0.34 + i * 0.05, run([x, y], l)], [5, 0.36 + i * 0.05, run([x, y], r)], [4.4, 0.44 + i * 0.05, run(l, r)], [6, 0.48 + i * 0.05, bow(l, [px - tilt, py + k * 2.8], r)]);
      }
      const total = strokes.reduce((sum, [n]) => sum + n, 0);
      let first = 0;
      for (const [n, from, on] of strokes) {
        const many = Math.round((GRAIN.length * n) / total);
        for (let j = first; j < Math.min(GRAIN.length, first + many); j++) {
          const [s, a, far, r, late, off] = GRAIN[j];
          const u = smooth((pen - from - late * 0.16 - s * 0.08) / 0.3);
          if (u <= 0) continue;
          const [x, y] = on(s);
          // 크게 감아 돌며 모여듭니다
          const [turn, gap] = [a + (1 - u) * 1.7, far * k * (1 - u) ** 1.4];
          c.globalAlpha = Math.min(1, u * (0.5 + 0.34 * Math.sin(clock * (0.9 + late) + j)) * (r > 0.8 ? 1 : 0.86));
          dab(j % 5 ? warm : cool, j, x + Math.cos(turn) * gap + off * 0.8, y + Math.sin(turn) * gap * 0.8 + off * 0.5, r * (wide ? 0.86 : 0.6));
        }
        first += many;
      }
      // 이름. 한 글자씩 떠오르며 별빛이 번집니다
      const size = wide ? Math.max(24, k * 2.1) : 19;
      const hand = getComputedStyle(cv).getPropertyValue('--font-hand') || 'cursive';
      c.textAlign = 'center';
      c.fillStyle = '#fff3d6';
      c.shadowColor = '#ffe2a0';
      const write = (text: string, y: number, px: number, from: number, alpha: number) => {
        c.font = `400 ${px}px ${hand}`;
        let x = cx - k * 0.4 - c.measureText(text).width / 2;
        [...text].forEach((ch, i) => {
          const u = smooth((pen - from - i * 0.028) / 0.16);
          const width = c.measureText(ch).width;
          c.globalAlpha = u * alpha;
          c.shadowBlur = 14 * (1 - u) + 2;
          c.fillText(ch, x + width / 2, y + (1 - u) * 7);
          x += width;
        });
      };
      write('천칭자리', cy + k * 13.4, size, 0.66, 0.84);
      write('Libra', cy + k * 13.4 + size * 0.86, size * 0.66, 0.76, 0.6);
      c.shadowBlur = 0;
    };
    const draw = () => {
      c.clearRect(0, 0, w, h);
      const many = Math.min(STARS.length, Math.round((w * h) / 4200));
      for (let i = 0; i < many; i++) {
        const o = STARS[i];
        const [x, y] = [o.x * w + drift.x * o.deep, o.y * h + drift.y * o.deep];
        const near = mouse.on * Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / REACH);
        // 두 물결을 곱해, 규칙적으로 깜빡이지 않고 이따금 반짝합니다.
        const beat = 0.5 + 0.5 * Math.sin(clock * o.pace + o.at) * Math.sin(clock * o.pace * 0.37 + o.at * 2);
        const a = Math.min(1, o.a * (0.42 + 0.75 * beat) + near * 0.7);
        const r = o.r * (0.85 + 0.3 * beat + near * 0.7);
        c.globalAlpha = a;
        dab(o.warm ? warm : cool, i, x, y, r * 0.95);
      }
      libra();
      for (const m of meteors) {
        const u = m.age / m.life;
        const glow = Math.min(1, u * 5) * (1 - u) ** 0.7;
        const tail = 0.26 * Math.min(1, u * 2.6);
        const [tx, ty] = [m.x - m.vx * tail, m.y - m.vy * tail];
        const g = c.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, '#fffaf0');
        g.addColorStop(0.18, '#ffe9bdb0');
        g.addColorStop(1, '#bcd4ff00');
        c.globalAlpha = glow;
        c.fillStyle = g;
        const d = Math.hypot(m.vx, m.vy);
        const [nx, ny] = [(-m.vy / d) * m.w, (m.vx / d) * m.w];
        c.beginPath();
        c.moveTo(m.x + nx, m.y + ny);
        c.lineTo(tx, ty);
        c.lineTo(m.x - nx, m.y - ny);
        c.arc(m.x, m.y, m.w, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      // 위 가장자리를 하늘(night.module.css 의 --rise)과 같은 자리에서 지웁니다
      const edge = c.createLinearGradient(0, 0, 0, melt);
      [100, 93, 74, 50, 26, 7, 0].forEach((a, i) => edge.addColorStop(i / 6, `rgb(0 0 0 / ${a}%)`));
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = edge;
      c.fillRect(0, 0, w, melt);
      c.globalCompositeOperation = 'source-over';
    };
    /**
     * 흐르는 하늘 두 장은 매 화면 따로 겹쳐야 해서 느린 기기의 스크롤을 붙잡습니다. 벅차면 지금 자리에 멈춰 바탕과 한 장이 되게 하고,
     * 여유가 생기면 멈춘 자리에서 이어 흐릅니다. 멈췄다 흐르기를 되풀이하지 않게, 두 번째로 멈추면 그대로 둡니다.
     */
    const skies = [...night.querySelectorAll<HTMLElement>('[data-drift]')];
    let held: number[][] | null = null;
    let stops = 0;
    const rest = () => {
      if (weak() === !!held || (held && stops > 1)) return;
      if (held) {
        skies.forEach((el, i) => {
          el.removeAttribute('style');
          el.getAnimations().forEach((a, j) => (a.currentTime = held![i][j] ?? 0));
        });
        held = null;
        return;
      }
      stops++;
      held = skies.map((el) => {
        const times = el.getAnimations().map((a) => Number(a.currentTime));
        const { transform, opacity } = getComputedStyle(el);
        Object.assign(el.style, { transform, opacity, animation: 'none' });
        return times;
      });
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      rest();
      if (yields(now)) return void (last = now);
      if (weak() && fine > 1.25) {
        fine = 1.25;
        size();
      }
      const busy = meteors.length > 0 || Math.abs(mouse.goal - mouse.on) > 0.02 || mouse.on > 0.02 || pen > 0;
      if (now - last < (busy ? 12 : 32) || document.querySelector('[data-settling]')) return;
      dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      clock += dt;
      if (hold && (hold -= dt) <= 0) hold = mouse.goal = 0;
      mouse.on += (mouse.goal - mouse.on) * (1 - Math.exp(-dt * 5));
      const to = mouse.goal ? [(0.5 - mouse.x / w) * 22, (0.4 - mouse.y / h) * 12] : [0, 0];
      drift.x += (to[0] - drift.x) * (1 - Math.exp(-dt * 2));
      drift.y += (to[1] - drift.y) * (1 - Math.exp(-dt * 2));
      if ((next -= dt) <= 0) {
        fall(w * (0.3 + Math.random() * 0.7), h * Math.random() * 0.26);
        if (!shower && Math.random() < 0.22) shower = 4;
        shower = Math.max(0, shower - 1);
        next = shower ? 0.25 + Math.random() * 0.5 : 4.5 + Math.random() * 6;
      }
      for (const m of meteors) {
        m.age += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
      }
      meteors = meteors.filter((m) => m.age < m.life);
      draw();
    };
    const wake = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = performance.now();
      if (seen && !still && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const place = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      [mouse.x, mouse.y] = [e.clientX - r.left, e.clientY - r.top];
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      place(e);
      mouse.goal = 1;
    };
    const leave = () => (mouse.goal = 0);
    const tap = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('a, button')) return;
      place(e);
      if (e.pointerType === 'touch') {
        mouse.goal = 1; // 손가락으로는 누른 뒤 잠시 머물게 합니다
        hold = 6;
      }
      if (mouse.y < h * 0.7) fall(mouse.x, mouse.y, 1.25);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    });
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    io.observe(cv);
    if (!still) {
      night.addEventListener('pointermove', move, { passive: true });
      night.addEventListener('pointerleave', leave);
      night.addEventListener('pointerup', tap);
      document.addEventListener('visibilitychange', wake);
    }
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      night.removeEventListener('pointermove', move);
      night.removeEventListener('pointerleave', leave);
      night.removeEventListener('pointerup', tap);
      document.removeEventListener('visibilitychange', wake);
    };
  }, []);

  return (
    <>
      <div className={s.sky} data-drift="" aria-hidden="true" />
      <div className={s.galaxy} data-drift="" aria-hidden="true" />
      <canvas ref={ref} className={s.stars} aria-hidden="true" />
    </>
  );
}
