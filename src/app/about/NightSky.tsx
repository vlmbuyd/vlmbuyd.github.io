'use client';
/**
 * 밤 언덕 위의 하늘. 은하수(galaxy.webp)와 옅은 구름(sky.webp)은 CSS 로 천천히 흐르고, 별과 유성은 이 캔버스가 그립니다.
 * - 별은 저마다 다른 빠르기로 반짝이고, 마우스가 다가가면 밝아집니다.
 * - 별은 동그란 점이 아니라 물감이 번진 얼룩(blot)으로 찍어, 뒤에 칠한 은하수에 묻어나게 합니다.
 * - 천칭자리는 실제 별 자리와 밝기대로 놓고, 평소에는 다른 별처럼 조용히 둡니다. 다가가면 별 사이로 저울이 옅은 선으로 그려지고 곁에 작게 이름이 적힙니다.
 * - 유성은 이따금 하나씩 떨어지고, 드물게 몇 개가 잇달아 떨어집니다. 하늘을 누르면 그 자리에서 하나가 떨어집니다.
 * 화면 밖이거나 탭이 가려지거나 화면을 옮기는 동안에는 쉬고, 움직임 줄이기 설정에서는 한 장만 그립니다.
 */
import { useEffect, useRef } from 'react';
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
    const size = () => {
      const k = Math.min(devicePixelRatio || 1, 2);
      [w, h] = [cv.clientWidth, cv.clientHeight];
      [cv.width, cv.height] = [Math.round(w * k), Math.round(h * k)];
      c.setTransform(k, 0, 0, k, 0, 0);
      if (still || !raf) draw();
    };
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
      pen = Math.min(1, Math.max(0, pen + (close ? dt / 2.6 : -dt / 1.1)));
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = '#ffe9bd';
      LINES.forEach(([a, b], i) => {
        // 별에 닿기 조금 앞에서 멈추는 가는 실선
        const [[x, y], [x2, y2]] = [at[a], at[b]];
        const d = Math.hypot(x2 - x, y2 - y);
        const [ux, uy] = [((x2 - x) / d) * 7, ((y2 - y) / d) * 7];
        const u = smooth(pen * 3.2 - i * 0.22);
        c.globalAlpha = 0.09 + 0.15 * u;
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(x + ux, y + uy);
        c.lineTo(x2 - ux, y2 - uy);
        c.stroke();
      });
      at.forEach(([x, y], i) => {
        const beat = 0.5 + 0.5 * Math.sin(clock * (0.9 + i * 0.17) + i * 2.1);
        const r = (4.6 - LIBRA[i][2]) * (wide ? 0.8 : 0.62) + 0.6 + pen * 0.35;
        c.globalAlpha = 0.6 + 0.2 * beat + pen * 0.16;
        dab(warm, i, x, y, r * (0.95 + 0.1 * beat));
      });
      if (pen > 0.01) scale(at, k, cx, cy, wide);
    };
    /** 별자리 위로 그어지는 저울. 베타가 기둥 꼭대기, 감마와 알파가 저울대의 두 끝입니다. */
    const scale = (at: [number, number][], k: number, cx: number, cy: number, wide: boolean) => {
      const [right, head, left] = at;
      const sway = Math.sin(clock * 0.9) * 0.05;
      const mid = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
      const foot = [mid[0] + k * 0.3, cy + k * 9.6];
      const line = (from: number, to: number, path: () => number) => {
        const u = smooth((pen - from) / (to - from));
        if (!u) return;
        c.beginPath();
        const length = path();
        c.setLineDash([length * u, length * 2]);
        c.stroke();
      };
      c.globalAlpha = 0.5;
      c.lineWidth = wide ? 1.4 : 1;
      line(0.1, 0.45, () => {
        c.moveTo(left[0], left[1]);
        c.quadraticCurveTo(mid[0], mid[1] - k * 0.9, right[0], right[1]);
        return Math.hypot(right[0] - left[0], right[1] - left[1]) * 1.06;
      });
      line(0.25, 0.65, () => {
        c.moveTo(head[0], head[1]);
        c.quadraticCurveTo(mid[0] + k * 0.1, mid[1], foot[0], foot[1]);
        return Math.hypot(foot[0] - head[0], foot[1] - head[1]) * 1.06;
      });
      line(0.55, 0.8, () => {
        c.moveTo(foot[0] - k * 2.1, foot[1] + k * 0.35);
        c.quadraticCurveTo(foot[0], foot[1] - k * 0.5, foot[0] + k * 2.1, foot[1] + k * 0.3);
        return k * 4.6;
      });
      [left, right].forEach(([x, y], i) => {
        const swing = sway * (i ? 1 : -1);
        const drop = k * 4.7;
        const [px, py] = [x + Math.sin(swing) * drop, y + Math.cos(swing) * drop];
        const half = k * 2.05;
        const tilt = half * Math.sin(swing) * 0.8;
        for (const side of [-1, 1])
          line(0.42 + i * 0.06, 0.72 + i * 0.06, () => {
            c.moveTo(x, y);
            c.lineTo(px + side * half, py + side * tilt);
            return Math.hypot(half, drop) * 1.05;
          });
        line(0.6 + i * 0.06, 0.92 + i * 0.06, () => {
          c.moveTo(px - half * 1.12, py - tilt);
          c.lineTo(px + half * 1.12, py + tilt);
          c.quadraticCurveTo(px + half * 0.7, py + k * 1.35, px, py + k * 1.35);
          c.quadraticCurveTo(px - half * 0.7, py + k * 1.35, px - half * 1.12, py - tilt);
          return half * 5.4;
        });
      });
      c.setLineDash([]);
      const u = smooth((pen - 0.6) / 0.4);
      c.fillStyle = '#fff3d6';
      c.textAlign = 'left';
      const [tx, ty] = wide ? [cx + k * 8.1, cy - k * 1.2] : [cx - k * 5, cy + k * 13];
      c.globalAlpha = u * 0.62;
      c.font = `400 ${wide ? 13 : 11}px ${getComputedStyle(cv).fontFamily}`;
      c.letterSpacing = '0.08em';
      c.fillText('libra', tx, ty);
      c.globalAlpha = u * 0.5;
      c.letterSpacing = '0px';
      c.fillText('천칭자리', tx, ty + (wide ? 19 : 16));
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
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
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
      <div className={s.sky} aria-hidden="true" />
      <div className={s.galaxy} aria-hidden="true" />
      <canvas ref={ref} className={s.stars} aria-hidden="true" />
    </>
  );
}
