'use client';
/**
 * 글을 읽다 보면 가끔 생기는 작은 재미.
 * - 이스터에그 손님: data-visitors 표시가 있는 페이지(글 안, 글 목록)에서 페이지를 열 때마다 확률로 정합니다. 그래서 어떤 글에서 나올지,
 *   언제 어디서 무엇이 나올지 모릅니다. 취향을 담은 오브제 하나가 본문 옆 빈 여백으로 쓱 들어와 몇 초 둥실 떠 있다가,
 *   시간이 지나면 쓱 흘러가 사라지고, 마우스를 올리거나 누르면 우주로 휙 밀려 나갑니다.
 *   자리는 페이지에 실제로 놓인 것을 재서 글, 그림, 상자가 지나가지 않는 빈 띠에서 고르고, 그런 띠가 없는 좁은 화면에서는
 *   왼쪽이나 오른쪽 가장자리 가운데 글줄이 닿지 않는 높이에 살짝 걸칩니다(placeGuest). 화면의 제자리에 떠 있다가,
 *   잰 범위보다 멀리 스크롤하면 글을 가리기 전에 비켜 떠납니다.
 *   한 페이지에 둘까지만, 같은 오브제가 연달아 나오지 않게 최근에 본 것은 건너뜁니다.
 *   스파이더맨 둘은 거미줄에 매달려 들릅니다. 하나는 위에서 줄을 타고 내려와 거꾸로 매달려 있다가 웹스윙으로 휙 사라지고,
 *   다른 하나는 바깥에서 웹스윙으로 날아 들어와 잠깐 멈췄다가 그대로 이어서 지나갑니다. 줄은 화면 위 바깥까지 곧게 이어집니다.
 * - 별똥별: 어느 페이지에서나, 글을 읽는 중에도 아주 가끔 한 번 지나갑니다. 드물게 지나가니 자리는 가리지 않고 본문 위로도 지나가며,
 *   색보다 둥근 머리와 은은한 빛, 길게 흐려지는 꼬리로 예쁘게 둡니다.
 * - 썸네일 별똥별: 밤하늘 썸네일에 손을 올릴 때마다 몇 개가, 어디서, 어느 각도로, 얼마나 빨리 지나갈지 새로 굴립니다.
 * 탭이 가려져 있거나 움직임 줄이기 설정이면 아무것도 나오지 않습니다. 화면 읽기 도구에는 보이지 않습니다.
 */
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import Doodle from './Doodle';
import WebGuest, { isWebGuest, WEB_TOP, WebLine } from './WebGuest';
import { COSMOS } from '@ds/tokens';
import { eggsFor } from '@/lib/cosmos';
import { freeStrips, measureRoom, overlap, visibleInk } from '@/lib/skyRoom';
import s from './SkyVisitors.module.css';

const V = COSMOS.visitor;
const W = COSMOS.wander;
const between = (min: number, max: number) => min + Math.random() * (max - min);

const SPOTS = 'sky-eggs-spots';
type Spot = { x: number; y: number };
function recentSpots(): Spot[] {
  try {
    return JSON.parse(sessionStorage.getItem(SPOTS) ?? '[]');
  } catch {
    return [];
  }
}
function rememberSpot(spot: Spot) {
  try {
    sessionStorage.setItem(SPOTS, JSON.stringify([spot, ...recentSpots()].slice(0, 4)));
  } catch {}
}

type Place = { x: number; y: number; w: number; side: 1 | -1; peek: boolean };

/**
 * 손님이 설 자리. 페이지에 놓인 것을 직접 재서 빈자리를 찾습니다(skyRoom).
 * 1. 위아래로 넉넉히 훑어도 아무것도 지나가지 않는 세로 띠가 있으면 그 안에 온전히 섭니다. 띠가 좁으면 그림을 띠에 맞게 줄이고,
 *    양쪽에 띠가 있으면 왼쪽과 오른쪽을 번갈아 쓰며, 띠 안에서도 가로세로 아무 데나 고릅니다.
 * 2. 그런 띠가 없는 좁은 화면(휴대폰, 태블릿, 작은 노트북)에서는 왼쪽이나 오른쪽 가장자리에 반쯤 걸쳐 빼꼼 나타나는데,
 *    지금 화면에서 그 가장자리에 글줄, 그림, 상자가 닿지 않는 높이를 골라 글을 가리지 않습니다.
 * 어느 쪽이든 화면 틀(머리글, 목차, 메모 단추)과 겹치거나 최근에 섰던 자리와 가까운 후보는 버리고, 여러 번 굴려 가장 나은 자리에 섭니다.
 */
function placeGuest(name: string, layer: Element | null, vw: number, vh: number): Place {
  const room = measureRoom(layer, vw, vh, V.reach);
  const web = isWebGuest(name);
  const recent = recentSpots();
  const last = recent[0];
  const top = room.top + 8;
  const strips = freeStrips(room, vw, V.gap).filter(([a, b]) => b - a >= V.minRoom);
  const sides = {
    [-1]: strips.filter(([a, b]) => (a + b) / 2 < vw / 2),
    [1]: strips.filter(([a, b]) => (a + b) / 2 >= vw / 2),
  } as Record<1 | -1, [number, number][]>;
  const ink = strips.length ? [] : visibleInk(room, vh);
  // 지난번과 같은 쪽이 연달아 나오지 않게 조금 기울입니다.
  const pRight = !last ? V.rightShare : last.x > 0.5 ? V.rightShare - 0.15 : V.rightShare + 0.15;
  let best: (Place & { score: number }) | null = null;
  for (let i = 0; i < 18; i++) {
    let side: 1 | -1 = Math.random() < pRight ? 1 : -1;
    let x: number;
    let w: number;
    let peek = false;
    if (strips.length) {
      if (!sides[side].length) side = side === 1 ? -1 : 1;
      const pool = sides[side];
      const [a, b] = pool[Math.floor(Math.random() * pool.length)];
      w = Math.min(V.width, b - a - 4);
      x = between(a + 2, b - w - 2);
    } else {
      peek = true;
      w = V.peek;
      x = side === 1 ? vw - w * V.peekShow : -w * (1 - V.peekShow);
    }
    const [lo, hi] = web ? V.drop[Math.floor(Math.random() * V.drop.length)] : V.band;
    const h = w * 1.25;
    const y = Math.min(top + (vh - top) * between(lo, hi), vh - h - 12);
    const box = { left: Math.max(0, x), right: Math.min(vw, x + w), top: y, bottom: y + h };
    // 점수가 낮을수록 좋은 자리입니다.
    let score = 0;
    for (const r of room.fixed) {
      const o = overlap({ left: box.left - 12, right: box.right + 12, top: box.top - 12, bottom: box.bottom + 12 }, r);
      if (o) score += 10 + o / 400;
      // 거미줄은 화면 위에서 손님 머리까지 이어지니, 줄이 목차 같은 틀을 가로지르는 것도 피합니다. 머리글 뒤로는 지나가도 됩니다.
      const mid = x + w / 2;
      if (web && r.top > 2 && r.top < y && mid > r.left - 10 && mid < r.right + 10) score += 10;
    }
    for (const r of ink) {
      const o = overlap(box, r);
      if (o) score += 6 + o / 60;
    }
    for (const [k, p] of recent.entries()) {
      const d = Math.hypot((x + w / 2) / vw - p.x, (y / vh - p.y) * 0.8);
      if (d < V.apart) score += (V.apart - d) * (8 - k * 1.5);
    }
    if (!best || score < best.score) best = { x, y, w, side, peek, score };
    if (score === 0 && i >= 2) break;
  }
  return best!;
}
const quiet = () => document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Enter = 'side' | 'rise' | 'drop';
type Guest = { name: string; tint: string; x: number; y: number; w: number; side: 1 | -1; peek: boolean; enter: Enter; stay: number; key: number };

const RECENT = 'sky-eggs-recent';
const SPIN = new Set(['shuriken', 'hoopball']);
/** 오른쪽을 보고 나는 비행접시. 멀리 왼쪽 위에서 작게 보이다 슝 날아 들어와 살짝 지나쳤다가 제자리에 멈추고, 떠날 때도 슝 빠져나갑니다. */
const ZIP = new Set(['saucer']);

/** 최근에 나온 오브제는 건너뛰고 하나 고릅니다. */
function pickEgg(where: 'post' | 'list') {
  const pool = eggsFor(where);
  let recent: string[] = [];
  try {
    recent = JSON.parse(sessionStorage.getItem(RECENT) ?? '[]');
  } catch {}
  const fresh = pool.filter((e) => !recent.includes(e));
  const pick = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
  try {
    sessionStorage.setItem(RECENT, JSON.stringify([pick, ...recent].slice(0, 4)));
  } catch {}
  return pick.split(':');
}

/** 밤하늘 썸네일 카드에 손을 올릴 때마다 지나갈 것을 새로 굴립니다. 카드 칸의 가로세로 비율(약 1.45)에 맞춰 꼬리를 기울입니다. */
function rerollSky(card: HTMLElement) {
  const roll = Math.random() * 100;
  const kind = roll >= COSMOS.cardShare ? 'none' : roll < COSMOS.shipShare ? 'ship' : roll < 40 ? 'two' : 'one';
  card.dataset.sky = kind;
  if (kind === 'none') return;
  const back = kind !== 'ship' && Math.random() < 0.35;
  const y0 = between(2, 40);
  const y1 = y0 + between(8, 40);
  const tilt = (Math.atan2(((y1 - y0) / 100) * 0.69, 1.4) * 180) / Math.PI;
  const gap = between(-16, 18);
  const set = (k: string, v: string) => card.style.setProperty(k, v);
  set('--m-x0', back ? `${between(105, 125)}%` : `${between(-40, -18)}%`);
  set('--m-x1', back ? `${between(-40, -25)}%` : `${between(105, 120)}%`);
  set('--m-y0', `${y0.toFixed(1)}%`);
  set('--m-y1', `${y1.toFixed(1)}%`);
  set('--m-tilt', `${(back ? -tilt : tilt).toFixed(1)}deg`);
  set('--m-tail', back ? '270deg' : '90deg');
  set('--m-len', `${between(14, 36).toFixed(1)}%`);
  set('--m-speed', between(0.6, 1.45).toFixed(2));
  set('--m2-y0', `${(y0 + gap).toFixed(1)}%`);
  set('--m2-y1', `${(y1 + gap).toFixed(1)}%`);
  set('--m2-k', between(0.45, 0.9).toFixed(2));
  set('--m2-delay', between(0.2, 0.8).toFixed(2));
}

/** 웹스윙 손님이 가는 쪽. 왼쪽에 서면 왼쪽 바깥에서 들어와 오른쪽으로, 오른쪽에 서면 그 반대로 지나갑니다. */
const travel = (g: Guest) => (g.side === -1 ? 1 : -1);
/** 거미줄 길이: 화면 위 바깥까지 넉넉히 닿게 둡니다. 줄 끝(화면 밖)이 흔들림과 스윙의 축입니다. */
const webLen = (g: Guest) => Math.max(g.y + 60 + V.slack.max, 420);
function webVars(g: Guest) {
  if (!isWebGuest(g.name)) return {};
  const top = (g.w * WEB_TOP[g.name]) / 200;
  return { '--web-len': `${webLen(g)}px`, '--web-top': `${top}px` } as React.CSSProperties;
}

/** 거미줄 손님의 들어오기, 머물기, 떠나기. 모두 줄 끝(화면 위 바깥)을 축으로 돌아 진자처럼 움직입니다. */
function swingGuest(g: Guest, mid: HTMLElement, leaving: React.RefObject<boolean>, done: () => void) {
  const out = g.side === -1 ? 1 : -1; // 바깥쪽(가까운 화면 가장자리)으로 도는 방향. 시계 방향(+)이면 아래 끝이 왼쪽으로 갑니다.
  const t = travel(g);
  let enter: Animation;
  if (g.name === 'spiderhang') {
    // 화면 위에서 줄을 타고 쭉 내려와, 줄이 늘어났다 줄어들듯 두어 번 출렁이고 멈춥니다.
    // 줄이 길수록 조금 더 오래 내려옵니다.
    const h = g.y + g.w * 1.1 + 40;
    enter = mid.animate(
      [
        { transform: `translateY(${-h}px)`, opacity: 0.85, easing: 'cubic-bezier(.45,0,.75,.55)' },
        { transform: 'translateY(12px)', offset: 0.62, easing: 'cubic-bezier(.3,0,.4,1)' },
        { transform: 'translateY(-5px)', offset: 0.8, easing: 'cubic-bezier(.3,0,.4,1)' },
        { transform: 'translateY(2px)', offset: 0.92 },
        { transform: 'none', opacity: 0.85 },
      ],
      { duration: Math.min(2100, 900 + h * 0.9), fill: 'forwards' },
    );
  } else {
    // 바깥에서 웹스윙으로 날아 들어와 줄 아래에서 살짝 지나쳤다가 되돌아와 멈춥니다.
    enter = mid.animate(
      [
        { transform: `rotate(${t * 62}deg)`, opacity: 0, easing: 'cubic-bezier(.35,0,.6,1)' },
        { transform: `rotate(${t * 28}deg)`, opacity: 0.85, offset: 0.3, easing: 'cubic-bezier(.2,.5,.4,1)' },
        { transform: `rotate(${-t * 8}deg)`, offset: 0.72, easing: 'cubic-bezier(.4,0,.5,1)' },
        { transform: `rotate(${t * 2.5}deg)`, offset: 0.9 },
        { transform: 'none', opacity: 0.85 },
      ],
      { duration: 1800, fill: 'forwards' },
    );
  }
  let current: Animation = enter;
  // 매달려 있다가 가끔 줄이 스르륵 더 풀려 한 뼘쯤 더 내려옵니다.
  let slack = 0;
  if (g.name === 'spiderhang' && Math.random() < V.slack.chance) {
    const by = between(V.slack.min, V.slack.max);
    slack = window.setTimeout(() => {
      if (leaving.current) return;
      current = mid.animate(
        [
          { transform: 'none', easing: 'cubic-bezier(.4,0,.7,.6)' },
          { transform: `translateY(${by + 8}px)`, offset: 0.7, easing: 'cubic-bezier(.3,0,.4,1)' },
          { transform: `translateY(${by - 3}px)`, offset: 0.88 },
          { transform: `translateY(${by}px)` },
        ],
        { duration: 1100, fill: 'forwards' },
      );
    }, 1500 + g.stay * between(0.3, 0.55));
  }
  const leave = (fast: boolean) => {
    if (leaving.current) return;
    leaving.current = true;
    const from = getComputedStyle(mid).transform;
    current.cancel();
    current =
      g.name === 'spiderhang'
        ? // 반대쪽으로 살짝 몸을 젖혔다가, 바깥쪽으로 크게 웹스윙하며 사라집니다.
          mid.animate(
            [
              { transform: from === 'none' ? 'none' : from, opacity: 0.85, easing: 'cubic-bezier(.4,0,.6,1)' },
              { transform: `rotate(${-out * 7}deg)`, opacity: 0.85, offset: 0.28, easing: 'cubic-bezier(.5,0,.8,.5)' },
              { transform: `rotate(${out * 62}deg) translateY(-40px)`, opacity: 0 },
            ],
            { duration: fast ? 900 : 1400, fill: 'forwards' },
          )
        : // 멈췄던 자리에서 가던 쪽으로 이어서 크게 스윙해 빠져나갑니다.
          mid.animate(
            [
              { transform: from === 'none' ? 'none' : from, opacity: 0.85, easing: 'cubic-bezier(.45,0,.75,.6)' },
              { transform: `rotate(${-t * 48}deg)`, opacity: 0.8, offset: 0.7 },
              { transform: `rotate(${-t * 72}deg) translateY(-30px)`, opacity: 0 },
            ],
            { duration: fast ? 800 : 1200, fill: 'forwards' },
          );
    current.onfinish = done;
  };
  const timer = window.setTimeout(() => leave(false), 1500 + g.stay);
  const hurry = () => leave(true);
  mid.addEventListener('sky-leave', hurry);
  return () => {
    window.clearTimeout(timer);
    window.clearTimeout(slack);
    mid.removeEventListener('sky-leave', hurry);
    current.cancel();
    enter.cancel();
  };
}

export default function SkyVisitors() {
  const path = usePathname();
  const [guest, setGuest] = useState<Guest | null>(null);
  const outerEl = useRef<HTMLSpanElement>(null);
  const midEl = useRef<HTMLSpanElement>(null);
  const leaving = useRef(false);
  const meteorEl = useRef<HTMLSpanElement>(null);
  const layerEl = useRef<HTMLDivElement>(null);

  // 별똥별
  const flyMeteor = useCallback(() => {
    const el = meteorEl.current;
    if (!el || quiet()) return;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const angle = between(16, 34);
    const rad = (angle * Math.PI) / 180;
    const travel = W.travel * between(0.8, 1.3);
    // 간간이 한 번이라 자리를 가리지 않습니다. 본문 위로도 지나가고, 오른쪽 위에서 왼쪽 아래로 비스듬히 흐릅니다.
    const x = vw * between(0.25, 1.05);
    const y = vh * between(0.05, 0.6);
    const glow = between(0.7, 0.95);
    const len = W.len * between(0.8, 1.25);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = `${len}px`;
    const dx = -Math.cos(rad) * travel;
    const dy = Math.sin(rad) * travel;
    el.animate(
      [
        { transform: `translate(0, 0) rotate(${-angle}deg) scaleX(0.4)`, opacity: 0 },
        { transform: `translate(${dx * 0.25}px, ${dy * 0.25}px) rotate(${-angle}deg) scaleX(1)`, opacity: glow, offset: 0.25 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${-angle}deg) scaleX(0.6)`, opacity: 0 },
      ],
      { duration: W.dur * between(0.85, 1.2), easing: 'cubic-bezier(.2,.6,.35,1)' },
    );
  }, []);

  useEffect(() => {
    let t: number;
    const next = (first: boolean) => {
      t = window.setTimeout(
        () => {
          flyMeteor();
          next(false);
        },
        (first ? between(W.firstMin, W.firstMax) : between(W.gapMin, W.gapMax)) * 1000,
      );
    };
    next(true);
    return () => window.clearTimeout(t);
  }, [flyMeteor]);

  // 썸네일 별똥별: 카드에 들어올 때마다 새로 굴립니다.
  useEffect(() => {
    const enter = (e: Event) => {
      const card = (e.target as Element | null)?.closest?.<HTMLElement>('[data-sky]');
      if (!card || !card.querySelector('.thumb.night')) return;
      const from = (e as PointerEvent | FocusEvent).relatedTarget as Node | null;
      if (from && card.contains(from)) return;
      rerollSky(card);
    };
    document.addEventListener('pointerover', enter);
    document.addEventListener('focusin', enter);
    return () => {
      document.removeEventListener('pointerover', enter);
      document.removeEventListener('focusin', enter);
    };
  }, []);

  // 이스터에그 손님: 페이지가 바뀔 때마다 새로 정합니다.
  useEffect(() => {
    setGuest(null);
    let t: number;
    let count = 0;
    const invite = () => {
      const mark = document.querySelector<HTMLElement>('[data-visitors]');
      if (!mark || quiet()) return;
      const where = mark.dataset.visitors === 'list' ? 'list' : 'post';
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const forced = process.env.NODE_ENV === 'development' ? new URLSearchParams(location.search).get('egg') : null;
      const [name, tint] = forced ? [forced, 'sky'] : pickEgg(where);
      const enters: Enter[] = ['side', 'rise', 'drop'];
      const { x, y, w, side, peek } = placeGuest(name, layerEl.current, vw, vh);
      rememberSpot({ x: (x + w / 2) / vw, y: y / vh });
      setGuest({
        name,
        tint,
        x,
        y,
        w,
        side,
        peek,
        enter: peek ? 'side' : enters[Math.floor(Math.random() * enters.length)],
        stay: name === 'spiderhang' ? between(V.hang.stayMin, V.hang.stayMax) : name === 'spiderswing' ? between(V.swing.stayMin, V.swing.stayMax) : between(V.stayMin, V.stayMax),
        key: Date.now(),
      });
      count++;
    };
    const next = (first: boolean) => {
      if (count >= V.max) return;
      if (!first && Math.random() > V.second) return;
      t = window.setTimeout(
        () => {
          invite();
          next(false);
        },
        (first ? (forcing ? 1 : between(V.firstMin, V.firstMax)) : between(V.gapMin, V.gapMax)) * 1000,
      );
    };
    // 개발 화면에서는 ?egg=이름 으로 손님 하나를 바로 불러 볼 수 있습니다.
    const forcing = process.env.NODE_ENV === 'development' && new URLSearchParams(location.search).has('egg');
    if (forcing || Math.random() < V.chance) next(true);
    return () => window.clearTimeout(t);
  }, [path]);

  // 들어와서 몇 초 떠 있다가 쓱 흘러가 사라집니다. 스크롤해도 화면의 제자리에 머물다가, 멀리 스크롤하면 비켜 떠납니다.
  useEffect(() => {
    const outer = outerEl.current;
    const mid = midEl.current;
    if (!guest || !outer || !mid) return;
    leaving.current = false;
    if (isWebGuest(guest.name)) return swingGuest(guest, mid, leaving, () => setGuest(null));
    const from = {
      side: `translate(${guest.side * 70}px, 0) rotate(${guest.side * 14}deg)`,
      rise: 'translate(0, 46px) rotate(-6deg)',
      drop: 'translate(0, -46px) rotate(8deg)',
    }[guest.enter];
    const zip = ZIP.has(guest.name);
    const enter = zip
      ? mid.animate(
          [
            { transform: 'translate(-280px, -90px) rotate(-16deg) scale(0.3)', opacity: 0, filter: 'blur(2px)', easing: 'cubic-bezier(.15,.8,.3,1)' },
            { transform: 'translate(-40px, -12px) rotate(-8deg) scale(0.85)', opacity: 0.85, filter: 'blur(0.6px)', offset: 0.35 },
            { transform: 'translate(16px, 4px) rotate(7deg) scale(1.03)', opacity: 0.9, filter: 'blur(0)', offset: 0.62, easing: 'cubic-bezier(.3,0,.3,1)' },
            { transform: 'translate(-4px, -1px) rotate(-3deg)', opacity: 0.88, offset: 0.82 },
            { transform: 'none', opacity: 0.85 },
          ],
          { duration: 1250, fill: 'forwards' },
        )
      : mid.animate([{ transform: from, opacity: 0 }, { transform: 'none', opacity: 0.85 }], {
          duration: 1300,
          easing: 'cubic-bezier(.2,.7,.3,1)',
          fill: 'forwards',
        });
    let current: Animation = enter;
    const done = () => setGuest(null);
    const leave = () => {
      if (leaving.current) return;
      leaving.current = true;
      current = zip
        ? mid.animate(
            [
              { transform: 'none', opacity: 0.85 },
              { transform: 'translate(-10px, 3px) rotate(4deg)', opacity: 0.9, offset: 0.3 },
              { transform: 'translate(320px, -110px) rotate(-14deg) scale(0.35)', opacity: 0, filter: 'blur(2px)' },
            ],
            { duration: 900, easing: 'cubic-bezier(.6,0,.85,.4)', fill: 'forwards' },
          )
        : mid.animate(
            [
              { transform: 'none', opacity: 0.85 },
              { transform: `translate(${guest.side * between(24, 48)}px, -${between(28, 48)}px) rotate(${guest.side * 10}deg)`, opacity: 0 },
            ],
            { duration: 2200, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' },
          );
      current.onfinish = done;
    };
    const timer = window.setTimeout(leave, guest.stay);
    mid.addEventListener('sky-leave', leave);
    return () => {
      window.clearTimeout(timer);
      mid.removeEventListener('sky-leave', leave);
      current.cancel();
      enter.cancel();
    };
  }, [guest]);

  // 손님은 화면에 붙어 있고 글은 그 아래로 지나갑니다. 빈자리를 잰 범위보다 멀리 스크롤하거나 창 크기가 바뀌면
  // 글을 가리기 전에 스스로 자리를 비켜 떠납니다. 가장자리에 걸친 손님은 조금만 스크롤해도 비킵니다.
  useEffect(() => {
    if (!guest) return;
    const from = window.scrollY;
    const limit = guest.peek ? V.leaveAfter.peek : window.innerHeight * V.leaveAfter.strip;
    const go = () => midEl.current?.dispatchEvent(new Event('sky-leave'));
    const onScroll = () => {
      if (Math.abs(window.scrollY - from) > limit) go();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', go);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', go);
    };
  }, [guest]);

  // 마우스를 올리거나 누르면 손이 닿은 반대쪽으로, 빙글 돌며 우주 저편으로 밀려 나갑니다.
  const push = useCallback(
    (e: React.PointerEvent) => {
      const mid = midEl.current;
      if (!guest || !mid || leaving.current) return;
      // 거미줄 손님은 밀려나는 대신 웹스윙으로 서둘러 떠납니다.
      if (isWebGuest(guest.name)) {
        mid.dispatchEvent(new Event('sky-leave'));
        return;
      }
      leaving.current = true;
      const r = mid.getBoundingClientRect();
      let dx = r.left + r.width / 2 - e.clientX;
      let dy = r.top + r.height / 2 - e.clientY;
      const len = Math.hypot(dx, dy) || 1;
      dx = len < 4 ? guest.side : dx / len;
      dy = len < 4 ? -0.4 : dy / len;
      const far = between(520, 760);
      const turn = (Math.random() < 0.5 ? -1 : 1) * between(360, 720);
      const anim = mid.animate(
        [
          { transform: getComputedStyle(mid).transform, opacity: 0.95 },
          { transform: `translate(${dx * far}px, ${dy * far}px) rotate(${turn}deg) scale(0.3)`, opacity: 0 },
        ],
        { duration: V.push, easing: 'cubic-bezier(.12,.75,.3,1)', fill: 'forwards' },
      );
      anim.onfinish = () => setGuest(null);
    },
    [guest],
  );

  return (
    <div ref={layerEl} className={s.layer} aria-hidden="true">
      <span ref={meteorEl} className={s.meteor} />
      {guest && (
        <span key={guest.key} ref={outerEl} className={s.guest} style={{ left: guest.x, top: guest.y, width: guest.w, ...webVars(guest) }}>
          <span ref={midEl} className={s.mid} onPointerEnter={push} onPointerDown={push}>
            {isWebGuest(guest.name) ? (
              <span className={s.sway}>
                <span className={s.web}>
                  <WebLine len={webLen(guest)} seed={String(guest.key)} ink="var(--graphite)" />
                </span>
                <span className={s.webArt} data-face={travel(guest) < 0 ? 'left' : undefined}>
                  <WebGuest name={guest.name} ink="var(--graphite)" paper="var(--paper-raised)" />
                </span>
              </span>
            ) : (
              <span className={`${s.bob} ${SPIN.has(guest.name) ? s.spin : ''}`}>
                <Doodle name={guest.name} ink="var(--graphite)" paper="var(--paper-raised)" tint={`var(--pencil-${guest.tint})`} accent="var(--accent)" />
              </span>
            )}
          </span>
        </span>
      )}
    </div>
  );
}
