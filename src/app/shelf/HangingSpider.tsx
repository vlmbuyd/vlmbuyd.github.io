'use client';
/**
 * 서재 감상평 탭에 늘 사는 스파이더맨.
 *
 * 탭을 열 때마다 페이지에서 비어 있는 곳을 새로 재서(skyRoom) 아무 데나 한 자리를 고르고, 그 위에 처음 닿는 것
 * (소개 카드의 아랫변, 탭 아래 구분선 같은 천장, 위에 아무것도 없으면 페이지 맨 위)에 거미줄을 걸어 쭉 내려와 거꾸로 매달립니다.
 * 자리는 글, 그림, 카드와 겹치지 않고 줄도 그것들을 가로지르지 않는 곳에서 고릅니다. 그림이나 글자 바로 밑 허공에는 매달리지 않고,
 * 줄은 화면 높이의 65% 보다 길게 늘어뜨리지 않습니다. 빈자리가 좁으면 그림을 줄입니다.
 * 페이지와 함께 스크롤되고, 창 크기가 바뀌어 자리가 맞지 않으면 다시 고릅니다.
 *
 * 매달린 채로 쉬엄쉬엄 몸짓을 합니다. 같은 몸짓을 연달아 하지 않습니다.
 * - 인사: 한 팔을 옆으로 뻗어 흔듭니다.
 * - 웹 슈팅: 빈 쪽으로 팔을 뻗어 손끝에서 거미줄을 쏩니다(손목을 튕기는 짧은 획과 함께).
 * - 빙글: 줄에 매달린 채 한 바퀴 돕니다.
 * - 줄 풀기: 줄이 스르륵 풀려 한 뼘 내려왔다 통통 튀고, 줄을 감아 다시 올라갑니다.
 * - 오르기: 두 손을 번갈아 줄을 당기며 조금 올라갔다가 다시 미끄러져 내려옵니다.
 * 마우스를 올리면 손을 흔들고, 누르면 빙글 돈 뒤 거미줄을 쏩니다. 움직임 줄이기 설정이면 가만히 매달려만 있습니다.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { COSMOS } from '@ds/tokens';
import { HangingSpiderArt, WEB_TOP, WebLine } from '@/components/WebGuest';
import { inkIn, measureRoom, overlap, type Box } from '@/lib/skyRoom';
import s from './HangingSpider.module.css';

const R = COSMOS.visitor.resident;
const between = (min: number, max: number) => min + Math.random() * (max - min);

/** 자리: 집(.home) 기준 그림 왼쪽 위, 그림 너비, 줄 길이, 아래로 내려갈 수 있는 여유(px), 화면 가운데보다 오른쪽인지 */
type Spot = { x: number; y: number; w: number; len: number; below: number; right: boolean; key: number };
/** 내려오며 출렁일 때 자리보다 더 내려가는 최대 길이(px) */
const OVERSHOOT = 14;
/** 줄 끝을 축으로 흔들릴 때 줄 길이에 비례해 옆으로 움직이는 비율(1.5도) */
const SWAY = Math.tan((1.6 * Math.PI) / 180);

/** 페이지를 재서 이 자리에 설 수 있는지 판단하는 함수를 만듭니다. 좌표는 화면 좌표입니다. */
function survey(home: HTMLElement, panel: HTMLElement) {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const sy = window.scrollY;
  const p = panel.getBoundingClientRect();
  const room = measureRoom(home, vw, vh, { up: sy / vh + 0.1, down: Math.max(1, p.bottom / vh + 0.3) });
  const ink = inkIn(room, -sy - 10, p.bottom + 40);
  const ceilings = room.ceilings;
  const longest = vh * R.maxWeb;
  /**
   * 이 자리에 설 수 있으면 줄 길이와 아래 여유를, 아니면 null 을 돌려줍니다.
   * 그림만이 아니라 움직이며 닿는 곳까지 비어 있어야 합니다: 줄 끝을 축으로 흔들리는 폭, 내려오며 출렁이는 길이.
   * 줄은 위로 처음 닿는 천장에 걸리므로 줄이 글이나 그림을 가로지르는 일도 없습니다.
   */
  const fit = (x: number, y: number, w: number, gap: number = R.gap): { len: number; below: number; hook: string } | null => {
    const cx = x + w / 2;
    const top = y + (w * WEB_TOP.spiderhang) / 200;
    // 줄은 위로 처음 닿는 것에 겁니다. 위에 아무것도 없으면 페이지 맨 위(화면 위 가장자리)에서 내려오고,
    // 무언가 있으면 그것이 천장(구분선, 상자의 아랫변)일 때만 겁니다. 그림이나 글자 밑 허공에 매달리지 않습니다.
    const hit = Math.max(-Infinity, ...ink.filter((b) => b.left < cx + 8 && b.right > cx - 8 && b.bottom <= y).map((b) => b.bottom));
    const roof = Math.max(-Infinity, ...ceilings.filter((c) => c.left <= cx - 10 && c.right >= cx + 10 && c.top <= y).map((c) => c.top));
    let anchor: number;
    if (hit === -Infinity) anchor = -sy;
    else if (roof >= hit - 3) anchor = roof;
    else return null;
    const len = top - anchor;
    // 줄은 너무 길게 늘어뜨리지 않습니다(화면 높이의 maxWeb 까지).
    if (len < R.minWeb || len > longest) return null;
    const side = gap + (len + w) * SWAY;
    if (x - side < 2 || x + w + side > vw - 2) return null;
    const pad: Box = { left: x - side, right: x + w + side, top: y - gap, bottom: y + w + gap + OVERSHOOT };
    if (ink.some((b) => overlap(pad, b))) return null;
    // 아래로 처음 닿는 것까지의 여유. 줄 풀기 몸짓이 이만큼만 내려갑니다.
    const floor = Math.min(...ink.filter((b) => b.left < pad.right && b.right > pad.left && b.top >= pad.bottom).map((b) => b.top), pad.bottom + 200);
    // 줄을 건 곳의 이름: 페이지 맨 위(왼쪽, 오른쪽)인지, 어느 높이의 천장인지
    const hook = hit === -Infinity ? `top:${cx < vw / 2 ? 'L' : 'R'}` : `roof:${Math.round(anchor / 8)}`;
    return { len, below: Math.min(90, floor - (y + w) - gap), hook };
  };
  return { vw, vh, p, fit, top: room.top };
}

function findSpot(home: HTMLElement, panel: HTMLElement): Spot | null {
  const { vw, vh, p, fit, top } = survey(home, panel);
  const h = home.getBoundingClientRect();
  const lo = Math.max(p.top + 20, top + 16);
  // 처음 보이는 화면 안에서 먼저 찾고, 없으면 감상평 칸 전체에서, 그래도 없으면 그림을 더 줄이고 간격을 좁혀 찾습니다.
  const passes = [
    { bottom: Math.min(p.bottom, vh), min: R.min, gap: R.gap },
    { bottom: p.bottom, min: R.min, gap: R.gap },
    { bottom: p.bottom, min: R.min - 10, gap: R.gap / 2 },
  ];
  for (const { bottom, min, gap } of passes) {
    type Found = { x: number; y: number; w: number; len: number; below: number; hook: string };
    const groups = new Map<string, Found[]>();
    // 좁은 틈도 놓치지 않게 칸 전체를 크기별로 촘촘히 훑습니다.
    for (let w = R.width; w >= min; w -= 10) {
      const step = 10;
      const ox = Math.random() * step;
      const oy = Math.random() * step;
      for (let y = lo + oy; y <= bottom - w - 12; y += step) {
        for (let x = 6 + ox; x <= vw - w - 6; x += step) {
          const ok = fit(x, y, w, gap);
          if (!ok) continue;
          const list = groups.get(ok.hook) ?? [];
          list.push({ x, y, w, ...ok });
          groups.set(ok.hook, list);
        }
      }
    }
    if (!groups.size) continue;
    // 줄을 걸 곳(화면 위 왼쪽, 오른쪽, 구분선, 소개 카드 아랫변...)을 고르게 하나 고른 뒤, 그 안에서 가장 크게 설 수 있는 자리 가운데 하나를 고릅니다.
    // 넓은 빈칸만 늘 뽑히지 않고 양옆 여백에서도 내려옵니다.
    const all = [...groups.values()];
    const group = all[Math.floor(Math.random() * all.length)];
    const big = Math.max(...group.map((f) => f.w));
    const best = group.filter((f) => f.w === big);
    const pick = best[Math.floor(Math.random() * best.length)];
    return { x: pick.x - h.left, y: pick.y - h.top, w: pick.w, len: pick.len, below: pick.below, right: pick.x + pick.w / 2 > vw / 2, key: Date.now() };
  }
  return null;
}

type Gesture = 'wave' | 'thwip' | 'spin' | 'yoyo' | 'climb';
const GESTURES: Gesture[] = ['wave', 'thwip', 'spin', 'yoyo', 'climb'];

export default function HangingSpider() {
  const home = useRef<HTMLDivElement>(null);
  const web = useRef<HTMLDivElement>(null);
  const fig = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLDivElement>(null);
  const armL = useRef<SVGGElement>(null);
  const armR = useRef<SVGGElement>(null);
  const shotL = useRef<SVGGElement>(null);
  const shotR = useRef<SVGGElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const current = useRef<Spot | null>(null);
  const act = useRef<(g?: Gesture) => void>(() => {});

  // 자리 잡기: 탭이 보일 때마다 새로 고르고, 창 크기나 칸 높이가 바뀌면 지금 자리가 그대로 맞는지 봅니다.
  useEffect(() => {
    const el = home.current;
    const panel = el?.closest<HTMLElement>('section');
    if (!el || !panel) return;
    let width = 0;
    let raf = 0;
    let tries = 0;
    const place = (fresh: boolean) => {
      if (panel.hidden) return;
      const vw = document.documentElement.clientWidth;
      const now = current.current;
      if (!fresh && now && vw === width) {
        const h = el.getBoundingClientRect();
        if (survey(el, panel).fit(now.x + h.left, now.y + h.top, now.w)) return;
      }
      width = vw;
      const next = findSpot(el, panel);
      current.current = next;
      setSpot(next);
      // 글꼴이나 그림이 아직 자리를 잡는 중이라 못 찾았으면 잠시 뒤 다시 찾습니다.
      if (!next && tries++ < 4) window.setTimeout(() => later(true), 700);
    };
    const later = (fresh: boolean) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => place(fresh));
    };
    later(true);
    // 다른 탭으로 가면 지금 자리를 바로 비웁니다. 다시 돌아왔을 때 지난 자리가 한순간 비쳤다 사라지지 않고,
    // 새로 고른 자리에서만 처음부터 내려옵니다.
    const shown = new MutationObserver(() => {
      if (!panel.hidden) return later(true);
      cancelAnimationFrame(raf);
      current.current = null;
      setSpot(null);
    });
    shown.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    const sized = new ResizeObserver(() => later(false));
    sized.observe(panel);
    const resized = () => later(false);
    window.addEventListener('resize', resized);
    return () => {
      window.removeEventListener('resize', resized);
      cancelAnimationFrame(raf);
      shown.disconnect();
      sized.disconnect();
    };
  }, []);

  // 내려오기와 몸짓. 화면에 그려지기 전에 내려오기를 시작해, 새 자리에 다 내려온 모습이 한순간 먼저 비치지 않게 합니다.
  useLayoutEffect(() => {
    if (!spot) return;
    const w = web.current;
    const f = fig.current;
    const t = turn.current;
    const aL = armL.current;
    const aR = armR.current;
    if (!w || !f || !t || !aL || !aR) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const running: Animation[] = [];
    const play = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const a = el.animate(frames, { fill: 'none', ...options });
      running.push(a);
      a.finished.then(() => running.splice(running.indexOf(a), 1)).catch(() => {});
      return a;
    };
    const len = spot.len;
    // 빈 쪽(화면 가운데 쪽)으로 거미줄을 쏘고, 다른 팔로 인사합니다.
    const shooter = spot.right ? { arm: aL, shot: shotL.current, deg: -100 } : { arm: aR, shot: shotR.current, deg: 100 };
    const waver = spot.right ? { arm: aR, deg: 100 } : { arm: aL, deg: -100 };

    // 줄을 타고 위에서 쭉 내려와 두어 번 출렁이고 멈춥니다.
    const drop = Math.min(1900, 700 + len * 0.9);
    const over = Math.min(OVERSHOOT, len * 0.04);
    play(w, [{ transform: 'scaleY(0)', easing: 'cubic-bezier(.45,0,.75,.55)' }, { transform: `scaleY(${(len + over) / len})`, offset: 0.62 }, { transform: `scaleY(${(len - Math.min(5, len * 0.01)) / len})`, offset: 0.8 }, { transform: 'scaleY(1)' }], { duration: drop });
    play(
      f,
      [
        { transform: `translateY(${-len}px)`, opacity: 0, easing: 'cubic-bezier(.45,0,.75,.55)' },
        { opacity: 1, offset: 0.15 },
        { transform: `translateY(${Math.min(OVERSHOOT, len * 0.04)}px)`, offset: 0.62, easing: 'cubic-bezier(.3,0,.4,1)' },
        { transform: `translateY(${-Math.min(5, len * 0.01)}px)`, offset: 0.8 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: drop },
    );

    let busy = false;
    let last: Gesture | null = null;
    let timer = 0;
    /** 줄 길이를 dy 만큼 바꾼 모습(그림은 내려가고 줄은 늘어납니다) */
    const stretch = (dy: number) => ({ fig: `translateY(${dy}px)`, web: `scaleY(${(len + dy) / len})` });
    const moves: Record<Gesture, () => number> = {
      wave: () => {
        const d = waver.deg;
        play(waver.arm, [0, 1, 0.75, 1.05, 0.75, 1.05, 0.8, 0].map((k, i, all) => ({ transform: `rotate(${d * k}deg)`, offset: i / (all.length - 1) })), { duration: 2100, easing: 'ease-in-out' });
        return 2100;
      },
      thwip: () => {
        const { arm, shot, deg } = shooter;
        play(arm, [{ transform: 'none' }, { transform: `rotate(${deg * 1.06}deg)`, offset: 0.2 }, { transform: `rotate(${deg}deg)`, offset: 0.3 }, { transform: `rotate(${deg * 0.97}deg)`, offset: 0.72 }, { transform: 'none' }], { duration: 2000, easing: 'ease-in-out' });
        if (shot) {
          play(shot, [{ opacity: 0 }, { opacity: 0, offset: 0.26 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.66 }, { opacity: 0, offset: 0.74 }, { opacity: 0 }], { duration: 2000 });
          const line = shot.querySelector('[data-line]');
          if (line) play(line, [{ strokeDashoffset: 1 }, { strokeDashoffset: 1, offset: 0.28 }, { strokeDashoffset: 0, offset: 0.4, easing: 'ease-out' }, { strokeDashoffset: 0 }], { duration: 2000 });
        }
        // 쏘는 순간 몸이 살짝 반대로 밀립니다.
        play(t, [{ transform: 'none' }, { transform: `rotate(${deg > 0 ? -4 : 4}deg)`, offset: 0.32 }, { transform: 'none', offset: 0.55 }, { transform: 'none' }], { duration: 2000 });
        return 2000;
      },
      spin: () => {
        play(t, [1, 0.12, -1, -0.12, 1].map((k) => ({ transform: `scaleX(${k})` })), { duration: 1500, easing: 'ease-in-out' });
        return 1500;
      },
      yoyo: () => {
        // 아래에 닿는 것이 있으면 그 앞까지만 내려갑니다. 여유가 없으면 대신 올라갔다 옵니다.
        const room = spot.below - 10;
        if (room < 22) return moves.climb();
        const d = Math.min(between(28, 60), room);
        const k = [0, d + 10, d - 5, d + 2, d, d, d * 0.66, d * 0.66, d * 0.33, d * 0.33, 0];
        const at = [0, 0.18, 0.28, 0.36, 0.42, 0.55, 0.66, 0.74, 0.84, 0.9, 1];
        play(f, k.map((dy, i) => ({ transform: stretch(dy).fig, offset: at[i] })), { duration: 3000, easing: 'ease-in-out' });
        play(w, k.map((dy, i) => ({ transform: stretch(dy).web, offset: at[i] })), { duration: 3000, easing: 'ease-in-out' });
        return 3000;
      },
      climb: () => {
        const u = Math.min(len - R.minWeb, 42);
        if (u < 14) return moves.spin();
        const k = [0, -u / 3, -u / 3, (-2 * u) / 3, (-2 * u) / 3, -u, -u, 6, -2, 0];
        const at = [0, 0.12, 0.2, 0.32, 0.4, 0.52, 0.66, 0.84, 0.93, 1];
        play(f, k.map((dy, i) => ({ transform: stretch(dy).fig, offset: at[i] })), { duration: 2800, easing: 'ease-in-out' });
        play(w, k.map((dy, i) => ({ transform: stretch(dy).web, offset: at[i] })), { duration: 2800, easing: 'ease-in-out' });
        // 두 손을 번갈아 뻗어 줄을 당깁니다.
        const pull = (arm: Element, sign: number, delay: number) =>
          play(arm, [{ transform: 'none' }, { transform: `rotate(${sign * 14}deg)`, offset: 0.5 }, { transform: 'none' }], { duration: 460, delay, iterations: 2, easing: 'ease-in-out' });
        pull(aL, 1, 0);
        pull(aR, -1, 230);
        return 2800;
      },
    };
    const doMove = (g?: Gesture) => {
      if (busy) return;
      const pool = GESTURES.filter((x) => x !== last);
      const pick = g ?? pool[Math.floor(Math.random() * pool.length)];
      busy = true;
      last = pick;
      const took = moves[pick]();
      window.setTimeout(() => (busy = false), took + 120);
    };
    act.current = doMove;
    const loop = (wait: number) => {
      timer = window.setTimeout(() => {
        if (!document.hidden && !web.current?.closest('section')?.hidden) doMove();
        loop(between(R.restMin, R.restMax) + 2200);
      }, wait);
    };
    loop(drop + between(900, 1800));
    return () => {
      window.clearTimeout(timer);
      act.current = () => {};
      running.forEach((a) => a.cancel());
    };
  }, [spot]);

  return (
    <div ref={home} className={s.home} aria-hidden="true">
      {spot && (
        <div
          key={spot.key}
          className={s.spot}
          style={{ left: spot.x, top: spot.y, width: spot.w, '--len': `${spot.len}px`, '--web-top': `${(spot.w * WEB_TOP.spiderhang) / 200}px` } as React.CSSProperties}
        >
          <div className={s.sway}>
            <div ref={web} className={s.web} style={{ height: spot.len }}>
              <WebLine len={spot.len} seed={String(spot.key)} ink="var(--graphite)" />
            </div>
            <div ref={fig} className={s.fig}>
              <div
                ref={turn}
                className={s.turn}
                onPointerEnter={() => act.current('wave')}
                onClick={() => {
                  act.current('spin');
                  window.setTimeout(() => act.current('thwip'), 1650);
                }}
              >
                <HangingSpiderArt ink="var(--graphite)" paper="var(--paper-raised)" armL={armL} armR={armR} shotL={shotL} shotR={shotR} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
